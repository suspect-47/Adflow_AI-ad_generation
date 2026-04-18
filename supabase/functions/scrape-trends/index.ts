// Scrape trends from Apify actors (TikTok, YouTube Shorts) and upsert into the `trends` table.
// Triggered manually (POST with optional { industries: [...] }) or via cron.
// Requires APIFY_TOKEN secret. Caps each platform to 10 results per industry per call.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

// ---- CONFIG: replace these actor IDs once you pick your Apify actors ----
const ACTORS = {
  tiktok: "clockworks/tiktok-scraper",          // popular TikTok scraper
  youtube_shorts: "streamers/youtube-scraper",  // popular YouTube scraper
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
  const url = `${APIFY_BASE}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${token}&timeout=120`;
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

function normalizeYouTube(item: any, industry: string): NormalizedTrend | null {
  if (!item?.id && !item?.videoId) return null;
  const views = Number(item.viewCount ?? item.views ?? 0);
  const likes = Number(item.likes ?? item.likeCount ?? 0);
  const comments = Number(item.commentsCount ?? item.commentCount ?? 0);
  const engagement = views > 0 ? Number((((likes + comments) / views) * 100).toFixed(2)) : 0;

  return {
    external_id: String(item.id ?? item.videoId),
    platform: "YouTube Shorts",
    industry,
    title: item.title ?? "Untitled Short",
    description: item.description,
    thumbnail_url: item.thumbnailUrl ?? item.thumbnail,
    video_url: item.url ?? `https://youtube.com/shorts/${item.id ?? item.videoId}`,
    creator: item.channelName ?? item.author ?? "unknown",
    views, likes, comments, shares: 0,
    engagement_rate: engagement,
    hashtags: (item.hashtags ?? []).map((h: string) => h.startsWith("#") ? h : `#${h}`),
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
        hint: "Add APIFY_TOKEN as a secret to enable real scraping. The trends table is ready and waiting.",
      }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const body = await req.json().catch(() => ({}));
    const industries: string[] = body.industries ?? Object.keys(SEEDS);

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
    const allTrends: NormalizedTrend[] = [];

    for (const industry of industries) {
      const seeds = SEEDS[industry] ?? SEEDS.other;
      console.log(`Scraping ${industry} with seeds:`, seeds);

      // TikTok
      try {
        const tt = await runActor(ACTORS.tiktok, {
          hashtags: seeds,
          resultsPerPage: 10,
          shouldDownloadVideos: false,
        }, APIFY_TOKEN);
        tt.forEach((item) => {
          const n = normalizeTikTok(item, industry);
          if (n) allTrends.push(n);
        });
      } catch (e) { console.error("TikTok scrape error", industry, e); }

      // YouTube Shorts
      try {
        const yt = await runActor(ACTORS.youtube_shorts, {
          searchKeywords: seeds.map((s) => `${s} shorts`),
          maxResults: 10,
        }, APIFY_TOKEN);
        yt.forEach((item) => {
          const n = normalizeYouTube(item, industry);
          if (n) allTrends.push(n);
        });
      } catch (e) { console.error("YouTube scrape error", industry, e); }
    }

    if (allTrends.length === 0) {
      return new Response(JSON.stringify({ inserted: 0, message: "No trends scraped" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Upsert (platform + external_id is unique)
    const { error, count } = await supabase
      .from("trends")
      .upsert(allTrends, { onConflict: "platform,external_id", count: "exact" });

    if (error) {
      console.error("Upsert error", error);
      throw error;
    }

    return new Response(JSON.stringify({ inserted: count ?? allTrends.length, industries }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("scrape-trends error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
