# VERTEX WEBSITE REDESIGN SPECIFICATION & EXECUTION MANUAL
*Final Locked Wholesome Trust-First UX Spec — Pure Vertex Panel Obsidian `#000000` + Deep Cobalt Atmosphere + Tactile `.grain` + Connected Architectural Hairlines + Honest "Free Beast vs Typical Free Host" Story.*

---

## 1. Core UX Truth & Visual Identity

### Core UX Truth (Non-Negotiable)
A first-time visitor must see within three seconds:
> *"I can get a free VPS that's an absolute beast (up to 96 GB DDR4 / 16 AMD Ryzen 9 5950X cores), and this community is completely transparent and legit."*

- **Honest Contrast First**: Lead immediately with real specs side-by-side (`Typical Free Host` vs `Vertex Nodes · Free BOLTs`) plus the transparent BOLTs / 72-hour active check mechanism — no marketing hype, no fake stock server rack renders, no floating AI box stacks.
- **Connected Architectural Rhythm**: Shared hairline dividers (`border-white/[0.08]`, `divide-x` / `divide-y`) and unified Vertex Panel glass containers instead of disconnected floating card grids.

### Visual Identity (True Vertex Panel DNA)
- **Canvas**: Pure `#000000` obsidian (`bg-black`, `--v-ground: #000000`).
- **Deep Cobalt Ambient Depth**: True Cobalt hue `<228°` ONLY — `rgba(37, 99, 235, 0.24)` / `rgba(32, 108, 232, 0.16)` (zero purple drift!) paired with fine tactile `.grain` (`opacity-[0.04]`) SVG fractal noise.
- **Glass Surfaces**: `bg-neutral-900/65 backdrop-blur-xl` with `border-white/[0.08..0.10]` hairlines, `border-t-blue-500/35` featured top edge, and subtle top sheen (`from-white/[0.03] to-transparent`).
- **Primary Cobalt CTAs (`.panel-cta`)**: `bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 shadow-lg shadow-blue-900/45 rounded-xl text-white`.
- **Secondary Glass CTAs (`.panel-btn-secondary`)**: `bg-neutral-900/75 border border-white/[0.12] rounded-xl text-[#f4f5f8]`.
- **Strict Semantic Signals**:
  - **Warm Amber `#f59e0b`**: Strictly on BOLTs currency amounts paired with bare `BoltMark` (`viewBox="0 0 245.25 214.5"`, `currentColor`).
  - **Emerald `#10b981`**: Strictly on live operational status dots, active pills, and completed installer steps.
  - **Cobalt `#3b82f6`**: Interactive toggles, 2px left-edge `ActiveServicesTable` row hover bars, featured top borders.

### Motion & Transitions
- **Eon Multipage Transitions** (`components/reveals.tsx` + `app/globals.css`): `[data-reveal]` blur-rise (`1s cubic-bezier(0.22, 1, 0.36, 1)` / `1.3s cubic-bezier(0.16, 1, 0.3, 1)` with `--delay` stagger), `@utility text-quiet`, and smooth native `details.eon-faq` (`interpolate-size: allow-keywords`, `400ms`) accordions.
- **Framer Motion Springs**: `{ type: "spring", stiffness: 400, damping: 30, mass: 0.8 }` for tier/mode switchers, paired with `@number-flow/react` (`locales="en-US"`, `useGrouping: true`).
- **Zero Scroll-Hijacking**: Native browser scrolling; full `prefers-reduced-motion` support.

### Absolute Bans (Strictly Enforced)
1. **Zero Fake Server Rack Images** & **Zero Stock Hosting Renders**.
2. **Zero Emojis & Decorative Unicode**: No flag emojis, coin emojis, reaction emojis, raw checkmarks (`✓`), or stapled text arrows (`→`, `↗`, `←`, `↓`, `↑`).
3. **Zero Dumb / AI-Slop Icons**: No `Sparkles`, `Zap`, `Flame`, `Rocket`, `Gift`, `CheckCircle2`, `lucide-react` on Page 1/shell, no square icon boxes (`h-9/10/12`), no `01/02/03` decorative numbering. Use functional `@heroicons/react/24/outline` (1.5px stroke) ONLY on interactive UI controls (eye, copy, plus, menu, check).
4. **Zero Gradient Headline Text (`bg-clip-text`)** & **Zero Multi-Theme Switcher**.
5. **Canonical Domain Only**: Always `vertexnodes.top` (`dash.vertexnodes.top`, `ssh.vertexnodes.top`, `support@vertexnodes.top`). Zero `vertexnodes.net`.

---

## 2. Locked 5-Section UX Flow (`/`)

1. **Screen 1 — `BeastComparisonHero`** (`components/landing/beast-comparison-hero.tsx`):
   - Plain, confident headline: `"A free VPS that doesn't feel free."` + concise subcopy + Cobalt CTA (`Start with 5 invites` / `Open Panel`) & glass `See all plans` (`#plans`).
   - Interactive **`Typical Free Host` vs `Vertex Nodes · Free BOLTs`** comparison card with live `13 GB / 32 GB / 50 GB / 96 GB` tier switcher (`<NumberFlow />` + Amber `BoltMark`) and an honest transparent BOLTs + 72-hour active check row.
2. **Section 2 — `HonestModelBand`** (`components/landing/honest-model-band.tsx`):
   - `"How is a 96 GB server actually free?"` — 3 connected architectural hairline columns (`divide-y md:divide-y-0 md:divide-x divide-white/[0.08]`, zero floating boxes):
     1. **Community BOLTs** (Discord invites, boosts, chat milestones, events -> up to 8,000 BOLTs)
     2. **72-hour active check** (one quick Shrinkme + Turnstile check keeps abandoned VMs from hoarding real DDR4 RAM)
     3. **Paid IPv4 & resellers** (dedicated public IPv4 from `$14/mo` in crypto, Windows + Linux ISOs, zero checks, plus white-label resellers funding cluster growth)
3. **Section 3 — `RealPanelProof`** (`components/landing/real-panel-proof.tsx`):
   - `"Real software. Built in-house."` — ONE connected 3-panel architectural Vertex Panel glass container (`lg:grid-cols-3 lg:divide-x divide-white/[0.08]`, `border-t-blue-500/40`):
     - **Slice 1 (`ActiveServicesTable`)**: Interactive `h-14` fleet row with 2px Cobalt left hover bar, FlagCDN `DE` badge, click-to-reveal blurred IP (`10.42.8.14`) with Copy/Hide controls, emerald `Active (72h)` pill, and `68h 14m` timer.
     - **Slice 2 (`PterodactylDeployCard`)**: Compact 4-stage QEMU Guest Agent pipeline (`Queued` -> `Preparing` -> `Installing` -> `Live & ready` + `Replay`) + Saved Panel Credentials well (`https://panel.demo.vertexnodes.top`, Eye mask/reveal + Copy, Cloudflare Tunnel `localhost:80 / 8080`).
     - **Slice 3 (`ServerTerminalBlock`)**: Zero-IPv4 SSH switcher (`sish` / `tmate.io` / `sshx`) + copyable `ssh root@ssh.vertexnodes.top` well + Proxmox noVNC / xTerm.js note.
4. **Section 4 — `PlanMatrixTable`** (`components/landing/plan-matrix-table.tsx`, `id="plans"`):
   - All 10 Free BOLTs tiers (`VPS Nano` 13 GB through `VPS Enterprise` 96 GB) and 4 Paid Dedicated IPv4 tiers (`Starter` `$14/mo` through `Ultra` `$74/mo`) with Cobalt spring switch, 2px Cobalt left hover bars, Amber `BoltMark`, quiet 2-line policy footnote, plus one compact connected Reseller strip (`/resellers`).
5. **Section 5 — `HostingFaq` + `HostingClosingCta` + 4-Column Obsidian Footer**:
   - 5 real hosting questions using Eon's smooth `<details className="eon-faq">` accordion (`components/landing/hosting-faq.tsx`).
   - Warm closing band (`components/landing/hosting-closing-cta.tsx`): `"Start with five invites — zero card required."` + `Join Discord` & Cobalt `Open Panel`.
   - 4-column obsidian footer (`components/site-footer.tsx`, canonical `vertexnodes.top`).

---

## 3. Real Product Facts (Single Source of Truth)

All copy and data must stay 100% faithful to `lib/vertex-data.ts`:

- **Canonical URLs**:
  - Marketing Site: `https://vertexnodes.top`
  - Vertex Panel: `https://dash.vertexnodes.top` (`/auth/login`, `/auth/register`, `/earn`, `/credits`, `/reseller`, `/guides/pterodactyl`, `/device`)
  - Live Catalog API Proxy: `GET /api/catalog` (`app/api/catalog/route.ts` -> proxies `https://dash.vertexnodes.top/api/public/catalog` with 4s timeout, always HTTP 200 `{ source: "live" | "fallback", ... }`; deduplicated client-side in `lib/catalog-client.ts`)
  - Discord Community: `https://discord.gg/freevps`
  - Reverse SSH Relay: `ssh.vertexnodes.top`
  - Support Email: `support@vertexnodes.top`
- **Hardware**: AMD Ryzen 9 5950X (16-core / 32-thread Zen 3 up to 4.9 GHz), DDR4 ECC RAM, NVMe Gen4 SSD, Proxmox VE KVM, QEMU Guest Agent.
- **10 Free / BOLTs KVM Tiers** (Linux-only: Ubuntu 24.04/22.04, Debian 12, AlmaLinux 9, Alpine 3.19, Arch):
  | Plan | vCPU | DDR4 RAM | NVMe Disk | BOLTs / 30d | Discord Invites |
  | --- | --- | --- | --- | --- | --- |
  | VPS Nano | 3 | 13 GB (13312 MB) | 100 GB | 1,000 | 5 |
  | VPS Micro | 4 | 21 GB (21504 MB) | 160 GB | 1,600 | 8 |
  | VPS Mini | 6 | 25 GB (25600 MB) | 200 GB | 2,000 | 10 |
  | VPS Small | 6 | 30 GB (30720 MB) | 240 GB | 2,400 | 12 |
  | VPS Medium | 8 | 32 GB (32768 MB) | 300 GB | 3,000 | 15 |
  | VPS Large | 8 | 40 GB (40960 MB) | 320 GB | 3,200 | 16 |
  | VPS XL | 10 | 50 GB (51200 MB) | 400 GB | 4,000 | 20 |
  | VPS XXL | 10 | 64 GB (65536 MB) | 500 GB | 5,000 | 25 |
  | VPS Jumbo | 12 | 80 GB (81920 MB) | 650 GB | 6,000 | 30 |
  | VPS Enterprise | 16 | 96 GB (98304 MB) | 800 GB | 8,000 | 40 |
- **BOLTs & Free Lifecycle Rules**: 8,000 BOLTs non-transferable cap; 200 BOLTs per valid Discord invite (account > 3 months; counter resets on claim); 1× boost = 3,000 BOLTs/mo, 2× boosts = 5,000 BOLTs/mo; chat milestones 200/300 msgs = 3,000 BOLTs when active; 2× events / Happy Hour / `/redeem`; vetted support resolution 22–30 BOLTs/ticket (up to 300/day). Max 2 active free VMs, 30-day BOLTs renewal, 72-hour Shrinkme.io + Cloudflare Turnstile check, 30-min grace window, 3 verification links to reactivate suspended VM, permanent deletion after 15 days.
- **4 Paid Dedicated-IPv4 Fallback Tiers** (live hydrated from catalog API; ordered via Discord sales tickets; Linux + Windows custom ISOs; zero 72h checks; crypto BTC/ETH/SOL/USDT/LTC):
  - Dedicated KVM Starter: 4 vCPU / 16 GB DDR4 / 150 GB NVMe — `$14/mo`
  - Dedicated KVM Pro: 8 vCPU / 32 GB DDR4 / 300 GB NVMe — `$26/mo`
  - Dedicated KVM Cluster: 12 vCPU / 64 GB DDR4 / 500 GB NVMe — `$48/mo`
  - Dedicated KVM Ultra: 16 vCPU / 96 GB DDR4 / 800 GB NVMe — `$74/mo`
- **Fallback Nodes** (live hydrated from API): `Node DE-1` (`DE`, Frankfurt, Germany), `Node US-1` (`US`, New York, USA), `Node SG-1` (`SG`, Singapore).
- **1-Click Apps & Access**:
  - Pterodactyl Panel + Wings over Cloudflare Zero Trust Tunnel (`panel.yourdomain.com -> http://localhost:80`, `node1.yourdomain.com -> http://localhost:8080`, Nginx + PHP 8.3 + MariaDB + Redis + Docker + Wings + `cloudflared`, credentials delivered to dashboard + Discord DM).
  - Incus VPS Discord Bot + VMGuard (nested LXD/LXC container hosting via Discord slash commands + anti-abuse / anti-cryptominer protection).
  - Zero-IPv4 Access: `sish` (`ssh.vertexnodes.top`), `tmate` (7-layer 1-click repair), `sshx`, Proxmox `noVNC` / `xterm.js`.
  - Eon AI: 24/7 Discord AI support, automated ticket auditing, 10 free LLMs + 2 Pro models (Paid VPS), `/device` OAuth CLI auth.
- **Reseller Program**:
  - Zero-Cost Partner: `$0` upfront, up to `30%` custom markup over wholesale, keep `100%` of markup.
  - Own-Inventory Partner: prepaid wholesale capacity, unlimited markup, keep `100%` of checkout revenue.
  - `10%` lifetime referral commission on referred resellers' net profits.
  - Gateways: NOWPayments (primary), Maxelpay (fallback).
  - Payouts (~$10 USD min): `10 USDT` (TRC20/ERC20), `0.05 SOL`, `0.0002 BTC`, `0.15 LTC`, `0.003 ETH`.
  - Surfaces: `/pay/{uuid}`, `/store/{slug}`, Shadow DOM `embed.js`, zero-login `vertex-mini-panel`.
- **Verified Public Assets**: `public/favicon.svg` + 9 real screenshots in `public/images/guides/pterodactyl/`.

---

## 4. Verification Checklist (Mandatory Before Done)

Every milestone must pass all checks inside `d:\Downloads\Vertex-Panel\vertex-website`:
1. `npx tsc --noEmit` — zero TypeScript errors.
2. `npm run lint` — zero ESLint errors.
3. `npm run build` — clean Next.js production build across all routes.
4. `node C:\Users\User\.gemini\config\skills\avoid-ai-design\scripts\detect.mjs` — zero P0 findings, zero emojis, zero `lucide-react` slop, zero square icon boxes, zero `bg-clip-text`, zero `vertexnodes.net` on Page 1 & shared shell.
5. Playwright visual & interactive inspection at desktop (`1440×900`) and mobile (`390×844`):
   - Zero `console.error`, zero `pageerror`, single deduplicated `/api/catalog` HTTP 200 request, zero horizontal overflow, all `[data-reveal]` sections visible (`stuckRevealsCount: 0`).
   - Verify pure `#000000` obsidian + deep Cobalt glow + `.grain` texture, `BeastComparisonHero` 13/32/50/96 GB switcher, `HonestModelBand` 3 connected columns, `RealPanelProof` click-to-reveal IP + Pterodactyl Eye/Copy + Zero-IPv4 SSH copy, `PlanMatrixTable` (`#plans`) + Reseller strip, `HostingFaq` smooth accordions, and `HostingClosingCta` + 4-col obsidian Footer.
