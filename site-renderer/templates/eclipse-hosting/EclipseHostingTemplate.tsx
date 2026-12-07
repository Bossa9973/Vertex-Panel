import React, { useEffect, useMemo, useRef, useState } from 'react'
import { SiteRuntimePayload, sanitizeHexColor, sanitizeSafeUrl } from '../shared/types'
import { WORLD_MAP_DOTS } from './worldMapDots'
import {
  AmdCpuIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightSmallIcon,
  CloseIcon,
  CtaLightningSvg,
  DiscordIcon,
  DomainFolderTabSvg,
  EmailIcon,
  FaqChevronIcon,
  FaqFolderTabSvg,
  FlagIcon,
  GamesBarsSvg,
  GitHubIcon,
  IntelCpuIcon,
  LocationHeaderLinesSvg,
  MenuIcon,
  MobileDividerLine,
  PaletteIcon,
  QuoteIcon,
  RedCloseIcon,
  RefreshConnectionsIcon,
  SearchIcon,
  StarDecorIcon,
  StarRatingIcon,
  SunIcon,
  TwitterIcon,
  VerticalSideGlowLine,
} from './eclipseIcons'

import yourhostLogoSvg from './assets/yourhost-logo.svg'
import hytaleHeroImg from './assets/hytale-hero.webp'
import globeImg from './assets/globe.png'

import hetznerImg from './assets/hetzner.png'
import intelImg from './assets/intel.png'
import neoprotectImg from './assets/neoprotect.png'
import pterodactylImg from './assets/pterodactyl.png'
import samsungImg from './assets/samsung.png'

import minecraftImg from './assets/minecraft.jpg'
import rustImg from './assets/rust.jpg'
import arkImg from './assets/ark-banners.webp'
import hytaleCardImg from './assets/hytale.png'
import csgoImg from './assets/csgo.jpg'
import gmodImg from './assets/gmod-banner.webp'

import panelSvg from './assets/panel.svg'
import ddosSvg from './assets/ddos.svg'
import performanceSvg from './assets/performance.svg'
import supportSvg from './assets/support.svg'
import secureSvg from './assets/secure.svg'
import networkSvg from './assets/network.svg'

import apexSvg from './assets/Apex.svg'
import bisectSvg from './assets/Bisect.svg'
import shockbyteImg from './assets/shockbyte.png'

import blog1Img from './assets/blog-1.webp'
import blog2Img from './assets/blog-2.webp'
import blog3Img from './assets/blog-3.webp'

import flagUsSvg from './assets/us.svg'
import flagFrSvg from './assets/fr.svg'

interface Props {
  runtime: SiteRuntimePayload
}

interface PresetPalette {
  id: string
  swatch: string
  foreground: string
  mainColor: string
  textMainColor: string
  svgColor: string
  svgGradient: string
  svgGradientSecondary: string
}

const PRESET_MAP: Record<string, PresetPalette> = {
  default: {
    id: 'default',
    swatch: '#ffffff',
    foreground: '#ffffff',
    mainColor: '#ffffff',
    textMainColor: '#000000',
    svgColor: '#ffffff',
    svgGradient: 'rgba(148, 148, 148, 0.137)',
    svgGradientSecondary: 'rgba(255, 255, 255, 0.39)',
  },
  cyan: {
    id: 'cyan',
    swatch: '#137992',
    foreground: '#00d9ff',
    mainColor: '#137992',
    textMainColor: '#ffffff',
    svgColor: '#2cd5ff',
    svgGradient: 'rgba(26, 141, 170, 0.137)',
    svgGradientSecondary: 'rgba(14, 167, 167, 0.39)',
  },
  amber: {
    id: 'amber',
    swatch: '#925713',
    foreground: '#ff9100',
    mainColor: '#925713',
    textMainColor: '#ffffff',
    svgColor: '#ff9d2c',
    svgGradient: 'rgba(170, 112, 26, 0.137)',
    svgGradientSecondary: 'rgba(167, 131, 14, 0.39)',
  },
  violet: {
    id: 'violet',
    swatch: '#7c3aed',
    foreground: '#a855f7',
    mainColor: '#7c3aed',
    textMainColor: '#ffffff',
    svgColor: '#c084fc',
    svgGradient: 'rgba(139, 92, 246, 0.137)',
    svgGradientSecondary: 'rgba(168, 85, 247, 0.39)',
  },
  green: {
    id: 'green',
    swatch: '#16a34a',
    foreground: '#22c55e',
    mainColor: '#16a34a',
    textMainColor: '#ffffff',
    svgColor: '#4ade80',
    svgGradient: 'rgba(34, 197, 94, 0.137)',
    svgGradientSecondary: 'rgba(74, 222, 128, 0.39)',
  },
  red: {
    id: 'red',
    swatch: '#dc2626',
    foreground: '#ef4444',
    mainColor: '#dc2626',
    textMainColor: '#ffffff',
    svgColor: '#f87171',
    svgGradient: 'rgba(220, 38, 38, 0.137)',
    svgGradientSecondary: 'rgba(248, 113, 113, 0.39)',
  },
  pink: {
    id: 'pink',
    swatch: '#db2777',
    foreground: '#ec4899',
    mainColor: '#db2777',
    textMainColor: '#ffffff',
    svgColor: '#f472b6',
    svgGradient: 'rgba(219, 39, 119, 0.137)',
    svgGradientSecondary: 'rgba(244, 114, 182, 0.39)',
  },
  teal: {
    id: 'teal',
    swatch: '#0d9488',
    foreground: '#14b8a6',
    mainColor: '#0d9488',
    textMainColor: '#ffffff',
    svgColor: '#2dd4bf',
    svgGradient: 'rgba(13, 148, 136, 0.137)',
    svgGradientSecondary: 'rgba(45, 212, 191, 0.39)',
  },
}

const FEATURE_ICONS: Record<string, string> = {
  panel: panelSvg,
  ddos: ddosSvg,
  performance: performanceSvg,
  support: supportSvg,
  secure: secureSvg,
  network: networkSvg,
}

const PARTNER_LOGOS = [
  { name: 'Hetzner', src: hetznerImg },
  { name: 'Intel', src: intelImg },
  { name: 'NeoProtect', src: neoprotectImg },
  { name: 'Pterodactyl', src: pterodactylImg },
  { name: 'Samsung', src: samsungImg },
]

const GAME_IMAGE_FALLBACKS = [
  minecraftImg,
  rustImg,
  arkImg,
  hytaleCardImg,
  csgoImg,
  gmodImg,
]

const BLOG_IMAGE_FALLBACKS = [blog1Img, blog2Img, blog3Img]

const COMPETITOR_LOGO_FALLBACKS = [
  yourhostLogoSvg,
  apexSvg,
  bisectSvg,
  shockbyteImg,
]

const LOCATION_COORDS: Record<string, { left: number; top: number; delay: number; duration: number }> = {
  de: { left: 45, top: 27.5, delay: 0, duration: 4.46 },
  us: { left: 21.6, top: 31.6, delay: 100, duration: 4.64 },
  sg: { left: 57.5, top: 46.6, delay: 200, duration: 4.72 },
  au: { left: 68.3, top: 60, delay: 300, duration: 3.58 },
}

const HIGHLIGHT_STARS = [
  'absolute -top-3 -left-3 w-6 h-6 tpl-eclipse-svg-color opacity-70 -rotate-[15deg]',
  'absolute top-2 left-4 w-4 h-4 tpl-eclipse-svg-color opacity-70 rotate-[10deg]',
  'absolute top-6 -left-1 w-3 h-3 tpl-eclipse-svg-color opacity-70 -rotate-[25deg]',
  'absolute -top-2 -right-2 w-5 h-5 tpl-eclipse-svg-color opacity-70 rotate-[20deg]',
  'absolute top-4 right-3 w-3 h-3 tpl-eclipse-svg-color opacity-70 -rotate-[10deg]',
  'absolute -bottom-2 -left-2 w-5 h-5 tpl-eclipse-svg-color opacity-70 rotate-[15deg]',
  'absolute bottom-4 left-3 w-3 h-3 tpl-eclipse-svg-color opacity-70 -rotate-[20deg]',
  'absolute -bottom-3 -right-3 w-7 h-7 tpl-eclipse-svg-color opacity-70 -rotate-[12deg]',
  'absolute bottom-3 right-5 w-4 h-4 tpl-eclipse-svg-color opacity-70 rotate-[25deg]',
  'absolute bottom-6 -right-1 w-3 h-3 tpl-eclipse-svg-color opacity-70 rotate-[5deg]',
]

const INITIAL_COUNTDOWN = 14 * 3600 + 44 * 60 + 34

function resolveAsset(userUrl: unknown, fallback: string): string {
  const safe = sanitizeSafeUrl(userUrl, false)
  return safe !== '#' ? safe : fallback
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16) || 19
  const g = parseInt(clean.slice(2, 4), 16) || 121
  const b = parseInt(clean.slice(4, 6), 16) || 146
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function splitHeadline(headline: string): [string, string] {
  const idx = headline.indexOf('No interruptions')
  if (idx > 0) {
    return [headline.slice(0, idx).trim(), headline.slice(idx).trim()]
  }
  const mid = Math.ceil(headline.length / 2)
  const space = headline.indexOf(' ', Math.max(0, mid - 6))
  if (headline.length > 24 && space > 0) {
    return [headline.slice(0, space), headline.slice(space + 1)]
  }
  return [headline, '']
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export const EclipseHostingTemplate: React.FC<Props> = ({ runtime }) => {
  const cfg = runtime.config || {}
  const brand = cfg.brand || {}
  const themeCfg = cfg.theme || {}
  const coupon = cfg.coupon || {}
  const nav = cfg.nav || {}
  const hero = cfg.hero || {}
  const gamesSection = cfg.gamesSection || {}
  const games: any[] = Array.isArray(cfg.games) ? cfg.games : []
  const comparisonSection = cfg.comparisonSection || {}
  const competitors: any[] = Array.isArray(cfg.competitors) ? cfg.competitors : []
  const domainSection = cfg.domainSection || {}
  const locationsSection = cfg.locationsSection || {}
  const locations: any[] = Array.isArray(cfg.locations) ? cfg.locations : []
  const featuresSection = cfg.featuresSection || {}
  const features: any[] = Array.isArray(cfg.features) ? cfg.features : []
  const reviewsSection = cfg.reviewsSection || {}
  const reviews: any[] = Array.isArray(cfg.reviews) ? cfg.reviews : []
  const blogSection = cfg.blogSection || {}
  const blogPosts: any[] = Array.isArray(cfg.blogPosts) ? cfg.blogPosts : []
  const ctaBand = cfg.ctaBand || {}
  const faqsSection = cfg.faqsSection || {}
  const faqs: any[] = Array.isArray(cfg.faqs) ? cfg.faqs : []
  const contact = cfg.contact || {}
  const footer = cfg.footer || {}

  // Theme & Preset State (synced from config, locally toggleable by visitor)
  const [localMode, setLocalMode] = useState<'dark' | 'light'>(
    themeCfg.mode === 'light' ? 'light' : 'dark',
  )
  const [localPreset, setLocalPreset] = useState<string>(
    typeof themeCfg.preset === 'string' ? themeCfg.preset : 'default',
  )
  useEffect(() => {
    setLocalMode(themeCfg.mode === 'light' ? 'light' : 'dark')
  }, [themeCfg.mode])
  useEffect(() => {
    setLocalPreset(typeof themeCfg.preset === 'string' ? themeCfg.preset : 'default')
  }, [themeCfg.preset])

  const isLight = localMode === 'light'
  const customHex = sanitizeHexColor(themeCfg.accentColor, '#137992')

  const rootVars = useMemo(() => {
    let palette = PRESET_MAP[localPreset]
    if (localPreset === 'custom') {
      palette = {
        id: 'custom',
        swatch: customHex,
        foreground: customHex,
        mainColor: customHex,
        textMainColor: '#ffffff',
        svgColor: customHex,
        svgGradient: hexToRgba(customHex, 0.14),
        svgGradientSecondary: hexToRgba(customHex, 0.39),
      }
    } else if (!palette) {
      palette = PRESET_MAP.default
    }

    const useLightDefaults = isLight && palette.id === 'default'
    return {
      '--tpl-eclipse-bg': isLight ? '#ffffff' : '#111111',
      '--tpl-eclipse-fg': useLightDefaults ? '#0a0a0a' : palette.foreground,
      '--tpl-eclipse-text': isLight ? '#0a0a0a' : '#ffffff',
      '--tpl-eclipse-text-sec': isLight ? 'rgba(10,10,10,0.8)' : 'rgba(255,255,255,0.8)',
      '--tpl-eclipse-text-muted': isLight ? 'rgba(10,10,10,0.6)' : 'rgba(255,255,255,0.6)',
      '--tpl-eclipse-border': isLight ? 'rgba(10,10,10,0.16)' : 'rgba(255,255,255,0.18)',
      '--tpl-eclipse-surface': isLight ? 'rgba(10,10,10,0.04)' : 'rgba(255,255,255,0.05)',
      '--tpl-eclipse-surface-hi': isLight ? 'rgba(10,10,10,0.08)' : 'rgba(255,255,255,0.10)',
      '--tpl-eclipse-main': useLightDefaults ? '#101010' : palette.mainColor,
      '--tpl-eclipse-text-main': useLightDefaults ? '#f4f4f4' : palette.textMainColor,
      '--tpl-eclipse-svg': useLightDefaults ? '#1b1b1b' : palette.svgColor,
      '--tpl-eclipse-svg-grad': useLightDefaults ? 'rgba(231,231,231,0.1)' : palette.svgGradient,
      '--tpl-eclipse-svg-grad-sec': useLightDefaults ? 'rgba(48,48,48,0.64)' : palette.svgGradientSecondary,
      '--tpl-eclipse-faq-overlay': isLight ? 'rgba(88,88,88,0.04)' : 'rgba(255,255,255,0.13)',
      '--tpl-eclipse-icon-filter': isLight ? 'brightness(0)' : 'brightness(1)',
    } as React.CSSProperties
  }, [isLight, localPreset, customHex])

  // Interactive States
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [couponCopied, setCouponCopied] = useState(false)
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP'>('USD')
  const [language, setLanguage] = useState<'EN' | 'FR'>('EN')
  const [currencyOpen, setCurrencyOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  const [domainInput, setDomainInput] = useState('')
  const [domainStatus, setDomainStatus] = useState<string | null>(null)

  const [gameSearch, setGameSearch] = useState('')
  const [hoveredGameIdx, setHoveredGameIdx] = useState<number | null>(null)

  const [selectedLocIdx, setSelectedLocIdx] = useState<number | null>(null)
  const [isRefreshingPings, setIsRefreshingPings] = useState(false)
  const [pingSeed, setPingSeed] = useState(0)

  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(null)

  const [activeReview, setActiveReview] = useState(2)
  const [reviewsPaused, setReviewsPaused] = useState(false)

  const [blogCategory, setBlogCategory] = useState<'All' | 'Guides' | 'Security' | 'Updates'>('All')

  const [countdown, setCountdown] = useState(INITIAL_COUNTDOWN)

  const quoteOptions = useMemo(() => {
    const base = [
      footer.quote || 'Reimagine how the world plays.',
      'Built with performance in mind.',
      'Power your gaming dreams.',
      'Zero lag. Pure gameplay.',
    ]
    return Array.from(new Set(base.filter(Boolean)))
  }, [footer.quote])
  const [quoteIdx, setQuoteIdx] = useState(0)
  const [quoteFading, setQuoteFading] = useState(false)

  const [showScrollTop, setShowScrollTop] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)

  // Contact form state
  const [formState, setFormState] = useState({ name: '', email: '', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitNotice, setSubmitNotice] = useState<{ ok: boolean; text: string } | null>(null)

  // Outside click closes dropdowns
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setCurrencyOpen(false)
        setLangOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  // Auto-advance testimonials every 4s
  useEffect(() => {
    if (reviewsPaused || reviews.length <= 1) return
    const timer = window.setInterval(() => {
      setActiveReview((prev) => (prev + 1) % reviews.length)
    }, 4000)
    return () => window.clearInterval(timer)
  }, [reviewsPaused, reviews.length])

  // Countdown timer
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 24 * 3600 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Scroll-to-top listener (live site only)
  useEffect(() => {
    if (runtime.previewMode) return
    const onScroll = () => setShowScrollTop(window.scrollY > 300)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [runtime.previewMode])

  const handleCopyCoupon = () => {
    const code = String(coupon.code || 'WELCOME10')
    try {
      navigator.clipboard?.writeText(code)
    } catch {
      // ignore
    }
    setCouponCopied(true)
    window.setTimeout(() => setCouponCopied(false), 2000)
  }

  const handleTldClick = (tld: string) => {
    const trimmed = domainInput.trim()
    if (!trimmed) {
      setDomainInput(`myserver${tld}`)
    } else {
      const stripped = trimmed.replace(/\.[a-z0-9-]+$/i, '')
      setDomainInput(`${stripped}${tld}`)
    }
    setDomainStatus(null)
  }

  const handleDomainSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const val = domainInput.trim()
    if (!val) return
    const normalized = val.includes('.') ? val : `${val}.com`
    setDomainInput(normalized)
    setDomainStatus(`${normalized} is available for registration.`)
  }

  const handleRefreshConnections = () => {
    if (isRefreshingPings) return
    setIsRefreshingPings(true)
    window.setTimeout(() => {
      setPingSeed((s) => s + 1)
      setIsRefreshingPings(false)
    }, 650)
  }

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (runtime.previewMode) {
      setSubmitNotice({
        ok: true,
        text: 'Preview mode: live visitors will submit directly via Cloudflare Worker + Turnstile.',
      })
      return
    }
    setSubmitting(true)
    setSubmitNotice(null)
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formState.name,
          email: formState.email,
          message: formState.message,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      if (!res.ok) {
        setSubmitNotice({ ok: false, text: data.error || 'Submission failed. Please try again.' })
      } else {
        setSubmitNotice({ ok: true, text: data.message || 'Message sent successfully.' })
        setFormState({ name: '', email: '', message: '' })
      }
    } catch {
      setSubmitNotice({ ok: false, text: 'Network error while sending your message.' })
    } finally {
      setSubmitting(false)
    }
  }

  const filteredGames = games.filter((g) => {
    const q = gameSearch.trim().toLowerCase()
    if (!q) return true
    return (
      String(g.name || '').toLowerCase().includes(q) ||
      String(g.description || '').toLowerCase().includes(q) ||
      String(g.category || '').toLowerCase().includes(q)
    )
  })

  const filteredBlog = blogPosts.filter((p) => {
    if (blogCategory === 'All') return true
    return p.category === blogCategory
  })

  const [headlineLine1, headlineLine2] = splitHeadline(
    String(hero.headline || 'Build it, Host it. No interruptions.'),
  )

  const currencySymbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$'
  const logoSrc = resolveAsset(brand.logoUrl, yourhostLogoSvg)
  const spotlightImgSrc = resolveAsset(hero.spotlightImageUrl, hytaleHeroImg)
  const tlds: string[] = Array.isArray(domainSection.tlds)
    ? domainSection.tlds
    : ['.com', '.net', '.org', '.io', '.gg', '.dev']

  const days = Math.floor(countdown / 86400)
  const hrs = Math.floor((countdown % 86400) / 3600)
  const mins = Math.floor((countdown % 3600) / 60)
  const secs = countdown % 60

  const selectedLoc = selectedLocIdx !== null ? locations[selectedLocIdx] : null

  const reviewIndices = useMemo(() => {
    if (reviews.length === 0) return []
    if (reviews.length === 1) return [0]
    if (reviews.length === 2) return [activeReview % 2, (activeReview + 1) % 2]
    const prev = (activeReview - 1 + reviews.length) % reviews.length
    const next = (activeReview + 1) % reviews.length
    return [prev, activeReview, next]
  }, [activeReview, reviews.length])

  return (
    <div
      className="tpl-eclipse-root min-h-screen w-full antialiased overflow-x-hidden transition-colors duration-300"
      style={{
        ...rootVars,
        backgroundColor: 'var(--tpl-eclipse-bg)',
        color: 'var(--tpl-eclipse-text)',
        fontFamily: "'Montserrat', ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap');
        .tpl-eclipse-root *, .tpl-eclipse-root *::before, .tpl-eclipse-root *::after { box-sizing: border-box; }
        .tpl-eclipse-main-bg { background-color: var(--tpl-eclipse-main); }
        .tpl-eclipse-main-text { color: var(--tpl-eclipse-text-main); }
        .tpl-eclipse-text2-main { color: var(--tpl-eclipse-main); }
        .tpl-eclipse-text-primary { color: var(--tpl-eclipse-text); }
        .tpl-eclipse-text-secondary { color: var(--tpl-eclipse-text-sec); }
        .tpl-eclipse-text-muted { color: var(--tpl-eclipse-text-muted); }
        .tpl-eclipse-svg-color { color: var(--tpl-eclipse-svg); }
        .tpl-eclipse-svg-sides { stop-color: var(--tpl-eclipse-svg); }
        .tpl-eclipse-svg-grad-sec { background: var(--tpl-eclipse-svg-grad-sec); }
        .tpl-eclipse-faq-overlay { background-color: var(--tpl-eclipse-faq-overlay); }
        .tpl-eclipse-icon-adaptive { filter: var(--tpl-eclipse-icon-filter); }
        .tpl-eclipse-surface { background-color: var(--tpl-eclipse-surface); }
        .tpl-eclipse-surface-hi { background-color: var(--tpl-eclipse-surface-hi); }
        .tpl-eclipse-border { border-color: var(--tpl-eclipse-border); }
        .tpl-eclipse-gradient-heading {
          background-image: linear-gradient(to bottom, var(--tpl-eclipse-text), var(--tpl-eclipse-text-muted));
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .tpl-eclipse-rfm-container {
          overflow-x: hidden;
          display: flex;
          flex-direction: row;
          position: relative;
          width: 100%;
        }
        .tpl-eclipse-rfm-container:hover .tpl-eclipse-rfm-track {
          animation-play-state: paused;
        }
        .tpl-eclipse-rfm-overlay {
          position: absolute;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 2;
        }
        .tpl-eclipse-rfm-overlay::before,
        .tpl-eclipse-rfm-overlay::after {
          content: "";
          position: absolute;
          top: 0;
          height: 100%;
          width: 50px;
          background: linear-gradient(to right, var(--tpl-eclipse-bg), transparent);
          pointer-events: none;
        }
        .tpl-eclipse-rfm-overlay::before { left: 0; }
        .tpl-eclipse-rfm-overlay::after { right: 0; transform: rotateZ(180deg); }
        .tpl-eclipse-rfm-track {
          flex: 0 0 auto;
          min-width: 100%;
          z-index: 1;
          display: flex;
          flex-direction: row;
          align-items: center;
          animation: tpl-eclipse-scroll 20s linear infinite;
        }
        @keyframes tpl-eclipse-scroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-100%); }
        }
        @keyframes tpl-eclipse-fadeIn {
          0% { opacity: 0; transform: translateY(20px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes tpl-eclipse-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }
        .tpl-eclipse-bounce {
          animation: tpl-eclipse-bounce ease-in-out infinite;
        }
      `}</style>

      <main>
        <div className="max-w-7xl mx-auto px-4 md:px-2 lg:px-2">
          {/* 1. Promo Banner */}
          {coupon.enabled !== false && !bannerDismissed && (
            <div className="p-2">
              <div
                className="relative rounded-3xl w-full"
                style={{
                  background: isLight
                    ? 'linear-gradient(to right, rgba(10,10,10,0.04) 0%, rgba(10,10,10,0.08) 50%, rgba(10,10,10,0.04) 100%)'
                    : 'linear-gradient(to right, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.10) 50%, rgba(255,255,255,0.05) 100%)',
                }}
              >
                <div className="flex items-center justify-center gap-2 md:gap-3 py-2.5 px-4">
                  <div className="flex items-center gap-2 text-xs md:text-sm">
                    <span className="tpl-eclipse-text-secondary">
                      {coupon.text || 'Get 10% off now using coupon code'}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCoupon}
                      className="px-2.5 py-1 tpl-eclipse-surface-hi tpl-eclipse-text-primary font-semibold text-xs md:text-sm rounded-2xl hover:opacity-90 transition-all duration-200 cursor-pointer"
                    >
                      {couponCopied ? 'Copied!' : coupon.code || 'WELCOME10'}
                    </button>
                  </div>
                  {coupon.dismissible !== false && (
                    <button
                      type="button"
                      onClick={() => setBannerDismissed(true)}
                      aria-label="Dismiss promotional banner"
                      className="absolute right-2 md:right-4 p-1 tpl-eclipse-text-muted hover:opacity-100 transition-colors cursor-pointer"
                    >
                      <CloseIcon width={16} height={16} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. Navbar */}
          <header ref={navRef} className="w-full">
            <nav className="relative flex items-center justify-between px-4 md:px-8 lg:px-16 py-4">
              <div className="flex items-center">
                <a href="#top" className="inline-flex items-center gap-2">
                  <img
                    src={logoSrc}
                    alt={brand.name || 'YourHost Logo'}
                    width={32}
                    height={32}
                    className="w-8 h-8 object-contain rounded"
                  />
                </a>
              </div>

              <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
                <a href="#comparison" className="tpl-eclipse-text-secondary text-sm font-medium hover:opacity-100 transition-colors">
                  Dedicated Server
                </a>
                <a href="#games" className="tpl-eclipse-text-secondary text-sm font-medium hover:opacity-100 transition-colors">
                  Games
                </a>
                <a href="#features" className="tpl-eclipse-text-secondary text-sm font-medium hover:opacity-100 transition-colors">
                  Shared Servers
                </a>
              </div>

              {/* Desktop Right Controls */}
              <div className="hidden md:flex items-center gap-4">
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Select currency"
                    onClick={() => {
                      setCurrencyOpen((o) => !o)
                      setLangOpen(false)
                    }}
                    className="flex items-center gap-2 py-2 text-base font-medium tpl-eclipse-text-secondary hover:opacity-100 transition-colors rounded-3xl cursor-pointer"
                  >
                    <span>{currencySymbol}</span>
                    <ChevronDownIcon className={`w-3 h-3 transition-transform duration-200 ${currencyOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {currencyOpen && (
                    <div
                      className="absolute right-0 mt-2 w-28 rounded-3xl backdrop-blur-lg border tpl-eclipse-border z-50 p-2 space-y-1"
                      style={{ backgroundColor: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(24,24,24,0.92)' }}
                    >
                      {([
                        { code: 'USD', sym: '$' },
                        { code: 'EUR', sym: '€' },
                        { code: 'GBP', sym: '£' },
                      ] as const).map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setCurrency(c.code)
                            setCurrencyOpen(false)
                          }}
                          className={`w-full flex items-center rounded-3xl gap-3 px-3 py-2 text-sm transition-colors cursor-pointer ${
                            currency === c.code
                              ? 'tpl-eclipse-surface-hi tpl-eclipse-text-primary'
                              : 'tpl-eclipse-text-secondary hover:opacity-100'
                          }`}
                        >
                          <span className="font-semibold w-4">{c.sym}</span>
                          <span>{c.code}</span>
                          {currency === c.code && <CheckIcon className="w-4 h-4 ml-auto" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative">
                  <button
                    type="button"
                    aria-label="Select language"
                    onClick={() => {
                      setLangOpen((o) => !o)
                      setCurrencyOpen(false)
                    }}
                    className="flex items-center gap-2 px-3 py-2 text-sm font-medium tpl-eclipse-text-secondary tpl-eclipse-surface backdrop-blur-xl rounded-3xl border tpl-eclipse-border cursor-pointer"
                  >
                    <img
                      src={language === 'FR' ? flagFrSvg : flagUsSvg}
                      alt=""
                      className="w-5 h-5 inline-block align-middle rounded-[2px]"
                    />
                    <span className="hidden sm:inline text-xs">{language}</span>
                    <ChevronDownIcon className={`w-3 h-3 transition-transform duration-200 ${langOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {langOpen && (
                    <div
                      className="absolute right-0 mt-2 w-36 rounded-3xl backdrop-blur-lg border tpl-eclipse-border z-50 p-2 space-y-1"
                      style={{ backgroundColor: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(24,24,24,0.92)' }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setLanguage('EN')
                          setLangOpen(false)
                        }}
                        className={`w-full flex items-center rounded-3xl gap-2.5 px-3 py-2 text-sm cursor-pointer ${
                          language === 'EN' ? 'tpl-eclipse-surface-hi tpl-eclipse-text-primary' : 'tpl-eclipse-text-secondary'
                        }`}
                      >
                        <img src={flagUsSvg} alt="" className="w-5 h-5" />
                        <span>English</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLanguage('FR')
                          setLangOpen(false)
                        }}
                        className={`w-full flex items-center rounded-3xl gap-2.5 px-3 py-2 text-sm cursor-pointer ${
                          language === 'FR' ? 'tpl-eclipse-surface-hi tpl-eclipse-text-primary' : 'tpl-eclipse-text-secondary'
                        }`}
                      >
                        <img src={flagFrSvg} alt="" className="w-5 h-5" />
                        <span>Français</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setLocalMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                  aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
                  className="tpl-eclipse-text-secondary hover:opacity-100 transition-colors cursor-pointer"
                >
                  <SunIcon />
                </button>

                <a href={sanitizeSafeUrl(nav.ctaUrl || '#games')}>
                  <button
                    type="button"
                    className="px-6 py-2.5 font-medium text-sm transition-colors tpl-eclipse-main-bg tpl-eclipse-main-text rounded-full cursor-pointer"
                  >
                    {nav.ctaLabel || 'Get Started'}
                  </button>
                </a>
              </div>

              {/* Mobile Right Controls */}
              <div className="flex md:hidden items-center gap-3">
                <button
                  type="button"
                  onClick={() => setLocalMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                  aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
                  className="tpl-eclipse-text-secondary cursor-pointer"
                >
                  <SunIcon />
                </button>
                <button
                  type="button"
                  aria-label="Toggle menu"
                  onClick={() => setMobileMenuOpen((o) => !o)}
                  className="p-2 tpl-eclipse-text-secondary cursor-pointer"
                >
                  <MenuIcon />
                </button>
              </div>
            </nav>

            <div
              className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
                mobileMenuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="px-4 pb-6 pt-2 flex flex-col gap-4">
                <MobileDividerLine idSuffix="top" className="w-full" />
                <a href="#comparison" onClick={() => setMobileMenuOpen(false)} className="tpl-eclipse-text-secondary text-sm font-medium py-2">
                  Dedicated Server
                </a>
                <a href="#games" onClick={() => setMobileMenuOpen(false)} className="tpl-eclipse-text-secondary text-sm font-medium py-2">
                  Games
                </a>
                <a href="#features" onClick={() => setMobileMenuOpen(false)} className="tpl-eclipse-text-secondary text-sm font-medium py-2">
                  Shared Servers
                </a>
                <div className="pt-4 mb-4">
                  <MobileDividerLine idSuffix="bot" className="w-full" />
                  <a href={sanitizeSafeUrl(nav.ctaUrl || '#games')}>
                    <button
                      type="button"
                      className="px-6 py-2.5 font-medium text-sm tpl-eclipse-main-bg tpl-eclipse-main-text rounded-full mt-4 w-full justify-center cursor-pointer"
                    >
                      {nav.ctaLabel || 'Get Started'}
                    </button>
                  </a>
                </div>
              </div>
            </div>
          </header>

          {/* 3. Hero Section */}
          <section id="top" className="relative flex items-center justify-center mt-8 md:mt-16">
            <div className="hidden md:block absolute right-0 opacity-50 top-1/2 z-20 -translate-y-1/2 pointer-events-none">
              <VerticalSideGlowLine side="r" />
            </div>
            <div className="hidden md:block absolute left-0 opacity-30 top-1/2 z-20 -translate-y-1/2 pointer-events-none">
              <VerticalSideGlowLine side="l" />
            </div>

            <div
              className="absolute opacity-5 inset-0 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, var(--tpl-eclipse-fg) 1px, transparent 1px), linear-gradient(to bottom, var(--tpl-eclipse-fg) 1px, transparent 1px)',
                backgroundSize: '60px 60px',
                maskImage: 'radial-gradient(80% 70%, black 20%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(80% 70%, black 20%, transparent 100%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: 'radial-gradient(ellipse at center, var(--tpl-eclipse-svg-grad) 0%, transparent 70%)',
                zIndex: 0,
              }}
            />

            <div className="relative z-10 text-center max-w-4xl px-4">
              {hero.spotlightEnabled !== false && (
                <div className="hidden md:block mb-8 md:mb-16 relative">
                  <img src={spotlightImgSrc} alt={hero.spotlightTitle || 'Spotlight'} className="w-full h-auto" />
                  <div className="absolute inset-0 mt-6 md:mt-[52px] flex items-center justify-center">
                    <div className="flex flex-col md:flex-row items-center gap-2 md:gap-6">
                      <span className="text-white text-xs md:text-lg font-bold">
                        {hero.spotlightTitle || 'VIEW HYTALE SERVERS'}
                      </span>
                      <a href={sanitizeSafeUrl(hero.spotlightCtaUrl || '#games')}>
                        <button
                          type="button"
                          className="px-3 py-1.5 md:px-4 md:py-2 bg-white text-black text-xs md:text-base font-semibold rounded-xl md:rounded-2xl transition hover:opacity-90 cursor-pointer"
                        >
                          {hero.spotlightCtaLabel || 'Learn More'}
                        </button>
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <h1 className="text-4xl sm:text-5xl md:text-7xl font-medium tracking-tight mb-4 md:mb-6 tpl-eclipse-gradient-heading leading-tight">
                {headlineLine1}
                {headlineLine2 && (
                  <>
                    <br />
                    {headlineLine2}
                  </>
                )}
              </h1>

              <p className="tpl-eclipse-text-muted text-sm md:text-lg mb-6 md:mb-10 max-w-xl mx-auto leading-relaxed px-2">
                {hero.subheadline ||
                  'High-performance game hosting built for players who demand speed, stability, and total control no lag, no limits.'}
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
                {hero.secondaryCtaLabel && (
                  <a href={sanitizeSafeUrl(hero.secondaryCtaUrl || '#comparison')}>
                    <button
                      type="button"
                      className="flex items-center gap-2 tpl-eclipse-text-secondary text-sm font-medium hover:opacity-100 transition-colors cursor-pointer"
                    >
                      {hero.secondaryCtaLabel}
                      <ChevronRightSmallIcon />
                    </button>
                  </a>
                )}

                <a href={sanitizeSafeUrl(hero.ctaUrl || '#games')} className="relative flex items-center gap-[4px] group">
                  <StarDecorIcon className="absolute -top-4 -left-3 w-5 h-5 opacity-70 -rotate-[15deg] tpl-eclipse-svg-color" />
                  <StarDecorIcon className="absolute -bottom-3 -left-2 w-4 h-4 opacity-70 rotate-[20deg] tpl-eclipse-svg-color" />
                  <StarDecorIcon className="absolute -top-3 -right-4 w-3 h-3 opacity-70 rotate-[15deg] tpl-eclipse-svg-color" />
                  <StarDecorIcon className="absolute -bottom-4 -right-3 w-5 h-5 opacity-70 -rotate-[20deg] tpl-eclipse-svg-color" />
                  <StarDecorIcon className="absolute -bottom-4 right-8 w-3 h-3 opacity-70 rotate-[25deg] tpl-eclipse-svg-color" />

                  <div
                    className="tpl-eclipse-main-bg flex items-center justify-center w-fit px-3 h-[44px]"
                    style={{ borderRadius: '39px 12px 12px 39px' }}
                  >
                    <img src={logoSrc} alt="" width={26} height={26} className="w-[26px] h-[26px] object-contain" />
                  </div>
                  <div
                    className="tpl-eclipse-main-bg tpl-eclipse-main-text font-medium text-sm px-5 h-[44px] flex items-center justify-center"
                    style={{ borderRadius: '12px 39px 39px 12px' }}
                  >
                    {hero.ctaLabel || 'Get Started'}
                  </div>
                </a>
              </div>
            </div>
          </section>

          {/* 4. Partners Marquee */}
          <section className="pt-32 max-w-3xl mx-auto overflow-hidden">
            <div className="tpl-eclipse-rfm-container">
              <div className="tpl-eclipse-rfm-overlay" />
              {[0, 1].map((track) => (
                <div key={track} className="tpl-eclipse-rfm-track" aria-hidden={track === 1 || undefined}>
                  {PARTNER_LOGOS.map((partner) => (
                    <div
                      key={`${track}-${partner.name}`}
                      className="flex-shrink-0 opacity-50 hover:opacity-100 transition-opacity w-24 h-12 flex items-center justify-center mx-8"
                    >
                      <img
                        src={partner.src}
                        alt={partner.name}
                        width={96}
                        height={40}
                        className="object-contain grayscale hover:grayscale-0 transition-all max-h-10"
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {/* 5. Domain Section */}
          {domainSection.enabled !== false && (
            <div className="mt-4 max-w-7xl mx-auto">
              <DomainFolderTabSvg className="hidden md:block mt-32" />
              <section className="relative -mt-2 bg-white text-black py-8 px-4 md:px-8 lg:px-12 overflow-hidden rounded-[30px] md:rounded-br-[30px] md:rounded-tr-[30px] md:rounded-bl-[30px] md:rounded-tl-none">
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(0,0,0,0.03) 1px, transparent 1px), linear-gradient(rgba(0,0,0,0.03) 1px, transparent 1px)',
                    backgroundSize: '60px 60px',
                    maskImage: 'radial-gradient(80% 70%, black 20%, transparent 100%)',
                    WebkitMaskImage: 'radial-gradient(80% 70%, black 20%, transparent 100%)',
                  }}
                />
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{ background: 'radial-gradient(rgba(0,141,217,0.05) 0%, transparent 60%)', zIndex: 0 }}
                />

                <div className="relative z-10 max-w-4xl">
                  <div className="text-left mb-4">
                    <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-4 bg-gradient-to-b from-black to-[#666666] bg-clip-text text-transparent">
                      {domainSection.title || 'Register Your Domain'}
                    </h2>
                    <p className="text-black/60 text-base md:text-lg max-w-xl leading-relaxed">
                      {domainSection.subtitle || 'Secure the perfect domain for your game server or community.'}
                    </p>
                  </div>

                  <form onSubmit={handleDomainSubmit} className="mb-4">
                    <div className="flex items-center gap-1 max-w-2xl">
                      <div className="flex-shrink-0 text-lg md:text-xl flex items-center justify-center w-12 h-12 backdrop-blur-xl border border-black/10 rounded-tl-3xl rounded-bl-3xl rounded-tr-[5px] rounded-br-[5px] bg-white/50">
                        <SearchIcon className="text-black/60" />
                      </div>
                      <div className="relative flex-1">
                        <input
                          value={domainInput}
                          onChange={(e) => {
                            setDomainInput(e.target.value)
                            if (domainStatus) setDomainStatus(null)
                          }}
                          placeholder="Find your perfect domain..."
                          className="w-full py-3 pl-4 pr-36 text-base border border-black/10 bg-white rounded-tr-3xl rounded-br-3xl rounded-tl-[5px] rounded-bl-[5px] focus:border-black/20 focus:outline-none transition-all duration-300 placeholder-black/40 h-12 text-black"
                          type="text"
                        />
                        <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
                          <button
                            type="submit"
                            className="px-5 py-2 bg-black text-white text-sm font-semibold rounded-full hover:bg-black/80 transition-all duration-300 cursor-pointer"
                          >
                            Search
                          </button>
                        </div>
                      </div>
                    </div>
                  </form>

                  <div className="flex justify-start">
                    <div className="inline-flex gap-2 max-w-7xl">
                      {tlds.map((tld) => (
                        <button
                          key={tld}
                          type="button"
                          onClick={() => handleTldClick(tld)}
                          className="w-fit px-4 py-2 rounded-full border border-black/5 hover:border-black/10 bg-black/[0.02] hover:bg-black/[0.04] transition-all duration-300 text-center cursor-pointer"
                        >
                          <span className="text-base font-bold text-black">{tld}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {domainStatus && (
                    <p className="mt-3 text-sm text-black/75 font-medium">{domainStatus}</p>
                  )}
                </div>

                <div className="hidden md:block absolute -bottom-20 -right-20 pointer-events-none">
                  <img src={globeImg} alt="" width={450} height={450} className="opacity-20" />
                </div>
              </section>
            </div>
          )}

          {/* 6. Games Section */}
          {gamesSection.enabled !== false && (
            <div id="games" className="relative pt-16 pb-8">
              <div className="opacity-40 mb-8 flex justify-start items-center max-w-7xl mx-auto text-center">
                <GamesBarsSvg />
              </div>
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, var(--tpl-eclipse-svg-grad) 0%, transparent 70%)',
                  zIndex: 0,
                }}
              />

              <div className="relative z-10 text-left mb-8 md:mb-12">
                <div className="mb-8">
                  <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-4 tpl-eclipse-gradient-heading">
                    {gamesSection.title || 'Hundreds of Games'}
                  </h2>
                  <p className="tpl-eclipse-text-muted text-base md:text-lg max-w-xl">
                    {gamesSection.subtitle || 'Host any game that comes to your mind here at YourHost.'}
                  </p>
                </div>

                <div className="max-w-md">
                  <div className="flex items-center gap-2">
                    <div className="flex-shrink-0 text-lg md:text-xl flex items-center justify-center w-12 h-12 backdrop-blur-xl border tpl-eclipse-border rounded-tl-3xl rounded-bl-3xl tpl-eclipse-text-muted rounded-tr-[5px] rounded-br-[5px]">
                      <SearchIcon />
                    </div>
                    <div className="flex-1 backdrop-blur-xl border tpl-eclipse-border rounded-tr-3xl rounded-br-3xl rounded-tl-[5px] rounded-bl-[5px] px-4 py-2.5 md:py-3">
                      <input
                        type="text"
                        value={gameSearch}
                        onChange={(e) => setGameSearch(e.target.value)}
                        placeholder="Search for a game"
                        className="w-full text-sm bg-transparent focus:outline-none tpl-eclipse-text-primary placeholder:opacity-60"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 max-w-7xl gap-4 mx-auto">
                {filteredGames.map((game, idx) => {
                  const isHovered = hoveredGameIdx === idx
                  const imgUrl = resolveAsset(
                    game.imageUrl,
                    GAME_IMAGE_FALLBACKS[idx % GAME_IMAGE_FALLBACKS.length],
                  )
                  return (
                    <a
                      key={`${game.name}-${idx}`}
                      href={sanitizeSafeUrl(game.ctaUrl || '#contact')}
                      className="block"
                      onMouseEnter={() => setHoveredGameIdx(idx)}
                      onMouseLeave={() => setHoveredGameIdx(null)}
                    >
                      <div className="relative cursor-pointer group h-[168px] rounded-xl overflow-hidden transition-all duration-300">
                        <div
                          className={`absolute inset-0 bg-cover bg-center transition-all duration-500 ${
                            isHovered ? 'blur-md scale-110' : 'blur-none scale-100'
                          }`}
                          style={{ backgroundImage: `url("${imgUrl}")` }}
                        />
                        <div
                          className={`absolute inset-0 bg-black transition-opacity duration-300 ${
                            isHovered ? 'opacity-70' : 'opacity-40'
                          }`}
                        />
                        <div className="relative h-full flex flex-col items-center justify-center p-4 md:p-6 text-center">
                          <h3
                            className={`text-xl md:text-2xl font-bold text-white mb-2 md:mb-3 transition-all duration-300 ${
                              isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                            }`}
                          >
                            {game.name}
                          </h3>
                          <p
                            className={`text-xs md:text-sm text-white/90 leading-relaxed transition-all duration-300 ${
                              isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                            }`}
                          >
                            {game.description || game.name}
                            {game.price ? ` · ${game.price}` : ''}
                          </p>
                        </div>
                      </div>
                    </a>
                  )
                })}
              </div>
            </div>
          )}

          {/* 7. Global Server Locations */}
          {locationsSection.enabled !== false && (
            <section className="pb-16 pt-16 relative overflow-hidden">
              <div className="max-w-7xl mx-auto relative">
                <button
                  type="button"
                  onClick={handleRefreshConnections}
                  title="Refresh all connections"
                  className="absolute right-4 top-0 z-30 p-3 rounded-full tpl-eclipse-surface backdrop-blur-sm border tpl-eclipse-border transition-all duration-300 group cursor-pointer"
                >
                  <RefreshConnectionsIcon
                    className={`tpl-eclipse-text-muted group-hover:opacity-100 transition-all ${
                      isRefreshingPings ? 'animate-spin' : ''
                    }`}
                  />
                </button>
              </div>

              <div className="mb-4 flex justify-center items-center max-w-7xl mx-auto text-center tpl-eclipse-svg-color">
                <LocationHeaderLinesSvg />
              </div>

              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, var(--tpl-eclipse-fg) 0%, transparent 70%)',
                  opacity: 0.1,
                  zIndex: 0,
                }}
              />

              <div className="text-center mb-12 relative z-10 max-w-7xl mx-auto px-4">
                <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-4 tpl-eclipse-gradient-heading">
                  {locationsSection.title || 'Global Server Locations'}
                </h2>
                <p className="tpl-eclipse-text-muted text-base md:text-lg max-w-xl mx-auto">
                  {locationsSection.subtitle ||
                    'Strategically placed servers worldwide for minimal latency and maximum performance.'}
                </p>
              </div>

              <div className="relative max-w-5xl mx-auto px-4">
                <svg
                  viewBox="0 0 150 75"
                  className="w-full h-full"
                  style={{ color: isLight ? 'rgba(10,10,10,0.2)' : 'rgba(106,114,130,0.5)' }}
                >
                  {WORLD_MAP_DOTS.map(([cx, cy], idx) => (
                    <circle key={idx} cx={cx} cy={cy} r={0.3} fill="currentColor" />
                  ))}
                </svg>

                {/* Desktop Floating Pins */}
                <div className="hidden md:block absolute inset-0 pointer-events-none">
                  {locations.map((loc, idx) => {
                    const fk = String(loc.flagKey || 'de')
                    const coords = LOCATION_COORDS[fk] || {
                      left: 25 + idx * 16,
                      top: 32 + (idx % 2) * 18,
                      delay: idx * 100,
                      duration: 4.2,
                    }
                    const isSelected = selectedLocIdx === idx
                    const pingVal = Math.max(8, Number(loc.pingLabel || 28) + ((pingSeed * 7 + idx * 3) % 9) - 4)
                    return (
                      <button
                        key={`${loc.country}-${idx}`}
                        type="button"
                        onClick={() => setSelectedLocIdx((prev) => (prev === idx ? null : idx))}
                        style={{
                          left: `${coords.left}%`,
                          top: `${coords.top}%`,
                          animationDelay: `${coords.delay}ms`,
                          animationDuration: `${coords.duration}s`,
                        }}
                        className={`px-4 py-2 rounded-full tpl-eclipse-surface-hi backdrop-blur-sm border tpl-eclipse-text-muted text-sm font-medium select-none transition-colors duration-300 ease-out z-20 flex items-center gap-2 pointer-events-auto cursor-pointer absolute tpl-eclipse-bounce ${
                          isSelected ? 'tpl-eclipse-border shadow-lg' : 'tpl-eclipse-border'
                        }`}
                      >
                        <div className="flex items-end gap-[2px] h-3">
                          {[3, 6, 9, 12].map((h, bIdx) => (
                            <div
                              key={bIdx}
                              className={`w-[3px] rounded-sm transition-all duration-300 ${
                                isRefreshingPings
                                  ? 'bg-white/20'
                                  : pingVal < 70 || bIdx < 3
                                  ? pingVal < 70
                                    ? 'bg-green-400'
                                    : 'bg-amber-400'
                                  : 'bg-white/20'
                              }`}
                              style={{ height: `${h}px` }}
                            />
                          ))}
                        </div>
                        <FlagIcon country={fk} />
                        <span>{loc.country}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Mobile Location List */}
                <div className="md:hidden space-y-2 mt-6">
                  {locations.map((loc, idx) => {
                    const fk = String(loc.flagKey || 'de')
                    const pingVal = Math.max(8, Number(loc.pingLabel || 28) + ((pingSeed * 7 + idx * 3) % 9) - 4)
                    return (
                      <button
                        key={`mob-${loc.country}-${idx}`}
                        type="button"
                        onClick={() => setSelectedLocIdx((prev) => (prev === idx ? null : idx))}
                        className="w-full px-4 py-3 rounded-xl tpl-eclipse-surface-hi border tpl-eclipse-border flex items-center justify-between text-sm tpl-eclipse-text-muted cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <FlagIcon country={fk} />
                          <span>{loc.country}</span>
                        </span>
                        <span className="text-xs font-mono">
                          {isRefreshingPings ? '---' : `${pingVal}ms`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {selectedLoc && (
                <div className="max-w-md mx-auto mt-6 px-4 relative z-20">
                  <div className="tpl-eclipse-surface backdrop-blur-md border tpl-eclipse-border rounded-xl p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <FlagIcon country={String(selectedLoc.flagKey || 'de')} />
                        <h3 className="tpl-eclipse-text-primary font-medium">
                          {selectedLoc.country} Server
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedLocIdx(null)}
                        className="p-1 rounded hover:opacity-75 transition-colors cursor-pointer"
                      >
                        <CloseIcon width={16} height={16} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="tpl-eclipse-text-muted text-xs">Latency</span>
                        <p className="tpl-eclipse-text-primary font-medium">
                          {isRefreshingPings ? 'Connecting...' : `${selectedLoc.pingLabel || '24'}ms · Online`}
                        </p>
                      </div>
                      <div>
                        <span className="tpl-eclipse-text-muted text-xs">Name</span>
                        <p className="tpl-eclipse-text-primary">{selectedLoc.name || selectedLoc.country}</p>
                      </div>
                      <div>
                        <span className="tpl-eclipse-text-muted text-xs">Code Name</span>
                        <p className="tpl-eclipse-text-primary">{selectedLoc.codeName || 'NODE-01'}</p>
                      </div>
                      <div>
                        <span className="tpl-eclipse-text-muted text-xs">IP Address</span>
                        <p className="tpl-eclipse-text-primary font-mono text-xs">{selectedLoc.ipAddress || '192.168.1.1'}</p>
                      </div>
                      <div>
                        <span className="tpl-eclipse-text-muted text-xs">CPU</span>
                        <p className="tpl-eclipse-text-primary">{selectedLoc.cpu || 'Intel Xeon E5'}</p>
                      </div>
                      <div>
                        <span className="tpl-eclipse-text-muted text-xs">RAM</span>
                        <p className="tpl-eclipse-text-primary">{selectedLoc.ram || '32GB'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 8. Features Section */}
          {featuresSection.enabled !== false && features.length > 0 && (
            <section id="features" className="relative tpl-eclipse-text-primary pb-16 px-4 md:px-8 lg:px-0">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(rgba(128,128,128,0.05) 0%, transparent 60%)',
                  zIndex: 0,
                }}
              />
              <div className="relative z-10 max-w-7xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {features.map((item, idx) => {
                    const iconSrc = FEATURE_ICONS[String(item.icon || 'panel')] || panelSvg
                    return (
                      <div
                        key={`${item.title}-${idx}`}
                        className={`group relative p-6 rounded-2xl backdrop-blur-sm transition-all duration-300 ${
                          item.highlighted
                            ? 'border-2 tpl-eclipse-border tpl-eclipse-surface'
                            : 'border tpl-eclipse-border hover:opacity-95'
                        }`}
                      >
                        {item.highlighted &&
                          HIGHLIGHT_STARS.map((cls, sIdx) => <StarDecorIcon key={sIdx} className={cls} />)}
                        <div className="flex items-start gap-4">
                          <div className="rounded-lg flex-shrink-0">
                            <img
                              src={iconSrc}
                              alt={item.title}
                              width={64}
                              height={64}
                              className="tpl-eclipse-icon-adaptive w-10 h-10 object-contain"
                            />
                          </div>
                          <div>
                            <h3 className="text-lg md:text-xl font-semibold mb-2">{item.title}</h3>
                            <p className="tpl-eclipse-text-muted text-sm leading-relaxed">{item.description}</p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-0.5 w-full tpl-eclipse-svg-grad-sec" />
            </section>
          )}

          {/* 9. Comparison Section */}
          {comparisonSection.enabled !== false && competitors.length > 0 && (
            <section id="comparison" className="relative tpl-eclipse-text-primary py-16 px-4 md:px-8 lg:px-0">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(at 50% 0%, var(--tpl-eclipse-svg-grad) 0%, transparent 60%)', zIndex: 0 }}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(at 50% 100%, var(--tpl-eclipse-svg-grad) 0%, transparent 60%)', zIndex: 0 }}
              />

              <div className="relative z-10 max-w-7xl mx-auto">
                <div className="mb-12">
                  <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-4 tpl-eclipse-gradient-heading">
                    {comparisonSection.title || 'Unmatched Speed, Incredible Value.'}
                  </h2>
                  <p className="tpl-eclipse-text-muted text-base md:text-lg leading-relaxed mb-8">
                    {comparisonSection.subtitle ||
                      'Experience powerhouse performance with our AMD Ryzen 9950X™ servers.'}
                  </p>
                </div>

                <FaqFolderTabSvg className="hidden sm:inline opacity-10" />

                <div className="hidden md:block overflow-hidden rounded-tr-2xl rounded-bl-2xl rounded-br-2xl tpl-eclipse-surface backdrop-blur-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b tpl-eclipse-border">
                          <th className="text-left p-4 font-semibold tpl-eclipse-text-primary">Provider</th>
                          <th className="text-left p-4 font-semibold tpl-eclipse-text-primary">Price</th>
                          <th className="text-left p-4 font-semibold tpl-eclipse-text-primary">Processor</th>
                          <th className="text-left p-4 font-semibold tpl-eclipse-text-primary">Storage</th>
                          <th className="text-center p-4 font-semibold tpl-eclipse-text-primary">24/7 Support</th>
                          <th className="text-center p-4 font-semibold tpl-eclipse-text-primary">DDoS Protection</th>
                        </tr>
                      </thead>
                      <tbody>
                        {competitors.map((row, idx) => {
                          const rowLogo = resolveAsset(
                            row.logoUrl,
                            COMPETITOR_LOGO_FALLBACKS[idx % COMPETITOR_LOGO_FALLBACKS.length],
                          )
                          return (
                            <tr
                              key={`${row.provider}-${idx}`}
                              className={`border-b tpl-eclipse-border transition-colors duration-200 ${
                                row.isBest ? 'tpl-eclipse-surface-hi' : ''
                              }`}
                            >
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <img src={rowLogo} alt={row.provider} className="w-8 h-8 object-contain flex-shrink-0" />
                                  <span className="font-semibold tpl-eclipse-text-primary">{row.provider}</span>
                                  {row.isBest && (
                                    <span className="relative px-2 ml-2 py-1 tpl-eclipse-main-bg tpl-eclipse-main-text text-xs font-bold rounded-full">
                                      <span className="tpl-eclipse-text2-main absolute -top-2 left-1 text-[6px] -rotate-6">★</span>
                                      <span className="tpl-eclipse-text2-main absolute top-0 -left-2 text-[10px] rotate-45">★</span>
                                      BEST
                                      <span className="tpl-eclipse-text2-main absolute -bottom-1 -right-1 text-[8px] -rotate-12">★</span>
                                      <span className="tpl-eclipse-text2-main absolute bottom-2 -right-3 text-[10px] -rotate-45">★</span>
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="text-lg font-bold tpl-eclipse-gradient-heading">{row.price}</span>
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-2">
                                  {row.cpuBrand === 'intel' ? (
                                    <IntelCpuIcon className="text-3xl flex-shrink-0" />
                                  ) : (
                                    <AmdCpuIcon className="text-lg flex-shrink-0" />
                                  )}
                                  <span className="tpl-eclipse-text-muted text-xs">{row.cpu}</span>
                                </div>
                              </td>
                              <td className="p-4 tpl-eclipse-text-muted text-sm">{row.storage}</td>
                              <td className="p-4">
                                <div className="flex justify-center">
                                  {row.support247 ? (
                                    <div className="bg-green-400/20 p-1 rounded-full">
                                      <CheckIcon className="text-green-500 w-5 h-5" />
                                    </div>
                                  ) : (
                                    <RedCloseIcon className="text-red-500 w-5 h-5" />
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <div className="flex justify-center">
                                  {row.ddosProtection ? (
                                    <div className="bg-green-400/20 p-1 rounded-full">
                                      <CheckIcon className="text-green-500 w-5 h-5" />
                                    </div>
                                  ) : (
                                    <RedCloseIcon className="text-red-500 w-5 h-5" />
                                  )}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-4">
                  {competitors.map((row, idx) => {
                    const rowLogo = resolveAsset(
                      row.logoUrl,
                      COMPETITOR_LOGO_FALLBACKS[idx % COMPETITOR_LOGO_FALLBACKS.length],
                    )
                    return (
                      <div
                        key={`mob-${row.provider}-${idx}`}
                        className={`rounded-2xl p-4 transition-all duration-300 ${
                          row.isBest ? 'border-2 tpl-eclipse-border tpl-eclipse-surface-hi' : 'border tpl-eclipse-border tpl-eclipse-surface'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <img src={rowLogo} alt={row.provider} className="w-8 h-8 object-contain" />
                            <div>
                              <h3 className="font-semibold text-lg tpl-eclipse-text-primary">{row.provider}</h3>
                              <p className="text-xl font-bold tpl-eclipse-gradient-heading">{row.price}</p>
                            </div>
                          </div>
                          {row.isBest && (
                            <span className="px-2.5 py-1 tpl-eclipse-main-bg tpl-eclipse-main-text text-xs font-bold rounded-full">
                              ★ BEST ★
                            </span>
                          )}
                        </div>
                        <div className="space-y-2.5 text-sm">
                          <div className="flex justify-between items-center">
                            <span className="tpl-eclipse-text-muted">CPU:</span>
                            <span className="tpl-eclipse-text-primary font-medium">{row.cpu}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="tpl-eclipse-text-muted">Storage:</span>
                            <span className="tpl-eclipse-text-primary font-medium">{row.storage}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="tpl-eclipse-text-muted">24/7 Support:</span>
                            {row.support247 ? <CheckIcon className="text-green-500 w-5 h-5" /> : <RedCloseIcon className="text-red-500 w-5 h-5" />}
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="tpl-eclipse-text-muted">DDoS Protection:</span>
                            {row.ddosProtection ? <CheckIcon className="text-green-500 w-5 h-5" /> : <RedCloseIcon className="text-red-500 w-5 h-5" />}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="absolute inset-x-0 bottom-0 h-0.5 w-full tpl-eclipse-svg-grad-sec" />
            </section>
          )}

          {/* 10. FAQ Section */}
          {faqs.length > 0 && (
            <section className="relative tpl-eclipse-text-primary pt-12 pb-12 px-4 md:px-8 lg:px-12">
              <div className="absolute inset-x-0 bottom-0 h-0.5 w-full tpl-eclipse-svg-grad-sec" />
              <div
                className="absolute bottom-0 left-0 right-0 h-64 opacity-20 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(to top, transparent 0%, var(--tpl-eclipse-bg) 100%), radial-gradient(circle at 50% 100%, transparent 20%, var(--tpl-eclipse-bg) 80%), linear-gradient(rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.25) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px',
                }}
              />
              <div className="relative z-10 max-w-7xl mx-auto">
                <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
                  <div className="lg:w-1/3 lg:top-8 lg:self-start">
                    <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-4 tpl-eclipse-gradient-heading">
                      {faqsSection.title || 'Frequently Asked Questions'}
                    </h2>
                    <p className="tpl-eclipse-text-muted text-base md:text-lg mb-8 leading-relaxed">
                      {faqsSection.subtitle || 'Everything you need to know about our game hosting services.'}
                    </p>
                    <a href={sanitizeSafeUrl(faqsSection.ctaUrl || '#contact')}>
                      <button
                        type="button"
                        className="px-6 py-3 tpl-eclipse-main-bg tpl-eclipse-main-text font-semibold text-sm rounded-full hover:opacity-90 transition-all duration-300 cursor-pointer"
                      >
                        {faqsSection.ctaLabel || 'Contact Support'}
                      </button>
                    </a>
                  </div>

                  <div className="lg:w-2/3 space-y-4">
                    {faqs.map((item, idx) => {
                      const isOpen = openFaqIdx === idx
                      return (
                        <div
                          key={idx}
                          className="rounded-2xl border tpl-eclipse-border tpl-eclipse-faq-overlay backdrop-blur-sm overflow-hidden transition-all duration-300"
                        >
                          <button
                            type="button"
                            onClick={() => setOpenFaqIdx((prev) => (prev === idx ? null : idx))}
                            className="w-full flex items-center justify-between p-5 md:p-6 text-left transition-colors duration-200 cursor-pointer"
                          >
                            <span className="font-semibold text-base md:text-lg tpl-eclipse-text-primary pr-4">
                              {item.question}
                            </span>
                            <FaqChevronIcon
                              className={`w-5 h-5 flex-shrink-0 transition-transform duration-300 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96' : 'max-h-0'}`}>
                            <p className="px-5 md:px-6 pb-5 md:pb-6 tpl-eclipse-text-muted text-sm md:text-base leading-relaxed">
                              {item.answer}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 11. Testimonials Carousel */}
          {reviewsSection.enabled !== false && reviews.length > 0 && (
            <section
              className="relative tpl-eclipse-text-primary py-16"
              onMouseEnter={() => setReviewsPaused(true)}
              onMouseLeave={() => setReviewsPaused(false)}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(at 50% 0%, var(--tpl-eclipse-svg-grad) 0%, transparent 60%)', zIndex: 0 }}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(at 50% 100%, var(--tpl-eclipse-svg-grad) 0%, transparent 60%)', zIndex: 0 }}
              />
              <div className="relative z-10 max-w-7xl mx-auto">
                <div className="text-center mb-12 md:mb-16">
                  <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-4 tpl-eclipse-gradient-heading">
                    {reviewsSection.title || 'Reputable Servers.'}
                  </h2>
                  <p className="tpl-eclipse-text-muted text-base md:text-lg max-w-xl mx-auto">
                    {reviewsSection.subtitle || 'See what our community has to say about their experience with YourHost.'}
                  </p>
                </div>

                <div className="relative">
                  <div className="overflow-hidden px-4 md:px-16">
                    <div className="flex items-center justify-center transition-all duration-500 ease-out">
                      {reviewIndices.map((rIdx, slotIdx) => {
                        const review = reviews[rIdx]
                        const isActive = rIdx === activeReview
                        const initials = String(review.author || 'E').slice(0, 1).toUpperCase()
                        return (
                          <div
                            key={`${rIdx}-${slotIdx}`}
                            className={`min-w-0 px-2 ${
                              isActive
                                ? 'w-full md:w-[50%] lg:w-[40%] flex-shrink-0'
                                : 'hidden md:block md:w-[30%] flex-shrink-0'
                            }`}
                          >
                            <div
                              onClick={() => setActiveReview(rIdx)}
                              className={`rounded-2xl p-6 md:p-8 backdrop-blur-xl transition-all duration-500 tpl-eclipse-surface border tpl-eclipse-border cursor-pointer ${
                                isActive ? 'scale-100 opacity-100' : 'scale-[0.8] opacity-50'
                              }`}
                            >
                              <div className="flex gap-1 mb-4">
                                {[0, 1, 2, 3, 4].map((s) => (
                                  <StarRatingIcon key={s} className="w-4 h-4 tpl-eclipse-svg-color" />
                                ))}
                              </div>
                              <p
                                className={`tpl-eclipse-text-muted leading-relaxed mb-6 transition-all duration-300 ${
                                  isActive ? 'text-sm md:text-base' : 'text-xs md:text-sm line-clamp-3'
                                }`}
                              >
                                {review.quote}
                              </p>
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 md:w-12 md:h-12 rounded-full tpl-eclipse-surface-hi flex items-center justify-center tpl-eclipse-text-primary font-semibold flex-shrink-0">
                                  {initials}
                                </div>
                                <div>
                                  <h4 className={`font-medium tpl-eclipse-text-primary ${isActive ? 'text-sm md:text-base' : 'text-xs md:text-sm'}`}>
                                    {review.author}
                                  </h4>
                                  <p className="tpl-eclipse-text-muted text-xs">{review.role}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="flex justify-center gap-2 mt-8">
                    {reviews.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Go to review ${idx + 1}`}
                        onClick={() => setActiveReview(idx)}
                        className={`transition-all duration-300 rounded-full h-2 cursor-pointer ${
                          activeReview === idx ? 'w-8 tpl-eclipse-main-bg' : 'w-2 tpl-eclipse-surface-hi'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 12. Blog Section */}
          {blogSection.enabled !== false && blogPosts.length > 0 && (
            <section className="pb-16 pt-16 relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-0.5 w-full tpl-eclipse-svg-grad-sec" />
              <div
                className="absolute top-0 left-0 right-0 h-64 opacity-20 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(transparent 0%, var(--tpl-eclipse-bg) 100%), radial-gradient(circle at 50% 0%, transparent 20%, var(--tpl-eclipse-bg) 80%), linear-gradient(rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.25) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px',
                }}
              />

              <div className="text-left mb-4 relative z-10 max-w-7xl">
                <h2 className="text-4xl md:text-5xl font-medium tracking-tight mb-4 tpl-eclipse-gradient-heading">
                  {blogSection.title || 'Latest from Our Blog'}
                </h2>
                <p className="tpl-eclipse-text-muted text-base md:text-lg max-w-xl">
                  {blogSection.subtitle || 'Stay updated with tutorials, tips, and news about game server hosting'}
                </p>
              </div>

              <div className="relative z-10 max-w-7xl mx-auto mb-8">
                <div className="flex justify-start">
                  <div className="p-1 backdrop-blur-xl tpl-eclipse-surface border tpl-eclipse-border rounded-3xl inline-flex">
                    {(['All', 'Guides', 'Security', 'Updates'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setBlogCategory(cat)}
                        className={`px-5 py-2.5 rounded-3xl text-sm font-medium transition-all cursor-pointer ${
                          blogCategory === cat
                            ? 'tpl-eclipse-main-bg tpl-eclipse-main-text'
                            : 'tpl-eclipse-text-secondary hover:opacity-100'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="relative z-10 max-w-7xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredBlog.map((post, idx) => {
                    const postImg = resolveAsset(
                      post.imageUrl,
                      BLOG_IMAGE_FALLBACKS[idx % BLOG_IMAGE_FALLBACKS.length],
                    )
                    return (
                      <article
                        key={`${post.title}-${idx}`}
                        style={{ animation: `0.5s ease-out ${idx * 0.1}s both tpl-eclipse-fadeIn` }}
                        className="group relative rounded-2xl tpl-eclipse-surface backdrop-blur-sm border border-transparent hover:border-white/25 transition-all duration-300 overflow-hidden cursor-pointer"
                      >
                        <div className="relative h-48 overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent z-10" />
                          <img
                            src={postImg}
                            alt={post.title}
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute top-4 left-4 z-20">
                            <span className="px-3 py-1 text-xs font-medium rounded-full bg-white/15 text-white backdrop-blur-sm">
                              {post.category || 'Guides'}
                            </span>
                          </div>
                        </div>

                        <div className="p-6">
                          <div className="flex items-center gap-3 text-xs tpl-eclipse-text-muted mb-3">
                            <time>{post.date || 'Jan 15, 2025'}</time>
                            <span>•</span>
                            <span>{post.readTime || '5 min read'}</span>
                          </div>
                          <h3 className="text-xl font-semibold tpl-eclipse-text-primary mb-3 line-clamp-2">
                            {post.title}
                          </h3>
                          <p className="tpl-eclipse-text-muted text-sm mb-4 line-clamp-3">
                            {post.excerpt}
                          </p>
                          <div className="flex items-center justify-between pt-6 border-t tpl-eclipse-border">
                            <span className="text-sm tpl-eclipse-text-primary">By {post.author || 'Team'}</span>
                            <a href={sanitizeSafeUrl(post.url || '#')}>
                              <button
                                type="button"
                                className="text-sm font-medium tpl-eclipse-main-bg tpl-eclipse-main-text px-4 py-2 rounded-xl flex items-center gap-1 group-hover:gap-2 transition-all cursor-pointer"
                              >
                                Read More
                                <ArrowRightIcon />
                              </button>
                            </a>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </div>
            </section>
          )}

          {/* 13. Bottom CTA Band */}
          {ctaBand.enabled !== false && (
            <section className="relative tpl-eclipse-text-primary">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, var(--tpl-eclipse-fg) 0%, transparent 80%)',
                  opacity: 0.1,
                  zIndex: 0,
                }}
              />
              <div className="relative z-10 max-w-7xl mx-auto">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-6 md:gap-8 lg:gap-4 relative">
                  <div
                    className="absolute inset-x-0 top-0 h-0.5 w-full tpl-eclipse-surface-hi"
                    style={{
                      maskImage: 'linear-gradient(to right, transparent 0%, black 50%, black 50%, transparent 100%)',
                      WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 50%, black 50%, transparent 100%)',
                    }}
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-0.5 w-full tpl-eclipse-surface-hi"
                    style={{
                      maskImage: 'linear-gradient(to right, transparent 0%, black 50%, black 50%, transparent 100%)',
                      WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 50%, black 50%, transparent 100%)',
                    }}
                  />

                  <div className="my-4 flex-1 text-center lg:text-left">
                    <h2 className="text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight mb-2 md:mb-4 tpl-eclipse-gradient-heading">
                      {ctaBand.title || 'Make The Switch'}
                    </h2>
                    <p className="tpl-eclipse-text-muted text-sm md:text-lg max-w-md mx-auto lg:mx-0 leading-relaxed">
                      {ctaBand.subtitle ||
                        'Join thousands of gamers who switched to faster, more reliable hosting. Experience the difference today.'}
                    </p>
                  </div>

                  <div className="flex-shrink-0 hidden lg:block tpl-eclipse-text-primary opacity-50">
                    <CtaLightningSvg />
                  </div>

                  <div className="my-4 flex-1 text-center lg:text-right">
                    <div className="inline-block">
                      <p className="text-2xl sm:text-3xl md:text-4xl font-bold tpl-eclipse-text-primary mb-1 md:mb-2">
                        {ctaBand.badge || 'SAVE 10%'}
                      </p>
                      <p className="tpl-eclipse-text-muted text-xs md:text-sm mb-1">
                        {ctaBand.couponLabel || 'USE COUPON CODE'}
                      </p>
                      <p className="text-xs md:text-sm font-bold tpl-eclipse-text-primary mb-3 md:mb-4 tracking-wider">
                        {ctaBand.couponCode || 'WELCOME10'}
                      </p>
                      <p className="tpl-eclipse-text-muted opacity-60 text-[10px] md:text-xs uppercase tracking-wider mb-2 md:mb-3">
                        expires in
                      </p>
                      <div className="flex items-center justify-center lg:justify-end gap-1.5 md:gap-2">
                        {[
                          { v: days, label: 'DAYS' },
                          { v: hrs, label: 'HRS' },
                          { v: mins, label: 'MIN' },
                          { v: secs, label: 'SEC' },
                        ].map((unit, i) => (
                          <React.Fragment key={unit.label}>
                            {i > 0 && <span className="text-xl md:text-2xl tpl-eclipse-text-muted opacity-60">:</span>}
                            <div className="flex flex-col items-center">
                              <span className="text-xl sm:text-2xl md:text-3xl font-bold tpl-eclipse-text-primary tabular-nums">
                                {pad2(unit.v)}
                              </span>
                              <span className="text-[10px] md:text-xs tpl-eclipse-text-muted opacity-60">{unit.label}</span>
                            </div>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 14. Contact / Order Inquiry Form (Edge Worker + Turnstile + Discord Webhook) */}
          {contact.enabled !== false && (
            <section id="contact" className="relative py-16">
              <div className="max-w-3xl mx-auto">
                <div className="rounded-2xl border tpl-eclipse-border tpl-eclipse-surface backdrop-blur-md p-6 md:p-10">
                  <div className="text-center mb-8">
                    <h2 className="text-3xl md:text-4xl font-medium tracking-tight mb-3 tpl-eclipse-gradient-heading">
                      {contact.title || 'Need a custom server setup?'}
                    </h2>
                    <p className="tpl-eclipse-text-muted text-sm md:text-base max-w-xl mx-auto">
                      {contact.subtitle || 'Send us a message and our infrastructure team will reply promptly.'}
                    </p>
                  </div>

                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        required
                        placeholder="Your Name"
                        value={formState.name}
                        onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                        className="w-full rounded-xl border tpl-eclipse-border bg-transparent px-4 py-3 text-sm tpl-eclipse-text-primary focus:outline-none"
                      />
                      <input
                        type="email"
                        required
                        placeholder="Email Address"
                        value={formState.email}
                        onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                        className="w-full rounded-xl border tpl-eclipse-border bg-transparent px-4 py-3 text-sm tpl-eclipse-text-primary focus:outline-none"
                      />
                    </div>
                    <textarea
                      required
                      rows={4}
                      placeholder="Tell us about your game server, player count, or custom specs..."
                      value={formState.message}
                      onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                      className="w-full rounded-xl border tpl-eclipse-border bg-transparent px-4 py-3 text-sm tpl-eclipse-text-primary focus:outline-none"
                    />

                    {submitNotice && (
                      <div
                        className={`rounded-xl border px-4 py-3 text-sm ${
                          submitNotice.ok
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                            : 'border-rose-500/40 bg-rose-500/10 text-rose-400'
                        }`}
                      >
                        {submitNotice.text}
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-6 py-3 rounded-full tpl-eclipse-main-bg tpl-eclipse-main-text text-sm font-semibold hover:opacity-90 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {submitting ? 'Sending...' : 'Send Message'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          )}

          {/* 15. Footer */}
          <footer className="relative tpl-eclipse-text-primary pt-16 pb-8">
            <div
              className="absolute inset-x-0 top-0 h-0.5 w-full tpl-eclipse-surface-hi"
              style={{
                maskImage: 'linear-gradient(to right, transparent 0%, black 50%, black 50%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 50%, black 50%, transparent 100%)',
              }}
            />
            <div className="relative z-10 max-w-7xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-12">
                <div className="col-span-2 md:col-span-4 lg:col-span-1 mb-4 lg:mb-0">
                  <a className="inline-flex items-center gap-3 mb-4" href="#top">
                    <img src={logoSrc} alt={brand.name || 'YourHost Logo'} width={32} height={32} className="w-8 h-8 object-contain rounded" />
                    <span className="text-2xl font-bold tpl-eclipse-gradient-heading">
                      {brand.name || 'YourHost'}
                    </span>
                  </a>
                  <p className="tpl-eclipse-text-muted text-sm leading-relaxed mb-6 max-w-xs">
                    {brand.tagline ||
                      'High-performance game hosting built for players who demand speed, stability, and total control.'}
                  </p>
                  <div className="flex items-center gap-4">
                    {sanitizeSafeUrl(nav.discordUrl) !== '#' && (
                      <a
                        aria-label="Discord"
                        href={sanitizeSafeUrl(nav.discordUrl)}
                        className="p-2 rounded-lg tpl-eclipse-surface hover:opacity-80 transition-colors"
                      >
                        <DiscordIcon className="text-lg tpl-eclipse-text-secondary" />
                      </a>
                    )}
                    <a aria-label="Twitter" href="#top" className="p-2 rounded-lg tpl-eclipse-surface hover:opacity-80 transition-colors">
                      <TwitterIcon className="text-lg tpl-eclipse-text-secondary" />
                    </a>
                    <a aria-label="GitHub" href="#top" className="p-2 rounded-lg tpl-eclipse-surface hover:opacity-80 transition-colors">
                      <GitHubIcon className="text-lg tpl-eclipse-text-secondary" />
                    </a>
                    {sanitizeSafeUrl(footer.emailUrl) !== '#' && (
                      <a
                        aria-label="Email"
                        href={sanitizeSafeUrl(footer.emailUrl)}
                        className="p-2 rounded-lg tpl-eclipse-surface hover:opacity-80 transition-colors"
                      >
                        <EmailIcon className="text-lg tpl-eclipse-text-secondary" />
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wider mb-4">Product</h4>
                  <ul className="space-y-3">
                    <li><a href="#games" className="tpl-eclipse-text-muted text-sm hover:opacity-100">Game Servers</a></li>
                    <li><a href="#features" className="tpl-eclipse-text-muted text-sm hover:opacity-100">VPS Servers</a></li>
                    <li><a href="#comparison" className="tpl-eclipse-text-muted text-sm hover:opacity-100">Dedicated Servers</a></li>
                  </ul>
                </div>

                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wider mb-4">Company</h4>
                  <ul className="space-y-3">
                    {sanitizeSafeUrl(nav.discordUrl) !== '#' && (
                      <li><a href={sanitizeSafeUrl(nav.discordUrl)} className="tpl-eclipse-text-muted text-sm hover:opacity-100">Discord</a></li>
                    )}
                    <li><a href="#features" className="tpl-eclipse-text-muted text-sm hover:opacity-100">Infrastructure</a></li>
                    <li><a href="#contact" className="tpl-eclipse-text-muted text-sm hover:opacity-100">Support</a></li>
                  </ul>
                </div>

                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wider mb-4">Legal</h4>
                  <ul className="space-y-3">
                    <li><a href="#top" className="tpl-eclipse-text-muted text-sm hover:opacity-100">Privacy Policy</a></li>
                    <li><a href="#top" className="tpl-eclipse-text-muted text-sm hover:opacity-100">Terms of Service</a></li>
                  </ul>
                </div>
              </div>

              <div className="pt-8 border-t tpl-eclipse-border flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="tpl-eclipse-text-muted opacity-60 text-sm">
                  {footer.note || '© 2026 YourHost. All rights reserved.'}
                </p>
                <p
                  title="Click for a new quote"
                  onClick={() => {
                    if (quoteFading) return
                    setQuoteFading(true)
                    window.setTimeout(() => {
                      setQuoteIdx((i) => (i + 1) % quoteOptions.length)
                      setQuoteFading(false)
                    }, 220)
                  }}
                  className="tpl-eclipse-text-muted opacity-60 text-sm cursor-pointer select-none overflow-hidden h-5 relative"
                >
                  <span
                    className={`inline-flex items-center transition-all duration-300 ease-out ${
                      quoteFading ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-0'
                    }`}
                  >
                    <QuoteIcon className="mr-2" />
                    {quoteOptions[quoteIdx % quoteOptions.length]}
                  </span>
                </p>
              </div>
            </div>
          </footer>
        </div>
      </main>

      {/* Live Site Floating Controls (hidden in Vertex Panel previewMode so they don't float over editor UI) */}
      {!runtime.previewMode && (
        <>
          <button
            type="button"
            aria-label="Scroll to top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className={`fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 p-2.5 md:p-3 rounded-full tpl-eclipse-main-bg tpl-eclipse-main-text shadow-lg hover:scale-110 active:scale-95 transition-all duration-300 cursor-pointer ${
              showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          >
            <ArrowUpIcon className="w-4 h-4 md:w-5 md:h-5" />
          </button>

          <button
            type="button"
            title="Color Editor"
            onClick={() => setEditorOpen((o) => !o)}
            className="fixed bottom-6 left-6 z-50 p-3 rounded-full tpl-eclipse-surface-hi backdrop-blur-md border tpl-eclipse-border transition-all duration-300 shadow-lg cursor-pointer"
          >
            <PaletteIcon className="tpl-eclipse-text-secondary" />
          </button>

          {editorOpen && (
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-lg px-4">
              <div
                className="backdrop-blur-xl rounded-2xl p-4 shadow-2xl border tpl-eclipse-border"
                style={{ backgroundColor: isLight ? 'rgba(255,255,255,0.92)' : 'rgba(22,22,22,0.92)' }}
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="tpl-eclipse-text-primary font-semibold text-lg">Color Editor</h3>
                    <p className="tpl-eclipse-text-muted text-xs">
                      Customize your theme colors ({isLight ? 'Light' : 'Dark'} mode)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="p-2 rounded-lg tpl-eclipse-surface tpl-eclipse-text-muted hover:opacity-100 cursor-pointer"
                  >
                    <CloseIcon width={16} height={16} />
                  </button>
                </div>

                <p className="tpl-eclipse-text-muted text-sm mb-3">Presets</p>
                <div className="grid grid-cols-4 gap-2 mb-6">
                  {Object.values(PRESET_MAP).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setLocalPreset(preset.id)}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-300 border cursor-pointer ${
                        localPreset === preset.id
                          ? 'tpl-eclipse-surface-hi tpl-eclipse-border'
                          : 'tpl-eclipse-surface border-transparent'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-full border-2 border-white/20 shadow-inner flex items-center justify-center"
                        style={{ backgroundColor: preset.swatch }}
                      >
                        {localPreset === preset.id && (
                          <CheckIcon className={`w-3.5 h-3.5 ${preset.id === 'default' ? 'text-black' : 'text-white'}`} />
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setLocalPreset('default')}
                    className="px-4 py-2.5 text-sm tpl-eclipse-main-bg tpl-eclipse-main-text rounded-full hover:opacity-90 transition-colors cursor-pointer"
                  >
                    Reset to Default
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default EclipseHostingTemplate
