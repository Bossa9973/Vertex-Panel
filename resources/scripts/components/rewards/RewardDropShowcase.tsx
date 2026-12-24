import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    CheckIcon,
    ChevronUpDownIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    FireIcon,
    ServerIcon,
    ShieldCheckIcon,
    TrophyIcon,
} from '@heroicons/react/24/outline'
import { SpinPass, type SpinPassField } from '@/components/ui/spin-pass'
import {
    AdmitOneTicket,
    TICKET_LAYOUT,
    TICKET_TEXTURE,
    TICKET_GRADIENT,
    type TicketGradient,
    type TicketLayout,
    type TicketTexture,
} from '@/components/ui/admit-one-ticket'
import { BurnConfirm } from '@/components/ui/burn-confirm'
import { TearableShaderTicket, type TearableShaderTicketTheme } from './TearableShaderTicket'
import { OwnedServer, PrizeDeliveryInfo, RARITY_META, RewardRarity, formatBolts } from './types'
import { soundEngine } from './soundEngine'
import Button from '@/components/elements/Button'
import { useSeasonalTheme, mixWithXmasGold } from './useSeasonalTheme'
import StringLights from './christmas/StringLights'
import GoldBow from './christmas/GoldBow'
import './christmas.css'
import './rewards-reveal.css'

const REVEAL_BOKEH = [
    { top: '8%', left: '10%', size: 96, color: 'rgba(235, 203, 111, 0.14)' },
    { top: '16%', right: '12%', size: 120, color: 'rgba(255, 217, 138, 0.12)' },
    { top: '42%', left: '4%', size: 84, color: 'rgba(245, 248, 255, 0.11)' },
    { top: '58%', right: '6%', size: 110, color: 'rgba(235, 203, 111, 0.15)' },
    { bottom: '18%', left: '16%', size: 72, color: 'rgba(245, 248, 255, 0.13)' },
    { bottom: '12%', right: '18%', size: 92, color: 'rgba(255, 217, 138, 0.16)' },
    { top: '28%', left: '26%', size: 58, color: 'rgba(235, 203, 111, 0.10)' },
    { bottom: '32%', right: '26%', size: 68, color: 'rgba(245, 248, 255, 0.12)' },
] as const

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
            <div
                className='h-12 inline-flex items-center gap-2 rounded-[12px] border px-4 text-[13px] font-medium backdrop-blur-[12px]'
                style={{ backgroundColor: 'var(--glass)', borderColor: 'var(--line)', color: 'var(--ink-2)' }}
            >
                <ServerIcon className='w-3.5 h-3.5 shrink-0' strokeWidth={1.5} style={{ color: 'var(--ink-3)' }} />
                <span>{isPreview ? 'Preview target: vps-demo-01' : 'No active VPS — saved in Loot Bag'}</span>
            </div>
        )
    }

    return (
        <div ref={containerRef} className='relative w-full min-[481px]:w-auto'>
            <button
                type='button'
                onClick={() => setOpen((o) => !o)}
                aria-haspopup='listbox'
                aria-expanded={open}
                className='rr-focusable w-full min-[481px]:w-auto h-12 inline-flex items-center justify-between gap-2.5 rounded-[12px] border px-4 text-[14px] font-medium backdrop-blur-[12px] transition-colors hover:bg-white/[0.06] cursor-pointer'
                style={{ backgroundColor: 'var(--glass)', borderColor: 'var(--line)', color: 'var(--ink-1)' }}
            >
                <span className='inline-flex items-center gap-2 min-w-0'>
                    <ServerIcon className='w-4 h-4 shrink-0' strokeWidth={1.5} style={{ color: 'var(--ink-3)' }} />
                    <span className='max-w-[180px] truncate'>{selected?.name}</span>
                </span>
                <ChevronUpDownIcon
                    className={`w-4 h-4 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
                    strokeWidth={1.5}
                    style={{ color: 'var(--ink-3)' }}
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
                        className='absolute left-0 bottom-full mb-2 z-50 min-w-[230px] max-h-[210px] overflow-y-auto rounded-[12px] border backdrop-blur-[12px] p-1.5 shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)]'
                        style={{ backgroundColor: 'rgba(10, 12, 20, 0.92)', borderColor: 'var(--line)' }}
                    >
                        <div
                            className='px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em]'
                            style={{ color: 'var(--ink-3)' }}
                        >
                            Select target server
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
                                    className='rr-focusable w-full min-h-[40px] flex items-center justify-between gap-2.5 px-3 py-2 rounded-[8px] text-left text-[13px] font-medium transition-colors cursor-pointer hover:bg-white/[0.06]'
                                    style={{
                                        backgroundColor: active ? 'rgba(255,255,255,0.08)' : undefined,
                                        color: active ? 'var(--ink-1)' : 'var(--ink-2)',
                                    }}
                                >
                                    <span className='flex items-center gap-2 min-w-0'>
                                        <span
                                            className='w-1.5 h-1.5 rounded-full shrink-0'
                                            style={{ backgroundColor: active ? 'var(--accent)' : 'rgba(255,255,255,0.22)' }}
                                        />
                                        <span className='truncate'>{srv.name}</span>
                                    </span>
                                    {active && (
                                        <CheckIcon className='w-3.5 h-3.5 shrink-0' strokeWidth={1.5} style={{ color: 'var(--ink-1)' }} />
                                    )}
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
    const isChristmas = useSeasonalTheme()
    const meta = RARITY_META[rarity]
    const effectiveGlow = isChristmas ? mixWithXmasGold(meta.glow, 0.25) : meta.glow
    const primaryBtnVariant = isChristmas ? 'festive' : 'primary'
    const secondaryBtnVariant = isChristmas ? 'festive-secondary' : 'secondary'
    const isHigh = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'
    const isMythic = rarity === 'mythic'

    const [displayBolts, setDisplayBolts] = useState(0)
    const [copiedCode, setCopiedCode] = useState(false)
    const [burnedDone, setBurnedDone] = useState(false)
    const [burningBusy, setBurningBusy] = useState(false)
    const [daysRedeemed, setDaysRedeemed] = useState(false)
    const [selectedServerId, setSelectedServerId] = useState<number>(servers[0]?.id ?? 0)
    const stageHostRef = useRef<HTMLDivElement>(null)
    const [stageWidth, setStageWidth] = useState(680)

    useEffect(() => {
        if (servers.length > 0 && !selectedServerId) {
            setSelectedServerId(servers[0].id)
        }
    }, [servers, selectedServerId])

    useEffect(() => {
        const t = setTimeout(() => setDisplayBolts(Math.round(finalBolts)), 140)
        return () => clearTimeout(t)
    }, [finalBolts])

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
        const shortSource = /wheel/i.test(sourceTag)
            ? 'DAILY'
            : sourceTag.replace(/\s*·\s*2027/i, '').replace(/\s+RECOVERY/i, '').trim().toUpperCase()
        const shortTier = isMythic ? 'MYTHIC' : meta.label.toUpperCase()
        return [
            {
                label: 'REWARD',
                value: finalBolts > 0 ? `+${formatBolts(Math.round(finalBolts))} BOLTs` : prizeLabel.toUpperCase(),
            },
            {
                label: 'TIER',
                value: `${shortTier} · ${shortSource}`,
            },
            {
                label: 'STATUS',
                value: 'CREDITED',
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
            soundEngine.playVaultBurst('epic')
            await onBurnRecharge?.(delivery?.inventory_id ?? null, isPreview)
            setBurnedDone(true)
        } finally {
            setBurningBusy(false)
        }
    }

    const handleTearFreeVps = () => {
        soundEngine.playVaultBurst('legendary')
        setTimeout(() => {
            onActivateFreeVps?.(delivery?.inventory_id ?? null, isPreview)
        }, 440)
    }

    const handleTearVpsDays = async () => {
        soundEngine.playVaultBurst(rarity)
        if (!selectedServerId && !isPreview) return
        await onRedeemVpsDays?.(delivery?.inventory_id ?? null, selectedServerId, isPreview)
        setDaysRedeemed(true)
    }

    const ticketRenderWidth = Math.max(310, Math.min(700, stageWidth))
    const tearTicketRenderWidth = Math.max(310, Math.min(670, stageWidth))

    // Quiet glass detail notes container (12px radius, 1px hairline, sentence case)
    const normalizedNotice = notice
        ? notice.includes('cap-protected') || notice.includes('maximum economy cap')
            ? 'Jackpot payout is capped at 8,000 BOLTs.'
            : notice
        : null

    const quietMetaFooter =
        normalizedNotice || badgeAwarded || isPreview ? (
            <div
                className='relative mt-6 w-full max-w-[420px] rounded-[12px] border divide-y divide-white/10 text-left backdrop-blur-[12px]'
                style={{ backgroundColor: 'var(--glass)', borderColor: 'var(--line)' }}
            >
                {isChristmas && (
                    <div aria-hidden='true' className='relative w-full'>
                        <div className='xmas-ribbon-band w-full rounded-t-[11px]' />
                        <GoldBow
                            size={28}
                            className='absolute left-1/2 -top-3.5 -translate-x-1/2 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]'
                        />
                    </div>
                )}
                {normalizedNotice && (
                    <div className='px-4 py-3 flex items-center gap-2.5 text-[13px]' style={{ color: 'var(--ink-2)' }}>
                        <ShieldCheckIcon className='w-3.5 h-3.5 shrink-0' strokeWidth={1.5} style={{ color: 'var(--ink-3)' }} />
                        <span>{normalizedNotice}</span>
                    </div>
                )}
                {badgeAwarded && (
                    <div className='px-4 py-3 flex items-center justify-between gap-2.5 text-[13px]'>
                        <span className='inline-flex items-center gap-2.5' style={{ color: 'var(--ink-2)' }}>
                            <TrophyIcon className='w-3.5 h-3.5 shrink-0' strokeWidth={1.5} style={{ color: 'var(--ink-3)' }} />
                            <span>Badge unlocked: {badgeAwarded.label}</span>
                        </span>
                    </div>
                )}
                {isPreview && (
                    <div className='px-4 py-3 flex items-center justify-between gap-2.5 text-[13px]' style={{ color: 'var(--ink-3)' }}>
                        <span>Preview mode</span>
                        <span className='tabular-nums'>No credits modified</span>
                    </div>
                )}
            </div>
        ) : null

    const formatSourceContext = (raw: string) => {
        const lower = raw.trim().toLowerCase()
        return lower.charAt(0).toUpperCase() + lower.slice(1)
    }

    return (
        <motion.div
            ref={stageHostRef}
            initial={
                reduced
                    ? { opacity: 0 }
                    : {
                          opacity: 0,
                          y: fromGiftBox ? 64 : 26,
                          scale: fromGiftBox ? 0.82 : 0.92,
                          rotateY: isHigh && isBoltsFamily ? -72 : 0,
                      }
            }
            animate={{ opacity: 1, y: 0, scale: 1, rotateY: 0 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 240, damping: 23, mass: 0.9 }}
            style={{ perspective: '1200px' }}
            data-season={isChristmas ? 'christmas' : undefined}
            className={`rewards-reveal-root r-${rarity} font-sans relative w-full max-w-[720px] mx-auto px-4 sm:px-0 flex flex-col items-center`}
        >
            {/* Static warm gold & white bokeh circles when Christmas theme is active */}
            {isChristmas && (
                <div aria-hidden='true' className='pointer-events-none absolute -inset-24 overflow-hidden z-0'>
                    {REVEAL_BOKEH.map((b, i) => (
                        <span
                            key={i}
                            className='absolute rounded-full blur-2xl'
                            style={{
                                top: 'top' in b ? b.top : undefined,
                                bottom: 'bottom' in b ? b.bottom : undefined,
                                left: 'left' in b ? b.left : undefined,
                                right: 'right' in b ? b.right : undefined,
                                width: b.size,
                                height: b.size,
                                backgroundColor: b.color,
                            }}
                        />
                    ))}
                </div>
            )}

            {/* Soft Directional Ambient Halo */}
            <div
                aria-hidden='true'
                className='pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-[0.45]'
                style={{
                    background: `radial-gradient(circle, ${effectiveGlow} 0%, transparent 66%)`,
                }}
            />

            {/* 1) Quiet Luxury Eyebrow (+ StringLights behind it when Christmas) */}
            <div className='relative z-10 w-full mb-6 sm:mb-8 flex items-center justify-center gap-2 flex-wrap pt-1'>
                {isChristmas && (
                    <div className='pointer-events-none absolute inset-x-0 -top-4 z-0'>
                        <StringLights />
                    </div>
                )}
                <div
                    className='relative z-10 h-7 px-3 rounded-full border backdrop-blur-[12px] inline-flex items-center gap-2'
                    style={{
                        backgroundColor: 'var(--glass)',
                        borderColor: isChristmas ? 'rgba(235, 203, 111, 0.4)' : 'var(--line)',
                    }}
                >
                    <span className='w-1.5 h-1.5 rounded-full shrink-0' style={{ backgroundColor: 'var(--accent)' }} aria-hidden='true' />
                    <span className='text-[11px] leading-none font-semibold uppercase tracking-[0.14em]' style={{ color: 'var(--ink-1)' }}>
                        {meta.label}
                    </span>
                    <span className='w-px h-2.5 bg-white/10 shrink-0' aria-hidden='true' />
                    <span
                        className='text-[11px] font-medium'
                        style={{ color: isChristmas ? 'var(--xmas-gold, #EBCB6F)' : 'var(--ink-2)' }}
                    >
                        {isChristmas ? 'Holiday event' : formatSourceContext(sourceTag)}
                    </span>
                </div>
                {isPreview && (
                    <span
                        className='relative z-10 h-7 px-3 rounded-full border backdrop-blur-[12px] inline-flex items-center text-[11px] font-medium'
                        style={{ backgroundColor: 'var(--glass)', borderColor: 'var(--line)', color: 'var(--ink-3)' }}
                    >
                        Preview
                    </span>
                )}
            </div>

            {/* ── CENTER HERO 3D / WEBGL ARTIFACT ── */}
            <div className='relative z-10 w-full flex flex-col items-center'>
                {/* 1. VPS DISCOUNT VOUCHER → Enlarged High-Contrast WebGL2 AdmitOneTicket */}
                {prizeType === 'vps_voucher' && (
                    <div className='w-full flex flex-col items-center'>
                        <div className='drop-shadow-[0_28px_56px_rgba(0,0,0,0.75)]'>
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
                        </div>

                        <div className='mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]'>
                            <span className='text-[12px] font-medium' style={{ color: 'var(--ink-3)' }}>
                                You received
                            </span>
                            <div
                                className='text-[28px] leading-tight font-semibold tracking-[-0.02em]'
                                style={{ color: 'var(--ink-1)' }}
                            >
                                -{discountPct}% VPS Voucher
                            </div>
                            <span className='text-[13px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                Valid {voucherExpiresDays} days · Code{' '}
                                <span className='font-mono' style={{ color: 'var(--ink-1)' }}>
                                    {voucherCode}
                                </span>
                            </span>
                        </div>

                        <div className='rr-btn-row mt-6'>
                            <Button
                                type='button'
                                variant={primaryBtnVariant}
                                size='lg'
                                onClick={() => onClose(false)}
                            >
                                {isPreview ? 'Close preview' : 'Save & continue'}
                            </Button>
                            <Button
                                type='button'
                                variant={secondaryBtnVariant}
                                size='lg'
                                onClick={handleCopyVoucher}
                            >
                                {copiedCode ? (
                                    <>
                                        <ClipboardDocumentCheckIcon
                                            className='w-4 h-4 shrink-0 text-emerald-400'
                                            strokeWidth={1.5}
                                        />
                                        <span>Copied</span>
                                    </>
                                ) : (
                                    <>
                                        <ClipboardDocumentIcon
                                            className='w-4 h-4 shrink-0'
                                            strokeWidth={1.5}
                                            style={{ color: 'var(--ink-2)' }}
                                        />
                                        <span className='font-mono text-[13px]'>{voucherCode}</span>
                                    </>
                                )}
                            </Button>
                        </div>

                        {quietMetaFooter}
                    </div>
                )}

                {/* 2. WHEEL RECHARGE → Refined Obsidian BurnConfirm + Quiet Actions */}
                {prizeType === 'wheel_recharge' && (
                    <div className='w-full max-w-[420px] flex flex-col items-center'>
                        <div
                            className='w-full rounded-[16px] overflow-hidden border bg-[#0b0f1b] shadow-[0_16px_40px_-12px_rgba(0,0,0,0.65)]'
                            style={{ borderColor: 'var(--line)' }}
                        >
                            <BurnConfirm
                                label='Hold to Burn Cooldown'
                                holdMs={1200}
                                burnMs={2050}
                                background='#0c101c'
                                afterBackground='#070a13'
                                glow='#f43f5e'
                                colors={['#3b0764', '#be123c', '#f59e0b', '#fef3c7']}
                                onConfirm={handleBurnAction}
                                style={{ width: '100%', minHeight: 315 }}
                                after={
                                    burningBusy || burnedDone ? (
                                        <div className='flex flex-col items-center justify-center text-center px-6 py-8'>
                                            <div
                                                className='w-10 h-10 rounded-[12px] flex items-center justify-center mb-4'
                                                style={{ backgroundColor: 'rgba(255,255,255,0.04)', color: 'var(--ink-1)' }}
                                            >
                                                <FireIcon className='w-4 h-4' strokeWidth={1.5} />
                                            </div>
                                            <div
                                                className='text-[22px] leading-tight font-semibold tracking-[-0.02em]'
                                                style={{ color: 'var(--ink-1)' }}
                                            >
                                                Cooldown cleared
                                            </div>
                                            <p
                                                className='text-[13px] font-medium mt-2 max-w-[320px] leading-relaxed'
                                                style={{ color: 'var(--ink-2)' }}
                                            >
                                                {isPreview
                                                    ? 'Preview complete. In live mode this clears your Daily Wheel timer.'
                                                    : 'Your Daily Wheel timer has been cleared. You can spin again now.'}
                                            </p>
                                            <div className='rr-btn-row mt-6'>
                                                <Button
                                                    type='button'
                                                    variant={primaryBtnVariant}
                                                    size='lg'
                                                    loading={burningBusy}
                                                    onClick={() => onClose(true)}
                                                >
                                                    Spin again
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <span aria-hidden='true' />
                                    )
                                }
                            >
                                <div className='flex flex-col items-center text-center px-6 pt-2'>
                                    <div
                                        className='w-10 h-10 rounded-[12px] flex items-center justify-center mb-4'
                                        style={{ backgroundColor: 'rgba(255,255,255,0.04)', color: 'var(--ink-1)' }}
                                    >
                                        <FireIcon className='w-4 h-4' strokeWidth={1.5} />
                                    </div>
                                    <h3
                                        className='text-[22px] leading-tight font-semibold tracking-[-0.02em]'
                                        style={{ color: 'var(--ink-1)' }}
                                    >
                                        Wheel Recharge Token
                                    </h3>
                                    <p
                                        className='text-[13px] font-medium mt-2 max-w-[300px] leading-relaxed'
                                        style={{ color: 'var(--ink-2)' }}
                                    >
                                        Press and hold below to clear your wheel cooldown immediately, or save it in your Loot Bag.
                                    </p>
                                </div>
                            </BurnConfirm>
                        </div>

                        {!burnedDone && (
                            <button
                                type='button'
                                onClick={() => onClose(false)}
                                className='rr-btn-tertiary mt-6'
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

                        <div className='mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]'>
                            <span className='text-[12px] font-medium' style={{ color: 'var(--ink-3)' }}>
                                You received
                            </span>
                            <div
                                className='text-[28px] leading-tight font-semibold tracking-[-0.02em]'
                                style={{ color: 'var(--ink-1)' }}
                            >
                                Free VPS Nano Pass
                            </div>
                            <span className='text-[13px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                Drag the right stub to deploy VPS Nano (0 BOLTs)
                            </span>
                        </div>

                        <div className='rr-btn-row mt-6'>
                            <Button
                                type='button'
                                variant={secondaryBtnVariant}
                                size='lg'
                                onClick={() => onClose(false)}
                            >
                                Keep in Loot Bag
                            </Button>
                        </div>

                        {quietMetaFooter}
                    </div>
                )}

                {/* 4. +VPS FREE DAYS → Full-Size WebGL2 TearableShaderTicket (Stays Visible After Tear!) */}
                {prizeType === 'vps_days' && (
                    <div className='w-full flex flex-col items-center'>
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

                        <div className='mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]'>
                            <span className='text-[12px] font-medium' style={{ color: 'var(--ink-3)' }}>
                                You received
                            </span>
                            <div
                                className='text-[28px] leading-tight font-semibold tracking-[-0.02em]'
                                style={{ color: 'var(--ink-1)' }}
                            >
                                +{vpsDays} VPS Days
                            </div>
                            <span className='text-[13px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                {daysRedeemed
                                    ? `Applied to ${selectedServerName}${isPreview ? ' (preview)' : ''}`
                                    : 'Select a target server and drag the right stub to apply'}
                            </span>
                        </div>

                        {!daysRedeemed ? (
                            <div className='rr-btn-row mt-6'>
                                <ObsidianServerDropdown
                                    servers={servers}
                                    selectedId={selectedServerId}
                                    onChange={setSelectedServerId}
                                    isPreview={isPreview}
                                />
                                <Button
                                    type='button'
                                    variant={secondaryBtnVariant}
                                    size='lg'
                                    onClick={() => onClose(false)}
                                >
                                    Save to Loot Bag
                                </Button>
                            </div>
                        ) : (
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                                className='rr-btn-row mt-6'
                            >
                                <Button
                                    type='button'
                                    variant={primaryBtnVariant}
                                    size='lg'
                                    onClick={() => onClose(false)}
                                >
                                    Done
                                </Button>
                            </motion.div>
                        )}

                        {quietMetaFooter}
                    </div>
                )}

                {/* 5. BOLTS / MYTHIC 8,000 / 2× TOKEN / SITE SLOT → Permanent Full-Scale 3D SpinPass */}
                {isBoltsFamily && (
                    <div className='w-full flex flex-col items-center'>
                        <div className='w-full max-w-[460px] h-[380px] sm:h-[460px] -my-2'>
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
                                font='"Geist", -apple-system, BlinkMacSystemFont, sans-serif'
                                monoFont='"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
                                cardColor={spinTheme.cardColor}
                                groundColor={spinTheme.groundColor}
                                inkColor={spinTheme.inkColor}
                                badgeTextColor={spinTheme.badgeTextColor}
                                lineColor={spinTheme.lineColor}
                                colors={spinTheme.colors}
                                style={{ width: '100%', height: '100%' }}
                                ariaLabel={`Vertex ${prizeLabel} Pass`}
                            />
                        </div>

                        {/* 2) Quiet Luxury Reward Summary */}
                        <div className='mt-6 sm:mt-8 flex flex-col items-center text-center gap-1 max-w-[420px]'>
                            <span className='text-[12px] font-medium' style={{ color: 'var(--ink-3)' }}>
                                You received
                            </span>
                            {finalBolts > 0 ? (
                                <div className='inline-flex items-baseline justify-center gap-1.5'>
                                    <svg
                                        viewBox={VERTEX_LOGO_VIEWBOX}
                                        width={22}
                                        height={22}
                                        className='self-center shrink-0'
                                        style={{ color: 'var(--accent)' }}
                                        aria-hidden='true'
                                    >
                                        <path d={VERTEX_LOGO_PATH} fill='currentColor' />
                                    </svg>
                                    <span
                                        className='text-[36px] sm:text-[44px] leading-none font-semibold tracking-[-0.03em] tabular-nums'
                                        style={{ color: 'var(--ink-1)' }}
                                    >
                                        <NumberFlow
                                            value={displayBolts}
                                            locales='en-US'
                                            format={{ useGrouping: true }}
                                        />
                                    </span>
                                    <span className='text-[14px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                        BOLTs
                                    </span>
                                </div>
                            ) : (
                                <div
                                    className='text-[28px] leading-tight font-semibold tracking-[-0.02em]'
                                    style={{ color: 'var(--ink-1)' }}
                                >
                                    {prizeLabel}
                                </div>
                            )}
                            <span className='text-[13px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                {bonusBolts > 0
                                    ? `Includes +${formatBolts(Math.round(bonusBolts))} booster bonus (${multiplierApplied}×)`
                                    : finalBolts > 0
                                        ? 'Added to your wallet'
                                        : prizeType === 'two_x_token'
                                            ? 'Saved in your Loot Bag for your next eligible spin'
                                            : 'Activated on your account'}
                            </span>
                        </div>

                        {/* 3) Primary Button */}
                        <div className='rr-btn-row mt-6'>
                            <Button
                                type='button'
                                variant={primaryBtnVariant}
                                size='lg'
                                onClick={() => onClose(false)}
                            >
                                {isPreview ? 'Close preview' : 'Claim reward'}
                            </Button>
                        </div>

                        {quietMetaFooter}
                    </div>
                )}
            </div>
        </motion.div>
    )
}
