

## Three changes

### 1. Merge Community + Discover → single `/discover` page

Build one unified social feed with **two top-level tabs**:

- **Trends** (current Discover content — scraped TikTok/YouTube/Instagram trends, with For-you / Trending / Latest sub-filters and platform chips)
- **Community** (current Community content — published ads from other users, with For-you / Following sub-filters)

Both share the same Twitter-style card layout, sticky header, RemixCart checkbox, and Remix CTA — so combining them feels native. Tab state persists via URL query (`?tab=community`).

**Files**
| File | Change |
|---|---|
| `src/pages/Discover.tsx` | Add top-level Trends/Community switcher; lazy-import community feed logic into a `<CommunityFeed/>` sub-component within the same file |
| `src/pages/Community.tsx` | Delete (route now redirects) |
| `src/App.tsx` | `/community` → `<Navigate to="/discover?tab=community" replace />`; remove Community import |
| `src/config/nav.ts` | Remove the standalone "Community" nav item; update Discover description to "Trends + community remixes in one feed" |
| `src/components/AppSidebar.tsx` | No change needed (driven by nav config) |

### 2. Acme Foods seed metadata

Create a hardcoded brand-context fixture used as fallback/demo data so judges can preview a fully populated experience without waiting for live enrichment.

**File**: `src/lib/demoBrands.ts` (new)
- Export `ACME_FOODS_CONTEXT`: same shape as `profiles.company_context` produced by `enrich-company` — includes domain (`acmefoods.com`), Clearbit logo URL, brand (tagline, description, tone=`friendly`, product_categories=[soups, sauces, frozen meals], target_audience persona, hashtags, brand_colors), 5 inferred competitors (Campbell's, Progresso, Amy's Kitchen, Healthy Choice, Annie's), 3 fake recent news headlines, and 5 `competitors_detail` entries pre-filled (positioning, ad_angle, platforms, price_tier, differentiation_tips).

**Wire-up**:
- `src/pages/Competitors.tsx` — if `profile.company_name?.toLowerCase().includes("acme")` and no `competitors_detail` exists, hydrate from `ACME_FOODS_CONTEXT` so the page is instantly populated.
- `src/pages/Onboarding.tsx` — if user types "Acme Foods" (or email contains `@acmefoods`), pre-seed `company_context` with the fixture during the profile update so all downstream pages light up immediately.

### 3. Hard-block onboarding before landing page

Today `ProtectedRoute` already redirects to `/onboarding` when `onboarding_complete=false`, but the redirect to `/trends` after signup happens via `navigate()` which can race the profile read. Tighten this so a fresh signup *cannot* reach any landing page until all 3 onboarding fields are saved.

**Changes**:
- `src/pages/Auth.tsx` — after `signUp`, **always** navigate to `/onboarding` (already does), but also after `signInWithPassword`, route to `/onboarding` if profile incomplete instead of `/trends`. Fetch profile inline post-login.
- `src/hooks/useProfile.tsx` — `ProtectedRoute` already redirects incomplete profiles. Add the same guard to the `/` root redirect in `App.tsx`: replace `<Navigate to="/feed" replace />` with a small `<RootRedirect/>` component that sends unauthenticated users to `/feed`, authenticated-but-incomplete users to `/onboarding`, and complete users to `/feed`.
- `src/pages/Onboarding.tsx` — disable the Continue button until all 3 fields (`companyName`, `companyEmail`, `industry`) pass `profileSchema.safeParse`. Add inline red helper text under empty fields on submit attempt. Block browser back-navigation away from onboarding while incomplete via a `beforeunload`/`useEffect` Navigate guard.
- `src/pages/Feed.tsx` — Feed is currently public; keep it public for logged-out users, but if a logged-in user has `onboarding_complete=false`, redirect to `/onboarding`.

### Out of scope
- No DB migration — Acme fixture lives in client code & gets written to the existing `company_context` JSONB.
- No new edge functions.
- No changes to existing competitor-analysis logic.

