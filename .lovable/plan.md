

## Two changes

### 1. Remove the top nav links (keep the header bar itself)
The header in `src/components/AppLayout.tsx` currently duplicates the sidebar navigation in a `<nav className="hidden lg:flex...">` block. I'll remove just that nav block. The header keeps:
- Sidebar trigger
- Breadcrumb (AdFlow / Group / Page)
- Search input
- Notifications bell
- "Generate Ad" CTA

The sidebar (`AppSidebar.tsx`) remains the single source of nav.

### 2. Re-theme purple → orange
All theme colors are HSL tokens in `src/index.css`. Tailwind reads them from `tailwind.config.ts` (no change needed there). I'll swap the purple hues (~250–270°) for orange hues (~22–35°) across both `:root` and `.dark`, keeping the same saturation/lightness structure so contrast stays correct.

**Token mapping (light mode)**
| Token | Old (purple) | New (orange) |
|---|---|---|
| `--primary` | `252 75% 60%` | `24 95% 55%` |
| `--primary-glow` | `270 90% 72%` | `35 100% 65%` |
| `--ring` | `252 75% 60%` | `24 95% 55%` |
| `--accent` | `250 60% 96%` | `28 100% 95%` |
| `--accent-foreground` | `252 75% 50%` | `22 90% 45%` |
| `--background` | `250 30% 98%` | `30 40% 98%` |
| `--foreground` | `250 25% 12%` | `25 25% 12%` |
| `--muted` / `--secondary` / `--border` / `--input` | `250 …` | `28 …` (same S/L) |
| Sidebar tokens | purple variants | matching orange variants |
| `--gradient-primary` | purple→violet | `hsl(24 95% 55%) → hsl(35 100% 65%)` |
| `--gradient-canvas` | purple/pink | `hsl(20 95% 60%) → hsl(30 100% 60%) → hsl(45 100% 65%)` |
| Shadow tints | purple tint | orange tint (same alpha) |

Dark mode tokens get the same hue shift with their existing lightness values.

No component files need editing — every `bg-gradient-primary`, `text-primary`, `shadow-glow`, etc. will pick up the new colors automatically.

### Files

| File | Change |
|---|---|
| `src/components/AppLayout.tsx` | Remove the `<nav className="hidden lg:flex …">` group block in the header |
| `src/index.css` | Replace purple HSL hues with orange across `:root`, `.dark`, gradients, and shadow tints |

### Out of scope (ask if you want)
- Also re-theme the mobile bottom nav active color (it already uses `text-primary`, so it auto-updates — no change needed).
- Switch the AdFlow wordmark from gradient to solid orange.
- Add a light/dark theme toggle in the header.

