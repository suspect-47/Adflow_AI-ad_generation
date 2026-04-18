import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useProfile } from "@/hooks/useProfile";
import { getTrends, Trend, INDUSTRY_LABELS, PlatformStatus } from "@/services/trends";
import { supabase } from "@/integrations/supabase/client";
import { TrendCardMedia } from "@/components/TrendCardMedia";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info, Play, RefreshCw, ExternalLink, Newspaper, TrendingUp, Wand2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useRemixCart } from "@/contexts/RemixCartContext";

interface NewsItem {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  description?: string;
}

function normalizeHashtag(h: string): string {
  return h.replace(/^#+/u, "").trim().toLowerCase();
}

const Trends = () => {
  const { profile } = useProfile();
  const navigate = useNavigate();
  const { has, toggle } = useRemixCart();
  const [trends, setTrends] = useState<Trend[]>([]);
  /** Apify phase-1 tags; merged into filter chips even when overlapping video captions. */
  const [scrapedHashtags, setScrapedHashtags] = useState<string[]>([]);
  const [trendsSource, setTrendsSource] = useState<"live" | "mock" | "partial">("mock");
  const [platformStatuses, setPlatformStatuses] = useState<PlatformStatus[]>([]);
  const [loadingTrends, setLoadingTrends] = useState(true);
  const [filter, setFilter] = useState<"all" | "TikTok" | "YouTube Shorts" | "Instagram">("all");
  /** Normalized tag (no #, lower) or null = show all */
  const [hashtagFilter, setHashtagFilter] = useState<string | null>(null);

  const [news, setNews] = useState<NewsItem[]>([]);
  const [loadingNews, setLoadingNews] = useState(true);

  const [allCached, setAllCached] = useState(false);
  const [cachedAgeSec, setCachedAgeSec] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadTrends = async (force = false) => {
    if (force) setRefreshing(true);
    else setLoadingTrends(true);
    setHashtagFilter(null);
    const { trends: nextTrends, scrapedHashtags: nextScraped, source, platforms, allCached: cached } = await getTrends(profile?.industry ?? null, force);
    setTrends(nextTrends);
    setScrapedHashtags(nextScraped);
    setTrendsSource(source);
    setPlatformStatuses(platforms);
    setAllCached(cached);
    const ages = platforms
      .filter((p) => p.cached && typeof p.cachedAgeSec === "number")
      .map((p) => p.cachedAgeSec as number);
    setCachedAgeSec(ages.length > 0 ? Math.max(...ages) : null);
    setLoadingTrends(false);
    setRefreshing(false);
    if (force) toast.success("Refreshed from Apify");
  };

  const loadNews = async () => {
    setLoadingNews(true);
    try {
      const { data, error } = await supabase.functions.invoke("industry-news", {
        body: { industry: profile?.industry ?? "other" },
      });
      if (error) throw error;
      setNews(data?.articles ?? []);
    } catch (e) {
      console.error(e);
      toast.error("Couldn't load news");
    } finally {
      setLoadingNews(false);
    }
  };

  useEffect(() => {
    if (profile) {
      loadTrends();
      loadNews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.industry]);

  const hashtagOptions = useMemo(() => {
    const map = new Map<string, { label: string; count: number }>();
    for (const raw of scrapedHashtags) {
      const key = normalizeHashtag(raw);
      if (!key) continue;
      const label = raw.startsWith("#") ? raw : `#${raw}`;
      map.set(key, { label, count: 50 });
    }
    for (const t of trends) {
      for (const raw of t.hashtags) {
        const key = normalizeHashtag(raw);
        if (!key) continue;
        const label = raw.startsWith("#") ? raw : `#${raw}`;
        const cur = map.get(key);
        if (cur) cur.count += 1;
        else map.set(key, { label, count: 1 });
      }
    }
    return [...map.entries()]
      .map(([key, v]) => ({ key, ...v }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 24);
  }, [trends, scrapedHashtags]);

  const byPlatform = filter === "all" ? trends : trends.filter((t) => t.platform === filter);
  const displayed =
    hashtagFilter === null
      ? byPlatform
      : byPlatform.filter((t) => t.hashtags.some((h) => normalizeHashtag(h) === hashtagFilter));

  const useInAd = (trend: Trend) => {
    sessionStorage.setItem("adflow_trend", JSON.stringify(trend));
    toast.success(`Remixing "${trend.title.slice(0, 40)}..."`);
    setTimeout(() => navigate("/ads"), 250);
  };

  return (
    <AppLayout>
      <div className="p-6 max-w-[1600px] mx-auto space-y-6 animate-fade-in">
        <div className="space-y-3">
          <div>
            <h1 className="text-3xl font-display font-bold">Trends</h1>
            <p className="text-muted-foreground mt-1">
              What's moving in {profile?.industry ? INDUSTRY_LABELS[profile.industry] : "your industry"} right now.
            </p>
          </div>

          {!loadingTrends && trendsSource !== "live" ? (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>
                {trendsSource === "mock" ? "Sample hashtags and videos" : "Live data is partial"}
              </AlertTitle>
              <AlertDescription>
                {trendsSource === "mock" ? (
                  <p className="text-sm">
                    Live Apify data is loaded only when the <code>social-trends</code> Edge Function has{" "}
                    <code>APIFY_TOKEN</code> set in backend secrets. Redeploy the function after changes.
                  </p>
                ) : (
                  <p className="text-sm">
                    Some platforms returned live data; others failed. Per-platform actor statuses:
                  </p>
                )}
                {platformStatuses.length > 0 ? (
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {platformStatuses.map((s) => (
                      <li key={s.platform}>
                        <span className="font-semibold">{s.platform}</span>
                        {" — "}
                        <span className={s.source === "live" ? "text-primary" : "text-muted-foreground"}>
                          {s.source}
                        </span>
                        {" · "}
                        {s.trendsCount} videos, {s.hashtagsCount} tags
                        {s.error ? <span className="text-destructive"> · invoke: {s.error}</span> : null}
                        {s.diagnostics.length > 0 ? (
                          <ul className="ml-4 mt-1 space-y-0.5 text-muted-foreground">
                            {s.diagnostics.map((d, i) => (
                              <li key={i}>
                                {d.phase}: <code>{d.actor}</code>
                                {" → "}
                                {d.error ? (
                                  <span className="text-destructive">
                                    {d.status ?? "error"}: {d.error}
                                  </span>
                                ) : (
                                  <span>{d.status ?? "ok"}</span>
                                )}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
          {/* Trends feed */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <h2 className="font-display font-semibold text-lg">Social trends</h2>
                {allCached && cachedAgeSec !== null ? (
                  <Badge variant="secondary" className="text-[10px] font-normal">
                    Cached · {cachedAgeSec < 60 ? `${cachedAgeSec}s` : `${Math.floor(cachedAgeSec / 60)}m`} old
                  </Badge>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => loadTrends(true)}
                  disabled={refreshing || loadingTrends}
                  className="h-8 text-xs"
                >
                  <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} />
                  {refreshing ? "Scraping…" : "Refresh"}
                </Button>
                <div className="flex gap-1 p-1 bg-muted rounded-full">
                  {(["all", "TikTok", "YouTube Shorts", "Instagram"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-3 py-1 text-xs rounded-full transition-colors ${
                        filter === f ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                      }`}
                    >
                      {f === "all" ? "All" : f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!loadingTrends && hashtagOptions.length > 0 ? (
              <div className="space-y-2">
                <h3 className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                  Trending Hashtags
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setHashtagFilter(null)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors border ${
                      hashtagFilter === null
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    All topics
                  </button>
                  {hashtagOptions.map(({ key, label, count }) => (
                    <button
                      key={key}
                      onClick={() => setHashtagFilter((prev) => (prev === key ? null : key))}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors border whitespace-nowrap ${
                        hashtagFilter === key
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card text-foreground border-border hover:border-primary/40"
                      }`}
                      title={`${count} in this feed`}
                    >
                      {label}
                      <span className="ml-1.5 text-[10px] opacity-60">{count}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {loadingTrends ? (
              <div className="grid grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-[9/16] rounded-2xl shimmer" />
                ))}
              </div>
            ) : displayed.length === 0 ? (
              <Card className="p-8 text-center text-sm text-muted-foreground">
                {trends.length === 0 && scrapedHashtags.length > 0
                  ? "Hashtags were loaded from Apify, but no videos were returned. Check Apify actor access, run logs, or try again."
                  : "No trends match this filter. Try another hashtag or platform."}
              </Card>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                {displayed.map((t) => {
                  const cartId = `trend-live-${t.id}`;
                  const selected = has(cartId);
                  return (
                  <Card
                    key={t.id}
                    className={`group overflow-hidden border-border/50 hover:shadow-elegant transition-all hover:-translate-y-1 ${selected ? "ring-2 ring-primary" : ""}`}
                  >
                    <div className="relative aspect-[9/16] overflow-hidden bg-foreground">
                      <TrendCardMedia trend={t} />
                      <Badge className="absolute top-3 left-3 bg-background/90 text-foreground border-0 z-10 pointer-events-none">
                        <Play className="w-3 h-3 mr-1" /> {t.platform}
                      </Badge>
                      <div className="absolute top-3 right-3 z-10 bg-background/90 rounded-md p-1">
                        <Checkbox
                          checked={selected}
                          onCheckedChange={() =>
                            toggle({
                              kind: "trend",
                              id: cartId,
                              title: t.title,
                              thumbnail: t.thumbnail,
                              platform: t.platform,
                              hashtags: t.hashtags,
                              creator: t.creator,
                              views: t.views,
                            })
                          }
                          aria-label="Select for batch remix"
                        />
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 p-3 text-primary-foreground pointer-events-none z-10">
                        <p className="font-semibold text-sm line-clamp-2">{t.title}</p>
                        <p className="text-xs opacity-90 mt-1">{t.creator}</p>
                      </div>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{t.views}</span>
                        <span className="text-muted-foreground">{t.engagement} eng.</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {t.hashtags.slice(0, 2).map((h) => (
                          <span key={h} className="text-[10px] text-primary bg-accent px-1.5 py-0.5 rounded">
                            {h}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          className="flex-1 bg-gradient-primary text-primary-foreground border-0 h-8 text-xs"
                          onClick={() => useInAd(t)}
                        >
                          <Wand2 className="w-3 h-3" /> Remix
                        </Button>
                        {t.watchUrl ? (
                          <Button asChild size="sm" variant="outline" className="h-8 px-2">
                            <a href={t.watchUrl} target="_blank" rel="noopener noreferrer" aria-label="Open original">
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
                })}
              </div>
            )}
          </div>

          {/* News bar */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-primary" />
                <h2 className="font-display font-semibold text-lg">Industry news</h2>
              </div>
              <Button size="icon" variant="ghost" onClick={loadNews} disabled={loadingNews}>
                <RefreshCw className={`w-4 h-4 ${loadingNews ? "animate-spin" : ""}`} />
              </Button>
            </div>

            <Card className="p-4 space-y-3 max-h-[calc(100vh-220px)] overflow-y-auto">
              {loadingNews ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-16 rounded-xl shimmer" />
                  ))}
                </div>
              ) : news.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  <Newspaper className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  No news yet. Add a News API key to enable real headlines.
                </div>
              ) : (
                news.map((n, i) => (
                  <a
                    key={i}
                    href={n.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 rounded-xl hover:bg-accent/50 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-primary font-medium">{n.source}</p>
                        <p className="text-sm font-semibold mt-0.5 line-clamp-2 group-hover:text-primary transition-colors">
                          {n.title}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(n.publishedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <ExternalLink className="w-3 h-3 text-muted-foreground shrink-0 mt-1" />
                    </div>
                  </a>
                ))
              )}
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
};

export default Trends;
