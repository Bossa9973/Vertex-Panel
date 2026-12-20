# Rewards & Winter Event UI Session Handoff

Date: 2026-12-20  
Branch: `main` (tracking `vertex-panel/main` -> `https://github.com/Bossa9973/Vertex-Panel.git`)  
Latest commit prior to this document: `4bcd21a`

---

## 1. Conversation Summary & Commit Timeline

All work in this session focused on the **11 Days to 2027** Winter Event (`/events/2027`), **Daily Wheel** (`/rewards`), **global dashboard snowfall**, and **giftbox/drop reveal components** without changing backend spin logic, CSPRNG probability handling, cooldowns, API endpoints, or admin test mode behavior.

| Commit | Summary |
|---|---|
| `939ddd0` | Restyled `Advent2027Container.tsx` (`/events/2027`) to align with the main Vertex design system: removed `AmbientFrostCanvas`, blur orbs, neon gradients, and large colored tier boxes; added a unified 4-stat `<dl>` row (`Next vault in`, `Days to 2027`, `Vaults opened`, `BOLTs won`), thin `bg-blue-500` progress bar, uniform 4-col/2-col/1-col vault cards, collapsed Loot Table with 5-column plain drop list, standard info banner, and collapsed monospace Admin dev panel. |
| `908b25a` | Reverted `f7019ea` and `d8b373d` across rewards/UI files back to `f0fcc9c` (preserving the `Advent2027Container.tsx` restyle) per user request. |
| `b56d5c8` | Restored `d8b373d` Daily Wheel & backend/rewards changes (keeping `f7019ea` reverted); added `GlobalSnowfall.tsx` mounted in `App.tsx` for subtle site-wide snowfall (`pointer-events-none`, respects `prefers-reduced-motion`); polished `Advent2027Container.tsx` with dashboard card surface styling (`bg-neutral-900/60`, `backdrop-blur-sm`, `border-t-blue-500/30`), `Snowflake` eyebrow icon, and `SantaHatIcon` on the header and `"Open vault"` CTA. |
| `d3c660c` | Polished `Advent2027Container.tsx` header layout (stacked `"Vertex Winter Event · Dec 21 – Dec 31, 2026"` pill cleanly above `"11 Days to 2027"`), added festive micro-dots next to `"Daily vaults"`, highlighted Day 5 (`12-25 UTC`) as **Christmas** (`border-red-500/35`, `SantaHatIcon`, `"Christmas"` badge), and added `Gift` / `Sparkles` icons on day cards. |
| `43d5f99` | Restored `f7019ea` gift and reveal effects (`gift-reveal.tsx`, `gift-reveal.css`, `VaultUnboxingModal.tsx`, `RewardDropShowcase.tsx`, `HolographicRewardCard.tsx`, `LootBagTab.tsx`, `soundEngine.ts`). |
| `a9e2a3f` | Restored the remaining `f7019ea` burst and tear-ticket components (`RarityBurstOverlay.tsx`, `TearableShaderTicket.tsx`, `tear-ticket.css`, `tear-ticket.tsx`) so all giftbox and drop visuals match `f7019ea` (the 3D pressure-unwrap gift box shown in the user's reference screenshot). |
| `4bcd21a` | Redesigned `WheelCanvas3D.tsx` and `RewardsContainer.tsx` into a matte black/navy + brushed-gold luxury casino wheel with top (12 o'clock) gold pointer, upright radial segment labels, non-truncating error banner above the wheel, dark-glass `"SPIN"` hub with lock icon, `5.4s–6.4s` ease-out + overshoot physics, and `legendary`/`mythic`-only full celebration burst. |

---

## 2. Current File State by Feature

### A. 11 Days to 2027 Winter Event (`/events/2027`)
- **File:** `resources/scripts/components/rewards/Advent2027Container.tsx`
- **Design:**
  - Uses `PageContentBlock` (`ContentContainer` max-width/padding).
  - Stacked header with blue `"Vertex Winter Event · Dec 21 – Dec 31, 2026"` pill, `"11 Days to 2027"` + `SantaHatIcon`, and 4-column `<dl>` stats card (`border-t-blue-500/30`, `bg-neutral-900/60`, `backdrop-blur-sm`).
  - Thin `h-1.5` `bg-blue-500` progress bar (`role='progressbar'`).
  - 11 vault cards (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`, Day 11 spans 2 columns on `sm`/`lg` with `border-blue-500` and `"NYE Finale"`).
  - Day 5 (`12-25 UTC`) has a `"Christmas"` pill, `SantaHatIcon`, and `border-red-500/35`.
  - `"Boost our Discord for event multipliers"` info card (`border-l-2 border-l-blue-500`).
  - `"Loot Table & Exact Drop Rates"` drawer collapsed by default (`oddsOpen = false`) with clean tabular rates and 5-column reward list.
  - `"Admin (zero DB writes)"` dev panel collapsed by default (`adminOpen = false`, `font-mono`, visible to `status?.is_admin` only).

### B. Global Dashboard Snowfall
- **Files:**
  - `resources/scripts/components/elements/GlobalSnowfall.tsx`
  - `resources/scripts/components/App.tsx` (rendered inside `ThemeProvider` above `NavigationProgress`)
- **Behavior:** Fixed full-screen canvas (`pointer-events-none fixed inset-0 w-full h-full z-[5]`), 18–36 subtle low-opacity flakes scaled by viewport width, disabled automatically when `prefers-reduced-motion: reduce` matches.

### C. Giftbox, Burst & Drop Reveal System (Matched to `f7019ea`)
- **Files:**
  - `resources/scripts/components/ui/gift-reveal.tsx` & `gift-reveal.css`
  - `resources/scripts/components/rewards/VaultUnboxingModal.tsx`
  - `resources/scripts/components/rewards/RewardDropShowcase.tsx`
  - `resources/scripts/components/rewards/HolographicRewardCard.tsx`
  - `resources/scripts/components/rewards/LootBagTab.tsx`
  - `resources/scripts/components/rewards/RarityBurstOverlay.tsx`
  - `resources/scripts/components/rewards/TearableShaderTicket.tsx`
  - `resources/scripts/components/ui/tear-ticket.tsx` & `tear-ticket.css`
  - `resources/scripts/components/rewards/soundEngine.ts`
- **Behavior:** Centered 3D `GiftReveal` pressure unwrap (from `f7019ea`), rarity spotlight, burst overlay, WebGL/motion tearable ticket, and SFX.

### D. Daily Wheel (`/rewards`) — Current State (`4bcd21a`)
- **Files:**
  - `resources/scripts/components/rewards/WheelCanvas3D.tsx`
  - `resources/scripts/components/rewards/RewardsContainer.tsx`
- **Current Design:**
  - Matte black (`#0D1017`) and matte navy (`#151C2B`) alternating wedges with thin gold dividers, polished gold `8K` Mythic wedge, brushed-gold rim with 24 studs, 12 o'clock slim gold pointer, dark-glass `"SPIN"` hub with `Lock` icon when locked, `5.4s–6.4s` ease-out + `2.6°` overshoot, instant settle on `prefers-reduced-motion`, non-truncating error banner above the wheel, and plain `bg-neutral-900/60` cards.
  - Note: `DEFAULT_WHEEL_SLICES` in `WheelCanvas3D.tsx` and `config/rewards.php` define the 12 slices (`8K`, `25`, `150`, `2×`, `50`, `-15%`, `50-300`, `1K`, `75`, `RESET`, `250`, `+3D`).

---

## 3. Vertex Design System Tokens & Reference Files

- `resources/scripts/assets/css/tailwind.css` — `:root` / `.dark` CSS variables (`--color-foreground: #fff`, `--color-background: #000`, `--color-accent-1..8`, `--color-success: #0070f3`, etc.).
- `tailwind.config.js` — `sans: ['"Geist"', '"DM Sans"', ...]`, `mono: ['"Geist Mono"', '"JetBrains Mono"', ...]`, `accent.*`, `success.*`, `error.*`, `warning.*`.
- `resources/scripts/components/elements/Logo.tsx` — Vertex `"V"` SVG logo (`viewBox='0 0 245.25 214.5'`), read and ready for embossed hub use.
- `resources/scripts/components/elements/ContentContainer.tsx` — `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`.
- `resources/scripts/components/elements/Card.tsx` & `ActiveServicesTable.tsx` — `bg-neutral-900/60`, `border-white/10` / `border-white/[0.06]`, `rounded-2xl`.

---

## 4. Pending / Next Task (Requested, Not Yet Implemented)

Immediately before asking for this `.md` handoff, the user requested a new **inspiration-matched Daily Wheel redesign** (with a Punisher Bot / iChancy-style flat blue-and-navy prize wheel reference image) while keeping spin logic, CSPRNG results, cooldowns, API calls, and prize data unchanged:

1. **Labels:** All 12 segment labels read outward along the radius, upright (`180°` flip on bottom-half slices so nothing is mirrored/upside-down), bold (`>= 16px` equivalent), high contrast.
2. **Flat Segments:** Flat fills (no textures/noise), alternating deep navy (`#0B1B3A`-ish) and site-accent blue/cyan with thin clean separators; labels near the outer edge and flat white Lucide/site icons nearer the center (white circles for BOLT prizes).
3. **Rarity Indicators:** Small colored dot or thin inner-edge arc (`common` gray, `rare` cyan, `epic` purple, `legendary` orange) — no whole-slice rarity recoloring.
4. **Jackpot (`8K`):** Only slice with a unique color (gold or green), bigger label, and star icon.
5. **Rim & Base:** Thick, smooth glossy blue rim in site accent color (top-left highlight, inner shadow, **no studs, no bronze**) + small stand/base under the wheel with soft shadow.
6. **Hub:** Round gold coin-style hub with embossed Vertex `"V"` logo (`Logo.tsx`) or `"SPIN"` text, subtle bevel and soft drop shadow; gentle pulse when ready, dimmed + lock icon when locked, disabled when spinning.
7. **Pointer:** Small polished gold triangle/arrowhead at 12 o'clock overlapping the rim with drop shadow, flicking on each segment crossing.
8. **Jackpot Bar:** Compact dark site-styled card above the wheel displaying `"MYTHIC JACKPOT 8,000 BOLTs"` + real odds/progress bar (no invented fake numbers).
9. **Stage & Background:** No grid/stars behind the wheel; soft radial blue spotlight, faint floor reflection, standard site card; wheel `>= 460px` on desktop, centered; error banner must not overlap or shift the wheel.
10. **Animation & Accessibility:** Fast start, `5–6s` ease-out deceleration, slight overshoot and settle, synced peg-tick SFX (respecting mute toggle), dim non-winning segments & pulse winner on win, full celebration (light confetti) only for `legendary` and `mythic`, `prefers-reduced-motion` instant settle, CSS transform rotation only, keyboard-accessible spin button with focus ring.

---

## 5. Verification Status

- `npm run build` passed (`exit code 0`) on commits `939ddd0`, `b56d5c8`, `d3c660c`, `43d5f99`, `a9e2a3f`, and `4bcd21a`.
- `npm run tc` filtered for `Advent2027` / `components/rewards` / `WheelCanvas3D` / `RewardsContainer` reported 0 errors after edits (full-repo `npm run tc` has pre-existing unrelated errors in other directories such as `admin/` and `site-renderer/`).
- No runtime browser visual verification was run inside this session; visual QA should be done in a live browser on `/rewards` and `/events/2027`.
