

## Two changes

### 1. Fix the title bar
The browser tab title is currently the default Lovable placeholder (likely just a color/no text). I'll update `index.html` `<title>` to **"AdFlow — AI ad generation from real trends"** and update the meta description to match. Also verify the favicon points to something branded (or note it stays as placeholder).

### 2. New "Analytics" tab — performance of generated ads
A new page under the **Create** group showing mock performance data for ads the user has generated. This fits naturally beside My Ads.

**Where it goes**
- New route `/analytics` registered in `src/App.tsx` (protected).
- New entry in `src/config/nav.ts` under `group: "create"`, after My Ads, icon `BarChart3`.

**Page layout (`src/pages/Analytics.tsx`)**
- Page header: "Analytics" + subtitle "Track how your AdFlow campaigns are performing across platforms."
- **KPI row** (4 cards): Total Views, Total Engagement, Avg CTR, Spend Saved. Each shows a sparkline + delta vs previous period.
- **Time-range tabs**: 7d / 30d / 90d (changes the mock data window).
- **Main chart**: Line chart (recharts via `components/ui/chart.tsx`) showing Views + Engagement over time, dual axis.
- **Platform breakdown**: Horizontal bar chart — TikTok / Instagram / YouTube split.
- **Top performing ads table**: pulls real ad titles from `generated_ads` table (so the mock data feels tied to the user's actual content) and attaches mock metrics: views, likes, shares, CTR, status badge. Falls back to fully mock rows if the user has no ads yet.
- **Funnel card**: Impressions → Views → Clicks → Conversions, shadcn-styled bars.

**Mock data approach**
- A small helper `src/lib/mockAnalytics.ts` that deterministically generates data from each ad's id (so numbers stay stable per ad across reloads — uses a tiny seeded hash). New helper, no backend changes.
- Time-series generated with a sine + noise pattern for realistic-looking curves.

### Files

| File | Change |
|---|---|
| `index.html` | Set `<title>` to "AdFlow — AI ad generation from real trends" + meta description |
| `src/config/nav.ts` | Add Analytics item in Create group |
| `src/App.tsx` | Register `/analytics` protected route |
| `src/pages/Analytics.tsx` | NEW — KPI cards, charts, top-ads table |
| `src/lib/mockAnalytics.ts` | NEW — deterministic mock metric generator |

### Out of scope (ask if you want)
- Real analytics (would need a tracking pixel + events table + per-ad public share URLs).
- Export to CSV/PDF.
- Per-platform connect (TikTok/Meta API auth).

