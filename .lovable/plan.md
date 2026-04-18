

## Add Competitors page — benchmark against Fortune 500 rivals

A new page at `/competitors` that shows the user their main market competitors (real Fortune 500 brands when applicable, like Coca-Cola for a soda startup, Campbell's for a soup brand) and compares AdFlow's ad approach side-by-side.

### What the user sees

1. **Header** — "Your competitors" with their own company chip.
2. **Competitor cards (3–5)** — for each rival:
   - Logo (Clearbit), name, ticker if public, est. revenue band, HQ
   - 1-line positioning ("Premium energy drink, athlete-led marketing")
   - Their **typical ad angle** (e.g. "extreme sports sponsorships, bold red/yellow palette, adrenaline copy")
   - Their **dominant platforms** (TikTok / YouTube / Instagram)
   - A "How you can differentiate" callout — 2–3 specific angles AdFlow recommends based on the gap
3. **Side-by-side comparison table** — You vs each competitor across: brand tone, target audience, content style, ad cadence, price tier
4. **"Generate a counter-campaign" CTA** on each card → routes to `/ads` with the competitor pre-loaded in the brief context

### How the data is built

A new edge function `competitor-analysis` (called on first visit, cached in `profiles.company_context.competitors_detail`):

1. Read `profiles.company_context.brand.competitors[]` (already inferred at onboarding).
2. For each name, in parallel:
   - **Firecrawl scrape** their `.com` homepage → extract positioning, tone, hero copy
   - **Clearbit logo** via guessed domain
   - **NewsAPI** → 2 most recent headlines (shows they're active)
3. **AI synthesis call** (Gemini 2.5 Flash, single batched call) → returns structured comparison: positioning, ad_angle, platforms[], price_tier, differentiation_tips[] for each, plus a side-by-side matrix vs the user's brand.
4. Save to `profiles.company_context.competitors_detail` so subsequent visits are instant.
5. "Refresh" button re-runs the analysis.

### Files

| File | Change |
|---|---|
| `src/pages/Competitors.tsx` | New page — header, competitor card grid, comparison table, refresh button, loading skeletons |
| `src/App.tsx` | Add `<Route path="/competitors" element={<ProtectedRoute><Competitors/></ProtectedRoute>} />` |
| `src/config/nav.ts` | Add nav item: `Competitors` (icon: `Swords`), group `create`, description "See how Fortune 500 rivals advertise" |
| `supabase/functions/competitor-analysis/index.ts` | New edge function: reads competitors[], scrapes via Firecrawl in parallel, fetches news, synthesizes via Lovable AI, persists to `profiles.company_context.competitors_detail` |
| `supabase/config.toml` | Register new function (auto-deploys) |
| `src/pages/About.tsx` | Add 1 sentence in Chapter 6 ("Every room in the house") referencing the new Competitors page |

### Tech notes

- **No DB migration needed** — competitor data lives inside the existing `profiles.company_context` JSONB.
- Reuses existing Firecrawl, NewsAPI, and Lovable AI infrastructure (no new secrets).
- If the AI didn't return competitors at onboarding (older accounts), the page shows a "Run analysis" button that triggers a one-shot competitor inference first.
- Empty/error state: friendly card explaining we couldn't auto-detect competitors + manual text input to add 1–5 names, which then runs the same analysis.

### Out of scope
- Real-time competitor ad scraping (Meta Ad Library) — future enhancement, noted as "coming soon" pill
- Historical competitor performance trends
- Multi-user competitor sharing

