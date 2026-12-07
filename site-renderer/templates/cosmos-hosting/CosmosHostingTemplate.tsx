import React, { useEffect, useMemo, useRef, useState } from 'react'
import { SiteRuntimePayload, sanitizeHexColor, sanitizeSafeUrl } from '../shared/types'
import {
  ArrowRightIcon,
  BrandFacebookIcon,
  BrandInstagramIcon,
  BrandTiktokIcon,
  BrandXIcon,
  BrandYoutubeIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CloudUploadIcon,
  DiscordIcon,
  GlobeIcon,
  HeadsetIcon,
  LifebuoyIcon,
  MailIcon,
  MenuIcon,
  MoonIcon,
  RocketIcon,
  SearchIcon,
  SendIcon,
  ServerIcon,
  ShieldCheckIcon,
  SparkleIcon,
  SunIcon,
  UserIcon,
} from './cosmosIcons'
import {
  CAREERS_ROLES,
  CosmosViewId,
  KNOWLEDGEBASE_ARTICLES,
  SERVICE_FAQS,
  SERVICE_PAGES,
} from './cosmosSubpages'

import logoLightSvg from './assets/logo_light.svg'
import logoDarkSvg from './assets/logo_dark.svg'
import panelImg from './assets/panel_image.png'
import supportTicketsImg from './assets/support_tickets_image.png'
import sampleBlogImg from './assets/sample_blog_image.png'
import gridPatternDarkImg from './assets/grid_pattern_dark.png'
import gridPatternLightImg from './assets/grid_pattern_light.png'
import spotlightImg from './assets/spotlight.png'
import globePaperDarkImg from './assets/globe_paper_dark.png'
import globePaperLightImg from './assets/globe_paper_light.png'
import globePaperLargeDarkImg from './assets/globe_paper_large_dark.png'
import globePaperLargeLightImg from './assets/globe_paper_large_light.png'
import langEnImg from './assets/en.png'

import partnerDellImg from './assets/partner-dell.png'
import partnerAvastSvg from './assets/partner-avast.svg'
import partnerAsrockSvg from './assets/partner-asrock.svg'
import partnerMicrosoftSvg from './assets/partner-microsoft.svg'
import partnerHpImg from './assets/partner-hp.png'
import partnerDockerSvg from './assets/partner-docker.svg'

import avatar2 from './assets/avatars/u2.png'
import avatar3 from './assets/avatars/u3.png'
import avatar4 from './assets/avatars/u4.png'
import avatar5 from './assets/avatars/u5.png'
import avatar6 from './assets/avatars/u6.png'
import avatar7 from './assets/avatars/u7.png'
import avatar8 from './assets/avatars/u8.png'
import avatar9 from './assets/avatars/u9.png'
import avatar10 from './assets/avatars/u10.png'
import avatar11 from './assets/avatars/u11.png'
import avatar12 from './assets/avatars/u12.png'
import avatar13 from './assets/avatars/u13.png'
import avatar14 from './assets/avatars/u14.png'
import avatar15 from './assets/avatars/u15.png'
import avatar16 from './assets/avatars/u16.png'
import avatar17 from './assets/avatars/u17.png'
import avatar18 from './assets/avatars/u18.png'
import avatar19 from './assets/avatars/u19.png'
import avatar20 from './assets/avatars/u20.png'
import avatar21 from './assets/avatars/u21.png'

interface Props {
  runtime: SiteRuntimePayload
}

const AVATARS = [
  avatar2, avatar3, avatar4, avatar5, avatar6, avatar7, avatar8, avatar9, avatar10, avatar11,
  avatar12, avatar13, avatar14, avatar15, avatar16, avatar17, avatar18, avatar19, avatar20, avatar21,
]

const PARTNERS = [
  { name: 'Dell', src: partnerDellImg, width: 105 },
  { name: 'Avast', src: partnerAvastSvg, width: 102 },
  { name: 'ASRock', src: partnerAsrockSvg, width: 185 },
  { name: 'Microsoft', src: partnerMicrosoftSvg, width: 150 },
  { name: 'HP', src: partnerHpImg, width: 32 },
  { name: 'Docker', src: partnerDockerSvg, width: 137 },
]

const CATEGORIES = [
  { id: 'dedicated', label: 'Dedicated' },
  { id: 'vps', label: 'VPS' },
  { id: 'colocation', label: 'Colocation' },
  { id: 'website-hosting', label: 'Web Hosting' },
] as const

const TIERS = [
  { id: 'premium', label: 'Premium' },
  { id: 'budget', label: 'Budget' },
] as const

const VALID_VIEWS: CosmosViewId[] = [
  'home',
  'vps',
  'dedicated',
  'colocation',
  'website-hosting',
  'network',
  'blog',
  'knowledgebase',
  'contact-us',
  'careers',
  'terms-of-service',
  'privacy-policy',
]

function resolveAsset(userUrl: unknown, fallback: string): string {
  const safe = sanitizeSafeUrl(userUrl, false)
  return safe !== '#' ? safe : fallback
}

function parseViewFromHref(rawUrl: unknown): CosmosViewId | null {
  if (typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (trimmed.startsWith('#view:')) {
    const candidate = trimmed.slice(6) as CosmosViewId
    return VALID_VIEWS.includes(candidate) ? candidate : null
  }
  return null
}

function renderFeatureIcon(key: string) {
  switch (key) {
    case 'shield':
      return <ShieldCheckIcon size={24} />
    case 'user':
      return <UserIcon size={24} />
    case 'headset':
      return <HeadsetIcon size={24} />
    case 'rocket':
    default:
      return <RocketIcon size={24} />
  }
}

export const CosmosHostingTemplate: React.FC<Props> = ({ runtime }) => {
  const cfg = runtime.config || {}
  const brand = cfg.brand || {}
  const themeCfg = cfg.theme || {}
  const coupon = cfg.coupon || {}
  const nav = cfg.nav || {}
  const hero = cfg.hero || {}
  const partnersSection = cfg.partnersSection || {}
  const featuresSection = cfg.featuresSection || {}
  const features: any[] = Array.isArray(cfg.features) ? cfg.features : []
  const supportCard = cfg.supportCard || {}
  const globeSection = cfg.globeSection || {}
  const pricingSection = cfg.pricingSection || {}
  const plans: any[] = Array.isArray(cfg.plans) ? cfg.plans : []
  const reviewsSection = cfg.reviewsSection || {}
  const reviews: any[] = Array.isArray(cfg.reviews) ? cfg.reviews : []
  const blogSection = cfg.blogSection || {}
  const blogPosts: any[] = Array.isArray(cfg.blogPosts) ? cfg.blogPosts : []
  const ctaBanner = cfg.ctaBanner || {}
  const faqs: { question: string; answer: string }[] =
    Array.isArray(cfg.faqs) && cfg.faqs.length > 0
      ? cfg.faqs
      : SERVICE_FAQS.map((f) => ({ question: f.q, answer: f.a }))
  const contact = cfg.contact || {}
  const [couponDismissed, setCouponDismissed] = useState(false)
  const socials = cfg.socials || {}

  const rootRef = useRef<HTMLDivElement>(null)
  const [bp, setBp] = useState<'mobile' | 'tablet' | 'desktop'>('desktop')

  useEffect(() => {
    const el = rootRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const updateBp = (w: number) => {
      if (w < 768) setBp('mobile')
      else if (w < 1100) setBp('tablet')
      else setBp('desktop')
    }
    updateBp(el.getBoundingClientRect().width)
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateBp(entry.contentRect.width)
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const [colorScheme, setColorScheme] = useState<'dark' | 'light'>(
    themeCfg.mode === 'light' ? 'light' : 'dark',
  )
  useEffect(() => {
    setColorScheme(themeCfg.mode === 'light' ? 'light' : 'dark')
  }, [themeCfg.mode])

  const isDark = colorScheme === 'dark'
  const primaryColor = sanitizeHexColor(themeCfg.accentColor, '#a369f9')

  const [activeView, setActiveView] = useState<CosmosViewId>(() => {
    if (!runtime.previewMode && typeof window !== 'undefined') {
      const slug = window.location.pathname.replace(/^\/+|\/+$/g, '') as CosmosViewId
      if (VALID_VIEWS.includes(slug)) return slug
    }
    return 'home'
  })

  const [navHidden, setNavHidden] = useState(false)
  const lastScrollY = useRef(0)
  useEffect(() => {
    if (runtime.previewMode) {
      setNavHidden(false)
      return
    }
    const onScroll = () => {
      const y = window.scrollY || 0
      if (y > 80 && y > lastScrollY.current) setNavHidden(true)
      else if (y < lastScrollY.current || y <= 40) setNavHidden(false)
      lastScrollY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [runtime.previewMode])

  const [solutionsOpen, setSolutionsOpen] = useState(false)
  const [heroServicesOpen, setHeroServicesOpen] = useState(false)
  const solutionsTimer = useRef<number | null>(null)
  const heroServicesTimer = useRef<number | null>(null)
  const openSolutions = () => {
    if (solutionsTimer.current) window.clearTimeout(solutionsTimer.current)
    setSolutionsOpen(true)
  }
  const closeSolutionsDelayed = () => {
    if (solutionsTimer.current) window.clearTimeout(solutionsTimer.current)
    solutionsTimer.current = window.setTimeout(() => setSolutionsOpen(false), 160)
  }
  const openHeroServices = () => {
    if (heroServicesTimer.current) window.clearTimeout(heroServicesTimer.current)
    setHeroServicesOpen(true)
  }
  const closeHeroServicesDelayed = () => {
    if (heroServicesTimer.current) window.clearTimeout(heroServicesTimer.current)
    heroServicesTimer.current = window.setTimeout(() => setHeroServicesOpen(false), 160)
  }
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileServicesOpen, setMobileServicesOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)

  const [activeCategory, setActiveCategory] = useState<'dedicated' | 'vps' | 'colocation' | 'website-hosting'>('dedicated')
  const [activeTier, setActiveTier] = useState<'premium' | 'budget'>('budget')
  const [carouselIdx, setCarouselIdx] = useState(0)
  const [serviceLocation, setServiceLocation] = useState<'Dallas, TX' | 'New York, NY'>('Dallas, TX')
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)

  const [selectedPost, setSelectedPost] = useState<any | null>(null)
  const [blogSearch, setBlogSearch] = useState('')
  const [kbCategory, setKbCategory] = useState('All')
  const [kbSearch, setKbSearch] = useState('')
  const [kbPage, setKbPage] = useState(1)
  const [selectedKb, setSelectedKb] = useState<typeof KNOWLEDGEBASE_ARTICLES[0] | null>(null)

  const [formState, setFormState] = useState({ name: '', email: '', message: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitNotice, setSubmitNotice] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    setCarouselIdx(0)
  }, [activeCategory, activeTier, activeView])

  const navigateToView = (view: CosmosViewId, hash?: string) => {
    setActiveView(view)
    setSolutionsOpen(false)
    setHeroServicesOpen(false)
    setMobileMenuOpen(false)
    if (!runtime.previewMode && typeof window !== 'undefined') {
      const nextPath = view === 'home' ? '/' : `/${view}`
      if (window.location.pathname !== nextPath) {
        window.history.pushState({}, '', nextPath + (hash ? `#${hash}` : ''))
      }
    }
    if (hash) {
      window.setTimeout(() => {
        const el = rootRef.current?.querySelector(`#${hash}`)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 60)
    } else if (rootRef.current) {
      if (runtime.previewMode) rootRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
      else window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleActionHref = (rawUrl: unknown, e?: React.MouseEvent) => {
    const viewTarget = parseViewFromHref(rawUrl)
    if (viewTarget) {
      e?.preventDefault()
      navigateToView(viewTarget)
      return
    }
    if (typeof rawUrl === 'string' && rawUrl.startsWith('#') && rawUrl.length > 1) {
      e?.preventDefault()
      navigateToView('home', rawUrl.slice(1))
    }
  }

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (runtime.previewMode) {
      setSubmitNotice({
        ok: true,
        text: 'Preview mode: live visitors submit directly through Cloudflare Worker + Turnstile.',
      })
      return
    }
    setSubmitting(true)
    setSubmitNotice(null)
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formState),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string }
      if (!res.ok) {
        setSubmitNotice({ ok: false, text: data.error || 'Submission failed. Please try again.' })
      } else {
        setSubmitNotice({ ok: true, text: data.message || 'Message sent successfully.' })
        setFormState({ name: '', email: '', message: '' })
      }
    } catch {
      setSubmitNotice({ ok: false, text: 'Network error while sending message.' })
    } finally {
      setSubmitting(false)
    }
  }

  const effectiveCategory =
    activeView === 'vps' || activeView === 'dedicated' || activeView === 'colocation' || activeView === 'website-hosting'
      ? activeView
      : activeCategory

  const visiblePlans = useMemo(() => {
    return plans.filter((p) => p.category === effectiveCategory && p.tier === activeTier)
  }, [plans, effectiveCategory, activeTier])

  const cardsPerView = bp === 'mobile' ? 1 : bp === 'tablet' ? 2 : 3
  const maxCarouselIdx = Math.max(0, visiblePlans.length - cardsPerView)
  const clampedIdx = Math.min(carouselIdx, maxCarouselIdx)

  const row1Reviews = useMemo(() => reviews.filter((r) => String(r.row || '1') === '1'), [reviews])
  const row2Reviews = useMemo(() => reviews.filter((r) => String(r.row || '1') === '2'), [reviews])

  const logoSrc = resolveAsset(brand.logoUrl, isDark ? logoLightSvg : logoDarkSvg)
  const panelSrc = resolveAsset(hero.panelImageUrl, panelImg)
  const supportImgSrc = resolveAsset(supportCard.imageUrl, supportTicketsImg)

  const gridBgUrl = isDark ? gridPatternDarkImg : gridPatternLightImg
  const globeBgUrl = isDark ? globePaperDarkImg : globePaperLightImg
  const globeLargeBgUrl = isDark ? globePaperLargeDarkImg : globePaperLargeLightImg

  const highlights: string[] = Array.isArray(globeSection.highlights) && globeSection.highlights.length > 0
    ? globeSection.highlights
    : [
        'Encryption to an enterprise standard',
        '24/7 monitoring and support',
        'Dedicated resources',
        'Scalable solutions',
      ]

  const serviceItems = [
    {
      id: 'vps' as const,
      title: 'VPS',
      heroTitle: 'Virtual Private Servers',
      shortDesc: 'Explore our Virtual Private Servers',
      heroDesc: 'View our VPS solutions.',
      icon: <SendIcon size={18} />,
    },
    {
      id: 'dedicated' as const,
      title: 'Dedicated',
      heroTitle: 'Dedicated Servers',
      shortDesc: 'Explore our Dedicated Servers',
      heroDesc: 'View our dedicated servers.',
      icon: <ServerIcon size={18} />,
    },
    {
      id: 'colocation' as const,
      title: 'Colocation',
      heroTitle: 'Colocation',
      shortDesc: 'Explore our Colocation options',
      heroDesc: 'View our colocation services.',
      icon: <GlobeIcon size={18} />,
    },
    {
      id: 'website-hosting' as const,
      title: 'Website Hosting',
      heroTitle: 'Web Hosting',
      shortDesc: 'Explore our Website Hosting options',
      heroDesc: 'View our web hosting solutions.',
      icon: <CloudUploadIcon size={18} />,
    },
  ]

  const renderPricingCarousel = () => (
    <div className="relative">
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-300 ease-out"
          style={{
            gap: '16px',
            transform: `translateX(calc(-${clampedIdx} * (${100 / cardsPerView}% + ${16 / cardsPerView}px)))`,
          }}
        >
          {visiblePlans.map((plan, idx) => {
            const bullets: string[] = [
              ...(plan.specs ? [plan.specs] : []),
              ...(Array.isArray(plan.features) ? plan.features : []),
            ]
            return (
              <div
                key={`${plan.category}-${plan.tier}-${plan.name}-${idx}`}
                className="tpl-cosmos-paper flex-shrink-0 flex flex-col justify-between"
                style={{
                  width:
                    cardsPerView === 1
                      ? '100%'
                      : `calc((100% - ${(cardsPerView - 1) * 16}px) / ${cardsPerView})`,
                  padding: '32px',
                  borderRadius: '20px',
                  minHeight: '560px',
                }}
              >
                <div>
                  <h3 className="tpl-cosmos-heading" style={{ fontSize: '28px', fontWeight: 600, marginBottom: '12px' }}>
                    {plan.name}
                  </h3>
                  <p className="tpl-cosmos-dimmed" style={{ fontSize: '14px', lineHeight: 1.55, marginBottom: '24px' }}>
                    {plan.description}
                  </p>

                  <div className="flex items-baseline gap-1" style={{ marginBottom: '24px' }}>
                    <span className="tpl-cosmos-dimmed" style={{ fontSize: '20px', alignSelf: 'flex-start', marginTop: '6px' }}>
                      $
                    </span>
                    <span className="tpl-cosmos-heading" style={{ fontSize: '48px', fontWeight: 700, lineHeight: 1 }}>
                      {plan.price}
                    </span>
                    <span className="tpl-cosmos-dimmed" style={{ fontSize: '15px' }}>
                      {plan.period || '/month'}
                    </span>
                  </div>

                  <div className="tpl-cosmos-pricing-divider" style={{ borderTopWidth: '1px', borderTopStyle: 'solid', marginBottom: '24px' }} />

                  <ul className="space-y-4">
                    {bullets.map((b, bIdx) => (
                      <li key={bIdx} className="flex items-center gap-3 text-[15px]">
                        <span className="tpl-cosmos-pricing-indicator flex-shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center gap-1.5 mt-8">
                  {(() => {
                    const orderTarget = plan.orderUrl || nav.orderUrl || '#view:contact-us'
                    const hasTicket = sanitizeSafeUrl(pricingSection.ticketUrl) !== '#'
                    const isInternal = Boolean(parseViewFromHref(orderTarget)) || String(orderTarget).startsWith('#')
                    return (
                      <>
                        <a
                          href={sanitizeSafeUrl(orderTarget)}
                          onClick={(e) => handleActionHref(orderTarget, e)}
                          target={isInternal ? undefined : '_blank'}
                          rel={isInternal ? undefined : 'noreferrer'}
                          className="tpl-cosmos-btn tpl-cosmos-btn-plain flex-1 text-center font-semibold text-sm"
                          style={{
                            borderRadius: hasTicket ? '15px 6px 6px 15px' : '15px',
                            padding: '10px 16px',
                          }}
                        >
                          {plan.orderLabel || 'Order this service'}
                        </a>
                        {hasTicket && (
                          <a
                            href={sanitizeSafeUrl(pricingSection.ticketUrl)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open support ticket"
                            className="tpl-cosmos-btn tpl-cosmos-btn-plain flex items-center justify-center flex-shrink-0"
                            style={{ borderRadius: '6px 15px 15px 6px', width: '42px', height: '42px', padding: 0 }}
                          >
                            <HeadsetIcon size={18} />
                          </a>
                        )}
                      </>
                    )
                  })()}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {visiblePlans.length > cardsPerView && (
        <>
          <button
            type="button"
            aria-label="Previous plans"
            onClick={() => setCarouselIdx((i) => Math.max(0, i - 1))}
            disabled={clampedIdx === 0}
            className="tpl-cosmos-carousel-arrow"
            style={{ left: bp === 'mobile' ? '8px' : '-18px', opacity: clampedIdx === 0 ? 0.3 : 0.85 }}
          >
            <ChevronLeftIcon size={18} />
          </button>
          <button
            type="button"
            aria-label="Next plans"
            onClick={() => setCarouselIdx((i) => Math.min(maxCarouselIdx, i + 1))}
            disabled={clampedIdx >= maxCarouselIdx}
            className="tpl-cosmos-carousel-arrow"
            style={{ right: bp === 'mobile' ? '8px' : '-18px', opacity: clampedIdx >= maxCarouselIdx ? 0.3 : 0.85 }}
          >
            <ChevronRightIcon size={18} />
          </button>
        </>
      )}
    </div>
  )

  const renderContactFormCard = () => (
    <div className="tpl-cosmos-paper p-6 md:p-8" style={{ borderRadius: '20px' }}>
      <h3 className="tpl-cosmos-heading text-2xl font-medium mb-2">Send us a message</h3>
      <p className="tpl-cosmos-dimmed text-sm mb-6">
        Have a question about custom hardware, migrations, or billing? Send a note directly to our team.
      </p>
      <form onSubmit={handleContactSubmit} className="space-y-4">
        <div className={bp === 'mobile' ? 'space-y-4' : 'grid grid-cols-2 gap-4'}>
          <input
            type="text"
            required
            placeholder="Your Name"
            value={formState.name}
            onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
            className="tpl-cosmos-input w-full px-4 py-3 text-sm focus:outline-none"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={formState.email}
            onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
            className="tpl-cosmos-input w-full px-4 py-3 text-sm focus:outline-none"
          />
        </div>
        <textarea
          required
          rows={4}
          placeholder="Tell us about your workload, region, or requirements..."
          value={formState.message}
          onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
          className="tpl-cosmos-input w-full px-4 py-3 text-sm focus:outline-none"
        />
        {submitNotice && (
          <div className={`tpl-cosmos-alert p-3 text-sm ${submitNotice.ok ? 'tpl-cosmos-alert-success' : ''}`}>
            {submitNotice.text}
          </div>
        )}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="tpl-cosmos-btn tpl-cosmos-btn-filled font-semibold text-sm cursor-pointer disabled:opacity-50"
            style={{ borderRadius: '15px' }}
          >
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      </form>
    </div>
  )

  return (
    <div
      ref={rootRef}
      data-cosmos-scheme={colorScheme}
      data-cosmos-bp={bp}
      className="tpl-cosmos-root tpl-cosmos-page min-h-screen w-full antialiased relative overflow-x-hidden"
      style={
        {
          '--cosmos-primary': primaryColor,
          '--cosmos-grid-bg': `url(${gridBgUrl})`,
          '--cosmos-spotlight-bg': `url(${spotlightImg})`,
          '--cosmos-globe-bg': `url(${globeBgUrl})`,
          '--cosmos-globe-large-bg': `url(${globeLargeBgUrl})`,
          fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
        } as React.CSSProperties
      }
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

        .tpl-cosmos-root *, .tpl-cosmos-root *::before, .tpl-cosmos-root *::after {
          box-sizing: border-box;
        }
        .tpl-cosmos-root {
          --cosmos-bg: #161616;
          --cosmos-text: #c9c9c9;
          --cosmos-heading: #ffffff;
          --cosmos-dimmed: #828282;
          --cosmos-paper-bg: radial-gradient(circle, #141414, #1d1d1d);
          --cosmos-paper-border: #252525;
          --cosmos-paper-shadow: 0 6px 10px rgba(0, 0, 0, 0.1);
          --cosmos-plain-bg: #131313;
          --cosmos-plain-border: #1d1d1d;
          --cosmos-plain-text: #ffffff;
          --cosmos-hover-bg: #131313;
          --cosmos-footer-bg: #0f0f0f;
          --cosmos-footer-link: #a6a7ab;
          --cosmos-divider: #252525;
          --cosmos-dot-border: #323a2f;
          background-color: var(--cosmos-bg);
          color: var(--cosmos-text);
          background-image: var(--cosmos-grid-bg);
          background-repeat: no-repeat;
          background-position: top center;
          transition: background-color 0.25s ease, color 0.25s ease;
        }
        .tpl-cosmos-root[data-cosmos-scheme="light"] {
          --cosmos-bg: #ffffff;
          --cosmos-text: #383838;
          --cosmos-heading: #0a0a0a;
          --cosmos-dimmed: #6e6e6e;
          --cosmos-paper-bg: #f8f8f8;
          --cosmos-paper-border: #e0e0e0;
          --cosmos-paper-shadow: 0 6px 10px hsla(0, 0%, 59%, 0.1);
          --cosmos-plain-bg: #ffffff;
          --cosmos-plain-border: #d3d3d3;
          --cosmos-plain-text: #000000;
          --cosmos-hover-bg: #eeeeee;
          --cosmos-footer-bg: #ffffff;
          --cosmos-footer-link: #5c5f66;
          --cosmos-divider: #ececec;
          --cosmos-dot-border: #d2e5cd;
        }
        .tpl-cosmos-root::before,
        .tpl-cosmos-root::after {
          content: "";
          position: absolute;
          top: -2rem;
          width: 50rem;
          max-width: 75vw;
          height: 100%;
          max-height: 1100px;
          background-image: var(--cosmos-spotlight-bg);
          background-repeat: no-repeat;
          background-size: contain;
          pointer-events: none;
          z-index: 0;
        }
        .tpl-cosmos-root::before {
          left: 0;
          transform: scaleX(-1);
        }
        .tpl-cosmos-root::after {
          right: 0;
        }

        .tpl-cosmos-heading { color: var(--cosmos-heading); }
        .tpl-cosmos-dimmed { color: var(--cosmos-dimmed); }
        .tpl-cosmos-accent { color: var(--cosmos-primary); }
        .tpl-cosmos-accent-bg { background-color: var(--cosmos-primary); }

        .tpl-cosmos-paper {
          background: var(--cosmos-paper-bg);
          border: 1px solid var(--cosmos-paper-border);
          box-shadow: var(--cosmos-paper-shadow);
          backdrop-filter: blur(10px);
          border-radius: 20px;
          transition: transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
        }
        .tpl-cosmos-paper-hover:hover {
          transform: scale(1.01);
        }

        .tpl-cosmos-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 0.6rem 1.6rem;
          border-radius: 15px;
          font-weight: 600;
          font-size: 15px;
          transition: all 0.3s ease;
          cursor: pointer;
          text-decoration: none;
          border: 1px solid transparent;
        }
        .tpl-cosmos-btn-filled {
          background-color: var(--cosmos-primary);
          color: #ffffff;
        }
        .tpl-cosmos-btn-filled:hover {
          box-shadow: 0 0 12px rgba(163, 105, 249, 0.35);
          filter: brightness(1.05);
        }
        .tpl-cosmos-btn-plain {
          background-color: var(--cosmos-plain-bg);
          border-color: var(--cosmos-plain-border);
          color: var(--cosmos-plain-text);
        }
        .tpl-cosmos-btn-plain:hover {
          box-shadow: 0 0 10px hsla(300, 1%, 42%, 0.2);
        }
        .tpl-cosmos-btn-subtle {
          background: transparent;
          color: var(--cosmos-plain-text);
        }
        .tpl-cosmos-btn-subtle:hover {
          background-color: var(--cosmos-plain-bg);
          box-shadow: 0 0 10px hsla(300, 1%, 42%, 0.2);
        }
        .tpl-cosmos-btn-magic {
          position: relative;
          background: radial-gradient(circle, rgba(255,0,221,.3), rgba(215,117,243,.3), rgba(162,76,250,.3), rgba(122,45,255,.3));
          color: var(--cosmos-plain-text);
          z-index: 1;
        }
        .tpl-cosmos-btn-magic:hover {
          box-shadow: 0 0 14px rgba(160, 103, 245, 0.25);
        }
        .tpl-cosmos-btn-magic::after {
          content: "";
          position: absolute;
          top: 1px;
          left: 1px;
          right: 1px;
          bottom: 1px;
          border-radius: 13px;
          background-color: var(--cosmos-plain-bg);
          z-index: -1;
        }

        .tpl-cosmos-dropdown-item {
          transition: all 0.25s ease;
          border-radius: 10px;
          padding: 0.65rem 0.9rem;
        }
        .tpl-cosmos-dropdown-item:hover {
          background-color: var(--cosmos-hover-bg);
        }

        .tpl-cosmos-action-icon {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border-radius: 15px;
          background-color: var(--cosmos-plain-bg);
          border: 1px solid var(--cosmos-plain-border);
          color: var(--cosmos-primary);
          transition: all 0.3s ease;
          cursor: pointer;
        }
        .tpl-cosmos-action-icon:hover {
          box-shadow: 0 0 10px hsla(300, 1%, 42%, 0.22);
        }

        .tpl-cosmos-carousel-shadow {
          position: relative;
          overflow: hidden;
          user-select: none;
        }
        .tpl-cosmos-carousel-shadow::before,
        .tpl-cosmos-carousel-shadow::after {
          content: "";
          position: absolute;
          top: 0;
          bottom: 0;
          width: 15%;
          z-index: 2;
          pointer-events: none;
        }
        .tpl-cosmos-carousel-shadow::before {
          left: 0;
          background: linear-gradient(90deg, var(--cosmos-bg), transparent);
        }
        .tpl-cosmos-carousel-shadow::after {
          right: 0;
          background: linear-gradient(270deg, var(--cosmos-bg), transparent);
        }

        @keyframes tpl-cosmos-marquee-left {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        @keyframes tpl-cosmos-marquee-right {
          0% { transform: translateX(-50%); }
          100% { transform: translateX(0%); }
        }
        .tpl-cosmos-marquee-track-left {
          display: flex;
          width: max-content;
          animation: tpl-cosmos-marquee-left 38s linear infinite;
        }
        .tpl-cosmos-marquee-track-right {
          display: flex;
          width: max-content;
          animation: tpl-cosmos-marquee-right 42s linear infinite;
        }
        .tpl-cosmos-carousel-shadow:hover .tpl-cosmos-marquee-track-left,
        .tpl-cosmos-carousel-shadow:hover .tpl-cosmos-marquee-track-right {
          animation-play-state: paused;
        }

        .tpl-cosmos-segmented {
          background: var(--cosmos-paper-bg);
          border: 1px solid var(--cosmos-paper-border);
          border-radius: 15px;
          backdrop-filter: blur(10px);
          box-shadow: var(--cosmos-paper-shadow);
          padding: 6px;
          display: inline-flex;
          flex-wrap: wrap;
          gap: 4px;
        }
        .tpl-cosmos-segmented-btn {
          padding: 8px 16px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 500;
          color: var(--cosmos-text);
          transition: all 0.2s ease;
          cursor: pointer;
        }
        .tpl-cosmos-segmented-btn[data-active="true"] {
          background-color: var(--cosmos-primary);
          color: #ffffff;
        }

        .tpl-cosmos-pricing-divider {
          border-color: var(--cosmos-divider);
        }
        .tpl-cosmos-pricing-indicator {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background-color: #4ac539;
          border: 4px solid var(--cosmos-dot-border);
        }
        .tpl-cosmos-carousel-arrow {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 34px;
          height: 34px;
          border-radius: 9999px;
          background: var(--cosmos-plain-bg);
          border: 1px solid var(--cosmos-plain-border);
          color: var(--cosmos-heading);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 5;
          transition: opacity 0.2s ease, transform 0.2s ease;
        }

        .tpl-cosmos-pricing-section {
          background-image: var(--cosmos-grid-bg);
          background-repeat: no-repeat;
          background-position: 50% 100%;
        }

        .tpl-cosmos-globe-paper {
          background-image: var(--cosmos-globe-bg) !important;
          background-size: cover !important;
          background-repeat: no-repeat !important;
          background-position: 50% !important;
        }
        .tpl-cosmos-globe-large {
          background-image: var(--cosmos-globe-large-bg) !important;
          background-size: cover !important;
          background-repeat: no-repeat !important;
          background-position: 50% !important;
        }

        .tpl-cosmos-footer {
          border-radius: 20px;
          background-color: var(--cosmos-footer-bg);
          border: 1px solid var(--cosmos-paper-border);
          box-shadow: var(--cosmos-paper-shadow);
          position: relative;
          overflow: hidden;
        }
        .tpl-cosmos-footer::before,
        .tpl-cosmos-footer::after {
          content: "";
          position: absolute;
          top: 0;
          width: 40%;
          height: 100%;
          background-image: var(--cosmos-spotlight-bg);
          background-repeat: no-repeat;
          background-size: contain;
          z-index: 0;
          pointer-events: none;
        }
        .tpl-cosmos-footer::after {
          left: -26rem;
          transform: scaleX(-1);
        }
        .tpl-cosmos-footer::before {
          right: -26rem;
        }
        .tpl-cosmos-footer-link {
          display: block;
          color: var(--cosmos-footer-link);
          font-size: 14px;
          padding: 3px 0;
          transition: color 0.15s ease;
        }
        .tpl-cosmos-footer-link:hover {
          text-decoration: underline;
          color: var(--cosmos-heading);
        }

        .tpl-cosmos-input {
          border-radius: 10px;
          border: 1px solid var(--cosmos-plain-border);
          background-color: var(--cosmos-plain-bg);
          color: var(--cosmos-heading);
        }
        .tpl-cosmos-alert {
          border-radius: 10px;
          border: 1px solid var(--cosmos-plain-border);
          background-color: var(--cosmos-plain-bg);
          color: var(--cosmos-heading);
        }
        .tpl-cosmos-alert-success {
          border-color: rgba(46, 204, 113, 0.35);
          background-color: rgba(46, 204, 113, 0.1);
        }
        .tpl-cosmos-accordion-item {
          padding: 0.75rem 1rem;
          border-radius: 10px;
          border: 1px solid var(--cosmos-plain-border);
          background-color: var(--cosmos-plain-bg);
          color: var(--cosmos-heading);
        }
      `}</style>

      {/* 0. Top Announcement Bar */}
      {coupon.enabled !== false && !couponDismissed && (
        <div
          className="relative z-20 w-full flex items-center justify-center gap-2 text-white text-sm text-center"
          style={{
            backgroundColor: `color-mix(in srgb, ${primaryColor}, black 10%)`,
            padding: '0.35rem 0.8rem',
            minHeight: '30px',
          }}
        >
          <SparkleIcon size={15} className="flex-shrink-0" />
          <span>
            {coupon.text || 'Get up to 10% off on all plans. Use code'}{' '}
            <strong className="font-semibold">{coupon.code || 'NEW10'}</strong>
          </span>
          {coupon.dismissible === true && (
            <button
              type="button"
              aria-label="Dismiss announcement"
              onClick={() => setCouponDismissed(true)}
              className="absolute right-3 top-1/2 -translate-y-1/2 opacity-80 hover:opacity-100 cursor-pointer"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>
      )}

      {/* 1. Floating Navbar */}
      <header
        className="z-40 px-4"
        style={{
          position: runtime.previewMode ? 'sticky' : 'fixed',
          top: runtime.previewMode ? '14px' : navHidden ? '-100px' : '25px',
          left: 0,
          right: 0,
          transition: 'top 0.3s ease',
        }}
      >
        <div
          className="mx-auto flex items-center justify-center"
          style={{ gap: '16px', marginTop: runtime.previewMode ? '12px' : '1.2rem' }}
        >
          {bp === 'mobile' ? (
            <div
              className="tpl-cosmos-paper w-full flex items-center justify-between"
              style={{ padding: '10px 16px', borderRadius: '20px' }}
            >
              <button
                type="button"
                onClick={() => navigateToView('home')}
                className="flex items-center gap-2 cursor-pointer"
              >
                <img src={logoSrc} alt={brand.name || 'YourHost'} className="w-[38px] h-[38px] object-contain" />
              </button>
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileMenuOpen((o) => !o)}
                className="p-2 tpl-cosmos-heading cursor-pointer"
              >
                {mobileMenuOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
              </button>
            </div>
          ) : (
            <>
              <nav
                className="tpl-cosmos-paper relative flex items-center justify-between"
                style={{
                  padding: '9.6px 16px',
                  borderRadius: '20px',
                  height: '63px',
                  gap: bp === 'tablet' ? '18px' : '32px',
                }}
              >
                <button
                  type="button"
                  onClick={() => navigateToView('home')}
                  className="flex items-center flex-shrink-0 cursor-pointer"
                >
                  <img src={logoSrc} alt={brand.name || 'YourHost'} className="w-[42px] h-[42px] object-contain" />
                </button>

                <div className="flex items-center gap-6 text-[15px] font-medium">
                  <button
                    type="button"
                    onClick={() => navigateToView('home')}
                    className={`cursor-pointer transition-colors ${activeView === 'home' ? 'tpl-cosmos-heading' : 'hover:opacity-80'}`}
                  >
                    Home
                  </button>

                  <div
                    className="relative"
                    onMouseEnter={openSolutions}
                    onMouseLeave={closeSolutionsDelayed}
                  >
                    <button
                      type="button"
                      onClick={() => setSolutionsOpen((o) => !o)}
                      className="flex items-center gap-1 cursor-pointer hover:opacity-80"
                    >
                      <span>Solutions</span>
                      <ChevronDownIcon size={15} />
                    </button>

                    {solutionsOpen && (
                      <div
                        className="absolute left-0 top-full pt-3 z-50"
                        style={{ width: '540px' }}
                        onMouseEnter={openSolutions}
                        onMouseLeave={closeSolutionsDelayed}
                      >
                        <div className="tpl-cosmos-paper p-3 grid grid-cols-2 gap-1.5" style={{ borderRadius: '18px' }}>
                          {serviceItems.map((svc) => (
                            <button
                              key={svc.id}
                              type="button"
                              onClick={() => navigateToView(svc.id)}
                              className="tpl-cosmos-dropdown-item flex items-start gap-3 text-left cursor-pointer"
                            >
                              <div
                                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 tpl-cosmos-action-icon"
                                style={{ width: '34px', height: '34px', borderRadius: '10px' }}
                              >
                                {svc.icon}
                              </div>
                              <div>
                                <div className="tpl-cosmos-heading text-sm font-medium">{svc.title}</div>
                                <div className="tpl-cosmos-dimmed text-xs leading-snug mt-0.5">{svc.shortDesc}</div>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => navigateToView('home', 'pricing')}
                    className="cursor-pointer hover:opacity-80"
                  >
                    Pricing
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToView('network')}
                    className={`cursor-pointer transition-colors ${activeView === 'network' ? 'tpl-cosmos-heading' : 'hover:opacity-80'}`}
                  >
                    Network
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToView('contact-us')}
                    className={`cursor-pointer transition-colors ${activeView === 'contact-us' ? 'tpl-cosmos-heading' : 'hover:opacity-80'}`}
                  >
                    Contact
                  </button>
                </div>

                <a
                  href={sanitizeSafeUrl(nav.orderUrl || '#pricing')}
                  onClick={(e) => handleActionHref(nav.orderUrl || '#pricing', e)}
                  target={
                    !nav.orderUrl || String(nav.orderUrl).startsWith('#') ? undefined : '_blank'
                  }
                  rel={
                    !nav.orderUrl || String(nav.orderUrl).startsWith('#') ? undefined : 'noreferrer'
                  }
                  className="tpl-cosmos-btn tpl-cosmos-btn-filled flex-shrink-0"
                  style={{ height: '42px', padding: '0 24px', borderRadius: '15px' }}
                >
                  {nav.orderLabel || 'Order'}
                </a>
              </nav>

              <a
                href={sanitizeSafeUrl(nav.supportUrl || '#view:knowledgebase')}
                onClick={(e) => handleActionHref(nav.supportUrl || '#view:knowledgebase', e)}
                aria-label="Knowledgebase & Support"
                className="tpl-cosmos-paper flex items-center justify-center tpl-cosmos-heading hover:scale-[1.03]"
                style={{ width: '63px', height: '63px', borderRadius: '20px' }}
              >
                <LifebuoyIcon size={22} />
              </a>
            </>
          )}
        </div>

        {/* Mobile Drawer */}
        {bp === 'mobile' && mobileMenuOpen && (
          <div className="tpl-cosmos-paper mt-2 p-4 space-y-3" style={{ borderRadius: '20px' }}>
            <div className="flex flex-col gap-2 text-base font-medium tpl-cosmos-heading">
              <button type="button" onClick={() => navigateToView('home')} className="text-left py-1.5 cursor-pointer">
                Home
              </button>
              <button
                type="button"
                onClick={() => setMobileServicesOpen((o) => !o)}
                className="flex items-center justify-between py-1.5 cursor-pointer"
              >
                <span>Services</span>
                <ChevronDownIcon size={16} />
              </button>
              {mobileServicesOpen && (
                <div className="pl-3 space-y-1.5 border-l tpl-cosmos-pricing-divider text-sm tpl-cosmos-dimmed">
                  {serviceItems.map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => navigateToView(svc.id)}
                      className="block w-full text-left py-1 cursor-pointer hover:opacity-100"
                    >
                      {svc.title}
                    </button>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => navigateToView('home', 'pricing')} className="text-left py-1.5 cursor-pointer">
                Pricing
              </button>
              <button type="button" onClick={() => navigateToView('network')} className="text-left py-1.5 cursor-pointer">
                Network
              </button>
              <button type="button" onClick={() => navigateToView('contact-us')} className="text-left py-1.5 cursor-pointer">
                Contact
              </button>
              <button type="button" onClick={() => navigateToView('blog')} className="text-left py-1.5 cursor-pointer">
                Blog
              </button>
              <button type="button" onClick={() => navigateToView('knowledgebase')} className="text-left py-1.5 cursor-pointer">
                Knowledgebase
              </button>
            </div>
            <a
              href={sanitizeSafeUrl(nav.orderUrl || '#pricing')}
              onClick={(e) => handleActionHref(nav.orderUrl || '#pricing', e)}
              target={!nav.orderUrl || String(nav.orderUrl).startsWith('#') ? undefined : '_blank'}
              rel={!nav.orderUrl || String(nav.orderUrl).startsWith('#') ? undefined : 'noreferrer'}
              className="tpl-cosmos-btn tpl-cosmos-btn-filled w-full text-center"
            >
              {nav.orderLabel || 'Order'}
            </a>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="relative z-10" style={{ paddingTop: runtime.previewMode ? '36px' : '118px' }}>
        {activeView === 'home' && (
          <>
            {/* 2. Hero + Panel Mockup */}
            <section className="mx-auto px-4 text-center" style={{ maxWidth: '1200px', paddingTop: '24px' }}>
              {hero.badgeEnabled !== false && (
                <div className="flex justify-center mb-6">
                  <a
                    href={sanitizeSafeUrl(hero.badgeUrl || '#view:vps')}
                    onClick={(e) => handleActionHref(hero.badgeUrl || '#view:vps', e)}
                    className="tpl-cosmos-paper inline-flex items-center gap-2.5 text-xs tracking-wider font-medium"
                    style={{ padding: '7px 16px', borderRadius: '20px' }}
                  >
                    <SparkleIcon size={14} className="tpl-cosmos-accent" />
                    <span className="tpl-cosmos-dimmed">{hero.badgeText || 'GET 50% OFF ALL VPS'}</span>
                    <ArrowRightIcon size={14} className="tpl-cosmos-dimmed" />
                  </a>
                </div>
              )}

              <h1
                className="tpl-cosmos-heading mx-auto"
                style={{
                  fontSize: bp === 'mobile' ? '38.4px' : '54.4px',
                  fontWeight: 500,
                  lineHeight: 1.2,
                  letterSpacing: '-0.02em',
                }}
              >
                {hero.headlineLine1 || 'Expert hosting,'}
                <span className="block tpl-cosmos-accent">{hero.headlineLine2 || 'built to outperform'}</span>
              </h1>

              <p
                className="mx-auto mt-5"
                style={{
                  maxWidth: '576px',
                  fontSize: bp === 'mobile' ? '16px' : '18px',
                  lineHeight: 1.6,
                }}
              >
                {hero.subheadline ||
                  'Deploy high-performance VPS, dedicated servers, and web hosting in seconds with enterprise reliability and 24/7 support.'}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 mt-8 mb-14 relative">
                <a
                  href={sanitizeSafeUrl(hero.primaryCtaUrl || '#pricing')}
                  onClick={(e) => handleActionHref(hero.primaryCtaUrl || '#pricing', e)}
                  className="tpl-cosmos-btn tpl-cosmos-btn-magic"
                  style={{ height: '48px' }}
                >
                  {hero.primaryCtaLabel || 'View pricing'}
                </a>

                <div
                  className="relative"
                  onMouseEnter={openHeroServices}
                  onMouseLeave={closeHeroServicesDelayed}
                >
                  <button
                    type="button"
                    onClick={() => setHeroServicesOpen((o) => !o)}
                    className="tpl-cosmos-btn tpl-cosmos-btn-plain"
                    style={{ height: '48px' }}
                  >
                    <span>{hero.secondaryCtaLabel || 'Our services'}</span>
                    <ChevronDownIcon size={16} />
                  </button>

                  {heroServicesOpen && (
                    <div
                      className="absolute left-1/2 -translate-x-1/2 top-full pt-3 z-30 text-left"
                      style={{ width: bp === 'mobile' ? '320px' : '540px' }}
                      onMouseEnter={openHeroServices}
                      onMouseLeave={closeHeroServicesDelayed}
                    >
                      <div
                        className={`tpl-cosmos-paper p-3 ${bp === 'mobile' ? 'space-y-1.5' : 'grid grid-cols-2 gap-1.5'}`}
                        style={{ borderRadius: '18px' }}
                      >
                        {serviceItems.map((svc) => (
                          <button
                            key={svc.id}
                            type="button"
                            onClick={() => navigateToView(svc.id)}
                            className="tpl-cosmos-dropdown-item flex items-start gap-3 text-left w-full cursor-pointer"
                          >
                            <div
                              className="tpl-cosmos-action-icon flex-shrink-0 mt-0.5"
                              style={{ width: '34px', height: '34px', borderRadius: '10px' }}
                            >
                              {svc.icon}
                            </div>
                            <div>
                              <div className="tpl-cosmos-heading text-sm font-medium">{svc.heroTitle}</div>
                              <div className="tpl-cosmos-dimmed text-xs leading-snug mt-0.5">{svc.heroDesc}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Panel Mockup Frame */}
              <div
                className="mx-auto w-full"
                style={{
                  backgroundColor: primaryColor,
                  padding: '9.6px',
                  borderRadius: '20px',
                  boxShadow: '0 20px 60px rgba(0, 0, 0, 0.45)',
                }}
              >
                <img
                  src={panelSrc}
                  alt="Control Panel Preview"
                  className="w-full h-auto block rounded-[12px]"
                />
              </div>
            </section>

            {/* 3. Partner Logo Marquee */}
            {partnersSection.enabled !== false && (
              <section className="mx-auto px-4 mt-16 mb-20" style={{ maxWidth: '1200px' }}>
                <div className="tpl-cosmos-carousel-shadow py-4">
                  <div className="tpl-cosmos-marquee-track-left items-center">
                    {[...PARTNERS, ...PARTNERS, ...PARTNERS, ...PARTNERS].map((partner, idx) => (
                      <div
                        key={`${partner.name}-${idx}`}
                        className="flex-shrink-0 flex items-center justify-center px-8"
                        style={{ filter: isDark ? 'grayscale(1)' : 'grayscale(1) invert(0.8)', opacity: 0.6 }}
                      >
                        <img
                          src={partner.src}
                          alt={partner.name}
                          style={{ height: '32px', width: `${partner.width}px`, objectFit: 'contain' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* 4. Feature Bento Grid + Support Showcase */}
            {featuresSection.enabled !== false && (
              <section className="mx-auto px-4 mb-28" style={{ maxWidth: '1200px' }}>
                <div
                  className={
                    bp === 'mobile'
                      ? 'space-y-4'
                      : bp === 'tablet'
                        ? 'grid grid-cols-2 gap-4'
                        : 'grid grid-cols-3 gap-4'
                  }
                >
                  {/* 2x2 Left Feature Cards */}
                  <div className={bp === 'mobile' ? 'space-y-4' : 'col-span-2 grid grid-cols-2 gap-4'}>
                    {features.slice(0, 4).map((feat, idx) => (
                      <div
                        key={`${feat.title}-${idx}`}
                        className="tpl-cosmos-paper tpl-cosmos-paper-hover flex flex-col justify-start"
                        style={{ padding: '32px', minHeight: '280px' }}
                      >
                        <div
                          className="tpl-cosmos-accent-bg flex items-center justify-center text-white mb-6"
                          style={{ width: '51px', height: '51px', borderRadius: '10px' }}
                        >
                          {renderFeatureIcon(feat.icon)}
                        </div>
                        <h2 className="tpl-cosmos-heading" style={{ fontSize: '22.4px', fontWeight: 500, marginBottom: '10px' }}>
                          {feat.title}
                        </h2>
                        <p className="tpl-cosmos-dimmed" style={{ fontSize: '17px', lineHeight: 1.55 }}>
                          {feat.description}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Right Tall Support Card */}
                  <div
                    className={`tpl-cosmos-paper tpl-cosmos-paper-hover relative overflow-hidden flex flex-col justify-between ${
                      bp === 'tablet' ? 'col-span-2' : ''
                    }`}
                    style={{ padding: '32px', minHeight: bp === 'mobile' ? '440px' : '580px' }}
                  >
                    <div className="relative z-10">
                      <h2 className="tpl-cosmos-heading" style={{ fontSize: '22.4px', fontWeight: 500, marginBottom: '14px' }}>
                        {supportCard.title || 'Experience the support you deserve, on every product'}
                      </h2>
                      <p className="tpl-cosmos-dimmed" style={{ fontSize: '17px', lineHeight: 1.55, marginBottom: '18px' }}>
                        {supportCard.description ||
                          'We are a team of experienced hosting experts, dedicated to providing the best hosting solutions for your service. We are committed to ensuring your service is always running smoothly.'}
                      </p>
                      <a
                        href={sanitizeSafeUrl(supportCard.linkUrl || '#view:knowledgebase')}
                        onClick={(e) => handleActionHref(supportCard.linkUrl || '#view:knowledgebase', e)}
                        className="inline-flex items-center gap-2 tpl-cosmos-accent font-semibold text-base hover:underline"
                      >
                        <span>{supportCard.linkLabel || 'Visit our knowledgebase'}</span>
                        <ArrowRightIcon size={16} />
                      </a>
                    </div>

                    <div className="relative mt-8 -mr-8 -mb-8 flex justify-end">
                      <img
                        src={supportImgSrc}
                        alt="Support Tickets"
                        className="w-[345px] max-w-full h-auto rounded-tl-xl border border-white/10 shadow-xl"
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 mt-8">
                  <a
                    href={sanitizeSafeUrl(supportCard.primaryBtnUrl || '#pricing')}
                    onClick={(e) => handleActionHref(supportCard.primaryBtnUrl || '#pricing', e)}
                    target={
                      !supportCard.primaryBtnUrl || String(supportCard.primaryBtnUrl).startsWith('#')
                        ? undefined
                        : '_blank'
                    }
                    rel={
                      !supportCard.primaryBtnUrl || String(supportCard.primaryBtnUrl).startsWith('#')
                        ? undefined
                        : 'noreferrer'
                    }
                    className="tpl-cosmos-btn tpl-cosmos-btn-plain"
                    style={{ height: '48px' }}
                  >
                    {supportCard.primaryBtnLabel || 'Order service'}
                  </a>
                  <a
                    href={sanitizeSafeUrl(supportCard.secondaryBtnUrl || '#view:blog')}
                    onClick={(e) => handleActionHref(supportCard.secondaryBtnUrl || '#view:blog', e)}
                    className="tpl-cosmos-btn tpl-cosmos-btn-subtle"
                    style={{ height: '48px' }}
                  >
                    {supportCard.secondaryBtnLabel || 'Visit blog'}
                  </a>
                </div>
              </section>
            )}

            {/* 5. Pricing Section */}
            {pricingSection.enabled !== false && (
              <section id="pricing" className="tpl-cosmos-pricing-section py-20">
                <div className="mx-auto px-4" style={{ maxWidth: '1200px' }}>
                  <div className="text-center max-w-2xl mx-auto mb-10">
                    <h2
                      className="tpl-cosmos-heading"
                      style={{ fontSize: bp === 'mobile' ? '34px' : '48px', fontWeight: 500, marginBottom: '14px' }}
                    >
                      {pricingSection.title || 'Select your plan'}
                    </h2>
                    <p className="tpl-cosmos-dimmed text-[17px] leading-relaxed">
                      {pricingSection.subtitle ||
                        'We have a plan for everyone, no matter what your needs are. View our plans and find the one that best suits you.'}
                    </p>
                  </div>

                  {/* Segmented Controls */}
                  <div className="flex flex-wrap items-center justify-center gap-4 mb-10">
                    <div className="tpl-cosmos-segmented">
                      {CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          data-active={activeCategory === cat.id}
                          onClick={() => setActiveCategory(cat.id)}
                          className="tpl-cosmos-segmented-btn"
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    <div className="tpl-cosmos-segmented">
                      {TIERS.map((tier) => (
                        <button
                          key={tier.id}
                          type="button"
                          data-active={activeTier === tier.id}
                          onClick={() => setActiveTier(tier.id)}
                          className="tpl-cosmos-segmented-btn"
                        >
                          {tier.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {renderPricingCarousel()}
                </div>
              </section>
            )}

            {/* 6. Global Infrastructure Showcase */}
            {globeSection.enabled !== false && (
              <section className="mx-auto px-4 py-24" style={{ maxWidth: '1200px' }}>
                <div
                  className={bp === 'mobile' ? 'space-y-8' : 'grid grid-cols-12 gap-10 items-center'}
                >
                  <div
                    className={`tpl-cosmos-paper tpl-cosmos-globe-paper ${bp === 'mobile' ? '' : 'col-span-5'}`}
                    style={{ padding: '32px 32px 192px', minHeight: '448px' }}
                  >
                    <div className="space-y-4">
                      {highlights.map((line, i) => {
                        const opacities = [0.85, 0.62, 0.4, 0.2, 0.15, 0.1]
                        return (
                          <p
                            key={i}
                            className="tpl-cosmos-heading"
                            style={{
                              fontSize: '22.4px',
                              fontWeight: 600,
                              lineHeight: 1.3,
                              opacity: opacities[i] ?? 0.2,
                            }}
                          >
                            {line}
                          </p>
                        )
                      })}
                    </div>
                  </div>

                  <div className={bp === 'mobile' ? '' : 'col-span-7'}>
                    <h2 className="tpl-cosmos-heading" style={{ fontSize: '28.8px', fontWeight: 500, marginBottom: '16px' }}>
                      {globeSection.title || 'Need something else?'}
                    </h2>
                    <p className="text-[18px] leading-relaxed mb-5">
                      {globeSection.paragraph1 ||
                        'Need custom hardware allocations, private networking, or multi-region high availability tailored to your workload?'}
                    </p>
                    <p className="text-[18px] leading-relaxed mb-8">
                      {globeSection.paragraph2 ||
                        'Our infrastructure team designs dedicated clusters, BGP routing, and managed failover architectures built for predictable low-latency performance worldwide.'}
                    </p>
                    {sanitizeSafeUrl(globeSection.ctaUrl || nav.discordUrl) !== '#' && (
                      <a
                        href={sanitizeSafeUrl(globeSection.ctaUrl || nav.discordUrl)}
                        onClick={(e) => handleActionHref(globeSection.ctaUrl || nav.discordUrl, e)}
                        target={
                          String(globeSection.ctaUrl || nav.discordUrl || '').startsWith('#')
                            ? undefined
                            : '_blank'
                        }
                        rel={
                          String(globeSection.ctaUrl || nav.discordUrl || '').startsWith('#')
                            ? undefined
                            : 'noreferrer'
                        }
                        className="tpl-cosmos-btn tpl-cosmos-btn-plain"
                        style={{ height: '48px' }}
                      >
                        {globeSection.ctaLabel || 'Contact Us'}
                      </a>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* 7. Dual Opposite-Direction Customer Reviews Marquees */}
            {reviewsSection.enabled !== false && reviews.length > 0 && (
              <section className="py-10 space-y-4">
                {[row1Reviews, row2Reviews.length > 0 ? row2Reviews : row1Reviews].map((list, rowIdx) => (
                  <div key={rowIdx} className="tpl-cosmos-carousel-shadow py-1">
                    <div className={rowIdx === 0 ? 'tpl-cosmos-marquee-track-left' : 'tpl-cosmos-marquee-track-right'}>
                      {[...list, ...list].map((rev, idx) => {
                        const fallbackAvatar = AVATARS[(idx + rowIdx * 10) % AVATARS.length]
                        const avatarSrc = resolveAsset(rev.avatarUrl, fallbackAvatar)
                        return (
                          <div
                            key={`${rev.title}-${idx}`}
                            className="tpl-cosmos-paper flex-shrink-0 mx-2 transition-opacity duration-200 hover:opacity-100"
                            style={{
                              width: '295px',
                              padding: '20px',
                              filter: 'grayscale(1)',
                              opacity: 0.65,
                            }}
                          >
                            <div className="flex items-center gap-3 mb-3">
                              <img
                                src={avatarSrc}
                                alt={rev.author || rev.title || 'Client'}
                                className="w-[38px] h-[38px] rounded-full object-cover flex-shrink-0"
                              />
                              {rev.author && (
                                <div className="tpl-cosmos-heading text-xs font-medium truncate">
                                  {rev.author}
                                </div>
                              )}
                            </div>
                            <h3 className="tpl-cosmos-heading text-[16px] font-semibold mb-1.5 truncate">
                              {rev.title}
                            </h3>
                            <p className="tpl-cosmos-dimmed text-[14px] leading-snug line-clamp-2">
                              {rev.quote}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* 8. Blog Section ("Read about us") */}
            {blogSection.enabled !== false && blogPosts.length > 0 && (
              <section className="mx-auto px-4" style={{ maxWidth: '1200px', paddingTop: '96px', paddingBottom: '64px' }}>
                <h2
                  className="tpl-cosmos-heading"
                  style={{ fontSize: bp === 'mobile' ? '32px' : '38.4px', fontWeight: 500, marginBottom: '32px' }}
                >
                  {blogSection.title || 'Read about us'}
                </h2>

                <div className={bp === 'mobile' ? 'space-y-4' : bp === 'tablet' ? 'grid grid-cols-2 gap-4' : 'grid grid-cols-3 gap-4'}>
                  {blogPosts.slice(0, 3).map((post, idx) => (
                    <article
                      key={`${post.slug || post.title}-${idx}`}
                      className="tpl-cosmos-paper tpl-cosmos-paper-hover flex flex-col justify-between"
                      style={{ padding: '16px', minHeight: '490px' }}
                    >
                      <div>
                        <img
                          src={resolveAsset(post.imageUrl, sampleBlogImg)}
                          alt={post.title}
                          className="w-full h-[250px] object-cover rounded-[12px] mb-5"
                        />
                        <h3 className="tpl-cosmos-heading text-[22px] font-medium leading-snug mb-2.5">
                          {post.title}
                        </h3>
                        <p className="tpl-cosmos-dimmed text-[15px] leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="inline-flex items-center gap-2 tpl-cosmos-accent font-semibold text-sm mt-6 cursor-pointer hover:underline"
                      >
                        <span>Read post</span>
                        <ArrowRightIcon size={15} />
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* 9. Bottom Globe CTA Banner */}
            {ctaBanner.enabled !== false && (
              <section className="mx-auto px-4 pb-20" style={{ maxWidth: '1200px' }}>
                <div
                  className="tpl-cosmos-paper tpl-cosmos-globe-large"
                  style={{ padding: bp === 'mobile' ? '40px 24px' : '64px 32px' }}
                >
                  <h2
                    className="tpl-cosmos-heading"
                    style={{ fontSize: bp === 'mobile' ? '30px' : '38.4px', fontWeight: 500, marginBottom: '12px' }}
                  >
                    {ctaBanner.title || 'Need something else?'}
                  </h2>
                  <p className="tpl-cosmos-dimmed text-[18px] leading-relaxed mb-8" style={{ maxWidth: '640px' }}>
                    {ctaBanner.subtitle ||
                      'Have custom infrastructure requirements or need help choosing the right tier? Reach out to our team anytime.'}
                  </p>

                  {(() => {
                    const primaryCta = ctaBanner.ctaUrl || nav.discordUrl
                    const hasPrimary = sanitizeSafeUrl(primaryCta) !== '#'
                    const hasTicket = sanitizeSafeUrl(ctaBanner.ticketUrl) !== '#'
                    if (!hasPrimary && !hasTicket) return null
                    const isPrimaryInternal = String(primaryCta || '').startsWith('#')
                    return (
                      <div className="flex items-center gap-1.5">
                        {hasPrimary && (
                          <a
                            href={sanitizeSafeUrl(primaryCta)}
                            onClick={(e) => handleActionHref(primaryCta, e)}
                            target={isPrimaryInternal ? undefined : '_blank'}
                            rel={isPrimaryInternal ? undefined : 'noreferrer'}
                            className="tpl-cosmos-btn tpl-cosmos-btn-plain"
                            style={{
                              borderRadius: hasTicket ? '15px 6px 6px 15px' : '15px',
                              height: '54px',
                              padding: '0 24px',
                            }}
                          >
                            {!isPrimaryInternal && <DiscordIcon size={18} />}
                            <span>{ctaBanner.ctaLabel || 'Contact Us'}</span>
                          </a>
                        )}
                        {hasTicket && (
                          <a
                            href={sanitizeSafeUrl(ctaBanner.ticketUrl)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Create support ticket"
                            className="tpl-cosmos-btn tpl-cosmos-btn-plain flex items-center justify-center"
                            style={{
                              borderRadius: hasPrimary ? '6px 15px 15px 6px' : '15px',
                              width: '54px',
                              height: '54px',
                              padding: 0,
                            }}
                          >
                            <HeadsetIcon size={20} />
                          </a>
                        )}
                      </div>
                    )
                  })()}
                </div>
              </section>
            )}

            {/* Optional Embedded Contact Form on Home */}
            {contact.enabled !== false && contact.showOnHome === true && (
              <section className="mx-auto px-4 pb-20" style={{ maxWidth: '900px' }}>
                {renderContactFormCard()}
              </section>
            )}
          </>
        )}

        {/* Service Sub-Views (/vps, /dedicated, /colocation, /website-hosting) */}
        {(activeView === 'vps' ||
          activeView === 'dedicated' ||
          activeView === 'colocation' ||
          activeView === 'website-hosting') && (() => {
          const meta = SERVICE_PAGES[activeView]
          return (
            <section className="mx-auto px-4 py-12 space-y-20" style={{ maxWidth: '1200px' }}>
              <div className="text-center max-w-3xl mx-auto pt-4">
                <h1
                  className="tpl-cosmos-heading"
                  style={{ fontSize: bp === 'mobile' ? '36px' : '54.4px', fontWeight: 500, lineHeight: 1.2 }}
                >
                  {meta.line1}
                  <span className="block tpl-cosmos-accent">{meta.line2}</span>
                </h1>
                <p className="mt-4 text-[18px] leading-relaxed">{meta.subtitle}</p>
                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => {
                      const el = rootRef.current?.querySelector('#service-plans')
                      if (el) el.scrollIntoView({ behavior: 'smooth' })
                    }}
                    className="tpl-cosmos-btn tpl-cosmos-btn-magic"
                    style={{ height: '48px' }}
                  >
                    View pricing
                  </button>
                </div>
              </div>

              <div className={bp === 'mobile' ? 'space-y-4' : bp === 'tablet' ? 'grid grid-cols-2 gap-4' : 'grid grid-cols-3 gap-4'}>
                {meta.features.map((f, idx) => (
                  <div key={idx} className="tpl-cosmos-paper tpl-cosmos-paper-hover p-7">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="tpl-cosmos-accent">{renderFeatureIcon(['rocket', 'shield', 'user', 'headset'][idx % 4])}</div>
                      <h2 className="tpl-cosmos-heading text-[18px] font-medium">{f.title}</h2>
                    </div>
                    <p className="tpl-cosmos-dimmed text-[15px] leading-relaxed">{f.description}</p>
                  </div>
                ))}
              </div>

              <div id="service-plans" className="space-y-8">
                <div className="text-center">
                  <h2 className="tpl-cosmos-heading text-3xl md:text-4xl font-medium mb-6">Choose Your Plan</h2>
                  <div className="flex flex-wrap items-center justify-center gap-4">
                    <div className="tpl-cosmos-segmented">
                      {(['Dallas, TX', 'New York, NY'] as const).map((loc) => (
                        <button
                          key={loc}
                          type="button"
                          data-active={serviceLocation === loc}
                          onClick={() => setServiceLocation(loc)}
                          className="tpl-cosmos-segmented-btn"
                        >
                          {loc}
                        </button>
                      ))}
                    </div>
                    <div className="tpl-cosmos-segmented">
                      {TIERS.map((tier) => (
                        <button
                          key={tier.id}
                          type="button"
                          data-active={activeTier === tier.id}
                          onClick={() => setActiveTier(tier.id)}
                          className="tpl-cosmos-segmented-btn"
                        >
                          {tier.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                {renderPricingCarousel()}
              </div>

              {/* FAQ Accordion */}
              <div className="max-w-3xl mx-auto space-y-4">
                <h2 className="tpl-cosmos-heading text-3xl font-medium text-center mb-8">Frequently Asked Questions</h2>
                {faqs.map((item, idx) => {
                  const open = openFaqIdx === idx
                  return (
                    <div key={idx} className="tpl-cosmos-accordion-item">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(open ? null : idx)}
                        className="w-full flex items-center justify-between text-left font-medium py-1.5 cursor-pointer"
                      >
                        <span>{item.question}</span>
                        <ChevronDownIcon
                          size={18}
                          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {open && <p className="tpl-cosmos-dimmed text-sm leading-relaxed pt-2 pb-1">{item.answer}</p>}
                    </div>
                  )
                })}
              </div>

              {/* About & Custom CTA */}
              <div className="tpl-cosmos-paper p-8 space-y-4">
                <h2 className="tpl-cosmos-heading text-2xl font-medium">{meta.aboutTitle}</h2>
                <p className="tpl-cosmos-dimmed leading-relaxed">{meta.aboutBody}</p>
              </div>

              <div className="tpl-cosmos-paper tpl-cosmos-globe-large p-10">
                <h2 className="tpl-cosmos-heading text-3xl font-medium mb-3">{meta.ctaTitle}</h2>
                <p className="tpl-cosmos-dimmed text-base max-w-2xl mb-6">{meta.ctaSubtitle}</p>
                {sanitizeSafeUrl(nav.discordUrl) !== '#' && (
                  <a
                    href={sanitizeSafeUrl(nav.discordUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="tpl-cosmos-btn tpl-cosmos-btn-plain"
                  >
                    <DiscordIcon size={18} />
                    <span>Join the Discord</span>
                  </a>
                )}
              </div>
            </section>
          )
        })()}

        {/* Network View */}
        {activeView === 'network' && (
          <section className="mx-auto px-4 py-12 space-y-16" style={{ maxWidth: '1200px' }}>
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="tpl-cosmos-heading" style={{ fontSize: bp === 'mobile' ? '36px' : '54.4px', fontWeight: 500 }}>
                Global Network <span className="block tpl-cosmos-accent">Infrastructure</span>
              </h1>
              <p className="mt-4 text-[18px]">
                Experience unparalleled performance and reliability with our cutting-edge network infrastructure.
              </p>
            </div>

            <div className={bp === 'mobile' ? 'grid grid-cols-2 gap-4' : 'grid grid-cols-4 gap-4'}>
              {[
                { label: 'Network Uptime', value: '99.99% SLA' },
                { label: 'Global PoPs', value: '25+' },
                { label: 'Bandwidth Capacity', value: '100 Tbps' },
                { label: 'DDoS Protection', value: 'Up to 10 Tbps' },
              ].map((stat) => (
                <div key={stat.label} className="tpl-cosmos-paper p-6 text-center">
                  <div className="tpl-cosmos-accent text-2xl font-bold mb-1">{stat.value}</div>
                  <div className="tpl-cosmos-dimmed text-sm">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="tpl-cosmos-paper tpl-cosmos-globe-large p-8 md:p-12 space-y-4">
              <h2 className="tpl-cosmos-heading text-3xl font-medium">Global Network Map</h2>
              <p className="tpl-cosmos-dimmed max-w-2xl leading-relaxed">
                Our network spans across multiple continents, ensuring low-latency connections and high availability for your services. With strategically placed Points of Presence (PoPs), we provide optimal performance for users worldwide.
              </p>
            </div>

            <div className="tpl-cosmos-paper p-8 space-y-4">
              <h2 className="tpl-cosmos-heading text-2xl font-medium">About our network</h2>
              <p className="tpl-cosmos-dimmed leading-relaxed">
                Our network infrastructure is built on cutting-edge technology, utilising state-of-the-art hardware and software solutions to ensure maximum uptime and performance. We employ redundant systems, Tier 1 transit providers, and automated failover mechanisms to maintain continuous service availability.
              </p>
            </div>
          </section>
        )}

        {/* Blog Index View */}
        {activeView === 'blog' && (
          <section className="mx-auto px-4 py-12 space-y-10" style={{ maxWidth: '1200px' }}>
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <h1 className="tpl-cosmos-heading text-4xl md:text-5xl font-medium">Our Blog</h1>
              <p className="tpl-cosmos-dimmed text-[17px]">
                Stay up-to-date with the latest trends, tips, and insights in web development and hosting.
              </p>
              <div className="relative max-w-md mx-auto">
                <SearchIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 tpl-cosmos-dimmed" />
                <input
                  type="text"
                  placeholder="Search articles..."
                  value={blogSearch}
                  onChange={(e) => setBlogSearch(e.target.value)}
                  className="tpl-cosmos-input w-full pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div className={bp === 'mobile' ? 'space-y-4' : bp === 'tablet' ? 'grid grid-cols-2 gap-4' : 'grid grid-cols-3 gap-4'}>
              {blogPosts
                .filter(
                  (p) =>
                    !blogSearch.trim() ||
                    String(p.title || '').toLowerCase().includes(blogSearch.toLowerCase()) ||
                    String(p.excerpt || '').toLowerCase().includes(blogSearch.toLowerCase()),
                )
                .map((post, idx) => (
                  <article key={idx} className="tpl-cosmos-paper tpl-cosmos-paper-hover p-4 flex flex-col justify-between">
                    <div>
                      <img
                        src={resolveAsset(post.imageUrl, sampleBlogImg)}
                        alt={post.title}
                        className="w-full h-[220px] object-cover rounded-[12px] mb-4"
                      />
                      <h2 className="tpl-cosmos-heading text-xl font-medium mb-2">{post.title}</h2>
                      <p className="tpl-cosmos-dimmed text-sm leading-relaxed">{post.excerpt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPost(post)}
                      className="inline-flex items-center gap-2 tpl-cosmos-accent font-semibold text-sm mt-5 cursor-pointer hover:underline"
                    >
                      <span>Read post</span>
                      <ArrowRightIcon size={15} />
                    </button>
                  </article>
                ))}
            </div>
          </section>
        )}

        {/* Knowledgebase View */}
        {activeView === 'knowledgebase' && (() => {
          const kbCats = ['All', 'Getting Started', 'Troubleshooting', 'SEO', 'Maintenance', 'Analytics', 'WordPress']
          const filteredKb = KNOWLEDGEBASE_ARTICLES.filter((a) => {
            const catOk = kbCategory === 'All' || a.category === kbCategory
            const q = kbSearch.trim().toLowerCase()
            const searchOk = !q || a.title.toLowerCase().includes(q) || a.excerpt.toLowerCase().includes(q)
            return catOk && searchOk
          })
          const perPage = 6
          const totalPages = Math.max(1, Math.ceil(filteredKb.length / perPage))
          const pageItems = filteredKb.slice((kbPage - 1) * perPage, kbPage * perPage)

          return (
            <section className="mx-auto px-4 py-12 space-y-10" style={{ maxWidth: '1200px' }}>
              <div className="text-center max-w-2xl mx-auto space-y-4">
                <h1 className="tpl-cosmos-heading text-4xl md:text-5xl font-medium">Knowledge Base</h1>
                <p className="tpl-cosmos-dimmed text-[17px]">
                  Find answers to common questions and learn how to use our services effectively.
                </p>
                <div className="relative max-w-md mx-auto">
                  <SearchIcon size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 tpl-cosmos-dimmed" />
                  <input
                    type="text"
                    placeholder="Search guides..."
                    value={kbSearch}
                    onChange={(e) => {
                      setKbSearch(e.target.value)
                      setKbPage(1)
                    }}
                    className="tpl-cosmos-input w-full pl-10 pr-4 py-2.5 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {kbCats.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setKbCategory(cat)
                      setKbPage(1)
                    }}
                    className={`tpl-cosmos-segmented-btn tpl-cosmos-paper ${kbCategory === cat ? 'tpl-cosmos-accent-bg text-white' : ''}`}
                    style={{ borderRadius: '12px' }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className={bp === 'mobile' ? 'space-y-4' : bp === 'tablet' ? 'grid grid-cols-2 gap-4' : 'grid grid-cols-3 gap-4'}>
                {pageItems.map((art, idx) => (
                  <div key={idx} className="tpl-cosmos-paper tpl-cosmos-paper-hover p-6 flex flex-col justify-between">
                    <div>
                      <span className="tpl-cosmos-accent text-xs font-semibold uppercase tracking-wider">{art.category}</span>
                      <h2 className="tpl-cosmos-heading text-lg font-medium mt-2 mb-2">{art.title}</h2>
                      <p className="tpl-cosmos-dimmed text-sm leading-relaxed">{art.excerpt}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedKb(art)}
                      className="inline-flex items-center gap-2 tpl-cosmos-accent font-semibold text-sm mt-5 cursor-pointer hover:underline"
                    >
                      <span>Read More</span>
                      <ArrowRightIcon size={15} />
                    </button>
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center gap-2">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setKbPage(i + 1)}
                      className="tpl-cosmos-segmented-btn tpl-cosmos-paper"
                      style={{
                        backgroundColor: kbPage === i + 1 ? primaryColor : undefined,
                        color: kbPage === i + 1 ? '#ffffff' : undefined,
                        borderRadius: '10px',
                      }}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )
        })()}

        {/* Contact Us View */}
        {activeView === 'contact-us' && (
          <section className="mx-auto px-4 py-12 space-y-12" style={{ maxWidth: '1100px' }}>
            <div className="text-center max-w-2xl mx-auto">
              <h1 className="tpl-cosmos-heading text-4xl md:text-5xl font-medium mb-3">
                {contact.title || 'Get in touch with us'}
              </h1>
              <p className="tpl-cosmos-dimmed text-[17px]">
                {contact.subtitle || "We'd love to hear from you. Here's how you can reach us."}
              </p>
            </div>

            {(String(contact.email || '').trim() ||
              sanitizeSafeUrl(contact.ticketUrl) !== '#' ||
              sanitizeSafeUrl(nav.discordUrl) !== '#') && (
              <div className={bp === 'mobile' ? 'space-y-4' : 'grid grid-cols-3 gap-4'}>
                {String(contact.email || '').trim() && (
                  <div className="tpl-cosmos-paper p-6 text-center space-y-2">
                    <div className="tpl-cosmos-accent flex justify-center"><MailIcon size={24} /></div>
                    <h2 className="tpl-cosmos-heading font-medium">Email us</h2>
                    <a href={`mailto:${String(contact.email).trim()}`} className="tpl-cosmos-accent text-sm block">
                      {String(contact.email).trim()}
                    </a>
                  </div>
                )}
                {sanitizeSafeUrl(contact.ticketUrl) !== '#' && (
                  <div className="tpl-cosmos-paper p-6 text-center space-y-2">
                    <div className="tpl-cosmos-accent flex justify-center"><HeadsetIcon size={24} /></div>
                    <h2 className="tpl-cosmos-heading font-medium">Open a ticket</h2>
                    <a
                      href={sanitizeSafeUrl(contact.ticketUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="tpl-cosmos-accent text-sm block"
                    >
                      Create a new ticket
                    </a>
                  </div>
                )}
                {sanitizeSafeUrl(nav.discordUrl) !== '#' && (
                  <div className="tpl-cosmos-paper p-6 text-center space-y-2">
                    <div className="tpl-cosmos-accent flex justify-center"><DiscordIcon size={24} /></div>
                    <h2 className="tpl-cosmos-heading font-medium">Discord</h2>
                    <a
                      href={sanitizeSafeUrl(nav.discordUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="tpl-cosmos-accent text-sm block"
                    >
                      Join our Discord
                    </a>
                  </div>
                )}
              </div>
            )}

            {contact.enabled !== false && renderContactFormCard()}
          </section>
        )}

        {/* Careers View */}
        {activeView === 'careers' && (
          <section className="mx-auto px-4 py-12 space-y-10" style={{ maxWidth: '1000px' }}>
            <div className="text-center max-w-2xl mx-auto">
              <h1 className="tpl-cosmos-heading text-4xl md:text-5xl font-medium mb-3">Join Our Team</h1>
              <p className="tpl-cosmos-dimmed text-[17px]">
                Be part of something special. Join us in shaping the future of hosting.
              </p>
            </div>
            <div className="space-y-6">
              {CAREERS_ROLES.map((role) => (
                <div key={role.title} className="tpl-cosmos-paper p-8 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="tpl-cosmos-heading text-2xl font-medium">{role.title}</h2>
                    <span className="tpl-cosmos-accent font-semibold text-sm">{role.salary}</span>
                  </div>
                  <p className="tpl-cosmos-dimmed text-sm">{role.summary}</p>
                  <div className={bp === 'mobile' ? 'space-y-4' : 'grid grid-cols-2 gap-6'}>
                    <div>
                      <h3 className="tpl-cosmos-heading text-sm font-semibold mb-2">Responsibilities</h3>
                      <ul className="list-disc pl-5 text-sm tpl-cosmos-dimmed space-y-1">
                        {role.responsibilities.map((r) => <li key={r}>{r}</li>)}
                      </ul>
                    </div>
                    <div>
                      <h3 className="tpl-cosmos-heading text-sm font-semibold mb-2">Requirements</h3>
                      <ul className="list-disc pl-5 text-sm tpl-cosmos-dimmed space-y-1">
                        {role.requirements.map((r) => <li key={r}>{r}</li>)}
                      </ul>
                    </div>
                  </div>
                  {sanitizeSafeUrl(nav.discordUrl) !== '#' && (
                    <a
                      href={sanitizeSafeUrl(nav.discordUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="tpl-cosmos-btn tpl-cosmos-btn-plain mt-2"
                    >
                      Apply via Discord
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Legal Views */}
        {(activeView === 'terms-of-service' || activeView === 'privacy-policy') && (
          <section className="mx-auto px-4 py-12" style={{ maxWidth: '900px' }}>
            <div className="tpl-cosmos-paper p-8 md:p-10 space-y-5">
              <h1 className="tpl-cosmos-heading text-3xl md:text-4xl font-medium">
                {activeView === 'terms-of-service' ? 'Terms of Service' : 'Privacy Policy'}
              </h1>
              <p className="tpl-cosmos-dimmed leading-relaxed text-sm">
                {brand.name || 'YourHost'} provides infrastructure and hosting services under strict uptime, security, and acceptable-use standards. Services may not be used for unlawful activity, unauthorized network scanning, or abusive traffic generation.
              </p>
              <p className="tpl-cosmos-dimmed leading-relaxed text-sm">
                We process account and operational telemetry solely to provision, secure, and support your hosting services, and retain personal records only for as long as necessary to fulfill service and legal obligations.
              </p>
              <button
                type="button"
                onClick={() => navigateToView('home')}
                className="tpl-cosmos-btn tpl-cosmos-btn-plain text-sm"
              >
                Back to Home
              </button>
            </div>
          </section>
        )}
      </main>

      {/* 10. Footer */}
      <div style={{ padding: bp === 'mobile' ? '16px' : '32px' }}>
        <footer className="tpl-cosmos-footer" style={{ padding: bp === 'mobile' ? '40px 20px' : '64px 0' }}>
          <div className="relative z-10 mx-auto px-4" style={{ maxWidth: '1200px' }}>
            <div className={`flex justify-between gap-10 ${bp !== 'desktop' ? 'flex-col' : 'flex-row'}`}>
              {/* Left Brand & Socials */}
              <div style={{ maxWidth: '320px' }}>
                <button
                  type="button"
                  onClick={() => navigateToView('home')}
                  className="mb-4 cursor-pointer"
                >
                  <img src={logoSrc} alt={brand.name || 'YourHost'} className="w-[50px] h-[50px] object-contain" />
                </button>
                <p className="tpl-cosmos-dimmed text-sm leading-relaxed mb-6">
                  {brand.tagline ||
                    'High-performance cloud, VPS, and dedicated hosting built for speed, reliability, and scale.'}
                </p>
                <div className="flex flex-wrap gap-2.5 max-w-[200px]">
                  {sanitizeSafeUrl(nav.discordUrl) !== '#' && (
                    <a aria-label="Discord" href={sanitizeSafeUrl(nav.discordUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-action-icon">
                      <DiscordIcon size={17} />
                    </a>
                  )}
                  {sanitizeSafeUrl(socials.xUrl) !== '#' && (
                    <a aria-label="X" href={sanitizeSafeUrl(socials.xUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-action-icon">
                      <BrandXIcon size={16} />
                    </a>
                  )}
                  {sanitizeSafeUrl(socials.instagramUrl) !== '#' && (
                    <a aria-label="Instagram" href={sanitizeSafeUrl(socials.instagramUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-action-icon">
                      <BrandInstagramIcon size={17} />
                    </a>
                  )}
                  {sanitizeSafeUrl(socials.facebookUrl) !== '#' && (
                    <a aria-label="Facebook" href={sanitizeSafeUrl(socials.facebookUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-action-icon">
                      <BrandFacebookIcon size={17} />
                    </a>
                  )}
                  {sanitizeSafeUrl(socials.tiktokUrl) !== '#' && (
                    <a aria-label="TikTok" href={sanitizeSafeUrl(socials.tiktokUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-action-icon">
                      <BrandTiktokIcon size={17} />
                    </a>
                  )}
                  {sanitizeSafeUrl(socials.youtubeUrl) !== '#' && (
                    <a aria-label="YouTube" href={sanitizeSafeUrl(socials.youtubeUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-action-icon">
                      <BrandYoutubeIcon size={17} />
                    </a>
                  )}
                  {String(contact.email || '').trim() && (
                    <a aria-label="Email" href={`mailto:${String(contact.email).trim()}`} className="tpl-cosmos-action-icon">
                      <MailIcon size={17} />
                    </a>
                  )}
                </div>
              </div>

              {/* Right Link Groups */}
              <div className={`flex flex-wrap ${bp === 'mobile' ? 'gap-8' : 'gap-16'}`}>
                <div className="min-w-[140px]">
                  <h4 className="tpl-cosmos-heading text-xs font-bold uppercase tracking-wider mb-3">GENERAL</h4>
                  <button type="button" onClick={() => navigateToView('home')} className="tpl-cosmos-footer-link cursor-pointer">Home</button>
                  <button type="button" onClick={() => navigateToView('home', 'pricing')} className="tpl-cosmos-footer-link cursor-pointer">Pricing</button>
                  <button type="button" onClick={() => navigateToView('blog')} className="tpl-cosmos-footer-link cursor-pointer">Blog</button>
                  <button type="button" onClick={() => navigateToView('contact-us')} className="tpl-cosmos-footer-link cursor-pointer">Contact us</button>
                  <button type="button" onClick={() => navigateToView('knowledgebase')} className="tpl-cosmos-footer-link cursor-pointer">Knowledgebase</button>
                  {sanitizeSafeUrl(contact.ticketUrl) !== '#' && (
                    <a href={sanitizeSafeUrl(contact.ticketUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-footer-link">Create a ticket</a>
                  )}
                  {sanitizeSafeUrl(nav.discordUrl) !== '#' && (
                    <a href={sanitizeSafeUrl(nav.discordUrl)} target="_blank" rel="noreferrer" className="tpl-cosmos-footer-link">Join our Discord</a>
                  )}
                  <button type="button" onClick={() => navigateToView('careers')} className="tpl-cosmos-footer-link cursor-pointer">Careers</button>
                </div>

                <div className="min-w-[140px]">
                  <h4 className="tpl-cosmos-heading text-xs font-bold uppercase tracking-wider mb-3">OUR SERVICES</h4>
                  <button type="button" onClick={() => navigateToView('dedicated')} className="tpl-cosmos-footer-link cursor-pointer">Dedicated Servers</button>
                  <button type="button" onClick={() => navigateToView('vps')} className="tpl-cosmos-footer-link cursor-pointer">VPS Servers</button>
                  <button type="button" onClick={() => navigateToView('colocation')} className="tpl-cosmos-footer-link cursor-pointer">Colocation</button>
                  <button type="button" onClick={() => navigateToView('website-hosting')} className="tpl-cosmos-footer-link cursor-pointer">Website Hosting</button>
                  <button type="button" onClick={() => navigateToView('network')} className="tpl-cosmos-footer-link cursor-pointer">Our Network</button>
                </div>

                <div className="min-w-[140px]">
                  <h4 className="tpl-cosmos-heading text-xs font-bold uppercase tracking-wider mb-3">LEGAL</h4>
                  <button type="button" onClick={() => navigateToView('terms-of-service')} className="tpl-cosmos-footer-link cursor-pointer">Terms of Service</button>
                  <button type="button" onClick={() => navigateToView('privacy-policy')} className="tpl-cosmos-footer-link cursor-pointer">Privacy Policy</button>
                </div>
              </div>
            </div>

            {/* Bottom Row */}
            <div className="mt-12 pt-6 border-t tpl-cosmos-pricing-divider flex flex-wrap items-center justify-between gap-4">
              <p className="tpl-cosmos-dimmed text-sm">
                {brand.copyright || '© 2026 YourHost. All rights reserved.'}
              </p>

              <div className="flex items-center gap-2.5 relative">
                <button
                  type="button"
                  aria-label="Toggle color scheme"
                  onClick={() => setColorScheme((m) => (m === 'dark' ? 'light' : 'dark'))}
                  className="tpl-cosmos-action-icon tpl-cosmos-heading"
                >
                  {isDark ? <MoonIcon size={17} /> : <SunIcon size={17} />}
                </button>

                <div className="relative">
                  <button
                    type="button"
                    aria-label="Select language"
                    onClick={() => setLangOpen((o) => !o)}
                    className="tpl-cosmos-action-icon"
                  >
                    <img src={langEnImg} alt="English" className="w-4 h-4 rounded-full object-cover" />
                  </button>
                  {langOpen && (
                    <div className="tpl-cosmos-paper absolute right-0 bottom-full mb-2 p-1.5 min-w-[120px] z-30" style={{ borderRadius: '12px' }}>
                      <button
                        type="button"
                        onClick={() => setLangOpen(false)}
                        className="tpl-cosmos-dropdown-item flex items-center gap-2 w-full text-xs tpl-cosmos-heading cursor-pointer"
                      >
                        <img src={langEnImg} alt="English" className="w-4 h-4 rounded-full" />
                        <span>English</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Blog Article Reader Modal */}
      {selectedPost && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedPost(null)}
        >
          <div
            className="tpl-cosmos-paper max-w-2xl w-full p-6 md:p-8 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 className="tpl-cosmos-heading text-2xl font-medium">{selectedPost.title}</h2>
              <button type="button" onClick={() => setSelectedPost(null)} className="tpl-cosmos-dimmed p-1 cursor-pointer">
                <CloseIcon size={20} />
              </button>
            </div>
            <img
              src={resolveAsset(selectedPost.imageUrl, sampleBlogImg)}
              alt={selectedPost.title}
              className="w-full h-56 object-cover rounded-[12px]"
            />
            <p className="tpl-cosmos-dimmed text-sm leading-relaxed">
              {selectedPost.content || selectedPost.excerpt}
            </p>
          </div>
        </div>
      )}

      {/* KB Article Reader Modal */}
      {selectedKb && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedKb(null)}
        >
          <div
            className="tpl-cosmos-paper max-w-xl w-full p-6 md:p-8 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="tpl-cosmos-accent text-xs font-semibold uppercase tracking-wider">{selectedKb.category}</span>
                <h2 className="tpl-cosmos-heading text-2xl font-medium mt-1">{selectedKb.title}</h2>
              </div>
              <button type="button" onClick={() => setSelectedKb(null)} className="tpl-cosmos-dimmed p-1 cursor-pointer">
                <CloseIcon size={20} />
              </button>
            </div>
            <p className="tpl-cosmos-dimmed text-sm leading-relaxed">{selectedKb.body}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default CosmosHostingTemplate
