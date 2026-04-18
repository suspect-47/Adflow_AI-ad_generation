// Pre-warms the trends_cache for every industry × platform combination by invoking
// social-trends with force=true. Designed to run on a pg_cron schedule (~every 8 min)
// so the 10-minute TTL cache never expires for end users.
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

const INDUSTRIES = [
  "technology",
  "consumer_products",
  "gas_energy",
  "b2b_saas",
  "healthcare",
  "finance",
  "retail",
  "media",
  "education",
  "other",
];

const PLATFORMS = ["tiktok", "youtube", "instagram"] as const;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Optional body filters: { industries?: string[], platforms?: string[] }
  const body = await req.json().catch(() => ({} as Record<string, unknown>));
  const industries = Array.isArray(body.industries) && body.industries.length
    ? (body.industries as string[]).filter((i) => INDUSTRIES.includes(i))
    : INDUSTRIES;
  const platforms = Array.isArray(body.platforms) && body.platforms.length
    ? (body.platforms as string[]).filter((p) => (PLATFORMS as readonly string[]).includes(p))
    : [...PLATFORMS];

  const target = `${SUPABASE_URL}/functions/v1/social-trends`;
  const started = Date.now();
  const results: Array<{ industry: string; platform: string; ok: boolean; error?: string }> = [];

  // Sequential to avoid hammering Apify all at once. Each call ~10–30s; full run is best-effort.
  for (const industry of industries) {
    for (const platform of platforms) {
      try {
        const r = await fetch(target, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${SERVICE_ROLE}`,
            "apikey": SERVICE_ROLE,
          },
          body: JSON.stringify({ industry, platform, force: true }),
        });
        results.push({ industry, platform, ok: r.ok, ...(r.ok ? {} : { error: `HTTP ${r.status}` }) });
      } catch (e) {
        results.push({
          industry,
          platform,
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
  }

  return new Response(
    JSON.stringify({
      ranSec: Math.round((Date.now() - started) / 1000),
      total: results.length,
      ok: results.filter((r) => r.ok).length,
      failed: results.filter((r) => !r.ok).length,
      results,
    }),
    { headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
});
