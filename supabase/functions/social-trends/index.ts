// Social trends: per-platform Apify pipeline. The client invokes this 3x in parallel
// (one per platform) so a single slow actor can't take the others down.
//
// Request body: { industry: string, platform: "tiktok" | "youtube" | "instagram" }
// Response: {
//   platform, trends: TrendDto[], scrapedHashtags: string[],
//   source: "live" | "mock",
//   diagnostics: Array<{ phase, actor, status?, error? }>
// }

import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import { apifyRunDataset, ApifyRunResult } from "../_shared/apify.ts";

const WAIT_SEC = 120;
/** Cache TTL for scraped Apify responses (per industry+platform). */
const CACHE_TTL_MIN = 10;

const DEFAULT_TIKTOK_TRENDING = "scrapier/tiktok-trending-hashtags-scraper";
const DEFAULT_YT_TRENDING = "apidojo/youtube-trending-scraper";
const DEFAULT_TIKTOK_VIDEO = "clockworks/tiktok-hashtag-scraper";
const DEFAULT_YOUTUBE_VIDEO = "streamers/youtube-scraper";
const DEFAULT_INSTAGRAM = "apify/instagram-hashtag-scraper";

/** Fallback video scrape seeds if trending discovery returns nothing. */
const TAG_BY_INDUSTRY: Record<string, string> = {
  technology: "techtok",
  consumer_products: "foodtok",
  gas_energy: "energy",
  b2b_saas: "saas",
  healthcare: "healthtok",
  finance: "moneytok",
  retail: "shopping",
  media: "entertainment",
  education: "learnontiktok",
  other: "trending",
};

const FALLBACK_TAGS_BY_INDUSTRY: Record<string, string[]> = {
  technology: ["ai", "coding", "tech", "gadgets", "software"],
  consumer_products: ["food", "recipe", "cooking", "foodie", "snacks"],
  gas_energy: ["solar", "energy", "climate", "green", "power"],
  b2b_saas: ["saas", "startup", "b2b", "sales", "growth"],
  healthcare: ["health", "fitness", "wellness", "doctor", "medical"],
  finance: ["finance", "money", "investing", "stocks", "crypto"],
  retail: ["shopping", "fashion", "haul", "deals", "style"],
  media: ["music", "movie", "celebrity", "tv", "streaming"],
  education: ["study", "college", "learning", "student", "tips"],
  other: ["viral", "trending", "fyp", "funny", "life"],
};

type Platform = "TikTok" | "YouTube Shorts" | "Instagram";
type PlatformKey = "tiktok" | "youtube" | "instagram";

type TrendDto = {
  id: string;
  platform: Platform;
  title: string;
  thumbnail: string;
  views: string;
  engagement: string;
  hashtags: string[];
  creator: string;
  industry: string;
  watchUrl?: string;
  embedUrl?: string;
};

type Diagnostic = {
  phase: "discovery" | "videos";
  actor: string;
  status?: string;
  error?: string;
};

function cleanUrl(u: string): string {
  const s = u.trim();
  if (s.startsWith("<") && s.endsWith(">")) return s.slice(1, -1).trim();
  return s;
}

function instagramWatchEmbedFromRow(row: Record<string, unknown>): { watchUrl?: string; embedUrl?: string } {
  const shortCode = String(row.shortCode ?? "").trim();
  const url = cleanUrl(String(row.url ?? ""));
  if (shortCode) {
    return {
      watchUrl: url || `https://www.instagram.com/reel/${shortCode}/`,
      embedUrl: `https://www.instagram.com/p/${shortCode}/embed/captioned/?cr=1`,
    };
  }
  const m = url.match(/instagram\.com\/(?:p|reel|tv)\/([^/?#]+)/i);
  if (m?.[1]) {
    return {
      watchUrl: url,
      embedUrl: `https://www.instagram.com/p/${m[1]}/embed/captioned/?cr=1`,
    };
  }
  return { watchUrl: url || undefined, embedUrl: undefined };
}

function formatViews(n: unknown): string {
  const x = typeof n === "number" ? n : Number(n);
  if (!Number.isFinite(x) || x < 0) return "—";
  if (x >= 1e9) return `${(x / 1e9).toFixed(1)}B`;
  if (x >= 1e6) return `${(x / 1e6).toFixed(1)}M`;
  if (x >= 1e3) return `${(x / 1e3).toFixed(1)}K`;
  return String(Math.round(x));
}

function pctEngagement(num: number, den: number): string {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return "—";
  return `${Math.min(99.9, (100 * num) / den).toFixed(1)}%`;
}

function extractHashtags(raw: unknown, limit: number): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const h of raw) {
    let s = "";
    if (typeof h === "string") s = h;
    else if (h && typeof h === "object" && "name" in (h as object)) s = String((h as { name: string }).name);
    if (!s) continue;
    out.push(s.startsWith("#") ? s : `#${s}`);
    if (out.length >= limit) break;
  }
  return out;
}

function normalizeTagKey(s: string): string {
  return s.trim().toLowerCase().replace(/^#+/u, "");
}

function labelTag(t: string): string {
  const stripped = t.trim().replace(/^#+/u, "");
  return stripped ? `#${stripped}` : "";
}

function mergeHashtagLists(primary: string[], secondary: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of [primary, secondary]) {
    for (const x of list) {
      const k = normalizeTagKey(x);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(labelTag(x));
    }
  }
  return out;
}

function discoveryLabels(tags: string[]): string[] {
  return tags.map((t) => labelTag(t)).filter((x) => x.length > 1);
}

function padTags(tags: string[], want: number, fallback: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const source of [tags, fallback]) {
    for (const t of source) {
      const k = normalizeTagKey(t);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(k);
      if (out.length >= want) return out;
    }
  }
  return out.slice(0, want);
}

function rowTikTokTrendingName(r: Record<string, unknown>): string {
  return normalizeTagKey(String(r.hashtag_name ?? r.hashtagName ?? ""));
}

// ---------- Discovery ----------

async function discoverTikTok(
  token: string,
  industry: string,
  diag: Diagnostic[],
): Promise<string[]> {
  const actor = Deno.env.get("APIFY_TIKTOK_TRENDING_ACTOR_ID")?.trim() || DEFAULT_TIKTOK_TRENDING;
  const country = Deno.env.get("APIFY_TIKTOK_TRENDING_COUNTRY")?.trim() || "US";
  const res: ApifyRunResult = await apifyRunDataset(
    token,
    actor,
    {
      result_type: "top100",
      country,
      top100_period: 30,
      total_hashtags: 5,
      sort_order: "popular",
      proxyConfiguration: { useApifyProxy: false },
    },
    WAIT_SEC,
  );
  diag.push({ phase: "discovery", actor, status: res.status, error: res.error });
  const names: string[] = [];
  for (const r of res.rows) {
    const n = rowTikTokTrendingName(r);
    if (n && !names.includes(n)) names.push(n);
    if (names.length >= 5) break;
  }
  return padTags(names, 5, FALLBACK_TAGS_BY_INDUSTRY[industry] ?? FALLBACK_TAGS_BY_INDUSTRY.other);
}

async function discoverYouTube(
  token: string,
  industry: string,
  diag: Diagnostic[],
): Promise<string[]> {
  const actor = Deno.env.get("APIFY_YOUTUBE_TRENDING_ACTOR_ID")?.trim() || DEFAULT_YT_TRENDING;
  const gl = (Deno.env.get("APIFY_YOUTUBE_GL") || "us").trim().toLowerCase();
  const res = await apifyRunDataset(token, actor, { gl, maxItems: 40 }, WAIT_SEC);
  diag.push({ phase: "discovery", actor, status: res.status, error: res.error });
  const counts = new Map<string, number>();
  for (const r of res.rows) {
    const kw = r.keywords ?? r.tags;
    if (!Array.isArray(kw)) continue;
    for (const k of kw) {
      const t = normalizeTagKey(String(k));
      if (t.length < 2 || t.length > 48) continue;
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  return padTags(sorted, 5, FALLBACK_TAGS_BY_INDUSTRY[industry] ?? FALLBACK_TAGS_BY_INDUSTRY.other);
}

async function discoverInstagram(
  token: string,
  industry: string,
  instagramActor: string,
  diag: Diagnostic[],
): Promise<string[]> {
  const seed = normalizeTagKey(
    Deno.env.get("APIFY_INSTAGRAM_TRENDING_SEED_HASHTAG")?.trim() || TAG_BY_INDUSTRY[industry] || "reels",
  );
  const exclude = new Set([seed, "instagram", "reels", "explore", "viral", "fyp"]);
  const res = await apifyRunDataset(
    token,
    instagramActor,
    { hashtags: [seed], resultsType: "reels", resultsLimit: 24 },
    WAIT_SEC,
  );
  diag.push({ phase: "discovery", actor: instagramActor, status: res.status, error: res.error });
  const counts = new Map<string, number>();
  for (const row of res.rows) {
    const raw = row.hashtags;
    if (!Array.isArray(raw)) continue;
    for (const h of raw) {
      const k = normalizeTagKey(String(h));
      if (!k || exclude.has(k)) continue;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k).slice(0, 5);
  return padTags(top, 5, FALLBACK_TAGS_BY_INDUSTRY[industry] ?? FALLBACK_TAGS_BY_INDUSTRY.other);
}

// ---------- Row mappers ----------

function mapTikTok(row: Record<string, unknown>, industry: string): TrendDto | null {
  const id = String(row.id ?? "").trim();
  const text = String(row.text ?? "").trim();
  if (!id || !text) return null;
  const author = row.authorMeta as Record<string, unknown> | undefined;
  const creator = author?.name ? `@${String(author.name)}` : "@creator";
  const vm = row.videoMeta as Record<string, unknown> | undefined;
  const thumb = cleanUrl(String(vm?.coverUrl ?? vm?.originalCoverUrl ?? author?.avatar ?? ""));
  if (!thumb) return null;
  const play = Number(row.playCount ?? 0);
  const digg = Number(row.diggCount ?? 0);
  const com = Number(row.commentCount ?? 0);
  const share = Number(row.shareCount ?? 0);
  const engagement = pctEngagement(digg + com + share, play);
  const tags = extractHashtags(row.hashtags, 6);
  const title = text.split("\n")[0].slice(0, 120) || "TikTok video";
  const watchUrl = cleanUrl(String(row.webVideoUrl ?? ""));
  const embedUrl = id ? `https://www.tiktok.com/embed/v2/${id}` : undefined;
  return {
    id: `tt-${id}`,
    platform: "TikTok",
    title,
    thumbnail: thumb,
    views: formatViews(play),
    engagement,
    hashtags: tags,
    creator,
    industry,
    ...(watchUrl ? { watchUrl } : {}),
    ...(embedUrl ? { embedUrl } : {}),
  };
}

function mapYouTubeShort(row: Record<string, unknown>, industry: string): TrendDto | null {
  const id = String(row.id ?? "").trim();
  const title = String(row.title ?? "").trim();
  if (!id || !title) return null;
  const thumb = cleanUrl(String(row.thumbnailUrl ?? row.thumbnail ?? ""));
  if (!thumb) return null;
  const vc = Number(row.viewCount ?? row.numberOfViews ?? row.views ?? 0);
  const likes = Number(row.likes ?? row.likeCount ?? 0);
  const comments = Number(row.commentsCount ?? row.commentCount ?? 0);
  const ch = row.channel as Record<string, unknown> | undefined;
  const channel = String(
    row.channelName ?? row.channelUsername ?? ch?.name ?? "YouTube",
  ).trim() || "YouTube";
  const tagList = extractHashtags(row.hashtags, 6);
  const watchUrl = cleanUrl(String(row.url ?? `https://www.youtube.com/watch?v=${id}`));
  const embedUrl = id ? `https://www.youtube.com/embed/${id}?playsinline=1` : undefined;
  return {
    id: `yt-${id}`,
    platform: "YouTube Shorts",
    title: title.slice(0, 120),
    thumbnail: thumb,
    views: formatViews(vc),
    engagement: pctEngagement(likes + comments, vc),
    hashtags: tagList,
    creator: channel.startsWith("@") ? channel : `@${channel}`,
    industry,
    ...(watchUrl ? { watchUrl } : {}),
    ...(embedUrl ? { embedUrl } : {}),
  };
}

function mapInstagram(row: Record<string, unknown>, industry: string): TrendDto | null {
  const shortCode = String(row.shortCode ?? "").trim();
  const id = String(row.id ?? "").trim();
  const caption = String(row.caption ?? "").trim();
  const urlProbe = cleanUrl(String(row.url ?? ""));
  if (!shortCode && !id && !urlProbe) return null;
  const title = (caption.split("\n")[0] || "Instagram reel").slice(0, 120);
  const thumb = cleanUrl(String(row.displayUrl ?? row.thumbnailUrl ?? ""));
  if (!thumb) return null;
  const owner = String(row.ownerUsername ?? "instagram").trim() || "instagram";
  const views = Number(row.videoViewCount ?? row.videoPlayCount ?? 0);
  const likes = Number(row.likesCount ?? 0);
  const likesAdj = likes < 0 ? 0 : likes;
  const tags = extractHashtags(row.hashtags, 6);
  const engagement = views > 0 ? pctEngagement(likesAdj, views) : "—";
  const { watchUrl, embedUrl } = instagramWatchEmbedFromRow(row);
  return {
    id: `ig-${shortCode || id}`,
    platform: "Instagram",
    title,
    thumbnail: thumb,
    views: views > 0 ? formatViews(views) : likesAdj > 0 ? `${formatViews(likesAdj)} likes` : "—",
    engagement,
    hashtags: tags,
    creator: `@${owner}`,
    industry,
    ...(watchUrl ? { watchUrl } : {}),
    ...(embedUrl ? { embedUrl } : {}),
  };
}

// ---------- Per-platform pipelines ----------

async function runTikTok(token: string, industry: string, diag: Diagnostic[]): Promise<{ trends: TrendDto[]; tags: string[] }> {
  const actor = Deno.env.get("APIFY_TIKTOK_ACTOR_ID")?.trim() || DEFAULT_TIKTOK_VIDEO;
  const tags = await discoverTikTok(token, industry, diag);
  const res = await apifyRunDataset(token, actor, {
    hashtags: tags,
    resultsPerPage: 5,
    shouldDownloadCovers: false,
    shouldDownloadSlideshowImages: false,
    shouldDownloadSubtitles: false,
    shouldDownloadVideos: false,
  }, WAIT_SEC);
  diag.push({ phase: "videos", actor, status: res.status, error: res.error });
  const trends: TrendDto[] = [];
  for (const row of res.rows) {
    const m = mapTikTok(row, industry);
    if (m) trends.push(m);
  }
  return { trends, tags };
}

async function runYouTube(token: string, industry: string, diag: Diagnostic[]): Promise<{ trends: TrendDto[]; tags: string[] }> {
  const actor = Deno.env.get("APIFY_YOUTUBE_ACTOR_ID")?.trim() || DEFAULT_YOUTUBE_VIDEO;
  const tags = await discoverYouTube(token, industry, diag);
  const res = await apifyRunDataset(token, actor, {
    searchQueries: tags,
    maxResults: 0,
    maxResultsShorts: 1,
    maxResultStreams: 0,
    startUrls: [],
  }, WAIT_SEC);
  diag.push({ phase: "videos", actor, status: res.status, error: res.error });
  const trends: TrendDto[] = [];
  for (const row of res.rows) {
    const m = mapYouTubeShort(row, industry);
    if (m) trends.push(m);
  }
  return { trends, tags };
}

async function runInstagram(token: string, industry: string, diag: Diagnostic[]): Promise<{ trends: TrendDto[]; tags: string[] }> {
  const actor = Deno.env.get("APIFY_INSTAGRAM_ACTOR_ID")?.trim() || DEFAULT_INSTAGRAM;
  const tags = await discoverInstagram(token, industry, actor, diag);
  const res = await apifyRunDataset(token, actor, {
    hashtags: tags,
    resultsType: "reels",
    resultsLimit: 1,
  }, WAIT_SEC);
  diag.push({ phase: "videos", actor, status: res.status, error: res.error });
  const trends: TrendDto[] = [];
  for (const row of res.rows) {
    const m = mapInstagram(row, industry);
    if (m) trends.push(m);
  }
  return { trends, tags };
}

// ---------- Handler ----------

function normalizePlatform(v: unknown): PlatformKey | null {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (s === "tiktok" || s === "youtube" || s === "instagram") return s;
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const respond = (payload: Record<string, unknown>) =>
    new Response(JSON.stringify(payload), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const body = await req.json().catch(() => ({} as Record<string, unknown>));
    const industry = typeof body.industry === "string" ? body.industry : "other";
    const platform = normalizePlatform(body.platform);
    const force = body.force === true;
    const token = Deno.env.get("APIFY_TOKEN");

    if (!platform) {
      return respond({
        trends: [],
        scrapedHashtags: [],
        source: "mock",
        diagnostics: [],
        error: "missing platform (expected 'tiktok' | 'youtube' | 'instagram')",
      });
    }

    // ---- Cache lookup ----
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supa = SUPABASE_URL && SERVICE_ROLE ? createClient(SUPABASE_URL, SERVICE_ROLE) : null;

    if (supa && !force) {
      const { data: cached } = await supa
        .from("trends_cache")
        .select("payload, expires_at")
        .eq("industry", industry)
        .eq("platform", platform)
        .maybeSingle();
      if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
        const cachedAge = Math.round(
          (Date.now() - (new Date(cached.expires_at).getTime() - CACHE_TTL_MIN * 60_000)) / 1000,
        );
        return respond({
          ...(cached.payload as Record<string, unknown>),
          cached: true,
          cachedAgeSec: cachedAge,
          expiresAt: cached.expires_at,
        });
      }
    }

    if (!token) {
      return respond({
        platform,
        trends: [],
        scrapedHashtags: [],
        source: "mock",
        diagnostics: [],
        error: "APIFY_TOKEN is not set on the social-trends Edge Function",
      });
    }

    const diag: Diagnostic[] = [];
    let trends: TrendDto[] = [];
    let tags: string[] = [];
    try {
      const run = platform === "tiktok"
        ? await runTikTok(token, industry, diag)
        : platform === "youtube"
        ? await runYouTube(token, industry, diag)
        : await runInstagram(token, industry, diag);
      trends = run.trends;
      tags = run.tags;
    } catch (e) {
      console.error("social-trends platform error", platform, e);
      return respond({
        platform,
        trends: [],
        scrapedHashtags: [],
        source: "mock",
        diagnostics: diag,
        error: String(e),
      });
    }

    const discLabels = discoveryLabels(tags);
    for (const m of trends) {
      m.hashtags = mergeHashtagLists(discLabels, m.hashtags).slice(0, 16);
    }

    const source: "live" | "mock" = trends.length > 0 || discLabels.length > 0 ? "live" : "mock";
    const responsePayload = {
      platform,
      trends,
      scrapedHashtags: discLabels,
      source,
      diagnostics: diag,
    };

    // ---- Cache write (only persist successful live results) ----
    if (supa && source === "live") {
      const expiresAt = new Date(Date.now() + CACHE_TTL_MIN * 60_000).toISOString();
      const { error: upsertErr } = await supa
        .from("trends_cache")
        .upsert(
          { industry, platform, payload: responsePayload, expires_at: expiresAt },
          { onConflict: "industry,platform" },
        );
      if (upsertErr) console.error("trends_cache upsert failed", upsertErr);
    }

    return respond({ ...responsePayload, cached: false });
  } catch (e) {
    console.error("social-trends error", e);
    return respond({
      trends: [],
      scrapedHashtags: [],
      source: "mock",
      diagnostics: [],
      error: String(e),
    });
  }
});
