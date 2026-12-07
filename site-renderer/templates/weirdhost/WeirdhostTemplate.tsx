import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  SiteRuntimePayload,
  sanitizeHexColor,
  sanitizeSafeUrl,
} from '../shared/types'
import defaults from './defaults.json'
import './weirdhost.css'

import fontRg from './assets/LINESeedKR-Rg-v2.woff2'
import fontBd from './assets/LINESeedKR-Bd-v2.woff2'
import fontTh from './assets/LINESeedKR-Th-v2.woff2'

import logoPng from './assets/logo.png'
import logoSmPng from './assets/logo-sm.png'
import intelPartnerWebp from './assets/intel-partner.webp'
import freeTypeMcWebp from './assets/free-type-minecraft.webp'
import freeTypeCodeWebp from './assets/free-type-code.webp'
import skinsGroupPng from './assets/skins-group.png'
import avatarDiscordPng from './assets/avatar-discord.png'
import perkGoldWebp from './assets/perk-gold.webp'
import perkPickaxePng from './assets/perk-pickaxe.png'
import perkChestplateWebp from './assets/perk-chestplate.webp'
import securityShieldPng from './assets/security-shield.png'
import ddosDiagramPng from './assets/ddos-diagram.png'
import towerDeskMp4 from './assets/tower-desk.mp4'
import towerDeskWebp from './assets/tower-desk.webp'
import towerPhoneMp4 from './assets/tower-phone.mp4'
import towerPhoneWebp from './assets/tower-phone.webp'
import danceRoof1Mp4 from './assets/dance-roof-1.mp4'
import danceRoof1Webp from './assets/dance-roof-1.webp'
import danceGrove1Mp4 from './assets/dance-grove-1.mp4'
import danceGrove1Webp from './assets/dance-grove-1.webp'

const DEFAULT_PERK_IMAGES = [perkGoldWebp, perkPickaxePng, perkChestplateWebp]

function PanelFeatureIcon({ kind }: { kind?: string }) {
  switch (kind) {
    case 'power':
      return (
        <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v10" />
          <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
        </svg>
      )
    case 'folder':
      return (
        <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
        </svg>
      )
    case 'globe':
      return (
        <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
          <path d="M2 12h20" />
        </svg>
      )
    case 'dashboard':
    default:
      return (
        <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="7" height="9" x="3" y="3" rx="1" />
          <rect width="7" height="5" x="14" y="3" rx="1" />
          <rect width="7" height="9" x="14" y="12" rx="1" />
          <rect width="7" height="5" x="3" y="16" rx="1" />
        </svg>
      )
  }
}

function ChecklistIcon({ index }: { index: number }) {
  const icons = [
    <PanelFeatureIcon key="0" kind="dashboard" />,
    <PanelFeatureIcon key="1" kind="globe" />,
    <svg key="2" className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 12a9 3 0 0 0 5 2.69" />
      <path d="M21 9.3V5" />
      <path d="M3 5v14a9 3 0 0 0 6.47 2.88" />
      <path d="M12 12v4h4" />
      <path d="M13 20a5 5 0 0 0 9-3 4.5 4.5 0 0 0-4.5-4.5c-1.33 0-2.54.54-3.41 1.41L12 16" />
    </svg>,
    <svg key="3" className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z" />
      <path d="M14 2v5a1 1 0 0 0 1 1h5" />
      <path d="M12 12v6" />
      <path d="m15 15-3-3-3 3" />
    </svg>,
    <svg key="4" className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z" />
      <path d="M21 16v2a4 4 0 0 1-4 4h-5" />
    </svg>,
    <svg key="5" className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      <path d="m9 12 2 2 4-4" />
    </svg>,
  ]
  return icons[index % icons.length]
}

export const WeirdhostTemplate: React.FC<{ runtime: SiteRuntimePayload }> = ({
  runtime,
}) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const cfg = runtime?.config || {}

  const brand = {
    name: cfg.brand?.name || defaults.brand.name,
    tagline: cfg.brand?.tagline ?? defaults.brand.tagline,
    logoUrl: cfg.brand?.logoUrl ? sanitizeSafeUrl(cfg.brand.logoUrl, false) : '',
  }
  const accentColor = sanitizeHexColor(
    cfg.theme?.accentColor,
    defaults.theme.accentColor
  )
  const nav = {
    freeLabel: cfg.nav?.freeLabel || defaults.nav.freeLabel,
    ctaLabel: cfg.nav?.ctaLabel || defaults.nav.ctaLabel,
    ctaUrl: sanitizeSafeUrl(cfg.nav?.ctaUrl ?? defaults.nav.ctaUrl),
  }
  const hero = {
    prefix: cfg.hero?.prefix ?? defaults.hero.prefix,
    typingWords:
      Array.isArray(cfg.hero?.typingWords) && cfg.hero.typingWords.length > 0
        ? (cfg.hero.typingWords as string[])
        : defaults.hero.typingWords,
    suffix: cfg.hero?.suffix ?? defaults.hero.suffix,
    subheadline: cfg.hero?.subheadline ?? defaults.hero.subheadline,
    ctaLabel: cfg.hero?.ctaLabel ?? defaults.hero.ctaLabel,
    ctaUrl: sanitizeSafeUrl(cfg.hero?.ctaUrl ?? defaults.hero.ctaUrl),
    badgeImageUrl: cfg.hero?.badgeImageUrl
      ? sanitizeSafeUrl(cfg.hero.badgeImageUrl, false)
      : '',
    artImageUrl: cfg.hero?.artImageUrl
      ? sanitizeSafeUrl(cfg.hero.artImageUrl, false)
      : '',
  }
  const panel = {
    enabled: cfg.panel?.enabled !== false,
    title: cfg.panel?.title ?? defaults.panel.title,
    features:
      Array.isArray(cfg.panel?.features) && cfg.panel.features.length > 0
        ? (cfg.panel.features as { label: string; icon?: string }[])
        : defaults.panel.features,
    consoleTitle: cfg.panel?.consoleTitle ?? defaults.panel.consoleTitle,
    consoleSubtitle: cfg.panel?.consoleSubtitle ?? defaults.panel.consoleSubtitle,
    towerLine1: cfg.panel?.towerLine1 ?? defaults.panel.towerLine1,
    towerLine2: cfg.panel?.towerLine2 ?? defaults.panel.towerLine2,
  }
  const why = {
    enabled: cfg.why?.enabled !== false,
    title: cfg.why?.title ?? defaults.why.title,
    subtitle: cfg.why?.subtitle ?? defaults.why.subtitle,
    body: cfg.why?.body ?? defaults.why.body,
    ctaLabel: cfg.why?.ctaLabel ?? defaults.why.ctaLabel,
    ctaUrl: sanitizeSafeUrl(cfg.why?.ctaUrl ?? defaults.why.ctaUrl),
    imageUrl: cfg.why?.imageUrl ? sanitizeSafeUrl(cfg.why.imageUrl, false) : '',
    quote: cfg.why?.quote ?? defaults.why.quote,
    quoteAuthor: cfg.why?.quoteAuthor ?? defaults.why.quoteAuthor,
    trustStats: Array.isArray(cfg.why?.trustStats)
      ? (cfg.why.trustStats as { label: string; value: string; description?: string }[])
      : defaults.why.trustStats,
  }
  const perks = {
    enabled: cfg.perks?.enabled !== false,
    title: cfg.perks?.title ?? defaults.perks.title,
    ctaLabel: cfg.perks?.ctaLabel ?? defaults.perks.ctaLabel,
    ctaUrl: sanitizeSafeUrl(cfg.perks?.ctaUrl ?? defaults.perks.ctaUrl),
    items:
      Array.isArray(cfg.perks?.items) && cfg.perks.items.length > 0
        ? (cfg.perks.items as { title: string; description: string; imageUrl?: string }[])
        : defaults.perks.items,
  }
  const specs = {
    enabled: cfg.specs?.enabled !== false,
    title: cfg.specs?.title ?? defaults.specs.title,
    items:
      Array.isArray(cfg.specs?.items) && cfg.specs.items.length > 0
        ? (cfg.specs.items as { value: string; unit: string; note?: string }[])
        : defaults.specs.items,
  }
  const ddos = {
    enabled: cfg.ddos?.enabled !== false,
    title: cfg.ddos?.title ?? defaults.ddos.title,
    subtitle: cfg.ddos?.subtitle ?? defaults.ddos.subtitle,
    badgeImageUrl: cfg.ddos?.badgeImageUrl
      ? sanitizeSafeUrl(cfg.ddos.badgeImageUrl, false)
      : '',
    diagramImageUrl: cfg.ddos?.diagramImageUrl
      ? sanitizeSafeUrl(cfg.ddos.diagramImageUrl, false)
      : '',
  }
  const cta = {
    enabled: cfg.cta?.enabled !== false,
    title: cfg.cta?.title ?? defaults.cta.title,
    summaryTitle: cfg.cta?.summaryTitle ?? defaults.cta.summaryTitle,
    checklist: Array.isArray(cfg.cta?.checklist)
      ? (cfg.cta.checklist as string[])
      : defaults.cta.checklist,
    ctaLabel: cfg.cta?.ctaLabel ?? defaults.cta.ctaLabel,
    ctaUrl: sanitizeSafeUrl(cfg.cta?.ctaUrl ?? defaults.cta.ctaUrl),
    secondaryText: cfg.cta?.secondaryText ?? defaults.cta.secondaryText,
    secondaryLinkLabel:
      cfg.cta?.secondaryLinkLabel ?? defaults.cta.secondaryLinkLabel,
    secondaryLinkUrl: sanitizeSafeUrl(
      cfg.cta?.secondaryLinkUrl ?? defaults.cta.secondaryLinkUrl
    ),
  }
  const contact = {
    enabled: cfg.contact?.enabled === true,
    title: cfg.contact?.title ?? defaults.contact.title,
    subtitle: cfg.contact?.subtitle ?? defaults.contact.subtitle,
  }
  const footer = {
    copyright: cfg.footer?.copyright ?? defaults.footer.copyright,
    companyLine1: cfg.footer?.companyLine1 ?? defaults.footer.companyLine1,
    companyLine2: cfg.footer?.companyLine2 ?? defaults.footer.companyLine2,
  }

  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' })
  const [contactStatus, setContactStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [contactFeedback, setContactFeedback] = useState('')

  const fontStyleCss = useMemo(
    () => `
@font-face{font-family:WH LineSeed;src:url(${fontRg}) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:WH LineSeed;src:url(${fontBd}) format("woff2");font-weight:700;font-display:swap}
@font-face{font-family:WH LineSeed;src:url(${fontTh}) format("woff2");font-weight:100;font-display:swap}
.tpl-weirdhost-root{--wh-accent:${accentColor};}
`,
    [accentColor]
  )

  const typingWordsKey = hero.typingWords.join('|')

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const cleanups: Array<() => void> = []

    // 1. Masthead tone, mega-menu stems & dance clip, mobile menu
    ;(() => {
      const hd = root.querySelector('.hd') as HTMLElement | null
      if (!hd) return
      const btn = hd.querySelector('.hd-toggle') as HTMLButtonElement | null
      const parents = hd.querySelectorAll('.has-sub')
      const desktop = window.matchMedia('(min-width: 922px)')
      if (!btn) return

      const paint = document.createElement('canvas').getContext('2d', {
        willReadFrequently: true,
      })
      const rgbaOf = new Map<string, [number, number, number, number]>()
      const rgba = (c: string): [number, number, number, number] => {
        if (!rgbaOf.has(c) && paint) {
          paint.clearRect(0, 0, 1, 1)
          paint.fillStyle = '#000'
          paint.fillStyle = c
          paint.fillRect(0, 0, 1, 1)
          const d = paint.getImageData(0, 0, 1, 1).data
          rgbaOf.set(c, [d[0], d[1], d[2], d[3] / 255])
        }
        return rgbaOf.get(c) ?? [0, 0, 0, 1]
      }
      const lin = (v: number) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
      }
      const isLight = (color: string) => {
        const [r, g, b, a] = rgba(color)
        return a < 0.5
          ? null
          : 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) > 0.18
      }
      const lightAt = (x: number, y: number) => {
        const el = document
          .elementsFromPoint(x, y)
          .find((e) => !hd.contains(e))
        for (let n: Element | null = el ?? null; n && n.nodeType === 1; n = n.parentElement) {
          const htmlEl = n as HTMLElement
          if (htmlEl.dataset && htmlEl.dataset.hdTone) {
            return htmlEl.dataset.hdTone === 'light'
          }
          if (n.classList.contains('on-light')) return true
          const cs = getComputedStyle(n)
          if (n instanceof SVGGeometryElement && cs.fill.startsWith('rgb')) {
            const l = isLight(cs.fill)
            if (l !== null) return l
          }
          if (cs.backgroundImage !== 'none') return false
          const l = isLight(cs.backgroundColor)
          if (l !== null) return l
        }
        return false
      }
      const setTone = () => {
        if (runtime.previewMode) return
        const y = hd.offsetHeight / 2
        const w = window.innerWidth
        const votes = [0.2, 0.5, 0.8].filter((f) => lightAt(w * f, y)).length
        hd.classList.toggle('on-light', votes >= 2)
      }

      const closeMenu = (focus: boolean) => {
        if (!hd.classList.contains('open')) return
        hd.classList.remove('open')
        btn.setAttribute('aria-expanded', 'false')
        if (focus) btn.focus()
      }

      const subs = hd.querySelectorAll('.hd-sub')
      let closeTimer = 0
      const isOpen = () => hd.classList.contains('mega')

      const dance = hd.querySelector('.hd-dance') as HTMLElement | null
      let clip: HTMLImageElement | HTMLVideoElement | null = null
      const danceClips = [
        { mp4: danceRoof1Mp4, webp: danceRoof1Webp },
        { mp4: danceGrove1Mp4, webp: danceGrove1Webp },
      ]
      const prepDance = () => {
        if (clip || !dance || getComputedStyle(dance).display === 'none') return
        const chosen = danceClips[Math.floor(Math.random() * danceClips.length)]
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (still) {
          const img = new Image()
          img.alt = ''
          img.src = chosen.webp
          clip = img
        } else {
          const vid = document.createElement('video')
          vid.muted = true
          vid.loop = true
          vid.playsInline = true
          vid.disablePictureInPicture = true
          vid.setAttribute('muted', '')
          vid.setAttribute('playsinline', '')
          vid.preload = 'auto'
          vid.poster = chosen.webp
          vid.src = chosen.mp4
          clip = vid
        }
        dance.appendChild(clip)
      }
      const onHdFirstHover = (e: PointerEvent) => {
        if (e.pointerType === 'mouse' && desktop.matches) prepDance()
      }
      hd.addEventListener('pointerenter', onHdFirstHover, { once: true })

      const seeded = (s: string) => {
        let h = 2166136261
        for (const ch of s) h = Math.imul(h ^ (ch.codePointAt(0) ?? 0), 16777619)
        return () => {
          h = Math.imul(h ^ (h >>> 15), 2246822507)
          h = Math.imul(h ^ (h >>> 13), 3266489909)
          return ((h ^= h >>> 16) >>> 0) / 4294967296
        }
      }
      const stemsAt = new WeakMap<Element, string>()
      const buildStems = () => {
        if (!desktop.matches) return false
        let built = false
        parents.forEach((li) => {
          const svg = li.querySelector('.hd-stems') as SVGSVGElement | null
          const link = li.firstElementChild as HTMLElement | null
          const sub = li.querySelector('.hd-sub') as HTMLElement | null
          const rows = sub
            ? (Array.from(sub.querySelectorAll('.hd-sub-in a')) as HTMLElement[])
            : []
          if (!svg || !link || !sub || !rows.length) return
          const ub = parseFloat(getComputedStyle(link, '::after').bottom) || 22
          const sx = link.offsetLeft + link.offsetWidth / 2
          const sy = link.offsetTop + link.offsetHeight - ub - 0.5
          const firstLabel = rows[0].querySelector('.hd-sub-label') as HTMLElement | null
          const tx = sub.offsetLeft + (firstLabel ? firstLabel.offsetLeft : 0)
          const ys = rows.map(
            (a) => sub.offsetTop + a.offsetTop + a.offsetHeight / 2
          )
          const key = [sx, sy, tx, ...ys].map(Math.round).join()
          if (stemsAt.get(li) === key) return
          stemsAt.set(li, key)
          const rnd = seeded((link.textContent || '').trim())
          const j = (n: number) => (rnd() * 2 - 1) * n
          const P = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
          const B = ys.map((y) => {
            const dx = j(0.28)
            const l = Math.hypot(dx, 1)
            return {
              x: tx - 25 + j(3.5),
              y: y - 17 + j(2),
              dx: dx / l,
              dy: 1 / l,
            }
          })
          const ahead = (b: (typeof B)[0], n: number) =>
            P(b.x + b.dx * n, b.y + b.dy * n)
          const behind = (b: (typeof B)[0], n: number) =>
            P(b.x - b.dx * n, b.y - b.dy * n)
          let trunk = `M${P(sx, sy)} C${P(sx + j(3), sy + 21 + j(5))} ${behind(B[0], 30 + j(6))} ${P(B[0].x, B[0].y)}`
          const ds = B.map((b, i) => {
            if (i) {
              trunk += ` C${ahead(B[i - 1], 20 + j(6))} ${behind(b, 20 + j(6))} ${P(b.x, b.y)}`
            }
            const ex = tx - 7 + j(1.5)
            const ey = ys[i] + j(1)
            return `${trunk} C${ahead(b, 9 + j(3.5))} ${P(ex - 11 + j(3.5), ey + j(2.5))} ${P(ex, ey)}`
          })
          svg.innerHTML = ds
            .map((d) => `<path d="${d}" style="transition:none"/>`)
            .join('')
          svg.querySelectorAll('path').forEach((p) => {
            const len = p.getTotalLength()
            p.style.strokeDasharray = `${len} ${len + 4}`
            p.style.setProperty('--off', `${len + 2}px`)
            p.style.setProperty('--in', `${Math.round(len / 0.45)}ms`)
            p.style.setProperty('--out', `${Math.round(len / 1.3)}ms`)
          })
          built = true
        })
        if (built) {
          void hd.offsetWidth
          hd.querySelectorAll('.hd-stems path').forEach((p) => {
            ;(p as SVGPathElement).style.transition = ''
          })
        }
        return built
      }
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(buildStems)
      }
      desktop.addEventListener('change', buildStems)

      const openMega = () => {
        if (!desktop.matches) return
        window.clearTimeout(closeTimer)
        buildStems()
        const maxH = Math.max(
          ...Array.from(subs).map((s) => (s as HTMLElement).offsetHeight)
        )
        hd.style.setProperty('--mega-h', maxH + 'px')
        hd.classList.add('mega')
        parents.forEach((p) =>
          p.firstElementChild?.setAttribute('aria-expanded', 'true')
        )
        prepDance()
        if (clip && 'play' in clip && typeof clip.play === 'function') {
          const p = clip.play()
          if (p && p.catch) p.catch(() => {})
        }
      }
      const closeMega = () => {
        window.clearTimeout(closeTimer)
        hd.classList.remove('mega')
        parents.forEach((p) =>
          p.firstElementChild?.setAttribute('aria-expanded', 'false')
        )
        if (clip && 'pause' in clip && typeof clip.pause === 'function') {
          clip.pause()
        }
      }

      const onToggleClick = () => {
        const open = hd.classList.toggle('open')
        btn.setAttribute('aria-expanded', open ? 'true' : 'false')
        if (open) hd.classList.remove('is-hidden')
      }
      btn.addEventListener('click', onToggleClick)

      let touched = false
      const hovers = (e: PointerEvent) =>
        e.pointerType === 'mouse' || e.pointerType === 'pen'
      parents.forEach((p) => {
        const a = p.firstElementChild as HTMLElement | null
        if (!a) return
        p.addEventListener('pointerenter', (e) => {
          if (hovers(e as PointerEvent)) openMega()
        })
        a.addEventListener('pointerdown', (e) => {
          touched = (e as PointerEvent).pointerType === 'touch'
        })
        a.addEventListener('click', (e) => {
          if (!desktop.matches) return
          if (a.tagName === 'BUTTON') {
            if (touched && isOpen()) {
              closeMega()
              a.blur()
            } else openMega()
            return
          }
          if (touched && !isOpen()) {
            e.preventDefault()
            openMega()
          }
        })
      })

      const onHdLeave = (e: PointerEvent) => {
        if (isOpen() && hovers(e)) {
          closeTimer = window.setTimeout(closeMega, 180)
        }
      }
      const onHdEnter = () => window.clearTimeout(closeTimer)
      const onHdFocusIn = (e: FocusEvent) => {
        hd.classList.remove('is-hidden')
        if ((e.target as Element | null)?.closest('.has-sub')) openMega()
      }
      const onHdFocusOut = (e: FocusEvent) => {
        const rel = e.relatedTarget as Element | null
        if (!(rel && rel.closest && rel.closest('.has-sub'))) closeMega()
      }
      hd.addEventListener('pointerleave', onHdLeave)
      hd.addEventListener('pointerenter', onHdEnter)
      hd.addEventListener('focusin', onHdFocusIn)
      hd.addEventListener('focusout', onHdFocusOut)

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return
        if (hd.classList.contains('open')) closeMenu(true)
        else if (isOpen()) {
          closeMega()
          if (hd.contains(document.activeElement)) {
            ;(document.activeElement as HTMLElement).blur()
          }
        }
      }
      const onDocClick = (e: MouseEvent) => {
        if (hd.contains(e.target as Node)) return
        closeMenu(false)
        closeMega()
      }
      document.addEventListener('keydown', onKeyDown)
      document.addEventListener('click', onDocClick)
      hd.querySelectorAll('.hd-nav a').forEach((a) =>
        a.addEventListener('click', () => {
          if (!desktop.matches) closeMenu(false)
        })
      )

      let lastY = window.scrollY
      let ticking = false
      const onScroll = () => {
        if (runtime.previewMode) return
        const y = window.scrollY
        hd.classList.toggle('is-solid', y > 8)
        const busy =
          hd.classList.contains('open') || hd.matches(':focus-within') || isOpen()
        if (y > lastY + 4 && y > 140 && !busy) {
          hd.classList.add('is-hidden')
          closeMega()
        } else if (y < lastY - 4 || y <= 140) {
          hd.classList.remove('is-hidden')
        }
        if (Math.abs(y - lastY) > 4) lastY = y
        setTone()
        ticking = false
      }
      const onWinScroll = () => {
        if (!ticking) {
          ticking = true
          requestAnimationFrame(onScroll)
        }
      }
      window.addEventListener('scroll', onWinScroll, { passive: true })
      window.addEventListener('resize', setTone, { passive: true })
      window.addEventListener('load', setTone)
      onScroll()

      cleanups.push(() => {
        desktop.removeEventListener('change', buildStems)
        btn.removeEventListener('click', onToggleClick)
        hd.removeEventListener('pointerleave', onHdLeave)
        hd.removeEventListener('pointerenter', onHdEnter)
        hd.removeEventListener('focusin', onHdFocusIn)
        hd.removeEventListener('focusout', onHdFocusOut)
        document.removeEventListener('keydown', onKeyDown)
        document.removeEventListener('click', onDocClick)
        window.removeEventListener('scroll', onWinScroll)
        window.removeEventListener('resize', setTone)
        window.removeEventListener('load', setTone)
        window.clearTimeout(closeTimer)
      })
    })()

    // 2. Tower Slam WebGL Scroll-Scrubbed Video
    ;(() => {
      const track = root.querySelector('.hm-tw-track') as HTMLElement | null
      const panelEl = track?.closest('.hm-panel') as HTMLElement | null
      if (
        !track ||
        !panelEl ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return
      const stick = track.querySelector('.hm-tw') as HTMLElement | null
      const canvas = track.querySelector('canvas') as HTMLCanvasElement | null
      if (!stick || !canvas) return

      let gl: WebGLRenderingContext | null = null
      try {
        gl = canvas.getContext('webgl', {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          depth: false,
          stencil: false,
        })
      } catch {
        gl = null
      }
      if (!gl) return

      const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D T;
uniform vec2 R;
uniform vec4 F;
uniform vec4 E;
uniform vec4 P;
uniform vec3 S;
uniform vec2 C;
vec2 uvOf(vec2 p) { return (p - F.xy) / F.zw; }
float tx(float u) { return (u - C.x) / C.y; }
float mask(vec2 uv) {
  float inside = step(C.x, uv.x) * step(uv.x, C.x + C.y) * step(0.0, uv.y) * step(uv.y, 1.0);
  return inside * texture2D(T, vec2(tx(uv.x), 0.5 + clamp(uv.y, 0.002, 0.998) * 0.5)).r;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y);
  vec2 uv = uvOf(p);
  vec3 c = texture2D(T, vec2(tx(uv.x), clamp(uv.y, 0.002, 0.998) * 0.5)).rgb;
  float d = dot(p - E.xy, E.zw);
  float inP = clamp(d / P.z + 0.5, 0.0, 1.0);
  float m = mask(uv) * P.x;
  float b = 0.0;
  if (inP < 1.0 && P.x > 0.0) {
    vec2 q = uvOf(p - S.xy), o = S.z / F.zw, h = o * 0.5;
    b = mask(q) * 0.2
      + (mask(q + vec2(h.x, 0.0)) + mask(q - vec2(h.x, 0.0)) + mask(q + vec2(0.0, h.y)) + mask(q - vec2(0.0, h.y))) * 0.1
      + (mask(q + vec2(o.x, 0.0)) + mask(q - vec2(o.x, 0.0)) + mask(q + vec2(0.0, o.y)) + mask(q - vec2(0.0, o.y))
       + mask(q + o * 0.7071) + mask(q - o * 0.7071) + mask(q + vec2(o.x, -o.y) * 0.7071) + mask(q + vec2(-o.x, o.y) * 0.7071)) * 0.05;
  }
  float sh = 1.0 - (1.0 - P.y * 0.4 * exp(-max(-d, 0.0) / P.w)) * (1.0 - 0.45 * P.x * b);
  float ao = m + sh * (1.0 - m);
  gl_FragColor = vec4(c * inP + c * m * (1.0 - inP), inP + ao * (1.0 - inP));
}`
      const compileShader = (type: number, src: string) => {
        const s = gl!.createShader(type)!
        gl!.shaderSource(s, src)
        gl!.compileShader(s)
        return s
      }
      const prog = gl.createProgram()!
      gl.attachShader(
        prog,
        compileShader(
          gl.VERTEX_SHADER,
          'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}'
        )
      )
      gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, FS))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
      gl.useProgram(prog)
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW
      )
      const aPos = gl.getAttribLocation(prog, 'a')
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)
      const U: Record<string, WebGLUniformLocation | null> = {}
      ;['T', 'R', 'F', 'E', 'P', 'S', 'C'].forEach((n) => {
        U[n] = gl!.getUniformLocation(prog, n)
      })
      gl.uniform1i(U.T, 0)
      gl.uniform2f(U.C, 0, 1)
      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)
      ;[
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      ].forEach(([k, v]) => gl!.texParameteri(gl!.TEXTURE_2D, k, v))

      panelEl.classList.add('has-tw')

      const FW = 16
      const FH = 9
      const TOWER = { x0: 0.131, x1: 0.481, cx: 0.306, top0: 0.174 }
      const MODES = {
        v: { edge: 0.67, deg: 14, focusAt: 0.63, fullFx: 0.42 },
        h: { edge: 0.6, deg: 8, rise: 0.06, fullFx: TOWER.cx },
      } as const
      const clamp = (v: number, lo: number, hi: number) =>
        Math.min(Math.max(v, lo), hi)
      const lerp = (a: number, b: number, t: number) => a + (b - a) * t
      const modeNow = (): 'h' | 'v' =>
        window.innerWidth / window.innerHeight < 0.9 ? 'h' : 'v'
      const PHONE_U: [number, number] = [0, 1200 / 1920]

      type Rect = { x: number; y: number; w: number; h: number }
      type LayoutState = {
        W: number
        H: number
        k: number
        mode: 'h' | 'v'
        lean: number
        e: [number, number, number]
        n: [number, number]
        half: Rect
        full: Rect
        away: number
        blur: number
        fall: number
        sh: [number, number, number]
      }
      let file: 'phone' | 'desk' | null = null
      let G: LayoutState | null = null

      const phoneFits = () => {
        if (!G) return false
        const { W, mode, half, full } = G
        const u0 = Math.min(-half.x / half.w, -full.x / full.w)
        const u1 = Math.max((W - half.x) / half.w, (W - full.x) / full.w)
        return (
          mode === 'h' && u0 >= PHONE_U[0] && u1 <= PHONE_U[0] + PHONE_U[1]
        )
      }
      const fileNow = (): 'phone' | 'desk' => {
        if (
          window.innerWidth < 600 &&
          window.innerWidth < window.innerHeight &&
          phoneFits()
        )
          return 'phone'
        return 'desk'
      }

      const lines = track.querySelectorAll('.hm-tw-line > span')
      const layout = () => {
        const cw = stick.clientWidth
        const ch = stick.clientHeight
        let k = Math.min(
          window.devicePixelRatio || 1,
          window.innerWidth < 600 ? 2 : 1.5
        )
        if (cw * k > 2400) k = 2400 / cw
        const W = Math.max(1, Math.round(cw * k))
        const H = Math.max(1, Math.round(ch * k))
        if (canvas.width !== W || canvas.height !== H) {
          canvas.width = W
          canvas.height = H
        }
        const mode = modeNow()
        const M = MODES[mode]
        const rad = (M.deg * Math.PI) / 180
        const tan = Math.tan(rad)
        const sc = Math.max(W / FW, H / FH)
        const full: Rect = { x: 0, y: 0, w: FW * sc, h: FH * sc }
        full.x = clamp(W / 2 - M.fullFx * full.w, W - full.w, 0)
        full.y = (H - full.h) * (mode === 'v' ? 0.15 : 0.5)
        let half: Rect
        let lean: number
        let e: [number, number, number]
        let n: [number, number]
        let box: { l: number; t: number; b: number; w: number }
        if (mode === 'v') {
          lean = (H / 2) * tan
          e = [W + lean + 8, M.edge * W, -lean - 8]
          n = [Math.cos(rad), Math.sin(rad)]
          half = {
            ...full,
            x: clamp(
              MODES.v.focusAt * W - TOWER.cx * full.w,
              W - full.w,
              M.edge * W - lean
            ),
          }
          const l = Math.max(24, Math.min((cw - 1240) / 2 + 20, cw * 0.08))
          box = { l, t: 0, b: ch, w: (half.x + TOWER.x0 * half.w) / k - 32 - l }
        } else {
          lean = (W / 2) * tan
          e = [H + lean + 8, M.edge * H, -lean - 8]
          n = [Math.sin(rad), Math.cos(rad)]
          const hh = Math.max(
            (H - e[1] + MODES.h.rise * H) / (1 - TOWER.top0),
            (W * FH) / FW,
            H - (e[1] - lean)
          )
          half = { x: 0, h: hh, w: (hh * FW) / FH, y: H - hh }
          half.x = clamp(W / 2 - TOWER.cx * half.w, W - half.w, 0)
          const l = Math.max(20, cw * 0.06)
          box = {
            l,
            t: Math.min(96, ch * 0.11),
            b: half.y / k - 18,
            w: cw - 2 * l,
          }
        }
        const u = Math.min(W, H) / 1080
        const away = Math.max(
          e[0] - e[1],
          mode === 'v'
            ? W - (half.x + TOWER.x0 * half.w) + 80 * u
            : H - half.y + 80 * u
        )
        G = {
          W,
          H,
          k,
          mode,
          lean,
          e,
          n,
          half,
          full,
          away,
          blur: 48 * u,
          fall: 18 * u,
          sh: [-16 * u, 10 * u, 28 * u],
        }
        track.dataset.mode = mode
        const st = track.style
        st.setProperty('--tw-l', box.l.toFixed(1))
        st.setProperty('--tw-t', box.t.toFixed(1))
        st.setProperty('--tw-b', box.b.toFixed(1))
        st.setProperty('--tw-w', box.w.toFixed(1))
        st.setProperty('--tw-fs', '100')
        let wide = 0
        lines.forEach((s) => {
          wide = Math.max(wide, (s as HTMLElement).offsetWidth)
        })
        const fs = Math.max(
          24,
          Math.min(
            wide ? (100 * box.w) / wide : box.w / 4.4,
            (box.b - box.t) / 1.8,
            160
          )
        )
        st.setProperty('--tw-fs', fs.toFixed(1))
      }

      const fit = (r: Rect, lim: number): Rect => {
        const { W, H } = G!
        if (G!.mode === 'v') {
          if (r.x <= lim) return r
          const w = r.x + r.w - lim
          const s = w / r.w
          return { x: lim, y: H / 2 - (H / 2 - r.y) * s, w, h: r.h * s }
        }
        if (r.y <= lim) return r
        const h = r.y + r.h - lim
        const s = h / r.h
        return { x: W / 2 - (W / 2 - r.x) * s, y: lim, w: r.w * s, h }
      }

      const SLAM = 150
      const ease = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x))
      let phi = 0
      let from = 0
      let to = 0
      let t0 = 0
      let dur = 1
      let want = 0
      let lastE: number | null = null
      const go = (n: number) => {
        want = n
        if (!ready || n === to) return
        from = phi
        to = n
        t0 = performance.now()
        dur = SLAM * Math.max(1, Math.abs(to - from))
        kick()
      }

      const FPS = 30
      const LAST = 89
      const HOLD = 30 / FPS
      const END = LAST / FPS
      let video: HTMLVideoElement | null = null
      let still: HTMLImageElement | null = null
      let src: HTMLVideoElement | HTMLImageElement | null = null
      let ready = false
      let vt = 0
      let shown = 0
      let lastNow = 0
      let seekIdx = -1
      let onIdx = -1
      const idxOf = (t: number) => clamp(Math.round(t * FPS), 0, LAST)
      const HOLD_IDX = idxOf(HOLD)

      let crop: [number, number] = [0, 1]
      let ups = 0
      let checkedAt = -1
      let liveOk = false
      let keptIdx = -1
      const kept = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, kept)
      ;[
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      ].forEach(([k, v]) => gl!.texParameteri(gl!.TEXTURE_2D, k, v))

      const upload = () => {
        if (!src) return
        gl!.bindTexture(gl!.TEXTURE_2D, tex)
        gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, src)
        ups++
      }
      const fb = gl.createFramebuffer()
      const checkLive = () => {
        if (checkedAt === ups) return liveOk
        checkedAt = ups
        if (src !== video) return (liveOk = true)
        if (onIdx > HOLD_IDX) return (liveOk = false)
        const w = video!.videoWidth
        const h = video!.videoHeight
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, fb)
        gl!.framebufferTexture2D(
          gl!.FRAMEBUFFER,
          gl!.COLOR_ATTACHMENT0,
          gl!.TEXTURE_2D,
          tex,
          0
        )
        liveOk = true
        if (
          w &&
          h &&
          gl!.checkFramebufferStatus(gl!.FRAMEBUFFER) === gl!.FRAMEBUFFER_COMPLETE
        ) {
          const x0 = Math.max(0, Math.floor(((TOWER.x0 - crop[0]) / crop[1]) * w))
          const n = Math.max(
            1,
            Math.min(w, Math.ceil(((TOWER.x1 - crop[0]) / crop[1]) * w)) - x0
          )
          const px = new Uint8Array(n * 4)
          gl!.readPixels(
            x0,
            Math.floor(h * 0.8),
            n,
            1,
            gl!.RGBA,
            gl!.UNSIGNED_BYTE,
            px
          )
          liveOk = false
          for (let i = 0; i < px.length; i += 4) {
            if (px[i] > 128) {
              liveOk = true
              break
            }
          }
          if (liveOk && onIdx > keptIdx) {
            gl!.bindTexture(gl!.TEXTURE_2D, kept)
            gl!.copyTexImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, 0, 0, w, h, 0)
            keptIdx = onIdx
          }
        }
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, null)
        return liveOk
      }

      const use = (el: HTMLVideoElement | HTMLImageElement) => {
        src = el
        ready = true
        keptIdx = -1
        checkedAt = -1
        crop = file === 'phone' ? PHONE_U : [0, 1]
        gl!.uniform2f(U.C, crop[0], crop[1])
        upload()
        onIdx = seekIdx = el === video ? 0 : -1
        go(want)
        kick()
      }
      const loadStill = () => {
        if (still) return
        still = new Image()
        still.onload = () => {
          if (!ready && still) use(still)
        }
        still.src = file === 'phone' ? towerPhoneWebp : towerDeskWebp
      }
      const pump = () => {
        if (!video || src !== video || video.seeking) return
        const i = idxOf(shown)
        if (i !== seekIdx) {
          seekIdx = i
          video.currentTime = (i + 0.3) / FPS
        }
      }

      let loads = 0
      const load = () => {
        layout()
        file = fileNow()
        const n = ++loads
        const timer = window.setTimeout(() => {
          if (!ready && n === loads) loadStill()
        }, 8000)
        const url = file === 'phone' ? towerPhoneMp4 : towerDeskMp4
        fetch(url)
          .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
          .then((blob) => {
            if (n !== loads) return
            const v = (video = document.createElement('video'))
            v.className = 'hm-tw-vid'
            v.muted = true
            v.defaultMuted = true
            v.playsInline = true
            v.setAttribute('muted', '')
            v.setAttribute('playsinline', '')
            v.setAttribute('aria-hidden', 'true')
            v.disablePictureInPicture = true
            v.preload = 'auto'
            v.addEventListener(
              'loadeddata',
              () => {
                window.clearTimeout(timer)
                if (video === v && (!ready || (src === still && phi === 0)))
                  use(v)
              },
              { once: true }
            )
            v.addEventListener(
              'loadedmetadata',
              () => {
                const p = v.play()
                if (p && p.then)
                  p.then(
                    () => {
                      v.pause()
                      if (video === v) {
                        seekIdx = -1
                        pump()
                      }
                    },
                    () => {}
                  )
              },
              { once: true }
            )
            v.addEventListener('seeked', () => {
              if (src !== v) return
              upload()
              onIdx = seekIdx
              pump()
              kick()
            })
            v.addEventListener('error', () => {
              if (video === v) loadStill()
            })
            v.src = URL.createObjectURL(blob)
            stick.appendChild(v)
          })
          .catch(() => {
            if (n === loads) loadStill()
          })
      }

      const scrub = (now: number) => {
        const dt = lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 1 / 60
        lastNow = now
        const cap = phi < 2 || want < 2
        const target = cap ? Math.min(vt, HOLD) : vt
        if (cap && shown > HOLD) shown = HOLD
        shown += (target - shown) * (1 - Math.exp(-dt / 0.085))
        if (Math.abs(target - shown) < 0.2 / FPS) shown = target
        if (!video || src !== video) return false
        if (!video.paused) video.pause()
        pump()
        return shown !== target || video.seeking || idxOf(shown) !== onIdx
      }

      let raf = 0
      const kick = () => {
        if (!raf) raf = requestAnimationFrame(frame)
      }
      const draw = () => {
        const { W, H } = G!
        gl!.viewport(0, 0, W, H)
        gl!.clearColor(0, 0, 0, 0)
        gl!.clear(gl!.COLOR_BUFFER_BIT)
        if (phi <= 0.0005 || !ready) {
          lastE = null
          return
        }
        let e: number
        let r: Rect
        let pop: number
        if (phi <= 1 && to === 0 && from >= 1) {
          const s = (1 - phi) * G!.away
          e = G!.e[1] + s
          pop = 1
          r =
            G!.mode === 'v'
              ? { ...G!.half, x: G!.half.x + s }
              : { ...G!.half, y: G!.half.y + s }
        } else if (phi <= 1) {
          e = lerp(G!.e[0], G!.e[1], phi)
          r = G!.half
          const t = clamp((phi - 0.85) / 0.15, 0, 1)
          pop = t * t * (3 - 2 * t)
        } else {
          const q = phi - 1
          const a = G!.half
          const b = G!.full
          e = lerp(G!.e[1], G!.e[2], q)
          pop = 1
          r = fit(
            {
              x: lerp(a.x, b.x, q),
              y: lerp(a.y, b.y, q),
              w: lerp(a.w, b.w, q),
              h: lerp(a.h, b.h, q),
            },
            Math.max(e - G!.lean, 0)
          )
        }
        const soft =
          phi === to || lastE === null
            ? 1
            : clamp(Math.abs(e - lastE) * 0.5, 1, G!.blur)
        lastE = phi === to ? null : e
        const c = G!.mode === 'v' ? [e, H / 2] : [W / 2, e]
        gl!.uniform2f(U.R, W, H)
        gl!.uniform4f(U.F, r.x, r.y, r.w, r.h)
        gl!.uniform4f(U.E, c[0], c[1], G!.n[0], G!.n[1])
        gl!.uniform4f(U.P, pop, phi > 0 ? 1 : 0, soft, G!.fall)
        gl!.uniform3f(U.S, G!.sh[0], G!.sh[1], G!.sh[2])
        gl!.bindTexture(
          gl!.TEXTURE_2D,
          phi < 2 && !checkLive() && keptIdx >= 0 ? kept : tex
        )
        gl!.drawArrays(gl!.TRIANGLES, 0, 3)
      }
      const frame = (now: number) => {
        raf = 0
        if (!G) layout()
        if (phi !== to) {
          const x = clamp((now - t0) / dur, 0, 1)
          phi = x >= 1 ? to : from + (to - from) * ease(x)
        }
        const busy = scrub(now)
        track.classList.toggle('is-full', phi > 1.6)
        track.style.setProperty(
          '--tw-c',
          (phi >= 1 ? 1 : clamp(phi * 1.6, 0, 1)).toFixed(3)
        )
        draw()
        if (phi !== to || busy) kick()
        else lastNow = 0
      }

      const A = 0.06
      const B = 0.68
      const seg = (h: number, a: number, b: number) =>
        clamp((h - a) / (b - a), 0, 1)
      const out3 = (x: number) => 1 - Math.pow(1 - x, 3)
      const onScroll = () => {
        const r = track.getBoundingClientRect()
        const room = r.height - stick.offsetHeight
        const f = room > 0 ? clamp(-r.top / room, 0, 1) : 0
        const h = seg(f, A, B)
        vt = f < B ? h * HOLD : HOLD + (END - HOLD) * seg(f, B, 1)
        const st = track.style
        st.setProperty('--a1', out3(seg(h, 0, 0.12)).toFixed(3))
        st.setProperty('--a2', out3(seg(h, 0.1, 0.24)).toFixed(3))
        go(f < A ? 0 : f < B ? 1 : 2)
        kick()
      }

      let queued = false
      const onWinScroll = () => {
        if (!queued) {
          queued = true
          requestAnimationFrame(() => {
            queued = false
            onScroll()
          })
        }
      }
      const onWinResize = () => {
        layout()
        const next = file && fileNow()
        if (
          file &&
          next &&
          next !== file &&
          ((file === 'phone' && next !== 'phone') || (phi === 0 && to === 0))
        ) {
          if (video) {
            URL.revokeObjectURL(video.src)
            video.remove()
            video = null
          }
          seekIdx = onIdx = -1
          still = null
          src = null
          ready = false
          load()
        }
        onScroll()
        kick()
      }
      window.addEventListener('scroll', onWinScroll, { passive: true })
      window.addEventListener('resize', onWinResize)
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          layout()
          kick()
        })
      }
      onScroll()

      let started = false
      const afterLoad = (fn: () => void) =>
        document.readyState === 'complete'
          ? fn()
          : window.addEventListener('load', fn, { once: true })
      const maybeLoad = () => {
        if (started || panelEl.getBoundingClientRect().top > window.innerHeight * 0.75)
          return
        started = true
        window.removeEventListener('scroll', maybeLoad)
        afterLoad(load)
      }
      window.addEventListener('scroll', maybeLoad, { passive: true })
      maybeLoad()

      cleanups.push(() => {
        if (raf) cancelAnimationFrame(raf)
        window.removeEventListener('scroll', onWinScroll)
        window.removeEventListener('resize', onWinResize)
        window.removeEventListener('scroll', maybeLoad)
        if (video) {
          URL.revokeObjectURL(video.src)
          video.remove()
        }
      })
    })()

    // 3. Typing Effect, Panel Demo Scrubbing, and Spec Counters
    ;(() => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let cancelled = false

      const wait = (ms: number, live: () => boolean) =>
        new Promise<void>((done) => {
          let left = ms
          let last = performance.now()
          const tick = (now: number) => {
            if (cancelled) return done()
            if (live()) left -= now - last
            last = now
            if (left <= 0) done()
            else requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
        })

      const seen = (el: Element) => {
        let on = true
        let io: IntersectionObserver | null = null
        if ('IntersectionObserver' in window) {
          io = new IntersectionObserver(([e]) => {
            on = e.isIntersecting
          })
          io.observe(el)
          cleanups.push(() => io?.disconnect())
        }
        return () => on
      }

      const box = root.querySelector('.hm-type')
      const word = box?.querySelector('.hm-type-word')
      if (box && word && !reduce && hero.typingWords.length > 0) {
        const words = hero.typingWords
        const live = seen(box)
        ;(async () => {
          for (let i = 0; !cancelled; i = (i + 1) % words.length) {
            await wait(1800, live)
            for (let s = words[i]; s.length && !cancelled; s = s.slice(0, -1)) {
              word.textContent = s.slice(0, -1)
              await wait(55, live)
            }
            await wait(300, live)
            const next = words[(i + 1) % words.length]
            for (let n = 1; n <= next.length && !cancelled; n++) {
              word.textContent = next.slice(0, n)
              await wait(110, live)
            }
          }
        })()
      }

      const panelEl = root.querySelector('.hm-panel') as HTMLElement | null
      const demo = root.querySelector('.hm-demo') as HTMLElement | null
      if (panelEl && demo) {
        const stage = panelEl.querySelector('.hm-panel-in') as HTMLElement
        const dtrack = panelEl.querySelector('.hm-demo-track') as HTMLElement
        const fig = panelEl.querySelector('.hm-demo-fig') as HTMLElement
        const wide = window.matchMedia('(min-width:961px) and (min-height:600px)')
        const pick = demo.querySelector('.hm-demo-pick') as HTMLElement
        const con = demo.querySelector('.hm-demo-con') as HTMLElement
        const mc = demo.querySelector('.hm-demo-mc') as HTMLElement
        const go = demo.querySelector('.hm-demo-go') as HTMLElement
        const log = demo.querySelector('.hm-con-log') as HTMLElement
        const lines = Array.from(log.querySelectorAll('p'))
        panelEl.classList.add('is-scrub')
        dtrack.classList.add('is-scrub')

        const span = (p: number, a: number, b: number) =>
          Math.min(1, Math.max(0, (p - a) / (b - a)))
        let last = ''
        const render = (p: number) => {
          const inCon = p >= 0.3
          const n = inCon ? Math.ceil(span(p, 0.32, 0.8) * lines.length) : 0
          const key = [
            p >= 0.08,
            p >= 0.18 && p < 0.22,
            p >= 0.22 && !inCon,
            inCon,
            n,
          ].join()
          if (key === last) return
          last = key
          mc.classList.toggle('is-picked', p >= 0.08)
          go.classList.toggle('is-pressed', p >= 0.18 && p < 0.22)
          go.classList.toggle('is-loading', p >= 0.22 && !inCon)
          if (pick.classList.contains('is-on') === inCon) {
            pick.classList.toggle('is-on', !inCon)
            con.classList.toggle('is-on', inCon)
            demo.classList.toggle('is-con', inCon)
          }
          lines.forEach((l, i) => l.classList.toggle('is-on', i < n))
          log.scrollTop = log.scrollHeight
        }

        let queued = false
        const update = () => {
          queued = false
          const [track, inner] = wide.matches ? [panelEl, stage] : [dtrack, fig]
          const t = track.getBoundingClientRect()
          const r = inner.getBoundingClientRect()
          const tw =
            wide.matches && panelEl.classList.contains('has-tw')
              ? (panelEl.querySelector('.hm-tw-track') as HTMLElement | null)
              : null
          const room = t.height - r.height - (tw ? tw.offsetHeight - r.height : 0)
          render(
            room > 0 ? Math.min(1, Math.max(0, (r.top - t.top) / room)) : 1
          )
        }
        const queue = () => {
          if (!queued) {
            queued = true
            requestAnimationFrame(update)
          }
        }
        window.addEventListener('scroll', queue, { passive: true })
        window.addEventListener('resize', queue)
        update()

        cleanups.push(() => {
          window.removeEventListener('scroll', queue)
          window.removeEventListener('resize', queue)
        })
      }

      const counters = root.querySelectorAll('.hm-count')
      if (!reduce && 'IntersectionObserver' in window) {
        const fmt = (n: number) => n.toLocaleString('en-US')
        const io = new IntersectionObserver(
          (es) =>
            es.forEach((e) => {
              if (!e.isIntersecting) return
              io.unobserve(e.target)
              const el = e.target as HTMLElement
              const to = +(el.dataset.to || 0)
              const ms = +(el.dataset.ms || 1000)
              const t0 = performance.now()
              const step = (now: number) => {
                if (cancelled) return
                const k = Math.min(1, (now - t0) / ms)
                el.textContent = fmt(
                  Math.round(to * (1 - Math.pow(1 - k, 3)))
                )
                if (k < 1) requestAnimationFrame(step)
              }
              el.textContent = '0'
              requestAnimationFrame(step)
            }),
          { threshold: 0.5 }
        )
        counters.forEach((c) => io.observe(c))
        cleanups.push(() => io.disconnect())
      }

      cleanups.push(() => {
        cancelled = true
      })
    })()

    return () => {
      cleanups.forEach((fn) => fn())
    }
  }, [typingWordsKey, runtime.previewMode])

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (runtime.previewMode) {
      setContactStatus('sent')
      setContactFeedback('Preview mode: form submission is simulated.')
      return
    }
    setContactStatus('sending')
    setContactFeedback('')
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      })
      if (!res.ok) throw new Error('Submit failed')
      setContactStatus('sent')
      setContactFeedback('Message sent! We will reply shortly.')
      setContactForm({ name: '', email: '', message: '' })
    } catch {
      setContactStatus('error')
      setContactFeedback('Could not send your message. Please try again.')
    }
  }

  return (
    <div className="tpl-weirdhost-root" ref={rootRef}>
      <style>{fontStyleCss}</style>

      <a className="skip-link" href="#content">
        Skip to content
      </a>

      <header className="hd" style={runtime.previewMode ? { position: 'sticky' } : undefined}>
        <div className="hd-mega" aria-hidden="true" />
        <div className="hd-in">
          <a className="hd-logo" href="#top" rel="home" aria-label={`${brand.name} Home`}>
            {brand.logoUrl ? (
              <img src={brand.logoUrl} alt={brand.name} style={{ height: 31, width: 'auto' }} />
            ) : (
              <svg viewBox="12.8 31.5 162.4 126" width="40" height="31" aria-hidden="true" focusable="false">
                <g transform="matrix(1.3333333,0,0,-1.3333333,0,188.976)">
                  <path
                    transform="translate(79.1181,65.0715)"
                    d="m 0,0 -24.675,-38.207 c -2.843,-4.402 -9.335,-4.24 -11.956,0.297 l -31.071,53.79 c -3.932,6.824 -1.272,13.129 7.986,13.003 l 42.526,0.126 z"
                  />
                  <path
                    transform="translate(121.4972,118.0736)"
                    d="m 0,0 -55.837,-0.005 c -7.173,-0.001 -11.667,-7.754 -8.102,-13.978 l 28.848,-48.615 c 3.333,-5.82 10.775,-6.092 14.258,-0.361 L 8.378,-14.893 C 12.348,-8.36 7.644,0.001 0,0"
                  />
                </g>
              </svg>
            )}
          </a>

          <nav className="hd-nav" aria-label="Main menu">
            <ul className="hd-menu">
              <li className="hd-item current">
                <a href="#top" aria-current="page">
                  {nav.freeLabel}
                </a>
              </li>
              <li className="hd-item has-sub">
                <a href="#cta" aria-haspopup="true" aria-expanded="false">
                  Paid Plans
                  <svg className="hd-arrow" viewBox="0 0 10 6" width="10" height="6" aria-hidden="true">
                    <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </a>
                <svg className="hd-stems" aria-hidden="true" focusable="false" />
                <div className="hd-sub">
                  <ul className="hd-sub-in">
                    <li>
                      <a href="#specs">
                        <span className="hd-sub-label">Paid Plans Overview</span>
                        <span className="hd-sub-note">Compare with free &amp; pick a plan</span>
                      </a>
                    </li>
                    <li>
                      <a href="#hm-panel">
                        <span className="hd-sub-label">Java Server</span>
                        <span className="hd-sub-note">Paper / Forge / Fabric</span>
                      </a>
                    </li>
                    <li>
                      <a href="#perks">
                        <span className="hd-sub-label">MAX</span>
                        <span className="hd-sub-note">Multiple servers in one plan</span>
                      </a>
                    </li>
                    <li>
                      <a href="#cta">
                        <span className="hd-sub-label">Elite</span>
                        <span className="hd-sub-note">Top-tier performance</span>
                      </a>
                    </li>
                  </ul>
                </div>
              </li>
              <li className="hd-item">
                <a href="#hm-panel">Bot / App Hosting</a>
              </li>
              <li className="hd-item">
                <a href="#specs">GPU Servers</a>
              </li>
              <li className="hd-item has-sub">
                <button type="button" className="hd-parent" aria-expanded="false">
                  Services
                  <svg className="hd-arrow" viewBox="0 0 10 6" width="10" height="6" aria-hidden="true">
                    <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </button>
                <svg className="hd-stems" aria-hidden="true" focusable="false" />
                <div className="hd-sub">
                  <ul className="hd-sub-in">
                    <li>
                      <a href="#hm-panel">
                        <span className="hd-sub-label">Hyomi CLI</span>
                        <span className="hd-sub-note">Manage servers with natural language</span>
                      </a>
                    </li>
                    <li>
                      <a href="#why">
                        <span className="hd-sub-label">Sendwich</span>
                        <span className="hd-sub-note">Free phone verification</span>
                      </a>
                    </li>
                    <li>
                      <a href="#specs">
                        <span className="hd-sub-label">Shelf</span>
                        <span className="hd-sub-note">GPU server rental</span>
                      </a>
                    </li>
                  </ul>
                </div>
              </li>
              <li className="hd-item">
                <a href="#specs">Compare Plans</a>
              </li>
              <li className="hd-item">
                <a href={contact.enabled ? '#contact' : '#ddos'}>Support</a>
              </li>
            </ul>
          </nav>

          <div className="hd-dance" aria-hidden="true" />

          <a className="hd-btn" href={nav.ctaUrl}>
            {nav.ctaLabel}
          </a>
          <button className="hd-toggle" type="button" aria-expanded="false">
            <span className="hd-sr">Menu</span>
            <svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true">
              <rect y="0" width="20" height="2" rx="1" />
              <rect y="6" width="20" height="2" rx="1" />
              <rect y="12" width="20" height="2" rx="1" />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        <div className="hm">
          {/* 1. Hero */}
          <section className="hm-hero">
            <div className="hm-in hm-hero-in">
              <div className="hm-hero-copy">
                <h1 className="hm-h1">
                  <span className="hm-type">
                    {hero.prefix}{' '}
                    <span className="hm-type-word">
                      {hero.typingWords[0] || 'Minecraft'}
                    </span>
                  </span>{' '}
                  <span className="hm-h1-2">{hero.suffix}</span>
                </h1>
                <p className="hm-hero-sub">{hero.subheadline}</p>
                <a className="hm-btn hm-btn--light" href={hero.ctaUrl}>
                  {hero.ctaLabel}
                  <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </a>
                <img
                  className="hm-badge"
                  src={hero.badgeImageUrl || intelPartnerWebp}
                  width="600"
                  height="300"
                  alt="Intel Partner"
                />
              </div>
              <div className="hm-hero-art">
                <img
                  className="hm-logo"
                  src={hero.artImageUrl || logoPng}
                  width="500"
                  height="500"
                  alt=""
                />
              </div>
            </div>
          </section>

          {/* 2. Panel Demo + Tower Slam */}
          {panel.enabled && (
            <section className="hm-panel has-tw is-scrub" id="hm-panel">
              <div className="hm-in hm-panel-in">
                <div className="hm-panel-copy">
                  <h2 className="hm-h2">{panel.title}</h2>
                  <ul className="hm-list">
                    {panel.features.map((f, idx) => (
                      <li key={idx}>
                        <span className="hm-list-ic">
                          <PanelFeatureIcon kind={f.icon} />
                        </span>
                        <span>{f.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="hm-demo-track is-scrub">
                  <figure className="hm-demo-fig">
                    <div className="hm-demo" aria-hidden="true">
                      <div className="hm-demo-bar hm-demo-bar--pick">
                        <span className="hm-demo-title">
                          <img src={brand.logoUrl || logoSmPng} width="22" height="22" alt="" />
                          Get Free Server
                        </span>
                      </div>
                      <div className="hm-demo-bar hm-demo-bar--srv">
                        <span className="hm-demo-title">
                          <img src={brand.logoUrl || logoSmPng} width="22" height="22" alt="" />
                          <span>
                            {panel.consoleTitle}
                            <small>{panel.consoleSubtitle}</small>
                          </span>
                        </span>
                      </div>
                      <div className="hm-demo-screen">
                        <div className="hm-demo-scr hm-demo-pick is-on">
                          <strong className="hm-demo-h">What would you like to host?</strong>
                          <div className="hm-demo-types">
                            <div className="hm-demo-type hm-demo-mc">
                              <img src={freeTypeMcWebp} width="288" height="311" alt="" />
                              <b>Minecraft</b>
                              <small>Java Edition server to play with friends</small>
                              <i>
                                <svg viewBox="0 0 20 20">
                                  <path d="M4 10.5l4 4 8-9" />
                                </svg>
                              </i>
                            </div>
                            <div className="hm-demo-type">
                              <img src={freeTypeCodeWebp} width="288" height="288" alt="" />
                              <b>Python / Node.js</b>
                              <small>Discord bots or lightweight web apps</small>
                              <i>
                                <svg viewBox="0 0 20 20">
                                  <path d="M4 10.5l4 4 8-9" />
                                </svg>
                              </i>
                            </div>
                          </div>
                          <span className="hm-demo-btn hm-demo-go">
                            <span>Claim Free Server</span>
                            <span className="hm-demo-spin" />
                          </span>
                        </div>
                        <div className="hm-demo-scr hm-demo-con">
                          <div className="hm-con-log">
                            <p><span className="hm-con-pre">server@console~ </span>Server marked as starting...</p>
                            <p><span className="hm-con-pre">server@console~ </span>java -Xms128M -Xmx4096M -jar server.jar</p>
                            <p>[14:31:06 INFO]: Starting minecraft server version 1.20.4</p>
                            <p>[14:31:06 INFO]: This server is running Paper version 1.20.4-497 (MC: 1.20.4)</p>
                            <p>[14:31:07 INFO]: Starting Minecraft server on 0.0.0.0:25565</p>
                            <p>[14:31:08 INFO]: Preparing level &quot;world&quot;</p>
                            <p>[14:31:11 INFO]: Done (4.873s)! For help, type &quot;help&quot;</p>
                            <p><span className="hm-con-pre">server@console~ </span>Server marked as running...</p>
                            <p>[14:31:11 INFO]: Timings Reset</p>
                          </div>
                          <div className="hm-con-input">
                            <span>&gt;</span>Type a command...
                          </div>
                        </div>
                      </div>
                    </div>
                  </figure>
                </div>
              </div>
              <div className="hm-tw-track" aria-hidden="true">
                <div className="hm-tw">
                  <div className="hm-tw-copy">
                    <div className="hm-tw-lines">
                      <span className="hm-tw-line hm-tw-l1">
                        <span>{panel.towerLine1}</span>
                      </span>
                      <span className="hm-tw-line hm-tw-l2">
                        <span>{panel.towerLine2}</span>
                      </span>
                    </div>
                  </div>
                  <canvas className="hm-tw-cv" width="1440" height="900" />
                </div>
              </div>
            </section>
          )}

          <div className="hm-fade hm-fade--to-light" aria-hidden="true" />

          {/* 3. Why is it free? */}
          {why.enabled && (
            <>
              <section className="hm-why on-light" id="why">
                <div className="hm-in hm-why-in">
                  <div className="hm-why-a">
                    <img
                      className="hm-skins"
                      src={why.imageUrl || skinsGroupPng}
                      width="1024"
                      height="576"
                      alt="Minecraft players enjoying a free server together"
                      loading="lazy"
                    />
                    <figure className="hm-quote">
                      <blockquote>{why.quote}</blockquote>
                      <figcaption>
                        <img src={avatarDiscordPng} width="40" height="40" alt="" loading="lazy" />
                        <cite>{why.quoteAuthor}</cite>
                      </figcaption>
                    </figure>
                  </div>
                  <div className="hm-why-b">
                    <h2 className="hm-h2">{why.title}</h2>
                    <p className="hm-lead">{why.subtitle}</p>
                    <p className="hm-body">{why.body}</p>
                    <a className="hm-btn hm-btn--ink" href={why.ctaUrl}>
                      <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <line x1="19" x2="19" y1="8" y2="14" />
                        <line x1="22" x2="16" y1="11" y2="11" />
                      </svg>
                      {why.ctaLabel}
                    </a>
                  </div>
                </div>
              </section>

              {why.trustStats.length > 0 && (
                <div className="hm-trust on-light">
                  <div className="hm-in">
                    <ul className="hm-trust-in">
                      {why.trustStats.map((stat, idx) => (
                        <li key={idx}>
                          <span className="hm-trust-k">{stat.label}</span>
                          <strong>{stat.value}</strong>
                          {stat.description && (
                            <span className="hm-trust-v">{stat.description}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 4. Perks */}
          {perks.enabled && (
            <section className="hm-perks" id="perks">
              <div className="hm-in">
                <h2 className="hm-h2 hm-center">{perks.title}</h2>
                <div className="hm-cards">
                  {perks.items.map((item, idx) => {
                    const fallbackImg = DEFAULT_PERK_IMAGES[idx % DEFAULT_PERK_IMAGES.length]
                    const imgSrc = item.imageUrl
                      ? sanitizeSafeUrl(item.imageUrl, false)
                      : fallbackImg
                    return (
                      <div className="hm-card" key={idx}>
                        <div className="hm-card-img">
                          <img
                            className={idx === 1 && !item.imageUrl ? 'is-small' : undefined}
                            src={imgSrc}
                            width="360"
                            height="360"
                            alt=""
                            loading="lazy"
                          />
                        </div>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>
                      </div>
                    )
                  })}
                </div>
                <div className="hm-center hm-perks-cta">
                  <a className="hm-btn hm-btn--line" href={perks.ctaUrl}>
                    {perks.ctaLabel}
                    <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  </a>
                </div>
              </div>
            </section>
          )}

          <div className="hm-divider" aria-hidden="true">
            <div className="hm-in">
              <span />
            </div>
          </div>

          {/* 5. Server Specs */}
          {specs.enabled && (
            <section className="hm-specs on-light" id="specs">
              <div className="hm-in">
                <h2 className="hm-h2">{specs.title}</h2>
                <div className="hm-specs-row">
                  {specs.items.map((sp, idx) => {
                    const num = parseInt(String(sp.value).replace(/[^0-9]/g, ''), 10) || 0
                    const formatted = num > 0 ? num.toLocaleString('en-US') : sp.value
                    return (
                      <div className="hm-spec" key={idx}>
                        <div className="hm-count" data-to={num} data-ms={1000 + idx * 800}>
                          {formatted}
                        </div>
                        <p className="hm-spec-unit">{sp.unit}</p>
                        {sp.note && <p className="hm-spec-note">{sp.note}</p>}
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>
          )}

          <div className="hm-divider hm-divider--light" aria-hidden="true">
            <div className="hm-in">
              <span />
            </div>
          </div>

          {/* 6. DDoS Protection */}
          {ddos.enabled && (
            <>
              <section className="hm-ddos on-light" id="ddos">
                <div className="hm-in hm-ddos-in">
                  <div className="hm-ddos-copy">
                    <h2 className="hm-h2">{ddos.title}</h2>
                    <p className="hm-lead">{ddos.subtitle}</p>
                  </div>
                  <div className="hm-ddos-art">
                    <img
                      src={ddos.badgeImageUrl || securityShieldPng}
                      width="300"
                      height="300"
                      alt=""
                      loading="lazy"
                    />
                  </div>
                </div>
              </section>
              <div className="hm-fade hm-fade--to-dark" aria-hidden="true" />
              <section className="hm-diagram">
                <figure className="hm-in">
                  <img
                    src={ddos.diagramImageUrl || ddosDiagramPng}
                    width="1024"
                    height="576"
                    alt="DDoS mitigation shield blocking flood attacks"
                    loading="lazy"
                  />
                </figure>
              </section>
            </>
          )}

          {/* 7. CTA */}
          {cta.enabled && (
            <section className="hm-cta" id="cta">
              <div className="hm-in hm-two">
                <h2 className="hm-h2 hm-cta-h">{cta.title}</h2>
                <div className="hm-cta-b">
                  <p className="hm-cta-sub">{cta.summaryTitle}</p>
                  <ul className="hm-list">
                    {cta.checklist.map((item, idx) => (
                      <li key={idx}>
                        <span className="hm-list-ic">
                          <ChecklistIcon index={idx} />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <a className="hm-btn hm-btn--light" href={cta.ctaUrl}>
                    {cta.ctaLabel}
                    <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </a>
                  {cta.secondaryText && (
                    <p className="hm-plus">
                      {cta.secondaryText}{' '}
                      <a href={cta.secondaryLinkUrl}>
                        {cta.secondaryLinkLabel}{' '}
                        <svg className="fa lu" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12h14" />
                          <path d="m12 5 7 7-7 7" />
                        </svg>
                      </a>
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Optional Contact Form */}
          {contact.enabled && (
            <section id="contact" className="hm-cta" style={{ paddingTop: 40, borderTop: '1px solid var(--wh-line)' }}>
              <div className="hm-in hm-two">
                <div>
                  <h2 className="hm-h2">{contact.title}</h2>
                  <p className="hm-lead" style={{ color: 'var(--wh-text-2)', marginTop: 12 }}>
                    {contact.subtitle}
                  </p>
                </div>
                <form onSubmit={handleContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                    style={{
                      background: 'var(--hm-surface)',
                      border: '1px solid var(--hm-line)',
                      borderRadius: 10,
                      padding: '12px 16px',
                      color: '#fff',
                    }}
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email address"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                    style={{
                      background: 'var(--hm-surface)',
                      border: '1px solid var(--hm-line)',
                      borderRadius: 10,
                      padding: '12px 16px',
                      color: '#fff',
                    }}
                  />
                  <textarea
                    required
                    rows={4}
                    placeholder="How can we help?"
                    value={contactForm.message}
                    onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                    style={{
                      background: 'var(--hm-surface)',
                      border: '1px solid var(--hm-line)',
                      borderRadius: 10,
                      padding: '12px 16px',
                      color: '#fff',
                      resize: 'vertical',
                    }}
                  />
                  <button
                    type="submit"
                    disabled={contactStatus === 'sending'}
                    className="hm-btn hm-btn--light"
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {contactStatus === 'sending' ? 'Sending...' : 'Send Message'}
                  </button>
                  {contactFeedback && (
                    <p style={{ fontSize: 14, color: contactStatus === 'error' ? '#f87171' : '#86efac' }}>
                      {contactFeedback}
                    </p>
                  )}
                </form>
              </div>
            </section>
          )}
        </div>
      </main>

      <footer className="ft" id="colophon">
        <div className="ft-in">
          <div className="ft-biz">
            <p className="ft-name">{footer.copyright}</p>
            {brand.tagline && <p>{brand.tagline}</p>}
            {footer.companyLine1 && <p>{footer.companyLine1}</p>}
            {footer.companyLine2 && <p>{footer.companyLine2}</p>}
          </div>
          <nav className="ft-links" aria-label="Footer links">
            <a href="#top">Free Server</a>
            <a href="#specs">Server Specs</a>
            <a href="#ddos">DDoS Protection</a>
            <a href="#why">About</a>
            <a href="#cta">Get Started</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}
