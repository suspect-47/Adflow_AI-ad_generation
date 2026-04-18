// TikTok-style vertical swipeable ad feed — public landing experience.
// Renders one ad per viewport, snap-scrolls vertically, supports keyboard arrows + touch.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Heart, Share2, Sparkles, ArrowUp, ArrowDown, LogIn, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

interface PublicAd {
  id: string;
  headline: string | null;
  body: string | null;
  cta: string | null;
  image_url: string | null;
  like_count: number;
}

const Feed = () => {
  const [ads, setAds] = useState<PublicAd[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("generated_ads")
        .select("id, headline, body, cta, image_url, like_count")
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) toast.error(error.message);
      setAds(data ?? []);
      setLoading(false);
    })();
  }, []);

  // Track which slide is in view via IntersectionObserver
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
  }, [ads]);

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); goTo(activeIdx + 1); }
      if (e.key === "ArrowUp") { e.preventDefault(); goTo(activeIdx - 1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIdx, ads.length]);

  const goTo = (idx: number) => {
    const next = Math.max(0, Math.min(ads.length - 1, idx));
    const root = containerRef.current;
    if (!root) return;
    const slide = root.querySelector<HTMLElement>(`[data-idx="${next}"]`);
    slide?.scrollIntoView({ behavior: "smooth" });
  };

  const toggleLike = (ad: PublicAd) => {
    const isLiked = !liked[ad.id];
    setLiked((p) => ({ ...p, [ad.id]: isLiked }));
    setAds((p) => p.map((a) => a.id === ad.id ? { ...a, like_count: a.like_count + (isLiked ? 1 : -1) } : a));
    // Optimistic UI; persistence would need a likes table — keep client-only for now
  };

  const share = async (ad: PublicAd) => {
    const url = `${window.location.origin}/feed#${ad.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: ad.headline ?? "Ad", url }); } catch {}
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen bg-foreground flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-foreground" />
      </div>
    );
  }

  if (ads.length === 0) {
    return (
      <div className="h-screen w-screen bg-foreground flex flex-col items-center justify-center text-primary-foreground p-6 text-center">
        <Sparkles className="w-12 h-12 mb-4 text-primary" />
        <h1 className="text-3xl font-display font-bold">No public ads yet</h1>
        <p className="mt-2 text-primary-foreground/70 max-w-md">Be the first to create and publish an ad to the showcase feed.</p>
        <Button asChild className="mt-6 bg-gradient-primary text-primary-foreground border-0">
          <Link to="/auth">Get started</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-foreground overflow-hidden">
      {/* Top brand bar */}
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

      {/* Vertical snap-scroll container */}
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar"
      >
        {ads.map((ad, idx) => (
          <section
            key={ad.id}
            data-slide
            data-idx={idx}
            id={ad.id}
            className="h-screen w-full snap-start relative flex items-center justify-center"
          >
            {/* Background image full-bleed */}
            {ad.image_url ? (
              <img
                src={ad.image_url}
                alt={ad.headline ?? ""}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-canvas" />
            )}

            {/* Dark gradient for text legibility */}
            <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/30 to-foreground/10" />

            {/* Copy overlay (left/bottom) */}
            <div className="absolute bottom-0 left-0 right-20 p-6 sm:p-10 text-primary-foreground space-y-3 max-w-2xl">
              <h2 className="text-3xl sm:text-5xl font-display font-bold leading-tight drop-shadow-lg">
                {ad.headline ?? "Untitled"}
              </h2>
              {ad.body && (
                <p className="text-base sm:text-lg text-primary-foreground/90 leading-relaxed drop-shadow">
                  {ad.body}
                </p>
              )}
              {ad.cta && (
                <Button size="lg" className="mt-3 bg-gradient-primary text-primary-foreground border-0 animate-gradient">
                  {ad.cta}
                </Button>
              )}
            </div>

            {/* TikTok-style action rail (right) */}
            <div className="absolute right-3 sm:right-5 bottom-28 sm:bottom-32 flex flex-col items-center gap-5 text-primary-foreground">
              <button
                onClick={() => toggleLike(ad)}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                aria-label="Like"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition ${
                  liked[ad.id] ? "bg-destructive" : "bg-foreground/40 hover:bg-foreground/60"
                }`}>
                  <Heart className={`w-6 h-6 ${liked[ad.id] ? "fill-primary-foreground" : ""}`} />
                </div>
                <span className="text-xs font-semibold drop-shadow">{ad.like_count}</span>
              </button>
              <button
                onClick={() => share(ad)}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                aria-label="Share"
              >
                <div className="w-12 h-12 rounded-full bg-foreground/40 hover:bg-foreground/60 backdrop-blur-md flex items-center justify-center">
                  <Share2 className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold drop-shadow">Share</span>
              </button>
            </div>

            {/* Position indicator */}
            <div className="absolute top-16 right-4 px-2 py-1 rounded-full bg-foreground/40 backdrop-blur-md text-primary-foreground text-xs font-medium">
              {idx + 1} / {ads.length}
            </div>
          </section>
        ))}
      </div>

      {/* Desktop nav arrows */}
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
          disabled={activeIdx === ads.length - 1}
          className="rounded-full shadow-lg"
        >
          <ArrowDown className="w-4 h-4" />
        </Button>
      </div>

      {/* Swipe hint (first visit) */}
      {activeIdx === 0 && ads.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-primary-foreground/70 text-xs flex items-center gap-1.5 animate-bounce pointer-events-none">
          <ArrowDown className="w-3 h-3" /> Swipe up for more
        </div>
      )}
    </div>
  );
};

export default Feed;
