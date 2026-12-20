import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    CheckCircleIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    FireIcon,
    ServerIcon,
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
import { TearTicket } from '@/components/ui/tear-ticket'
import { OwnedServer, PrizeDeliveryInfo, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'

export const VERTEX_LOGO_PATH =
    'm9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0'
export const VERTEX_LOGO_VIEWBOX = '0 0 245.25 214.5'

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
    badgeAwarded?: { label: string; rarity: RewardRarity } | null
    delivery?: PrizeDeliveryInfo
    isPreview?: boolean
    servers?: OwnedServer[]
    onClose: () => void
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
        cardColor: '#fff1f2',
        groundColor: '#fecdd3',
        inkColor: '#4c0519',
        badgeTextColor: '#fff1f2',
        lineColor: '#f43f5e',
        colors: ['#f43f5e', '#fbbf24', '#ec4899', '#fde047', '#a855f7'],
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
                colorBack: '#9f1239',
                colorFront: '#fde047',
                colorHighlight: '#fb7185',
                shape: 'swirl',
                type: '4x4',
                size: 0.75,
                speed: 0.55,
            },
            gradient: {
                ...TICKET_GRADIENT,
                colorLight: '#fef08a',
                colorMid: '#f43f5e',
                colorDark: '#881337',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#2a0612',
                watermarkColor: '#fef08a',
                watermarkOpacity: 0.55,
            },
        }
    }

    if (rarity === 'legendary' || discountPercent >= 25) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#b45309',
                colorFront: '#fef08a',
                colorHighlight: '#fbbf24',
                shape: 'warp',
                type: 'random',
                size: 0.65,
                speed: 0.45,
            },
            gradient: {
                ...TICKET_GRADIENT,
                colorLight: '#fef9c3',
                colorMid: '#f59e0b',
                colorDark: '#92400e',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#3b1804',
                watermarkColor: '#fef3c7',
                watermarkOpacity: 0.58,
            },
        }
    }

    if (rarity === 'epic' || discountPercent >= 20) {
        return {
            texture: {
                ...TICKET_TEXTURE,
                colorBack: '#4c1d95',
                colorFront: '#e9d5ff',
                colorHighlight: '#c084fc',
                shape: 'ripple',
                type: '4x4',
                size: 0.7,
                speed: 0.42,
            },
            gradient: {
                ...TICKET_GRADIENT,
                colorLight: '#f3e8ff',
                colorMid: '#a855f7',
                colorDark: '#3b0764',
            },
            layout: {
                ...TICKET_LAYOUT,
                inkColor: '#1e0638',
                watermarkColor: '#f3e8ff',
                watermarkOpacity: 0.5,
            },
        }
    }

    // Default -15% / Rare / Cyan-Cobalt
    return {
        texture: {
            ...TICKET_TEXTURE,
            colorBack: '#0369a1',
            colorFront: '#bae6fd',
            colorHighlight: '#38bdf8',
            shape: 'wave',
            type: 'random',
            size: 0.6,
            speed: 0.38,
        },
        gradient: {
            ...TICKET_GRADIENT,
            colorLight: '#e0f2fe',
            colorMid: '#0ea5e9',
            colorDark: '#0c4a6e',
        },
        layout: {
            ...TICKET_LAYOUT,
            inkColor: '#062033',
            watermarkColor: '#e0f2fe',
            watermarkOpacity: 0.52,
        },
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

export const RewardDropShowcase: React.FC<RewardDropShowcaseProps> = ({
    rarity,
    prizeLabel,
    prizeType,
    finalBolts,
    baseBolts,
    bonusBolts,
    multiplierApplied,
    sourceTag = 'VERTEX DROP',
    serial = '#VT-2027',
    notice,
    badgeAwarded,
    delivery,
    isPreview = false,
    servers = [],
    onClose,
    onBurnRecharge,
    onActivateFreeVps,
    onRedeemVpsDays,
}) => {
    const meta = RARITY_META[rarity]
    const [displayBolts, setDisplayBolts] = useState(0)
    const [copiedCode, setCopiedCode] = useState(false)
    const [burnedDone, setBurnedDone] = useState(false)
    const [burningBusy, setBurningBusy] = useState(false)
    const [daysRedeemed, setDaysRedeemed] = useState(false)
    const [selectedServerId, setSelectedServerId] = useState<number>(servers[0]?.id ?? 0)
    const ticketHostRef = useRef<HTMLDivElement>(null)
    const [ticketWidth, setTicketWidth] = useState(500)

    useEffect(() => {
        if (servers.length > 0 && !selectedServerId) {
            setSelectedServerId(servers[0].id)
        }
    }, [servers, selectedServerId])

    useEffect(() => {
        const t = setTimeout(() => setDisplayBolts(finalBolts), 180)
        return () => clearTimeout(t)
    }, [finalBolts])

    useEffect(() => {
        const el = ticketHostRef.current
        if (!el) return
        const update = () => {
            setTicketWidth(Math.max(290, Math.min(540, el.clientWidth - 8)))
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

    const voucherTheme = useMemo(
        () => getVoucherTicketTheme(rarity, discountPct),
        [rarity, discountPct]
    )

    const passFields: SpinPassField[] = useMemo(() => {
        if (prizeType === 'vps_nano_pass') {
            return [
                { label: 'PLAN', value: 'VPS NANO · FREE' },
                { label: 'RESOURCES', value: '13GB RAM · 3 vCPU' },
                { label: 'STORAGE', value: '100GB NVMe · 0 BOLTs' },
            ]
        }
        if (prizeType === 'two_x_token') {
            return [
                { label: 'BOOST', value: '2× NEXT SPIN' },
                { label: 'LIMIT', value: 'UP TO 1,000 BOLTs' },
                { label: 'STORAGE', value: 'SAVED TO LOOT BAG' },
            ]
        }
        if (prizeType === 'site_slot') {
            return [
                { label: 'UPGRADE', value: '+1 FREE SITE SLOT' },
                { label: 'DURATION', value: 'PERMANENT' },
                { label: 'STATUS', value: 'APPLIED INSTANTLY' },
            ]
        }
        return [
            {
                label: 'REWARD',
                value: finalBolts > 0 ? `+${finalBolts.toLocaleString()} BOLTs` : prizeLabel.toUpperCase(),
            },
            {
                label: 'TIER',
                value: `${meta.label.toUpperCase()} · ${sourceTag.toUpperCase()}`,
            },
            {
                label: 'STATUS',
                value:
                    multiplierApplied && multiplierApplied > 1
                        ? `${multiplierApplied}× BOOST APPLIED`
                        : 'CREDITED TO WALLET',
            },
        ]
    }, [prizeType, finalBolts, prizeLabel, meta.label, sourceTag, multiplierApplied])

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
        }, 420)
    }

    const handleTearVpsDays = async () => {
        soundEngine.playVaultBurst(rarity)
        if (!selectedServerId && !isPreview) return
        await onRedeemVpsDays?.(delivery?.inventory_id ?? null, selectedServerId, isPreview)
        setDaysRedeemed(true)
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.88, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 18, scale: 0.94, filter: 'blur(6px)' }}
            transition={{ type: 'spring', stiffness: 250, damping: 24, mass: 0.85 }}
            className='relative w-full max-w-[580px] mx-auto flex flex-col items-center'
        >
            {/* Ambient Phoenix Halo */}
            <div
                className='pointer-events-none absolute -inset-12 rounded-full blur-3xl opacity-45'
                style={{
                    background: `radial-gradient(circle, ${meta.glow} 0%, transparent 66%)`,
                }}
            />

            {/* Header Pill & Title */}
            <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, type: 'spring', stiffness: 320, damping: 26 }}
                className='relative z-10 flex flex-col items-center text-center mb-3'
            >
                <div className='flex items-center gap-2 mb-1.5'>
                    <span
                        className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.2em]'
                        style={{
                            color: meta.text,
                            background: `${meta.color}24`,
                            border: `1px solid ${meta.border}`,
                            boxShadow: `0 0 22px ${meta.glow}`,
                        }}
                    >
                        <SparklesIcon className='w-3.5 h-3.5' />
                        {meta.label} {rarity === 'mythic' ? 'JACKPOT' : 'DROP'}
                    </span>
                    <span className='text-[10px] font-mono uppercase tracking-widest text-neutral-400'>
                        {sourceTag}
                    </span>
                </div>
                {isPreview && (
                    <span className='text-[10px] font-bold uppercase tracking-widest text-amber-300 bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 rounded-full'>
                        Admin Test Mode · Preview Only
                    </span>
                )}
            </motion.div>

            {/* ── COMPONENT DISPATCH BY PRIZE TYPE ── */}
            <div className='relative z-10 w-full flex flex-col items-center'>
                {/* 1. VPS DISCOUNT VOUCHER → AdmitOneTicket (WebGL2 dithered 3D tilt ticket) */}
                {prizeType === 'vps_voucher' && (
                    <div ref={ticketHostRef} className='w-full flex flex-col items-center'>
                        <motion.div
                            initial={{ rotateX: 16, scale: 0.86, opacity: 0 }}
                            animate={{ rotateX: 0, scale: 1, opacity: 1 }}
                            transition={{ delay: 0.1, type: 'spring', stiffness: 230, damping: 22 }}
                            className='drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)]'
                        >
                            <AdmitOneTicket
                                name={`-${discountPct}% OFF VPS`}
                                presenter='VERTEX CLOUD PRESENTS'
                                event='VPS DISCOUNT VOUCHER'
                                venue={`CODE: ${voucherCode}`}
                                dates={`VALID ${voucherExpiresDays} DAYS`}
                                stubText='VOUCHER'
                                watermark={`-${discountPct}%`}
                                width={ticketWidth}
                                texture={voucherTheme.texture}
                                gradient={voucherTheme.gradient}
                                layout={voucherTheme.layout}
                                tilt={{ maxTilt: 11, scale: 1.03, glare: 0.2 }}
                            />
                        </motion.div>

                        <div className='mt-4 flex flex-wrap items-center justify-center gap-2.5'>
                            <button
                                type='button'
                                onClick={handleCopyVoucher}
                                className='inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer'
                            >
                                {copiedCode ? (
                                    <>
                                        <ClipboardDocumentCheckIcon className='w-4 h-4 text-emerald-400' />
                                        Copied {voucherCode}!
                                    </>
                                ) : (
                                    <>
                                        <ClipboardDocumentIcon className='w-4 h-4 text-cyan-300' />
                                        Copy Code: <span className='font-mono text-cyan-200'>{voucherCode}</span>
                                    </>
                                )}
                            </button>
                            <button
                                type='button'
                                onClick={onClose}
                                className='rounded-xl px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neutral-950 transition cursor-pointer hover:brightness-110'
                                style={{
                                    background: `linear-gradient(135deg, ${meta.text}, ${meta.color})`,
                                }}
                            >
                                Save & Continue
                            </button>
                        </div>
                    </div>
                )}

                {/* 2. WHEEL RECHARGE → BurnConfirm (Louis Studios WebGL Fire Hold-to-Burn) */}
                {prizeType === 'wheel_recharge' && (
                    <div className='w-full max-w-[440px] flex flex-col items-center'>
                        <div className='w-full rounded-2xl overflow-hidden border border-rose-500/35 shadow-[0_24px_60px_rgba(244,63,94,0.28)]'>
                            <BurnConfirm
                                label='Hold to Burn Cooldown'
                                holdMs={1250}
                                burnMs={2100}
                                background='#0d111d'
                                afterBackground='#070a12'
                                glow='#f43f5e'
                                colors={['#2e1065', '#be123c', '#f59e0b', '#fef3c7']}
                                onConfirm={handleBurnAction}
                                style={{ width: '100%', minHeight: 280 }}
                                after={
                                    <div className='flex flex-col items-center justify-center text-center px-6 py-6'>
                                        <div className='w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center mb-3'>
                                            <FireIcon className='w-6 h-6 text-emerald-300' />
                                        </div>
                                        <div className='text-lg font-black text-white'>
                                            Cooldown Burned!
                                        </div>
                                        <p className='text-xs text-neutral-300 mt-1 max-w-xs'>
                                            {isPreview
                                                ? 'Preview complete — in live mode this instantly resets your Daily Wheel timer.'
                                                : 'Your Daily Wheel cooldown has been completely wiped. Spin again right now!'}
                                        </p>
                                        <button
                                            type='button'
                                            onClick={onClose}
                                            className='mt-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-6 py-2.5 text-xs font-extrabold uppercase tracking-wider text-neutral-950 shadow-lg hover:brightness-110 transition cursor-pointer'
                                        >
                                            Spin Again Now
                                        </button>
                                    </div>
                                }
                            >
                                <div className='flex flex-col items-center text-center pt-1'>
                                    <span className='inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.2em] text-rose-300 mb-2'>
                                        <FireIcon className='w-3.5 h-3.5' /> VERTEX COOLDOWN INCINERATOR
                                    </span>
                                    <h3 className='text-xl font-black text-white leading-tight'>
                                        Wheel Recharge Token
                                    </h3>
                                    <p className='text-xs text-neutral-300 mt-1.5 max-w-[290px]'>
                                        Press &amp; hold below to incinerate your Daily Wheel cooldown immediately, or save it in your Loot Bag.
                                    </p>
                                </div>
                            </BurnConfirm>
                        </div>

                        {!burnedDone && (
                            <button
                                type='button'
                                onClick={onClose}
                                className='mt-3.5 text-xs font-semibold text-neutral-400 hover:text-white underline underline-offset-4 transition cursor-pointer'
                            >
                                Save to Loot Bag for later
                            </button>
                        )}
                    </div>
                )}

                {/* 3. FREE VPS NANO PASS → SpinPass on top + Perforated TearTicket pull-to-deploy footer */}
                {prizeType === 'vps_nano_pass' && (
                    <div className='w-full flex flex-col items-center'>
                        <div className='w-full max-w-[360px] h-[340px] -mb-3'>
                            <SpinPass
                                fields={passFields}
                                link='https://vertexnodes.top'
                                badge='VT'
                                footer='vertexnodes.top'
                                serial={serial}
                                markPath={VERTEX_LOGO_PATH}
                                markViewBox={VERTEX_LOGO_VIEWBOX}
                                autoSpin={true}
                                spinSpeed={30}
                                defaultAngle={16}
                                background='transparent'
                                cardColor={spinTheme.cardColor}
                                groundColor={spinTheme.groundColor}
                                inkColor={spinTheme.inkColor}
                                badgeTextColor={spinTheme.badgeTextColor}
                                lineColor={spinTheme.lineColor}
                                colors={spinTheme.colors}
                                style={{ width: '100%', height: '100%' }}
                                ariaLabel='Vertex Free VPS Nano Pass'
                            />
                        </div>

                        <div className='w-full flex justify-center mt-1'>
                            <TearTicket
                                orientation='horizontal'
                                width={420}
                                height={106}
                                stubSize={154}
                                radius={16}
                                holes={7}
                                holeSize={5}
                                rotate={0}
                                tilt={true}
                                tiltMax={6}
                                background='#0f172a'
                                stubBackground='#064e3b'
                                color='#ecfdf5'
                                borderColor='rgba(52, 211, 153, 0.55)'
                                onTear={handleTearFreeVps}
                                ariaLabel='Tear off stub to deploy your Free VPS Nano'
                                stub={
                                    <div className='w-full h-full flex flex-col items-center justify-center px-3 text-center'>
                                        <span className='text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300'>
                                            PULL TO TEAR
                                        </span>
                                        <span className='text-xs font-extrabold text-white mt-0.5'>
                                            ACTIVATE VPS
                                        </span>
                                        <span className='text-[10px] text-emerald-200/80 mt-0.5'>
                                            Drag stub →
                                        </span>
                                    </div>
                                }
                            >
                                <div className='w-full h-full flex flex-col justify-center px-5'>
                                    <span className='text-[10px] font-mono uppercase tracking-[0.18em] text-amber-300'>
                                        FREE 1-MONTH SERVER PASS
                                    </span>
                                    <div className='text-sm font-black text-white mt-0.5'>
                                        VPS Nano · 0 BOLTs Deploy
                                    </div>
                                    <div className='text-[11px] text-neutral-300 mt-0.5'>
                                        Opens Deploy Wizard locked to VPS Nano
                                    </div>
                                </div>
                            </TearTicket>
                        </div>

                        <button
                            type='button'
                            onClick={onClose}
                            className='mt-3 text-xs font-semibold text-neutral-400 hover:text-white underline underline-offset-4 transition cursor-pointer'
                        >
                            Keep in Loot Bag for later
                        </button>
                    </div>
                )}

                {/* 4. +VPS FREE DAYS → Vertical TearTicket with inline Server Picker */}
                {prizeType === 'vps_days' && (
                    <div className='w-full flex flex-col items-center'>
                        {!daysRedeemed ? (
                            <>
                                <TearTicket
                                    orientation='vertical'
                                    width={356}
                                    height={292}
                                    stubSize={92}
                                    radius={18}
                                    holes={11}
                                    holeSize={5}
                                    rotate={0}
                                    tilt={true}
                                    tiltMax={7}
                                    background='#0d1323'
                                    stubBackground={rarity === 'legendary' || rarity === 'mythic' ? '#78350f' : '#3b0764'}
                                    color='#f8fafc'
                                    borderColor={meta.border}
                                    disabled={!isPreview && servers.length === 0}
                                    onTear={handleTearVpsDays}
                                    ariaLabel={`Tear stub to add +${vpsDays} free VPS days`}
                                    stub={
                                        <div className='w-full h-full flex flex-col items-center justify-center text-center px-4'>
                                            <span className='text-[10px] font-black uppercase tracking-[0.22em] text-amber-200'>
                                                {!isPreview && servers.length === 0
                                                    ? 'NO SERVER YET'
                                                    : 'DRAG DOWN TO TEAR'}
                                            </span>
                                            <span className='text-sm font-black text-white mt-0.5'>
                                                {!isPreview && servers.length === 0
                                                    ? 'SAVE TO LOOT BAG'
                                                    : `APPLY +${vpsDays} DAYS`}
                                            </span>
                                        </div>
                                    }
                                >
                                    <div className='w-full h-full flex flex-col justify-between p-5'>
                                        <div>
                                            <div className='flex items-center justify-between'>
                                                <span className='text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-300'>
                                                    VERTEX EXTENSION PASS
                                                </span>
                                                <span className='text-[10px] font-mono text-neutral-400'>
                                                    {serial}
                                                </span>
                                            </div>
                                            <div className='mt-2 text-2xl font-black text-white tracking-tight'>
                                                +{vpsDays} Free VPS Days
                                            </div>
                                            <p className='text-[11px] text-neutral-400 mt-0.5'>
                                                Instantly extends server expiry &amp; activity window.
                                            </p>
                                        </div>

                                        <div
                                            className='pt-2'
                                            onPointerDown={(e) => e.stopPropagation()}
                                        >
                                            <label className='text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1 mb-1'>
                                                <ServerIcon className='w-3.5 h-3.5 text-cyan-400' />
                                                Target Server
                                            </label>
                                            {servers.length > 0 ? (
                                                <select
                                                    value={selectedServerId}
                                                    onChange={(e) => setSelectedServerId(Number(e.target.value))}
                                                    className='w-full rounded-lg bg-black/70 border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400'
                                                >
                                                    {servers.map((srv) => (
                                                        <option key={srv.id} value={srv.id} className='bg-neutral-900'>
                                                            {srv.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <div className='rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 text-[11px] text-neutral-400'>
                                                    {isPreview
                                                        ? 'Preview Server · vps-demo-01 (Test Mode)'
                                                        : 'Deploy a VPS first — item is safely stored in Loot Bag.'}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </TearTicket>

                                <button
                                    type='button'
                                    onClick={onClose}
                                    className='mt-3.5 text-xs font-semibold text-neutral-400 hover:text-white underline underline-offset-4 transition cursor-pointer'
                                >
                                    Save to Loot Bag for later
                                </button>
                            </>
                        ) : (
                            <div className='rounded-2xl border border-emerald-500/35 bg-emerald-950/40 px-6 py-6 text-center max-w-sm'>
                                <CheckCircleIcon className='w-10 h-10 text-emerald-400 mx-auto mb-2' />
                                <div className='text-base font-black text-white'>
                                    +{vpsDays} Free VPS Days Applied!
                                </div>
                                <p className='text-xs text-emerald-200/80 mt-1'>
                                    {isPreview
                                        ? 'Preview complete — in live mode your selected server expiry is extended immediately.'
                                        : 'Your server expiration timer has been extended.'}
                                </p>
                                <button
                                    type='button'
                                    onClick={onClose}
                                    className='mt-4 rounded-xl bg-emerald-500 px-6 py-2 text-xs font-extrabold uppercase tracking-wider text-neutral-950 cursor-pointer'
                                >
                                    Done
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* 5. BOLTS / LUCKY CRATE / 2x TOKEN / SITE SLOT / DEFAULT → SpinPass (Louis Studios 3D Foil Pass) */}
                {prizeType !== 'vps_voucher' &&
                    prizeType !== 'wheel_recharge' &&
                    prizeType !== 'vps_nano_pass' &&
                    prizeType !== 'vps_days' && (
                        <div className='w-full flex flex-col items-center'>
                            <div className='w-full max-w-[390px] h-[390px]'>
                                <SpinPass
                                    fields={passFields}
                                    link='https://vertexnodes.top'
                                    badge='VT'
                                    footer='vertexnodes.top'
                                    serial={serial}
                                    markPath={VERTEX_LOGO_PATH}
                                    markViewBox={VERTEX_LOGO_VIEWBOX}
                                    autoSpin={true}
                                    spinSpeed={28}
                                    defaultAngle={18}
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

                            {/* Odometer Payout + Notices */}
                            <motion.div
                                initial={{ opacity: 0, y: 14 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.16, type: 'spring', stiffness: 280, damping: 25 }}
                                className='flex flex-col items-center text-center -mt-3'
                            >
                                {finalBolts > 0 ? (
                                    <div className='inline-flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-2'>
                                        <BoltSvgIcon className='w-5 h-5 text-amber-400' />
                                        <span className='text-2xl font-black text-amber-300 tabular-nums'>
                                            +<NumberFlow value={displayBolts} />
                                        </span>
                                        <span className='text-xs font-extrabold uppercase tracking-wider text-amber-200/80'>
                                            BOLTs
                                        </span>
                                    </div>
                                ) : (
                                    <div className='text-lg font-black text-white'>{prizeLabel}</div>
                                )}

                                {baseBolts !== undefined && bonusBolts !== undefined && bonusBolts > 0 && (
                                    <p className='text-[11px] font-semibold text-cyan-300 mt-1.5'>
                                        Base {baseBolts.toLocaleString()} + {bonusBolts.toLocaleString()} Booster Bonus (
                                        {multiplierApplied}×)
                                    </p>
                                )}

                                <p className='text-[10px] text-neutral-400 mt-1'>
                                    Tip: Grab &amp; flick the 3D pass to spin it!
                                </p>

                                <button
                                    type='button'
                                    onClick={onClose}
                                    className='mt-3.5 rounded-xl px-8 py-2.5 text-xs font-extrabold uppercase tracking-widest text-neutral-950 shadow-lg hover:brightness-110 active:scale-[0.98] transition cursor-pointer'
                                    style={{
                                        background: `linear-gradient(135deg, ${meta.text}, ${meta.color})`,
                                        boxShadow: `0 10px 30px ${meta.glow}`,
                                    }}
                                >
                                    Collect &amp; Continue
                                </button>
                            </motion.div>
                        </div>
                    )}
            </div>

            {/* Anti-overflow / 2x Token Saved Notice */}
            {notice && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.24 }}
                    className='relative z-10 mt-3 max-w-md rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-2 text-center text-xs font-medium text-emerald-200'
                >
                    {notice}
                </motion.div>
            )}

            {/* Day 11 Commemorative Badge Strip */}
            {badgeAwarded && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.28, type: 'spring', stiffness: 320, damping: 24 }}
                    className='relative z-10 mt-3 max-w-md rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-2 text-center text-xs font-bold text-amber-200 flex items-center justify-center gap-2'
                >
                    <TrophyIcon className='w-4 h-4 text-amber-300 shrink-0' />
                    Commemorative Badge Unlocked: {badgeAwarded.label}
                </motion.div>
            )}
        </motion.div>
    )
}
