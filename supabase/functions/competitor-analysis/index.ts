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

function guessDomain(name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${slug}.com`;
}

interface ScrapeResult {
  url: string;
  markdown: string | null;
  summary: string | null;
  metadata: any;
  branding: any;
  links: string[];
}

async function firecrawlScrape(url: string): Promise<ScrapeResult | null> {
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
        formats: ["markdown", "summary", "branding", "links"],
        onlyMainContent: true,
      }),
    });
    if (!res.ok) {
      console.error(`Firecrawl scrape ${url} failed:`, res.status);
      return null;
    }
    const data = await res.json();
    const d = data?.data || data;
    return {
      url,
      markdown: d?.markdown ? String(d.markdown).slice(0, 5000) : null,
      summary: d?.summary || null,
      metadata: d?.metadata || null,
      branding: d?.branding || null,
      links: Array.isArray(d?.links) ? d.links.slice(0, 30) : [],
    };
  } catch (e) {
    console.error("Firecrawl scrape error:", e);
    return null;
  }
}

async function firecrawlSearchDomain(name: string): Promise<string | null> {
  if (!FIRECRAWL_API_KEY) return null;
  try {
    const res = await fetch("https://api.firecrawl.dev/v2/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${FIRECRAWL_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: `${name} official website`,
        limit: 3,
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const results = data?.data?.web || data?.web || data?.data || [];
    const first = Array.isArray(results) ? results[0] : null;
    if (first?.url) {
      try {
        return new URL(first.url).hostname.replace(/^www\./, "");
      } catch {
        return null;
      }
    }
    return null;
  } catch (e) {
    console.error("Firecrawl search error:", e);
    return null;
  }
}

async function resolveAndScrape(name: string): Promise<{ domain: string; scrape: ScrapeResult | null }> {
  // 1) Try guessed domain
  const guessed = guessDomain(name);
  let scrape = await firecrawlScrape(`https://${guessed}`);
  if (scrape?.markdown) return { domain: guessed, scrape };

  // 2) Fall back to Firecrawl search for the real domain
  const found = await firecrawlSearchDomain(name);
  if (found && found !== guessed) {
    scrape = await firecrawlScrape(`https://${found}`);
    if (scrape?.markdown) return { domain: found, scrape };
  }
  return { domain: guessed, scrape };
}

async function fetchHeadlines(name: string): Promise<{ title: string; url: string; source: string }[]> {
  if (!NEWS_API_KEY) return [];
  try {
    const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(name)}&sortBy=publishedAt&pageSize=2&language=en&apiKey=${NEWS_API_KEY}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.articles || []).slice(0, 2).map((a: any) => ({
      title: a.title,
      url: a.url,
      source: a.source?.name || "",
    }));
  } catch {
    return [];
  }
}

async function synthesize(payload: any) {
  if (!LOVABLE_API_KEY) return null;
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
            "You are a competitive marketing strategist. You analyze a user's brand against their Fortune 500 competitors and return concrete, specific intel for ad strategy. Always use the provided tool. Be specific — name actual platforms, palettes, ad angles. No vague fluff.",
        },
        {
          role: "user",
          content: `USER BRAND:\n${JSON.stringify(payload.user_brand, null, 2)}\n\nCOMPETITORS (with scraped homepage excerpts + recent news):\n${JSON.stringify(payload.competitors, null, 2)}`,
        },
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "set_competitor_analysis",
            description: "Return competitor breakdowns + side-by-side comparison matrix.",
            parameters: {
              type: "object",
              properties: {
                competitors: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      domain: { type: "string" },
                      ticker: { type: "string", description: "Stock ticker if public, else empty string" },
                      hq: { type: "string" },
                      revenue_band: { type: "string", description: "e.g. '$10B+', '$1-10B', 'Private'" },
                      positioning: { type: "string", description: "1 line, e.g. 'Premium energy drink, athlete-led'" },
                      ad_angle: { type: "string", description: "Their typical ad angle, 1-2 sentences with specifics (palette, copy style, sponsorships)" },
                      platforms: { type: "array", items: { type: "string" }, description: "Their dominant ad platforms, e.g. ['TikTok', 'YouTube']" },
                      price_tier: { type: "string", enum: ["budget", "mass", "premium", "luxury"] },
                      brand_tone: { type: "string" },
                      target_audience: { type: "string" },
                      content_style: { type: "string" },
                      ad_cadence: { type: "string", description: "e.g. 'Daily', 'Weekly campaign drops'" },
                      differentiation_tips: {
                        type: "array",
                        items: { type: "string" },
                        minItems: 2,
                        maxItems: 3,
                        description: "How the user's brand can specifically differentiate against this competitor",
                      },
                    },
                    required: ["name", "domain", "ticker", "hq", "revenue_band", "positioning", "ad_angle", "platforms", "price_tier", "brand_tone", "target_audience", "content_style", "ad_cadence", "differentiation_tips"],
                    additionalProperties: false,
                  },
                },
                user_summary: {
                  type: "object",
                  properties: {
                    brand_tone: { type: "string" },
                    target_audience: { type: "string" },
                    content_style: { type: "string" },
                    ad_cadence: { type: "string" },
                    price_tier: { type: "string", enum: ["budget", "mass", "premium", "luxury"] },
                  },
                  required: ["brand_tone", "target_audience", "content_style", "ad_cadence", "price_tier"],
                  additionalProperties: false,
                },
              },
              required: ["competitors", "user_summary"],
              additionalProperties: false,
            },
          },
        },
      ],
      tool_choice: { type: "function", function: { name: "set_competitor_analysis" } },
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    console.error("AI gateway error:", res.status, t);
    if (res.status === 429) throw new Error("RATE_LIMIT");
    if (res.status === 402) throw new Error("PAYMENT_REQUIRED");
    return null;
  }
  const data = await res.json();
  const args = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  return args ? JSON.parse(args) : null;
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

    const body = await req.json().catch(() => ({}));
    const manualNames: string[] = Array.isArray(body?.competitors) ? body.competitors.filter(Boolean).slice(0, 5) : [];

    // Fetch profile
    const { data: profile, error: profErr } = await supabase
      .from("profiles")
      .select("company_name, industry, company_context")
      .eq("id", userId)
      .maybeSingle();

    if (profErr || !profile) {
      return new Response(JSON.stringify({ error: "Profile not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ctx: any = profile.company_context || {};
    const brand: any = ctx.brand || {};
    const inferred: string[] = Array.isArray(brand.competitors) ? brand.competitors : [];
    const names = (manualNames.length > 0 ? manualNames : inferred).slice(0, 5);

    if (names.length === 0) {
      return new Response(
        JSON.stringify({ error: "No competitors known. Send { competitors: [...] } to provide manually." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Per-competitor enrichment in parallel — Firecrawl is the source of truth
    const enriched = await Promise.all(
      names.map(async (name) => {
        const [{ domain, scrape }, headlines] = await Promise.all([
          resolveAndScrape(name),
          fetchHeadlines(name),
        ]);
        const branding: any = scrape?.branding || {};
        return {
          name,
          domain,
          // Prefer Firecrawl-extracted logo, fall back to Clearbit
          logo_url: branding?.logo || branding?.images?.logo || `https://logo.clearbit.com/${domain}`,
          favicon_url: branding?.images?.favicon || null,
          colors: branding?.colors || null,
          fonts: Array.isArray(branding?.fonts) ? branding.fonts.slice(0, 3).map((f: any) => f?.family).filter(Boolean) : [],
          page_title: scrape?.metadata?.title || null,
          page_description: scrape?.metadata?.description || null,
          summary: scrape?.summary || null,
          homepage_excerpt: scrape?.markdown,
          notable_links: (scrape?.links || []).filter((l: string) =>
            /\/(about|product|press|news|brand|story|mission|company|investor)/i.test(l),
          ).slice(0, 8),
          headlines,
          firecrawl_success: !!scrape?.markdown,
        };
      }),
    );

    const synth = await synthesize({
      user_brand: {
        company_name: profile.company_name,
        industry: profile.industry,
        tagline: brand.tagline,
        description: brand.description,
        brand_tone: brand.brand_tone,
        target_audience: brand.target_audience,
        product_categories: brand.product_categories,
      },
      competitors: enriched.map((c) => ({
        name: c.name,
        domain: c.domain,
        page_title: c.page_title,
        page_description: c.page_description,
        firecrawl_summary: c.summary,
        homepage_excerpt: c.homepage_excerpt?.slice(0, 2500),
        brand_colors: c.colors,
        brand_fonts: c.fonts,
        notable_links: c.notable_links,
        recent_headlines: c.headlines.map((h) => h.title),
      })),
    });

    if (!synth) {
      return new Response(JSON.stringify({ error: "AI synthesis failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Merge Firecrawl-extracted assets into AI output
    const merged = synth.competitors.map((c: any) => {
      const match = enriched.find((e) => e.name.toLowerCase() === c.name.toLowerCase());
      return {
        ...c,
        logo_url: match?.logo_url || `https://logo.clearbit.com/${guessDomain(c.name)}`,
        headlines: match?.headlines || [],
        brand_colors: match?.colors || null,
        firecrawl_success: match?.firecrawl_success || false,
      };
    });

    // Merge with existing competitors_detail — append new, update by name (case-insensitive), keep prior entries.
    const existingDetail: any = ctx.competitors_detail || null;
    const existingList: any[] = Array.isArray(existingDetail?.competitors) ? existingDetail.competitors : [];
    const mergedNames = new Set(merged.map((c: any) => c.name.toLowerCase()));
    const preserved = existingList.filter((c: any) => !mergedNames.has(String(c.name || "").toLowerCase()));
    const combined = [...preserved, ...merged];

    const competitors_detail = {
      analyzed_at: new Date().toISOString(),
      competitors: combined,
      user_summary: synth.user_summary || existingDetail?.user_summary,
    };

    const updated_context = { ...ctx, competitors_detail };
    const { error: updErr } = await supabase
      .from("profiles")
      .update({ company_context: updated_context })
      .eq("id", userId);
    if (updErr) console.error("Profile update error:", updErr);

    return new Response(JSON.stringify({ success: true, competitors_detail }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("competitor-analysis error:", e);
    const msg = e?.message || "Unknown error";
    const status = msg === "RATE_LIMIT" ? 429 : msg === "PAYMENT_REQUIRED" ? 402 : 500;
    return new Response(JSON.stringify({ error: msg }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
