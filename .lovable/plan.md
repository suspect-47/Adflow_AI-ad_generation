

## Plan: Auto-enrich company profile during onboarding

Goal: when a user enters their company name + email + industry, automatically scrape & infer rich company context to use as defaults for the recommendation engine later. Plus deliver a complete `.env` for local dev.

---

### What we'll capture (new `company_context` JSONB on `profiles`)

When the user types their company name/email and hits Continue, we'll fire a background `enrich-company` edge function that returns:

- **Domain & website** — derived from `company_email` (e.g. `acme.com` → `https://acme.com`)
- **Logo** — auto-fetched from Clearbit's free Logo API (`https://logo.clearbit.com/acme.com`) — no key needed
- **Website summary** — scrape the homepage with **Firecrawl** (connector available) → extract:
  - Tagline / hero message
  - Description (about copy)
  - Brand tone (formal / playful / technical) — inferred by Gemini
  - Brand colors (extracted from CSS / og:image)
  - Product categories
- **Social handles** — TikTok / YouTube / Instagram / X — found via homepage link scan
- **Competitors** — Gemini suggests 5 competitors based on company + industry
- **Target audience** — Gemini infers persona, age, interests
- **Top hashtags** — Gemini suggests 10 industry+brand hashtags (seeds the trend scraper later)
- **Recent news** — fetched via existing `industry-news` function, scoped to company name
- **Trending seed videos** — pre-warm the `trends` table for that industry on first signup

All stored in `profiles.company_context` (jsonb) so the future recommendation engine can read defaults without re-scraping.

---

### Third-party services needed

| Service | Why | Status |
|---|---|---|
| **Firecrawl** | Scrape company homepage (markdown + metadata) | Connector available — needs `standard_connectors--connect` |
| **Lovable AI (Gemini)** | Infer tone, competitors, audience, hashtags | ✅ Already have `LOVABLE_API_KEY` |
| **Nano Banana / Gemini image** | Already wired for ad gen — **no changes needed** for enrichment | ✅ Already configured |
| **Clearbit Logo API** | Free logo fetch by domain | No key needed |
| **Apify** | Already used for trend scraping — we'll trigger it for the new industry post-signup | ✅ Already have `APIFY_TOKEN` |
| **NewsAPI** | Company-name-scoped news | ✅ Already have `NEWS_API_KEY` |

**Do we need Nano Banana?** No — Nano Banana (`google/gemini-2.5-flash-image`) is already wired for ad image generation. Onboarding enrichment is text/scrape only. We can optionally use it later to auto-generate a hero brand visual if no logo is found.

**The only new connection needed: Firecrawl.** I'll prompt you to connect it during implementation.

---

### Implementation steps

1. **DB migration** — add `company_context jsonb` and `website_url text` to `profiles`.
2. **Connect Firecrawl** via `standard_connectors--connect`.
3. **New edge function `enrich-company`** — takes `{ company_name, company_email, industry }`, returns full enrichment payload, saves to `profiles.company_context`.
4. **Update `Onboarding.tsx`** — on submit, show a "Analyzing your brand…" loading screen with live status pills (Fetching site → Extracting brand → Finding competitors → Pulling trends), then route to `/trends`.
5. **Trigger `scrape-trends`** in background for the new industry if no recent rows exist.
6. **Update README** with the new env vars + Firecrawl note.

---

### Complete `.env` for local dev

Here's everything you need to run the full app locally. Copy this to `.env` at project root:

```bash
# ===== Supabase / Lovable Cloud (frontend, public) =====
VITE_SUPABASE_PROJECT_ID="vijycduqfkhhonitjxst"
VITE_SUPABASE_URL="https://vijycduqfkhhonitjxst.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_aQIPnpN4G1k3ARgpXReUMg_86UmYpK5"

# ===== PostHog analytics (frontend) =====
VITE_POSTHOG_KEY="phc_psMZeCBdxzNPy3oA8TmCM6hHNWetfVdDdgHCwePDo7zU"
VITE_POSTHOG_HOST="https://us.i.posthog.com"

# ===== Edge function secrets (server-side only — set via `supabase secrets set` for local CLI) =====
LOVABLE_API_KEY="<ask Lovable team — already set in cloud>"
GEMINI_API_KEY="AIzaSyBZnSfYqnNbcgKqXIcNZJDKEr_Sy77EHMk"
APIFY_TOKEN="<your Apify token — already set in cloud>"
NEWS_API_KEY="<your NewsAPI key — already set in cloud>"
FIRECRAWL_API_KEY="<set after connecting Firecrawl connector>"

# Auto-injected by Supabase locally — only needed if running `supabase functions serve`
SUPABASE_URL="https://vijycduqfkhhonitjxst.supabase.co"
SUPABASE_ANON_KEY="sb_publishable_aQIPnpN4G1k3ARgpXReUMg_86UmYpK5"
SUPABASE_SERVICE_ROLE_KEY="<get from Lovable Cloud → Backend → Settings>"
```

For local edge function dev:
```bash
supabase functions serve enrich-company --env-file ./supabase/functions/.env
```

The service-role key + provider secrets must be retrieved from the backend dashboard — they aren't shipped with the frontend `.env` for security.

---

### Files to be created / modified

- `supabase/migrations/<new>.sql` — add `company_context`, `website_url`
- `supabase/functions/enrich-company/index.ts` — new
- `src/pages/Onboarding.tsx` — loading screen + enrich call
- `src/hooks/useProfile.tsx` — expose `company_context`
- `README.md` — document new env vars + Firecrawl
- `.env.example` — committed sample for local dev

