

# FlowMail-style Marketing Platform

A marketing platform where companies log in, set up a profile, and use AI + scraped social data to ideate and generate ads. Visual style follows the uploaded FlowMail dashboard reference (light theme, soft purple accents, rounded cards, left sidebar, top search bar, "Get AI Insight" gradient button).

## 1. Auth & Onboarding

- **Landing / Auth page** (`/auth`): tabbed Login / Sign Up using Lovable Cloud email + password. Branded with the FlowMail-style purple accent.
- **Forced company profile setup** (`/onboarding`) right after first signup. User cannot reach the app until it's completed.
  - Profile picture (uploaded to Supabase Storage)
  - Company name
  - Official company email
  - Industry (dropdown: Technology, Consumer Products, Gas & Energy, B2B SaaS, Healthcare, Finance, Retail, Media, Education, Other)
- Profile is editable later from a Settings entry.

## 2. Database (Lovable Cloud)

- `profiles` table: `id (auth.users fk)`, `company_name`, `company_email`, `industry`, `avatar_url`, `onboarding_complete`, timestamps. RLS so users can only read/update their own row. Auto-created via trigger on signup.
- `user_roles` table + `has_role` security definer function (standard pattern, future-proof for admin features).
- `generated_ads` table: stores each generated ad (prompt, copy, image URL, created_at, user_id) so users can revisit past generations.
- `chat_messages` table: stores ad-generation chatbot conversation history per user/session.
- Storage buckets: `avatars` (public read), `ad-images` (public read).

## 3. App Shell (after onboarding)

Layout matches the reference:
- **Left sidebar**: logo "AdFlow", collapsible. Items: **Trends**, **Ads** (Generate Ad). Profile card at bottom (avatar, company name, plan label).
- **Top bar**: breadcrumb, search field, notifications bell, gradient "Get AI Insight" button.
- Light background, rounded white cards, subtle purple accents, soft shadows.

## 4. Trends page (`/trends`)

Two stacked sections:

**a. Trends feed** — TikTok & YouTube Shorts trends scoped to the user's industry.
- Card grid: thumbnail, title, platform badge (TikTok/YT Shorts), views, engagement, hashtags, "Use in Ad" button that deep-links to Generate Ad with the trend pre-loaded.
- Filter chips (platform, timeframe).
- Powered by **mock data now**, keyed by industry. Architected behind a `getTrends(industry)` service so the Apify edge function can be swapped in later without UI changes.

**b. News bar** — current events scoped to the company's industry.
- Real news via an edge function calling a news API (NewsAPI or GNews). Will require you to provide an API key when we wire it up.
- Compact list: source, headline, time-ago, link out. Refresh button + auto-refresh.
- Strict industry filter so a food/consumer-products company never sees unrelated tech failure stories.

## 5. Generate Ad page (`/ads`)

Two-pane interactive layout:

- **Center canvas** — the generated ad.
  - Big rounded card showing the AI-generated image, headline, body copy, CTA, and brand color accents.
  - Tabs / variant pills to switch between 2–3 generated variants.
  - Actions: Regenerate, Edit copy inline, Download image, Save to library, Copy to clipboard.
  - Loading skeleton + shimmer while generating.

- **Right-side chatbot** (sticky panel, ~380px).
  - Conversational UI to brief the AI: product, audience, tone, platform, offer, references.
  - Streaming responses (token-by-token).
  - Quick-suggestion chips ("Make it funnier", "Target Gen Z", "Add urgency", "Use trending sound from Trends page").
  - Each meaningful update triggers a regenerate of the ad in the center.

- **Generation pipeline** (edge functions, via Lovable AI Gateway):
  - `ad-chat`: streaming chat that builds a structured ad brief (uses tool-calling to extract `{headline, body, cta, image_prompt, style}`).
  - `ad-image`: calls `google/gemini-2.5-flash-image` with the `image_prompt` to produce the visual. Image saved to `ad-images` bucket; URL stored in `generated_ads`.
  - Default model for chat: `google/gemini-3-flash-preview`.

## 6. Visual / Interaction Polish

- Design tokens in `index.css`: light base, primary purple `~250 75% 60%`, gradient accent for CTAs, soft shadows, ~12–16px radii — matching the reference.
- Micro-interactions: hover lifts on cards, animated gradient on "Get AI Insight" and "Generate" buttons, smooth tab transitions, subtle confetti when an ad is saved.
- Fully responsive; sidebar collapses to icon rail under `lg`.

## 7. What I'll need from you later (not blocking)

- **News API key** (NewsAPI.org or GNews) when we turn on real news.
- **Apify token + actor IDs** for TikTok / YouTube Shorts when we replace the mock trends.

## Build order

1. Lovable Cloud + auth + `profiles` table & trigger + onboarding gate.
2. App shell (sidebar, top bar, theme tokens) matching the reference.
3. Trends page with mock data + News edge function (stubbed until key provided).
4. Generate Ad page: chatbot stream + ad image generation + save/library.
5. Polish, empty states, error toasts (incl. 402/429 handling for Lovable AI).

