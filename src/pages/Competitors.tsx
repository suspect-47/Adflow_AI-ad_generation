import { useEffect, useState } from "react";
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
  Swords, RefreshCw, Sparkles, Newspaper, Wand2, Lightbulb, Globe, Building2, Plus, X,
  TrendingUp, Target, Zap, ArrowUpRight,
} from "lucide-react";
import { ACME_FOODS_CONTEXT, isAcmeFoods } from "@/lib/demoBrands";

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

  const rawCtx: any = profile?.company_context || {};
  // Acme demo hydration — if user is "Acme Foods" and no live data yet, light up the page from the fixture.
  const useAcmeFallback = isAcmeFoods(profile?.company_name, profile?.company_email) && !rawCtx?.competitors_detail;
  const ctx: any = useAcmeFallback ? { ...ACME_FOODS_CONTEXT, ...rawCtx, competitors_detail: ACME_FOODS_CONTEXT.competitors_detail, brand: { ...ACME_FOODS_CONTEXT.brand, ...(rawCtx.brand || {}) } } : rawCtx;
  const detail: CompetitorsDetail | null = ctx.competitors_detail || null;
  const inferredNames: string[] = ctx?.brand?.competitors || [];

  const userLogo = ctx.logo_url || profile?.avatar_url;

  const runAnalysis = async (manual?: string[]) => {
    setLoading(true);
    try {
      // If we're running on the Acme demo fallback, persist the fixture to the DB FIRST
      // so the edge function's "append, don't replace" merge keeps the existing 9 competitors.
      if (useAcmeFallback && manual && manual.length > 0) {
        await supabase
          .from("profiles")
          .update({ company_context: { ...rawCtx, ...ACME_FOODS_CONTEXT, competitors_detail: ACME_FOODS_CONTEXT.competitors_detail } })
          .eq("id", profile!.id);
      }
      const body: any = {};
      if (manual && manual.length > 0) body.competitors = manual.filter((s) => s.trim()).slice(0, 5);
      const { data, error } = await supabase.functions.invoke("competitor-analysis", { body });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      await refetch();
      toast({ title: "Analysis ready", description: `You're now tracking ${data.competitors_detail.competitors.length} rivals.` });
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
      <div className="max-w-6xl mx-auto p-6 sm:p-10 space-y-10 animate-fade-in">
        {/* Editorial Hero */}
        <header className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/5 via-background to-primary-glow/5 p-8 sm:p-12">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-gradient-primary opacity-10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-primary-glow/20 blur-3xl pointer-events-none" />

          <div className="relative space-y-6">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="gap-1.5 bg-background/80 backdrop-blur border-primary/20">
                <Swords className="w-3 h-3 text-primary" /> Competitive intelligence
              </Badge>
              {detail && (
                <Badge variant="outline" className="text-[10px] gap-1 font-mono bg-background/80 backdrop-blur">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  live · firecrawl
                </Badge>
              )}
            </div>

            <div className="flex items-end justify-between flex-wrap gap-6">
              <div className="space-y-3 max-w-2xl">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold tracking-tight leading-[1.05]">
                  Know your{" "}
                  <span className="bg-gradient-primary bg-clip-text text-transparent">battlefield.</span>
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                  Real-time intel on Fortune 500 rivals — their angles, platforms, and tone.
                  Find the gaps you can own.
                </p>
              </div>

              <div className="flex items-center gap-3">
                {profile?.company_name && (
                  <div className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-background/80 backdrop-blur border border-border shadow-sm">
                    {userLogo ? (
                      <img src={userLogo} alt="" className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                    )}
                    <span className="text-sm font-medium">{profile.company_name}</span>
                  </div>
                )}
                <Button onClick={() => runAnalysis()} disabled={loading} variant="outline" className="bg-background/80 backdrop-blur">
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
            </div>

            {/* Stat strip */}
            {detail && (
              <div className="grid grid-cols-3 gap-px bg-border/50 rounded-2xl overflow-hidden mt-6 border border-border">
                <div className="bg-background/80 backdrop-blur p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                    <Target className="w-3.5 h-3.5" /> Tracked
                  </div>
                  <p className="text-2xl font-display font-bold mt-1">{detail.competitors.length}</p>
                </div>
                <div className="bg-background/80 backdrop-blur p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                    <Zap className="w-3.5 h-3.5" /> Sources
                  </div>
                  <p className="text-2xl font-display font-bold mt-1">
                    {detail.competitors.filter(c => c.firecrawl_success).length}
                    <span className="text-sm text-muted-foreground font-normal"> / {detail.competitors.length} scraped</span>
                  </p>
                </div>
                <div className="bg-background/80 backdrop-blur p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wider font-semibold">
                    <TrendingUp className="w-3.5 h-3.5" /> Updated
                  </div>
                  <p className="text-sm font-medium mt-2">{new Date(detail.analyzed_at).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Empty state */}
        {!loading && !detail && inferredNames.length === 0 && !manualOpen && (
          <Card className="p-10 text-center space-y-5 bg-gradient-soft border-primary/20">
            <div className="w-16 h-16 rounded-2xl bg-gradient-primary/10 flex items-center justify-center mx-auto border border-primary/20">
              <Swords className="w-8 h-8 text-primary" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-display font-bold">We couldn't auto-detect your competitors</h2>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Add up to 5 names manually and we'll benchmark you against them in seconds.
              </p>
            </div>
            <Button onClick={() => setManualOpen(true)} size="lg">
              <Plus className="w-4 h-4 mr-2" /> Add competitors manually
            </Button>
          </Card>
        )}

        {/* Manual entry */}
        {manualOpen && (
          <Card className="p-6 space-y-4 border-primary/20">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-lg">Add competitors</h3>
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

        {/* Run analysis prompt */}
        {!loading && !detail && inferredNames.length > 0 && (
          <Card className="p-6 bg-gradient-soft border-primary/20 flex items-center justify-between flex-wrap gap-4">
            <div>
              <h3 className="font-display font-semibold text-lg">Ready to analyze</h3>
              <p className="text-sm text-muted-foreground mt-1">
                We've identified {inferredNames.length} competitors:{" "}
                <strong className="text-foreground">{inferredNames.join(", ")}</strong>
              </p>
            </div>
            <Button onClick={() => runAnalysis()} size="lg">
              <Sparkles className="w-4 h-4 mr-2" /> Run analysis
            </Button>
          </Card>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-14 h-14 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <Skeleton className="h-24 w-full" />
              </Card>
            ))}
          </div>
        )}

        {/* Competitor cards */}
        {detail && !loading && (
          <>
            <section className="space-y-5">
              <div className="flex items-end justify-between flex-wrap gap-3">
                <div>
                  <Badge variant="outline" className="text-[10px] mb-2 font-mono uppercase tracking-wider">The lineup</Badge>
                  <h2 className="text-2xl sm:text-3xl font-display font-bold">Who you're up against</h2>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-sm text-muted-foreground">{detail.competitors.length} brands analyzed</p>
                  <Button onClick={() => { setManualInput([""]); setManualOpen(true); }} size="sm" variant="outline">
                    <Plus className="w-4 h-4 mr-1.5" /> Add competitors
                  </Button>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {detail.competitors.map((c, idx) => {
                  const accentColor = c.brand_colors?.primary || `hsl(217 91% 55%)`;
                  return (
                    <Card
                      key={c.name}
                      className="group relative overflow-hidden p-0 flex flex-col hover:shadow-elegant hover:-translate-y-1 transition-all duration-300 border-border/60"
                    >
                      {/* Top accent bar from brand color */}
                      <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />

                      <div className="p-5 flex flex-col gap-4 flex-1">
                        {/* Header: logo + name */}
                        <div className="flex items-start gap-3">
                          <div
                            className="w-14 h-14 rounded-xl bg-muted overflow-hidden shrink-0 flex items-center justify-center border border-border shadow-sm"
                            style={c.brand_colors?.primary ? { borderColor: `${c.brand_colors.primary}30` } : {}}
                          >
                            {c.logo_url ? (
                              <img
                                src={c.logo_url}
                                alt={c.name}
                                className="w-full h-full object-contain p-1"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                              />
                            ) : (
                              <Building2 className="w-6 h-6 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-display font-bold text-lg leading-tight">{c.name}</h3>
                            <div className="flex items-center gap-2 flex-wrap mt-1">
                              {c.ticker && (
                                <Badge variant="outline" className="text-[10px] font-mono">{c.ticker}</Badge>
                              )}
                              {c.revenue_band && (
                                <span className="text-[10px] text-muted-foreground font-medium">{c.revenue_band}</span>
                              )}
                            </div>
                            {c.hq && <p className="text-[11px] text-muted-foreground mt-0.5">📍 {c.hq}</p>}
                          </div>
                          <span className="text-[10px] font-mono text-muted-foreground/60 self-start">
                            #{String(idx + 1).padStart(2, "0")}
                          </span>
                        </div>

                        {/* Brand colors + provenance */}
                        {(c.brand_colors || c.firecrawl_success) && (
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {c.brand_colors?.primary && (
                                <span
                                  className="w-5 h-5 rounded-md border border-border shadow-sm"
                                  style={{ backgroundColor: c.brand_colors.primary }}
                                  title={`Primary: ${c.brand_colors.primary}`}
                                />
                              )}
                              {c.brand_colors?.secondary && (
                                <span
                                  className="w-5 h-5 rounded-md border border-border shadow-sm"
                                  style={{ backgroundColor: c.brand_colors.secondary }}
                                  title={`Secondary: ${c.brand_colors.secondary}`}
                                />
                              )}
                              {c.brand_colors?.accent && (
                                <span
                                  className="w-5 h-5 rounded-md border border-border shadow-sm"
                                  style={{ backgroundColor: c.brand_colors.accent }}
                                  title={`Accent: ${c.brand_colors.accent}`}
                                />
                              )}
                              {c.brand_colors && <span className="text-[10px] text-muted-foreground ml-1">brand palette</span>}
                            </div>
                            {c.firecrawl_success && (
                              <Badge variant="outline" className="text-[9px] gap-1 font-mono bg-emerald-500/5 border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
                                <span className="w-1 h-1 rounded-full bg-emerald-500" /> live
                              </Badge>
                            )}
                          </div>
                        )}

                        {c.positioning && (
                          <div className="relative pl-4 py-1">
                            <span className="absolute left-0 top-0 bottom-0 w-1 rounded-full" style={{ backgroundColor: accentColor }} />
                            <p className="text-sm leading-relaxed italic text-foreground/80">
                              "{c.positioning}"
                            </p>
                          </div>
                        )}

                        {c.ad_angle && (
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <Target className="w-3 h-3 text-muted-foreground" />
                              <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Their ad angle</p>
                            </div>
                            <p className="text-sm leading-relaxed">{c.ad_angle}</p>
                          </div>
                        )}

                        {c.platforms && c.platforms.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {c.platforms.map((p) => (
                              <Badge key={p} variant="secondary" className="text-[10px] font-medium">{p}</Badge>
                            ))}
                          </div>
                        )}

                        {c.differentiation_tips && c.differentiation_tips.length > 0 && (
                          <div className="rounded-xl bg-gradient-soft border border-primary/20 p-3.5 space-y-2 mt-auto">
                            <div className="flex items-center gap-1.5">
                              <Lightbulb className="w-3.5 h-3.5 text-primary" />
                              <p className="text-[10px] uppercase tracking-wider font-bold text-primary">How you win</p>
                            </div>
                            <ul className="space-y-1.5">
                              {c.differentiation_tips.map((tip, i) => (
                                <li key={i} className="text-xs leading-relaxed flex gap-1.5">
                                  <span className="text-primary shrink-0 font-bold">→</span>
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {c.headlines && c.headlines.length > 0 && (
                          <div className="space-y-1.5 pt-2 border-t border-border/50">
                            <div className="flex items-center gap-1.5">
                              <Newspaper className="w-3 h-3 text-muted-foreground" />
                              <p className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">In the news</p>
                            </div>
                            {c.headlines.slice(0, 2).map((h, i) => (
                              <a
                                key={i}
                                href={h.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group/link block text-xs hover:text-primary transition-colors line-clamp-2"
                              >
                                <span className="inline-flex items-start gap-1">
                                  <ArrowUpRight className="w-3 h-3 mt-0.5 shrink-0 opacity-50 group-hover/link:opacity-100 transition-opacity" />
                                  <span>
                                    {h.title}
                                    {h.source && <span className="text-muted-foreground"> · {h.source}</span>}
                                  </span>
                                </span>
                              </a>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2 pt-3 mt-auto border-t border-border/50">
                          <Button
                            size="sm"
                            className="flex-1 bg-gradient-primary text-primary-foreground border-0 hover:opacity-90 shadow-sm"
                            onClick={() => generateCounter(c)}
                          >
                            <Wand2 className="w-3.5 h-3.5 mr-1.5" /> Counter-campaign
                          </Button>
                          <Button size="sm" variant="outline" asChild>
                            <a href={`https://${c.domain}`} target="_blank" rel="noopener noreferrer" aria-label={`Visit ${c.name}`}>
                              <Globe className="w-3.5 h-3.5" />
                            </a>
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>

            {/* Comparison table */}
            <section className="space-y-5">
              <div className="flex items-end justify-between flex-wrap gap-3">
                <div>
                  <Badge variant="outline" className="text-[10px] mb-2 font-mono uppercase tracking-wider">Side-by-side</Badge>
                  <h2 className="text-2xl sm:text-3xl font-display font-bold">You vs the field</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    How your brand stacks up across five strategic dimensions.
                  </p>
                </div>
              </div>
              <Card className="overflow-hidden border-border/60 shadow-card">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="w-36 font-semibold text-xs uppercase tracking-wider">Dimension</TableHead>
                        <TableHead className="bg-primary/5 border-x border-primary/10">
                          <div className="flex items-center gap-2">
                            {userLogo && <img src={userLogo} alt="" className="w-5 h-5 rounded-full object-cover" />}
                            <span className="text-primary font-bold">{profile?.company_name || "You"}</span>
                          </div>
                        </TableHead>
                        {detail.competitors.map((c) => (
                          <TableHead key={c.name} className="font-semibold">
                            <div className="flex items-center gap-2">
                              {c.logo_url && (
                                <img src={c.logo_url} alt="" className="w-5 h-5 rounded-full object-contain bg-muted p-0.5" />
                              )}
                              {c.name}
                            </div>
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(["brand_tone", "target_audience", "content_style", "ad_cadence", "price_tier"] as const).map((key) => (
                        <TableRow key={key} className="hover:bg-muted/20">
                          <TableCell className="font-semibold capitalize text-xs text-muted-foreground uppercase tracking-wider">
                            {key.replace(/_/g, " ")}
                          </TableCell>
                          <TableCell className="bg-primary/5 text-sm font-medium border-x border-primary/10">
                            {detail.user_summary[key] || "—"}
                          </TableCell>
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
            <Card className="p-5 flex items-center gap-4 bg-gradient-to-r from-muted/40 to-muted/20 border-dashed">
              <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center border border-border shrink-0">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1">
                <Badge variant="outline" className="text-[10px] mb-1.5">Coming soon</Badge>
                <p className="text-sm text-muted-foreground">
                  Real-time competitor ad pulls from Meta Ad Library + historical performance trends.
                </p>
              </div>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
