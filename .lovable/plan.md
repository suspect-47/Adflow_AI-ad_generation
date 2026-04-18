

## 3-Minute Pitch Polish Plan

Goal: nail the **swipeable TikTok-style feed** as the wow moment, smooth out generation jank, and add a publish celebration. Keep it tight — no new heavy features.

### What you still need to provide
Nothing new. You already have everything wired:
- `LOVABLE_API_KEY` (chat + ad generation + image gen) ✅
- `APIFY_TOKEN` (real TikTok trends) ✅
- `NEWS_API_KEY` (industry news) ✅

So this plan is pure polish — no blockers.

---

### 1. Make the Feed the Star (`/feed`)

The feed is your hook. Right now it works but feels utilitarian.

- **Seed the feed** so it never looks empty: insert ~6 demo "published ads" (CPG / food / tech themed, with real Unsplash images + punchy copy) directly via migration so anonymous viewers always land on a full feed.
- **Bigger, bolder cards**: full-bleed image/video, gradient overlay at bottom, large headline + CTA button styled like a TikTok action.
- **Right-side action rail** (TikTok-style): like, comment-count, share, "Use this trend" → routes to Generate Ad.
- **Floating heart burst** on double-tap or like-tap (pure CSS animation, no extra deps).
- **Auto-advance hint**: subtle bouncing chevron on first slide that fades after first scroll, so audience knows to swipe.
- **Progress dots** down the right edge showing position in feed.

### 2. Fix Generation Jank (`/ads`)

Currently generation feels like a black box for ~10s. Fix:

- **Streaming status pills** while `ad-generate` runs: "Analyzing brand…" → "Writing copy…" → "Painting visual…" cycling every ~2s with a shimmer skeleton in the canvas.
- **Reveal animation**: when the image arrives, fade-scale it in (`animate-scale-in`) with the headline typewriter-style.
- **Disable the Generate button** while running and show a subtle pulsing border on the canvas card.

### 3. Publish Celebration

When user clicks "Publish to Feed" on `/my-ads` or right after generation:

- Confetti burst (lightweight `canvas-confetti` package, ~3KB).
- Soft success "pop" sound (small base64-encoded mp3, muted by default with a one-time unmute prompt so it works in browser autoplay rules).
- Toast: "Live on the feed →" with a button that opens `/feed` in a new tab — perfect for the demo.

### 4. Tiny but high-impact touches

- **Sidebar logo**: add a small gradient/wordmark so the brand reads in the first second of the demo.
- **Top-bar "Get AI Insight" button**: make sure the gradient is animated (subtle shimmer) — already a focal point per the design plan.
- **Feed badge wording**: change "Trends" badge to "🔥 Trending Now" and "Published Ads" to "✨ Brand Ad" — more demo-friendly.

---

### Demo Script (3 min) this enables

1. **0:00–0:30** — Land on `/feed` (incognito). Swipe through 3 ads + 1 trending TikTok. Heart-tap explodes. "This is the consumer side."
2. **0:30–1:00** — Login → `/trends`. "Here's what's blowing up in YOUR industry right now, scraped live." Click "Use in Ad" on a trend.
3. **1:00–2:15** — Generate Ad. Status pills cycle, image reveals with animation. Tweak copy via chatbot ("make it funnier"). Regenerate.
4. **2:15–2:45** — Click Publish. Confetti + sound. Open `/feed` in new tab — the new ad is at the top.
5. **2:45–3:00** — "AdFlow: from cultural trend to live ad in under a minute."

---

### Technical notes

- Add `canvas-confetti` dependency.
- New migration: insert ~6 demo published ads owned by a system UUID (or first user), `is_public = true`.
- New file: `src/components/PublishCelebration.tsx` for confetti/sound logic.
- Update `src/pages/Feed.tsx` for richer card layout + action rail + heart burst.
- Update `src/pages/GenerateAd.tsx` for status pills + reveal animation.
- No new edge functions, no new secrets, no schema changes beyond the seed insert.

