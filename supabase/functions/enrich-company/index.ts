import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
const NEWS_API_KEY = Deno.env.get("NEWS_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function domainFromEmail(email: string): string | null {
  const m = email.match(/@([^@]+)$/);
  if (!m) return null;
  const d = m[1].toLowerCase().trim();
  // Skip free providers
  const free = ["gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "proton.me", "protonmail.com", "aol.com"];
  if (free.includes(d)) return null;
  return d;
}

async function scrapeWebsite(url: string): Promise<{ markdown?: string; metadata?: any } | null> {
  if (!FIRECRAWL_API_KEY) return null;
  try {
    const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: true,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return { markdown: data?.data?.markdown || data?.markdown, metadata: data?.data?.metadata || data?.metadata };
  } catch (e) {
    console.error("Firecrawl error:", e);
    return null;
  }
}

async function inferBrandWithAI(input: {
  company_name: string;
  industry: string;
  website_summary?: string;
}): Promise<any> {
  if (!LOVABLE_API_KEY) return null;
  try {
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You are a brand strategist. Infer brand context from limited info. Always return data via the provided tool.",
          },
          {
            role: "user",
            content: `Company: ${input.company_name}\nIndustry: ${input.industry}\nWebsite excerpt:\n${input.website_summary?.slice(0, 4000) || "(none — infer from name + industry)"}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "set_brand_context",
              description: "Return inferred brand context for ad recommendations.",
              parameters: {
                type: "object",
                properties: {
                  tagline: { type: "string", description: "Short 1-line brand tagline" },
                  description: { type: "string", description: "2-3 sentence company description" },
                  brand_tone: {
                    type: "string",
                    enum: ["formal", "playful", "technical", "luxury", "friendly", "bold", "minimalist"],
                  },
                  product_categories: { type: "array", items: { type: "string" }, maxItems: 6 },
                  target_audience: {
                    type: "object",
                    properties: {
                      persona: { type: "string" },
                      age_range: { type: "string" },
                      interests: { type: "array", items: { type: "string" }, maxItems: 6 },
                    },
                    required: ["persona", "age_range", "interests"],
                  },
                  competitors: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 5 },
                  hashtags: { type: "array", items: { type: "string" }, minItems: 5, maxItems: 10 },
                  brand_colors: { type: "array", items: { type: "string" }, maxItems: 5, description: "Hex colors" },
                },
                required: ["tagline", "description", "brand_tone", "product_categories", "target_audience", "competitors", "hashtags"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "set_brand_context" } },
      }),
    });
    if (!res.ok) {
      console.error("AI gateway error:", res.status, await res.text());
      return null;
    }
    const data = await res.json();
    const args = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    return args ? JSON.parse(args) : null;
  } catch (e) {
    console.error("AI inference error:", e);
    return null;
  }
}

async function fetchCompanyNews(companyName: string): Promise<any[]> {
  if (!NEWS_API_KEY) return [];
  try {
    const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(companyName)}&sortBy=publishedAt&pageSize=5&language=en&apiKey=${NEWS_API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.articles || []).slice(0, 5).map((a: any) => ({
      title: a.title,
      url: a.url,
      source: a.source?.name,
      published_at: a.publishedAt,
    }));
  } catch {
    return [];
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Invalid auth" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const body = await req.json();
    const { company_name, company_email, industry } = body;
    if (!company_name || !company_email || !industry) {
      return new Response(JSON.stringify({ error: "Missing fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const domain = domainFromEmail(company_email);
    const website_url = domain ? `https://${domain}` : null;
    const logo_url = domain ? `https://logo.clearbit.com/${domain}` : null;

    // Run scraping + news in parallel
    const [scrape, news] = await Promise.all([
      website_url ? scrapeWebsite(website_url) : Promise.resolve(null),
      fetchCompanyNews(company_name),
    ]);

    const brand = await inferBrandWithAI({
      company_name,
      industry,
      website_summary: scrape?.markdown,
    });

    const company_context = {
      enriched_at: new Date().toISOString(),
      domain,
      website_url,
      logo_url,
      website_metadata: scrape?.metadata || null,
      website_excerpt: scrape?.markdown?.slice(0, 1500) || null,
      brand: brand || null,
      news,
      sources: {
        firecrawl: !!scrape,
        ai: !!brand,
        news: news.length > 0,
        logo: !!logo_url,
      },
    };

    // Save to profile
    const { error: updErr } = await supabase
      .from("profiles")
      .update({
        company_context,
        website_url,
        avatar_url: logo_url, // use clearbit logo as default avatar if user didn't upload one
      })
      .eq("id", userId);

    if (updErr) {
      console.error("Profile update error:", updErr);
    }

    // Fire-and-forget: trigger trend scrape for this industry
    fetch(`${SUPABASE_URL}/functions/v1/scrape-trends`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SERVICE_KEY}`,
      },
      body: JSON.stringify({ industry }),
    }).catch((e) => console.error("scrape-trends trigger failed:", e));

    return new Response(JSON.stringify({ success: true, company_context }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("enrich-company error:", e);
    return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
