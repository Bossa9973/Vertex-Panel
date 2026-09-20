# Tamper-Proof White-Label Reseller Storefront & Embed Generator

## Overview
We built a lightweight, anti-tamper white-label storefront and embed generator system for Vertex Panel resellers. Resellers can configure their branding, colors, custom CSS, active plans, and cryptocurrency payment coins directly inside the Reseller Hub. The platform generates:
1. **1-Line Embed Script (`embed.js`)**: An ultra-lightweight (<14KB) vanilla JavaScript widget using Shadow DOM that drops into any existing website (WordPress, Webflow, static HTML) without style conflicts.
2. **Sandboxed iFrame Snippet**: An isolated embed iframe for page builders (Elementor, Wix, Shopify).
3. **Dedicated Hosted Page (`/store/{slug}`)**: A live white-label standalone page hosted directly on Vertex.

---

## Anti-Tamper & Security Model

### Why Client-Side Embeds are Traditionally Vulnerable
In naive embed widgets, client HTML attributes like `<div data-price="10.00">` can be edited by buyers via browser DevTools (`Inspect Element`) to trigger orders for $0.01.

### The Vertex Tamper-Proof Solution
- **Zero Client Price Authority**: The embed script and client-side code **never send prices, CPU/RAM specs, or wallet addresses**.
- **Server Database as Source of Truth**: The client only sends:
  ```json
  {
    "plan_id": 2,
    "server_name": "web-server-01",
    "template_uuid": "ubuntu-24-04",
    "coin": "USDT"
  }
  ```
- **Backend Price Resolution**:
  The Vertex core backend fetches the storefront by `uuid` or `slug`, verifies that the plan is active for this reseller, computes the authorized markup price from the database record, and creates the locked crypto payment invoice via NOWPayments / Maxelpay / Vertex Wallet.
- **Shadow DOM Style Isolation**:
  Reseller custom CSS is injected inside the widget's Shadow DOM, preventing host-site CSS conflicts and preventing host scripts from hijacking internal checkout event listeners.

---

## Key Files Created & Modified

| Component | File | Description |
|---|---|---|
| **Migration** | [`database/migrations/2026_09_20_000001_create_reseller_storefronts_table.php`](file:///d:/Downloads/Vertex-Panel/database/migrations/2026_09_20_000001_create_reseller_storefronts_table.php) | Table schema with `uuid`, `slug`, `primary_color`, `accent_color`, `custom_css`, and `enabled_plans`. |
| **Model** | [`app/Models/ResellerStorefront.php`](file:///d:/Downloads/Vertex-Panel/app/Models/ResellerStorefront.php) | Eloquent model with casts and UUID generator (`sf_...`). |
| **Public Controller** | [`app/Http/Controllers/Client/Reseller/PublicStorefrontController.php`](file:///d:/Downloads/Vertex-Panel/app/Http/Controllers/Client/Reseller/PublicStorefrontController.php) | Public endpoints: `getStorefrontData`, `createStorefrontOrder`, and `serveHostedPage`. |
| **Reseller Controller** | [`app/Http/Controllers/Client/Reseller/ResellerController.php`](file:///d:/Downloads/Vertex-Panel/app/Http/Controllers/Client/Reseller/ResellerController.php) | Dashboard endpoints: `getStorefront`, `saveStorefront`, and `rotateStorefrontToken`. |
| **Routes** | [`routes/api-client.php`](file:///d:/Downloads/Vertex-Panel/routes/api-client.php) & [`routes/base.php`](file:///d:/Downloads/Vertex-Panel/routes/base.php) | Registered public and authenticated storefront routes and `/store/{slug}` web route. |
| **Embed Widget** | [`public/storefront/embed.js`](file:///d:/Downloads/Vertex-Panel/public/storefront/embed.js) | Standalone vanilla JS embed script (<14KB), Shadow DOM, custom CSS, plan grid, and modal checkout. |
| **Hosted View** | [`resources/views/storefront/hosted.blade.php`](file:///d:/Downloads/Vertex-Panel/resources/views/storefront/hosted.blade.php) | Clean standalone Blade template for `/store/{slug}`. |
| **Frontend API** | [`resources/scripts/api/reseller.ts`](file:///d:/Downloads/Vertex-Panel/resources/scripts/api/reseller.ts) | TypeScript interfaces and API methods for storefront operations. |
| **Dashboard UI** | [`resources/scripts/components/reseller/ResellerHubContainer.tsx`](file:///d:/Downloads/Vertex-Panel/resources/scripts/components/reseller/ResellerHubContainer.tsx) | New "Storefront & Embed Generator" tab with live customizer and 1-click code copiers. |

---

## Integration Snippets Provided to Resellers

### 1. 1-Line Embed Script (`embed.js`)
```html
<div id="vertex-storefront" data-store="sf_xxxxxxxxxxxxxxxx"></div>
<script src="https://vertexnodes.net/storefront/embed.js" async></script>
```

### 2. Sandboxed iFrame
```html
<iframe src="https://vertexnodes.net/store/your-slug" width="100%" height="850" frameborder="0" style="border:none; border-radius:14px;" loading="lazy"></iframe>
```

### 3. Dedicated Live URL
```
https://vertexnodes.net/store/your-slug
```
