// /discover — Twitter-style wall of every scraped trend, with For-you recs,
// platform filters, and per-card Remix + multi-select.
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Heart, MessageCircle, Share2, Sparkles, Loader2, Wand2, RefreshCw, Compass, Play, ExternalLink,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useRemixCart, RemixItem } from "@/contexts/RemixCartContext";
import { scoreTrends } from "@/lib/recommendations";

interface TrendRow {
  id: string;
  external_id: string;
  platform: string;
  industry: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  video_url: string | null;
  creator: string | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  hashtags: string[] | null;
  engagement_rate: number | null;
  scraped_at: string;
  raw_payload: any;
}

type Tab = "for-you" | "trending" | "latest";
type PlatformFilter = "all" | "TikTok" | "YouTube" | "Instagram";

const PAGE_SIZE = 30;

const Discover = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const { has, toggle } = useRemixCart();

  const [tab, setTab] = useState<Tab>("for-you");
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const [trends, setTrends] = useState<TrendRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [pastHashtags, setPastHashtags] = useState<string[]>([]);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [reshuffleKey, setReshuffleKey] = useState(0);

  // Pull user's previous remix history hashtags for personalisation
  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("generated_ads")
        .select("brief")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      const tags: string[] = [];
      for (const row of data ?? []) {
        const trend = (row.brief as any)?.trend;
        if (Array.isArray(trend?.hashtags)) tags.push(...trend.hashtags);
        const trends = (row.brief as any)?.trends;
        if (Array.isArray(trends)) for (const t of trends) if (Array.isArray(t?.hashtags)) tags.push(...t.hashtags);
      }
      setPastHashtags(tags);
    })();
  }, [user]);

  const loadPage = async (p: number, replace = false) => {
    setLoading(true);
    const from = p * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    let q = supabase
      .from("trends")
      .select(
        "id, external_id, platform, industry, title, description, thumbnail_url, video_url, creator, views, likes, comments, shares, hashtags, engagement_rate, scraped_at, raw_payload"
      )
      .range(from, to);
    if (tab === "latest") q = q.order("scraped_at", { ascending: false });
    else q = q.order("engagement_rate", { ascending: false, nullsFirst: false });
    const { data, error } = await q;
    if (error) {
      console.error(error);
      toast.error("Couldn't load discover feed");
      setLoading(false);
      return;
    }
    const rows = (data ?? []) as TrendRow[];
    setHasMore(rows.length === PAGE_SIZE);
    setTrends((prev) => (replace ? rows : [...prev, ...rows]));
    setLoading(false);
  };

  // Reload when tab changes
  useEffect(() => {
    setPage(0);
    loadPage(0, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const filtered = useMemo(() => {
    let list = trends;
    if (platform !== "all") {
      list = list.filter((t) => {
        const p = (t.platform || "").toLowerCase();
        if (platform === "TikTok") return p.includes("tiktok");
        if (platform === "YouTube") return p.includes("youtube");
        if (platform === "Instagram") return p.includes("instagram");
        return true;
      });
    }
    if (tab === "for-you") {
      list = scoreTrends(list, {
        industry: profile?.industry ?? null,
        pastHashtags,
      });
    }
    return list;
    // reshuffleKey forces re-score on manual refresh
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trends, platform, tab, profile?.industry, pastHashtags, reshuffleKey]);

  const toggleLike = (id: string) => {
    setLiked((p) => ({ ...p, [id]: !p[id] }));
  };

  const toggleSelect = (t: TrendRow) => {
    const item: RemixItem = {
      kind: "trend",
      id: `trend-${t.id}`,
      title: t.title,
      thumbnail: t.thumbnail_url,
      platform: t.platform,
      hashtags: t.hashtags ?? [],
      creator: t.creator,
      views: t.views,
    };
    toggle(item);
  };

  const remixOne = (t: TrendRow) => {
    sessionStorage.setItem(
      "adflow_trend",
      JSON.stringify({
        id: t.id,
        title: t.title,
        platform: t.platform,
        thumbnail: t.thumbnail_url,
        views: t.views ?? 0,
        hashtags: t.hashtags ?? [],
      })
    );
    if (user) {
      toast.success(`Remixing "${t.title.slice(0, 40)}…"`);
      navigate("/ads");
    } else {
      navigate("/auth");
    }
  };

  const share = async (t: TrendRow) => {
    const url = t.raw_payload?.webVideoUrl || t.raw_payload?.url || `${window.location.origin}/discover`;
    if (navigator.share) {
      try { await navigator.share({ title: t.title, url }); } catch {}
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  const formatCount = (n: number | null | undefined) => {
    const v = Number(n ?? 0);
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
    return String(v);
  };

  return (
    <AppLayout>
      <div className="max-w-2xl mx-auto border-x border-border min-h-screen pb-24">
        {/* Sticky header */}
        <div className="sticky top-16 z-10 bg-card/80 backdrop-blur-xl border-b border-border">
          <div className="p-4 flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-primary" />
                <h1 className="text-xl font-display font-bold">Discover</h1>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 ml-7">Every scraped trend, ranked for you. Tap Remix to turn one into an ad.</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReshuffleKey((k) => k + 1)}
              title="Refresh recommendations"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
          {/* Tabs */}
          <div className="flex">
            {(["for-you", "trending", "latest"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-3 text-sm font-medium transition-colors relative hover:bg-accent/50 ${
                  tab === t ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {t === "for-you" ? "For you" : t === "trending" ? "Trending" : "Latest"}
                {tab === t && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-12 rounded-full bg-gradient-primary" />
                )}
              </button>
            ))}
          </div>
          {/* Platform chips */}
          <div className="flex gap-1.5 px-4 pb-3 overflow-x-auto no-scrollbar">
            {(["all", "TikTok", "YouTube", "Instagram"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPlatform(p)}
                className={`shrink-0 px-3 py-1 text-xs rounded-full transition-colors border ${
                  platform === p
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {p === "all" ? "All platforms" : p}
              </button>
            ))}
          </div>
        </div>

        {/* Feed */}
        {loading && trends.length === 0 ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <Card className="m-4 p-12 text-center border-dashed">
            <Sparkles className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
            <h2 className="text-xl font-display font-semibold">Nothing to discover yet</h2>
            <p className="text-muted-foreground mt-1">Run a scrape from the Trends page to populate this feed.</p>
          </Card>
        ) : (
          <div>
            {filtered.map((t) => {
              const id = `trend-${t.id}`;
              const selected = has(id);
              const watchUrl = t.raw_payload?.webVideoUrl || t.raw_payload?.url || null;
              return (
                <article
                  key={t.id}
                  className={`px-4 py-3 border-b border-border transition-colors ${
                    selected ? "bg-primary/5" : "hover:bg-accent/20"
                  }`}
                >
                  <div className="flex gap-3">
                    <Avatar className="w-10 h-10 shrink-0">
                      <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs">
                        {(t.creator ?? t.platform ?? "T")[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 text-sm flex-wrap">
                        <span className="font-semibold truncate">{t.creator ?? "Creator"}</span>
                        <span className="text-muted-foreground truncate">@{(t.creator ?? "creator").replace(/^@/, "")}</span>
                        <span className="text-muted-foreground">·</span>
                        <Badge variant="secondary" className="h-5 text-[10px]">{t.platform}</Badge>
                        <div className="ml-auto flex items-center gap-2">
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() => toggleSelect(t)}
                            aria-label="Select for batch remix"
                          />
                        </div>
                      </div>

                      <p className="font-display font-semibold text-base mt-0.5 leading-snug">{t.title}</p>
                      {t.description && (
                        <p className="text-sm text-foreground/90 mt-1 leading-relaxed line-clamp-3">{t.description}</p>
                      )}
                      {t.hashtags && t.hashtags.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                          {t.hashtags.slice(0, 6).map((h) => (
                            <span key={h} className="text-xs text-primary">{h.startsWith("#") ? h : `#${h}`}</span>
                          ))}
                        </div>
                      )}

                      {/* Media */}
                      {t.thumbnail_url && (
                        <div className="mt-3 rounded-2xl overflow-hidden border border-border bg-foreground relative aspect-[9/16] max-h-[480px]">
                          <img
                            src={t.thumbnail_url}
                            alt={t.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div className="w-14 h-14 rounded-full bg-foreground/40 backdrop-blur-md flex items-center justify-center">
                              <Play className="w-6 h-6 text-primary-foreground fill-primary-foreground ml-0.5" />
                            </div>
                          </div>
                          <div className="absolute bottom-2 left-2 flex items-center gap-1.5 text-primary-foreground text-xs font-semibold drop-shadow">
                            <span>{formatCount(t.views)} views</span>
                            <span>·</span>
                            <span>{formatCount(t.likes)} ❤</span>
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center justify-between mt-3 max-w-md text-muted-foreground">
                        <button
                          onClick={() => toast("Comments coming soon")}
                          className="flex items-center gap-1 text-xs hover:text-primary transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          {formatCount(t.comments)}
                        </button>
                        <button
                          onClick={() => toggleLike(t.id)}
                          className={`flex items-center gap-1 text-xs transition-colors ${
                            liked[t.id] ? "text-destructive" : "hover:text-destructive"
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${liked[t.id] ? "fill-current" : ""}`} />
                          {formatCount(Number(t.likes ?? 0) + (liked[t.id] ? 1 : 0))}
                        </button>
                        <button
                          onClick={() => share(t)}
                          className="flex items-center gap-1 text-xs hover:text-primary transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        {watchUrl && (
                          <a
                            href={watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs hover:text-primary transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <Button
                          size="sm"
                          onClick={() => remixOne(t)}
                          className="bg-gradient-primary text-primary-foreground border-0 h-8"
                        >
                          <Wand2 className="w-3.5 h-3.5" /> Remix
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Load more */}
            <div className="p-6 flex justify-center">
              {hasMore ? (
                <Button
                  variant="outline"
                  disabled={loading}
                  onClick={async () => {
                    const next = page + 1;
                    setPage(next);
                    await loadPage(next);
                  }}
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Load more
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">You've reached the end · {filtered.length} trends</p>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Discover;
