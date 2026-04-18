// Streaming chat for ad-brief conversation
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { messages, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const trendsArr: any[] = Array.isArray(context?.trends) ? context.trends : [];
    const adsArr: any[] = Array.isArray(context?.ads) ? context.ads : [];

    const fusionBlock =
      trendsArr.length + adsArr.length > 1
        ? `\n\nThe user wants to FUSE ${trendsArr.length + adsArr.length} inspirations into one campaign:\n` +
          trendsArr.map((t, i) => `  Trend ${i + 1}: "${t.title}" (${t.platform ?? "?"}, hashtags: ${(t.hashtags ?? []).join(" ")})`).join("\n") +
          (trendsArr.length && adsArr.length ? "\n" : "") +
          adsArr.map((a, i) => `  Ad ${i + 1}: "${a.headline ?? "(untitled)"}" — ${a.body ?? ""}`).join("\n") +
          `\nYour job is to identify the COMMON THREAD and propose ONE coherent ad concept that blends them.`
        : context?.trend
          ? `\n- Building from trending content: "${context.trend.title}" (${context.trend.platform}, ${context.trend.views} views, hashtags: ${context.trend.hashtags?.join(" ")})`
          : "";

    const sys = `You are AdFlow, an expert AI ad strategist. Help the user craft a compelling ad through conversation.

Company context:
- Company: ${context?.company ?? "unknown"}
- Industry: ${context?.industry ?? "unknown"}${fusionBlock}

Be concise, energetic, and concrete. Ask focused questions to learn: product, target audience, key benefit, tone, and platform. Keep replies under 3 short sentences. When you have enough, suggest the user click "Generate" or say so explicitly.`;

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: sys }, ...messages],
        stream: true,
      }),
    });

    if (resp.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limit" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (resp.status === 402) {
      return new Response(JSON.stringify({ error: "Payment required" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (!resp.ok) {
      const t = await resp.text();
      console.error("AI gateway", resp.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(resp.body, { headers: { ...corsHeaders, "Content-Type": "text/event-stream" } });
  } catch (e) {
    console.error("ad-chat error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
