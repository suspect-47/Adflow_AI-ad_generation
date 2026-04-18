import { useEffect, useRef, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, Sparkles, Wand2, Download, Copy, RefreshCw, Save, Loader2, Bot, User as UserIcon } from "lucide-react";
import { Trend } from "@/services/trends";
import { celebratePublish } from "@/components/PublishCelebration";

const GEN_STAGES = [
  "Analyzing your brand...",
  "Studying the trend...",
  "Writing punchy copy...",
  "Painting the visual...",
  "Polishing the details...",
];

interface AdBrief {
  headline: string;
  body: string;
  cta: string;
  image_prompt: string;
  style?: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = ["Make it funnier", "Target Gen Z", "Add urgency", "More premium tone", "Emphasize sustainability"];

interface RemixAdRef { id: string; headline: string | null; body: string | null; cta: string | null; image_url: string | null; }
interface RemixTrendRef { id: string; title: string; platform?: string | null; thumbnail?: string | null; views?: any; hashtags?: string[]; creator?: string | null; }

const GenerateAd = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: "assistant", content: `Hi! I'll help you craft a winning ad${profile?.company_name ? ` for ${profile.company_name}` : ""}. What product or campaign are we promoting?` },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [ad, setAd] = useState<AdBrief | null>(null);
  const [adImage, setAdImage] = useState<string | null>(null);
  const [trendContext, setTrendContext] = useState<Trend | null>(null);
  const [trendBatch, setTrendBatch] = useState<RemixTrendRef[]>([]);
  const [adBatch, setAdBatch] = useState<RemixAdRef[]>([]);
  const [stageIdx, setStageIdx] = useState(0);
  const [revealKey, setRevealKey] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Cycle status pills while generating
  useEffect(() => {
    if (!generating) return;
    setStageIdx(0);
    const t = setInterval(() => setStageIdx((i) => (i + 1) % GEN_STAGES.length), 1800);
    return () => clearInterval(t);
  }, [generating]);

  useEffect(() => {
    // 1) Multi-item batch (highest priority)
    const batch = sessionStorage.getItem("adflow_remix_batch");
    if (batch) {
      try {
        const items = JSON.parse(batch) as Array<{ kind: "trend" | "ad"; id: string; title: string; thumbnail: string | null; platform?: string | null; hashtags?: string[]; creator?: string | null; views?: any; body?: string | null; cta?: string | null; }>;
        const trends: RemixTrendRef[] = [];
        const ads: RemixAdRef[] = [];
        for (const it of items) {
          if (it.kind === "trend") {
            trends.push({ id: it.id, title: it.title, platform: it.platform, thumbnail: it.thumbnail, views: it.views, hashtags: it.hashtags, creator: it.creator });
          } else {
            ads.push({ id: it.id, headline: it.title, body: it.body ?? null, cta: it.cta ?? null, image_url: it.thumbnail });
          }
        }
        setTrendBatch(trends);
        setAdBatch(ads);
        sessionStorage.removeItem("adflow_remix_batch");
        const titles = items.map((i) => `"${i.title.slice(0, 40)}"`).join(", ");
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `You picked ${items.length} inspirations: ${titles}. I'll fuse them into one campaign — tell me about your product, audience, and the vibe.` },
        ]);
        return;
      } catch (e) {
        console.error("bad remix batch", e);
      }
    }

    // 2) Single ad remix
    const adRemix = sessionStorage.getItem("adflow_remix_ad");
    if (adRemix) {
      try {
        const a: RemixAdRef = JSON.parse(adRemix);
        setAdBatch([a]);
        sessionStorage.removeItem("adflow_remix_ad");
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `Remixing the ad "${a.headline ?? "(untitled)"}" — I'll keep the spirit but make it yours. What's the angle for your version?` },
        ]);
        return;
      } catch (e) { console.error(e); }
    }

    // 3) Single trend (legacy)
    const stored = sessionStorage.getItem("adflow_trend");
    if (stored) {
      const t: Trend = JSON.parse(stored);
      setTrendContext(t);
      sessionStorage.removeItem("adflow_trend");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `I see you picked the trending "${t.title}" (${t.platform}, ${t.views} views). Want me to build the ad around this trend? Tell me about your product.` },
      ]);
    }
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || streaming) return;
    const newMessages: ChatMsg[] = [...messages, { role: "user", content: text }];
    setMessages(newMessages);
    setInput("");
    setStreaming(true);

    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ad-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: newMessages,
          context: {
            company: profile?.company_name,
            industry: profile?.industry,
            trend: trendContext,
            trends: trendBatch,
            ads: adBatch,
          },
        }),
      });

      if (resp.status === 429) { toast.error("Rate limit hit. Please wait a moment."); setStreaming(false); return; }
      if (resp.status === 402) { toast.error("AI credits exhausted. Add credits in Settings → Workspace → Usage."); setStreaming(false); return; }
      if (!resp.ok || !resp.body) throw new Error("Stream failed");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      let done = false;
      while (!done) {
        const { value, done: d } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") { done = true; break; }
          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              assistantText += delta;
              setMessages((prev) => {
                const copy = [...prev];
                copy[copy.length - 1] = { role: "assistant", content: assistantText };
                return copy;
              });
            }
          } catch { buffer = line + "\n" + buffer; break; }
        }
      }

      // Auto-trigger ad generation if user asked for it
      if (/generate|create|make|design/i.test(text) || messages.length > 4) {
        await generateAd([...newMessages, { role: "assistant", content: assistantText }]);
      }
    } catch (e: any) {
      toast.error(e.message || "Chat failed");
    } finally {
      setStreaming(false);
    }
  };

  const generateAd = async (msgs?: ChatMsg[]) => {
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("ad-generate", {
        body: {
          messages: msgs ?? messages,
          context: {
            company: profile?.company_name,
            industry: profile?.industry,
            trend: trendContext,
            trends: trendBatch,
            ads: adBatch,
          },
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAd(data.brief);
      setAdImage(data.image_url);
      setRevealKey((k) => k + 1);
      toast.success("Ad generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  const saveAd = async (publish = false) => {
    if (!ad || !user) return;
    const { error } = await supabase.from("generated_ads").insert({
      user_id: user.id,
      headline: ad.headline,
      body: ad.body,
      cta: ad.cta,
      image_prompt: ad.image_prompt,
      image_url: adImage,
      brief: ad as any,
      is_public: publish,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    if (publish) {
      celebratePublish();
      toast.success("Live on the feed 🎉", {
        action: { label: "View", onClick: () => window.open("/feed", "_blank") },
      });
    } else {
      toast.success("Saved to your library");
    }
  };

  const copyAd = () => {
    if (!ad) return;
    navigator.clipboard.writeText(`${ad.headline}\n\n${ad.body}\n\n${ad.cta}`);
    toast.success("Copied to clipboard");
  };

  return (
    <AppLayout>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] h-[calc(100vh-4rem)]">
        {/* CENTER: Ad canvas */}
        <div className="overflow-y-auto p-6 bg-gradient-soft">
          <div className="max-w-3xl mx-auto space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-display font-bold">Generate Ad</h1>
                <p className="text-muted-foreground mt-1">Brief the AI on the right. Your ad appears here.</p>
              </div>
              <Button
                onClick={() => generateAd()}
                disabled={generating || messages.length < 2}
                className="bg-gradient-primary text-primary-foreground border-0 animate-gradient"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />} Generate
              </Button>
            </div>

            {trendContext && (
              <Card className="p-3 flex items-center gap-3 bg-accent/40 border-primary/20">
                <img src={trendContext.thumbnail} className="w-12 h-12 rounded-lg object-cover" alt="" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-primary font-medium">Building from trend</p>
                  <p className="text-sm font-semibold truncate">{trendContext.title}</p>
                </div>
                <Badge variant="secondary">{trendContext.platform}</Badge>
              </Card>
            )}

            {(trendBatch.length > 0 || adBatch.length > 0) && (
              <Card className="p-3 bg-accent/40 border-primary/20">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-primary font-medium">
                    Fusing {trendBatch.length + adBatch.length} inspirations
                  </p>
                  <Badge variant="secondary">batch remix</Badge>
                </div>
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {[...trendBatch, ...adBatch].map((it: any, i) => (
                    <div key={i} className="shrink-0 w-14 h-14 rounded-lg overflow-hidden border border-border bg-muted">
                      {it.thumbnail || it.image_url ? (
                        <img src={it.thumbnail ?? it.image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-primary flex items-center justify-center">
                          <Sparkles className="w-4 h-4 text-primary-foreground" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Card className={`overflow-hidden shadow-elegant border-border/50 transition-all ${generating ? "animate-pulse-border" : ""}`}>
              {generating ? (
                <div className="aspect-[4/5] bg-gradient-canvas flex items-center justify-center relative overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage: "linear-gradient(110deg, transparent 30%, hsl(var(--primary-foreground) / 0.25) 50%, transparent 70%)",
                      backgroundSize: "200% 100%",
                    }}
                  >
                    <div className="w-full h-full animate-shimmer-x" style={{
                      backgroundImage: "linear-gradient(110deg, transparent 30%, hsl(var(--primary-foreground) / 0.25) 50%, transparent 70%)",
                      backgroundSize: "200% 100%",
                    }} />
                  </div>
                  <div className="text-center text-primary-foreground relative z-10 px-6">
                    <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" />
                    <div className="space-y-2 min-h-[3rem]">
                      {GEN_STAGES.map((s, i) => (
                        <p
                          key={s}
                          className={`font-semibold transition-all duration-500 ${
                            i === stageIdx ? "opacity-100 scale-100" : "opacity-0 scale-95 absolute"
                          }`}
                        >
                          {s}
                        </p>
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-1.5 mt-4">
                      {GEN_STAGES.map((_, i) => (
                        <div
                          key={i}
                          className={`h-1 rounded-full transition-all ${
                            i <= stageIdx ? "w-6 bg-primary-foreground" : "w-3 bg-primary-foreground/30"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : ad ? (
                <>
                  <div key={revealKey} className="aspect-[4/5] relative overflow-hidden bg-gradient-canvas animate-scale-in">
                    {adImage ? (
                      <img src={adImage} alt={ad.headline} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-primary-foreground/60">
                        <Sparkles className="w-16 h-16" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/30 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6 text-primary-foreground">
                      <h2 className="text-3xl font-display font-bold leading-tight animate-fade-in">{ad.headline}</h2>
                      <p className="mt-2 text-primary-foreground/90 leading-relaxed animate-fade-in" style={{ animationDelay: "0.15s", animationFillMode: "backwards" }}>{ad.body}</p>
                      <Button className="mt-4 bg-primary-foreground text-foreground hover:bg-primary-foreground/90 animate-fade-in" style={{ animationDelay: "0.3s", animationFillMode: "backwards" }}>
                        {ad.cta}
                      </Button>
                    </div>
                  </div>
                  <div className="p-4 flex flex-wrap gap-2 border-t border-border">
                    <Button size="sm" variant="outline" onClick={() => generateAd()}><RefreshCw className="w-3.5 h-3.5" /> Regenerate</Button>
                    <Button size="sm" variant="outline" onClick={copyAd}><Copy className="w-3.5 h-3.5" /> Copy copy</Button>
                    {adImage && (
                      <Button size="sm" variant="outline" asChild>
                        <a href={adImage} download target="_blank" rel="noopener noreferrer"><Download className="w-3.5 h-3.5" /> Download</a>
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="ml-auto" onClick={() => saveAd(false)}>
                      <Save className="w-3.5 h-3.5" /> Save
                    </Button>
                    <Button size="sm" className="bg-gradient-primary text-primary-foreground border-0" onClick={() => saveAd(true)}>
                      <Sparkles className="w-3.5 h-3.5" /> Publish to Feed
                    </Button>
                  </div>
                </>
              ) : (
                <div className="aspect-[4/5] bg-gradient-canvas flex items-center justify-center">
                  <div className="text-center text-primary-foreground p-8">
                    <Wand2 className="w-12 h-12 mx-auto mb-3 opacity-90" />
                    <p className="font-display font-bold text-2xl">Your ad will appear here</p>
                    <p className="text-sm opacity-80 mt-2">Chat with AdFlow to brief the AI →</p>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>

        {/* RIGHT: Chatbot */}
        <div className="border-l border-border bg-card flex flex-col h-full">
          <div className="p-4 border-b border-border flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
              <Bot className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <p className="font-semibold text-sm">AdFlow Assistant</p>
              <p className="text-xs text-muted-foreground">AI ad strategist</p>
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  m.role === "user" ? "bg-secondary" : "bg-gradient-primary"
                }`}>
                  {m.role === "user" ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5 text-primary-foreground" />}
                </div>
                <div className={`rounded-2xl px-3 py-2 text-sm max-w-[85%] ${
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.content || "..."}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-border space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  disabled={streaming}
                  className="text-xs px-2.5 py-1 rounded-full bg-accent text-accent-foreground hover:bg-accent/70 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Brief the AI..."
                disabled={streaming}
              />
              <Button type="submit" size="icon" disabled={streaming || !input.trim()} className="bg-gradient-primary text-primary-foreground border-0 shrink-0">
                {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default GenerateAd;
