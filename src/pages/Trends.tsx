import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/useProfile";
import { getTrends, Trend, INDUSTRY_LABELS } from "@/services/trends";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Play, RefreshCw, ExternalLink, Newspaper, TrendingUp, Wand2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { TrendPreviewDialog } from "@/components/TrendPreviewDialog";

interface NewsItem {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  description?: string;
}

const Trends = () => {
  const { profile } = useProfile();
  const navigate = useNavigate();
  const [trends, setTrends] = useState<Trend[]>([]);
  const [loadingTrends, setLoadingTrends] = useState(true);
  const [filter, setFilter] = useState<"all" | "TikTok" | "YouTube Shorts">("all");

  const [news, setNews] = useState<NewsItem[]>([]);
  const [loadingNews, setLoadingNews] = useState(true);
  const [previewTrend, setPreviewTrend] = useState<Trend | null>(null);

  const loadTrends = async () => {
    setLoadingTrends(true);
    const data = await getTrends(profile?.industry ?? null);
    setTrends(data);
    setLoadingTrends(false);
  };

  const loadNews = async () => {
    setLoadingNews(true);
    try {
      const { data, error } = await supabase.functions.invoke("industry-news", {
        body: { industry: profile?.industry ?? "other" },
      });
      if (error) throw error;
      setNews(data?.articles ?? []);
    } catch (e: any) {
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
  }, [profile?.industry]);

  const filtered = filter === "all" ? trends : trends.filter((t) => t.platform === filter);

  const useInAd = (trend: Trend) => {
    sessionStorage.setItem("adflow_trend", JSON.stringify(trend));
    toast.success(`Remixing "${trend.title.slice(0, 40)}..."`);
    setTimeout(() => navigate("/ads"), 250);
  };

  return (
    <AppLayout>
      <div className="p-6 max-w-[1600px] mx-auto space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-display font-bold">Trends</h1>
          <p className="text-muted-foreground mt-1">
            What's moving in {profile?.industry ? INDUSTRY_LABELS[profile.industry] : "your industry"} right now.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
          {/* Trends feed */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <h2 className="font-display font-semibold text-lg">Social trends</h2>
              </div>
              <div className="flex gap-1 p-1 bg-muted rounded-full">
                {(["all", "TikTok", "YouTube Shorts"] as const).map((f) => (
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

            {loadingTrends ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="aspect-[3/4] rounded-2xl shimmer" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {filtered.map((t) => (
                  <Card
                    key={t.id}
                    className="group overflow-hidden border-border/50 hover:shadow-elegant transition-all hover:-translate-y-1 cursor-pointer"
                    onClick={() => setPreviewTrend(t)}
                  >
                    <div className="relative aspect-[3/4] overflow-hidden">
                      <img src={t.thumbnail} alt={t.title} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-transparent" />
                      <Badge className="absolute top-3 left-3 bg-background/90 text-foreground border-0">
                        <Play className="w-3 h-3 mr-1" /> {t.platform}
                      </Badge>
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="w-14 h-14 rounded-full bg-background/30 backdrop-blur-md flex items-center justify-center">
                          <Play className="w-7 h-7 text-primary-foreground fill-primary-foreground ml-0.5" />
                        </div>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 p-3 text-primary-foreground">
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
                          <span key={h} className="text-[10px] text-primary bg-accent px-1.5 py-0.5 rounded">{h}</span>
                        ))}
                      </div>
                      <Button
                        size="sm"
                        className="w-full bg-gradient-primary text-primary-foreground border-0 h-8 text-xs"
                        onClick={(e) => { e.stopPropagation(); useInAd(t); }}
                      >
                        <Wand2 className="w-3 h-3" /> Use in Ad
                      </Button>
                    </div>
                  </Card>
                ))}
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
                        <p className="text-sm font-semibold mt-0.5 line-clamp-2 group-hover:text-primary transition-colors">{n.title}</p>
                        <p className="text-xs text-muted-foreground mt-1">{new Date(n.publishedAt).toLocaleDateString()}</p>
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

      <TrendPreviewDialog
        trend={previewTrend}
        onOpenChange={(open) => !open && setPreviewTrend(null)}
        onUseInAd={(t) => { setPreviewTrend(null); useInAd(t); }}
      />
    </AppLayout>
  );
};

export default Trends;
