/// <reference types="@cloudflare/workers-types" />

interface Env {
  ASSETS: Fetcher
  SITES_KV: KVNamespace
  BASE_DOMAIN: string
  PANEL_WEBHOOK_BASE?: string
  TURNSTILE_SITE_KEY?: string
  TURNSTILE_SECRET_KEY?: string
  SITE_SUBMIT_WEBHOOK_SECRET?: string
}

interface StoredKvSite {
  siteUuid: string
  templateId: string
  slug: string
  customDomain?: string | null
  config: Record<string, any>
  updatedAt?: string
}

function normalizeHost(rawHost: string | null): string {
  if (!rawHost) return ''
  return rawHost.toLowerCase().split(':')[0].trim()
}

function escapeScriptJson(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}

function stripPrivateConfig(config: Record<string, any>): Record<string, any> {
  const cloned = structuredClone(config || {})
  if (cloned.contact && typeof cloned.contact === 'object') {
    delete cloned.contact.discordWebhookUrl
  }
  return cloned
}

function isStaticAssetPath(pathname: string): boolean {
  return (
    pathname.startsWith('/assets/') ||
    pathname === '/favicon.ico' ||
    /\.(js|css|svg|png|jpg|jpeg|webp|woff2?|json|map)$/i.test(pathname)
  )
}

async function signPayloadHmac(secret: string, bodyText: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(bodyText))
  return Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

function isValidDiscordWebhook(url: string): boolean {
  try {
    const u = new URL(url)
    return (
      u.protocol === 'https:' &&
      (u.hostname === 'discord.com' || u.hostname === 'discordapp.com') &&
      u.pathname.startsWith('/api/webhooks/')
    )
  } catch {
    return false
  }
}

async function handleFormSubmit(request: Request, env: Env, host: string): Promise<Response> {
  const siteRaw = await env.SITES_KV.get(`host:${host}`)
  if (!siteRaw) {
    return Response.json({ error: 'Site not found.' }, { status: 404 })
  }
  const site = JSON.parse(siteRaw) as StoredKvSite

  const body = await request.json().catch(() => null) as Record<string, any> | null
  if (!body) {
    return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 })
  }

  const name = String(body.name || '').trim().slice(0, 120)
  const email = String(body.email || '').trim().slice(0, 190)
  const message = String(body.message || '').trim().slice(0, 2000)

  if (!name || !email || !message) {
    return Response.json({ error: 'Name, email, and message are required.' }, { status: 422 })
  }

  if (env.TURNSTILE_SECRET_KEY) {
    const token = String(body.turnstileToken || '').trim()
    if (!token) {
      return Response.json({ error: 'Security verification required.' }, { status: 400 })
    }
    const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        remoteip: request.headers.get('CF-Connecting-IP') || '',
      }),
    })
    const verifyJson = await verifyRes.json().catch(() => ({ success: false })) as { success?: boolean }
    if (!verifyJson.success) {
      return Response.json({ error: 'Verification failed. Please retry.' }, { status: 403 })
    }
  }

  const tasks: Promise<unknown>[] = []

  const discordWebhook = site.config?.contact?.discordWebhookUrl
  if (typeof discordWebhook === 'string' && isValidDiscordWebhook(discordWebhook)) {
    tasks.push(
      fetch(discordWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embeds: [
            {
              title: `New Inquiry — ${site.config?.brand?.name || host}`,
              color: 0x3b82f6,
              fields: [
                { name: 'Name', value: name, inline: true },
                { name: 'Email', value: email, inline: true },
                { name: 'Domain', value: host, inline: false },
                { name: 'Message', value: message, inline: false },
              ],
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      }),
    )
  }

  if (env.PANEL_WEBHOOK_BASE && env.SITE_SUBMIT_WEBHOOK_SECRET && site.siteUuid) {
    const payloadText = JSON.stringify({
      form_type: 'contact',
      sender_name: name,
      sender_email: email,
      message,
      domain: host,
    })
    const sig = await signPayloadHmac(env.SITE_SUBMIT_WEBHOOK_SECRET, payloadText)
    const panelUrl = `${env.PANEL_WEBHOOK_BASE.replace(/\/$/, '')}/api/client/webhooks/site-submit/${site.siteUuid}`
    tasks.push(
      fetch(panelUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Vertex-Site-Signature': sig,
        },
        body: payloadText,
      }),
    )
  }

  await Promise.allSettled(tasks)

  return Response.json({ ok: true, message: 'Message sent successfully.' })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const host = normalizeHost(request.headers.get('host'))

    if (request.method === 'POST' && url.pathname === '/api/submit') {
      return handleFormSubmit(request, env, host)
    }

    if (isStaticAssetPath(url.pathname)) {
      return env.ASSETS.fetch(request)
    }

    const siteRaw = await env.SITES_KV.get(`host:${host}`)
    if (!siteRaw) {
      return new Response(
        `<!doctype html><html><body style="margin:0;background:#000;color:#e5e5e5;font-family:system-ui,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center;padding:24px"><div><h1 style="margin:0 0 8px;font-size:20px;color:#fff">Site Not Published</h1><p style="margin:0;color:#a3a3a3;font-size:14px">No published site is linked to ${host.replace(/</g, '&lt;')}.</p></div></body></html>`,
        { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
      )
    }

    const site = JSON.parse(siteRaw) as StoredKvSite
    const publicConfig = stripPrivateConfig(site.config)
    const seoTitle = String(publicConfig?.seo?.title || publicConfig?.brand?.name || host)
    const seoDesc = String(publicConfig?.seo?.description || publicConfig?.hero?.subheadline || '')
    const ogImage = String(publicConfig?.seo?.ogImageUrl || publicConfig?.brand?.logoUrl || '')

    const runtimePayload = {
      siteUuid: site.siteUuid,
      templateId: site.templateId,
      slug: site.slug,
      customDomain: site.customDomain || null,
      turnstileSiteKey: env.TURNSTILE_SITE_KEY || '',
      config: publicConfig,
    }

    const indexReq = new Request(new URL('/', request.url), {
      method: 'GET',
      headers: request.headers,
    })
    const assetResponse = await env.ASSETS.fetch(indexReq)

    return new HTMLRewriter()
      .on('title', {
        element(el) {
          el.setInnerContent(seoTitle)
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute('content', seoDesc)
        },
      })
      .on('meta[property="og:title"]', {
        element(el) {
          el.setAttribute('content', seoTitle)
        },
      })
      .on('meta[property="og:description"]', {
        element(el) {
          el.setAttribute('content', seoDesc)
        },
      })
      .on('meta[property="og:image"]', {
        element(el) {
          if (ogImage) el.setAttribute('content', ogImage)
          else el.remove()
        },
      })
      .on('script#site-runtime-data', {
        element(el) {
          el.setInnerContent(`window.__SITE_RUNTIME__ = ${escapeScriptJson(runtimePayload)};`, {
            html: true,
          })
        },
      })
      .transform(assetResponse)
  },
}
