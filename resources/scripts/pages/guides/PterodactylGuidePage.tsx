import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    ArrowTopRightOnSquareIcon,
    BookOpenIcon,
    CheckCircleIcon,
    ChevronDownIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    ClockIcon,
    CommandLineIcon,
    ExclamationTriangleIcon,
    InformationCircleIcon,
    MagnifyingGlassPlusIcon,
    ServerStackIcon,
    ShieldCheckIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline'
import Logo from '@/components/elements/Logo'
import { useStoreState } from '@/state'

const SECTIONS = [
    { id: 'prerequisites', label: 'Prerequisites' },
    { id: 'cloudflare-tunnel', label: 'Create Cloudflare Tunnel' },
    { id: 'configure-deploy', label: 'Configure Deploy Modal' },
    { id: 'live-install', label: 'Wait & Collect Credentials' },
    { id: 'cloudflare-routes', label: 'Add Tunnel Routes (HTTP)' },
    { id: 'troubleshooting', label: 'Troubleshooting' },
] as const

type SectionId = (typeof SECTIONS)[number]['id']

const CLOUDFLARE_ROUTES = [
    {
        example: 'panel.yourdomain.com',
        url: 'http://localhost:80',
        purpose: 'Pterodactyl Panel (Nginx)',
    },
    {
        example: 'node1.yourdomain.com',
        url: 'http://localhost:8080',
        purpose: 'Wings Daemon API',
    },
] as const

interface LightboxState {
    src: string
    alt: string
    caption: string
}

function CopyChip({
    value,
    accent = false,
}: {
    value: string
    accent?: boolean
}) {
    const [copied, setCopied] = useState(false)

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(value)
        } catch {
            const input = document.createElement('textarea')
            input.value = value
            input.style.position = 'fixed'
            input.style.opacity = '0'
            document.body.appendChild(input)
            input.select()
            document.execCommand('copy')
            document.body.removeChild(input)
        }
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1800)
    }

    const chipClass = accent
        ? 'bg-neutral-950 border-neutral-700/90 text-slate-100 hover:border-blue-500/40'
        : 'bg-neutral-950 border-neutral-800 text-neutral-200 hover:border-neutral-600'

    return (
        <button
            type='button'
            onClick={handleCopy}
            title={`Copy ${value}`}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-xs transition-colors cursor-pointer align-middle max-w-full ${chipClass}`}
        >
            <span className='break-all text-left'>{value}</span>
            {copied ? (
                <ClipboardDocumentCheckIcon className='w-3.5 h-3.5 text-emerald-400/80 shrink-0' />
            ) : (
                <ClipboardDocumentIcon className='w-3.5 h-3.5 text-neutral-500 shrink-0' />
            )}
        </button>
    )
}

function GuideImage({
    src,
    alt,
    caption,
    onZoom,
    compact = false,
    tall = false,
    constrainClass = '',
}: {
    src: string
    alt: string
    caption: string
    onZoom: (img: LightboxState) => void
    compact?: boolean
    tall?: boolean
    constrainClass?: string
}) {
    return (
        <figure
            className={`w-full rounded-2xl bg-neutral-950/90 border border-neutral-800 overflow-hidden ${constrainClass}`}
        >
            <button
                type='button'
                onClick={() => onZoom({ src, alt, caption })}
                className='group relative block w-full bg-black/70 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 cursor-zoom-in'
                aria-label={`Zoom image: ${alt}`}
            >
                <div
                    className={`flex items-center justify-center p-2.5 sm:p-3 ${
                        compact ? 'bg-black/80' : ''
                    }`}
                >
                    <img
                        src={src}
                        alt={alt}
                        loading='lazy'
                        className={`rounded-xl border border-neutral-800/90 object-contain transition-transform duration-200 group-hover:scale-[1.01] ${
                            tall
                                ? 'max-h-[400px] sm:max-h-[540px] w-auto max-w-full'
                                : 'w-full h-auto'
                        }`}
                    />
                </div>
                <span className='pointer-events-none absolute top-3.5 right-3.5 hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/80 border border-neutral-800 text-[11px] font-medium text-neutral-300 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm'>
                    <MagnifyingGlassPlusIcon className='w-3.5 h-3.5 text-neutral-400' />
                    Click to zoom
                </span>
            </button>
            <figcaption className='px-3.5 sm:px-4 py-2.5 border-t border-neutral-800/90 bg-neutral-950 text-xs text-neutral-400 leading-relaxed flex items-center justify-between gap-3'>
                <span className='min-w-0'>{caption}</span>
                <span className='inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 shrink-0'>
                    <MagnifyingGlassPlusIcon className='w-3 h-3 sm:hidden' />
                    <span className='sm:hidden'>Tap</span>
                    <span className='hidden sm:inline'>Click to expand</span>
                </span>
            </figcaption>
        </figure>
    )
}

function FaqItem({
    title,
    badge,
    defaultOpen = false,
    children,
}: {
    title: string
    badge?: string
    defaultOpen?: boolean
    children: React.ReactNode
}) {
    const [open, setOpen] = useState(defaultOpen)

    return (
        <div className='w-full rounded-2xl bg-neutral-950/90 border border-neutral-800 overflow-hidden'>
            <button
                type='button'
                onClick={() => setOpen(v => !v)}
                aria-expanded={open}
                className='w-full px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer'
            >
                <div className='flex flex-wrap items-center gap-2 min-w-0'>
                    <span className='text-sm font-semibold text-white leading-snug'>
                        {title}
                    </span>
                    {badge && (
                        <span className='text-[10px] font-mono font-medium px-2 py-0.5 rounded-md border bg-neutral-900 border-neutral-700/80 text-stone-300'>
                            {badge}
                        </span>
                    )}
                </div>
                <ChevronDownIcon
                    className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform duration-200 ${
                        open ? 'rotate-180 text-neutral-200' : ''
                    }`}
                />
            </button>
            {open && (
                <div className='px-4 sm:px-5 pb-4 pt-3 border-t border-neutral-800/80 bg-black/40 text-xs sm:text-sm text-neutral-300 leading-relaxed space-y-2.5'>
                    {children}
                </div>
            )}
        </div>
    )
}

export default function PterodactylGuidePage() {
    const user = useStoreState(state => state.user.data)
    const [activeSection, setActiveSection] = useState<SectionId>('prerequisites')
    const [mobileTocOpen, setMobileTocOpen] = useState(false)
    const [lightbox, setLightbox] = useState<LightboxState | null>(null)

    useEffect(() => {
        const previousTitle = document.title
        document.title = 'Pterodactyl VPS Setup Guide — Vertex'
        return () => {
            document.title = previousTitle
        }
    }, [])

    useEffect(() => {
        const updateActiveSection = () => {
            if (window.scrollY < 80) {
                setActiveSection('prerequisites')
                return
            }

            let current: SectionId = 'prerequisites'
            for (const section of SECTIONS) {
                const el = document.getElementById(section.id)
                if (!el) continue
                if (el.getBoundingClientRect().top <= 140) {
                    current = section.id
                }
            }
            setActiveSection(current)
        }

        updateActiveSection()
        window.addEventListener('scroll', updateActiveSection, { passive: true })
        return () => window.removeEventListener('scroll', updateActiveSection)
    }, [])

    useEffect(() => {
        if (!lightbox) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setLightbox(null)
        }
        const prevOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        window.addEventListener('keydown', onKeyDown)
        return () => {
            document.body.style.overflow = prevOverflow
            window.removeEventListener('keydown', onKeyDown)
        }
    }, [lightbox])

    const scrollToSection = useCallback((id: SectionId) => {
        const target = document.getElementById(id)
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' })
            setActiveSection(id)
            setMobileTocOpen(false)
            window.history.replaceState(null, '', `#${id}`)
        }
    }, [])

    const vertexHomePath = user ? '/' : '/auth/login'
    const vertexTopLabel = user ? 'Back to Dashboard' : 'Sign In'

    return (
        <div className='min-h-screen w-full min-w-0 overflow-x-clip flex flex-col font-sans text-stone-100'>
            {/* Top navigation bar */}
            <header className='sticky top-0 z-40 w-full bg-black/[0.85] backdrop-blur-md border-b border-neutral-800/80'>
                <div className='max-w-6xl w-full mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3'>
                    <div className='flex items-center gap-2.5 sm:gap-3 min-w-0'>
                        <Link
                            to={vertexHomePath}
                            className='flex items-center gap-2 sm:gap-2.5 group shrink-0'
                        >
                            <Logo className='w-5 h-5 sm:w-6 sm:h-6 text-white group-hover:scale-105 transition-transform' />
                            <span className='font-semibold text-sm sm:text-base text-white tracking-tight'>
                                Vertex
                            </span>
                        </Link>
                        <span className='text-neutral-700 select-none'>/</span>
                        <span className='inline-flex items-center gap-1.5 text-xs font-medium text-neutral-300 truncate'>
                            <BookOpenIcon className='w-3.5 h-3.5 text-blue-400/80 shrink-0' />
                            <span className='sm:hidden truncate'>Pterodactyl Guide</span>
                            <span className='hidden sm:inline truncate'>
                                Pterodactyl Setup Guide
                            </span>
                        </span>
                    </div>

                    <div className='flex items-center gap-2 sm:gap-2.5 shrink-0'>
                        <Link
                            to={vertexHomePath}
                            className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-neutral-200 hover:text-white transition-colors whitespace-nowrap'
                        >
                            {user && <ArrowLeftIcon className='w-3.5 h-3.5' />}
                            <span className='sm:hidden'>{user ? 'Dashboard' : 'Sign In'}</span>
                            <span className='hidden sm:inline'>{vertexTopLabel}</span>
                        </Link>
                        <a
                            href='https://one.dash.cloudflare.com/'
                            target='_blank'
                            rel='noreferrer'
                            className='hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-medium text-white transition-colors whitespace-nowrap'
                        >
                            <span>Cloudflare Zero Trust</span>
                            <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                        </a>
                    </div>
                </div>
            </header>

            {/* Main content container */}
            <div className='max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-12 flex-1 min-w-0'>
                {/* Mobile collapsible TOC (inline, full-width) */}
                <div className='lg:hidden w-full mb-6'>
                    <div className='w-full rounded-xl bg-neutral-950/90 border border-neutral-800 overflow-hidden'>
                        <button
                            type='button'
                            onClick={() => setMobileTocOpen(v => !v)}
                            aria-expanded={mobileTocOpen}
                            className='w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-medium text-neutral-200 cursor-pointer'
                        >
                            <span className='flex items-center gap-2 min-w-0'>
                                <BookOpenIcon className='w-4 h-4 text-neutral-400 shrink-0' />
                                <span className='shrink-0'>On this page</span>
                                <span className='text-neutral-500 font-normal truncate'>
                                    · {SECTIONS.find(s => s.id === activeSection)?.label}
                                </span>
                            </span>
                            <ChevronDownIcon
                                className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform ${
                                    mobileTocOpen ? 'rotate-180 text-neutral-200' : ''
                                }`}
                            />
                        </button>
                        {mobileTocOpen && (
                            <nav
                                aria-label='Table of contents'
                                className='px-2.5 pb-2.5 pt-1.5 border-t border-neutral-800/80 bg-black/50 space-y-0.5'
                            >
                                {SECTIONS.map(section => {
                                    const active = activeSection === section.id
                                    return (
                                        <button
                                            key={section.id}
                                            type='button'
                                            onClick={() => scrollToSection(section.id)}
                                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                                active
                                                    ? 'bg-neutral-900 text-blue-400 border-l-2 border-blue-500'
                                                    : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'
                                            }`}
                                        >
                                            {section.label}
                                        </button>
                                    )
                                })}
                            </nav>
                        )}
                    </div>
                </div>

                {/* Two-column editorial layout */}
                <div className='w-full min-w-0 flex flex-col lg:flex-row gap-8 lg:gap-10 items-start'>
                    {/* Left sticky Table of Contents (desktop) */}
                    <aside className='hidden lg:block lg:w-64 shrink-0 sticky top-24 space-y-5'>
                        <div className='rounded-xl bg-neutral-950/90 border border-neutral-800 p-4'>
                            <div className='flex items-center justify-between mb-3 pb-2.5 border-b border-neutral-800'>
                                <span className='text-[11px] font-semibold uppercase tracking-wider text-neutral-400'>
                                    On this page
                                </span>
                                <span className='inline-flex items-center gap-1 text-[11px] text-neutral-500'>
                                    <ClockIcon className='w-3.5 h-3.5 text-neutral-400' />
                                    ~4 min
                                </span>
                            </div>
                            <nav aria-label='Table of contents' className='space-y-1'>
                                {SECTIONS.map(section => {
                                    const active = activeSection === section.id
                                    return (
                                        <button
                                            key={section.id}
                                            type='button'
                                            onClick={() => scrollToSection(section.id)}
                                            className={`w-full text-left pl-3 pr-2 py-1.5 text-xs transition-colors cursor-pointer block ${
                                                active
                                                    ? 'text-blue-400 font-semibold border-l-2 border-blue-500 bg-blue-500/5 rounded-r-md'
                                                    : 'text-neutral-400 hover:text-neutral-100 border-l-2 border-transparent'
                                            }`}
                                        >
                                            {section.label}
                                        </button>
                                    )
                                })}
                            </nav>
                        </div>

                        <div className='rounded-xl bg-neutral-950/80 border border-neutral-800 p-4 space-y-2'>
                            <p className='text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-1'>
                                Links
                            </p>
                            <a
                                href='https://one.dash.cloudflare.com/'
                                target='_blank'
                                rel='noreferrer'
                                className='flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-neutral-200 hover:text-white transition-colors'
                            >
                                <span>Cloudflare Zero Trust</span>
                                <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5 text-neutral-400 shrink-0' />
                            </a>
                            <a
                                href='https://dash.cloudflare.com/'
                                target='_blank'
                                rel='noreferrer'
                                className='flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-neutral-200 hover:text-white transition-colors'
                            >
                                <span>Cloudflare DNS</span>
                                <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5 text-neutral-400 shrink-0' />
                            </a>
                            <Link
                                to={vertexHomePath}
                                className='flex items-center justify-center gap-1.5 w-full px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors'
                            >
                                <ServerStackIcon className='w-3.5 h-3.5' />
                                <span>Deploy a VPS</span>
                            </Link>
                        </div>
                    </aside>

                    {/* Right article column */}
                    <article className='w-full flex-1 min-w-0 max-w-3xl space-y-10 sm:space-y-12'>
                        {/* Article Hero / Header */}
                        <header className='space-y-4 pb-7 sm:pb-8 border-b border-neutral-800/90'>
                            <p className='text-xs font-medium text-neutral-400 tracking-wide'>
                                <span className='text-blue-400'>Guides</span>
                                <span className='mx-2 text-neutral-700'>/</span>
                                <span>Game Hosting</span>
                            </p>

                            <h1 className='text-2xl sm:text-4xl font-bold text-white tracking-tight leading-tight'>
                                How to Deploy Pterodactyl Panel + Wings on a Vertex VPS
                            </h1>

                            <p className='text-sm sm:text-base text-neutral-300 leading-relaxed'>
                                Go from a fresh Ubuntu 22.04/24.04 VPS to a live HTTPS Pterodactyl Panel and connected Wings daemon in ~5 minutes — no public IPv4 or manual Linux commands needed.
                            </p>

                            <p className='text-xs text-neutral-400 flex flex-wrap items-center gap-x-2 gap-y-1'>
                                <span>~4 min read</span>
                                <span className='text-neutral-700'>·</span>
                                <span>Ubuntu 22.04+ / Debian 11+</span>
                                <span className='text-neutral-700'>·</span>
                                <span>Free Cloudflare Tunnel</span>
                                <span className='text-neutral-700'>·</span>
                                <span>~5 min install</span>
                            </p>

                            <div className='flex flex-wrap items-center gap-x-5 gap-y-3 pt-1'>
                                <a
                                    href='https://one.dash.cloudflare.com/'
                                    target='_blank'
                                    rel='noreferrer'
                                    className='inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors'
                                >
                                    <span>Open Cloudflare Zero Trust</span>
                                    <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                                </a>
                                <div className='flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium'>
                                    <a
                                        href='https://dash.cloudflare.com/'
                                        target='_blank'
                                        rel='noreferrer'
                                        className='inline-flex items-center gap-1 text-neutral-300 hover:text-white transition-colors'
                                    >
                                        <span>Cloudflare DNS</span>
                                        <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5 text-neutral-500' />
                                    </a>
                                    <Link
                                        to={vertexHomePath}
                                        className='inline-flex items-center gap-1 text-neutral-300 hover:text-white transition-colors'
                                    >
                                        <span>Deploy a VPS</span>
                                        <ArrowRightIcon className='w-3.5 h-3.5 text-neutral-500' />
                                    </Link>
                                </div>
                            </div>
                        </header>

                        {/* Section 1: Prerequisites */}
                        <section id='prerequisites' className='scroll-mt-20 sm:scroll-mt-24 space-y-4'>
                            <h2 className='text-xl sm:text-2xl font-bold text-white tracking-tight'>
                                Prerequisites
                            </h2>
                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Before launching your deployment in Vertex, make sure you have three things ready:
                            </p>

                            <div className='rounded-2xl bg-neutral-950/90 border border-neutral-800 p-4 sm:p-5 space-y-4'>
                                <div className='flex items-start gap-3'>
                                    <CheckCircleIcon className='w-5 h-5 text-emerald-400/75 shrink-0 mt-0.5' />
                                    <div className='text-sm text-neutral-300 leading-relaxed min-w-0'>
                                        <strong className='text-white'>A Vertex VPS plan</strong> (recommended{' '}
                                        <span className='text-white font-semibold'>4 GB+ RAM</span> if running game servers alongside Panel + Wings) with{' '}
                                        <strong className='text-white'>Ubuntu 22.04+</strong>,{' '}
                                        <strong className='text-white'>Ubuntu 24.04+</strong>, or{' '}
                                        <strong className='text-white'>Debian 11/12+</strong>. Ubuntu 20.04 is EOL and lacks PHP 8.3 — if you pick it in Step 2, Step 3 will prompt you to switch automatically.
                                    </div>
                                </div>

                                <div className='flex items-start gap-3'>
                                    <CheckCircleIcon className='w-5 h-5 text-emerald-400/75 shrink-0 mt-0.5' />
                                    <div className='text-sm text-neutral-300 leading-relaxed min-w-0'>
                                        <strong className='text-white'>A free Cloudflare account</strong> (
                                        <a
                                            href='https://dash.cloudflare.com/sign-up'
                                            target='_blank'
                                            rel='noreferrer'
                                            className='text-blue-400 hover:text-blue-300 underline underline-offset-2'
                                        >
                                            sign up here
                                        </a>
                                        ) with a domain added to Cloudflare DNS (for example,{' '}
                                        <code className='font-mono text-xs px-1.5 py-0.5 rounded bg-black border border-neutral-800 text-neutral-200'>
                                            yourdomain.com
                                        </code>
                                        ).
                                    </div>
                                </div>

                                <div className='flex items-start gap-3'>
                                    <CheckCircleIcon className='w-5 h-5 text-emerald-400/75 shrink-0 mt-0.5' />
                                    <div className='text-sm text-neutral-300 leading-relaxed space-y-2.5 flex-1 min-w-0'>
                                        <div>
                                            <strong className='text-white'>Two separate subdomains in mind</strong> — one for the Panel web UI and one for the Wings daemon:
                                        </div>
                                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
                                            <div className='p-3 rounded-xl bg-black/60 border border-neutral-800/90'>
                                                <p className='text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1'>
                                                    Panel Domain
                                                </p>
                                                <p className='font-mono text-xs text-blue-400/90 break-all'>
                                                    panel.yourdomain.com
                                                </p>
                                                <p className='text-xs text-neutral-400 mt-1'>
                                                    Serves the Pterodactyl web dashboard.
                                                </p>
                                            </div>
                                            <div className='p-3 rounded-xl bg-black/60 border border-neutral-800/90'>
                                                <p className='text-[10px] font-semibold uppercase tracking-wider text-neutral-500 mb-1'>
                                                    Wings Domain
                                                </p>
                                                <p className='font-mono text-xs text-blue-400/90 break-all'>
                                                    node1.yourdomain.com
                                                </p>
                                                <p className='text-xs text-neutral-400 mt-1'>
                                                    Connects the Wings daemon to your Panel.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Section 2: Create a Cloudflare Tunnel & Copy Your Token */}
                        <section id='cloudflare-tunnel' className='scroll-mt-20 sm:scroll-mt-24 space-y-5'>
                            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2'>
                                <h2 className='text-xl sm:text-2xl font-bold text-white tracking-tight'>
                                    Create a Cloudflare Tunnel &amp; Copy Your Token
                                </h2>
                                <a
                                    href='https://one.dash.cloudflare.com/'
                                    target='_blank'
                                    rel='noreferrer'
                                    className='self-start inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors shrink-0'
                                >
                                    <span>Open Zero Trust → Tunnels</span>
                                    <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                                </a>
                            </div>

                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Cloudflare Tunnel exposes your Panel and Wings over HTTPS without needing a public IPv4 address or opening inbound firewall ports on your VPS.
                            </p>

                            <div className='grid grid-cols-1 sm:grid-cols-[210px_1fr] gap-5 items-start'>
                                <div className='order-2 sm:order-1 w-full'>
                                    <GuideImage
                                        src='/images/guides/pterodactyl/cf-sidebar-tunnels.png'
                                        alt='Cloudflare Zero Trust sidebar showing Protect & connect, Networking, and Tunnels'
                                        caption='Protect & connect → Networking → Tunnels'
                                        onZoom={setLightbox}
                                        compact
                                        constrainClass='max-w-[235px] mx-auto sm:max-w-none'
                                    />
                                </div>

                                <ol className='order-1 sm:order-2 space-y-3.5 text-sm text-neutral-300 leading-relaxed list-decimal list-outside pl-5'>
                                    <li>
                                        Open{' '}
                                        <a
                                            href='https://one.dash.cloudflare.com/'
                                            target='_blank'
                                            rel='noreferrer'
                                            className='text-blue-400 hover:text-blue-300 font-medium underline underline-offset-2'
                                        >
                                            Cloudflare Zero Trust
                                        </a>
                                        . In the left sidebar, navigate to{' '}
                                        <strong className='text-white'>
                                            Protect &amp; connect → Networking → Tunnels
                                        </strong>
                                        .
                                    </li>
                                    <li>
                                        Click <strong className='text-white'>+ Create Tunnel</strong>, select <strong className='text-white'>Cloudflared</strong>, give your tunnel a name (for example,{' '}
                                        <code className='font-mono text-xs px-1.5 py-0.5 rounded bg-neutral-950 border border-neutral-800 text-neutral-200'>
                                            ptero-node-1
                                        </code>
                                        ), and save.
                                    </li>
                                    <li>
                                        On the <strong className='text-white'>Install and run a connector</strong> screen, scroll to{' '}
                                        <strong className='text-white'>2. Install as service</strong> and click the copy icon next to the{' '}
                                        <code className='font-mono text-xs text-neutral-200 break-words'>
                                            sudo cloudflared service install &lt;token&gt;
                                        </code>{' '}
                                        command.
                                    </li>
                                </ol>
                            </div>

                            <GuideImage
                                src='/images/guides/pterodactyl/cf-create-tunnel.png'
                                alt='Cloudflare Tunnels page header with the blue + Create Tunnel button'
                                caption='Click + Create Tunnel in Cloudflare Zero Trust and select Cloudflared as the connector type.'
                                onZoom={setLightbox}
                                compact
                            />

                            <GuideImage
                                src='/images/guides/pterodactyl/cf-tunnel-token.png'
                                alt='Cloudflare Install as service command showing sudo cloudflared service install with redacted token'
                                caption='Copy the install command (or just the token) from "2. Install as service".'
                                onZoom={setLightbox}
                                compact
                            />

                            <div className='rounded-xl bg-neutral-950/90 border border-neutral-800 border-l-2 border-l-blue-400/60 p-4 flex items-start gap-3'>
                                <InformationCircleIcon className='w-5 h-5 text-blue-400/80 shrink-0 mt-0.5' />
                                <p className='text-xs sm:text-sm text-neutral-300 leading-relaxed min-w-0'>
                                    <strong className='text-white'>Note:</strong> You do <strong className='text-white'>not</strong> need to run that command manually on your VPS — paste it straight into Vertex. Vertex automatically strips{' '}
                                    <code className='font-mono text-xs text-neutral-200 break-words'>
                                        sudo cloudflared service install
                                    </code>{' '}
                                    and installs <code className='font-mono text-xs text-neutral-200'>cloudflared</code> over HTTP/2 for you.
                                </p>
                            </div>
                        </section>

                        {/* Section 3: Configure Pterodactyl in the Vertex Deploy Modal */}
                        <section id='configure-deploy' className='scroll-mt-20 sm:scroll-mt-24 space-y-5'>
                            <h2 className='text-xl sm:text-2xl font-bold text-white tracking-tight'>
                                Configure Pterodactyl in the Vertex Deploy Modal
                            </h2>

                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Open the <strong className='text-white'>Deploy VPS</strong> modal from your Vertex dashboard and follow the five-step wizard:
                            </p>

                            <div className='rounded-xl bg-neutral-950/90 border border-neutral-800 p-4 space-y-2.5 text-sm text-neutral-300'>
                                <p>
                                    <strong className='text-white'>Step 1 (Plan):</strong> Pick your VPS plan (4 GB+ RAM recommended if hosting game servers on the same node).
                                </p>
                                <p>
                                    <strong className='text-white'>Step 2 (OS &amp; Node):</strong> Choose <strong className='text-white'>Ubuntu 22.04/24.04</strong> or <strong className='text-white'>Debian 11/12</strong>. If Ubuntu 20.04 is selected, Step 3 will offer a one-click switch to a supported Ubuntu template.
                                </p>
                                <p>
                                    <strong className='text-white'>Step 3 (Apps):</strong> Select <strong className='text-white'>Pterodactyl Panel + Wings</strong> and fill out your tunnel and domain fields below.
                                </p>
                            </div>

                            <GuideImage
                                src='/images/guides/pterodactyl/deploy-modal-ptero.jpg'
                                alt='Vertex Deploy Modal Step 3 showing Pterodactyl Panel + Wings selected with tunnel token, Panel Domain, Wings Domain, and Ready to deploy Pterodactyl pill'
                                caption='Deploy Modal Step 3 (Apps): once all fields are filled, the status pill turns green ("Ready to deploy Pterodactyl").'
                                onZoom={setLightbox}
                                tall
                            />

                            <div className='rounded-2xl bg-neutral-950/90 border border-neutral-800 p-4 sm:p-5 space-y-3'>
                                <h3 className='text-xs font-semibold uppercase tracking-wider text-neutral-400'>
                                    Field Reference
                                </h3>
                                <dl className='space-y-2.5 text-sm'>
                                    <div className='p-3 rounded-xl bg-black/50 border border-neutral-800/90'>
                                        <dt className='font-semibold text-white'>Cloudflare Tunnel Token</dt>
                                        <dd className='text-xs sm:text-sm text-neutral-400 mt-0.5'>
                                            Paste what you copied from Cloudflare (either the raw token or the full{' '}
                                            <code className='font-mono text-neutral-200 break-words'>sudo cloudflared service install ...</code> command).
                                        </dd>
                                    </div>
                                    <div className='p-3 rounded-xl bg-black/50 border border-neutral-800/90'>
                                        <dt className='font-semibold text-white'>Panel Domain</dt>
                                        <dd className='text-xs sm:text-sm text-neutral-400 mt-0.5'>
                                            Enter the hostname only — <strong className='text-neutral-200'>no <code className='font-mono'>https://</code></strong> and no trailing slash (example:{' '}
                                            <code className='font-mono text-neutral-200 break-all'>panel.yourdomain.com</code>).
                                        </dd>
                                    </div>
                                    <div className='p-3 rounded-xl bg-black/50 border border-neutral-800/90'>
                                        <dt className='font-semibold text-white'>Wings Domain</dt>
                                        <dd className='text-xs sm:text-sm text-neutral-400 mt-0.5'>
                                            Must be a <strong className='text-neutral-200'>different subdomain</strong> from your Panel Domain (example:{' '}
                                            <code className='font-mono text-neutral-200 break-all'>node1.yourdomain.com</code>).
                                        </dd>
                                    </div>
                                    <div className='p-3 rounded-xl bg-black/50 border border-neutral-800/90'>
                                        <dt className='font-semibold text-white'>Admin Login</dt>
                                        <dd className='text-xs sm:text-sm text-neutral-400 mt-0.5'>
                                            Auto-filled from your Vertex account by default. Click <strong className='text-neutral-200'>Customize</strong> if you want a custom admin email, username (alphanumeric only), or first/last name.
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <GuideImage
                                src='/images/guides/pterodactyl/deploy-modal-admin.png'
                                alt='Expanded Admin Login customization fields showing Admin Email, Admin Username, First Name, and Last Name'
                                caption='Optional: click Customize to set a custom Pterodactyl admin email, username, or name.'
                                onZoom={setLightbox}
                            />

                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Continue through <strong className='text-white'>Step 4 (Credentials)</strong> to set your VPS root password, then confirm on <strong className='text-white'>Step 5 (Review &amp; Launch)</strong>.
                            </p>
                        </section>

                        {/* Section 4: Wait ~5 Minutes & Collect Your Credentials */}
                        <section id='live-install' className='scroll-mt-20 sm:scroll-mt-24 space-y-5'>
                            <h2 className='text-xl sm:text-2xl font-bold text-white tracking-tight'>
                                Wait ~5 Minutes &amp; Collect Your Credentials
                            </h2>

                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Right after you launch, Vertex redirects you to the live deployment tracker (auto-refreshing every 10 seconds). Everything is provisioned automatically over the Proxmox QEMU Guest Agent — no SSH access required:
                            </p>

                            <div className='rounded-xl bg-neutral-950/90 border border-neutral-800 p-4 space-y-2.5 text-xs sm:text-sm text-neutral-300'>
                                <div className='flex items-start gap-2.5'>
                                    <ShieldCheckIcon className='w-4 h-4 text-blue-400/80 shrink-0 mt-0.5' />
                                    <span className='min-w-0'>
                                        Installs <code className='font-mono text-neutral-200'>cloudflared</code> (HTTP/2 over IPv4), Nginx, MariaDB, Redis, PHP 8.3, Docker, Pterodactyl Panel, and Wings.
                                    </span>
                                </div>
                                <div className='flex items-start gap-2.5'>
                                    <ShieldCheckIcon className='w-4 h-4 text-blue-400/80 shrink-0 mt-0.5' />
                                    <span className='min-w-0'>
                                        Automatically creates your Location, Node, Admin account, and{' '}
                                        <code className='font-mono text-neutral-200 break-all'>/etc/pterodactyl/config.yml</code>.
                                    </span>
                                </div>
                            </div>

                            <GuideImage
                                src='/images/guides/pterodactyl/deploy-status-installing.jpg'
                                alt='Pterodactyl Auto-Deploy live status tracker showing Order Received, Provisioning VM, Installing Pterodactyl, and Live & Ready'
                                caption='Live status tracker: the page refreshes every 10 seconds while your stack installs (~5 minutes).'
                                onZoom={setLightbox}
                            />

                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Once all four stages finish, your <strong className='text-white'>Panel URL</strong>,{' '}
                                <strong className='text-white'>Admin Email</strong>,{' '}
                                <strong className='text-white'>randomly generated Admin Password</strong>, and{' '}
                                <strong className='text-white'>Wings FQDN</strong> appear on the status page — and are sent straight to your Discord DMs automatically if your Discord account is linked to Vertex.
                            </p>

                            <div className='grid grid-cols-1 md:grid-cols-2 gap-4 items-start'>
                                <GuideImage
                                    src='/images/guides/pterodactyl/deploy-status-ready.jpg'
                                    alt='Your Panel is Ready screen displaying copyable Panel URL, Admin Email, redacted Admin Password, Wings FQDN, and Open Panel button'
                                    caption='Status page when complete — click any row icon to copy your credentials.'
                                    onZoom={setLightbox}
                                    tall
                                />
                                <GuideImage
                                    src='/images/guides/pterodactyl/discord-dm-ready.png'
                                    alt='Vertex Deployments Discord DM embed with Panel URL, Admin Email, redacted Admin Password, and next steps'
                                    caption='Linked Discord accounts also receive an automatic DM with your login credentials.'
                                    onZoom={setLightbox}
                                />
                            </div>
                        </section>

                        {/* Section 5: Add Public Hostname Routes in Cloudflare */}
                        <section id='cloudflare-routes' className='scroll-mt-20 sm:scroll-mt-24 space-y-5'>
                            <div className='flex flex-wrap items-center gap-2.5'>
                                <h2 className='text-xl sm:text-2xl font-bold text-white tracking-tight'>
                                    Add Public Hostname Routes in Cloudflare
                                </h2>
                                <span className='text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-neutral-900 border border-neutral-700 text-stone-300'>
                                    Required
                                </span>
                            </div>

                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Return to your tunnel in{' '}
                                <a
                                    href='https://one.dash.cloudflare.com/'
                                    target='_blank'
                                    rel='noreferrer'
                                    className='text-blue-400 hover:text-blue-300 font-medium underline underline-offset-2'
                                >
                                    Cloudflare Zero Trust
                                </a>{' '}
                                → <strong className='text-white'>Routes</strong> →{' '}
                                <strong className='text-white'>+ Add route</strong> (<strong className='text-white'>Published application</strong>) and create two routes — one for your Panel and one for Wings:
                            </p>

                            {/* Mobile stacked route cards */}
                            <div className='sm:hidden space-y-3'>
                                {CLOUDFLARE_ROUTES.map(route => (
                                    <div
                                        key={route.url}
                                        className='rounded-xl bg-neutral-950/90 border border-neutral-800 p-4 space-y-3'
                                    >
                                        <div className='flex items-start justify-between gap-2'>
                                            <div className='min-w-0'>
                                                <p className='text-[10px] font-semibold uppercase tracking-wider text-neutral-500'>
                                                    {route.purpose}
                                                </p>
                                                <p className='font-mono text-xs text-neutral-100 break-all mt-0.5'>
                                                    {route.example}
                                                </p>
                                            </div>
                                            <span className='inline-flex items-center px-2 py-0.5 rounded-md bg-neutral-900 border border-emerald-500/25 text-emerald-400/[0.85] font-mono text-[11px] font-semibold shrink-0'>
                                                HTTP
                                            </span>
                                        </div>
                                        <div className='flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-neutral-800/80'>
                                            <CopyChip value={route.url} accent />
                                            <span className='text-[11px] text-stone-400 font-medium'>
                                                HTTP only (not HTTPS)
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Desktop copyable routes table */}
                            <div className='hidden sm:block rounded-xl bg-neutral-950/90 border border-neutral-800 overflow-hidden'>
                                <div className='overflow-x-auto'>
                                    <table className='w-full text-left border-collapse'>
                                        <thead>
                                            <tr className='border-b border-neutral-800 bg-black/50 text-[10px] font-semibold uppercase tracking-wider text-neutral-500'>
                                                <th className='py-3 px-4'>Subdomain / Example</th>
                                                <th className='py-3 px-4'>Service Type</th>
                                                <th className='py-3 px-4'>Service URL</th>
                                                <th className='py-3 px-4'>Purpose</th>
                                            </tr>
                                        </thead>
                                        <tbody className='divide-y divide-neutral-800/80 text-xs sm:text-sm'>
                                            {CLOUDFLARE_ROUTES.map(route => (
                                                <tr key={route.url}>
                                                    <td className='py-3.5 px-4 font-mono text-neutral-100 whitespace-nowrap'>
                                                        {route.example}
                                                    </td>
                                                    <td className='py-3.5 px-4 whitespace-nowrap'>
                                                        <span className='inline-flex items-center px-2 py-0.5 rounded-md bg-neutral-900 border border-emerald-500/25 text-emerald-400/[0.85] font-mono text-[11px] font-semibold'>
                                                            HTTP
                                                        </span>
                                                        <span className='ml-1.5 text-[11px] text-stone-400 font-medium'>
                                                            not HTTPS
                                                        </span>
                                                    </td>
                                                    <td className='py-3.5 px-4 whitespace-nowrap'>
                                                        <CopyChip value={route.url} accent />
                                                    </td>
                                                    <td className='py-3.5 px-4 text-neutral-300'>
                                                        {route.purpose}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Quiet warning callout */}
                            <div className='rounded-xl bg-neutral-950/90 border border-neutral-800 border-l-2 border-l-stone-400/70 p-4 flex items-start gap-3'>
                                <ExclamationTriangleIcon className='w-5 h-5 text-stone-300 shrink-0 mt-0.5' />
                                <div className='text-xs sm:text-sm text-neutral-300 leading-relaxed space-y-1 min-w-0'>
                                    <p className='font-semibold text-white'>
                                        Service Type must be HTTP (never HTTPS)
                                    </p>
                                    <p>
                                        <strong className='text-neutral-100'>Cloudflare terminates HTTPS at the edge on port 443</strong>, while Nginx (<code className='font-mono text-neutral-200'>:80</code>) and Wings (<code className='font-mono text-neutral-200'>:8080</code>) listen on plain HTTP inside your VM. Selecting <code className='font-mono text-neutral-100'>HTTPS</code> in Cloudflare causes a <code className='font-mono text-neutral-100'>502 Bad Gateway</code> error (<code className='font-mono text-xs text-neutral-400 break-words'>tls: first record does not look like a TLS handshake</code>).
                                    </p>
                                </div>
                            </div>

                            <GuideImage
                                src='/images/guides/pterodactyl/cf-tunnel-routes.png'
                                alt='Cloudflare Tunnel Routes tab showing both Published Applications mapped to http://localhost:80 for Panel and http://localhost:8080 for Wings'
                                caption='Finished Cloudflare Tunnel Routes table: Panel pointing to http://localhost:80 and Wings pointing to http://localhost:8080.'
                                onZoom={setLightbox}
                            />
                        </section>

                        {/* Section 6: Troubleshooting & Quick Checks */}
                        <section id='troubleshooting' className='scroll-mt-20 sm:scroll-mt-24 space-y-4'>
                            <h2 className='text-xl sm:text-2xl font-bold text-white tracking-tight'>
                                Troubleshooting &amp; Quick Checks
                            </h2>
                            <p className='text-sm text-neutral-300 leading-relaxed'>
                                Running into an issue after deployment? These three checks cover almost every setup snag:
                            </p>

                            <div className='space-y-3'>
                                <FaqItem
                                    title='502 Bad Gateway when opening your Panel URL'
                                    badge='Most common'
                                    defaultOpen
                                >
                                    <p>
                                        This happens when the Cloudflare Tunnel route Service Type is set to{' '}
                                        <code className='font-mono text-xs text-neutral-100'>HTTPS</code> instead of{' '}
                                        <code className='font-mono text-xs text-neutral-100'>HTTP</code>.
                                    </p>
                                    <p className='flex flex-wrap items-center gap-2'>
                                        <span>Edit both routes in Cloudflare Zero Trust so they point to</span>
                                        <CopyChip value='http://localhost:80' accent />
                                        <span>and</span>
                                        <CopyChip value='http://localhost:8080' accent />
                                        <span>using Service Type <strong className='text-white'>HTTP</strong>.</span>
                                    </p>
                                </FaqItem>

                                <FaqItem title='Red heart / Node offline in Pterodactyl Admin → Nodes'>
                                    <p>
                                        Wait <strong className='text-white'>1–2 minutes</strong> after saving the Wings route (
                                        <code className='font-mono text-xs text-neutral-200'>http://localhost:8080</code>) so Wings can complete its first heartbeat over the tunnel.
                                    </p>
                                    <p>
                                        If it stays red, double-check that the Wings subdomain in Cloudflare Routes matches the exact{' '}
                                        <strong className='text-white'>Wings Domain</strong> you entered in Deploy Modal Step 3.
                                    </p>
                                </FaqItem>

                                <FaqItem title='Need to view live install logs or recover credentials on your VPS'>
                                    <p className='flex items-start gap-2'>
                                        <CommandLineIcon className='w-4 h-4 text-neutral-400 shrink-0 mt-0.5' />
                                        <span>
                                            Open your VPS terminal or console from the Vertex dashboard and run:
                                        </span>
                                    </p>
                                    <div className='flex flex-wrap items-center gap-2'>
                                        <CopyChip value='tail -f /var/log/ptero-install.log' accent />
                                    </div>
                                    <p className='flex flex-wrap items-center gap-2 pt-1'>
                                        <span>Your generated Panel login credentials are also backed up on the VPS at</span>
                                        <CopyChip value='/root/.ptero_credentials' />
                                    </p>
                                </FaqItem>
                            </div>
                        </section>

                        {/* Bottom CTA footer */}
                        <footer className='pt-6 border-t border-neutral-800/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                            <div className='text-xs text-neutral-400 leading-relaxed'>
                                Ready to launch? Your Pterodactyl Panel and Wings install automatically in ~5 minutes.
                            </div>
                            <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0'>
                                <a
                                    href='https://one.dash.cloudflare.com/'
                                    target='_blank'
                                    rel='noreferrer'
                                    className='inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-xs font-medium text-neutral-200 hover:text-white transition-colors'
                                >
                                    <span>Cloudflare Tunnels</span>
                                    <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5 text-neutral-400' />
                                </a>
                                <Link
                                    to={vertexHomePath}
                                    className='inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition-colors'
                                >
                                    <ServerStackIcon className='w-3.5 h-3.5' />
                                    <span>{user ? 'Back to Dashboard' : 'Sign In & Deploy'}</span>
                                </Link>
                            </div>
                        </footer>
                    </article>
                </div>
            </div>

            {/* Click-to-zoom Lightbox Modal */}
            {lightbox && (
                <div
                    role='dialog'
                    aria-modal='true'
                    aria-label={lightbox.alt}
                    onClick={() => setLightbox(null)}
                    className='fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-8'
                >
                    <div
                        onClick={e => e.stopPropagation()}
                        className='relative max-w-5xl w-full max-h-[90vh] flex flex-col rounded-2xl bg-neutral-950 border border-neutral-800 shadow-2xl overflow-hidden'
                    >
                        <div className='flex items-center justify-between gap-3 px-4 py-3 border-b border-neutral-800 bg-black/60'>
                            <p className='text-xs sm:text-sm text-neutral-200 font-medium truncate'>
                                {lightbox.caption}
                            </p>
                            <button
                                type='button'
                                onClick={() => setLightbox(null)}
                                aria-label='Close image preview'
                                className='p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white transition-colors cursor-pointer shrink-0'
                            >
                                <XMarkIcon className='w-4 h-4' />
                            </button>
                        </div>
                        <div className='flex-1 overflow-auto p-3 sm:p-4 flex items-center justify-center bg-black'>
                            <img
                                src={lightbox.src}
                                alt={lightbox.alt}
                                className='max-w-full max-h-[78vh] w-auto h-auto rounded-xl border border-neutral-800 object-contain'
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
