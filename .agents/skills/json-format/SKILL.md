---
name: json-format
description: Convert a cloned website (after running /clone-website) into a zero-code, schema-driven, JSON-editable template inside Vertex-Panel/site-renderer/templates/<slug>/ with full split-screen editor and Cloudflare Worker compatibility. Use after cloning any website to make every brand, theme, section, product, and CTA safely editable via JSON.
---

# JSON-Format Template Conversion Guide

Turn a Next.js clone produced by `/clone-website` into a production template registered in `Vertex-Panel/site-renderer/templates/<slug>/` so any user can customize it in Vertex Panel's split-screen editor and publish to Cloudflare Workers (`$0/mo`) without ever seeing or touching code.

## Target Output Structure

Every converted template lives inside `/root/Vertex-Panel/site-renderer/templates/<slug>/`:

```text
site-renderer/templates/<slug>/
├── assets/                   # Default images imported via ES imports (bundled in both Vite apps)
├── schema.json               # Defines groups, inputs, and strict backend validation rules
├── defaults.json             # Complete starter JSON loaded when a user picks the template
└── <PascalName>Template.tsx  # Pure React + Tailwind component accepting { runtime: SiteRuntimePayload }
```

And gets registered in **two** places:
1. `/root/Vertex-Panel/site-renderer/templates/registry.json` (read by Laravel `SiteTemplateRegistry.php`)
2. `/root/Vertex-Panel/site-renderer/templates/registry.ts` (imported by both `site-renderer` and `Vertex-Panel` `SiteLivePreview.tsx`)

---

## Step 1: Audit Everything Editable on the Cloned Site

Walk top-to-bottom through the cloned pages and extract **every user-facing content, branding, product, and visibility control** into JSON—while keeping layout grids, animations, and decorative SVG/CSS structure in code.

Use this checklist (modeled on multi-section hosting/SaaS clones like `eclipse.dezerx.com`):

1. **Brand, SEO & Global Theme (`brand`, `theme`, `seo`)**
   - `brand.name`, `brand.tagline`, `brand.logoUrl` (`image`), favicon/OG image (`seo.ogImageUrl`), `seo.title`, `seo.description`.
   - `theme.mode` (`select`: dark/light), `theme.accentColor` (`color` hex `#RRGGBB`), optional `theme.preset` (`select` if template supports multiple color schemes).
2. **Top Announcement / Coupon Bar (`coupon` — optional section)**
   - `coupon.enabled` (`boolean`), `coupon.text` (`text`), `coupon.code` (`text`), `coupon.dismissible` (`boolean`).
3. **Navigation & Global Links (`nav`)**
   - Brand CTA (`nav.ctaLabel`, `nav.ctaUrl`), `nav.discordUrl` / `nav.contactUrl`, optional language/currency selector toggles if the template includes them.
4. **Hero & Comparison Showcase (`hero`)**
   - `hero.badge`, `hero.headline`, `hero.subheadline`, `hero.ctaLabel`, `hero.ctaUrl`, `hero.secondaryCtaLabel`, `hero.secondaryCtaUrl`.
   - If the clone has a hero spotlight card or competitor comparison widget, expose its highlight title, price badge, and spec rows.
5. **Feature Cards (`features`)**
   - `features.enabled` (`boolean`), `features.title`, `features.items` (`list` of `title`, `description`, `icon` select).
6. **Catalogs, Products & Pricing (`products`, `vpsPlans`, `gamePlans`, `dedicatedPlans`, etc.)**
   - **Strict 1-level list rule:** `SchemaFormPanel` and `SiteTemplateRegistry` support 1-level `list` arrays (plus `string_list` inside each item). Never nest a `list` inside another `list`.
   - For multi-category or multi-game catalogs (e.g., `Minecraft`, `ARK`, `CS2`, or `Budget / Performance / Enterprise`), use a flat `list` where each item has a `category` or `game` field (`select` or `text`) and filter/group by it in JSX.
   - Standard product/plan `itemFields`: `name`, `price`, `badge`, `description`, `imageUrl` (`image`), `specs` (`string_list`), `ctaLabel`, `ctaUrl` (`url`).
7. **Server Locations / Ping Map / Status (`locations` — optional section)**
   - `locations.enabled` (`boolean`), `locations.title`, `locations.subtitle`, `locations.items` (`list`: `name`, `countryCode`, `cpu`, `ram`, `pingLabel` or `wssUrl`).
8. **Auxiliary Conversion Bands (e.g., Domain TLD Strip, Migration Banner, Panel Showcase)**
   - Give each optional band an `enabled` (`boolean`) toggle, heading/subtitle, CTA label/URL, showcase image (`image`), and `string_list` where appropriate (e.g. `.com`, `.net`, `.io`).
9. **Reviews / Testimonials & Blog / Guides (`reviews`, `blog` — optional sections)**
   - `reviews.enabled` (`boolean`) + `reviews.items` (`list`: `author`, `role`, `quote`).
   - `blog.enabled` (`boolean`) + `blog.items` (`list`: `title`, `excerpt`, `imageUrl`, `date`, `author`, `category`, `readTime`, `url`).
10. **FAQ, Contact & Footer (`faqs`, `contact`, `footer`)**
    - `faqs` (`list`: `question`, `answer`).
    - `contact.enabled` (`boolean`), `contact.title`, `contact.subtitle`, and **`contact.discordWebhookUrl`** (`url`)—must keep this exact key because `site-renderer/worker/index.ts` automatically strips `contact.discordWebhookUrl` before injecting `window.__SITE_RUNTIME__` into public HTML.
    - `footer.note`, footer social/legal links.

---

## Step 2: Author `schema.json` & `defaults.json`

Every field in `schema.json` is validated server-side by `Convoy\Services\Sites\SiteTemplateRegistry::sanitizeConfig()` and rendered automatically by `SchemaFormPanel.tsx`. **Unlisted keys are stripped on save.**

### Allowed Field Types
- `text` — single-line input (`maxLength` enforced; default 500)
- `textarea` — multi-line input (`maxLength` enforced)
- `color` — 6-digit hex only (`#RRGGBB`)
- `image` — `http(s)://` URL or empty string `""` (renders Backblaze B2 upload + URL paste in editor)
- `url` — `http(s)://`, `mailto:`, `#anchor`, or `""`
- `boolean` — checkbox/toggle (use `<section>.enabled` on every optional section)
- `select` — dropdown with `options: [{ "label": "...", "value": "..." }]`
- `string_list` — array of short strings (`maxItems`, `maxLength`), ideal for plan specs or TLD pills
- `list` — array of objects (`minItems`, `maxItems`, `itemLabelKey`, `itemFields`) — **1 level deep only**

### Schema Rules
- Group fields into 4–7 clean tabs in `"groups"` (e.g. `brand`, `hero`, `catalog`, `sections`, `faq`, `contact`, `seo`).
- Keep `defaults.json` populated with realistic, safe starter data that passes every `required`, `maxLength`, and `minItems` rule in `schema.json`.
- For default images, keep `imageUrl` as `""` in `defaults.json` when using a bundled fallback image from `./assets/`, so `sanitizeConfig()` never rejects local relative paths while uploaded B2/CDN URLs override it cleanly.

---

## Step 3: Convert the Cloned Code to Pure React

Adapt the `/clone-website` Next.js components into `<PascalName>Template.tsx` following these strict rules:

1. **Zero Next.js Runtime Dependencies:**
   - Replace `next/image` with standard `<img>` (using `sanitizeSafeUrl(url, false)` when user-supplied, falling back to ES-imported `./assets/*`).
   - Replace `next/link` with `<a>` for external/hash links or React state for internal pages.
   - Replace `lucide-react` / `@heroicons/react` / `framer-motion` with inline `<svg>` components and CSS transitions/animations so `site-renderer/package.json` remains tiny (`react` + `react-dom` only, ~50 KB gzipped).
2. **Multi-Page Clones (e.g. `/`, `/games`, `/vps`, `/dedicated`):**
   - Represent sub-pages via internal React state (`const [activePage, setActivePage] = useState('home')`).
   - When `!runtime.previewMode`, optionally sync `window.location.hash` (`#/games`, `#/vps`).
   - When `runtime.previewMode === true`, **never** mutate `window.location`, `document.title`, or `history` (it runs inside Vertex Panel's split-screen DOM).
3. **Strict CSS & Layout Isolation:**
   - Never style `html`, `body`, or `:root` globally in a template. Put the root background, font family, and text color on the template's outer `<div className="min-h-screen ...">`.
   - Prefix any custom `<style>` classes/keyframes with `tpl-<slug>-` so styles never leak into Vertex Panel's builder UI.
4. **Sanitize Every Dynamic Value:**
   - Import `SiteRuntimePayload`, `sanitizeSafeUrl`, and `sanitizeHexColor` from `../shared/types`.
   - Wrap all user-edited links/images in `sanitizeSafeUrl(...)` and hex colors in `sanitizeHexColor(...)`.
   - Never use `dangerouslySetInnerHTML`.
5. **Contact / Inquiry Forms:**
   - If `runtime.previewMode` is `true`, show a preview notice instead of submitting.
   - On live sites, `POST /api/submit` with `{ name, email, message }` so `site-renderer/worker/index.ts` handles Turnstile verification, Discord Webhook delivery, and Vertex Panel inbox ingestion.

---

## Step 4: Register, Build & Verify

1. Add the template entry to `/root/Vertex-Panel/site-renderer/templates/registry.json`:
   ```json
   {
     "id": "<slug>",
     "name": "<Display Name>",
     "category": "<Category>",
     "description": "<Short summary>",
     "badge": "New",
     "schemaPath": "<slug>/schema.json",
     "defaultsPath": "<slug>/defaults.json"
   }
   ```
2. Import and register the schema, defaults, and component in `/root/Vertex-Panel/site-renderer/templates/registry.ts`.
3. Verify both builds pass cleanly:
   ```bash
   cd /root/Vertex-Panel/site-renderer && npm run tc && npm run build
   cd /root/Vertex-Panel && npm run build
   ```
4. Deploy the updated static assets to Cloudflare (`cd /root/Vertex-Panel/site-renderer && npx wrangler deploy`) and push `Vertex-Panel` (`public/build/` + `site-renderer/templates/`) so both live sites and the split-screen preview stay in sync.
