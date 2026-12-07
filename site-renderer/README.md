# Vertex Sites Edge Renderer (Cloudflare Workers + Static Assets)

Serves all user-created template websites from a single Cloudflare Worker (`$0/mo` Free Tier compatible) without touching your VPS or exposing template source code.

## Setup & Deploy

1. Create a Cloudflare KV namespace:
   ```bash
   npx wrangler kv namespace create SITES_KV
   ```
   Put the returned `id` into `wrangler.toml` (`[[kv_namespaces]]`) and `CLOUDFLARE_SITES_KV_NAMESPACE_ID` in Vertex Panel `.env`.

2. Build & deploy once (from `site-renderer/`):
   ```bash
   npm install
   npm run build
   npx wrangler deploy
   ```

3. Set optional secrets for Turnstile + Vertex Panel inbox forwarding:
   ```bash
   npx wrangler secret put SITE_SUBMIT_WEBHOOK_SECRET
   npx wrangler secret put TURNSTILE_SECRET_KEY
   ```

4. In Cloudflare DNS for `vertexnodes.top`:
   - Route `*.vertexnodes.top/*` (excluding `dash`, `ssh`, `panel`, `cdn`, etc., or deploy Worker on a custom route/Cloudflare for SaaS fallback origin `cname.vertexnodes.top`).
   - Enable **Cloudflare for SaaS** and set the fallback origin to your Worker-routed `cname.vertexnodes.top` record.

## Adding New Templates (e.g. from `/clone`)

1. Create `templates/<slug>/`:
   - `schema.json` — defines editable fields for Vertex Panel's split-screen editor & backend validator.
   - `defaults.json` — initial JSON config.
   - `<Component>.tsx` — React component accepting `{ runtime: SiteRuntimePayload }`.
2. Register it in `templates/registry.json` and `templates/registry.ts`.
3. Rebuild both `site-renderer` (`npm run deploy`) and `Vertex-Panel` (`npm run build`).
