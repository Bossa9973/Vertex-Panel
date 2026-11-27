# Pterodactyl VPS Setup Guide — Mobile Handoff Spec

> **Quick-Resume Prompt for Antigravity (paste on phone):**
> *"Read `docs/PTERODACTYL_GUIDE_HANDOFF.md` and implement the Pterodactyl Setup Guide page (`/guides/pterodactyl`), wire all links and the `Live & Ready` checkmark fix, rebuild `public/build/`, verify TypeScript, and commit + push."*

---

## 1. Locked-In Design Decisions (from `/grill-me`)

All architectural and visual choices are already approved by the user:

1. **Route & Visibility**:
   - URL: **`/guides/pterodactyl`**
   - Accessible to **both guests (public shareable link for Discord) AND logged-in users**.
   - Laravel's `routes/base.php` (`/{any}` → `Base\IndexController::index`) already serves SPA routes to both guests and logged-in users — no backend route changes required.
   - Register in `resources/scripts/routers/router.tsx` as a top-level route (outside `<AuthenticatedRoutes>` and `<GuestRoutes>`), wrapped in `<GlobalBackground />` + a clean top bar (Vertex brand / "Back to Dashboard" + "Open Cloudflare Zero Trust" CTA).
2. **Entry Point Links**:
   - **Deploy Modal Step 3** (`resources/scripts/components/dashboard/VpsDeployModal.tsx`): Add a clean `"Setup guide →"` link (`target='_blank' rel='noreferrer'`, opens `/guides/pterodactyl` in a new tab so users never lose their modal state) in the Pterodactyl Configuration header / helper text.
   - **Status Page** (`resources/scripts/pages/deploy/PterodactylStatusPage.tsx`): Link to `/guides/pterodactyl` inside the Next Steps / troubleshooting section + **fix the 1-line icon bug** where `Live & Ready` stays as a spinning blue `ArrowPathIcon` when `done === true` (should show green `CheckCircleIcon` when `isComplete || (done && i === curIdx)`!).
3. **Visual Design System (Anti-Slop — Match Vertex Dash UI 1:1)**:
   - **Strictly follow Vertex's Dash UI tokens** (same as `VpsDeployModal.tsx` & `PterodactylStatusPage.tsx`):
     - Canvas: `bg-black` + `<GlobalBackground />` (midnight blue ambient glow + subtle starfield).
     - Primary Accent: **Electric Blue** (`text-blue-400`, `border-blue-500`, `bg-gradient-to-t from-blue-500 to-blue-600`, `shadow-blue-800/50`).
     - Secondary Semantic Accents: `emerald-400` (`Free`, `Ready`, `HTTP`), subtle `amber-400` for important warnings.
     - **ZERO purple / violet**, **ZERO decorative `01/02/03` AI cards**, **ZERO generic centered 3-card hero**.
     - Card surfaces: `bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 border border-neutral-800 rounded-2xl`, inner panels `bg-black/50 border border-neutral-800 rounded-xl`.
     - Typography: Crisp left-aligned editorial hierarchy (`text-3xl sm:text-4xl font-bold text-white tracking-tight`), comfortable reading measure (`max-w-3xl`), monospace pills for hostnames/ports/commands (`font-mono`).
4. **Layout**:
   - **Two-column editorial layout** on desktop (`max-w-6xl mx-auto`):
     - **Left column (`lg:w-64 shrink-0`)**: Sticky Table of Contents with active section highlighting, quick reading time (`~4 min read`), and direct external links to Cloudflare (`https://one.dash.cloudflare.com/`).
     - **Right column (`flex-1 min-w-0`)**: Step-by-step walkthrough with annotated, click-to-zoom (or clean bordered) screenshots, copyable route values (`http://localhost:80`, `http://localhost:8080`), concrete examples, and a compact Troubleshooting section at the bottom.

---

## 2. Prepared & Permanently Redacted Screenshots

All 9 screenshots are already saved, optimized, and **permanently blurred** (pixel-level Gaussian blur on tunnel token start/end and all Admin Passwords) in `public/images/guides/pterodactyl/`:

| File (`public/images/guides/pterodactyl/...`) | Public URL | Redacted? | Guide Section | What It Shows |
|---|---|---|---|---|
| `cf-sidebar-tunnels.png` | `/images/guides/pterodactyl/cf-sidebar-tunnels.png` | N/A | Step 1 | Cloudflare Zero Trust sidebar: **Protect & connect → Networking → Tunnels** |
| `cf-create-tunnel.png` | `/images/guides/pterodactyl/cf-create-tunnel.png` | N/A | Step 1 | Cloudflare Tunnels header with the blue **`+ Create Tunnel`** button |
| `cf-tunnel-token.png` | `/images/guides/pterodactyl/cf-tunnel-token.png` | **Yes** (`eyJhIjoi` & `MSJ9` blurred) | Step 1 | `2. Install as service` box showing `sudo cloudflared service install <token>` (explain users can paste either the full command or just the token — Vertex auto-strips `sudo cloudflared service install`) |
| `deploy-modal-ptero.jpg` | `/images/guides/pterodactyl/deploy-modal-ptero.jpg` | N/A (token masked) | Step 2 | Vertex Deploy Modal Step 3 (`Apps`) with Pterodactyl selected, tunnel token, Panel Domain (`panel4412342.vertexnodes.top`), Wings Domain (`node4412342.vertexnodes.top`), and green `Ready to deploy Pterodactyl` pill |
| `deploy-modal-admin.png` | `/images/guides/pterodactyl/deploy-modal-admin.png` | N/A | Step 2 | Expanded **Admin Login** customization fields (`Admin Email`, `Admin Username`, `First Name`, `Last Name`) |
| `deploy-status-installing.jpg` | `/images/guides/pterodactyl/deploy-status-installing.jpg` | N/A | Step 3 | Live status tracker (`Order Received ✓` → `Provisioning VM` → `Installing Pterodactyl` → `Live & Ready`, ~5 min auto-refreshing every 10s) |
| `deploy-status-ready.jpg` | `/images/guides/pterodactyl/deploy-status-ready.jpg` | **Yes** (Admin Password blurred) | Step 3 | `Your Panel is Ready!` screen with copyable Panel URL, Admin Email, Admin Password, Wings FQDN, and `Open Panel` button |
| `discord-dm-ready.png` | `/images/guides/pterodactyl/discord-dm-ready.png` | **Yes** (Admin Password blurred) | Step 3 | Automatic **Vertex Deployments** Discord DM embed with credentials and next steps (sent if user linked Discord) |
| `cf-tunnel-routes.png` | `/images/guides/pterodactyl/cf-tunnel-routes.png` | N/A | Step 4 | Cloudflare Tunnel **Routes** tab showing both Published Applications mapped to **`http://localhost:80`** (Panel) and **`http://localhost:8080`** (Wings) |

---

## 3. Article Outline & Content Requirements

### Top Header & Metadata
- Breadcrumb / pill: `Vertex Guides · Game Hosting`
- Title: **How to Deploy Pterodactyl Panel + Wings on a Vertex VPS**
- Subtitle: *Go from a fresh Ubuntu 22.04/24.04 VPS to a live HTTPS Pterodactyl Panel and connected Wings daemon in ~5 minutes — no public IPv4 or manual Linux commands needed.*
- Metadata strip: `~4 min read` · `Ubuntu 22.04+ / Debian 11+` · `Free Cloudflare Tunnel` · `~5 min install`
- Quick Action Links:
  - Direct link to [Cloudflare Zero Trust Dashboard](https://one.dash.cloudflare.com/)
  - Direct link to [Cloudflare DNS / Add a Domain](https://dash.cloudflare.com/)
  - Button back to `/` (`Deploy a VPS`)

### Section 1: Prerequisites (`#prerequisites`)
- A Vertex VPS plan (recommended 4 GB+ RAM if running game servers alongside Panel + Wings) with **Ubuntu 22.04+**, **Ubuntu 24.04+**, or **Debian 11/12+** (Ubuntu 20.04 is EOL and lacks PHP 8.3; Step 3 will prompt you to switch automatically if selected).
- A free [Cloudflare account](https://dash.cloudflare.com/sign-up) with a domain added to Cloudflare DNS (e.g. `yourdomain.com`).
- Two separate subdomains in mind:
  - **Panel Domain** (e.g. `panel.yourdomain.com`) — serves the web dashboard.
  - **Wings Domain** (e.g. `node1.yourdomain.com`) — connects the Wings daemon to your Panel.

### Section 2: Create a Cloudflare Tunnel & Copy Your Token (`#cloudflare-tunnel`)
- Direct link CTA: Open [Cloudflare Zero Trust → Networks → Tunnels](https://one.dash.cloudflare.com/).
- Show `cf-sidebar-tunnels.png` alongside clear numbered steps:
  1. In the left sidebar, open **Protect & connect → Networking → Tunnels**.
  2. Click **`+ Create Tunnel`** (`cf-create-tunnel.png`), choose **Cloudflared**, give it any name (e.g. `ptero-node-1`), and save.
  3. On the **Install and run a connector** screen, look at **2. Install as service** (`cf-tunnel-token.png`) and click the copy icon.
  4. **Tip callout**: You do **not** need to run that command manually on your VPS — just paste it straight into Vertex. Vertex automatically strips `sudo cloudflared service install` and installs `cloudflared` over HTTP/2 for you.

### Section 3: Configure Pterodactyl in the Vertex Deploy Modal (`#configure-deploy`)
- Explain Step 1 (Plan), Step 2 (choose Ubuntu 22.04/24.04 or Debian 12 — if Ubuntu 20.04 is selected, confirm the switch prompt in Step 3), then Step 3 (**Apps**):
- Show `deploy-modal-ptero.jpg` and call out each field:
  - **Cloudflare Tunnel Token**: Paste what you copied from Cloudflare.
  - **Panel Domain**: Hostname only — **no `https://`** and no trailing slash (example: `panel.yourdomain.com`).
  - **Wings Domain**: Must be a **different subdomain** from your Panel Domain (example: `node1.yourdomain.com`).
  - **Admin Login**: Auto-filled from your Vertex account by default. Click **Customize** (`deploy-modal-admin.png`) if you want a custom email, username (alphanumeric only), or first/last name.
- Continue through **4. Credentials** (VPS root password) and **5. Review & Launch**.

### Section 4: Wait ~5 Minutes & Collect Your Credentials (`#live-install`)
- Show `deploy-status-installing.jpg`: explain what Vertex automates via Proxmox QEMU Guest Agent (no SSH needed):
  - Installs `cloudflared` (HTTP/2 over IPv4), Nginx, MariaDB, Redis, PHP 8.3, Docker, Pterodactyl Panel, and Wings.
  - Automatically creates your Location, Node, Admin account, and `/etc/pterodactyl/config.yml`.
- Show `deploy-status-ready.jpg` and `discord-dm-ready.png` side-by-side (or stacked cleanly):
  - Once complete, your Panel URL, Admin Email, and randomly generated Admin Password appear on the status page **and** are sent straight to your Discord DMs if your Discord account is linked.

### Section 5: Add Public Hostname Routes in Cloudflare (`#cloudflare-routes`)
- **Most important step** (call out clearly why **HTTP** is mandatory!):
  - Return to your tunnel in [Cloudflare Zero Trust](https://one.dash.cloudflare.com/) → **Routes** → **`+ Add route`** (`Published application`).
  - Provide a crisp table with **one-click copy buttons** for the service URLs:

| Subdomain / Example | Service Type | Service URL (copyable) | Purpose |
|---|---|---|---|
| `panel.yourdomain.com` | **HTTP** *(not HTTPS!)* | `http://localhost:80` | Pterodactyl Panel (Nginx) |
| `node1.yourdomain.com` | **HTTP** *(not HTTPS!)* | `http://localhost:8080` | Wings Daemon API |

- Show `cf-tunnel-routes.png` confirming what the finished Routes table looks like.
- Explain clearly: **Cloudflare terminates HTTPS at the edge on port 443**, while Nginx (`:80`) and Wings (`:8080`) listen on plain HTTP inside your VM. Selecting `HTTPS` in Cloudflare causes `502 Bad Gateway` (`tls: first record does not look like a TLS handshake`).

### Section 6: Troubleshooting & Quick Checks (`#troubleshooting`)
Compact expandable FAQ / callout cards covering the 3 real issues users hit:
1. **`502 Bad Gateway` when opening your Panel URL**: You set the Cloudflare route Service Type to `HTTPS` instead of `HTTP`. Change both routes to `http://localhost:80` and `http://localhost:8080`.
2. **Red heart / Node offline in Pterodactyl Admin → Nodes**: Wait ~1–2 minutes after adding the Wings route (`http://localhost:8080`) for Wings to complete its first heartbeat. Confirm your Wings subdomain matches what you entered in Step 3.
3. **Need to view live install logs on your VPS**: Open your VPS terminal/console and run `tail -f /var/log/ptero-install.log` (credentials are also backed up in `/root/.ptero_credentials`).

---

## 4. Exact Files to Create / Edit

1. **Create** `resources/scripts/pages/guides/PterodactylGuidePage.tsx`
   - Reusable `CopyChip` (copyable inline code with check feedback) and `GuideImage` (clean obsidian frame, caption, optional click-to-expand lightbox modal).
   - Sticky left Table of Contents using `IntersectionObserver` (or scroll spy) highlighting the active section in `text-blue-400 border-l-2 border-blue-500`.
   - Top nav header matching Vertex (`bg-black/80 backdrop-blur-md border-b border-neutral-800/80`) with Back to Dashboard (`/`) + Cloudflare Zero Trust button.
2. **Edit** `resources/scripts/routers/router.tsx`
   - Add public route:
     ```tsx
     {
         path: '/guides/pterodactyl',
         element: (
             <div className='bg-black relative min-h-screen text-stone-100 selection:bg-blue-500/30'>
                 <GlobalBackground />
                 <div className='relative z-10'>
                     {lazyLoad(lazy(() => import('@/pages/guides/PterodactylGuidePage')))}
                 </div>
             </div>
         ),
     },
     ```
3. **Edit** `resources/scripts/components/dashboard/VpsDeployModal.tsx`
   - In Step 3 (`Pterodactyl Configuration` header or right next to the Tunnel routes hint), add a subtle Electric Blue link: `<a href='/guides/pterodactyl' target='_blank' rel='noreferrer'>Step-by-step setup guide →</a>`.
4. **Edit** `resources/scripts/pages/deploy/PterodactylStatusPage.tsx`
   - Fix `isComplete` for the final `Live & Ready` step:
     ```tsx
     const isComplete = failed ? i < failedStepIdx : (done ? i <= curIdx : i < curIdx)
     const isCurrent  = !failed && !done && i === curIdx
     ```
   - Add a `"Read the full setup guide →"` link inside the Next Steps box pointing to `/guides/pterodactyl`.

---

## 5. Verification Checklist Before Pushing

```bash
# 1. TypeScript check on edited/created files
npx tsc --noEmit

# 2. Production Vite bundle
npm run build

# 3. Confirm zero violet/purple classes in the new guide page
grep -E "violet|purple" resources/scripts/pages/guides/PterodactylGuidePage.tsx || echo "CLEAN"

# 4. Commit & push (include public/build/*)
git add -A && git commit -m "feat(guides): add Pterodactyl VPS setup guide page and link from deploy flow" && git push origin main
```

---

## 6. Current Git / Deployment State (as of handoff)
- Latest pushed fixes prior to this handoff:
  - 100% SSH-free QEMU Guest Agent provisioning (`BootstrapVmViaAgentJob.php`, `ProxmoxGuestAgentRepository.php` with `{}` JSON body + PHP `base64_encode` `encode=0` + `systemd-run` cgroup isolation).
  - Live-tested on Ubuntu 22.04 VM `136602956` — all 8 services (`cloudflared`, `nginx`, `mariadb`, `redis-server`, `php8.3-fpm`, `docker`, `pteroq`, `wings`) verified `active`, Panel `HTTP/2 200`, Wings `HTTP/2 401` with CORS active.
  - Deploy Modal Step 3/5 and `PterodactylStatusPage` restyled to Vertex Electric Blue + obsidian (`dd42f46`).
  - All 9 guide screenshots saved & redacted in `public/images/guides/pterodactyl/`.
