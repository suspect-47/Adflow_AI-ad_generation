
The user pasted the content for `supabase/functions/_shared/apify.ts` (1 of 4 files). They still need to paste the other three before I can apply the changes.

## Plan

Waiting on the remaining three file contents:
1. `supabase/functions/social-trends/index.ts`
2. `src/services/trends.ts`
3. `src/pages/Trends.tsx`

Once you paste them, I will:
1. Create `supabase/functions/_shared/apify.ts` with the content above (verbatim).
2. Create `supabase/functions/social-trends/index.ts` with the pasted content.
3. Overwrite `src/services/trends.ts` with the pasted content.
4. Overwrite `src/pages/Trends.tsx` with the pasted content.
5. Add a `[functions.social-trends]` block with `verify_jwt = false` to `supabase/config.toml` only if the new function needs unauthenticated access (matching the pattern of the existing `scrape-trends` function). No other changes to `config.toml`.
6. Deploy the `social-trends` edge function.

Nothing else in the codebase will be touched.

**Action needed:** paste the remaining three files in your next message(s) and I'll apply them exactly as given.
