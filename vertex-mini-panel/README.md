# Vertex Mini Panel

A lightweight, white-labeled VPS control panel for end-customers.  
Deploy on Vercel in under 2 minutes — no backend server needed.

---

## What it does

Customers access their VPS via a unique token link (e.g. `https://your-panel.vercel.app/?token=mp_xxx`):

- 🟢 **Power Control** — Start / Stop / Restart / Force Reset
- 📊 **Live Status** — CPU %, RAM %, uptime (polls every 5 seconds)
- 🖥️ **Browser Console** — NoVNC-based terminal (no SSH required)
- 🔑 **Zero-Login** — the token link IS the authentication
- 🎨 **White-Labeled** — your brand name and color via env vars

---

## Deploy to Vercel

Click the button below. You'll be prompted to enter your environment variables before deploying.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FYOUR_ORG%2Fvertex-mini-panel&env=VERTEX_API_URL,NEXT_PUBLIC_BRAND_NAME,NEXT_PUBLIC_BRAND_COLOR,NEXT_PUBLIC_SUPPORT_LINK,NEXT_PUBLIC_PANEL_URL&envDescription=Configure%20your%20panel%20branding%20and%20connect%20to%20your%20Vertex%20backend&envLink=https%3A%2F%2Fgithub.com%2FYOUR_ORG%2Fvertex-mini-panel%23environment-variables&project-name=my-vps-panel&repository-name=my-vps-panel)

---

## Environment Variables

| Variable | Required | Example | Description |
|---|---|---|---|
| `VERTEX_API_URL` | ✅ | `https://vertexnodes.net` | Your Vertex panel URL (no trailing slash) |
| `NEXT_PUBLIC_BRAND_NAME` | ✅ | `VPS Host` | Your brand name |
| `NEXT_PUBLIC_BRAND_COLOR` | ✅ | `#7c3aed` | Primary accent color |
| `NEXT_PUBLIC_BRAND_LOGO_URL` | ❌ | `https://...logo.png` | Logo image URL |
| `NEXT_PUBLIC_SUPPORT_LINK` | ❌ | `https://t.me/yoursupport` | Support channel URL |
| `NEXT_PUBLIC_PANEL_URL` | ❌ | `https://vertexnodes.net` | Link to full Vertex panel |

> **Security**: `VERTEX_API_URL` is a **server-side only** variable — it never reaches the browser. All Vertex API calls are proxied through Vercel's serverless functions.

---

## How tokens work

1. A customer pays for a VPS via your reseller storefront
2. You go to the **Reseller Hub → Customer Panels** tab in Vertex
3. Click **Generate Panel Link** next to the customer's server
4. Copy the link (e.g. `https://your-panel.vercel.app/?token=mp_xxx`)
5. Send it to the customer via email/Telegram/Discord

Tokens expire after **90 days** by default (configurable). You can revoke any token instantly from the Reseller Hub.

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Fill in VERTEX_API_URL and branding vars
npm run dev
# Open http://localhost:3000/?token=mp_YOUR_TEST_TOKEN
```

---

## Security Model

| Concern | How it's handled |
|---|---|
| Token brute-force | 44 chars of entropy (`mp_` + 40 random) — infeasible |
| Token theft | Short-lived (90d), instantly revocable from Reseller Hub |
| Price manipulation | N/A — mini panel has no payment flow |
| VERTEX_API_URL exposure | Server-side only env var, never in browser bundle |
| Power action abuse | Rate-limited on Vertex (3 actions / 10s per token) |
