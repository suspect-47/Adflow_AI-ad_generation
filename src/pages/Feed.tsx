// TikTok-style vertical swipeable feed — public landing experience.
// Bigger cards, action rail, heart burst on like, progress dots, scroll hint.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Heart, Share2, Sparkles, ArrowDown, LogIn, Loader2, MessageCircle, Wand2, Volume2, VolumeX, Play, ExternalLink, TrendingUp, LayoutGrid } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";

interface FeedItem {
  id: string;
  kind: "ad" | "trend";
  headline: string | null;
  body: string | null;
  cta: string | null;
  image_url: string | null;
  video_url?: string | null;
  like_count: number;
  comment_count?: number;
  creator?: string | null;
  platform?: string | null;
  hashtags?: string[] | null;
  trendRaw?: any;
}

interface HeartBurst { id: number; x: number; y: number; }

const Feed = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, loading: profileLoading } = useProfile();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [bursts, setBursts] = useState<Record<string, HeartBurst[]>>({});
  const [hintVisible, setHintVisible] = useState(true);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [videoErrored, setVideoErrored] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);
  const lastTapRef = useRef<{ id: string; t: number } | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  useEffect(() => {
    (async () => {
      const [adsRes, trendsRes] = await Promise.all([
        supabase
          .from("generated_ads")
          .select("id, headline, body, cta, image_url, like_count")
          .eq("is_public", true)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("trends")
          .select("id, title, description, thumbnail_url, video_url, likes, comments, creator, platform, hashtags, engagement_rate, raw_payload")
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
        .filter((t) => t.thumbnail_url)
        .map((t) => ({
          id: `trend-${t.id}`,
          kind: "trend",
          headline: t.title,
          body: t.description ?? (t.hashtags?.slice(0, 5).join(" ") ?? null),
          cta: "Use this trend",
          image_url: t.thumbnail_url,
          video_url: t.video_url,
          like_count: Number(t.likes ?? 0),
          comment_count: Number(t.comments ?? 0),
          creator: t.creator,
          platform: t.platform,
          hashtags: t.hashtags,
          trendRaw: t,
        }));

      // Shuffle so the feed feels fresh on every visit (Fisher–Yates on the merged pool)
      const pool: FeedItem[] = [...ads, ...trends];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      // Light de-clumping: avoid 3 of the same kind in a row
      const shuffled: FeedItem[] = [];
      const remaining = [...pool];
      while (remaining.length) {
        const lastTwo = shuffled.slice(-2);
        const sameKindStreak = lastTwo.length === 2 && lastTwo[0].kind === lastTwo[1].kind ? lastTwo[0].kind : null;
        let pickIdx = remaining.findIndex((it) => it.kind !== sameKindStreak);
        if (pickIdx === -1) pickIdx = 0;
        shuffled.push(remaining.splice(pickIdx, 1)[0]);
      }
      setItems(shuffled);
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
            setPaused(false); // resume autoplay on the new active slide
            if (idx > 0) setHintVisible(false);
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
    const slide = containerRef.current?.querySelector<HTMLElement>(`[data-idx="${next}"]`);
    slide?.scrollIntoView({ behavior: "smooth" });
  };

  const burstHeart = (itemId: string, x: number, y: number) => {
    const b = { id: Date.now() + Math.random(), x, y };
    setBursts((p) => ({ ...p, [itemId]: [...(p[itemId] ?? []), b] }));
    setTimeout(() => {
      setBursts((p) => ({ ...p, [itemId]: (p[itemId] ?? []).filter((x) => x.id !== b.id) }));
    }, 900);
  };

  const toggleLike = (item: FeedItem, x?: number, y?: number) => {
    const isLiked = !liked[item.id];
    setLiked((p) => ({ ...p, [item.id]: isLiked }));
    setItems((p) => p.map((a) => a.id === item.id ? { ...a, like_count: a.like_count + (isLiked ? 1 : -1) } : a));
    if (isLiked && x !== undefined && y !== undefined) burstHeart(item.id, x, y);
  };

  const togglePlay = () => {
    setPaused((p) => {
      const next = !p;
      const item = items[activeIdx];
      const vid = item ? videoRefs.current[item.id] : null;
      if (vid) {
        if (next) vid.pause();
        else vid.play().catch(() => {});
      }
      return next;
    });
  };

  const handleSlideTap = (item: FeedItem, e: React.MouseEvent) => {
    const now = Date.now();
    const last = lastTapRef.current;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (last && last.id === item.id && now - last.t < 350) {
      // Double-tap: force-like + burst
      if (!liked[item.id]) toggleLike(item, x, y);
      else burstHeart(item.id, x, y);
      lastTapRef.current = null;
    } else {
      lastTapRef.current = { id: item.id, t: now };
      // Single-tap on a video slide → toggle play/pause after the double-tap window
      if (item.video_url && !videoErrored[item.id]) {
        setTimeout(() => {
          if (lastTapRef.current?.id === item.id && lastTapRef.current?.t === now) {
            togglePlay();
          }
        }, 280);
      }
    }
  };

  const useTrend = (item: FeedItem) => {
    if (item.trendRaw) {
      sessionStorage.setItem("adflow_trend", JSON.stringify({
        id: item.trendRaw.id,
        title: item.trendRaw.title,
        platform: item.trendRaw.platform,
        thumbnail: item.trendRaw.thumbnail_url,
        views: item.trendRaw.views ?? 0,
        hashtags: item.trendRaw.hashtags ?? [],
      }));
    }
    if (user) {
      toast.success(`Remixing "${item.headline ?? "trend"}"...`);
      navigate("/ads");
    } else {
      navigate("/auth");
    }
  };

  const remixAd = (item: FeedItem) => {
    sessionStorage.setItem(
      "adflow_remix_ad",
      JSON.stringify({
        id: item.id,
        headline: item.headline,
        body: item.body,
        cta: item.cta,
        image_url: item.image_url,
      })
    );
    if (user) {
      toast.success(`Remixing "${item.headline ?? "this ad"}"...`);
      navigate("/ads");
    } else {
      navigate("/auth");
    }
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

  // Hard-block: signed-in users with incomplete onboarding must finish before browsing.
  if (user && !profileLoading && profile && !profile.onboarding_complete) {
    return <Navigate to="/onboarding" replace />;
  }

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
      <header className="absolute top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-foreground/90 via-foreground/50 to-transparent pointer-events-none">
        <Link
          to="/"
          className="pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-foreground/40 hover:bg-foreground/60 backdrop-blur-md transition-colors"
        >
          <div className="w-7 h-7 rounded-lg bg-gradient-primary flex items-center justify-center shadow-glow">
            <Sparkles className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="text-primary-foreground font-display font-bold text-base">AdFlow</span>
        </Link>
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => {
              setMuted((m) => {
                const next = !m;
                const item = items[activeIdx];
                const vid = item ? videoRefs.current[item.id] : null;
                if (vid) {
                  vid.muted = next;
                  if (!next) vid.play().catch(() => {});
                }
                if (!next) toast.success("Sound on 🔊");
                return next;
              });
            }}
            className="w-9 h-9 rounded-full bg-foreground/40 hover:bg-foreground/60 backdrop-blur-md flex items-center justify-center text-primary-foreground transition-colors"
            aria-label={muted ? "Unmute" : "Mute"}
            title={muted ? "Tap to unmute" : "Mute"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {user ? (
            <>
              <Link
                to="/trends"
                className="hidden sm:flex items-center gap-1.5 px-3 h-9 rounded-full bg-foreground/40 hover:bg-foreground/60 backdrop-blur-md text-primary-foreground text-xs font-medium transition-colors"
              >
                <TrendingUp className="w-3.5 h-3.5" /> Trends
              </Link>
              <Link
                to="/my-ads"
                className="hidden sm:flex items-center gap-1.5 px-3 h-9 rounded-full bg-foreground/40 hover:bg-foreground/60 backdrop-blur-md text-primary-foreground text-xs font-medium transition-colors"
              >
                <LayoutGrid className="w-3.5 h-3.5" /> My Ads
              </Link>
              <Button
                asChild
                size="sm"
                className="bg-gradient-primary text-primary-foreground border-0 shadow-glow"
              >
                <Link to="/ads"><Wand2 className="w-3.5 h-3.5 mr-1" /> Generate</Link>
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="secondary">
              <Link to="/auth"><LogIn className="w-3.5 h-3.5 mr-1" /> Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      {/* Progress dots */}
      <div className="hidden sm:flex absolute right-2 top-1/2 -translate-y-1/2 z-20 flex-col gap-1.5 max-h-[60vh] overflow-hidden">
        {items.slice(0, 12).map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            className={`w-1 rounded-full transition-all ${
              i === activeIdx ? "h-6 bg-primary-foreground" : "h-1.5 bg-primary-foreground/40 hover:bg-primary-foreground/70"
            }`}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>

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
            className="h-screen w-full snap-start relative flex items-center justify-center select-none"
            onClick={(e) => handleSlideTap(item, e)}
          >
            {item.video_url && !videoErrored[item.id] ? (
              <video
                key={item.id}
                src={item.video_url}
                poster={item.image_url ?? undefined}
                className="absolute inset-0 w-full h-full object-cover"
                muted={muted}
                loop
                playsInline
                preload="metadata"
                crossOrigin="anonymous"
                ref={(el) => {
                  videoRefs.current[item.id] = el;
                  if (!el) return;
                  if (idx === activeIdx && !paused) el.play().catch(() => {});
                  else { el.pause(); }
                }}
                onError={() => setVideoErrored((p) => ({ ...p, [item.id]: true }))}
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

            {/* Pause indicator when active video is paused */}
            {item.video_url && !videoErrored[item.id] && idx === activeIdx && paused && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="w-20 h-20 rounded-full bg-foreground/50 backdrop-blur-md flex items-center justify-center animate-scale-in">
                  <Play className="w-10 h-10 text-primary-foreground fill-primary-foreground ml-1" />
                </div>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-foreground via-foreground/40 to-transparent" />

            {/* Heart bursts */}
            {(bursts[item.id] ?? []).map((b) => (
              <Heart
                key={b.id}
                className="absolute w-24 h-24 text-destructive fill-destructive pointer-events-none animate-heart-pop"
                style={{ left: b.x - 48, top: b.y - 48 }}
              />
            ))}

            {/* Top-left badge — sits below the sticky header */}
            <div className="absolute top-20 left-4 z-10 flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-md ${
                item.kind === "ad"
                  ? "bg-gradient-primary text-primary-foreground shadow-glow"
                  : "bg-foreground/40 text-primary-foreground"
              }`}>
                {item.kind === "ad" ? "✨ Brand Ad" : `🔥 Trending Now`}
              </span>
              {item.creator && (
                <span className="text-primary-foreground/80 text-xs font-medium drop-shadow">@{item.creator}</span>
              )}
            </div>

            {/* Bottom content */}
            <div className="absolute bottom-0 left-0 right-20 sm:right-24 p-6 sm:p-10 text-primary-foreground space-y-3 max-w-2xl pointer-events-none">
              <h2 className="text-2xl sm:text-4xl font-display font-bold leading-tight drop-shadow-lg line-clamp-3">
                {item.headline ?? "Untitled"}
              </h2>
              {item.body && (
                <p className="text-sm sm:text-base text-primary-foreground/90 leading-relaxed drop-shadow line-clamp-2">
                  {item.body}
                </p>
              )}
              {item.cta && (
                <div className="pointer-events-auto flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  {item.kind === "trend" ? (
                    <>
                      <Button
                        size="lg"
                        onClick={() => useTrend(item)}
                        className="mt-3 bg-gradient-primary text-primary-foreground border-0 shadow-glow"
                      >
                        <Wand2 className="w-4 h-4 mr-1.5" /> {item.cta}
                      </Button>
                      {(() => {
                        const tiktokUrl =
                          item.trendRaw?.raw_payload?.webVideoUrl ||
                          item.trendRaw?.raw_payload?.url ||
                          (item.trendRaw?.raw_payload?.id && item.creator
                            ? `https://www.tiktok.com/@${item.creator}/video/${item.trendRaw.raw_payload.id}`
                            : null);
                        return tiktokUrl ? (
                          <Button
                            asChild
                            size="lg"
                            variant="secondary"
                            className="mt-3 bg-primary-foreground/90 text-foreground hover:bg-primary-foreground"
                          >
                            <a href={tiktokUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="w-4 h-4 mr-1.5" /> Watch on {item.platform}
                            </a>
                          </Button>
                        ) : null;
                      })()}
                    </>
                  ) : (
                    <>
                      <Button
                        size="lg"
                        onClick={() => remixAd(item)}
                        className="mt-3 bg-gradient-primary text-primary-foreground border-0 shadow-glow"
                      >
                        <Wand2 className="w-4 h-4 mr-1.5" /> Remix this ad
                      </Button>
                      <Button
                        size="lg"
                        variant="secondary"
                        onClick={() => navigate(user ? "/ads" : "/auth")}
                        className="mt-3 bg-primary-foreground/90 text-foreground hover:bg-primary-foreground"
                      >
                        {item.cta}
                      </Button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Right action rail */}
            <div
              className="absolute right-3 sm:right-5 bottom-28 sm:bottom-32 flex flex-col items-center gap-5 text-primary-foreground z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={(e) => {
                  const rect = (e.currentTarget.closest("section") as HTMLElement).getBoundingClientRect();
                  toggleLike(item, e.clientX - rect.left, e.clientY - rect.top);
                }}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                aria-label="Like"
              >
                <div className={`w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition ${
                  liked[item.id] ? "bg-destructive scale-110" : "bg-foreground/40 hover:bg-foreground/60"
                }`}>
                  <Heart className={`w-6 h-6 ${liked[item.id] ? "fill-primary-foreground" : ""}`} />
                </div>
                <span className="text-xs font-semibold drop-shadow">{formatCount(item.like_count)}</span>
              </button>

              {item.comment_count !== undefined && item.comment_count > 0 && (
                <div className="flex flex-col items-center gap-1">
                  <div className="w-12 h-12 rounded-full bg-foreground/40 backdrop-blur-md flex items-center justify-center">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold drop-shadow">{formatCount(item.comment_count)}</span>
                </div>
              )}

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

              <button
                onClick={() => (item.kind === "trend" ? useTrend(item) : remixAd(item))}
                className="flex flex-col items-center gap-1 transition-transform active:scale-90"
                aria-label="Remix"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-primary backdrop-blur-md flex items-center justify-center shadow-glow">
                  <Wand2 className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold drop-shadow">Remix</span>
              </button>
            </div>

            <div className="absolute top-16 right-4 px-2 py-1 rounded-full bg-foreground/40 backdrop-blur-md text-primary-foreground text-xs font-medium">
              {idx + 1} / {items.length}
            </div>
          </section>
        ))}
      </div>

      {/* Scroll hint */}
      {hintVisible && items.length > 1 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-primary-foreground/80 text-xs flex flex-col items-center gap-1 animate-bounce pointer-events-none z-20">
          <ArrowDown className="w-4 h-4" />
          <span>Swipe up</span>
        </div>
      )}
    </div>
  );
};

export default Feed;
