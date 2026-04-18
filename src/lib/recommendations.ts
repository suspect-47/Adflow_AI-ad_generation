// Client-side scoring of trends. Personalises the "For you" tab on /discover.
// Inputs are intentionally minimal so this stays dependency-free.

export interface ScorableTrend {
  id: string;
  industry: string | null;
  hashtags: string[] | null;
  engagement_rate?: number | null;
  scraped_at?: string | null;
  views?: number | null;
  likes?: number | null;
}

export interface RecommendationContext {
  /** User's profile industry, or null. */
  industry: string | null;
  /** Hashtags from trends the user has previously remixed (up to ~20 ads). */
  pastHashtags: string[];
}

function normTag(t: string): string {
  return t.replace(/^#+/u, "").trim().toLowerCase();
}

/** Returns trends sorted by descending personalised score. */
export function scoreTrends<T extends ScorableTrend>(trends: T[], ctx: RecommendationContext): T[] {
  const past = new Set(ctx.pastHashtags.map(normTag).filter(Boolean));
  const maxEng = Math.max(0.0001, ...trends.map((t) => Number(t.engagement_rate ?? 0)));
  const now = Date.now();

  const scored = trends.map((t) => {
    let s = 0;
    // Industry match
    if (ctx.industry && t.industry === ctx.industry) s += 3;
    // Hashtag overlap with past picks
    let matches = 0;
    for (const h of t.hashtags ?? []) {
      if (past.has(normTag(h))) matches += 1;
    }
    s += matches * 2;
    // Engagement boost (normalized 0–1)
    s += Math.min(1, Number(t.engagement_rate ?? 0) / maxEng);
    // Recency decay over ~14 days
    if (t.scraped_at) {
      const ageDays = (now - new Date(t.scraped_at).getTime()) / 86_400_000;
      s += Math.max(0, 1 - ageDays / 14) * 0.5;
    }
    // Tiny shuffle so identical scores still feel fresh on refresh
    s += Math.random() * 0.05;
    return { t, s };
  });

  scored.sort((a, b) => b.s - a.s);
  return scored.map((x) => x.t);
}
