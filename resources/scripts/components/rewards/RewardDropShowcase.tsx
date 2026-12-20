import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    CheckCircleIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    FireIcon,
    ServerIcon,
    ShieldCheckIcon,
    SparklesIcon,
    TrophyIcon,
} from '@heroicons/react/24/outline'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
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
import { HolographicRewardCard } from './HolographicRewardCard'
import { TearableShaderTicket, type TearableShaderTicketTheme } from './TearableShaderTicket'
import { OwnedServer, PrizeDeliveryInfo, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'

export const VERTEX_LOGO_PATH =
    'm9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0'
export const VERTEX_LOGO_VIEWBOX = '0 0 245.25 214.5'

export type BoltsCardStyle = 'classic' | 'spinpass' | 'hybrid'

const BOLTS_STYLE_STORAGE_KEY = 'vertex_admin_bolts_card_style'

export function getStoredBoltsCardStyle(): BoltsCardStyle {
    if (typeof window === 'undefined') return 'classic'
    const raw = window.localStorage.getItem(BOLTS_STYLE_STORAGE_KEY)
    if (raw === 'spinpass' || raw === 'hybrid' || raw === 'classic') return raw
    return 'classic'
}

export function setStoredBoltsCardStyle(style: BoltsCardStyle): void {
    if (typeof window === 'undefined') return
    try {
        window.localStorage.setItem(BOLTS_STYLE_STORAGE_KEY, style)
    } catch {
        // ignore storage restrictions
    }
}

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
    boltsCardStyle?: BoltsCardStyle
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

/**
 * Luminous, high-contrast AdmitOneTicket themes so dark ink is >= 7:1 contrast across the entire ticket face.
 */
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

    // Default -15% / Rare / Luminous Ice-Cyan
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
    // Keep serial short (<= 6 chars) so SpinPass footer "vertexnodes.top" never truncates
    const clean = serial.replace(/[^A-Z0-9#]/gi, '').toUpperCase()
    if (clean.length <= 6) return clean
    const tail = clean.slice(-4)
    return `#${tail}`
}

export const RewardDropShowcase: React.FC<RewardDropShowcaseProps> = ({
    rarity,
    prizeLabel,
    prizeType,
    finalBolts,
    baseBolts = 0,
    bonusBolts = 0,
    multiplierApplied = 1,
    sourceTag = 'VERTEX DROP',
    serial = '#2027',
    notice,
    badgeAwarded,
    delivery,
    isPreview = false,
    servers = [],
    boltsCardStyle = 'classic',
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
    const stageHostRef = useRef<HTMLDivElement>(null)
    const [stageWidth, setStageWidth] = useState(680)
    const [hybridTilt, setHybridTilt] = useState({ rx: 0, ry: 0, px: 50, py: 50 })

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

    // Mode 1: Classic Framed HolographicRewardCard (exact old commanding Mythic look & feel)
    if (isBoltsFamily && boltsCardStyle === 'classic') {
        const classicSubtitle = isPreview
            ? 'Read-only preview — no credits or cooldowns modified.'
            : prizeType === 'site_slot'
                ? '+1 permanent Vertex Site slot unlocked on your account.'
                : prizeType === 'two_x_token'
                    ? 'Saved inside your Loot Bag for your next eligible BOLT spin.'
                    : 'Added to your Vertex wallet instantly.'

        return (
            <div className='w-full flex justify-center'>
                <HolographicRewardCard
                    rarity={rarity}
                    title={finalBolts > 0 ? Math.round(finalBolts).toLocaleString() : prizeLabel}
                    subtitle={classicSubtitle}
                    prizeType={prizeType}
                    baseBolts={baseBolts}
                    finalBolts={finalBolts}
                    multiplierApplied={multiplierApplied}
                    bonusBolts={bonusBolts}
                    tokenNotice={notice}
                    badgeAwarded={
                        badgeAwarded
                            ? {
                                  badge_key: badgeAwarded.badge_key || '2027_pioneer',
                                  label: badgeAwarded.label,
                                  rarity: badgeAwarded.rarity,
                              }
                            : null
                    }
                    isPreview={isPreview}
                    ctaLabel={isPreview ? 'Close Preview' : 'Collect & Continue'}
                    onClose={() => onClose(false)}
                />
            </div>
        )
    }

    // Mode 3: Hybrid (Commanding Framed Obsidian Chassis + Embedded Interactive 3D SpinPass)
    if (isBoltsFamily && boltsCardStyle === 'hybrid') {
        const handleHybridMove = (e: React.MouseEvent<HTMLDivElement>) => {
            const rect = e.currentTarget.getBoundingClientRect()
            const nx = (e.clientX - rect.left) / rect.width
            const ny = (e.clientY - rect.top) / rect.height
            setHybridTilt({
                rx: (0.5 - ny) * 10,
                ry: (nx - 0.5) * 10,
                px: nx * 100,
                py: ny * 100,
            })
        }

        return (
            <div className='relative flex flex-col items-center justify-center' style={{ perspective: '1200px' }}>
                <motion.div
                    onMouseMove={handleHybridMove}
                    onMouseLeave={() => setHybridTilt({ rx: 0, ry: 0, px: 50, py: 50 })}
                    initial={
                        reduced
                            ? { opacity: 0 }
                            : {
                                  scale: fromGiftBox ? 0.72 : 0.6,
                                  rotateY: isHigh ? -140 : -20,
                                  y: fromGiftBox ? 68 : 34,
                                  opacity: 0,
                              }
                    }
                    animate={{
                        scale: 1,
                        rotateY: hybridTilt.ry,
                        rotateX: hybridTilt.rx,
                        y: 0,
                        opacity: 1,
                    }}
                    transition={{
                        type: 'spring',
                        stiffness: isMythic ? 240 : 280,
                        damping: isMythic ? 18 : 22,
                    }}
                    style={{
                        transformStyle: 'preserve-3d',
                        borderColor: meta.border,
                        boxShadow: `0 28px 72px -14px rgba(0,0,0,0.88), 0 0 ${isMythic ? '70px' : '40px'} ${meta.glow}`,
                    }}
                    className='relative w-[360px] sm:w-[430px] rounded-3xl border-2 bg-[#0b0e17]/95 backdrop-blur-2xl p-6 overflow-hidden select-none'
                >
                    <div
                        className='pointer-events-none absolute inset-0 transition-opacity duration-200'
                        style={{
                            background: `radial-gradient(circle at ${hybridTilt.px}% ${hybridTilt.py}%, rgba(255,255,255,0.22), ${meta.glow} 28%, transparent 68%)`,
                            mixBlendMode: 'screen',
                        }}
                    />

                    <div className='relative z-10 flex flex-col items-center text-center'>
                        {/* Top status row */}
                        <div className='flex items-center gap-2 mb-2'>
                            <span
                                className='px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.16em] border'
                                style={{
                                    color: meta.text,
                                    backgroundColor: meta.bg,
                                    borderColor: meta.border,
                                    boxShadow: `0 4px 18px ${meta.glow}`,
                                }}
                            >
                                {formatRarityHeadline(rarity)}
                            </span>
                            {isPreview && (
                                <span className='px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-200 border border-amber-400/35'>
                                    Preview
                                </span>
                            )}
                        </div>

                        {/* Interactive 3D SpinPass embedded in Hero Slot */}
                        <div
                            className='w-full h-[310px] -my-2'
                            onMouseMove={(e) => e.stopPropagation()}
                        >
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
                        </div>

                        {/* Odometer Payout Box */}
                        {finalBolts > 0 ? (
                            <div className='mt-1 w-full px-5 py-3 rounded-2xl bg-black/45 border border-white/10 flex flex-col items-center'>
                                <div className='flex items-baseline gap-1.5'>
                                    <span className='text-sm font-bold text-slate-300'>+</span>
                                    <span
                                        className='text-4xl font-black tracking-tight tabular-nums'
                                        style={{ color: isMythic ? '#FEF08A' : meta.text }}
                                    >
                                        <NumberFlow value={displayBolts} />
                                    </span>
                                    <span className='text-xs font-extrabold uppercase tracking-widest text-amber-300 ml-1'>
                                        BOLTs
                                    </span>
                                </div>
                                {(multiplierApplied > 1 || bonusBolts > 0) && (
                                    <div className='text-[11px] font-bold text-cyan-200 mt-1'>
                                        Base {Math.round(baseBolts).toLocaleString()} +{' '}
                                        {Math.round(bonusBolts > 0 ? bonusBolts : finalBolts - baseBolts).toLocaleString()}{' '}
                                        ({multiplierApplied}× Boost)
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className='mt-1 text-xl font-black text-white'>{prizeLabel}</div>
                        )}

                        {notice && (
                            <div className='mt-3 w-full rounded-xl bg-cyan-500/12 border border-cyan-400/35 px-3.5 py-2.5 flex items-start gap-2.5 text-left'>
                                <ShieldCheckIcon className='w-4 h-4 text-cyan-300 shrink-0 mt-0.5' />
                                <p className='text-[11px] leading-relaxed font-medium text-cyan-100'>{notice}</p>
                            </div>
                        )}

                        {badgeAwarded && (
                            <div className='mt-2.5 w-full rounded-xl bg-amber-500/15 border border-amber-400/40 px-3.5 py-2 flex items-center justify-center gap-2'>
                                <TrophyIcon className='w-4 h-4 text-amber-300 shrink-0' />
                                <span className='text-[11px] font-extrabold text-amber-100'>
                                    Unlocked Badge: {badgeAwarded.label}
                                </span>
                            </div>
                        )}

                        <button
                            type='button'
                            onClick={() => onClose(false)}
                            className='mt-5 w-full py-3 px-4 rounded-xl text-sm font-extrabold text-slate-950 transition active:scale-[0.98] cursor-pointer shadow-[0_10px_28px_rgba(0,0,0,0.45)] hover:brightness-105'
                            style={{
                                background: isMythic
                                    ? 'linear-gradient(135deg, #FDE047, #F59E0B, #F43F5E)'
                                    : isHigh
                                        ? `linear-gradient(135deg, #FFFFFF, ${meta.color})`
                                        : 'linear-gradient(135deg, #F1F5F9, #94A3B8)',
                            }}
                        >
                            {isPreview ? 'Close Preview' : 'Collect & Continue'}
                        </button>
                    </div>
                </motion.div>
            </div>
        )
    }

    // Cinema Stage + Single Unified Dock (for Full-Scale SpinPass, AdmitOneTicket, TearableShaderTicket, and BurnConfirm)
    const ticketRenderWidth = Math.max(310, Math.min(700, stageWidth))
    const tearTicketRenderWidth = Math.max(310, Math.min(670, stageWidth))

    return (
        <motion.div
            ref={stageHostRef}
            initial={
                reduced
                    ? { opacity: 0 }
                    : {
                          opacity: 0,
                          y: fromGiftBox ? 72 : 28,
                          scale: fromGiftBox ? 0.76 : 0.9,
                          rotateY: isHigh && isBoltsFamily ? -90 : 0,
                      }
            }
            animate={{ opacity: 1, y: 0, scale: 1, rotateY: 0 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 250, damping: 22, mass: 0.88 }}
            style={{ perspective: '1200px' }}
            className='relative w-full max-w-[720px] mx-auto flex flex-col items-center'
        >
            {/* Soft Directional Ambient Halo */}
            <div
                aria-hidden='true'
                className='pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45'
                style={{
                    background: `radial-gradient(circle, ${meta.glow} 0%, transparent 66%)`,
                }}
            />

            {/* Single Clean Status Pill (Fixes duplicate MYTHIC JACKPOT JACKPOT & removes double-stacked pills) */}
            <div className='relative z-10 mb-3 flex items-center justify-center'>
                <div
                    className='inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border bg-[#080c16]/85 backdrop-blur-md'
                    style={{
                        color: meta.text,
                        borderColor: meta.border,
                        boxShadow: `0 8px 24px -6px rgba(0,0,0,0.7), 0 0 20px ${meta.glow}`,
                    }}
                >
                    <SparklesIcon className='w-3.5 h-3.5 shrink-0' />
                    <span>{formatRarityHeadline(rarity)}</span>
                    <span className='opacity-40'>·</span>
                    <span className='text-[10px] font-mono tracking-wider text-slate-200'>{sourceTag}</span>
                    {isPreview && (
                        <>
                            <span className='opacity-40'>·</span>
                            <span className='text-[10px] font-bold text-amber-300'>PREVIEW</span>
                        </>
                    )}
                </div>
            </div>

            {/* ── CENTER HERO 3D ARTIFACT ── */}
            <div className='relative z-10 w-full flex flex-col items-center'>
                {/* A. VPS DISCOUNT VOUCHER → Enlarged High-Contrast WebGL2 AdmitOneTicket (~700px) */}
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

                        {/* Single Unified Dock */}
                        <div className='mt-5 w-full max-w-[540px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-3'>
                            <div className='flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5'>
                                <button
                                    type='button'
                                    onClick={handleCopyVoucher}
                                    className='flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.06] hover:bg-white/[0.12] px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer'
                                >
                                    {copiedCode ? (
                                        <>
                                            <ClipboardDocumentCheckIcon className='w-4 h-4 text-emerald-300 shrink-0' />
                                            <span>Copied {voucherCode}</span>
                                        </>
                                    ) : (
                                        <>
                                            <ClipboardDocumentIcon className='w-4 h-4 text-cyan-300 shrink-0' />
                                            <span>Copy Code:</span>
                                            <span className='font-mono text-cyan-200'>{voucherCode}</span>
                                        </>
                                    )}
                                </button>
                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='rounded-xl px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition cursor-pointer hover:brightness-105 active:scale-[0.98]'
                                    style={{
                                        background: `linear-gradient(135deg, #FFFFFF, ${meta.color})`,
                                    }}
                                >
                                    Save &amp; Continue
                                </button>
                            </div>

                            {(notice || badgeAwarded) && (
                                <div className='pt-2.5 border-t border-white/10 space-y-1.5 text-xs'>
                                    {notice && <p className='text-cyan-100 font-medium text-center'>{notice}</p>}
                                    {badgeAwarded && (
                                        <div className='flex items-center justify-center gap-1.5 font-bold text-amber-200'>
                                            <TrophyIcon className='w-4 h-4 text-amber-300 shrink-0' />
                                            <span>Unlocked Badge: {badgeAwarded.label}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* B. WHEEL RECHARGE → Refined Obsidian-Framed BurnConfirm */}
                {prizeType === 'wheel_recharge' && (
                    <div className='w-full max-w-[470px] flex flex-col items-center'>
                        <div
                            className='w-full rounded-3xl overflow-hidden border bg-[#0b0f1b]'
                            style={{
                                borderColor: 'rgba(244, 63, 94, 0.38)',
                                boxShadow: '0 26px 64px -12px rgba(0,0,0,0.85), 0 0 42px rgba(244,63,94,0.22)',
                            }}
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
                                style={{ width: '100%', minHeight: 310 }}
                                after={
                                    <div className='flex flex-col items-center justify-center text-center px-7 py-7'>
                                        <div className='w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3'>
                                            <FireIcon className='w-6 h-6 text-emerald-300' />
                                        </div>
                                        <div className='text-xl font-black text-white'>Cooldown Incinerated</div>
                                        <p className='text-xs text-slate-200 mt-1.5 max-w-xs leading-relaxed'>
                                            {isPreview
                                                ? 'Preview complete — in live mode this immediately resets your Daily Wheel timer.'
                                                : 'Your Daily Wheel timer has been wiped clean. Spin again right now.'}
                                        </p>
                                        <button
                                            type='button'
                                            onClick={() => onClose(true)}
                                            className='mt-5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-7 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-105 active:scale-[0.98] transition cursor-pointer'
                                        >
                                            Spin Again Now
                                        </button>
                                    </div>
                                }
                            >
                                <div className='flex flex-col items-center text-center px-4 pt-2'>
                                    <div className='w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center text-rose-300 mb-3'>
                                        <FireIcon className='w-6 h-6' />
                                    </div>
                                    <h3 className='text-2xl font-black text-white tracking-tight'>
                                        Wheel Recharge Token
                                    </h3>
                                    <p className='text-xs text-slate-300 mt-1.5 max-w-[300px] leading-relaxed'>
                                        Press and hold below to burn away your active wheel cooldown immediately, or store it in your Loot Bag.
                                    </p>
                                </div>
                            </BurnConfirm>
                        </div>

                        {(!burnedDone || notice || badgeAwarded) && (
                            <div className='mt-4 w-full rounded-2xl border border-white/10 bg-[#0a0e18]/90 backdrop-blur-xl px-4 py-3 shadow-[0_16px_40px_rgba(0,0,0,0.65)] space-y-2 text-center'>
                                {!burnedDone && (
                                    <button
                                        type='button'
                                        onClick={() => onClose(false)}
                                        className='w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-bold text-slate-200 hover:text-white transition cursor-pointer'
                                    >
                                        Save to Loot Bag for Later
                                    </button>
                                )}
                                {notice && <p className='text-xs text-cyan-100 font-medium'>{notice}</p>}
                                {badgeAwarded && (
                                    <div className='flex items-center justify-center gap-1.5 text-xs font-bold text-amber-200 pt-0.5'>
                                        <TrophyIcon className='w-4 h-4 text-amber-300 shrink-0' />
                                        <span>Unlocked Badge: {badgeAwarded.label}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* C. FREE VPS NANO PASS → Full-Size WebGL2 TearableShaderTicket (~670px) */}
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

                        <div className='mt-5 w-full max-w-[540px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl px-4 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-2.5'>
                            <div className='flex flex-col sm:flex-row items-center justify-between gap-3'>
                                <p className='text-xs text-amber-100/90 font-medium text-center sm:text-left'>
                                    Drag the perforated right stub to launch the Deploy Wizard locked to <strong className='text-white'>VPS Nano (0 BOLTs)</strong>.
                                </p>
                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='shrink-0 rounded-xl border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-4 py-2 text-xs font-bold text-white transition cursor-pointer'
                                >
                                    Keep in Loot Bag
                                </button>
                            </div>
                            {(notice || badgeAwarded) && (
                                <div className='pt-2 border-t border-white/10 space-y-1 text-xs text-center'>
                                    {notice && <p className='text-cyan-100 font-medium'>{notice}</p>}
                                    {badgeAwarded && (
                                        <div className='flex items-center justify-center gap-1.5 font-bold text-amber-200'>
                                            <TrophyIcon className='w-4 h-4 text-amber-300 shrink-0' />
                                            <span>Unlocked Badge: {badgeAwarded.label}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* D. +VPS FREE DAYS → Full-Size WebGL2 TearableShaderTicket + Unified Server Dock */}
                {prizeType === 'vps_days' && (
                    <div className='w-full flex flex-col items-center'>
                        {!daysRedeemed ? (
                            <>
                                <TearableShaderTicket
                                    presenter='VERTEX CLOUD PRESENTS'
                                    event='SERVER EXPIRY EXTENSION'
                                    title={`+${vpsDays} VPS DAYS`}
                                    footerLeft='EXTENDS EXPIRY & ACTIVITY'
                                    footerRight={shortSerial}
                                    stubLabel={!isPreview && servers.length === 0 ? 'LOOT BAG' : 'TEAR TO APPLY'}
                                    stubHint='DRAG STUB'
                                    watermark={`+${vpsDays}D`}
                                    width={tearTicketRenderWidth}
                                    theme={daysTearTheme}
                                    disabled={!isPreview && servers.length === 0}
                                    onTear={handleTearVpsDays}
                                    ariaLabel={`Tear off the right ticket stub to apply +${vpsDays} free VPS days`}
                                />

                                <div className='mt-5 w-full max-w-[560px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.75)] space-y-2.5'>
                                    <div className='flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5'>
                                        <div className='flex-1 flex items-center gap-2.5 rounded-xl bg-black/55 border border-white/12 px-3 py-2'>
                                            <ServerIcon className='w-4 h-4 text-cyan-300 shrink-0' />
                                            {servers.length > 0 ? (
                                                <select
                                                    value={selectedServerId}
                                                    onChange={(e) => setSelectedServerId(Number(e.target.value))}
                                                    aria-label='Target Server'
                                                    className='w-full bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer'
                                                >
                                                    {servers.map((srv) => (
                                                        <option key={srv.id} value={srv.id} className='bg-neutral-900 text-white'>
                                                            {srv.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <span className='text-xs text-slate-300 truncate'>
                                                    {isPreview
                                                        ? 'Preview Target: vps-demo-01'
                                                        : 'No active VPS — stored safely in Loot Bag'}
                                                </span>
                                            )}
                                        </div>

                                        <button
                                            type='button'
                                            onClick={() => onClose(false)}
                                            className='shrink-0 rounded-xl border border-white/15 bg-white/[0.07] hover:bg-white/[0.13] px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer'
                                        >
                                            Save to Loot Bag
                                        </button>
                                    </div>

                                    {(notice || badgeAwarded) && (
                                        <div className='pt-2 border-t border-white/10 space-y-1 text-xs text-center'>
                                            {notice && <p className='text-cyan-100 font-medium'>{notice}</p>}
                                            {badgeAwarded && (
                                                <div className='flex items-center justify-center gap-1.5 font-bold text-amber-200'>
                                                    <TrophyIcon className='w-4 h-4 text-amber-300 shrink-0' />
                                                    <span>Unlocked Badge: {badgeAwarded.label}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className='w-full max-w-[420px] rounded-3xl border border-emerald-400/40 bg-[#0b121e]/95 p-7 text-center shadow-[0_26px_64px_rgba(0,0,0,0.85)]'>
                                <CheckCircleIcon className='w-12 h-12 text-emerald-300 mx-auto mb-3' />
                                <div className='text-xl font-black text-white'>
                                    +{vpsDays} Free VPS Days Applied
                                </div>
                                <p className='text-xs text-slate-200 mt-1.5 leading-relaxed'>
                                    {isPreview
                                        ? 'Preview complete — in live mode your selected server expiry is extended immediately.'
                                        : 'Your server expiration & activity timers have been extended.'}
                                </p>
                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='mt-5 w-full rounded-xl bg-emerald-400 hover:bg-emerald-300 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 transition cursor-pointer'
                                >
                                    Done
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* E. Mode 2: Full-Scale SpinPass (`boltsCardStyle === 'spinpass'`) + Single Unified Dock */}
                {isBoltsFamily && boltsCardStyle === 'spinpass' && (
                    <div className='w-full flex flex-col items-center'>
                        <div className='w-full max-w-[460px] h-[500px] -my-3'>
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
                        </div>

                        {/* Single Unified Dock (No scattered floating boxes) */}
                        <div className='w-full max-w-[480px] rounded-2xl border border-white/12 bg-[#0a0e18]/92 backdrop-blur-xl p-4 shadow-[0_22px_54px_rgba(0,0,0,0.78)] space-y-3'>
                            <div className='flex flex-col sm:flex-row items-center justify-between gap-3'>
                                <div className='flex items-center gap-2.5'>
                                    {finalBolts > 0 ? (
                                        <>
                                            <BoltSvgIcon className='w-6 h-6 text-amber-400 shrink-0' />
                                            <div>
                                                <div className='flex items-baseline gap-1.5'>
                                                    <span
                                                        className='text-2xl sm:text-3xl font-black tabular-nums leading-none'
                                                        style={{ color: isMythic ? '#FEF08A' : meta.text }}
                                                    >
                                                        +<NumberFlow value={displayBolts} />
                                                    </span>
                                                    <span className='text-xs font-extrabold uppercase tracking-wider text-amber-300'>
                                                        BOLTs
                                                    </span>
                                                </div>
                                                {bonusBolts > 0 && (
                                                    <div className='text-[11px] font-semibold text-cyan-200 mt-0.5'>
                                                        Includes +{Math.round(bonusBolts).toLocaleString()} Booster Bonus ({multiplierApplied}×)
                                                    </div>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <div className='text-lg font-black text-white'>{prizeLabel}</div>
                                    )}
                                </div>

                                <button
                                    type='button'
                                    onClick={() => onClose(false)}
                                    className='w-full sm:w-auto rounded-xl px-7 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg hover:brightness-105 active:scale-[0.98] transition cursor-pointer'
                                    style={{
                                        background: isMythic
                                            ? 'linear-gradient(135deg, #FDE047, #F59E0B, #F43F5E)'
                                            : `linear-gradient(135deg, #FFFFFF, ${meta.color})`,
                                    }}
                                >
                                    {isPreview ? 'Close Preview' : 'Collect & Continue'}
                                </button>
                            </div>

                            {(notice || badgeAwarded) && (
                                <div className='pt-2.5 border-t border-white/10 space-y-1.5 text-xs'>
                                    {notice && (
                                        <div className='flex items-start gap-2 text-cyan-100 font-medium'>
                                            <ShieldCheckIcon className='w-4 h-4 text-cyan-300 shrink-0 mt-0.5' />
                                            <span>{notice}</span>
                                        </div>
                                    )}
                                    {badgeAwarded && (
                                        <div className='flex items-center gap-2 font-bold text-amber-200'>
                                            <TrophyIcon className='w-4 h-4 text-amber-300 shrink-0' />
                                            <span>Unlocked Badge: {badgeAwarded.label}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </motion.div>
    )
}
