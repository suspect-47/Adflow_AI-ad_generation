// Generate ad brief (structured) + AI image, returns { brief, image_url }
import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";

const GATEWAY = "https://ai.gateway.lovable.dev/v1/chat/completions";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { messages, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // 1) Extract structured ad brief via tool calling
    const trendsArr: any[] = Array.isArray(context?.trends) ? context.trends : [];
    const adsArr: any[] = Array.isArray(context?.ads) ? context.ads : [];

    const fusionBlock =
      trendsArr.length + adsArr.length > 1
        ? `\n\nFUSE these ${trendsArr.length + adsArr.length} inspirations into ONE coherent ad:\n` +
          trendsArr.map((t, i) => `  Trend ${i + 1}: "${t.title}" (${t.platform ?? "?"}; #${(t.hashtags ?? []).join(" #")})`).join("\n") +
          (trendsArr.length && adsArr.length ? "\n" : "") +
          adsArr.map((a, i) => `  Reference ad ${i + 1}: "${a.headline ?? ""}" — ${a.body ?? ""}`).join("\n")
        : context?.trend
          ? `, inspired by the trending content "${context.trend.title}"`
          : "";

    const briefSys = `You are an expert ad copywriter. Based on the conversation, generate a single ad concept for ${context?.company ?? "the company"} (${context?.industry ?? "general"} industry)${fusionBlock}. Be punchy, modern, and on-brand.`;

    const briefResp = await fetch(GATEWAY, {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: briefSys },
          ...messages,
          { role: "user", content: "Now produce the final ad brief." },
        ],
        tools: [{
          type: "function",
          function: {
            name: "create_ad",
            description: "Produce a finished ad concept",
            parameters: {
              type: "object",
              properties: {
                headline: { type: "string", description: "Punchy headline, max 60 chars" },
                body: { type: "string", description: "Body copy, 1–2 sentences" },
                cta: { type: "string", description: "Call to action button, 2–4 words" },
                image_prompt: { type: "string", description: "Detailed visual prompt for the ad image, vivid and modern, no text in image" },
                style: { type: "string", description: "Visual style descriptor" },
              },
              required: ["headline", "body", "cta", "image_prompt"],
              additionalProperties: false,
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "create_ad" } },
      }),
    });

    if (briefResp.status === 429) return new Response(JSON.stringify({ error: "Rate limit. Try again shortly." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (briefResp.status === 402) return new Response(JSON.stringify({ error: "AI credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    if (!briefResp.ok) {
      const t = await briefResp.text();
      console.error("brief gen failed", briefResp.status, t);
      throw new Error("Brief generation failed");
    }

    const briefJson = await briefResp.json();
    const toolCall = briefJson.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No structured brief returned");
    const brief = JSON.parse(toolCall.function.arguments);

    // 2) Generate image with Nano Banana
    let image_url: string | null = null;
    try {
      const imgResp = await fetch(GATEWAY, {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-image",
          messages: [{
            role: "user",
            content: `Create a stunning, modern advertisement visual: ${brief.image_prompt}. Photographic, high contrast, brand-ready, no text or typography in the image.`,
          }],
          modalities: ["image", "text"],
        }),
      });
      if (imgResp.ok) {
        const imgJson = await imgResp.json();
        image_url = imgJson.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? null;
      } else {
        console.error("image gen failed", imgResp.status, await imgResp.text());
      }
    } catch (e) {
      console.error("image gen exception", e);
    }

    return new Response(JSON.stringify({ brief, image_url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ad-generate error", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
