// Industry news edge function — uses NEWS_API_KEY (NewsAPI.org) when set, otherwise returns curated mock data scoped to the user's industry.
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

const QUERIES: Record<string, string> = {
  technology: "technology OR software OR AI",
  consumer_products: "consumer goods OR food industry OR CPG",
  gas_energy: "energy OR oil OR renewable OR gas",
  b2b_saas: "SaaS OR enterprise software OR B2B",
  healthcare: "healthcare OR pharma OR medtech",
  finance: "finance OR fintech OR banking",
  retail: "retail OR ecommerce",
  media: "media OR streaming OR entertainment",
  education: "education OR edtech",
  other: "business",
};

const MOCK: Record<string, Array<{ title: string; source: string; description: string }>> = {
  consumer_products: [
    { title: "Plant-based snack brands hit record sales in Q3", source: "FoodBiz Daily", description: "Consumer demand for healthier snacks continues to climb across North America." },
    { title: "Sustainable packaging mandates loom in EU", source: "Retail Wire", description: "New regulations could reshape how CPG brands ship to European markets." },
    { title: "Coffee giant unveils refillable cup program", source: "Beverage Insider", description: "Reusable packaging is becoming a competitive differentiator." },
    { title: "Air-fryer category sees 40% YoY growth", source: "Kitchen Trends", description: "Compact appliances continue to dominate consumer kitchens." },
    { title: "DTC food brands pivot to retail shelves", source: "Modern Retail", description: "Digital-first brands chase profitability through traditional channels." },
  ],
  technology: [
    { title: "AI startup raises $200M to challenge incumbents", source: "TechCrunch", description: "New entrant claims breakthrough in inference efficiency." },
    { title: "Open-source models close gap with proprietary giants", source: "The Verge", description: "Performance benchmarks show convergence." },
    { title: "Cloud spend tightens as enterprises seek efficiency", source: "Wired", description: "FinOps emerges as a critical discipline." },
  ],
  b2b_saas: [
    { title: "PLG playbook evolves for enterprise buyers", source: "SaaStr", description: "Top-down sales returns as buyers consolidate vendors." },
    { title: "AI-native SaaS startups command premium multiples", source: "Crunchbase News", description: "Investors flock to applied AI." },
  ],
  gas_energy: [
    { title: "Hydrogen hubs receive new federal funding", source: "Energy Wire", description: "Clean energy buildout accelerates." },
    { title: "Natural gas prices stabilize ahead of winter", source: "Reuters Energy", description: "Storage levels near 5-year highs." },
  ],
};

const FALLBACK = [
  { title: "Marketing leaders shift budgets to AI-driven channels", source: "AdAge", description: "Brands rebalance spend amid efficiency mandates." },
  { title: "Short-form video drives 70% of brand discovery", source: "Marketing Brew", description: "TikTok and Shorts dominate Gen Z funnels." },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { industry } = await req.json();
    const NEWS_API_KEY = Deno.env.get("NEWS_API_KEY");

    if (NEWS_API_KEY) {
      const q = QUERIES[industry] ?? QUERIES.other;
      const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&language=en&sortBy=publishedAt&pageSize=10&apiKey=${NEWS_API_KEY}`;
      const r = await fetch(url);
      if (r.ok) {
        const json = await r.json();
        const articles = (json.articles ?? []).map((a: any) => ({
          title: a.title,
          source: a.source?.name ?? "News",
          url: a.url,
          publishedAt: a.publishedAt,
          description: a.description,
        }));
        return new Response(JSON.stringify({ articles }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // Mock fallback
    const items = MOCK[industry] ?? FALLBACK;
    const articles = items.map((m, i) => ({
      ...m,
      url: "#",
      publishedAt: new Date(Date.now() - i * 3600 * 1000 * 6).toISOString(),
    }));
    return new Response(JSON.stringify({ articles }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("industry-news error", e);
    return new Response(JSON.stringify({ articles: [], error: String(e) }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
