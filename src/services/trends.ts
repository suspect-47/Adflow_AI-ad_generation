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
  platform: "TikTok" | "YouTube Shorts";
  title: string;
  thumbnail: string;
  views: string;
  engagement: string;
  hashtags: string[];
  creator: string;
  industry: string;
}

const gradients = [
  "from-pink-500 via-rose-400 to-orange-400",
  "from-violet-500 via-purple-400 to-fuchsia-400",
  "from-cyan-500 via-blue-400 to-indigo-500",
  "from-emerald-500 via-teal-400 to-cyan-400",
  "from-amber-500 via-orange-400 to-red-400",
  "from-indigo-500 via-blue-400 to-purple-500",
];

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
    { id: "3", platform: "TikTok", title: "Sustainable packaging unboxing", thumbnail: makeThumb(2), views: "2.9M", engagement: "11.1%", hashtags: ["#Sustainable", "#Unboxing"], creator: "@ecoreviewer" },
    { id: "4", platform: "TikTok", title: "Coffee shop drinks at home", thumbnail: makeThumb(5), views: "8.7M", engagement: "9.4%", hashtags: ["#CoffeeTok", "#Recipe"], creator: "@brewathome" },
    { id: "5", platform: "YouTube Shorts", title: "Plant-based swaps you can taste-test", thumbnail: makeThumb(7), views: "3.5M", engagement: "7.2%", hashtags: ["#PlantBased", "#FoodReview"], creator: "@greenbites" },
    { id: "6", platform: "TikTok", title: "Grocery haul for $50", thumbnail: makeThumb(11), views: "5.6M", engagement: "10.3%", hashtags: ["#Budget", "#Grocery"], creator: "@savvyshopper" },
  ],
  technology: [
    { id: "1", platform: "TikTok", title: "AI tools that 10x your workflow", thumbnail: makeThumb(1), views: "15.2M", engagement: "9.1%", hashtags: ["#AI", "#Productivity"], creator: "@techleads" },
    { id: "2", platform: "YouTube Shorts", title: "Build a SaaS in 60 seconds", thumbnail: makeThumb(4), views: "6.8M", engagement: "7.5%", hashtags: ["#SaaS", "#Startup"], creator: "@buildinpublic" },
    { id: "3", platform: "TikTok", title: "Day in the life of a remote engineer", thumbnail: makeThumb(8), views: "3.2M", engagement: "8.9%", hashtags: ["#DevLife", "#Remote"], creator: "@codercam" },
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
  { id: "f3", platform: "TikTok", title: "UGC that doesn't feel like ads", thumbnail: makeThumb(8), views: "6.8M", engagement: "10.2%", hashtags: ["#UGC"], creator: "@adlab" },
];

import { supabase } from "@/integrations/supabase/client";

export const getTrends = async (industry: string | null): Promise<Trend[]> => {
  // Try real scraped data from Supabase first
  if (industry) {
    const { data, error } = await supabase
      .from("trends")
      .select("id, platform, industry, title, thumbnail_url, views, engagement_rate, hashtags, creator")
      .eq("industry", industry as any)
      .order("engagement_rate", { ascending: false })
      .limit(24);

    if (!error && data && data.length > 0) {
      return data.map((t): Trend => ({
        id: t.id,
        platform: (t.platform === "TikTok" || t.platform === "YouTube Shorts") ? t.platform : "TikTok",
        title: t.title,
        thumbnail: t.thumbnail_url || makeThumb(0),
        views: formatCount(Number(t.views ?? 0)),
        engagement: `${Number(t.engagement_rate ?? 0).toFixed(1)}%`,
        hashtags: t.hashtags ?? [],
        creator: t.creator ?? "unknown",
        industry: t.industry,
      }));
    }
  }

  // Fallback: mock data while scraper hasn't populated this industry yet
  await new Promise((r) => setTimeout(r, 250));
  const list = (industry && TRENDS_BY_INDUSTRY[industry]) || FALLBACK;
  return list.map((t) => ({ ...t, industry: industry || "other" }));
};

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}
