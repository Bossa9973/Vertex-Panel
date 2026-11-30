# Vertex Nodes Website Merge & HidenCloud Clone — Full Context Handoff

> **Created**: 2026-11-30  
> **Primary Workspace**: `d:\Downloads\Vertex-Panel` (`origin: https://github.com/Bossa9973/Vertex-Panel.git`, branch `main`)  
> **Website Repo (nested git repo, gitignored by parent)**: `d:\Downloads\Vertex-Panel\vertex-website` (`origin: https://github.com/Bossa9973/vertex-website.git`, branch `main`)

---

## 1. Executive Summary & Exact User Goal

The user wants to build the next flagship **Vertex Nodes** English VPS hosting homepage (`/`) by:
1. **Keeping `/weirdhost`** as an untouched reference clone (already completed and verified).
2. **Cloning `https://www.hidencloud.com/` (main landing page only)** at **`/hidencloud`** using the `clone-website` skill (`C:\Users\User\.gemini\config\skills\clone-website\SKILL.md`).
3. **Merging HidenCloud + Weirdhost + Authentic Vertex Panel UI** into the new **Vertex Nodes homepage (`/`)**, translated into English and refocused strictly on **VPS hosting** (bare-metal AMD Ryzen 9 5950X KVM VPS, Free via Discord BOLTs or Paid Dedicated IPv4).

**CRITICAL USER CONSTRAINT**:
- **Structure**: **HidenCloud** drives the top/header & pricing showcase; **Weirdhost** drives the rest of the page (scroll-scrubbed interactive console, diagonal scroll-reveal slam, dark-to-light editorial rhythm, animated spec counters, architecture section, closing CTA, footer).
- **Card & Component Styling**: **"the cards and stuff should be brought from the vertex panel looks"** — do NOT invent generic dark glass or copy HidenCloud's purple cards verbatim on `/`; pull the exact card surfaces, cobalt-blue glowing selection rings, amber BOLTs accents, emerald status badges, and recessed dark input wells from the real Vertex Panel codebase (`resources/scripts/components/dashboard/*`).
- **No Weirdhost/Minecraft Assets on `/`**: Zero Minecraft skins, ingots, netherite armor, dancing menu clips, or Minecraft tower video on the Vertex homepage. Keep the **motion mechanics** (diagonal scroll reveal, scroll-scrubbed console, adaptive header, animated counters), rebuilt with VPS/Proxmox/Ryzen-native visuals and copy.

---

## 2. Locked Decisions from `/grill-me` Interview

We ran a structured `/grill-me` interview and locked **4 core architectural decisions**:

| # | Decision Branch | Locked User Choice |
| :--- | :--- | :--- |
| **1** | **Routes & Ownership** | Keep `/weirdhost` and add `/hidencloud` as isolated reference clones; **replace the main Vertex homepage (`/`)** with the merged Vertex VPS design. |
| **2** | **Visual Theme Blend** | Weirdhost's crisp dark (`#111111`) + light (`#f7f7f7`) alternating editorial rhythm and adaptive header tone, upgraded with **Vertex Panel's authentic card/component look** and electric cobalt blue / cyan / amber-BOLTs accents on dark sections. |
| **3** | **Weirdhost Scroll-Reveal Centerpiece (`hm-tw-track`)** | Keep Weirdhost's **diagonal scroll-reveal motion mechanic** (without the Minecraft tower video), replacing it with a crisp full-bleed Vertex hardware / datacenter typography slam: **`"Zero setup. Full root."`** |
| **4** | **Top-to-Bottom Section Merge + Card Look** | **HidenCloud top** (Navbar + Obsidian Hero + Trust Strip + Pricing Cards for Free BOLTs & Paid Dedicated IPv4) → **Weirdhost body** (Scroll-Scrubbed Proxmox KVM Panel Console + Diagonal `"Zero setup. Full root."` Slam + Dark-to-Light `"Why Free?"` Editorial Band + Animated Spec Counters + Zero-IPv4/DDoS Architecture + Closing CTA & Footer) — **with all cards, badges, toggles, and buttons styled directly after the real Vertex Panel UI**. |

### Remaining Minor Clarifications (Optional 1–2 Quick Questions Before Coding `/`)
If resuming with `/grill-me`, only 2 small details weren't asked yet:
1. **Navbar behavior on `/`**: Should the top navbar stay HidenCloud-style (clean dark bar with `Services` dropdown + `Plans / Apps / Resellers / Status / Guides / FAQ` + `Open Panel` CTA) while gaining Weirdhost's adaptive light/dark tone switch on scroll, OR keep Weirdhost's animated SVG-stem mega-menu? *(Recommended: HidenCloud structure + Vertex Panel styling + Weirdhost's adaptive `on-light` tone switching on scroll so it stays crisp over the light middle sections.)*
2. **Pricing cards density on `/`**: Should the pricing block on `/` show a **Free (BOLTs) / Paid (Dedicated IPv4)** pill toggle using the exact `VpsDeployModal.tsx` 3-up paginated card grid (or 4 flagship tiers + link to `/plans` for all 10 Free tiers), followed by a compact honest Free vs. Paid trade-off strip? *(Recommended: Segmented Vertex Panel pill switch between Free BOLTs [4 flagship tiers or paginated 3-up matching `VpsDeployModal.tsx`] and Paid Dedicated IPv4 [4 tiers from $14–$74/mo], plus an honest 5-row Free vs. Paid trade-off strip right below.)*

---

## 3. Authentic Vertex Panel Design System (Extracted from Real Codebase & Screenshots)

These tokens were inspected directly from the live Vertex Panel React components in `d:\Downloads\Vertex-Panel\resources\scripts\` and verified against screenshots in `d:\Downloads\Vertex-Panel\vertex-website\public\images\guides\pterodactyl\` (`deploy-modal-ptero.jpg`, `deploy-status-ready.jpg`).

### 3.1 Exact Source Files to Reference
- **Plan Cards & Modal Shell**: `resources/scripts/components/dashboard/VpsDeployModal.tsx` (especially lines `1010–1260`)
- **Quick Service Cards**: `resources/scripts/components/dashboard/QuickServicesGrid.tsx`
- **BOLTs Glass Wallet Card**: `resources/scripts/components/dashboard/GlassWalletCard.tsx`
- **Hero / Promo Banner + Grid Mesh**: `resources/scripts/components/dashboard/PromoBannersRow.tsx`
- **Server Summary Card**: `resources/scripts/components/dashboard/ServerCard.tsx`
- **Global CSS Variables**: `resources/scripts/assets/css/tailwind.css`
- **Real Panel Screenshots**:
  - `vertex-website/public/images/guides/pterodactyl/deploy-modal-ptero.jpg`
  - `vertex-website/public/images/guides/pterodactyl/deploy-status-ready.jpg`
  - `vertex-website/public/images/guides/pterodactyl/deploy-status-installing.jpg`
  - `vertex-website/public/images/guides/pterodactyl/deploy-modal-admin.png`

### 3.2 Exact Vertex Panel Visual Tokens & Tailwind Recipes
- **Atmospheric Dark Background / Modal Top Glow**:
  - Deep space-navy top radial glow (`#060b28` fading to `#050508` / `#0a0b0e`) with subtle starfield flecks (`Sparkles` component) and faint 24px technical grid (`bg-[linear-gradient(to_right,#1f293d15_1px,transparent_1px),linear-gradient(to_bottom,#1f293d15_1px,transparent_1px)] bg-[size:24px_24px]`).
- **Standard Vertex Card Surface (`QuickServicesGrid` / `VpsDeployModal` unselected)**:
  ```tsx
  "bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border border-white/[0.06] rounded-2xl shadow-[0px_0px_60px_-20px_rgba(9,0,255,0.2)]"
  ```
- **Featured / Selected Plan Card (`VpsDeployModal.tsx` lines 1166–1171)**:
  ```tsx
  "bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border border-blue-500 ring-2 ring-blue-500/40 shadow-[0px_-13px_300px_0px_#0900ff] rounded-2xl"
  ```
  *(Note: On a full landing page, tone the outer blue bloom slightly for readability when multiple cards sit together, e.g. `shadow-[0_0_40px_-8px_rgba(37,99,235,0.45)]`, while keeping the unmistakable cobalt ring + deep blue atmospheric top glow seen in `deploy-modal-ptero.jpg`.)*
- **Glass Wallet / Highlight Card (`GlassWalletCard.tsx`)**:
  ```tsx
  "rounded-2xl border border-white/10 bg-gradient-to-br from-neutral-900/90 via-blue-950/40 to-neutral-950/90 backdrop-blur-xl shadow-2xl hover:border-blue-500/40"
  ```
  With subtle dual ambient corner blurs: `bg-blue-600/15 blur-3xl` (top-right) and `bg-amber-500/10 blur-3xl` (bottom-left).
- **Recessed Nested Wells / Inputs (from `deploy-modal-ptero.jpg` & `deploy-status-ready.jpg`)**:
  - Card container: `#131416` with `border border-white/[0.08] rounded-2xl`
  - Inner field/row well: `#0a0b0d` with `border border-white/[0.07] rounded-xl`
  - Uppercase micro-labels: `text-[11px] font-semibold uppercase tracking-wider text-zinc-400`
  - Monospace values: `font-mono text-sm text-white`
- **Pill Switcher / Stepper Track (from `deploy-modal-ptero.jpg`)**:
  - Track: `bg-[#0d0e11] border border-white/10 rounded-full p-1`
  - Active pill: `bg-gradient-to-t from-blue-500 to-blue-600 text-white shadow-[0_0_20px_rgba(37,99,235,0.45)] rounded-full`
- **Primary & Secondary Buttons (`VpsDeployModal.tsx`)**:
  - Primary CTA: `bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 border border-blue-400/80 shadow-lg shadow-blue-800/50 text-white font-bold rounded-xl`
  - Secondary Dark CTA: `bg-gradient-to-t from-neutral-950 to-neutral-700 border border-neutral-800 hover:border-neutral-600 text-white font-bold rounded-xl`
  - Discord CTA: `bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold rounded-xl shadow-md shadow-[#5865F2]/25`
- **Spec Bullet Color Coding (`VpsDeployModal.tsx` lines 1216–1233)**:
  - **vCPU**: `bg-blue-500` dot + `text-blue-400` CPU icon
  - **RAM**: `bg-emerald-500` dot + `text-emerald-400` Server icon
  - **NVMe Storage**: `bg-indigo-500` dot + `text-indigo-400` Disk icon
  - **BOLTs Currency**: `text-amber-400` with lightning/bolt icon (`BoltSvgIcon`)
- **Micro-Badges**:
  - Free / Online: `bg-emerald-500/10 border border-emerald-500/20 text-emerald-400`
  - Cloudflare / Setup: `bg-blue-500/15 border border-blue-500/25 text-blue-300`
  - OS / Neutral: `bg-white/5 border border-white/10 text-zinc-300`
- **Light Editorial Sections (`on-light` from Weirdhost)**:
  - Surface: `#f7f7f7` / `#ececec`, ink `#141414`, secondary `#4a4a4a`, hairline borders `rgba(20, 20, 20, 0.12)`
  - Smooth transitions via Weirdhost's `.hm-fade--to-light` and `.hm-fade--to-dark`

---

## 4. What Is Already Built & Verified

### 4.1 Weirdhost Clone (`/weirdhost`) — COMPLETE & VERIFIED
- **Route**: `http://localhost:3000/weirdhost`
- **Owning Files** (in `vertex-website/`):
  - `app/weirdhost/layout.tsx`
  - `app/weirdhost/page.tsx`
  - `components/sites/weirdhost/WeirdhostLanding.tsx` (1,912 lines — adaptive light/dark canvas header, seeded SVG stems mega-menu, dance clips, typewriter hero, scroll-scrubbed Paper 1.20.4 panel console, WebGL tower shader slam, spec counters, footer)
  - `components/sites/weirdhost/weirdhost.css` (scoped under `.wh-root`, `@font-face` for `WH LineSeed`)
- **Assets**: `vertex-website/public/sites/weirdhost/` (38 files, 13.76 MB total: fonts, images, `tower-*.mp4/webp`, `dance-*.mp4/webp`)
- **Documentation**: `docs/research/weirdhost/route-map.md`
- **Verification**:
  - `npm run check` and `npm run build` passed (exit 0)
  - Side-by-side Playwright check matched exact scrollHeight (`8211px` desktop, `8778px` mobile), 0 console/page errors, 0 failed assets, 0 broken images.
  - Note: Fixed ESLint hooks rules in `WeirdhostLanding.tsx` (`glCtx` instead of `GL`, `activateSource` instead of `use`).

### 4.2 Existing Vertex Nodes Website (`/`, `/plans`, `/apps`, `/resellers`, `/status`, `/guides`, `/faq`, `/terms`, `/privacy`)
- **Single Source of Truth Data**: `vertex-website/lib/vertex-data.ts`
  - **Brand**: `Vertex Nodes` (`https://vertexnodes.top`, panel `https://dash.vertexnodes.top`, Discord `https://discord.gg/freevps`, SSH `ssh.vertexnodes.top`)
  - **Hardware**: Bare-metal **AMD Ryzen 9 5950X** (16c/32t up to 4.9 GHz), **DDR4 ECC RAM**, **NVMe Gen4 SSD**, **Proxmox VE KVM**, **QEMU Guest Agent** (Zero-SSH 1-Click Installers)
  - **Locations**: Frankfurt (`DE`), New York (`US`), Singapore (`SG`)
  - **10 Free BOLTs Tiers** (`FREE_BOLTS_PLANS`):
    - `VPS Nano`: 3 vCPU · 13 GB RAM · 100 GB NVMe · 1,000 BOLTs (5 invites)
    - `VPS Micro`: 4 vCPU · 21 GB RAM · 160 GB NVMe · 1,600 BOLTs (8 invites)
    - `VPS Mini`: 6 vCPU · 25 GB RAM · 200 GB NVMe · 2,000 BOLTs (10 invites)
    - `VPS Small`: 6 vCPU · 30 GB RAM · 240 GB NVMe · 2,400 BOLTs (12 invites)
    - `VPS Medium` *(Popular)*: 8 vCPU · 32 GB RAM · 300 GB NVMe · 3,000 BOLTs (15 invites or 1× Discord Boost)
    - `VPS Large`: 8 vCPU · 40 GB RAM · 320 GB NVMe · 3,200 BOLTs (16 invites)
    - `VPS XL`: 10 vCPU · 50 GB RAM · 400 GB NVMe · 4,000 BOLTs (20 invites)
    - `VPS XXL`: 10 vCPU · 64 GB RAM · 500 GB NVMe · 5,000 BOLTs (25 invites or 2× Discord Boosts)
    - `VPS Jumbo`: 12 vCPU · 80 GB RAM · 650 GB NVMe · 6,000 BOLTs (30 invites)
    - `VPS Enterprise`: 16 vCPU · 96 GB RAM · 800 GB NVMe · 8,000 BOLTs (40 invites)
  - **4 Paid Dedicated IPv4 Tiers** (`FALLBACK_PAID_PLANS`, crypto: `USDT`, `SOL`, `BTC`, `LTC`, `ETH`):
    - `Dedicated KVM Starter`: 4 vCPU · 16 GB RAM · 150 GB NVMe · `$14/mo`
    - `Dedicated KVM Pro`: 8 vCPU · 32 GB RAM · 300 GB NVMe · `$26/mo`
    - `Dedicated KVM Cluster`: 12 vCPU · 64 GB RAM · 500 GB NVMe · `$48/mo`
    - `Dedicated KVM Ultra`: 16 vCPU · 96 GB RAM · 800 GB NVMe · `$74/mo`
  - **Honest Free Constraints**: Zero IPv4 NAT (`Cloudflare Tunnel`, `ssh.vertexnodes.top` sish, `tmate`, `sshx`, `noVNC`), 72h browser activity check (1 Shrinkme.io + Turnstile link, 30m grace, 3 links to recover within 15d), 30-day BOLTs renewal, Linux only, max 2 active VMs, 8,000 BOLTs cap.
  - **1-Click Apps**: `Pterodactyl Panel + Wings` (Zero-IPv4 over Cloudflare Tunnel), `Incus VPS Discord Bot + VMGuard`, `Zero IPv4 SSH & Browser Access`, `Eon AI Support & CLI`.
  - **OS Templates**: Ubuntu 24.04 LTS, Ubuntu 22.04 LTS, Debian 12, AlmaLinux 9, Alpine Linux 3.19, Arch Linux.
- **Design Research Brief**: `docs/research/design-research-brief.md`

---

## 5. HidenCloud (`https://www.hidencloud.com/`) Live Recon Notes

### Important Technical Notes
- **`https://www.hidencloud.com/` (root)** returns **`HTTP 200`** cleanly on desktop (`1440×900`) and mobile (`375×812`).
- **`https://www.hidencloud.com/service/free-server`** is gated by Cloudflare (`520` / `403` security check) — **DO NOT bypass or touch it**; the user explicitly requested cloning **main (`https://www.hidencloud.com/`) only**.
- **Playwright Wait Mode**: Do NOT use `waitUntil: 'networkidle'` on `hidencloud.com` — live background widgets/scripts cause `networkidle` to hang and time out at 30s. Always use `waitUntil: 'load'` followed by `await page.waitForTimeout(2500)`.
- **Chrome DevTools MCP Note**: In this Windows environment, the browser subagent previously failed with `DevToolsActivePort ENOENT`. Direct `playwright-core` (already installed inside `d:\Downloads\Vertex-Panel\vertex-website\node_modules`) launched with `executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'` in headless mode works reliably for full DOM/CSS extraction, asset inspection, and side-by-side screenshot verification.

### Measured Structure of `https://www.hidencloud.com/` (1440×900, scrollHeight ~6567px)
- **Top Announcement Bar** (`#bf2026-bar`, 67px): Promotional countdown strip (Black Friday 2026 promo bar active at capture time).
- **Navbar** (`NAV`, 104px desktop / 76px mobile): Brand (`HidenCloud`) + `Services` dropdown + `Docs`, `Support`, `Status`, `Cloudy AI`, `Partners` + Language dropdown (`EN / ES / FR / CA / DE`) + `My Account` CTA + mobile `#mobile-sidebar`.
- **Section 1 — Hero (`#services-header`, 678px)**: Category pill/H1 (`Game Server`), Display H2 (`Powerful Game server hosting For all.`), Subhead H3 (`Accelerate your Game Server developement.`), primary CTA + dark obsidian (`#07070c`) backdrop.
- **Section 2 — Feature/Trust Strip (268px)**: Compact highlights row immediately below hero.
- **Section 3 — Flexible Pricing (`1153px`)**: `Flexible pricing For teams of all sizes`, billing period pill switcher (`Weekly / Monthly / Quarterly`), 3 elevated violet-tinted glass cards (`rgba(113,99,219,0.07)`, `1px solid rgba(192,182,242,0.24)`, `21px` radius): `€1.99/MO` (Best for small projects), `€4.99/MO` (Most popular plan — elevated center), `€9.99/MO` (Best for big projects).
- **Section 4 — Supported Games Carousel (`660px`)**: `Supports more Than 40+ famous games` interactive carousel.
- **Section 5 — Extra Features (`414px`)**: `Extra Features` (`IP Addresses`, `Dedicated Port`, etc.).
- **Section 6 — Software & Games Grid (`388px`)**: `Supports all popular Games & Softwares`.
- **Section 7 — Brand Statement (`308px`)**: `HidenCloud - Where power meets security`.
- **Section 8 — FAQ Accordion (`608px`)**: `Frequently Asked Questions`.
- **Section 9 — Closing Banner (`261px`)**: `Reliable. Versatile. Scalable. Host it all. With Us.`
- **Footer (`699px`)**: Multi-column dark footer (Brand + contact + socials, Our Services, Company, Legal).

---

## 6. Execution Plan for Next Session

### Phase 1 — Clone `https://www.hidencloud.com/` at `/hidencloud` (Follow `clone-website` Skill)
1. **Deep Observe**: Run a Playwright script against `https://www.hidencloud.com/` at `1440×900` and `375×812` (`waitUntil: 'load'`) to capture:
   - Full HTML/DOM structure, computed styles, CSS files, fonts (`Inter` etc.), images/SVGs, interactive JS behaviors (Services dropdown, language switcher, mobile sidebar, billing period pricing tabs, games carousel, FAQ accordion).
   - Reference screenshots at `1440px` and `375px` saved under `docs/research/hidencloud/`.
2. **Download Real Assets**: Save fonts, images, icons, and logos to `vertex-website/public/sites/hidencloud/` and document exact source-to-local mappings in `docs/research/hidencloud/route-map.md`.
3. **Build Isolated Route**:
   - `vertex-website/app/hidencloud/layout.tsx`
   - `vertex-website/app/hidencloud/page.tsx`
   - `vertex-website/components/sites/hidencloud/HidenCloudLanding.tsx`
   - `vertex-website/components/sites/hidencloud/hidencloud.css` (strictly scoped under `.hc-root` so it never leaks into `/` or `/weirdhost`)
   - Point out-of-scope links to `https://www.hidencloud.com/...`.
4. **Compare & Repair**: Side-by-side Playwright check at `1440px` & `375px` comparing live `hidencloud.com` vs `localhost:3000/hidencloud` (layout heights, typography, interactive tabs/accordion/dropdowns, zero console errors, zero broken images).

### Phase 2 — Build Merged Vertex Nodes Homepage (`/`)
Merge **HidenCloud top + Weirdhost middle/bottom + Authentic Vertex Panel card styling** in clean English, 100% VPS-focused:

1. **Header (HidenCloud structure + Vertex Panel styling + Weirdhost adaptive tone)**:
   - Vertex logo (`VertexLogo`) + `Plans`, `Apps`, `Resellers`, `Status`, `Guides`, `FAQ` (with optional clean Services dropdown for Free KVM VPS / Dedicated IPv4 / 1-Click Pterodactyl / Reseller Storefronts) + `Join Discord` & `Open Panel` (`dash.vertexnodes.top`) blue glowing CTA.
   - Smoothly adapts contrast (`on-light`) when scrolling over the light editorial bands, just like Weirdhost's header.
2. **Hero (HidenCloud obsidian hero framing + Weirdhost typewriter punch + Vertex Panel atmospheric glow)**:
   - Subtle cobalt top radial glow + faint 24px grid + starfield accent (matching `VpsDeployModal` / `PromoBannersRow`).
   - Category pill: `AMD Ryzen 9 5950X · Proxmox VE KVM`.
   - Bold headline with subtle VPS typewriter accent: e.g. `High-RAM [KVM VPS / Ubuntu 24.04 / Pterodactyl / Docker] Hosting — Free or Dedicated.`
   - Crisp spec subtitle: `13 GB to 96 GB DDR4 ECC RAM · NVMe Gen4 · Frankfurt, New York & Singapore`.
   - Primary Vertex Panel cobalt CTA (`Deploy Free VPS →` → `dash.vertexnodes.top`) + secondary dark CTA (`Explore Plans` → `#pricing`).
3. **Trust / Infrastructure Pillars Strip (HidenCloud section 2 layout, Vertex Panel `QuickServicesGrid` card styling)**:
   - 4 compact Vertex Panel cards (`bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-white/[0.06]`): Ryzen 9 5950X Bare-Metal, Proxmox VE KVM + QEMU Agent, Zero-IPv4 Tunnels / Dedicated IPv4, 24/7 Discord & Eon AI Support.
4. **VPS Pricing Section (HidenCloud pricing layout + Exact `VpsDeployModal.tsx` & `GlassWalletCard.tsx` Card Styling)**:
   - Vertex Panel pill switch (`Free (BOLTs)` vs `Paid (Dedicated IPv4)`).
   - **Free (BOLTs)** mode: 4 flagship tiers (`VPS Nano` 13 GB / 1k BOLTs, `VPS Medium` 32 GB / 3k BOLTs [Featured cobalt ring + glow], `VPS XXL` 64 GB / 5k BOLTs, `VPS Enterprise` 96 GB / 8k BOLTs) with amber BOLTs badge, blue/emerald/indigo spec dots, and `"View all 10 Free tiers → /plans"` link.
   - **Paid (Dedicated IPv4)** mode: All 4 tiers (`Starter` $14/mo, `Pro` $26/mo [Featured cobalt ring + glow], `Cluster` $48/mo, `Ultra` $74/mo) with crypto badges (`USDT · SOL · BTC · LTC · ETH`) and `"No 72h checks · Full Root · Dedicated IPv4"`.
   - Compact **Honest Free vs. Paid Trade-off Strip** right below (never hiding 72h activity check or Zero-IPv4 NAT on Free).
5. **Scroll-Scrubbed Interactive Panel Console (Weirdhost `#hm-panel` mechanic, rebuilt for Vertex VPS & Vertex Panel UI)**:
   - Left column: `"Built for root access, not ticket queues"` + 4 icon-led capabilities (`Proxmox KVM Dashboard`, `1-Click Pterodactyl + Wings`, `Zero-IPv4 SSH & noVNC`, `Instant OS Reinstalls`).
   - Right column: Framed Vertex Panel console window (`#131416` shell + `#0a0b0d` recessed terminal) — scroll-scrubbed (and clickable fallback):
     - Step 1: Pick between **Ubuntu 24.04 KVM VPS** (`Ryzen 9 5950X · Root SSH`) or **1-Click Pterodactyl + Wings** (`Cloudflare Tunnel · Zero IPv4`) → press `Deploy VPS`.
     - Step 2: Live QEMU Guest Agent / Proxmox boot log stream (`cloud-init`, `cloudflared tunnel`, `ssh.vertexnodes.top` ready, `panel.yourdomain.com -> localhost:80`).
6. **Full-Bleed Diagonal Scroll-Reveal Slam (Weirdhost `hm-tw-track` mechanic, VPS-native)**:
   - Clean diagonal wipe reveal with Vertex cobalt/obsidian architectural backdrop and huge bold display slam: **`"Zero setup."`** / **`"Full root."`** (no Minecraft tower video).
7. **Smooth Dark → Light Fade (`hm-fade--to-light`) + `"Why Is It Free?"` Editorial Band (`on-light`, Weirdhost rhythm)**:
   - Honest explanation of the BOLTs community economy (Discord invites, Server Boosts, chat quests, 72h sponsored renewals, paid dedicated IPv4 & B2B resellers funding bare-metal Ryzen nodes) + real Vertex Panel card preview/callout + `"Start Earning BOLTs →"`.
   - 2-Stat Trust Strip below (use ONLY verified factual specs — never invent fake user counts! e.g. **`96 GB`** max free DDR4 ECC RAM / **`3 Regions`** Frankfurt · New York · Singapore, or **`10 Tiers`** Free KVM + **`4 Tiers`** Dedicated IPv4).
8. **3-Card Advantages Grid + Animated Spec Counters (`hm-specs`, Weirdhost rhythm)**:
   - Giant counting spec numbers powered by IntersectionObserver: **`96`** GB DDR4 ECC RAM · **`800`** GB NVMe Gen4 SSD · **`16`** Ryzen 9 5950X vCPUs.
9. **Zero-IPv4 Networking & Security Architecture (`hm-ddos` + `hm-diagram`, Weirdhost rhythm)**:
   - Clean custom SVG architectural diagram showing **Free Tier** (`User → Cloudflare Tunnel / ssh.vertexnodes.top / noVNC → Proxmox KVM VM + VMGuard`) vs **Paid Tier** (`Direct Public IPv4 → Unrestricted Ports → Proxmox KVM VM`).
10. **Smooth Light → Dark Fade (`hm-fade--to-dark`) + Closing CTA (`hm-cta`) + Footer**:
    - 2-column closing CTA (`"Ready to deploy?"` + 6-point Vertex summary + cobalt CTA button + `"Need dedicated IPv4? View Paid Plans →"`) and clean Vertex footer linking to `/plans`, `/apps`, `/resellers`, `/status`, `/guides`, `/faq`, `/terms`, `/privacy`, plus Discord & `dash.vertexnodes.top`.

### Phase 3 — Verification Gate (GRAVITAS Standard)
Run and verify after edits inside `d:\Downloads\Vertex-Panel\vertex-website`:
1. `npm run check` (TypeScript + ESLint)
2. `npm run build` (Next.js production build)
3. Playwright verification across `1440×900` and `375×812` on:
   - `http://localhost:3000/` (merged Vertex homepage)
   - `http://localhost:3000/hidencloud` (HidenCloud clone vs live source)
   - `http://localhost:3000/weirdhost` (regression check — still intact)
   - Confirm: 0 console errors, 0 page errors, 0 broken images, 0 horizontal overflow, no navbar overlap, all interactive controls working.

---

## 7. Local Dev Server Note
- Port `3000` already had a running Next.js dev process (`node.exe`) serving `d:\Downloads\Vertex-Panel\vertex-website` during this session.
- Routes currently live:
  - `http://localhost:3000/` (current Vertex Nodes homepage)
  - `http://localhost:3000/weirdhost` (Weirdhost clone)
- To start fresh if not running: `cd d:\Downloads\Vertex-Panel\vertex-website && npm run dev -- -p 3000`
