
## What you're asking for

1. **New "Discover" page** — a Twitter-style feed of every scraped trend (TikTok video card style) with author/handle, like/comment/share, and a remix CTA.
2. **Recommendation engine** — surfaces scraped trends most relevant to the user's industry and past picks, triggerable manually + auto on page load.
3. **Remix button on every card** — currently the Public Feed only shows the "Use this trend" CTA on trend slides; ads sometimes don't get one. Make sure every card (ad + trend) on Feed AND Community AND Discover has a clear Remix action.
4. **Multi-remix** — let users select multiple cards and remix them together into one ad.

## How I'll build it

### 1. New page: `/discover` (Twitter-style trend wall)
- New route `Discover.tsx` added to `App.tsx` and a new sidebar entry in `AppSidebar.tsx` (icon: `Compass`).
- Pulls all rows from the `trends` table (sorted by engagement_rate desc, paginated 30 at a time with "Load more").
- Single-column Twitter-style layout (max-w-2xl, centered, like `Community.tsx`):
  - Avatar from creator initial → headline (title) → description → hashtags → vertical 9:16 thumbnail/video.
  - Action row: Like, Comment (toast "soon"), Share, **Remix** button (always present), and a checkbox toggle for multi-select.
- Sticky header with tabs: **For you** (recommended) / **Trending** (engagement) / **Latest** (scraped_at).
- Filter chips for platform (TikTok / YouTube / Instagram).

### 2. Recommendation engine
- Client-side scoring (no new backend needed — trends are already in DB):
  - +3 if `trend.industry === profile.industry`
  - +2 per hashtag match against the user's previously-remixed trends (read from `generated_ads.brief.trend.hashtags` for last 20 ads)
  - +1 normalized engagement_rate boost
  - small recency decay
- Lives in a new helper `src/lib/recommendations.ts`.
- "Refresh recommendations" button re-runs the score and reshuffles the For-you tab.
- Auto-runs on page load and whenever the user finishes generating an ad (cache invalidated via React Query key).

### 3. Remix button everywhere
- **Feed.tsx** — currently only trends get the Use-this-trend button; ads slides have none. Add a "Remix this ad" button on ad slides (prefills GenerateAd with the ad's headline/body/cta as inspiration via sessionStorage `adflow_remix_ad`).
- **Community.tsx** — add a Remix action to every post's action row (next to Heart/Repost/Share).
- **Trends.tsx** — already has "Use in Ad"; rename to "Remix" for consistency. Also add the multi-select checkbox.
- **Discover.tsx** — built in from the start.

### 4. Multi-remix flow
- A small Zustand-free local store (just `useState` lifted into a `RemixCart` context at App root) holds an array of selected items (trend or ad).
- A floating bottom bar appears when ≥1 item is selected: shows thumbnails, count, "Clear" and **"Remix N items"** button.
- Clicking writes the array to sessionStorage as `adflow_remix_batch` and navigates to `/ads`.
- `GenerateAd.tsx` reads `adflow_remix_batch` on mount: instead of a single `trendContext`, it accepts `trendBatch: Trend[]` and `adBatch: AdBrief[]`.
  - The opening assistant message becomes: *"You picked N inspirations: [titles]. Want me to fuse these into one campaign? Tell me about your product."*
  - The `ad-chat` edge function payload's `context.trends` becomes the array; existing prompt logic in the function already accepts a `trend` field — I'll extend it to accept `trends: Trend[]` and summarize in the system prompt.
- Cart cap: 5 items, with a toast if exceeded.

### 5. Edge function tweak
- `supabase/functions/ad-chat/index.ts` and `ad-generate/index.ts` — extend their input schema to accept `trends: Trend[]` (optional, alongside existing `trend`). System prompt updated to "Fuse these N trends into a single coherent ad concept." Backwards compatible.

### Files

| File | Change |
|---|---|
| `src/App.tsx` | Add `/discover` route + wrap in `RemixCartProvider` |
| `src/contexts/RemixCartContext.tsx` | NEW — selected-items state |
| `src/components/RemixCartBar.tsx` | NEW — floating bottom bar |
| `src/components/AppSidebar.tsx` | Add Discover nav item |
| `src/pages/Discover.tsx` | NEW — Twitter-style trend wall + tabs |
| `src/lib/recommendations.ts` | NEW — scoring helper |
| `src/pages/Feed.tsx` | Add Remix button to ad slides + checkbox |
| `src/pages/Community.tsx` | Add Remix action + checkbox |
| `src/pages/Trends.tsx` | Rename CTA, add checkbox |
| `src/pages/GenerateAd.tsx` | Read `adflow_remix_batch`, multi-trend opener |
| `supabase/functions/ad-chat/index.ts` | Accept `trends[]` |
| `supabase/functions/ad-generate/index.ts` | Accept `trends[]` |

### Out of scope (ask if you want them)
- Persisting "saved/bookmarked" trends per user (would need a new `saved_trends` table).
- Real comments on Community posts (still toast "coming soon").
- Server-side recommendation engine (current client-side scoring is fast enough for ≤500 trends).
