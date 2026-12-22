import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FastForward, Sparkles } from 'lucide-react'
import { AdventOpenResult, OwnedServer, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'
import { GiftReveal } from '@/components/ui/gift-reveal'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import {
    formatRarityHeadline,
    preloadRewardShowcaseChunks,
    RewardDropShowcase,
} from './RewardDropShowcase'
import { REWARDS_Z, useModalA11y } from './modalA11y'
import { launchBoltsFlyChip } from './BoltsFlyChip'

export interface VaultUnboxingModalProps {
    open: boolean
    dayNumber: number
    result: AdventOpenResult | null
    servers?: OwnedServer[]
    onClose: (didBurnRecharge?: boolean) => void
    onBurnRecharge?: (inventoryId: number | null, isPreview: boolean) => Promise<void> | void
    onActivateFreeVps?: (inventoryId: number | null, isPreview: boolean) => void
    onRedeemVpsDays?: (inventoryId: number | null, serverId: number, isPreview: boolean) => Promise<void> | void
}

const GIFT_PALETTES: Record<
    RewardRarity,
    { color: string; ribbonColor: string; glowColor: string; flash: string }
> = {
    common: {
        color: '#2b3952',
        ribbonColor: '#e2e8f0',
        glowColor: RARITY_META.common.color,
        flash: RARITY_META.common.glow,
    },
    uncommon: {
        color: '#0e4438',
        ribbonColor: '#a7f3d0',
        glowColor: RARITY_META.uncommon.color,
        flash: RARITY_META.uncommon.glow,
    },
    rare: {
        color: '#0e3c5c',
        ribbonColor: '#bae6fd',
        glowColor: RARITY_META.rare.color,
        flash: RARITY_META.rare.glow,
    },
    epic: {
        color: '#461a7a',
        ribbonColor: '#f3e8ff',
        glowColor: RARITY_META.epic.color,
        flash: RARITY_META.epic.glow,
    },
    legendary: {
        color: '#783908',
        ribbonColor: '#fef3c7',
        glowColor: RARITY_META.legendary.color,
        flash: RARITY_META.legendary.glow,
    },
    mythic: {
        color: '#7a0e30',
        ribbonColor: '#fef08a',
        glowColor: RARITY_META.mythic.color,
        flash: RARITY_META.mythic.glow,
    },
}

const MYSTERY_PALETTE = {
    color: '#1e293b',
    ribbonColor: '#cbd5e1',
    glowColor: '#3b82f6',
}

/**
 * Per-rarity unwrap cadence tuned for target totals:
 * Common ≈ 2.8s, Uncommon/Rare ≈ 3.2s, Epic ≈ 3.8s, Legendary ≈ 4.6s, Mythic ≈ 7.0s.
 */
const UNWRAP_TIMINGS: Record<RewardRarity, { cardMountMs: number; revealedMs: number }> = {
    common: { cardMountMs: 560, revealedMs: 920 },
    uncommon: { cardMountMs: 720, revealedMs: 1120 },
    rare: { cardMountMs: 820, revealedMs: 1260 },
    epic: { cardMountMs: 1050, revealedMs: 1620 },
    legendary: { cardMountMs: 1350, revealedMs: 2050 },
    mythic: { cardMountMs: 1950, revealedMs: 2800 },
}

type UnboxPhase = 'tension' | 'ready' | 'unwrapping' | 'revealed'

export const VaultUnboxingModal: React.FC<VaultUnboxingModalProps> = ({
    open,
    dayNumber,
    result,
    servers = [],
    onClose,
    onBurnRecharge,
    onActivateFreeVps,
    onRedeemVpsDays,
}) => {
    const [phase, setPhase] = useState<UnboxPhase>('tension')
    const [charge, setCharge] = useState(0)
    const [boxOpen, setBoxOpen] = useState(false)
    const [cardMounted, setCardMounted] = useState(false)
    const [flashVisible, setFlashVisible] = useState(false)
    const [shakeScreen, setShakeScreen] = useState(false)
    const [burstActive, setBurstActive] = useState(false)
    const [burstKey, setBurstKey] = useState(0)
    const [canSkip, setCanSkip] = useState(false)
    const [mythicFlareActive, setMythicFlareActive] = useState(false)

    const unwrapTimersRef = useRef<number[]>([])
    const chargeRafRef = useRef<number>(0)
    const chargeValueRef = useRef(0)
    const lastChargeBucketRef = useRef(-1)
    const mythicRiserFiredRef = useRef(false)
    const holdingRef = useRef(false)
    const autoChargingRef = useRef(false)
    const pressDownAtRef = useRef(0)
    const phaseRef = useRef<UnboxPhase>('tension')
    const dialogRef = useRef<HTMLDivElement | null>(null)
    const chipLaunchedRef = useRef(false)
    const titleId = useId()
    phaseRef.current = phase

    const clearAllAsync = useCallback(() => {
        unwrapTimersRef.current.forEach(id => window.clearTimeout(id))
        unwrapTimersRef.current = []
        if (chargeRafRef.current) {
            cancelAnimationFrame(chargeRafRef.current)
            chargeRafRef.current = 0
        }
        soundEngine.stopChargeHum()
        holdingRef.current = false
        autoChargingRef.current = false
    }, [])

    const handleFinishClose = useCallback(
        (didBurnRecharge?: boolean) => {
            if (result && result.final_bolts > 0 && !chipLaunchedRef.current) {
                chipLaunchedRef.current = true
                const meta = RARITY_META[result.rarity]
                launchBoltsFlyChip(`+${Math.round(result.final_bolts).toLocaleString()} BOLTs`, meta.color)
            }
            onClose(didBurnRecharge)
        },
        [onClose, result]
    )

    const handleEscape = useCallback(() => {
        handleFinishClose(false)
    }, [handleFinishClose])

    useModalA11y({
        open: Boolean(open && result),
        containerRef: dialogRef,
        // Escape only allowed once revealed; never during tension/ready/unwrapping so claims stay exactly-once
        allowEscape: phase === 'revealed',
        onEscape: handleEscape,
    })

    useEffect(() => {
        const onVis = () => {
            if (document.hidden && chargeRafRef.current) {
                cancelAnimationFrame(chargeRafRef.current)
                chargeRafRef.current = 0
                holdingRef.current = false
            }
        }
        document.addEventListener('visibilitychange', onVis)
        return () => document.removeEventListener('visibilitychange', onVis)
    }, [])

    const skipToRevealed = useCallback(() => {
        if (!result || phaseRef.current === 'revealed') return
        clearAllAsync()
        preloadRewardShowcaseChunks(result.prize_type)
        chargeValueRef.current = 0
        setCharge(0)
        setFlashVisible(false)
        setShakeScreen(false)
        setBoxOpen(true)
        setCardMounted(true)
        setPhase('revealed')
        soundEngine.playWinFanfare(result.rarity)
    }, [result, clearAllAsync])

    const popGiftOpen = useCallback(() => {
        if (!result || phaseRef.current !== 'ready') return
        holdingRef.current = false
        autoChargingRef.current = false
        if (chargeRafRef.current) {
            cancelAnimationFrame(chargeRafRef.current)
            chargeRafRef.current = 0
        }

        // Exact 80ms freeze frame at 100% charge before burst
        soundEngine.stopChargeHum()
        setPhase('unwrapping')
        unwrapTimersRef.current.push(
            window.setTimeout(() => {
                const isMythic = result.rarity === 'mythic'
                const isHighRarity = result.rarity === 'legendary' || isMythic
                const reduced =
                    typeof window !== 'undefined' &&
                    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
                const timings = UNWRAP_TIMINGS[result.rarity] ?? UNWRAP_TIMINGS.common

                chargeValueRef.current = 0
                setCharge(0)
                setBoxOpen(true)

                if (!reduced) {
                    setBurstKey(k => k + 1)
                    setBurstActive(true)
                }

                soundEngine.playVaultBurst(result.rarity)
                soundEngine.playWinFanfare(result.rarity)

                if (isMythic && !reduced) {
                    setMythicFlareActive(true)
                    setShakeScreen(true)
                    unwrapTimersRef.current.push(window.setTimeout(() => setShakeScreen(false), 480))
                    unwrapTimersRef.current.push(window.setTimeout(() => setMythicFlareActive(false), 4200))
                } else if (isHighRarity && !reduced) {
                    setShakeScreen(true)
                    unwrapTimersRef.current.push(window.setTimeout(() => setShakeScreen(false), 380))
                }

                unwrapTimersRef.current.push(
                    window.setTimeout(() => {
                        setCardMounted(true)
                    }, timings.cardMountMs)
                )

                unwrapTimersRef.current.push(
                    window.setTimeout(() => {
                        setPhase('revealed')
                    }, timings.revealedMs)
                )
            }, 80)
        )
    }, [result])

    const startChargeLoop = useCallback(() => {
        if (chargeRafRef.current) return
        let last = performance.now()
        const tick = (now: number) => {
            if (document.hidden) {
                chargeRafRef.current = 0
                return
            }
            const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
            last = now

            if (phaseRef.current !== 'ready') {
                chargeRafRef.current = 0
                return
            }

            if (holdingRef.current || autoChargingRef.current) {
                const rate = autoChargingRef.current ? 1 / 0.48 : 1 / 0.62
                chargeValueRef.current = Math.min(1, chargeValueRef.current + dt * rate)
                setCharge(chargeValueRef.current)
                soundEngine.updateChargeHum(chargeValueRef.current)

                // Mythic riser starts ~600ms before burst
                if (result?.rarity === 'mythic' && !mythicRiserFiredRef.current && chargeValueRef.current >= 0.05) {
                    mythicRiserFiredRef.current = true
                    soundEngine.playRiser()
                }

                // Fire charge tick & haptic pulse at every 10% bucket
                const bucket = Math.floor(chargeValueRef.current * 10)
                if (bucket > lastChargeBucketRef.current && bucket <= 10) {
                    lastChargeBucketRef.current = bucket
                    soundEngine.playChargeTick(chargeValueRef.current)
                    soundEngine.vibrate(8 + Math.round(chargeValueRef.current * 14))
                }

                if (chargeValueRef.current >= 1) {
                    chargeRafRef.current = 0
                    popGiftOpen()
                    return
                }
                chargeRafRef.current = requestAnimationFrame(tick)
            } else {
                // Smooth early-release drain
                chargeValueRef.current = Math.max(0, chargeValueRef.current - dt * 2.6)
                lastChargeBucketRef.current = Math.floor(chargeValueRef.current * 10)
                setCharge(chargeValueRef.current)
                soundEngine.updateChargeHum(chargeValueRef.current)
                if (chargeValueRef.current > 0.001) {
                    chargeRafRef.current = requestAnimationFrame(tick)
                } else {
                    chargeValueRef.current = 0
                    lastChargeBucketRef.current = -1
                    setCharge(0)
                    soundEngine.stopChargeHum()
                    chargeRafRef.current = 0
                }
            }
        }
        chargeRafRef.current = requestAnimationFrame(tick)
    }, [popGiftOpen])

    const handlePressStart = useCallback(
        (e: React.PointerEvent) => {
            if (e.button !== 0 || phaseRef.current !== 'ready' || autoChargingRef.current) return
            preloadRewardShowcaseChunks(result?.prize_type)
            soundEngine.startChargeHum()
            pressDownAtRef.current = performance.now()
            holdingRef.current = true
            startChargeLoop()
        },
        [startChargeLoop, result?.prize_type]
    )

    const handlePressEnd = useCallback(() => {
        if (phaseRef.current !== 'ready' || !holdingRef.current) return
        const heldMs = performance.now() - pressDownAtRef.current
        holdingRef.current = false
        // Quick tap (< 250ms): smoothly auto-charge to 100%
        if (heldMs < 250) {
            autoChargingRef.current = true
            startChargeLoop()
        }
    }, [startChargeLoop])

    const handlePressCancel = useCallback(() => {
        if (autoChargingRef.current) return
        holdingRef.current = false
    }, [])

    useEffect(() => {
        clearAllAsync()
        chargeValueRef.current = 0
        lastChargeBucketRef.current = -1
        mythicRiserFiredRef.current = false
        chipLaunchedRef.current = false
        setCharge(0)
        setCanSkip(false)
        setMythicFlareActive(false)

        if (!open || !result) {
            setPhase('tension')
            setBoxOpen(false)
            setCardMounted(false)
            setFlashVisible(false)
            setShakeScreen(false)
            setBurstActive(false)
            return
        }

        soundEngine.ensureDefaultPreload()

        const reduced =
            typeof window !== 'undefined' &&
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

        if (reduced) {
            setPhase('revealed')
            setBoxOpen(true)
            setCardMounted(true)
            soundEngine.playWinFanfare(result.rarity)
            return
        }

        setPhase('tension')
        setBoxOpen(false)
        setCardMounted(false)
        setFlashVisible(false)
        setShakeScreen(false)
        setBurstActive(false)

        // Stage 1: Tension Calibration (800ms) with 5 pitch-climbing charge ticks
        const timers: number[] = []
        for (let i = 0; i < 5; i++) {
            timers.push(
                window.setTimeout(() => {
                    soundEngine.playChargeTick(0.1 + i * 0.18)
                }, i * 150)
            )
        }

        // Skip button becomes available after 1s
        timers.push(
            window.setTimeout(() => {
                setCanSkip(true)
            }, 1000)
        )

        // Stage 2: Radial flash + Rarity pill spring slam + Rarity-tinted 3D box
        const slamTimer = window.setTimeout(() => {
            soundEngine.playVaultBurst(result.rarity)
            setFlashVisible(true)
            setPhase('ready')
            if (result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic') {
                setShakeScreen(true)
                timers.push(window.setTimeout(() => setShakeScreen(false), 320))
            }
            timers.push(window.setTimeout(() => setFlashVisible(false), 420))
        }, 800)

        return () => {
            timers.forEach(t => window.clearTimeout(t))
            window.clearTimeout(slamTimer)
            clearAllAsync()
        }
    }, [open, result, clearAllAsync])

    if (!open || !result) return null
    const meta = RARITY_META[result.rarity]
    const rarityPalette = GIFT_PALETTES[result.rarity]
    const boxPalette = phase === 'tension' ? MYSTERY_PALETTE : rarityPalette
    const isMythic = result.rarity === 'mythic'

    return (
        <>
            <AnimatePresence>
                <motion.div
                    ref={dialogRef}
                    role='dialog'
                    aria-modal='true'
                    aria-labelledby={titleId}
                    tabIndex={-1}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    style={{ zIndex: REWARDS_Z.MODAL }}
                    className='fixed inset-0 bg-[#03050a]/[0.92] backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-y-auto focus:outline-none font-sans'
                    onClick={phase === 'revealed' ? () => handleFinishClose(false) : undefined}
                >
                    <h2 id={titleId} className='sr-only'>
                        Day {dayNumber} Vault Reveal &mdash; {meta.label}
                    </h2>
                    <div aria-live='polite' aria-atomic='true' className='sr-only'>
                        {phase === 'revealed'
                            ? `Vault unlocked: ${meta.label} reward, ${result.prize_label}${result.final_bolts > 0 ? `, plus ${Math.round(result.final_bolts).toLocaleString()} BOLTs` : ''}.`
                            : phase === 'ready'
                                ? `${meta.label} rarity unlocked. Hold to unwrap Day ${dayNumber} vault.`
                                : ''}
                    </div>

                    {/* Radial Spotlight Stage (transform/opacity animated) */}
                    <motion.div
                        aria-hidden='true'
                        className='pointer-events-none fixed inset-0'
                        style={{
                            background:
                                phase === 'tension'
                                    ? 'radial-gradient(circle at center, rgba(59,130,246,0.20) 0%, rgba(3,5,10,0.86) 54%, rgba(2,4,8,0.98) 100%)'
                                    : `radial-gradient(circle at center, ${meta.glow} 0%, rgba(3,5,10,0.80) 48%, rgba(2,4,8,0.98) 100%)`,
                        }}
                        animate={{
                            opacity: phase === 'tension' ? 0.92 : Math.min(1, 0.58 + charge * 0.32),
                        }}
                        transition={{ duration: 0.32 }}
                    />

                    {/* Mythic Extended Showcase Edge Vignette & Gold Flare */}
                    {isMythic && (phase === 'unwrapping' || phase === 'revealed') && (
                        <>
                            <motion.div
                                aria-hidden='true'
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ duration: 0.6 }}
                                className='pointer-events-none fixed inset-0'
                                style={{
                                    background:
                                        'radial-gradient(circle at center, transparent 36%, rgba(0,0,0,0.72) 100%)',
                                }}
                            />
                            {mythicFlareActive && (
                                <motion.div
                                    aria-hidden='true'
                                    initial={{ opacity: 0, scale: 0.7 }}
                                    animate={{ opacity: [0, 0.75, 0.25], scale: [0.7, 1.15, 1] }}
                                    transition={{ duration: 1.8, ease: 'easeOut' }}
                                    className='pointer-events-none fixed inset-0'
                                    style={{
                                        background:
                                            'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.42) 0%, rgba(244,63,94,0.16) 35%, transparent 66%)',
                                    }}
                                />
                            )}
                        </>
                    )}

                    {/* Stage 2 Impact Flash */}
                    <AnimatePresence>
                        {flashVisible && (
                            <motion.div
                                aria-hidden='true'
                                initial={{ opacity: 0.9 }}
                                animate={{ opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.42, ease: 'easeOut' }}
                                style={{
                                    zIndex: REWARDS_Z.BURST,
                                    background: `radial-gradient(circle at center, #ffffff 0%, ${rarityPalette.flash} 45%, transparent 78%)`,
                                }}
                                className='pointer-events-none fixed inset-0'
                            />
                        )}
                    </AnimatePresence>

                    {/* Skip Button (appears after 1s during animation; reward stays granted exactly once) */}
                    {canSkip && phase !== 'revealed' && (
                        <motion.button
                            type='button'
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.2 }}
                            onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                                e.stopPropagation()
                                skipToRevealed()
                            }}
                            className='fixed top-5 right-5 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/[0.15] bg-neutral-900/80 hover:bg-neutral-800 px-4 py-1.5 text-xs font-medium text-accent-700 hover:text-foreground transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                        >
                            <FastForward className='w-3.5 h-3.5' aria-hidden='true' />
                            <span>Skip</span>
                        </motion.button>
                    )}

                    <motion.div
                        animate={
                            shakeScreen
                                ? {
                                      x: isMythic ? [-6, 6, -5, 5, -2, 2, 0] : [-4, 4, -3, 3, 0],
                                      y: isMythic ? [3, -3, 2, -2, 0] : [2, -2, 0],
                                  }
                                : { x: 0, y: 0 }
                        }
                        transition={{ duration: 0.36 }}
                        className='relative z-10 w-full max-w-3xl flex flex-col items-center justify-center my-auto min-h-[520px]'
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    >
                        {/* LAYER 1: Optically Centered 3D GiftReveal Box — clamp(240px, 32vmin, 340px) footprint */}
                        {phase !== 'revealed' && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.92 }}
                                animate={
                                    cardMounted
                                        ? { opacity: 0, y: 108, scale: 0.85 }
                                        : { opacity: 1, y: 0, scale: 1 }
                                }
                                transition={{
                                    duration: cardMounted ? 0.48 : 0.3,
                                    ease: [0.23, 1, 0.32, 1],
                                }}
                                style={{ pointerEvents: cardMounted ? 'none' : 'auto' }}
                                className='absolute inset-x-0 flex flex-col items-center text-center'
                            >
                                {/* Stage Header / Rarity Slam */}
                                <div className='min-h-[76px] flex flex-col items-center justify-center'>
                                    {phase === 'tension' ? (
                                        <div className='flex flex-col items-center'>
                                            <h2 className='text-lg sm:text-xl font-semibold tracking-tight text-foreground flex items-center gap-2'>
                                                <Sparkles className='w-4 h-4 text-blue-400 animate-pulse' aria-hidden='true' />
                                                Day {dayNumber} Vault
                                            </h2>
                                            <p className='text-xs text-accent-600 mt-1'>
                                                Calibrating rarity signature...
                                            </p>
                                        </div>
                                    ) : (
                                        <motion.div
                                            key='rarity-slam'
                                            initial={{ opacity: 0, scale: 1.65, y: -10 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            transition={{
                                                type: 'spring',
                                                stiffness: 360,
                                                damping: 22,
                                                mass: 0.75,
                                            }}
                                            className='flex flex-col items-center'
                                        >
                                            <span
                                                className='px-4 py-1 rounded-full text-xs font-bold uppercase tracking-[0.2em] border bg-neutral-950/[0.88]'
                                                style={{
                                                    color: meta.text,
                                                    borderColor: meta.border,
                                                    boxShadow: `0 10px 28px -4px rgba(0,0,0,0.7), 0 0 22px ${meta.glow}`,
                                                }}
                                            >
                                                {formatRarityHeadline(result.rarity)} UNLOCKED
                                            </span>
                                            {phase === 'ready' ? (
                                                <motion.span
                                                    animate={
                                                        charge > 0.05
                                                            ? { opacity: 1, scale: 1 }
                                                            : { opacity: [0.65, 1, 0.65], scale: [0.98, 1.02, 0.98] }
                                                    }
                                                    transition={{ repeat: Infinity, duration: 1.9, ease: 'easeInOut' }}
                                                    className='mt-2.5 inline-flex items-center px-3 py-0.5 rounded-full bg-neutral-900/80 border border-white/10 text-xs font-medium text-accent-700'
                                                >
                                                    {charge > 0.05
                                                        ? `Charging ${Math.round(charge * 100)}%`
                                                        : 'Hold to unwrap'}
                                                </motion.span>
                                            ) : (
                                                <p className='text-xs sm:text-sm font-medium text-accent-700 mt-2'>
                                                    Opening vault...
                                                </p>
                                            )}
                                        </motion.div>
                                    )}
                                </div>

                                {/* Bigger 3D Gift Box: outer footprint clamp(240px, 32vmin, 340px) */}
                                <div className='relative flex items-center justify-center my-1'>
                                    <GiftReveal
                                        open={boxOpen}
                                        trigger='manual'
                                        once={true}
                                        shaking={phase === 'tension'}
                                        showChargeRing={phase === 'ready'}
                                        charge={charge}
                                        color={boxPalette.color}
                                        ribbonColor={boxPalette.ribbonColor}
                                        glowColor={boxPalette.glowColor}
                                        size='clamp(132px, 17vmin, 182px)'
                                        speed={0.92}
                                        label={`Hold or tap to open Day ${dayNumber} ${meta.label} Gift`}
                                        onPointerDown={phase === 'ready' ? handlePressStart : undefined}
                                        onPointerUp={phase === 'ready' ? handlePressEnd : undefined}
                                        onPointerLeave={phase === 'ready' ? handlePressCancel : undefined}
                                        onPointerCancel={phase === 'ready' ? handlePressCancel : undefined}
                                    />
                                </div>

                                {/* Hold-to-Unwrap Primary CTA */}
                                <div className='min-h-[52px] flex items-center justify-center mt-2'>
                                    {phase === 'ready' && (
                                        <motion.button
                                            type='button'
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                                            onPointerDown={handlePressStart}
                                            onPointerUp={handlePressEnd}
                                            onPointerLeave={handlePressCancel}
                                            onPointerCancel={handlePressCancel}
                                            onKeyDown={(e: React.KeyboardEvent<HTMLButtonElement>) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault()
                                                    preloadRewardShowcaseChunks(result?.prize_type)
                                                    soundEngine.startChargeHum()
                                                    autoChargingRef.current = true
                                                    startChargeLoop()
                                                }
                                            }}
                                            className='relative overflow-hidden inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] bg-blue-600 hover:bg-blue-500 border border-blue-400/50 text-white shadow-xl active:scale-[0.97] transition-transform cursor-pointer select-none touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400'
                                        >
                                            {/* Live tactile pressure fill overlay (transform scaleX only) */}
                                            <span
                                                aria-hidden='true'
                                                className='pointer-events-none absolute inset-0 bg-white/30 origin-left transition-none'
                                                style={{ transform: `scaleX(${charge.toFixed(3)})` }}
                                            />
                                            <Sparkles className='relative z-10 w-4 h-4 text-white' aria-hidden='true' />
                                            <span className='relative z-10 tabular-nums'>
                                                {charge > 0.05
                                                    ? `Charging ${Math.round(charge * 100)}%`
                                                    : `Hold to Unwrap ${result.rarity === 'mythic' ? 'Mythic' : meta.label}`}
                                            </span>
                                        </motion.button>
                                    )}
                                </div>
                            </motion.div>
                        )}

                        {/* LAYER 2: Real Hero 3D Artifact Rising Out of the Glowing Beam */}
                        {cardMounted && (
                            <div className='relative z-20 w-full flex flex-col items-center'>
                                <RewardDropShowcase
                                    rarity={result.rarity}
                                    prizeLabel={result.prize_label}
                                    prizeType={result.prize_type}
                                    finalBolts={result.final_bolts}
                                    baseBolts={result.base_bolts}
                                    bonusBolts={result.bonus_bolts}
                                    multiplierApplied={result.booster_multiplier}
                                    sourceTag={
                                        result.is_recovery
                                            ? `DAY ${dayNumber} RECOVERY`
                                            : `DAY ${dayNumber}`
                                    }
                                    serial={`#D${String(dayNumber).padStart(2, '0')}`}
                                    notice={result.cap_notice}
                                    badgeAwarded={result.badge_awarded}
                                    delivery={result.delivery}
                                    isPreview={Boolean(result.preview)}
                                    servers={servers}
                                    fromGiftBox={true}
                                    onClose={handleFinishClose}
                                    onBurnRecharge={onBurnRecharge}
                                    onActivateFreeVps={onActivateFreeVps}
                                    onRedeemVpsDays={onRedeemVpsDays}
                                />
                            </div>
                        )}
                    </motion.div>
                </motion.div>
            </AnimatePresence>

            <RarityBurstOverlay
                active={burstActive}
                rarity={result.rarity}
                triggerKey={burstKey}
            />
        </>
    )
}
