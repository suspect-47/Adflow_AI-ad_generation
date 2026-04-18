
Got file 2 of 4: `supabase/functions/social-trends/index.ts`. Still need:

1. `src/services/trends.ts`
2. `src/pages/Trends.tsx`

## Plan (once both remaining files arrive)

1. Write `supabase/functions/_shared/apify.ts` (verbatim from earlier paste).
2. Write `supabase/functions/social-trends/index.ts` (verbatim from this paste).
3. Overwrite `src/services/trends.ts` (pending paste).
4. Overwrite `src/pages/Trends.tsx` (pending paste).
5. Add a `[functions.social-trends]` block with `verify_jwt = false` to `supabase/config.toml` (matches the pattern of `scrape-trends` and is required since the function reads `req.json()` without a JWT check).
6. Deploy `social-trends` via `supabase--deploy_edge_functions`.
7. Tail logs after first invocation to confirm Apify auth + actor IDs resolve.

Nothing else will be touched. `APIFY_TOKEN` is already set, so no secret prompt is needed.

**Action needed:** paste `src/services/trends.ts` and `src/pages/Trends.tsx`.
