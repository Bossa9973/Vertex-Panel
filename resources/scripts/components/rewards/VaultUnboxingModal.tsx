import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { AdventOpenResult, OwnedServer, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'
import { GiftReveal } from '@/components/ui/gift-reveal'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import { formatRarityHeadline, RewardDropShowcase } from './RewardDropShowcase'
import { useSeasonalTheme, mixWithXmasGold } from './useSeasonalTheme'
import PineGarland from './christmas/PineGarland'
import GlobalSnowfall from '@/components/elements/GlobalSnowfall'
import './christmas.css'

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
    { color: string; ribbonColor: string; glowColor: string; flash: string; ctaBg: string; fillBg: string }
> = {
    common: {
        color: '#2b3952',
        ribbonColor: '#e2e8f0',
        glowColor: '#93c5fd',
        flash: 'rgba(148, 163, 184, 0.35)',
        ctaBg: 'linear-gradient(135deg, #F8FAFC, #CBD5E1)',
        fillBg: 'rgba(148, 163, 184, 0.35)',
    },
    uncommon: {
        color: '#0e4438',
        ribbonColor: '#a7f3d0',
        glowColor: '#34d399',
        flash: 'rgba(16, 185, 129, 0.45)',
        ctaBg: 'linear-gradient(135deg, #D1FAE5, #34D399)',
        fillBg: 'rgba(16, 185, 129, 0.35)',
    },
    rare: {
        color: '#0e3c5c',
        ribbonColor: '#bae6fd',
        glowColor: '#38bdf8',
        flash: 'rgba(56, 189, 248, 0.55)',
        ctaBg: 'linear-gradient(135deg, #E0F2FE, #38BDF8)',
        fillBg: 'rgba(56, 189, 248, 0.35)',
    },
    epic: {
        color: '#461a7a',
        ribbonColor: '#f3e8ff',
        glowColor: '#c084fc',
        flash: 'rgba(168, 85, 247, 0.65)',
        ctaBg: 'linear-gradient(135deg, #F3E8FF, #C084FC)',
        fillBg: 'rgba(168, 85, 247, 0.35)',
    },
    legendary: {
        color: '#783908',
        ribbonColor: '#fef3c7',
        glowColor: '#fbbf24',
        flash: 'rgba(245, 158, 11, 0.78)',
        ctaBg: 'linear-gradient(135deg, #FEF9C3, #F59E0B)',
        fillBg: 'rgba(245, 158, 11, 0.35)',
    },
    mythic: {
        color: '#7a0e30',
        ribbonColor: '#fef08a',
        glowColor: '#fb7185',
        flash: 'rgba(244, 63, 94, 0.85)',
        ctaBg: 'linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)',
        fillBg: 'rgba(244, 63, 94, 0.35)',
    },
}

const MYSTERY_PALETTE = {
    color: '#1e293b',
    ribbonColor: '#cbd5e1',
    glowColor: '#38bdf8',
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
    const prefersReducedMotion = Boolean(useReducedMotion())
    const isChristmas = useSeasonalTheme()
    const [phase, setPhase] = useState<UnboxPhase>('tension')
    const [charge, setCharge] = useState(0)
    const [boxOpen, setBoxOpen] = useState(false)
    const [cardMounted, setCardMounted] = useState(false)
    const [flashVisible, setFlashVisible] = useState(false)
    const [popFlashVisible, setPopFlashVisible] = useState(false)
    const [shakeScreen, setShakeScreen] = useState(false)
    const [burstActive, setBurstActive] = useState(false)
    const [burstKey, setBurstKey] = useState(0)

    const unwrapTimersRef = useRef<number[]>([])
    const chargeRafRef = useRef<number>(0)
    const chargeValueRef = useRef(0)
    const holdingRef = useRef(false)
    const autoChargingRef = useRef(false)
    const riserPlayedRef = useRef(false)
    const pressDownAtRef = useRef(0)
    const lastSoundTickRef = useRef(0)
    const phaseRef = useRef<UnboxPhase>('tension')
    phaseRef.current = phase

    const clearAllAsync = useCallback(() => {
        unwrapTimersRef.current.forEach((id) => window.clearTimeout(id))
        unwrapTimersRef.current = []
        if (chargeRafRef.current) {
            cancelAnimationFrame(chargeRafRef.current)
            chargeRafRef.current = 0
        }
        holdingRef.current = false
        autoChargingRef.current = false
        riserPlayedRef.current = false
        soundEngine.stopChargeHum()
    }, [])

    const popGiftOpen = useCallback(() => {
        if (!result || phaseRef.current !== 'ready') return
        holdingRef.current = false
        autoChargingRef.current = false
        if (chargeRafRef.current) {
            cancelAnimationFrame(chargeRafRef.current)
            chargeRafRef.current = 0
        }
        soundEngine.stopChargeHum()

        const isHigh = result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic'
        if (isHigh && !riserPlayedRef.current) {
            riserPlayedRef.current = true
            soundEngine.playRiser()
        }

        // Peak pressure hit-stop (95ms) before explosive elastic lid release
        setPhase('unwrapping')
        unwrapTimersRef.current.push(
            window.setTimeout(() => {
                chargeValueRef.current = 0
                setCharge(0)
                setBoxOpen(true)
                setPopFlashVisible(true)
                setBurstKey((k) => k + 1)
                setBurstActive(true)
                soundEngine.playVaultBurst(result.rarity)
                soundEngine.playWinFanfare(result.rarity)

                unwrapTimersRef.current.push(window.setTimeout(() => setPopFlashVisible(false), 380))

                if (result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic') {
                    setShakeScreen(true)
                    unwrapTimersRef.current.push(
                        window.setTimeout(() => setShakeScreen(false), result.rarity === 'mythic' ? 540 : 420)
                    )
                }

                // Full ~920ms to savor bow untying, shockwave ring, lid swinging open, and volumetric light column swelling
                unwrapTimersRef.current.push(
                    window.setTimeout(() => {
                        setCardMounted(true)
                        soundEngine.playLand()
                    }, 920)
                )

                // Cleanly unmount sunken box once the hero artifact has landed
                unwrapTimersRef.current.push(
                    window.setTimeout(() => {
                        setPhase('revealed')
                    }, 1460)
                )
            }, 95)
        )
    }, [result])

    const startChargeLoop = useCallback(() => {
        if (chargeRafRef.current) return
        soundEngine.startChargeHum()
        let last = performance.now()
        const tick = (now: number) => {
            const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
            last = now

            if (phaseRef.current !== 'ready') {
                chargeRafRef.current = 0
                soundEngine.stopChargeHum()
                return
            }

            if (holdingRef.current || autoChargingRef.current) {
                const rate = autoChargingRef.current ? 1 / 0.56 : 1 / 0.72
                chargeValueRef.current = Math.min(1, chargeValueRef.current + dt * rate)
                setCharge(chargeValueRef.current)
                soundEngine.updateChargeHum(chargeValueRef.current)

                if (
                    result &&
                    (result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic') &&
                    chargeValueRef.current >= 0.42 &&
                    !riserPlayedRef.current
                ) {
                    riserPlayedRef.current = true
                    soundEngine.playRiser()
                }

                if (now - lastSoundTickRef.current > 82) {
                    lastSoundTickRef.current = now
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
                // Elastic pressure release if released early
                chargeValueRef.current = Math.max(0, chargeValueRef.current - dt * 2.8)
                setCharge(chargeValueRef.current)
                soundEngine.updateChargeHum(chargeValueRef.current)
                if (chargeValueRef.current > 0.001) {
                    chargeRafRef.current = requestAnimationFrame(tick)
                } else {
                    chargeValueRef.current = 0
                    setCharge(0)
                    chargeRafRef.current = 0
                    riserPlayedRef.current = false
                    soundEngine.stopChargeHum()
                }
            }
        }
        chargeRafRef.current = requestAnimationFrame(tick)
    }, [popGiftOpen, result])

    const handlePressStart = useCallback(
        (e: React.PointerEvent) => {
            if (e.button !== 0 || phaseRef.current !== 'ready' || autoChargingRef.current) return
            pressDownAtRef.current = performance.now()
            holdingRef.current = true
            startChargeLoop()
        },
        [startChargeLoop]
    )

    const handlePressEnd = useCallback(() => {
        if (phaseRef.current !== 'ready' || !holdingRef.current) return
        const heldMs = performance.now() - pressDownAtRef.current
        holdingRef.current = false
        // Quick tap (< 250ms): smoothly auto-charge to 100% so taps feel just as weighty & silky!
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
        setCharge(0)

        if (!open || !result) {
            setPhase('tension')
            setBoxOpen(false)
            setCardMounted(false)
            setFlashVisible(false)
            setPopFlashVisible(false)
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
        setPopFlashVisible(false)
        setShakeScreen(false)
        setBurstActive(false)

        // Stage 1: Smooth Tension Calibration (760ms)
        const timers: number[] = []
        for (let i = 0; i < 5; i++) {
            timers.push(
                window.setTimeout(() => {
                    soundEngine.playChargeTick(i / 8)
                }, i * 135)
            )
        }

        // Stage 2: Impact Flash + Rarity Slam + Rarity-Tinted 3D Box
        const slamTimer = window.setTimeout(() => {
            soundEngine.playRarityLock(result.rarity)
            setFlashVisible(true)
            setPhase('ready')
            if (result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic') {
                setShakeScreen(true)
                timers.push(window.setTimeout(() => setShakeScreen(false), 320))
            }
            timers.push(window.setTimeout(() => setFlashVisible(false), 400))
        }, 760)

        return () => {
            timers.forEach((t) => window.clearTimeout(t))
            window.clearTimeout(slamTimer)
            clearAllAsync()
        }
    }, [open, result, clearAllAsync])

    // Allow Escape close cleanly ONLY once fully revealed (never mid-unwrap)
    useEffect(() => {
        if (!open || phase !== 'revealed') return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                soundEngine.playUiClick()
                onClose(false)
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [open, phase, onClose])

    if (!open || !result) return null
    const meta = RARITY_META[result.rarity]
    const effectiveGlow = isChristmas ? mixWithXmasGold(meta.glow, 0.25) : meta.glow
    const rarityPalette = GIFT_PALETTES[result.rarity]
    const boxPalette = phase === 'tension' ? MYSTERY_PALETTE : rarityPalette

    return (
        <>
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.25, ease: [0.23, 1, 0.32, 1] }}
                    data-season={isChristmas ? 'christmas' : undefined}
                    className='fixed inset-0 z-[95] bg-[#04060d]/[0.20] backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-y-auto'
                    onClick={phase === 'revealed' ? () => onClose(false) : undefined}
                >
                    {/* Explicit dark edge vignette (capped at 0.55 so blurred page stays visible) */}
                    <div
                        aria-hidden='true'
                        className='pointer-events-none fixed inset-0'
                        style={{
                            background: 'radial-gradient(transparent 35%, rgba(0, 0, 0, 0.55) 100%)',
                        }}
                    />

                    {/* Seasonal corner pine garlands and snow layer capped at 40 flakes */}
                    {isChristmas && (
                        <>
                            <GlobalSnowfall maxFlakes={40} className='!z-[1]' />
                            <PineGarland side='left' className='fixed top-0 left-0 z-[2]' />
                            <PineGarland side='right' className='fixed top-0 right-0 z-[2]' />
                        </>
                    )}

                    {/* Rarity Radial Glow Layer behind box & ticket */}
                    <motion.div
                        aria-hidden='true'
                        className='pointer-events-none fixed inset-0'
                        animate={{
                            background:
                                phase === 'tension'
                                    ? 'radial-gradient(circle at center, rgba(56,189,248,0.22) 0%, transparent 56%)'
                                    : `radial-gradient(circle at center, ${effectiveGlow} 0%, transparent 54%)`,
                            opacity: phase === 'tension' ? 0.75 : 0.62 + charge * 0.28,
                        }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.35 }}
                    />

                    {/* Stage 2 & Stage 3 Impact Flashes */}
                    <AnimatePresence>
                        {(flashVisible || popFlashVisible) && (
                            <motion.div
                                key={popFlashVisible ? 'pop-flash' : 'slam-flash'}
                                aria-hidden='true'
                                initial={{ opacity: popFlashVisible ? 0.95 : 0.85 }}
                                animate={{ opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: popFlashVisible ? 0.38 : 0.4, ease: 'easeOut' }}
                                className='pointer-events-none fixed inset-0 z-[98]'
                                style={{
                                    background: `radial-gradient(circle at center, #ffffff 0%, ${rarityPalette.flash} 45%, transparent 78%)`,
                                }}
                            />
                        )}
                    </AnimatePresence>

                    <motion.div
                        animate={
                            shakeScreen
                                ? { x: [-8, 8, -5, 5, -2, 2, 0], y: [3, -3, 2, -2, 0] }
                                : { x: 0, y: 0 }
                        }
                        transition={{ duration: 0.38 }}
                        className='relative z-10 w-full max-w-3xl flex flex-col items-center justify-center my-auto min-h-[500px]'
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    >
                        {/* LAYER 1: Optically Centered 3D GiftReveal Box with Pressure Squash & Smooth Full-Length Unwrap */}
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
                                            <h2 className='text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2'>
                                                <Sparkles className='w-4 h-4 text-sky-300 animate-pulse' />
                                                Day {dayNumber} Vault
                                            </h2>
                                            <p className='text-xs text-sky-200/75 mt-1'>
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
                                                className='px-4 py-1 rounded-full text-xs font-black uppercase tracking-[0.2em] border bg-[#080c16]/[0.88]'
                                                style={{
                                                    color: meta.text,
                                                    borderColor: meta.border,
                                                    boxShadow: `0 10px 28px -4px rgba(0,0,0,0.7), 0 0 22px ${meta.glow}`,
                                                }}
                                            >
                                                {formatRarityHeadline(result.rarity)} UNLOCKED
                                            </span>
                                            <p className='text-xs sm:text-sm font-medium text-slate-200 mt-2'>
                                                {phase === 'ready'
                                                    ? charge > 0.05
                                                        ? 'Building pressure...'
                                                        : 'Press & hold (or tap) the gift box to unwrap'
                                                    : 'Untying ribbon & opening vault...'}
                                            </p>
                                        </motion.div>
                                    )}
                                </div>

                                {/* Optically Centered 3D CSS GiftReveal Box + Energy Charge Rings + Pop Shockwave */}
                                <div className='relative flex items-center justify-center -my-3'>
                                    {/* Concentric energy pulse ring during calibration / hold charge */}
                                    {!boxOpen && (
                                        <motion.div
                                            aria-hidden='true'
                                            className='pointer-events-none absolute w-[240px] h-[240px] rounded-full border'
                                            style={{
                                                borderColor: boxPalette.glowColor,
                                                boxShadow: `0 0 36px ${boxPalette.glowColor}`,
                                            }}
                                            animate={{
                                                scale: [0.82 + charge * 0.14, 1.16 + charge * 0.32],
                                                opacity: [0.42 + charge * 0.45, 0],
                                            }}
                                            transition={{
                                                duration: Math.max(0.42, 1.45 - charge * 0.95),
                                                repeat: Infinity,
                                                ease: 'easeOut',
                                            }}
                                        />
                                    )}

                                    {/* Volumetric conic light rays + expanding shockwave ring on box pop */}
                                    <AnimatePresence>
                                        {boxOpen && (
                                            <>
                                                <motion.div
                                                    key='pop-rays'
                                                    aria-hidden='true'
                                                    initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
                                                    animate={{ opacity: 0.55, scale: 1.45, rotate: 42 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                                                    className='pointer-events-none absolute w-[420px] h-[420px] rounded-full blur-md'
                                                    style={{
                                                        background: `repeating-conic-gradient(from 0deg, ${rarityPalette.glowColor}33 0deg 14deg, transparent 14deg 36deg)`,
                                                        maskImage: 'radial-gradient(circle, rgba(0,0,0,0.9) 10%, transparent 72%)',
                                                        WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,0.9) 10%, transparent 72%)',
                                                    }}
                                                />
                                                <motion.div
                                                    key='pop-shockwave'
                                                    aria-hidden='true'
                                                    initial={{ opacity: 0.95, scale: 0.35 }}
                                                    animate={{ opacity: 0, scale: 2.35 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
                                                    className='pointer-events-none absolute w-[220px] h-[220px] rounded-full border-2'
                                                    style={{
                                                        borderColor: rarityPalette.glowColor,
                                                        boxShadow: `0 0 28px ${rarityPalette.glowColor}`,
                                                    }}
                                                />
                                            </>
                                        )}
                                    </AnimatePresence>

                                    <motion.div
                                        animate={
                                            !boxOpen && charge > 0.35
                                                ? {
                                                      x: [
                                                          -charge * 2.4,
                                                          charge * 2.4,
                                                          -charge * 1.8,
                                                          charge * 1.8,
                                                          0,
                                                      ],
                                                      y: [charge * 1.2, -charge * 1.2, 0],
                                                  }
                                                : { x: 0, y: 0 }
                                        }
                                        transition={{
                                            duration: 0.14,
                                            repeat: !boxOpen && charge > 0.35 ? Infinity : 0,
                                        }}
                                    >
                                        <GiftReveal
                                            open={boxOpen}
                                            trigger='manual'
                                            once={true}
                                            shaking={phase === 'tension'}
                                            charge={charge}
                                            color={boxPalette.color}
                                            ribbonColor={boxPalette.ribbonColor}
                                            glowColor={boxPalette.glowColor}
                                            size={176}
                                            speed={0.92}
                                            label={`Hold or tap to open Day ${dayNumber} ${meta.label} Gift`}
                                            onPointerDown={phase === 'ready' ? handlePressStart : undefined}
                                            onPointerUp={phase === 'ready' ? handlePressEnd : undefined}
                                            onPointerLeave={phase === 'ready' ? handlePressCancel : undefined}
                                            onPointerCancel={phase === 'ready' ? handlePressCancel : undefined}
                                        />
                                    </motion.div>
                                </div>

                                {/* High-Contrast Hold-to-Charge Button (explicit dark ink #080c16) */}
                                <div className='min-h-[52px] flex items-center justify-center mt-2'>
                                    {phase === 'ready' && (
                                        <motion.button
                                            type='button'
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{
                                                opacity: 1,
                                                y: 0,
                                                scale: charge > 0.05 ? 0.98 + charge * 0.04 : 1,
                                            }}
                                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                                            onPointerDown={handlePressStart}
                                            onPointerUp={handlePressEnd}
                                            onPointerLeave={handlePressCancel}
                                            onPointerCancel={handlePressCancel}
                                            onKeyDown={(e: React.KeyboardEvent<HTMLButtonElement>) => {
                                                if (e.key === 'Enter' || e.key === ' ') {
                                                    e.preventDefault()
                                                    autoChargingRef.current = true
                                                    startChargeLoop()
                                                }
                                            }}
                                            className='relative overflow-hidden inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-xs font-black uppercase tracking-[0.16em] text-[#080c16] shadow-[0_14px_36px_rgba(0,0,0,0.7)] hover:brightness-105 active:scale-[0.97] transition-transform cursor-pointer select-none touch-none'
                                            style={{
                                                background: rarityPalette.ctaBg,
                                                boxShadow: `0 14px 36px rgba(0,0,0,0.7), 0 0 ${Math.round(18 + charge * 26)}px ${rarityPalette.glowColor}66`,
                                            }}
                                        >
                                            {/* Live tactile pressure fill overlay */}
                                            <span
                                                aria-hidden='true'
                                                className='pointer-events-none absolute inset-y-0 left-0 bg-white/[0.45] transition-none'
                                                style={{ width: `${Math.round(charge * 100)}%` }}
                                            />
                                            <Sparkles className='relative z-10 w-4 h-4 text-[#080c16]' />
                                            <span className='relative z-10'>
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
                                    onClose={onClose}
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
