

## Rewrite About page as a narrative story

Transform `src/pages/About.tsx` from a feature-grid layout into a story-driven page judges can read top-to-bottom and immediately understand what AdFlow is, why it exists, and how it works.

### Narrative arc (sections in order)

1. **Hero — "The pitch in one breath"**
   Big headline + 2-sentence elevator pitch. Keep the two CTAs (Browse trends / Generate an ad).

2. **The problem — "Why we built AdFlow"**
   Short prose: marketers are drowning in TikTok/Reels/Shorts, trends die in 48 hours, and small teams can't watch every platform 24/7. By the time you spot a trend manually, it's already saturated.

3. **The insight — "What if your ads started where culture is?"**
   One-paragraph thesis: the best ads today don't come from briefs — they come from remixing what's already resonating. AdFlow turns that observation into a workflow.

4. **The story of one ad — "From hashtag to headline in 4 minutes"**
   A walkthrough told as a mini-narrative with 5 numbered beats:
   - **00:00** You pick your industry (one of 8: Tech, Fashion, Food, Fitness, Beauty, Travel, Finance, Gaming).
   - **00:30** AdFlow's scrapers (TikTok, YouTube Shorts, Instagram via Apify) surface what's trending *for that industry, right now*.
   - **01:30** Our recommender ranks them by industry match, your past remix history, engagement velocity, and recency — so the top of the page is *yours*, not generic.
   - **02:30** You drop 1–5 trends into the Remix Cart. AdFlow's AI fuses them into one coherent campaign — headline, body, CTA, and a generated hero image.
   - **04:00** You publish to your library, share to Community, or push to the Public Feed.

5. **What makes it different — 3 prose-style differentiators** (not a grid of 6 cards):
   - *Recommendation, not a firehose* — explain the scoring.
   - *Remix-first, not blank-page* — explain the cart and multi-fusion.
   - *Live data, cached smart* — 10-min cache, parallel actor runs, never a blank page.

6. **The full app tour — "Every room in the house"**
   Keep the Create / Explore nav cards (they're useful for judges to click into) but introduce them with a sentence each and tighten the layout.

7. **Under the hood — "For the curious"**
   Keep the tech stack table but frame it: "If you opened the engine bay, here's what you'd find."

8. **Where we're going — roadmap as a closing paragraph + bullets**
   Frame it honestly: what ships next and why.

9. **Closing CTA**
   "Pick a trend. Ship an ad. That's the whole loop."

### Style rules
- Conversational, second person ("you"), present tense.
- Short paragraphs (2–4 sentences).
- Keep all existing imports/components — no new dependencies.
- Keep the STATS strip (industries / platforms / cache TTL / remix cap) but move it under the hero so judges see scale immediately.
- Drop the 5-card "PIPELINE_STEPS" grid — replaced by the prose walkthrough in section 4 (with inline icons).
- Drop the "Design principles" 6-card grid — folded into section 5 as 3 prose blocks.
- Keep platform list (TikTok / YouTube / Instagram) but reframe as "Where we listen."

### File

| File | Change |
|---|---|
| `src/pages/About.tsx` | Full rewrite of section content + ordering. Same imports, same layout shell, same `AppLayout` wrapper. |

### Out of scope
- No new routes, no new data, no backend changes.
- Not touching nav config or any other page.

