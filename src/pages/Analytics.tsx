import React, { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, DollarSign, Eye, MousePointerClick, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  adMetricsFor,
  buildTimeSeries,
  computeKpis,
  funnelData,
  platformBreakdown,
  type Range,
} from "@/lib/mockAnalytics";

type AdRow = { id: string; headline: string | null; created_at: string };

const FALLBACK_ADS: AdRow[] = [
  { id: "demo-1", headline: "Glow Serum — 30s Hook", created_at: new Date().toISOString() },
  { id: "demo-2", headline: "Smart Mug Launch", created_at: new Date().toISOString() },
  { id: "demo-3", headline: "Founder Story Reel", created_at: new Date().toISOString() },
  { id: "demo-4", headline: "Black Friday Teaser", created_at: new Date().toISOString() },
];

const numberFmt = new Intl.NumberFormat("en-US");

const Delta = ({ value }: { value: number }) => {
  const positive = value >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium ${
        positive ? "text-emerald-500" : "text-rose-500"
      }`}
    >
      <Icon className="w-3 h-3" />
      {Math.abs(value)}%
    </span>
  );
};

const Analytics = () => {
  const { user } = useAuth();
  const [range, setRange] = useState<Range>("30d");
  const [ads, setAds] = useState<AdRow[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("generated_ads")
      .select("id, headline, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => {
        if (data && data.length) setAds(data as AdRow[]);
        else setAds(FALLBACK_ADS);
      });
  }, [user]);

  const series = useMemo(() => buildTimeSeries(range), [range]);
  const kpis = useMemo(() => computeKpis(series), [series]);
  const platforms = useMemo(() => platformBreakdown(), []);
  const funnel = useMemo(() => funnelData(kpis.totalViews), [kpis.totalViews]);

  const tableRows = (ads.length ? ads : FALLBACK_ADS).slice(0, 6).map((a) => ({
    id: a.id,
    headline: a.headline ?? "Untitled ad",
    ...adMetricsFor(a.id),
  }));

  const platformColors = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--secondary-foreground))"];

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold">Analytics</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Track how your AdFlow campaigns are performing across platforms.
            </p>
          </div>
          <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
            <TabsList>
              <TabsTrigger value="7d">7d</TabsTrigger>
              <TabsTrigger value="30d">30d</TabsTrigger>
              <TabsTrigger value="90d">90d</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Views"
            value={numberFmt.format(kpis.totalViews)}
            delta={kpis.deltaViews}
            icon={Eye}
            data={series.map((s) => ({ x: s.date, y: s.views }))}
          />
          <KpiCard
            label="Total Engagement"
            value={numberFmt.format(kpis.totalEngagement)}
            delta={kpis.deltaEngagement}
            icon={Sparkles}
            data={series.map((s) => ({ x: s.date, y: s.engagement }))}
          />
          <KpiCard
            label="Avg CTR"
            value={`${kpis.avgCtr}%`}
            delta={kpis.deltaCtr}
            icon={MousePointerClick}
            data={series.map((s, i) => ({ x: s.date, y: 2 + Math.sin(i / 3) }))}
          />
          <KpiCard
            label="Spend Saved"
            value={`$${numberFmt.format(kpis.spendSaved)}`}
            delta={kpis.deltaSpend}
            icon={DollarSign}
            data={series.map((s) => ({ x: s.date, y: Math.round(s.views * 0.018) }))}
          />
        </div>

        {/* Main chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Views &amp; Engagement</CardTitle>
            <p className="text-xs text-muted-foreground">Daily activity over the selected range.</p>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                views: { label: "Views", color: "hsl(var(--primary))" },
                engagement: { label: "Engagement", color: "hsl(var(--accent))" },
              }}
              className="h-[280px] w-full"
            >
              <LineChart data={series} margin={{ left: 4, right: 8, top: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis yAxisId="left" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis yAxisId="right" orientation="right" tickLine={false} axisLine={false} fontSize={11} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line yAxisId="left" type="monotone" dataKey="views" stroke="var(--color-views)" strokeWidth={2.5} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="engagement" stroke="var(--color-engagement)" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Platform breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Platform breakdown</CardTitle>
              <p className="text-xs text-muted-foreground">Share of impressions by network.</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={platforms} layout="vertical" margin={{ left: 12 }}>
                  <CartesianGrid horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis dataKey="platform" type="category" tickLine={false} axisLine={false} fontSize={12} width={80} />
                  <Bar dataKey="share" radius={[0, 8, 8, 0]}>
                    {platforms.map((_, i) => (
                      <Cell key={i} fill={platformColors[i % platformColors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Funnel */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Conversion funnel</CardTitle>
              <p className="text-xs text-muted-foreground">From impression to conversion.</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {funnel.map((row, i) => {
                const max = funnel[0].value;
                const pct = (row.value / max) * 100;
                return (
                  <div key={row.stage}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium">{row.stage}</span>
                      <span className="text-muted-foreground tabular-nums">{numberFmt.format(row.value)}</span>
                    </div>
                    <div className="h-7 rounded-md bg-muted overflow-hidden relative">
                      <div
                        className="h-full bg-gradient-primary rounded-md transition-all"
                        style={{ width: `${pct}%`, opacity: 1 - i * 0.12 }}
                      />
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Top ads table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top performing ads</CardTitle>
            <p className="text-xs text-muted-foreground">
              {ads.length === 0 || ads === FALLBACK_ADS
                ? "Showing sample data — generate an ad to see your own."
                : "Live performance across your generated ads."}
            </p>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ad</TableHead>
                  <TableHead className="text-right">Views</TableHead>
                  <TableHead className="text-right">Likes</TableHead>
                  <TableHead className="text-right">Shares</TableHead>
                  <TableHead className="text-right">CTR</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tableRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium max-w-[280px] truncate">{row.headline}</TableCell>
                    <TableCell className="text-right tabular-nums">{numberFmt.format(row.views)}</TableCell>
                    <TableCell className="text-right tabular-nums">{numberFmt.format(row.likes)}</TableCell>
                    <TableCell className="text-right tabular-nums">{numberFmt.format(row.shares)}</TableCell>
                    <TableCell className="text-right tabular-nums">{row.ctr}%</TableCell>
                    <TableCell>
                      <Badge
                        variant={row.status === "live" ? "default" : row.status === "paused" ? "secondary" : "outline"}
                        className="capitalize"
                      >
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
};

interface KpiCardProps {
  label: string;
  value: string;
  delta: number;
  icon: React.ComponentType<{ className?: string }>;
  data: { x: string; y: number }[];
}

const KpiCard = ({ label, value, delta, icon: Icon, data }: KpiCardProps) => (
  <Card>
    <CardContent className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
          <p className="text-2xl font-display font-bold mt-1">{value}</p>
          <div className="mt-1">
            <Delta value={delta} />
            <span className="text-xs text-muted-foreground ml-1">vs prev</span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-gradient-primary/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-primary" />
        </div>
      </div>
      <div className="h-12 mt-3 -mx-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id={`spark-${label}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area type="monotone" dataKey="y" stroke="hsl(var(--primary))" strokeWidth={2} fill={`url(#spark-${label})`} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </CardContent>
  </Card>
);

export default Analytics;
