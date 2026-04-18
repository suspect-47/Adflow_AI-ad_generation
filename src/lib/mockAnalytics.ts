// Deterministic mock analytics generator. Same input → same output across reloads.

const hashStr = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

const seededRand = (seed: number) => {
  let x = seed || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 100000) / 100000;
  };
};

export type Range = "7d" | "30d" | "90d";

export interface SeriesPoint {
  date: string;
  views: number;
  engagement: number;
}

export const buildTimeSeries = (range: Range, seed = 42): SeriesPoint[] => {
  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const rand = seededRand(seed);
  const out: SeriesPoint[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const t = (days - i) / days;
    const wave = Math.sin(t * Math.PI * 2.4) * 0.35 + 0.7;
    const noise = rand() * 0.25;
    const base = 2200 + i * 18;
    const views = Math.round(base * (wave + noise));
    const engagement = Math.round(views * (0.06 + rand() * 0.05));
    out.push({
      date: d.toISOString().slice(5, 10),
      views,
      engagement,
    });
  }
  return out;
};

export interface AdMetrics {
  views: number;
  likes: number;
  shares: number;
  comments: number;
  ctr: number;
  status: "live" | "paused" | "draft";
}

export const adMetricsFor = (id: string): AdMetrics => {
  const rand = seededRand(hashStr(id));
  const views = 1200 + Math.floor(rand() * 48000);
  const likes = Math.floor(views * (0.04 + rand() * 0.08));
  const shares = Math.floor(likes * (0.08 + rand() * 0.18));
  const comments = Math.floor(likes * (0.05 + rand() * 0.12));
  const ctr = Number((1.2 + rand() * 4.6).toFixed(2));
  const statusRoll = rand();
  const status: AdMetrics["status"] = statusRoll > 0.75 ? "paused" : statusRoll > 0.1 ? "live" : "draft";
  return { views, likes, shares, comments, ctr, status };
};

export interface KpiBlock {
  totalViews: number;
  totalEngagement: number;
  avgCtr: number;
  spendSaved: number;
  deltaViews: number;
  deltaEngagement: number;
  deltaCtr: number;
  deltaSpend: number;
}

export const computeKpis = (series: SeriesPoint[]): KpiBlock => {
  const totalViews = series.reduce((s, p) => s + p.views, 0);
  const totalEngagement = series.reduce((s, p) => s + p.engagement, 0);
  const avgCtr = Number(((totalEngagement / Math.max(totalViews, 1)) * 100).toFixed(2));
  const spendSaved = Math.round(totalViews * 0.018);
  const half = Math.floor(series.length / 2);
  const prev = series.slice(0, half);
  const curr = series.slice(half);
  const sum = (arr: SeriesPoint[], k: keyof SeriesPoint) =>
    arr.reduce((s, p) => s + (p[k] as number), 0);
  const pct = (a: number, b: number) => (b === 0 ? 0 : Number((((a - b) / b) * 100).toFixed(1)));
  return {
    totalViews,
    totalEngagement,
    avgCtr,
    spendSaved,
    deltaViews: pct(sum(curr, "views"), sum(prev, "views")),
    deltaEngagement: pct(sum(curr, "engagement"), sum(prev, "engagement")),
    deltaCtr: Number(((Math.random() > 0.4 ? 1 : -1) * (1 + Math.random() * 6)).toFixed(1)),
    deltaSpend: 12.4,
  };
};

export const platformBreakdown = (seed = 7) => {
  const rand = seededRand(seed);
  const tiktok = Math.round(45 + rand() * 25);
  const instagram = Math.round(20 + rand() * 20);
  const youtube = Math.max(5, 100 - tiktok - instagram);
  return [
    { platform: "TikTok", share: tiktok },
    { platform: "Instagram", share: instagram },
    { platform: "YouTube", share: youtube },
  ];
};

export const funnelData = (totalViews: number) => {
  const impressions = Math.round(totalViews * 3.4);
  const views = totalViews;
  const clicks = Math.round(views * 0.082);
  const conversions = Math.round(clicks * 0.14);
  return [
    { stage: "Impressions", value: impressions },
    { stage: "Views", value: views },
    { stage: "Clicks", value: clicks },
    { stage: "Conversions", value: conversions },
  ];
};
