// Scrape trends from Apify actors (TikTok + YouTube Shorts) and upsert into the `trends` table.
// Triggered manually (POST with optional { industries: [...], platforms: ["tiktok","youtube"] }) or via cron.
// Requires APIFY_TOKEN secret. Caps each platform to ~10 results per industry per call.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Apify actor IDs
const ACTORS = {
  tiktok: "clockworks/tiktok-scraper",
  // streamers/youtube-scraper supports searchQueries + maxResultsShorts and is well-maintained
  youtube_shorts: "streamers/youtube-scraper",
};

// Hashtag/keyword seeds per industry — tune these for relevance
const SEEDS: Record<string, string[]> = {
  consumer_products: ["foodtok", "snackhack", "airfryerrecipes", "groceryhaul", "kitchenhacks"],
  technology: ["techtok", "ai", "saas", "developer", "productivity"],
  b2b_saas: ["saas", "b2b", "salesplaybook", "growth", "buildinpublic"],
  gas_energy: ["renewables", "solar", "hydrogen", "cleanenergy"],
  healthcare: ["healthtok", "medtech", "wellness", "telehealth"],
  finance: ["fintok", "personalfinance", "investing", "fintech"],
  retail: ["retail", "ecommerce", "shopwithme", "smallbusiness"],
  media: ["contentcreator", "streaming", "podcast"],
  education: ["edutok", "studytok", "learnontiktok", "edtech"],
  other: ["marketing", "branding", "ads"],
};

const APIFY_BASE = "https://api.apify.com/v2";

interface NormalizedTrend {
  external_id: string;
  platform: "TikTok" | "YouTube Shorts";
  industry: string;
  title: string;
  description?: string;
  thumbnail_url?: string;
  video_url?: string;
  creator?: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  engagement_rate: number;
  hashtags: string[];
  raw_payload: unknown;
}

// Run an Apify actor synchronously and return its dataset items
async function runActor(actorId: string, input: Record<string, unknown>, token: string): Promise<any[]> {
  const url = `${APIFY_BASE}/acts/${encodeURIComponent(actorId.replace("/", "~"))}/run-sync-get-dataset-items?token=${token}&timeout=120`;
  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!resp.ok) {
    const text = await resp.text();
    console.error(`Actor ${actorId} failed`, resp.status, text);
    return [];
  }
  return await resp.json();
}

function normalizeTikTok(item: any, industry: string): NormalizedTrend | null {
  if (!item?.id && !item?.videoMeta?.id) return null;
  const views = Number(item.playCount ?? item.stats?.playCount ?? 0);
  const likes = Number(item.diggCount ?? item.stats?.diggCount ?? 0);
  const comments = Number(item.commentCount ?? item.stats?.commentCount ?? 0);
  const shares = Number(item.shareCount ?? item.stats?.shareCount ?? 0);
  const engagement = views > 0 ? Number((((likes + comments + shares) / views) * 100).toFixed(2)) : 0;

  return {
    external_id: String(item.id ?? item.videoMeta?.id),
    platform: "TikTok",
    industry,
    title: item.text ?? item.desc ?? "Untitled TikTok",
    description: item.text ?? item.desc,
    thumbnail_url: item.videoMeta?.coverUrl ?? item.covers?.default ?? item.thumbnailUrl,
    video_url: item.webVideoUrl ?? item.shareUrl,
    creator: item.authorMeta?.name ?? item.author?.uniqueId ?? "unknown",
    views, likes, comments, shares,
    engagement_rate: engagement,
    hashtags: (item.hashtags ?? []).map((h: any) => `#${h.name ?? h}`).filter(Boolean),
    raw_payload: item,
  };
}

function normalizeYouTubeShort(item: any, industry: string): NormalizedTrend | null {
  // streamers/youtube-shorts-scraper returns a variety of field shapes — try them all
  const id = item?.id ?? item?.videoId ?? item?.shortId;
  if (!id) return null;
  const views = Number(item.viewCount ?? item.views ?? item.viewsCount ?? 0);
  const likes = Number(item.likes ?? item.likeCount ?? item.likesCount ?? 0);
  const comments = Number(item.commentsCount ?? item.commentCount ?? item.comments ?? 0);
  const engagement = views > 0 ? Number((((likes + comments) / views) * 100).toFixed(2)) : 0;
  const title = item.title ?? item.text ?? item.description ?? "Untitled Short";
  const thumb =
    item.thumbnailUrl ??
    item.thumbnail ??
    item.thumbnails?.[0]?.url ??
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return {
    external_id: String(id),
    platform: "YouTube Shorts",
    industry,
    title,
    description: item.description ?? item.text,
    thumbnail_url: thumb,
    video_url: item.url ?? `https://youtube.com/shorts/${id}`,
    creator: item.channelName ?? item.channel?.name ?? item.author ?? item.channelUsername ?? "unknown",
    views,
    likes,
    comments,
    shares: 0,
    engagement_rate: engagement,
    hashtags: Array.isArray(item.hashtags)
      ? item.hashtags.map((h: any) => (typeof h === "string" ? (h.startsWith("#") ? h : `#${h}`) : `#${h?.name ?? ""}`)).filter(Boolean)
      : [],
    raw_payload: item,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const APIFY_TOKEN = Deno.env.get("APIFY_TOKEN");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!APIFY_TOKEN) {
      return new Response(JSON.stringify({
        error: "APIFY_TOKEN not configured",
        hint: "Add APIFY_TOKEN as a secret to enable real scraping.",
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json().catch(() => ({}));
    const industries: string[] = body.industries ?? Object.keys(SEEDS);
    const platforms: string[] = body.platforms ?? ["tiktok", "youtube"];

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
    const allTrends: NormalizedTrend[] = [];
    const debug: Record<string, any> = {};

    for (const industry of industries) {
      const seeds = SEEDS[industry] ?? SEEDS.other;
      console.log(`Scraping ${industry} with seeds:`, seeds);

      // TikTok
      if (platforms.includes("tiktok")) {
        try {
          const tt = await runActor(ACTORS.tiktok, {
            hashtags: seeds,
            resultsPerPage: 10,
            shouldDownloadVideos: false,
          }, APIFY_TOKEN);
          let tikCount = 0;
          tt.forEach((item) => {
            const n = normalizeTikTok(item, industry);
            if (n) { allTrends.push(n); tikCount++; }
          });
          debug[`tiktok_${industry}`] = { rawCount: tt.length, normalized: tikCount };
        } catch (e) { console.error("TikTok scrape error", industry, e); }
      }

      // YouTube Shorts (via streamers/youtube-scraper with maxResultsShorts)
      if (platforms.includes("youtube")) {
        try {
          const yt = await runActor(ACTORS.youtube_shorts, {
            searchQueries: seeds.map((s) => `#${s}`),
            maxResults: 0,           // skip regular videos
            maxResultsShorts: 5,     // 5 shorts per search query
            maxResultStreams: 0,
            sortingOrder: "views",
          }, APIFY_TOKEN);
          let ytCount = 0;
          yt.forEach((item) => {
            const n = normalizeYouTubeShort(item, industry);
            if (n) { allTrends.push(n); ytCount++; }
          });
          debug[`youtube_${industry}`] = { rawCount: yt.length, normalized: ytCount, sample: yt[0] };
        } catch (e) { console.error("YouTube Shorts scrape error", industry, e); }
      }
    }

    if (allTrends.length === 0) {
      return new Response(JSON.stringify({
        inserted: 0,
        message: "No trends scraped",
        debug,
      }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Dedupe by (platform, external_id) — Postgres rejects upserts that hit the same key twice in one batch
    const seen = new Set<string>();
    const deduped = allTrends.filter((t) => {
      const k = `${t.platform}::${t.external_id}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    // Upsert (platform + external_id is unique)
    const { error, count } = await supabase
      .from("trends")
      .upsert(deduped, { onConflict: "platform,external_id", count: "exact" });

    if (error) {
      console.error("Upsert error", error);
      throw error;
    }

    const platformCounts = allTrends.reduce((acc: Record<string, number>, t) => {
      acc[t.platform] = (acc[t.platform] ?? 0) + 1;
      return acc;
    }, {});

    return new Response(JSON.stringify({
      inserted: count ?? allTrends.length,
      industries,
      platformCounts,
      debug,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("scrape-trends error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
