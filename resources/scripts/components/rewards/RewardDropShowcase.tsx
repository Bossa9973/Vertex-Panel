import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    Award,
    Check,
    CheckCircle2,
    ChevronsUpDown,
    Clipboard,
    ClipboardCheck,
    Flame,
    Server,
    ShieldCheck,
    Sparkles,
} from 'lucide-react'
import type { SpinPassField } from '@/components/ui/spin-pass'
import { TICKET_LAYOUT, TICKET_TEXTURE, TICKET_GRADIENT } from '@/components/ui/ticket-constants'
import type { TicketGradient, TicketLayout, TicketTexture } from '@/components/ui/admit-one-ticket'
import type { TearableShaderTicketTheme } from './TearableShaderTicket'
import { OwnedServer, PrizeDeliveryInfo, RARITY_META, RewardRarity } from './types'
import { PrizeIcon } from './prizeIcons'
import { soundEngine } from './soundEngine'

const loadSpinPass = () => import('@/components/ui/spin-pass')
const loadAdmitOneTicket = () => import('@/components/ui/admit-one-ticket')
const loadBurnConfirm = () => import('@/components/ui/burn-confirm')
const loadTearableShaderTicket = () => import('./TearableShaderTicket')

const SpinPass = lazy(() => loadSpinPass().then(m => ({ default: m.SpinPass })))
const AdmitOneTicket = lazy(() => loadAdmitOneTicket().then(m => ({ default: m.AdmitOneTicket })))
const BurnConfirm = lazy(() => loadBurnConfirm().then(m => ({ default: m.BurnConfirm })))
const TearableShaderTicket = lazy(() =>
    loadTearableShaderTicket().then(m => ({ default: m.TearableShaderTicket }))
)

/**
 * Preload heavy 3D/WebGL reveal chunks on hold-start or spin-start so the reveal
 * transitions seamlessly with zero Suspense stall.
 */
export function preloadRewardShowcaseChunks(prizeType?: string): void {
    if (prizeType === 'vps_voucher') {
        loadAdmitOneTicket().catch(() => {})
        return
    }
    if (prizeType === 'wheel_recharge') {
        loadBurnConfirm().catch(() => {})
        return
    }
    if (prizeType === 'vps_nano_pass' || prizeType === 'vps_days') {
        loadTearableShaderTicket().catch(() => {})
        return
    }
    if (prizeType) {
        loadSpinPass().catch(() => {})
        return
    }
    loadSpinPass().catch(() => {})
    loadAdmitOneTicket().catch(() => {})
    loadBurnConfirm().catch(() => {})
    loadTearableShaderTicket().catch(() => {})
}

const ShowcaseChunkFallback: React.FC<{ height?: number }> = ({ height = 340 }) => (
    <div
        className='w-full max-w-[660px] rounded-2xl border border-white/10 bg-neutral-900/60 animate-pulse'
        style={{ height }}
        aria-hidden='true'
    />
)

export const VERTEX_LOGO_PATH =
    'm9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0'
export const VERTEX_LOGO_VIEWBOX = '0 0 245.25 214.5'

export function formatRarityHeadline(rarity: RewardRarity): string {
    if (rarity === 'mythic') return 'MYTHIC JACKPOT'
    return `${RARITY_META[rarity].label.toUpperCase()} DROP`
}

export interface RewardDropShowcaseProps {
    rarity: RewardRarity
    prizeLabel: string
    prizeType: string
    finalBolts: number
    baseBolts?: number
    bonusBolts?: number
    multiplierApplied?: number
    sourceTag?: string
    serial?: string
    notice?: string | null
    badgeAwarded?: { badge_key?: string; label: string; rarity: RewardRarity } | null
    delivery?: PrizeDeliveryInfo
    isPreview?: boolean
    servers?: OwnedServer[]
    fromGiftBox?: boolean
    onClose: (didBurnRecharge?: boolean) => void
    onBurnRecharge?: (inventoryId: number | null, isPreview: boolean) => Promise<void> | void
    onActivateFreeVps?: (inventoryId: number | null, isPreview: boolean) => void
    onRedeemVpsDays?: (inventoryId: number | null, serverId: number, isPreview: boolean) => Promise<void> | void
}

const SPIN_PASS_THEMES: Record<
    RewardRarity,
    {
        cardColor: string
        groundColor: string
        inkColor: string
        badgeTextColor: string
        lineColor: string
        colors: string[]
    }
> = {
    common: {
        cardColor: '#f8fafc',
        groundColor: '#cbd5e1',
        inkColor: '#0f172a',
        badgeTextColor: '#ffffff',
        lineColor: '#94a3b8',
        colors: ['#94a3b8', '#cbd5e1', '#e2e8f0', '#93c5fd', '#cbd5e1'],
    },
    uncommon: {
        cardColor: '#ecfdf5',
        groundColor: '#a7f3d0',
        inkColor: '#064e3b',
        badgeTextColor: '#ecfdf5',
        lineColor: '#34d399',
        colors: ['#10b981', '#34d399', '#6ee7b7', '#2dd4bf', '#a7f3d0'],
    },
    rare: {
        cardColor: '#f0f9ff',
        groundColor: '#bae6fd',
        inkColor: '#0c4a6e',
        badgeTextColor: '#ffffff',
        lineColor: '#38bdf8',
        colors: ['#06b6d4', '#38bdf8', '#818cf8', '#67e8f9', '#3b82f6'],
    },
    epic: {
        cardColor: '#faf5ff',
        groundColor: '#ddd6fe',
        inkColor: '#2e1065',
        badgeTextColor: '#ffffff',
        lineColor: '#a855f7',
        colors: ['#a855f7', '#d946ef', '#818cf8', '#f472b6', '#c084fc'],
    },
    legendary: {
        cardColor: '#fffbeb',
        groundColor: '#fde68a',
        inkColor: '#451a03',
        badgeTextColor: '#fffbeb',
        lineColor: '#f59e0b',
        colors: ['#f59e0b', '#fbbf24', '#fef08a', '#fb923c', '#facc15'],
    },
    mythic: {
        cardColor: '#fff7ed',
        groundColor: '#fed7aa',
        inkColor: '#450a19',
        badgeTextColor: '#fffbeb',
        lineColor: '#f43f5e',
        colors: ['#f43f5e', '#fbbf24', '#ec4899', '#fde047', '#fb923c'],
    },
}

function getVoucherTicketTheme(
    rarity: RewardRarity,
    discountPercent: number
): { texture: TicketTexture; gradient: TicketGradient; layout: TicketLayout } {
    if (rarity === 'mythic' || discountPercent >= 30) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#f43f5e',
                colorFront: '#fef08a',
                colorHighlight: '#fda4af',
                shape: 'warp',
                type: 'random',
                size: 0.55,
                scale: 1.4,
                speed: 0.45,
            },
            gradient: {
                ...TICKET_GRADIENT,
                colorLight: '#fef9c3',
                colorMid: '#fb7185',
                colorDark: '#e11d48',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#3b0614',
                watermarkColor: '#fffbeb',
                watermarkOpacity: 0.55,
            },
        }
    }

    if (rarity === 'legendary' || discountPercent >= 25) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#ea580c',
                colorFront: '#fef3c7',
                colorHighlight: '#fbbf24',
                shape: 'warp',
                type: 'random',
                size: 0.55,
                scale: 1.35,
                speed: 0.4,
            },
            gradient: {
                ...TICKET_GRADIENT,
                colorLight: '#fffbeb',
                colorMid: '#fbbf24',
                colorDark: '#d97706',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#361503',
                watermarkColor: '#fffbeb',
                watermarkOpacity: 0.58,
            },
        }
    }

    if (rarity === 'epic' || discountPercent >= 20) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#9333ea',
                colorFront: '#f5d0fe',
                colorHighlight: '#e9d5ff',
                shape: 'warp',
                type: 'random',
                size: 0.55,
                scale: 1.45,
                speed: 0.38,
            },
            gradient: {
                ...TICKET_GRADIENT,
                colorLight: '#fdf4ff',
                colorMid: '#d8b4fe',
                colorDark: '#9333ea',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#240747',
                watermarkColor: '#fdf4ff',
                watermarkOpacity: 0.56,
            },
        }
    }

    return {
        texture: {
            ...TICKET_TEXTURE,
            colorBack: '#0284c7',
            colorFront: '#e0f2fe',
            colorHighlight: '#7dd3fc',
            shape: 'wave',
            type: 'random',
            size: 0.55,
            scale: 1.3,
            speed: 0.36,
        },
        gradient: {
            ...TICKET_GRADIENT,
            colorLight: '#f0f9ff',
            colorMid: '#7dd3fc',
            colorDark: '#0284c7',
        },
        layout: {
            ...TICKET_LAYOUT,
            inkColor: '#062238',
            watermarkColor: '#f0f9ff',
            watermarkOpacity: 0.56,
        },
    }
}

function getTearablePassTheme(kind: 'nano' | 'days', rarity: RewardRarity): TearableShaderTicketTheme {
    if (kind === 'nano' || rarity === 'legendary' || rarity === 'mythic') {
        return {
            colorBack: '#d97706',
            colorFront: '#fef3c7',
            inkColor: '#2e1203',
            secondaryInkColor: '#5c2608',
            watermarkColor: '#fffbeb',
            fibreColor: '#fef3c7',
            borderColor: 'rgba(253, 230, 138, 0.65)',
            shape: 'warp',
            type: 'random',
            size: 0.6,
            scale: 1.4,
            speed: 0.42,
        }
    }

    if (rarity === 'epic') {
        return {
            colorBack: '#9333ea',
            colorFront: '#f3e8ff',
            inkColor: '#210740',
            secondaryInkColor: '#4a1278',
            watermarkColor: '#faf5ff',
            fibreColor: '#f3e8ff',
            borderColor: 'rgba(233, 213, 255, 0.6)',
            shape: 'warp',
            type: 'random',
            size: 0.6,
            scale: 1.45,
            speed: 0.38,
        }
    }

    return {
        colorBack: '#0284c7',
        colorFront: '#e0f2fe',
        inkColor: '#062338',
        secondaryInkColor: '#0b3e63',
        watermarkColor: '#f0f9ff',
        fibreColor: '#e0f2fe',
        borderColor: 'rgba(186, 230, 253, 0.6)',
        shape: 'wave',
        type: 'random',
        size: 0.58,
        scale: 1.35,
        speed: 0.36,
    }
}

function parseDiscountPercent(prizeLabel: string, delivery?: PrizeDeliveryInfo): number {
    if (delivery?.discount_percent) return delivery.discount_percent
    const match = prizeLabel.match(/(\d+)\s*%/)
    return match ? parseInt(match[1], 10) : 15
}

function parseVpsDays(prizeLabel: string, delivery?: PrizeDeliveryInfo): number {
    if (delivery?.days) return delivery.days
    const match = prizeLabel.match(/\+?(\d+)\s*(?:Free\s*)?(?:VPS\s*)?Day/i)
    return match ? parseInt(match[1], 10) : 3
}

function compactSerial(serial: string): string {
    const clean = serial.replace(/[^A-Z0-9#]/gi, '').toUpperCase()
    if (clean.length <= 6) return clean
    return `#${clean.slice(-4)}`
}

/* ── Custom Obsidian Headless Server Dropdown (Zero OS-Native Blue <select>) ── */
const ObsidianServerDropdown: React.FC<{
    servers: OwnedServer[]
    selectedId: number
    onChange: (id: number) => void
    isPreview: boolean
}> = ({ servers, selectedId, onChange, isPreview }) => {
    const [open, setOpen] = useState(false)
    const containerRef = useRef<HTMLDivElement>(null)
    const selected = servers.find((s) => s.id === selectedId) || servers[0]

    useEffect(() => {
        if (!open) return
        const onDocDown = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false)
        }
        document.addEventListener('mousedown', onDocDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDocDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    if (servers.length === 0) {
        return (
            <div className='inline-flex items-center gap-2 rounded-full border border-white/10 bg-neutral-950/60 px-4 py-2 text-xs font-medium text-accent-700'>
                <Server className='w-3.5 h-3.5 text-blue-400 shrink-0' aria-hidden='true' />
                <span>{isPreview ? 'Preview Target: vps-demo-01' : 'No active VPS — saved in Loot Bag'}</span>
            </div>
        )
    }

    return (
        <div ref={containerRef} className='relative'>
            <button
                type='button'
                onClick={() => setOpen((o) => !o)}
                aria-haspopup='listbox'
                aria-expanded={open}
                className='inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-neutral-900/90 hover:bg-neutral-800 px-4 py-2.5 text-xs font-semibold text-foreground shadow-lg transition-colors cursor-pointer'
            >
                <span className='w-2 h-2 rounded-full bg-emerald-400' />
                <Server className='w-3.5 h-3.5 text-blue-400 shrink-0' aria-hidden='true' />
                <span className='max-w-[180px] truncate'>{selected?.name}</span>
                <ChevronsUpDown
                    className={`w-4 h-4 text-accent-600 transition-transform duration-150 ${open ? 'rotate-180 text-foreground' : ''}`}
                    aria-hidden='true'
                />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        role='listbox'
                        initial={{ opacity: 0, y: 6, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.96 }}
                        transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                        className='absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-2xl border border-white/10 bg-neutral-950/[0.98] backdrop-blur-xl p-1.5 shadow-2xl'
                    >
                        <div className='px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-accent-600'>
                            Select Target Server
                        </div>
                        {servers.map((srv) => {
                            const active = srv.id === selected?.id
                            return (
                                <button
                                    key={srv.id}
                                    type='button'
                                    role='option'
                                    aria-selected={active}
                                    onClick={() => {
                                        onChange(srv.id)
                                        setOpen(false)
                                    }}
                                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-medium transition-colors cursor-pointer ${
                                        active
                                            ? 'bg-white/[0.10] text-foreground'
                                            : 'text-accent-700 hover:bg-white/[0.06] hover:text-foreground'
                                    }`}
                                >
                                    <span className='flex items-center gap-2 min-w-0'>
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                active ? 'bg-blue-400' : 'bg-neutral-600'
                                            }`}
                                        />
                                        <span className='truncate'>{srv.name}</span>
                                    </span>
                                    {active && <Check className='w-3.5 h-3.5 text-blue-400 shrink-0' aria-hidden='true' />}
                                </button>
                            )
                        })}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export const RewardDropShowcase: React.FC<RewardDropShowcaseProps> = ({
    rarity,
    prizeLabel,
    prizeType,
    finalBolts,
    bonusBolts = 0,
    multiplierApplied = 1,
    sourceTag = 'VERTEX DROP',
    serial = '#2027',
    notice,
    badgeAwarded,
    delivery,
    isPreview = false,
    servers = [],
    fromGiftBox = false,
    onClose,
    onBurnRecharge,
    onActivateFreeVps,
    onRedeemVpsDays,
}) => {
    const reduced = Boolean(useReducedMotion())
    const meta = RARITY_META[rarity]
    const isHigh = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'
    const isMythic = rarity === 'mythic'

    const [displayBolts, setDisplayBolts] = useState(0)
    const [copiedCode, setCopiedCode] = useState(false)
    const [burnedDone, setBurnedDone] = useState(false)
    const [burningBusy, setBurningBusy] = useState(false)
    const [daysRedeemed, setDaysRedeemed] = useState(false)
    const [selectedServerId, setSelectedServerId] = useState<number>(servers[0]?.id ?? 0)
    const [foilTilt, setFoilTilt] = useState({ rx: 0, ry: 0, px: 50, py: 50, hovering: false })
    const stageHostRef = useRef<HTMLDivElement>(null)
    const [stageWidth, setStageWidth] = useState(680)
    const isFoilTier = rarity === 'legendary' || rarity === 'mythic'

    useEffect(() => {
        if (servers.length > 0 && !selectedServerId) {
            setSelectedServerId(servers[0].id)
        }
    }, [servers, selectedServerId])

    // Ticket settle impact cue
    useEffect(() => {
        const t = window.setTimeout(() => {
            soundEngine.playLand()
        }, reduced ? 40 : 240)
        return () => window.clearTimeout(t)
    }, [reduced])

    // 900ms tabular-nums BOLT count-up (extended 2.2s dramatic counter for Mythic 8,000)
    useEffect(() => {
        const target = Math.round(finalBolts)
        if (target <= 0 || reduced) {
            setDisplayBolts(target)
            return
        }
        const duration = isMythic ? 2200 : 900
        const t0 = performance.now()
        let raf = 0
        const step = (now: number) => {
            if (document.hidden) {
                setDisplayBolts(target)
                return
            }
            const p = Math.min(1, (now - t0) / duration)
            const eased = 1 - Math.pow(1 - p, 3)
            setDisplayBolts(Math.round(target * eased))
            soundEngine.playCountTick(p)
            if (p < 1) {
                raf = requestAnimationFrame(step)
            } else {
                setDisplayBolts(target)
                soundEngine.playCountDone()
            }
        }
        raf = requestAnimationFrame(step)
        return () => cancelAnimationFrame(raf)
    }, [finalBolts, isMythic, reduced])

    const handleFoilPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isFoilTier || reduced) return
        const rect = e.currentTarget.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const nx = (e.clientX - rect.left) / rect.width
        const ny = (e.clientY - rect.top) / rect.height
        setFoilTilt({
            rx: (0.5 - ny) * 10,
            ry: (nx - 0.5) * 10,
            px: nx * 100,
            py: ny * 100,
            hovering: true,
        })
    }

    const handleFoilPointerLeave = () => {
        if (!isFoilTier) return
        setFoilTilt({ rx: 0, ry: 0, px: 50, py: 50, hovering: false })
    }

    useEffect(() => {
        const el = stageHostRef.current
        if (!el) return
        const update = () => {
            setStageWidth(Math.max(310, Math.min(720, el.clientWidth)))
        }
        update()
        const ro = new ResizeObserver(update)
        ro.observe(el)
        return () => ro.disconnect()
    }, [prizeType])

    const spinTheme = SPIN_PASS_THEMES[rarity]
    const discountPct = parseDiscountPercent(prizeLabel, delivery)
    const vpsDays = parseVpsDays(prizeLabel, delivery)
    const voucherCode = delivery?.voucher_code || 'VTX-LOOTBAG'
    const voucherExpiresDays = delivery?.expires_days || (discountPct >= 25 ? 21 : 14)
    const shortSerial = compactSerial(serial)
    const selectedServerName =
        servers.find((s) => s.id === selectedServerId)?.name || (isPreview ? 'vps-demo-01' : 'your server')

    const voucherTheme = useMemo(() => getVoucherTicketTheme(rarity, discountPct), [rarity, discountPct])
    const nanoTearTheme = useMemo(() => getTearablePassTheme('nano', rarity), [rarity])
    const daysTearTheme = useMemo(() => getTearablePassTheme('days', rarity), [rarity])

    const isBoltsFamily =
        prizeType !== 'vps_voucher' &&
        prizeType !== 'wheel_recharge' &&
        prizeType !== 'vps_nano_pass' &&
        prizeType !== 'vps_days'

    const passFields: SpinPassField[] = useMemo(() => {
        if (prizeType === 'two_x_token') {
            return [
                { label: 'BOOST', value: '2× NEXT SPIN' },
                { label: 'LIMIT', value: 'UP TO 1,000 BOLTs' },
                { label: 'STATUS', value: 'LOOT BAG READY' },
            ]
        }
        if (prizeType === 'site_slot') {
            return [
                { label: 'UPGRADE', value: '+1 SITE SLOT' },
                { label: 'DURATION', value: 'PERMANENT' },
                { label: 'STATUS', value: 'ACTIVE NOW' },
            ]
        }
        const shortSource = sourceTag.replace(/\s*·\s*2027/i, '').trim()
        const shortTier = isMythic ? 'MYTHIC' : meta.label.toUpperCase()
        return [
            {
                label: 'REWARD',
                value: finalBolts > 0 ? `+${Math.round(finalBolts).toLocaleString()} BOLTs` : prizeLabel.toUpperCase(),
            },
            {
                label: 'TIER',
                value: `${shortTier} · ${shortSource}`,
            },
            {
                label: 'STATUS',
                value: multiplierApplied > 1 ? `${multiplierApplied}× BOOSTED` : 'WALLET CREDITED',
            },
        ]
    }, [prizeType, finalBolts, prizeLabel, meta.label, isMythic, sourceTag, multiplierApplied])

    const handleCopyVoucher = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(voucherCode).catch(() => {})
        }
        setCopiedCode(true)
        setTimeout(() => setCopiedCode(false), 1800)
    }

    const handleBurnAction = async () => {
        if (burningBusy) return
        setBurningBusy(true)
        try {
            soundEngine.playStamp()
            soundEngine.playVaultBurst('epic')
            await onBurnRecharge?.(delivery?.inventory_id ?? null, isPreview)
            setBurnedDone(true)
        } finally {
            setBurningBusy(false)
        }
    }

    const handleTearFreeVps = () => {
        soundEngine.stopRipLoop()
        soundEngine.playStamp()
        soundEngine.playVaultBurst('legendary')
        setTimeout(() => {
            onActivateFreeVps?.(delivery?.inventory_id ?? null, isPreview)
        }, 440)
    }

    const handleTearVpsDays = async () => {
        soundEngine.stopRipLoop()
        soundEngine.playStamp()
        soundEngine.playVaultBurst(rarity)
        if (!selectedServerId && !isPreview) return
        await onRedeemVpsDays?.(delivery?.inventory_id ?? null, selectedServerId, isPreview)
        setDaysRedeemed(true)
    }

    const ticketRenderWidth = Math.max(310, Math.min(700, stageWidth))
    const tearTicketRenderWidth = Math.max(310, Math.min(670, stageWidth))

    // Quiet borderless meta strip rendered only when a notice or Day 11 badge exists
    const quietMetaFooter =
        notice || badgeAwarded ? (
            <div className='mt-3.5 flex flex-col items-center gap-1.5 text-center max-w-md'>
                {notice && (
                    <p className='inline-flex items-center gap-1.5 text-[11px] font-medium text-blue-200/90 leading-snug'>
                        <ShieldCheck className='w-3.5 h-3.5 text-blue-400 shrink-0' aria-hidden='true' />
                        <span>{notice}</span>
                    </p>
                )}
                {badgeAwarded && (
                    <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-200'>
                        <Award className='w-3.5 h-3.5 text-amber-400 shrink-0' aria-hidden='true' />
                        <span>Commemorative Badge Unlocked &middot; {badgeAwarded.label}</span>
                    </span>
                )}
            </div>
        ) : null

    return (
        <motion.div
            ref={stageHostRef}
            onPointerMove={isFoilTier ? handleFoilPointerMove : undefined}
            onPointerLeave={isFoilTier ? handleFoilPointerLeave : undefined}
            initial={
                reduced
                    ? { opacity: 0 }
                    : {
                          opacity: 0,
                          y: fromGiftBox ? 64 : 26,
                          scale: fromGiftBox ? 0.82 : 0.92,
                          rotateY: isHigh ? -64 : -24,
                      }
            }
            animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                rotateY: isFoilTier && !reduced ? foilTilt.ry : 0,
                rotateX: isFoilTier && !reduced ? foilTilt.rx : 0,
            }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 240, damping: 23, mass: 0.9 }}
            style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}
            className='relative w-full max-w-[720px] mx-auto flex flex-col items-center overflow-visible'
        >
            {/* Soft Directional Ambient Halo */}
            <div
                aria-hidden='true'
                className='pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45'
                style={{
                    background: `radial-gradient(circle, ${meta.glow} 0%, transparent 66%)`,
                }}
            />

            {/* Single Shine Pass on Enter (runs once, transform/opacity only) */}
            {!reduced && (
                <div aria-hidden='true' className='pointer-events-none absolute inset-0 overflow-hidden rounded-3xl z-30'>
                    <motion.div
                        initial={{ x: '-130%', opacity: 0.85 }}
                        animate={{ x: '230%', opacity: 0 }}
                        transition={{ duration: 0.95, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className='absolute inset-y-0 w-1/3 -skew-x-12'
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)',
                        }}
                    />
                </div>
            )}

            {/* Legendary / Mythic Pointer-Tilt Specular Foil Sheen */}
            {isFoilTier && !reduced && (
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute inset-0 rounded-3xl z-20 transition-opacity duration-200'
                    style={{
                        opacity: foilTilt.hovering ? 0.55 : 0,
                        background: isMythic
                            ? `radial-gradient(circle at ${foilTilt.px}% ${foilTilt.py}%, rgba(255,255,255,0.38), rgba(251,191,36,0.22) 26%, rgba(244,63,94,0.16) 46%, transparent 72%)`
                            : `radial-gradient(circle at ${foilTilt.px}% ${foilTilt.py}%, rgba(255,255,255,0.32), rgba(245,158,11,0.20) 32%, transparent 70%)`,
                        mixBlendMode: 'screen',
                    }}
                />
            )}

            {/* Single Clean Status Pill */}
            <div className='relative z-10 mb-3 flex items-center justify-center'>
                <div
                    className='inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-[0.18em] border bg-neutral-950/[0.85] backdrop-blur-md'
                    style={{
                        color: meta.text,
                        borderColor: meta.border,
                        boxShadow: `0 8px 24px -6px rgba(0,0,0,0.7), 0 0 18px ${meta.glow}`,
                    }}
                >
                    <Sparkles className='w-3.5 h-3.5 shrink-0' aria-hidden='true' />
                    <span>{formatRarityHeadline(rarity)}</span>
                    <span className='opacity-40'>&middot;</span>
                    <span className='text-[10px] font-mono tracking-wider text-accent-700'>{sourceTag}</span>
                    {isPreview && (
                        <>
                            <span className='opacity-40'>&middot;</span>
                            <span className='text-[10px] font-semibold text-blue-300'>PREVIEW</span>
                        </>
                    )}
                </div>
            </div>

            {/* ── CENTER HERO 3D / WEBGL ARTIFACT ── */}
            <div className='relative z-10 w-full flex flex-col items-center'>
                {/* 1. VPS DISCOUNT VOUCHER → Enlarged High-Contrast WebGL2 AdmitOneTicket */}
                {prizeType === 'vps_voucher' && (
                    <div className='w-full flex flex-col items-center'>
                        <div className='drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]'>
                            <Suspense fallback={<ShowcaseChunkFallback height={Math.round(ticketRenderWidth / (741 / 425))} />}>
                                <AdmitOneTicket
                                    name={`-${discountPct}% OFF VPS`}
                                    presenter='VERTEX CLOUD PRESENTS'
                                    event='VPS DISCOUNT VOUCHER'
                                    venue={`CODE: ${voucherCode}`}
                                    dates={`VALID ${voucherExpiresDays} DAYS`}
                                    stubText='VOUCHER'
                                    watermark={`-${discountPct}%`}
                                    width={ticketRenderWidth}
                                    texture={voucherTheme.texture}
                                    gradient={voucherTheme.gradient}
                                    layout={voucherTheme.layout}
                                    tilt={{ maxTilt: 10, scale: 1.025, glare: 0.18 }}
                                />
                            </Suspense>
                        </div>

                        <div className='mt-5 flex flex-wrap items-center justify-center gap-3'>
                            <button
                                type='button'
                                onClick={handleCopyVoucher}
                                className='inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-neutral-900/80 hover:bg-neutral-800 px-5 py-2.5 text-xs font-semibold text-foreground transition-colors cursor-pointer'
                            >
                                {copiedCode ? (
                                    <>
                                        <ClipboardCheck className='w-4 h-4 text-emerald-400 shrink-0' aria-hidden='true' />
                                        <span>Copied {voucherCode}</span>
                                    </>
                                ) : (
                                    <>
                                        <Clipboard className='w-4 h-4 text-blue-400 shrink-0' aria-hidden='true' />
                                        <span>Copy</span>
                                        <span className='font-mono text-blue-300'>{voucherCode}</span>
                                    </>
                                )}
                            </button>
                            <button
                                type='button'
                                onClick={() => onClose(false)}
                                className='rounded-full bg-blue-600 hover:bg-blue-500 border border-blue-500 px-7 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-lg transition-colors cursor-pointer active:scale-[0.98]'
                            >
                                Save &amp; Continue
                            </button>
                        </div>

                        {quietMetaFooter}
                    </div>
                )}

                {/* 2. WHEEL RECHARGE → Refined Obsidian BurnConfirm + Quiet Borderless Actions */}
                {prizeType === 'wheel_recharge' && (
                    <div className='w-full max-w-[470px] flex flex-col items-center'>
                        <div
                            className='w-full rounded-2xl overflow-hidden border border-white/10 bg-neutral-900/90 shadow-2xl'
                        >
                            <Suspense fallback={<ShowcaseChunkFallback height={315} />}>
                                <BurnConfirm
                                    label='Hold to Burn Cooldown'
                                    holdMs={1200}
                                    burnMs={2050}
                                    background='#171717'
                                    afterBackground='#0a0a0a'
                                    glow='#3b82f6'
                                    colors={['#1e3a8a', '#2563eb', '#60a5fa', '#eff6ff']}
                                    onConfirm={handleBurnAction}
                                    style={{ width: '100%', minHeight: 315 }}
                                    after={
                                        <div className='flex flex-col items-center justify-center text-center px-7 py-7'>
                                            <div className='w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3'>
                                                <Flame className='w-6 h-6 text-emerald-300' aria-hidden='true' />
                                            </div>
                                            <div className='text-xl font-semibold text-foreground'>Cooldown Incinerated</div>
                                            <p className='text-xs text-accent-700 mt-1.5 max-w-xs leading-relaxed'>
                                                {isPreview
                                                    ? 'Preview complete — in live mode this immediately wipes your Daily Wheel timer.'
                                                    : 'Your Daily Wheel timer has been wiped clean. Spin again right now.'}
                                            </p>
                                            <button
                                                type='button'
                                                onClick={() => onClose(true)}
                                                className='mt-5 rounded-full bg-blue-600 hover:bg-blue-500 border border-blue-500 px-8 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-lg active:scale-[0.98] transition-colors cursor-pointer'
                                            >
                                                Spin Again Now
                                            </button>
                                        </div>
                                    }
                                >
                                    <div className='flex flex-col items-center text-center px-5 pt-2'>
                                        <div className='w-12 h-12 rounded-2xl bg-neutral-950/60 border border-white/10 flex items-center justify-center text-blue-400 mb-3'>
                                            <PrizeIcon prizeType='wheel_recharge' className='w-6 h-6' />
                                        </div>
                                        <h3 className='text-2xl font-semibold text-foreground tracking-tight'>
                                            Wheel Recharge Token
                                        </h3>
                                        <p className='text-xs text-accent-600 mt-1.5 max-w-[300px] leading-relaxed'>
                                            Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag.
                                        </p>
                                    </div>
                                </BurnConfirm>
                            </Suspense>
                        </div>

                        {!burnedDone && (
                            <button
                                type='button'
                                onClick={() => onClose(false)}
                                className='mt-4 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer px-4 py-1.5 rounded-full hover:bg-white/[0.06]'
                            >
                                Save to Loot Bag for later
                            </button>
                        )}

                        {quietMetaFooter}
                    </div>
                )}

                {/* 3. FREE VPS NANO PASS → Full-Size WebGL2 TearableShaderTicket */}
                {prizeType === 'vps_nano_pass' && (
                    <div className='w-full flex flex-col items-center'>
                        <Suspense fallback={<ShowcaseChunkFallback height={Math.round(tearTicketRenderWidth / (741 / 425))} />}>
                            <TearableShaderTicket
                                presenter='VERTEX CLOUD PRESENTS'
                                event='FREE 1-MONTH SERVER PASS'
                                title='FREE VPS NANO'
                                footerLeft='13GB RAM · 3 vCPU · 100GB NVMe'
                                footerRight='0 BOLTs'
                                stubLabel='TEAR TO DEPLOY'
                                stubHint='DRAG STUB'
                                watermark='NANO'
                                width={tearTicketRenderWidth}
                                theme={nanoTearTheme}
                                onTear={handleTearFreeVps}
                                ariaLabel='Tear off the right ticket stub to launch your Free VPS Nano'
                            />
                        </Suspense>

                        <div className='mt-5 flex flex-wrap items-center justify-center gap-4'>
                            <span className='text-xs font-medium text-amber-100/90'>
                                Drag the right stub to launch <strong className='text-white'>VPS Nano (0 BOLTs)</strong>
                            </span>
                            <button
                                type='button'
                                onClick={() => onClose(false)}
                                className='rounded-full border border-white/[0.15] bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2 text-xs font-bold text-white transition cursor-pointer'
                            >
                                Keep in Loot Bag
                            </button>
                        </div>

                        {quietMetaFooter}
                    </div>
                )}

                {/* 4. +VPS FREE DAYS → Full-Size WebGL2 TearableShaderTicket (Stays Visible After Tear!) */}
                {prizeType === 'vps_days' && (
                    <div className='w-full flex flex-col items-center'>
                        <Suspense fallback={<ShowcaseChunkFallback height={Math.round(tearTicketRenderWidth / (741 / 425))} />}>
                            <TearableShaderTicket
                                presenter='VERTEX CLOUD PRESENTS'
                                event={daysRedeemed ? 'EXTENSION VALIDATED' : 'SERVER EXPIRY EXTENSION'}
                                title={`+${vpsDays} VPS DAYS`}
                                footerLeft={
                                    daysRedeemed
                                        ? `APPLIED TO ${selectedServerName.toUpperCase()}`
                                        : 'EXTENDS EXPIRY & ACTIVITY'
                                }
                                footerRight={daysRedeemed ? 'REDEEMED' : shortSerial}
                                stubLabel={!isPreview && servers.length === 0 ? 'LOOT BAG' : 'TEAR TO APPLY'}
                                stubHint='DRAG STUB'
                                watermark={`+${vpsDays}D`}
                                width={tearTicketRenderWidth}
                                theme={daysTearTheme}
                                torn={daysRedeemed}
                                disabled={!isPreview && servers.length === 0}
                                onTear={handleTearVpsDays}
                                ariaLabel={`Tear off the right ticket stub to apply +${vpsDays} free VPS days`}
                            />
                        </Suspense>

                        {!daysRedeemed ? (
                            <div className='mt-5 flex flex-wrap items-center justify-center gap-3'>
                                <ObsidianServerDropdown
                                    servers={servers}
                                    selectedId={selectedServerId}
                                    onChange={setSelectedServerId}
                                    isPreview={isPreview}
                                />
                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='rounded-full border border-white/[0.15] bg-white/[0.07] hover:bg-white/[0.13] px-5 py-2.5 text-xs font-bold text-white transition cursor-pointer'
                                >
                                    Save to Loot Bag
                                </button>
                            </div>
                        ) : (
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                                className='mt-5 flex flex-wrap items-center justify-center gap-3'
                            >
                                <span className='inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/[0.15] px-4 py-2 text-xs font-semibold text-emerald-200'>
                                    <CheckCircle2 className='w-4 h-4 text-emerald-300 shrink-0' aria-hidden='true' />
                                    <span>
                                        +{vpsDays} Days Applied to <strong className='text-white'>{selectedServerName}</strong>
                                        {isPreview ? ' (Preview)' : ''}
                                    </span>
                                </span>
                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='rounded-full bg-blue-600 hover:bg-blue-500 border border-blue-500 px-7 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-lg transition-colors cursor-pointer active:scale-[0.98]'
                                >
                                    Done
                                </button>
                            </motion.div>
                        )}

                        {quietMetaFooter}
                    </div>
                )}

                {/* 5. BOLTS / MYTHIC 8,000 / 2× TOKEN / SITE SLOT → Permanent Full-Scale 3D SpinPass */}
                {isBoltsFamily && (
                    <div className='w-full flex flex-col items-center'>
                        <div className='w-full max-w-[460px] h-[495px] -my-4'>
                            <Suspense fallback={<ShowcaseChunkFallback height={440} />}>
                                <SpinPass
                                    fields={passFields}
                                    link='https://vertexnodes.top'
                                    badge='VT'
                                    footer='vertexnodes.top'
                                    serial={shortSerial}
                                    markPath={VERTEX_LOGO_PATH}
                                    markViewBox={VERTEX_LOGO_VIEWBOX}
                                    autoSpin={true}
                                    spinSpeed={28}
                                    defaultAngle={16}
                                    background='transparent'
                                    cardColor={spinTheme.cardColor}
                                    groundColor={spinTheme.groundColor}
                                    inkColor={spinTheme.inkColor}
                                    badgeTextColor={spinTheme.badgeTextColor}
                                    lineColor={spinTheme.lineColor}
                                    colors={spinTheme.colors}
                                    style={{ width: '100%', height: '100%' }}
                                    ariaLabel={`Vertex ${prizeLabel} Pass`}
                                />
                            </Suspense>
                        </div>

                        {/* Borderless Payout + High-Contrast CTA Row */}
                        <div className='mt-2 flex flex-wrap items-center justify-center gap-4'>
                            {finalBolts > 0 ? (
                                <div className='inline-flex items-center gap-2'>
                                    <PrizeIcon
                                        prizeType='bolts'
                                        isJackpot={isMythic}
                                        className='w-7 h-7 text-amber-400 shrink-0'
                                    />
                                    <span
                                        className='text-3xl font-bold tabular-nums tracking-tight'
                                        style={{ color: isMythic ? RARITY_META.mythic.text : meta.text }}
                                    >
                                        +<NumberFlow value={displayBolts} />
                                    </span>
                                    <span className='text-xs font-semibold uppercase tracking-wider text-accent-600'>
                                        BOLTs
                                    </span>
                                </div>
                            ) : (
                                <div className='inline-flex items-center gap-2'>
                                    <PrizeIcon prizeType={prizeType} className='w-6 h-6 text-blue-400 shrink-0' />
                                    <span className='text-lg font-semibold text-foreground'>{prizeLabel}</span>
                                </div>
                            )}

                            <button
                                type='button'
                                onClick={() => {
                                    soundEngine.playStamp()
                                    onClose(false)
                                }}
                                className='rounded-full bg-blue-600 hover:bg-blue-500 border border-blue-500 px-8 py-3 text-xs font-semibold uppercase tracking-wider text-white shadow-lg active:scale-[0.98] transition-colors cursor-pointer'
                            >
                                {isPreview ? 'Close Preview' : 'Collect & Continue'}
                            </button>
                        </div>

                        {bonusBolts > 0 && (
                            <p className='mt-1.5 text-[11px] font-medium text-blue-300 tabular-nums'>
                                Includes +{Math.round(bonusBolts).toLocaleString()} Booster Bonus ({multiplierApplied}&times;)
                            </p>
                        )}

                        {quietMetaFooter}
                    </div>
                )}
            </div>
        </motion.div>
    )
}
