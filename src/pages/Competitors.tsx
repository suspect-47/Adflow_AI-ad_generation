import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProfile } from "@/hooks/useProfile";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import {
  Swords, RefreshCw, ExternalLink, Sparkles, Newspaper, Wand2, Lightbulb, Globe, Building2, Plus, X,
} from "lucide-react";

interface Competitor {
  name: string;
  domain: string;
  ticker?: string;
  hq?: string;
  revenue_band?: string;
  positioning?: string;
  ad_angle?: string;
  platforms?: string[];
  price_tier?: string;
  brand_tone?: string;
  target_audience?: string;
  content_style?: string;
  ad_cadence?: string;
  differentiation_tips?: string[];
  logo_url?: string;
  headlines?: { title: string; url: string; source: string }[];
  brand_colors?: { primary?: string; secondary?: string; accent?: string } | null;
  firecrawl_success?: boolean;
}

interface CompetitorsDetail {
  analyzed_at: string;
  competitors: Competitor[];
  user_summary: {
    brand_tone: string;
    target_audience: string;
    content_style: string;
    ad_cadence: string;
    price_tier: string;
  };
}

export default function Competitors() {
  const { profile, refetch } = useProfile();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualInput, setManualInput] = useState<string[]>([""]);

  const ctx: any = profile?.company_context || {};
  const detail: CompetitorsDetail | null = ctx.competitors_detail || null;
  const inferredNames: string[] = ctx?.brand?.competitors || [];

  const userLogo = ctx.logo_url || profile?.avatar_url;

  const runAnalysis = async (manual?: string[]) => {
    setLoading(true);
    try {
      const body: any = {};
      if (manual && manual.length > 0) body.competitors = manual.filter((s) => s.trim()).slice(0, 5);
      const { data, error } = await supabase.functions.invoke("competitor-analysis", { body });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      await refetch();
      toast({ title: "Analysis ready", description: `Benchmarked against ${data.competitors_detail.competitors.length} rivals.` });
      setManualOpen(false);
    } catch (e: any) {
      const msg = String(e?.message || e);
      if (msg.includes("RATE_LIMIT") || msg.includes("429")) {
        toast({ title: "Rate limited", description: "Please wait a moment and try again.", variant: "destructive" });
      } else if (msg.includes("PAYMENT_REQUIRED") || msg.includes("402")) {
        toast({ title: "Credits exhausted", description: "Add credits in Workspace → Usage.", variant: "destructive" });
      } else {
        toast({ title: "Analysis failed", description: msg, variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  // Auto-run on first visit if we have inferred competitors but no detail yet
  useEffect(() => {
    if (profile && !detail && !loading && inferredNames.length > 0) {
      runAnalysis();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const generateCounter = (c: Competitor) => {
    sessionStorage.setItem(
      "adflow.counter_competitor",
      JSON.stringify({ name: c.name, ad_angle: c.ad_angle, platforms: c.platforms, positioning: c.positioning }),
    );
    navigate("/ads?counter=" + encodeURIComponent(c.name));
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto p-6 sm:p-10 space-y-8 animate-fade-in">
        {/* Header */}
        <header className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="space-y-2">
              <Badge variant="secondary" className="gap-1.5">
                <Swords className="w-3 h-3 text-primary" /> Competitive intel
              </Badge>
              <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight">Your competitors</h1>
              <p className="text-muted-foreground max-w-2xl">
                See how Fortune 500 rivals advertise — their angles, platforms, and tone — and find gaps you can own.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {profile?.company_name && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-muted border border-border">
                  {userLogo ? (
                    <img src={userLogo} alt="" className="w-6 h-6 rounded-full object-cover" />
                  ) : (
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span className="text-sm font-medium">{profile.company_name}</span>
                </div>
              )}
              <Button onClick={() => runAnalysis()} disabled={loading} variant="outline">
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </div>
          {detail && (
            <p className="text-xs text-muted-foreground">
              Last analyzed {new Date(detail.analyzed_at).toLocaleString()} · powered by Firecrawl + NewsAPI + Lovable AI
            </p>
          )}
        </header>

        {/* Empty state — no competitors known and not loading */}
        {!loading && !detail && inferredNames.length === 0 && !manualOpen && (
          <Card className="p-8 text-center space-y-4 bg-gradient-soft border-primary/20">
            <Swords className="w-10 h-10 text-primary mx-auto" />
            <div className="space-y-2">
              <h2 className="text-xl font-display font-semibold">We couldn't auto-detect your competitors</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Add up to 5 names manually and we'll benchmark you against them.
              </p>
            </div>
            <Button onClick={() => setManualOpen(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add competitors manually
            </Button>
          </Card>
        )}

        {/* Manual entry */}
        {manualOpen && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold">Add competitors</h3>
              <Button variant="ghost" size="icon" onClick={() => setManualOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="space-y-2">
              {manualInput.map((val, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    placeholder={`Competitor ${i + 1} (e.g. Coca-Cola)`}
                    value={val}
                    onChange={(e) => {
                      const next = [...manualInput];
                      next[i] = e.target.value;
                      setManualInput(next);
                    }}
                  />
                  {manualInput.length > 1 && (
                    <Button variant="ghost" size="icon" onClick={() => setManualInput(manualInput.filter((_, j) => j !== i))}>
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center">
              {manualInput.length < 5 && (
                <Button variant="outline" size="sm" onClick={() => setManualInput([...manualInput, ""])}>
                  <Plus className="w-3 h-3 mr-1" /> Add another
                </Button>
              )}
              <Button onClick={() => runAnalysis(manualInput)} disabled={loading || !manualInput.some((s) => s.trim())}>
                <Sparkles className="w-4 h-4 mr-2" /> Run analysis
              </Button>
            </div>
          </Card>
        )}

        {/* "Run analysis" prompt for accounts with inferred but no detail */}
        {!loading && !detail && inferredNames.length > 0 && (
          <Card className="p-6 bg-gradient-soft border-primary/20 flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="font-display font-semibold">Ready to analyze</h3>
              <p className="text-sm text-muted-foreground mt-1">
                We've identified {inferredNames.length} competitors: <strong className="text-foreground">{inferredNames.join(", ")}</strong>
              </p>
            </div>
            <Button onClick={() => runAnalysis()}>
              <Sparkles className="w-4 h-4 mr-2" /> Run analysis
            </Button>
          </Card>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-12 h-12 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-20 w-full" />
              </Card>
            ))}
          </div>
        )}

        {/* Competitor cards */}
        {detail && !loading && (
          <>
            <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {detail.competitors.map((c) => (
                <Card key={c.name} className="p-5 flex flex-col gap-4 hover:border-primary/40 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-muted overflow-hidden shrink-0 flex items-center justify-center border">
                      {c.logo_url ? (
                        <img
                          src={c.logo_url}
                          alt={c.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <Building2 className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display font-semibold leading-tight">{c.name}</h3>
                      <div className="flex items-center gap-2 flex-wrap mt-1">
                        {c.ticker && (
                          <Badge variant="outline" className="text-[10px] font-mono">{c.ticker}</Badge>
                        )}
                        {c.revenue_band && (
                          <span className="text-[10px] text-muted-foreground">{c.revenue_band}</span>
                        )}
                      </div>
                      {c.hq && <p className="text-[11px] text-muted-foreground mt-0.5">📍 {c.hq}</p>}
                    </div>
                  </div>

                  {/* Firecrawl-pulled brand colors + provenance */}
                  {(c.brand_colors || c.firecrawl_success) && (
                    <div className="flex items-center justify-between gap-2 -mt-1">
                      <div className="flex items-center gap-1">
                        {c.brand_colors?.primary && (
                          <span
                            className="w-4 h-4 rounded border border-border"
                            style={{ backgroundColor: c.brand_colors.primary }}
                            title={`Primary: ${c.brand_colors.primary}`}
                          />
                        )}
                        {c.brand_colors?.secondary && (
                          <span
                            className="w-4 h-4 rounded border border-border"
                            style={{ backgroundColor: c.brand_colors.secondary }}
                            title={`Secondary: ${c.brand_colors.secondary}`}
                          />
                        )}
                        {c.brand_colors?.accent && (
                          <span
                            className="w-4 h-4 rounded border border-border"
                            style={{ backgroundColor: c.brand_colors.accent }}
                            title={`Accent: ${c.brand_colors.accent}`}
                          />
                        )}
                      </div>
                      {c.firecrawl_success && (
                        <Badge variant="outline" className="text-[9px] gap-1 font-mono">
                          <Globe className="w-2.5 h-2.5" /> firecrawl
                        </Badge>
                      )}
                    </div>
                  )}

                  {c.positioning && (
                    <p className="text-sm leading-relaxed border-l-2 border-primary/40 pl-3 italic text-muted-foreground">
                      "{c.positioning}"
                    </p>
                  )}

                  {c.ad_angle && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Their ad angle</p>
                      <p className="text-sm leading-relaxed">{c.ad_angle}</p>
                    </div>
                  )}

                  {c.platforms && c.platforms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {c.platforms.map((p) => (
                        <Badge key={p} variant="secondary" className="text-[10px]">{p}</Badge>
                      ))}
                    </div>
                  )}

                  {c.differentiation_tips && c.differentiation_tips.length > 0 && (
                    <div className="rounded-lg bg-gradient-soft border border-primary/20 p-3 space-y-2">
                      <div className="flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-primary" />
                        <p className="text-[10px] uppercase tracking-wider font-semibold text-primary">How you differentiate</p>
                      </div>
                      <ul className="space-y-1">
                        {c.differentiation_tips.map((tip, i) => (
                          <li key={i} className="text-xs leading-relaxed flex gap-1.5">
                            <span className="text-primary shrink-0">→</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {c.headlines && c.headlines.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <Newspaper className="w-3 h-3 text-muted-foreground" />
                        <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Recent headlines</p>
                      </div>
                      {c.headlines.slice(0, 2).map((h, i) => (
                        <a
                          key={i}
                          href={h.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block text-xs hover:text-primary transition-colors line-clamp-2"
                        >
                          {h.title}
                          {h.source && <span className="text-muted-foreground"> · {h.source}</span>}
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 mt-auto pt-2">
                    <Button size="sm" className="flex-1 bg-gradient-primary text-primary-foreground border-0" onClick={() => generateCounter(c)}>
                      <Wand2 className="w-3.5 h-3.5 mr-1.5" /> Counter-campaign
                    </Button>
                    <Button size="sm" variant="outline" asChild>
                      <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${c.name}`}>
                        <Globe className="w-3.5 h-3.5" />
                      </a>
                    </Button>
                  </div>
                </Card>
              ))}
            </section>

            {/* Comparison table */}
            <section className="space-y-4">
              <div>
                <Badge variant="outline" className="text-xs mb-2">Side-by-side</Badge>
                <h2 className="text-2xl font-display font-bold">You vs the field</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  How your brand stacks up against each competitor across five dimensions.
                </p>
              </div>
              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-32">Dimension</TableHead>
                        <TableHead className="bg-primary/5">
                          <span className="text-primary font-semibold">{profile?.company_name || "You"}</span>
                        </TableHead>
                        {detail.competitors.map((c) => (
                          <TableHead key={c.name}>{c.name}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(["brand_tone", "target_audience", "content_style", "ad_cadence", "price_tier"] as const).map((key) => (
                        <TableRow key={key}>
                          <TableCell className="font-medium capitalize text-xs text-muted-foreground">
                            {key.replace(/_/g, " ")}
                          </TableCell>
                          <TableCell className="bg-primary/5 text-sm">{detail.user_summary[key] || "—"}</TableCell>
                          {detail.competitors.map((c) => (
                            <TableCell key={c.name} className="text-sm">{(c as any)[key] || "—"}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </section>

            {/* Coming soon */}
            <Card className="p-4 flex items-center gap-3 bg-muted/30">
              <Badge variant="outline" className="shrink-0">Coming soon</Badge>
              <p className="text-xs text-muted-foreground">
                Real-time competitor ad pulls from Meta Ad Library + historical performance trends.
              </p>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
