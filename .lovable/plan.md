

## Reorganize nav + tighten UI/UX

The user wants two things:
1. **Reorganize the navbar** so the order reads: Trends → Generate Ad → My Ads → Community → (and others)
2. **Better UI/UX** so users don't get lost — clearer hierarchy, active state, and visual structure across sidebar + top nav.

Currently both `AppSidebar.tsx` and `AppLayout.tsx` define their own `items` arrays in this order: Discover, Trends, Generate, My Ads, Community, Feed. That's two sources of truth and the order doesn't match what the user wants.

### Changes

**1. Single source of truth for nav items**
- New file `src/config/nav.ts` exporting one `NAV_ITEMS` array consumed by both `AppSidebar.tsx` and `AppLayout.tsx`. Eliminates drift.
- New order, grouped by purpose:
  - **Create** group: Trends, Generate Ad, My Ads
  - **Explore** group: Community, Discover, Public Feed

**2. Sidebar restructure (`AppSidebar.tsx`)**
- Two labeled `SidebarGroup`s ("Create" and "Explore") with `SidebarGroupLabel` so the user sees what each section is for at a glance.
- Active route gets a left accent bar (2px primary gradient) plus the existing bg highlight — much clearer "you are here" cue.
- Tooltips on collapsed mini-mode (already supported by shadcn `SidebarMenuButton tooltip` prop) so icon-only nav stays usable.

**3. Top nav restructure (`AppLayout.tsx`)**
- Same new order. Drop redundant duplication of every item; show **all 6 items** but visually separate the two groups with a thin vertical divider (`<div className="w-px h-5 bg-border" />`).
- Active pill keeps its gradient; inactive items get `hover:bg-accent` only (already there).
- Breadcrumb in header: replace the static "AdFlow / {title}" with a 2-level breadcrumb showing the **group → page** (e.g. "Create / Generate Ad") so users know where they are within the IA.

**4. Mobile bottom nav**
- Same 6 items in the new order. Currently shows all 6 — keep as is but reorder.
- If 6 is too crowded on small phones, collapse the Explore group into a single "Explore" tab that opens a sheet — only do this if the user later complains; for now keep all 6 since they fit on most screens.

**5. Small UX polish (reduces "getting lost")**
- Add a subtle **section heading** on each main page (`<h1>` already exists on most). Verify Trends, Generate Ad, My Ads, Community, Discover, Feed each have a one-line subtitle under the title explaining what the page is for. Quick audit + add where missing.
- Header title (`titles` map in AppLayout) — keep but make the current page name **bold + colored** in the breadcrumb.

### Files

| File | Change |
|---|---|
| `src/config/nav.ts` | NEW — single `NAV_ITEMS` array with `group: "create" \| "explore"` |
| `src/components/AppSidebar.tsx` | Two grouped sections, active accent bar, tooltips |
| `src/components/AppLayout.tsx` | Reorder top nav, group divider, breadcrumb upgrade |
| `src/pages/Trends.tsx` / `GenerateAd.tsx` / `MyAds.tsx` / `Community.tsx` / `Discover.tsx` / `Feed.tsx` | Add/verify one-line page subtitle (only if missing) |

### Out of scope (ask if you want)
- Command palette (⌘K) for jump-to-page
- Onboarding tour overlay highlighting each nav section on first login
- Persistent "recently viewed" trends/ads dropdown in the header

