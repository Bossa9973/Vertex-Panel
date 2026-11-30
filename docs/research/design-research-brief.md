# Design Research Brief — Reference Surface, Typography & UX Measurements

> **Scope & Boundaries**: Extracted strictly from Chromium DevTools inspection at `1440×900` (desktop) and `375×812` (mobile). Zero brand assets, logos, illustrations, or copy were copied from either site.
>
> **Origin Availability Note**:
> - `https://weirdhost.xyz/` loaded cleanly (`HTTP 200`) on both `1440px` and `375px`.
> - `https://www.hidencloud.com/service/free-server` returned Cloudflare `Error 520` on first request and an `HTTP 403` automated security verification gate on retry, so that specific subpage's DOM could not be inspected. `https://www.hidencloud.com/` (root) loaded cleanly (`HTTP 200`) at both viewports and supplied HidenCloud's live typography, surface contrast, and pricing card elevation measurements.

---

## 1. Measured Typography Scale

| Role | Weirdhost (`1440px` / `375px`) | HidenCloud Root (`1440px` / `375px`) | Design Takeaway for Vertex |
| :--- | :--- | :--- | :--- |
| **Font Stack** | `WH LineSeed` (`100`, `400`, `700`) | `Inter, sans-serif` | Use `Geist Sans` + `Geist Mono` (`tabular-nums`) for crisp technical contrast |
| **H1 (Hero)** | `60px / 70.8px` (`w700`, `-0.9px`) → `36px / 42.48px` (`-0.54px`) | Hero display H2: `48px / 60px` (`w700`) | Strong desktop-to-mobile jump (`~60px` desktop, `36px` mobile) with tight negative tracking |
| **H2 (Section)** | `40px / 50px` (`w700`, `-0.4px`) → `28px / 35px` (`-0.28px`) | `48px / 60px` (`w700`); Price figures `60px / 60px` (`w800`) | Keep section titles `32px–44px` desktop / `28px` mobile; oversized numerals (`48px–60px`) for specs/pricing |
| **H3 (Card Title)** | `23px / 29.9px` (`w700`) → `21px / 27.3px` | `24px / 30px` (`w600`); subhead `20px / 28px` (`w400`) | `20px–24px` (`600` weight) keeps card headers scannable without crowding |
| **Lead / Body** | Lead `20px / 32px` → `17px / 27.2px`; Body `16.5px / 29.7px` → `15.5px / 27.9px` | Body `16px / 24px` (`w400`) | Generous `1.6–1.75` line-height on prose; `15px–16px` readable body on mobile |
| **Controls / Pill CTA** | `15.5px / 16px` (`w700`), `100px` pill radius | Compact pill tabs (`Weekly / Monthly / Quarterly`) | Crisp `14px` (`600` weight) controls with single-line labels |

---

## 2. Section Whitespace & Responsive Rhythm

- **Weirdhost Navbar**: `fixed` top bar (`77px` desktop, `64px` mobile), `rgba(0,0,0,0)` over hero transitioning to solid `#111111` on scroll.
- **Weirdhost Hero**: `pt: 96px`, `pb: 56px` (`1440px`) → `pt: 84px`, `pb: 48px` (`375px`). Clean single-row CTA below lead copy.
- **Weirdhost Section Padding**: `pt: 90px–120px`, `pb: 70px–130px` on desktop; tightens to `pt: 56px–72px`, `pb: 32px–88px` on `375px` mobile.
- **Weirdhost Card Padding**: `28px 24px` (`1440px` and `375px`).
- **HidenCloud Navbar**: `104px` desktop, `76px` mobile (`position: relative`).
- **Total Page Discipline**: Weirdhost spans `8211px` across 9 sections; Vertex should stay **dramatically tighter (~2800px–3400px desktop)** across 5 focused sections so visitors reach plans, console, and comparison within 3–4 scrolls.

---

## 3. Surface Contrast & Color Tokens

- **Weirdhost Surface Stack**:
  - Primary dark canvas: `rgb(17, 17, 17)` (`#111111`)
  - Elevated console / card surfaces: `rgb(20, 20, 20)` (`#141414`) and `rgb(30, 30, 30)` (`#1e1e1e`)
  - Hairline borders: `1px solid rgb(48, 48, 48)` (`#303030`)
  - Dark-surface text: `rgb(244, 244, 244)` (`#f4f4f4`) primary, `rgb(181, 181, 181)` (`#b5b5b5`) secondary
  - High-contrast light break sections: `rgb(247, 247, 247)` / `rgb(236, 236, 236)` with `rgb(20, 20, 20)` headings and `rgb(74, 74, 74)` body.
- **HidenCloud Surface Stack**:
  - Deep navy-obsidian ground: `rgb(7, 7, 12)` (`#07070c`)
  - Tinted glass pricing card surface: `rgba(113, 99, 219, 0.07)` with `1px solid rgba(192, 182, 242, 0.24)` hairline border
  - Primary text: `#ffffff`, accented by cool indigo/violet pill highlights (`#7163db` family) on featured tiers and active billing pills.
- **Application to Vertex Nodes**: Avoid flat `#000000`/`#181818` monochrome wireframes. Pair a deep `#06070a` obsidian ground with layered slate-obsidian panels (`#0c0f16` / `#111622`), subtle crisp `rgba(255, 255, 255, 0.09)` borders, cool electric cyan/blue & emerald status illumination (`#38bdf8` / `#2563eb` / `#10b981`) for hardware/network depth, and warm amber (`#f59e0b`) strictly for BOLTs economy markers.

---

## 4. Card Elevation & Radius System

- **Weirdhost Console Shell (`hm-demo`)**:
  - Dimensions: `682px × 500px` desktop, `16px` border-radius
  - Surface: `rgb(20, 20, 20)` (`#141414`), `1px solid rgb(48, 48, 48)`
  - Dual-layer elevation: `inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 40px 80px -40px rgba(0, 0, 0, 0.8)` (top specular highlight + deep drop shadow).
- **HidenCloud Tier Cards**:
  - `21px` radius (`~20px`), `1px solid rgba(192, 182, 242, 0.24)`, subtle tinted backdrop fill (`rgba(113, 99, 219, 0.07)`).
  - Visual hierarchy via **featured center elevation**: the recommended tier sits taller with a slightly stronger border/tint and a centered pill badge above the price figure.

---

## 5. Interactive Console UX (Observed on Weirdhost `#hm-panel`)

1. **Two-Column Split Layout**:
   - Left column (`~40%`): concise section headline + 4 compact icon-prefixed capability items (`Dashboard`, `1-click start`, `File browser`, `Subdomain/tunnel`).
   - Right column (`~60%`): single framed `16px`-radius console window (`#141414` header bar + `#000000` output viewport + bottom command bar).
2. **State Progression Without Form Bloat**:
   - **Step 1 (Pick)**: 2-card workload picker inside the panel shell + single wide CTA button.
   - **Step 2 (Live Console)**: clean header showing mark + server name + runtime tag (`Paper 1.20.4`), color-coded prompt (`server@console~`), timestamped `[INFO]` boot sequence, and a bottom `> Enter command` bar.
3. **Why it works**: One focused interactive viewport, zero slider clutter, zero fake macOS traffic-light dots, and clear visual separation between the header strip, log viewport, and prompt input.

---

## 6. Honest Free vs. Paid Comparison Structure

- **Direct Observation Status**: `hidencloud.com/service/free-server` could not be observed (Cloudflare `520` / `403` security gate), while `hidencloud.com/` demonstrated clean card-level tier differentiation (pill badges, oversized price numerals, icon-led spec lists, and explicit resource ceilings like `Performance: Low` vs. `Medium` vs. `High`).
- **Vertex Comparison Architecture**:
  - Present **Free (BOLTs)** and **Paid (Dedicated IPv4)** side-by-side in **2 scannable cards + 1 compact 5-row trade-off table**, never hiding the real free-tier constraints:
    - **Free (BOLTs)**: `$0/mo` · `13 GB – 96 GB DDR4 ECC` · `1,000–8,000 BOLTs` (invites, boosts, quests) · **Zero IPv4 NAT** (Cloudflare Tunnel, `ssh.vertexnodes.top`, `tmate`, `noVNC`) · **72h browser activity check** (30m grace, 15d recovery) · Linux only · max 2 active VMs.
    - **Paid (Dedicated IPv4)**: `From $14/mo` (crypto: `USDT`, `SOL`, `BTC`, `LTC`, `ETH`) · `16 GB – 96 GB DDR4 ECC` · **Dedicated public IPv4** with unrestricted ports · **Zero 72h checks** · Linux + Windows custom ISOs · priority Ryzen 9 5950X placement.
  - Follow with a crisp **"Choose Free if…" / "Choose Paid if…"** 2-column qualification split so visitors self-select honestly in seconds.
