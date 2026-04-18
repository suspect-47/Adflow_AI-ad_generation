// /discover — unified social wall: scraped Trends + published Community ads,
// switched via top-level tab (?tab=community persists state).
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Heart, MessageCircle, Share2, Sparkles, Loader2, Wand2, RefreshCw, Compass, Play,
  ExternalLink, BadgeCheck, Repeat2,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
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

type FeedKind = "trends" | "community";
type TrendTab = "for-you" | "trending" | "latest";
type PlatformFilter = "all" | "TikTok" | "YouTube" | "Instagram";
type CommunityTab = "for-you" | "following";

const PAGE_SIZE = 30;

const Discover = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialKind = (searchParams.get("tab") === "community" ? "community" : "trends") as FeedKind;
  const [kind, setKind] = useState<FeedKind>(initialKind);

  // Keep URL in sync with the top-level tab
  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (kind === "community") next.set("tab", "community");
    else next.delete("tab");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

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
              <p className="text-xs text-muted-foreground mt-0.5 ml-7">
                Trends from across the web + ads remixed by the community.
              </p>
            </div>
          </div>
          {/* Top-level Trends / Community switcher */}
          <div className="flex">
            {(["trends", "community"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={`flex-1 py-3 text-sm font-medium transition-colors relative hover:bg-accent/50 ${
                  kind === k ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {k === "trends" ? "Trends" : "Community"}
                {kind === k && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-1 w-16 rounded-full bg-gradient-primary" />
                )}
              </button>
            ))}
          </div>
        </div>

        {kind === "trends" ? <TrendsFeed /> : <CommunityFeed />}
      </div>
    </AppLayout>
  );
};

// ============================================================
// TRENDS FEED — scraped social posts
// ============================================================
const TrendsFeed = () => {
  const { user } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const { has, toggle } = useRemixCart();

  const [tab, setTab] = useState<TrendTab>("for-you");
  const [platform, setPlatform] = useState<PlatformFilter>("all");
  const [trends, setTrends] = useState<TrendRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [pastHashtags, setPastHashtags] = useState<string[]>([]);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [reshuffleKey, setReshuffleKey] = useState(0);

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
      toast.error("Couldn't load trends");
      setLoading(false);
      return;
    }
    const rows = (data ?? []) as TrendRow[];
    setHasMore(rows.length === PAGE_SIZE);
    setTrends((prev) => (replace ? rows : [...prev, ...rows]));
    setLoading(false);
  };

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trends, platform, tab, profile?.industry, pastHashtags, reshuffleKey]);

  const toggleLike = (id: string) => setLiked((p) => ({ ...p, [id]: !p[id] }));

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
    <>
      {/* Sub-tabs + reshuffle */}
      <div className="sticky top-[152px] z-[9] bg-card/80 backdrop-blur-xl border-b border-border">
        <div className="flex items-center">
          {(["for-you", "trending", "latest"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors relative hover:bg-accent/50 ${
                tab === t ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {t === "for-you" ? "For you" : t === "trending" ? "Trending" : "Latest"}
              {tab === t && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-10 rounded-full bg-primary" />
              )}
            </button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setReshuffleKey((k) => k + 1)}
            title="Refresh recommendations"
            className="mr-2"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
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
    </>
  );
};

// ============================================================
// COMMUNITY FEED — published ads from other users
// ============================================================
interface Post {
  id: string;
  user_id: string;
  headline: string | null;
  body: string | null;
  cta: string | null;
  image_url: string | null;
  like_count: number;
  created_at: string;
  author_name: string;
  author_handle: string;
  author_avatar: string | null;
}

const CommunityFeed = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { has, toggle } = useRemixCart();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [reposted, setReposted] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState<CommunityTab>("for-you");

  const remixPost = (post: Post) => {
    sessionStorage.setItem(
      "adflow_remix_ad",
      JSON.stringify({
        id: post.id,
        headline: post.headline,
        body: post.body,
        cta: post.cta,
        image_url: post.image_url,
      })
    );
    if (user) {
      toast.success(`Remixing "${post.headline ?? "this ad"}"...`);
      navigate("/ads");
    } else {
      navigate("/auth");
    }
  };

  useEffect(() => {
    (async () => {
      const { data: ads, error } = await supabase
        .from("generated_ads")
        .select("id, user_id, headline, body, cta, image_url, like_count, created_at")
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        toast.error("Couldn't load community feed");
        setLoading(false);
        return;
      }

      const userIds = Array.from(new Set((ads ?? []).map((a) => a.user_id)));
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, company_name, company_email, avatar_url")
        .in("id", userIds.length ? userIds : ["00000000-0000-0000-0000-000000000000"]);

      const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));

      const enriched: Post[] = (ads ?? []).map((a) => {
        const p = profileMap.get(a.user_id);
        const name = p?.company_name || p?.company_email?.split("@")[0] || "Anonymous";
        const handle = (p?.company_email?.split("@")[0] || name).toLowerCase().replace(/[^a-z0-9]/g, "");
        return {
          ...a,
          author_name: name,
          author_handle: handle || "anon",
          author_avatar: p?.avatar_url ?? null,
        };
      });

      setPosts(enriched);
      setLoading(false);
    })();
  }, []);

  const toggleLike = (post: Post) => {
    const isLiked = !liked[post.id];
    setLiked((p) => ({ ...p, [post.id]: isLiked }));
    setPosts((p) => p.map((x) => x.id === post.id ? { ...x, like_count: x.like_count + (isLiked ? 1 : -1) } : x));
  };

  const repost = (post: Post) => {
    const next = !reposted[post.id];
    setReposted((p) => ({ ...p, [post.id]: next }));
    toast.success(next ? "Reposted" : "Repost removed");
  };

  const share = async (post: Post) => {
    const url = `${window.location.origin}/discover?tab=community#${post.id}`;
    if (navigator.share) {
      try { await navigator.share({ title: post.headline ?? "Ad", url }); } catch {}
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 1) return "now";
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  };

  return (
    <>
      <div className="sticky top-[152px] z-[9] bg-card/80 backdrop-blur-xl border-b border-border">
        <div className="flex">
          {(["for-you", "following"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors relative hover:bg-accent/50 ${
                tab === t ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {t === "for-you" ? "For you" : "Following"}
              {tab === t && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-10 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Composer */}
      {user && (
        <div className="p-4 border-b border-border flex gap-3">
          <Avatar className="w-10 h-10">
            <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs">
              {(user.email ?? "U")[0].toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <Link to="/ads" className="block text-muted-foreground text-lg py-2 hover:text-foreground transition-colors">
              What's your next ad about?
            </Link>
            <div className="flex justify-end mt-2">
              <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground border-0 rounded-full">
                <Link to="/ads"><Wand2 className="w-3.5 h-3.5 mr-1" /> Generate Ad</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : posts.length === 0 ? (
        <Card className="m-4 p-12 text-center border-dashed">
          <Sparkles className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
          <h2 className="text-xl font-display font-semibold">No posts yet</h2>
          <p className="text-muted-foreground mt-1 mb-4">Be the first to publish an ad to the community.</p>
          <Button asChild className="bg-gradient-primary text-primary-foreground border-0">
            <Link to="/ads">Generate an ad</Link>
          </Button>
        </Card>
      ) : (
        <div>
          {posts.map((post) => (
            <article
              key={post.id}
              id={post.id}
              className="px-4 py-3 border-b border-border hover:bg-accent/20 transition-colors"
            >
              <div className="flex gap-3">
                <Avatar className="w-10 h-10 shrink-0">
                  {post.author_avatar && <AvatarImage src={post.author_avatar} alt={post.author_name} />}
                  <AvatarFallback className="bg-gradient-primary text-primary-foreground text-xs">
                    {post.author_name[0]?.toUpperCase() ?? "A"}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 text-sm flex-wrap">
                    <span className="font-semibold truncate">{post.author_name}</span>
                    <BadgeCheck className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-muted-foreground truncate">@{post.author_handle}</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="text-muted-foreground">{timeAgo(post.created_at)}</span>
                    <div className="ml-auto">
                      <Checkbox
                        checked={has(`ad-${post.id}`)}
                        onCheckedChange={() =>
                          toggle({
                            kind: "ad",
                            id: `ad-${post.id}`,
                            title: post.headline ?? "Ad",
                            thumbnail: post.image_url,
                            body: post.body,
                            cta: post.cta,
                          })
                        }
                        aria-label="Select for batch remix"
                      />
                    </div>
                  </div>

                  {post.headline && (
                    <p className="font-display font-semibold text-base mt-0.5 leading-snug">{post.headline}</p>
                  )}
                  {post.body && (
                    <p className="text-sm text-foreground/90 mt-1 leading-relaxed whitespace-pre-line">{post.body}</p>
                  )}
                  {post.cta && (
                    <p className="text-sm text-primary font-medium mt-1">{post.cta} →</p>
                  )}

                  {post.image_url && (
                    <div className="mt-3 rounded-2xl overflow-hidden border border-border">
                      <img
                        src={post.image_url}
                        alt={post.headline ?? ""}
                        className="w-full max-h-[500px] object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-3 max-w-md text-muted-foreground">
                    <button
                      onClick={() => toast("Comments coming soon")}
                      className="flex items-center gap-1 text-xs hover:text-primary transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" /> 0
                    </button>
                    <button
                      onClick={() => repost(post)}
                      className={`flex items-center gap-1 text-xs transition-colors ${
                        reposted[post.id] ? "text-emerald-500" : "hover:text-emerald-500"
                      }`}
                    >
                      <Repeat2 className="w-4 h-4" /> {reposted[post.id] ? "1" : "0"}
                    </button>
                    <button
                      onClick={() => toggleLike(post)}
                      className={`flex items-center gap-1 text-xs transition-colors ${
                        liked[post.id] ? "text-destructive" : "hover:text-destructive"
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${liked[post.id] ? "fill-current" : ""}`} />
                      {post.like_count}
                    </button>
                    <button
                      onClick={() => share(post)}
                      className="flex items-center gap-1 text-xs hover:text-primary transition-colors"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <Button
                      size="sm"
                      onClick={() => remixPost(post)}
                      className="bg-gradient-primary text-primary-foreground border-0 h-8"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Remix
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
};

export default Discover;
