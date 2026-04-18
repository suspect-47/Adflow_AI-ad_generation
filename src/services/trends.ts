import { supabase } from "@/integrations/supabase/client";

export const INDUSTRY_LABELS: Record<string, string> = {
  technology: "Technology",
  consumer_products: "Consumer Products",
  gas_energy: "Gas & Energy",
  b2b_saas: "B2B SaaS",
  healthcare: "Healthcare",
  finance: "Finance",
  retail: "Retail",
  media: "Media",
  education: "Education",
  other: "Other",
};

export interface Trend {
  id: string;
  platform: "TikTok" | "YouTube Shorts" | "Instagram";
  title: string;
  thumbnail: string;
  views: string;
  engagement: string;
  hashtags: string[];
  creator: string;
  industry: string;
  /** Page URL from Apify (TikTok webVideoUrl, YouTube watch URL, Instagram reel URL). */
  watchUrl?: string;
  /** Embed URL for inline player (from Apify-derived ids / shortCodes). */
  embedUrl?: string;
}

const makeThumb = (i: number) => `https://images.unsplash.com/photo-${[
  "1611162617213-7d7a39e9b1d7",
  "1556905055-8f358a7a47b2",
  "1556909114-f6e7ad7d3136",
  "1576091160550-2173dba999ef",
  "1542838132-92c53300491e",
  "1606787366850-de6330128bfc",
  "1504674900247-0877df9cc836",
  "1565299624946-b28f40a0ae38",
  "1567620905732-2d1ec7ab7445",
  "1572441713132-51c75654db73",
  "1546069901-ba9599a7e63c",
  "1473093295043-cdd812d0e601",
][i % 12]}?w=600&h=900&fit=crop`;

const TRENDS_BY_INDUSTRY: Record<string, Omit<Trend, "industry">[]> = {
  consumer_products: [
    { id: "1", platform: "TikTok", title: "Air-fryer 3-ingredient snacks", thumbnail: makeThumb(0), views: "12.4M", engagement: "8.2%", hashtags: ["#AirFryer", "#SnackHack", "#FoodTok"], creator: "@chefmaya" },
    { id: "2", platform: "YouTube Shorts", title: "Pantry staples that lasted 2 years", thumbnail: makeThumb(3), views: "4.1M", engagement: "6.8%", hashtags: ["#Pantry", "#HomeCook"], creator: "@kitchenlab" },
    { id: "3", platform: "Instagram", title: "Sustainable packaging unboxing", thumbnail: makeThumb(2), views: "2.9M", engagement: "11.1%", hashtags: ["#Sustainable", "#Unboxing"], creator: "@ecoreviewer" },
    { id: "4", platform: "TikTok", title: "Coffee shop drinks at home", thumbnail: makeThumb(5), views: "8.7M", engagement: "9.4%", hashtags: ["#CoffeeTok", "#Recipe"], creator: "@brewathome" },
    { id: "5", platform: "YouTube Shorts", title: "Plant-based swaps you can taste-test", thumbnail: makeThumb(7), views: "3.5M", engagement: "7.2%", hashtags: ["#PlantBased", "#FoodReview"], creator: "@greenbites" },
    { id: "6", platform: "TikTok", title: "Grocery haul for $50", thumbnail: makeThumb(11), views: "5.6M", engagement: "10.3%", hashtags: ["#Budget", "#Grocery"], creator: "@savvyshopper" },
  ],
  technology: [
    { id: "1", platform: "TikTok", title: "AI tools that 10x your workflow", thumbnail: makeThumb(1), views: "15.2M", engagement: "9.1%", hashtags: ["#AI", "#Productivity"], creator: "@techleads" },
    { id: "2", platform: "YouTube Shorts", title: "Build a SaaS in 60 seconds", thumbnail: makeThumb(4), views: "6.8M", engagement: "7.5%", hashtags: ["#SaaS", "#Startup"], creator: "@buildinpublic" },
    { id: "3", platform: "Instagram", title: "Day in the life of a remote engineer", thumbnail: makeThumb(8), views: "3.2M", engagement: "8.9%", hashtags: ["#DevLife", "#Remote"], creator: "@codercam" },
    { id: "4", platform: "TikTok", title: "Hidden Mac shortcuts", thumbnail: makeThumb(9), views: "11.4M", engagement: "12.1%", hashtags: ["#Mac", "#Tips"], creator: "@applepro" },
  ],
  b2b_saas: [
    { id: "1", platform: "YouTube Shorts", title: "How we onboard 1000 enterprise users", thumbnail: makeThumb(2), views: "1.2M", engagement: "5.4%", hashtags: ["#Onboarding", "#SaaS"], creator: "@growthlabs" },
    { id: "2", platform: "TikTok", title: "Cold email that booked 47 demos", thumbnail: makeThumb(6), views: "2.8M", engagement: "8.7%", hashtags: ["#Sales", "#B2B"], creator: "@saleshacker" },
    { id: "3", platform: "TikTok", title: "PLG funnel teardown", thumbnail: makeThumb(10), views: "950K", engagement: "6.2%", hashtags: ["#PLG", "#Growth"], creator: "@pmplaybook" },
  ],
  gas_energy: [
    { id: "1", platform: "YouTube Shorts", title: "Inside a hydrogen plant", thumbnail: makeThumb(3), views: "2.1M", engagement: "5.8%", hashtags: ["#Energy", "#Hydrogen"], creator: "@energyfuture" },
    { id: "2", platform: "TikTok", title: "Solar payback in 5 years?", thumbnail: makeThumb(7), views: "4.5M", engagement: "9.3%", hashtags: ["#Solar", "#Renewables"], creator: "@cleanwatts" },
  ],
};

const FALLBACK: Omit<Trend, "industry">[] = [
  { id: "f1", platform: "TikTok", title: "Brand storytelling that converts", thumbnail: makeThumb(0), views: "5.4M", engagement: "8.0%", hashtags: ["#Marketing"], creator: "@brandlab" },
  { id: "f2", platform: "YouTube Shorts", title: "Hooks that stop the scroll", thumbnail: makeThumb(4), views: "3.2M", engagement: "7.1%", hashtags: ["#Content"], creator: "@hooksdaily" },
  { id: "f3", platform: "Instagram", title: "UGC that doesn't feel like ads", thumbnail: makeThumb(8), views: "6.8M", engagement: "10.2%", hashtags: ["#UGC"], creator: "@adlab" },
];

function mockTrends(industry: string | null): Trend[] {
  const key = industry || "other";
  const list = (industry && TRENDS_BY_INDUSTRY[industry]) || FALLBACK;
  return list.map((t) => ({ ...t, industry: key }));
}

export type PlatformKey = "tiktok" | "youtube" | "instagram";

export type PlatformDiagnostic = {
  phase: "discovery" | "videos";
  actor: string;
  status?: string;
  error?: string;
};

export type PlatformStatus = {
  platform: PlatformKey;
  source: "live" | "mock";
  trendsCount: number;
  hashtagsCount: number;
  /** Invocation-level error (network, function crash, missing token). */
  error?: string;
  /** Per-actor diagnostics returned by the Edge Function. */
  diagnostics: PlatformDiagnostic[];
  /** True if served from server-side cache (skipped Apify). */
  cached?: boolean;
  /** Approx age of cached response in seconds. */
  cachedAgeSec?: number;
  /** ISO expiry timestamp for the cached entry. */
  expiresAt?: string;
};

export type GetTrendsResult = {
  trends: Trend[];
  scrapedHashtags: string[];
  /** `live` = at least one platform returned live data; `mock` = all 3 failed/empty. */
  source: "live" | "mock" | "partial";
  /** Per-platform outcome for surfacing in the UI. */
  platforms: PlatformStatus[];
  /** True if every live platform was served from cache. */
  allCached: boolean;
};

type EdgeResponse = {
  platform?: PlatformKey;
  trends?: Trend[];
  scrapedHashtags?: string[];
  source?: "live" | "mock";
  diagnostics?: PlatformDiagnostic[];
  error?: string;
  cached?: boolean;
  cachedAgeSec?: number;
  expiresAt?: string;
};

async function fetchPlatform(
  platform: PlatformKey,
  industry: string,
  force: boolean,
): Promise<PlatformStatus & { trends: Trend[]; scrapedHashtags: string[] }> {
  try {
    const { data, error } = await supabase.functions.invoke("social-trends", {
      body: { industry, platform, force },
    });
    if (error) throw error;
    const payload = (data ?? {}) as EdgeResponse;
    const trends = Array.isArray(payload.trends) ? payload.trends : [];
    const scrapedHashtags = Array.isArray(payload.scrapedHashtags) ? payload.scrapedHashtags : [];
    const source: "live" | "mock" =
      payload.source === "live" || trends.length > 0 || scrapedHashtags.length > 0 ? "live" : "mock";
    return {
      platform,
      source,
      trendsCount: trends.length,
      hashtagsCount: scrapedHashtags.length,
      diagnostics: payload.diagnostics ?? [],
      ...(payload.error ? { error: payload.error } : {}),
      ...(typeof payload.cached === "boolean" ? { cached: payload.cached } : {}),
      ...(typeof payload.cachedAgeSec === "number" ? { cachedAgeSec: payload.cachedAgeSec } : {}),
      ...(payload.expiresAt ? { expiresAt: payload.expiresAt } : {}),
      trends,
      scrapedHashtags,
    };
  } catch (e) {
    console.error(`social-trends invoke failed (${platform})`, e);
    return {
      platform,
      source: "mock",
      trendsCount: 0,
      hashtagsCount: 0,
      diagnostics: [],
      error: e instanceof Error ? e.message : String(e),
      trends: [],
      scrapedHashtags: [],
    };
  }
}

/** Dedupe hashtags across platforms by normalized key. */
function mergeHashtags(lists: string[][]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of lists) {
    for (const raw of list) {
      const k = raw.replace(/^#+/u, "").trim().toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(raw.startsWith("#") ? raw : `#${raw}`);
    }
  }
  return out;
}

/** Interleave so the grid shows a mix of platforms instead of all of one. */
function interleave<T>(a: T[], b: T[], c: T[]): T[] {
  const out: T[] = [];
  const n = Math.max(a.length, b.length, c.length);
  for (let i = 0; i < n; i++) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
    if (i < c.length) out.push(c[i]);
  }
  return out;
}

/**
 * Fan out to 3 per-platform Edge calls in parallel; merge and track per-platform status.
 * Pass `force=true` to bypass the 10-minute server-side cache and re-scrape Apify.
 */
export const getTrends = async (industry: string | null, force = false): Promise<GetTrendsResult> => {
  const key = industry ?? "other";
  const [tt, yt, ig] = await Promise.all([
    fetchPlatform("tiktok", key, force),
    fetchPlatform("youtube", key, force),
    fetchPlatform("instagram", key, force),
  ]);

  const trends = interleave(tt.trends, yt.trends, ig.trends);
  const scrapedHashtags = mergeHashtags([tt.scrapedHashtags, yt.scrapedHashtags, ig.scrapedHashtags]);
  const statuses: PlatformStatus[] = [tt, yt, ig].map(({ trends: _t, scrapedHashtags: _h, ...s }) => s);

  const liveCount = statuses.filter((s) => s.source === "live").length;
  if (liveCount === 0) {
    return { trends: mockTrends(industry), scrapedHashtags: [], source: "mock", platforms: statuses, allCached: false };
  }

  const livePlatforms = statuses.filter((s) => s.source === "live");
  const allCached = livePlatforms.length > 0 && livePlatforms.every((s) => s.cached === true);
  const source: "live" | "partial" = liveCount === 3 ? "live" : "partial";
  return { trends, scrapedHashtags, source, platforms: statuses, allCached };
};
