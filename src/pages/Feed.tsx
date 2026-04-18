// TikTok-style vertical swipeable feed — public landing experience.
// Shows published ads first, then falls back to scraped trends so the feed is always populated.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Heart, Share2, Sparkles, ArrowUp, ArrowDown, LogIn, Loader2, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

interface FeedItem {
  id: string;
  kind: "ad" | "trend";
  headline: string | null;
  body: string | null;
  cta: string | null;
  image_url: string | null;
  video_url?: string | null;
  like_count: number;
  creator?: string | null;
  platform?: string | null;
  hashtags?: string[] | null;
}

const Feed = () => {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      // Fetch published ads + scraped trends in parallel
      const [adsRes, trendsRes] = await Promise.all([
        supabase
          .from("generated_ads")
          .select("id, headline, body, cta, image_url, like_count")
          .eq("is_public", true)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("trends")
          .select("id, title, description, thumbnail_url, video_url, likes, creator, platform, hashtags, engagement_rate")
          .order("engagement_rate", { ascending: false })
          .limit(40),
      ]);

      if (adsRes.error) console.error(adsRes.error);
      if (trendsRes.error) console.error(trendsRes.error);

      const ads: FeedItem[] = (adsRes.data ?? []).map((a) => ({
        id: `ad-${a.id}`,
        kind: "ad",
        headline: a.headline,
        body: a.body,
        cta: a.cta,
        image_url: a.image_url,
        like_count: a.like_count,
      }));

      const trends: FeedItem[] = (trendsRes.data ?? [])
        .filter((t) => t.thumbnail_url) // only items with media
        .map((t) => ({
          id: `trend-${t.id}`,
          kind: "trend",
          headline: t.title,
          body: t.description ?? (t.hashtags?.slice(0, 5).join(" ") ?? null),
          cta: "Use in Ad",
          image_url: t.thumbnail_url,
          video_url: t.video_url,
          like_count: Number(t.likes ?? 0),
          creator: t.creator,
          platform: t.platform,
          hashtags: t.hashtags,
        }));

      // Interleave: published ads first, then trends
      setItems([...ads, ...trends]);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const slides = root.querySelectorAll<HTMLElement>("[data-slide]");
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio > 0.6) {
            const idx = Number((e.target as HTMLElement).dataset.idx);
            setActiveIdx(idx);
          }
        });
      },
      { root, threshold: [0.6] }
    );
    slides.forEach((s) => obs.observe(s));
    return () => obs.disconnect();
  }, [items]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); goTo(activeIdx + 1); }
      if (e.key === "ArrowUp") { e.preventDefault(); goTo(activeIdx - 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIdx, items.length]);

  const goTo = (idx: number) => {
    const next = Math.max(0, Math.min(items.length - 1, idx));
    const root = containerRef.current;
    if (!root) return;
    const slide = root.querySelector<HTMLElement>(`[data-idx="${next}"]`);
    slide?.scrollIntoView({ behavior: "smooth" });
  };

  const toggleLike = (item: FeedItem) => {
    const isLiked = !liked[item.id];
    setLiked((p) => ({ ...p, [item.id]: isLiked }));
    setItems((p) => p.map((a) => a.id === item.id ? { ...a, like_count: a.like_count + (isLiked ? 1 : -1) } : a));
  };

  const share = async (item: FeedItem) => {
    const url = `${window.location.origin}/feed#${item.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: item.headline ?? "Ad", url }); } catch {}
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  const formatCount = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-foreground flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-foreground" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="h-screen w-screen bg-foreground flex flex-col items-center justify-center text-primary-foreground p-6 text-center">
        <Sparkles className="w-12 h-12 mb-4 text-primary" />
        <h1 className="text-3xl font-display font-bold">Feed is loading up</h1>
        <p className="mt-2 text-primary-foreground/70 max-w-md">No content yet — sign in to generate your first ad.</p>
        <Button asChild className="mt-6 bg-gradient-primary text-primary-foreground border-0">
          <Link to="/auth">Get started</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-foreground overflow-hidden">
      <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-foreground/80 to-transparent pointer-events-none">
        <Link to="/" className="pointer-events-auto flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-primary-foreground font-display font-bold text-lg">AdFlow</span>
        </Link>
        <Button asChild size="sm" variant="secondary" className="pointer-events-auto">
          <Link to="/auth"><LogIn className="w-3.5 h-3.5 mr-1" /> Sign in</Link>
        </Button>
      </header>

      <div
        ref={containerRef}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar"
      >
        {items.map((item, idx) => (
          <section
            key={item.id}
            data-slide
            data-idx={idx}
            id={item.id}
            className="h-screen w-full snap-start relative flex items-center justify-center"
          >
            {item.video_url ? (
              <video
                src={item.video_url}
                poster={item.image_url ?? undefined}
                className="absolute inset-0 w-full h-full object-cover"
                muted
                loop
                playsInline
                preload="metadata"
                autoPlay={idx === activeIdx}
                ref={(el) => {
                  if (!el) return;
                  if (idx === activeIdx) el.play().catch(() => {});
                  else { el.pause(); el.currentTime = 0; }
                }}
              />
            ) : item.image_url ? (
              <img
                src={item.image_url}
                alt={item.headline ?? ""}
                className="absolute inset-0 w-full h-full object-cover"
                referrerPolicy="no-referrer"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-canvas" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/40 to-foreground/10" />

            {/* Top-left badge */}
            <div className="absolute top-16 left-4 z-10 flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md ${
                item.kind === "ad"
                  ? "bg-gradient-primary text-primary-foreground"
                  : "bg-foreground/40 text-primary-foreground"
              }`}>
                {item.kind === "ad" ? "✨ Published Ad" : `🔥 ${item.platform ?? "Trend"}`}
              </span>
              {item.creator && (
                <span className="text-primary-foreground/80 text-xs font-medium drop-shadow">@{item.creator}</span>
              )}
            </div>

            <div className="absolute bottom-0 left-0 right-20 p-6 sm:p-10 text-primary-foreground space-y-3 max-w-2xl">
              <h2 className="text-2xl sm:text-4xl font-display font-bold leading-tight drop-shadow-lg line-clamp-3">
                {item.headline ?? "Untitled"}
              </h2>
              {item.body && (
                <p className="text-sm sm:text-base text-primary-foreground/90 leading-relaxed drop-shadow line-clamp-2">
                  {item.body}
                </p>
              )}
              {item.cta && (
                <Button
                  asChild={item.kind === "trend"}
                  size="lg"
                  className="mt-3 bg-gradient-primary text-primary-foreground border-0"
                >
                  {item.kind === "trend" ? (
                    <Link to="/auth">
                      {item.cta} <ExternalLink className="w-4 h-4 ml-1" />
                    </Link>
                  ) : (
                    <span>{item.cta}</span>
                  )}
                </Button>
              )}
            </div>

            <div className="absolute right-3 sm:right-5 bottom-28 sm:bottom-32 flex flex-col items-center gap-5 text-primary-foreground">
              <button
                onClick={() => toggleLike(item)}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                aria-label="Like"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition ${
                  liked[item.id] ? "bg-destructive" : "bg-foreground/40 hover:bg-foreground/60"
                }`}>
                  <Heart className={`w-6 h-6 ${liked[item.id] ? "fill-primary-foreground" : ""}`} />
                </div>
                <span className="text-xs font-semibold drop-shadow">{formatCount(item.like_count)}</span>
              </button>
              <button
                onClick={() => share(item)}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                aria-label="Share"
              >
                <div className="w-12 h-12 rounded-full bg-foreground/40 hover:bg-foreground/60 backdrop-blur-md flex items-center justify-center">
                  <Share2 className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold drop-shadow">Share</span>
              </button>
            </div>

            <div className="absolute top-16 right-4 px-2 py-1 rounded-full bg-foreground/40 backdrop-blur-md text-primary-foreground text-xs font-medium">
              {idx + 1} / {items.length}
            </div>
          </section>
        ))}
      </div>

      <div className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 flex-col gap-2 z-20">
        <Button
          variant="secondary"
          size="icon"
          onClick={() => goTo(activeIdx - 1)}
          disabled={activeIdx === 0}
          className="rounded-full shadow-lg"
        >
          <ArrowUp className="w-4 h-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => goTo(activeIdx + 1)}
          disabled={activeIdx === items.length - 1}
          className="rounded-full shadow-lg"
        >
          <ArrowDown className="w-4 h-4" />
        </Button>
      </div>

      {activeIdx === 0 && items.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-primary-foreground/70 text-xs flex items-center gap-1.5 animate-bounce pointer-events-none">
          <ArrowDown className="w-3 h-3" /> Swipe up for more
        </div>
      )}
    </div>
  );
};

export default Feed;
