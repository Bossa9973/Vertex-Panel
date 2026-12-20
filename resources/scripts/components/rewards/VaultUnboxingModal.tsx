import React, { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { AdventOpenResult, OwnedServer, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'
import { GiftReveal } from '@/components/ui/gift-reveal'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import { formatRarityHeadline, RewardDropShowcase } from './RewardDropShowcase'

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

interface GiftPalette {
    color: string
    ribbonColor: string
    glowColor: string
    flash: string
    ctaBg: string
    ringStroke: string
    /** RGB triplet for smooth multi-stop radial spotlight with zero banding */
    spotRgb: string
}

const GIFT_PALETTES: Record<RewardRarity, GiftPalette> = {
    common: {
        color: '#4b6188',
        ribbonColor: '#e2e8f0',
        glowColor: '#93c5fd',
        flash: 'rgba(148, 163, 184, 0.34)',
        ctaBg: 'linear-gradient(135deg, #F8FAFC 0%, #CBD5E1 100%)',
        ringStroke: '#CBD5E1',
        spotRgb: '148, 163, 184',
    },
    uncommon: {
        color: '#10b981',
        ribbonColor: '#d1fae5',
        glowColor: '#34d399',
        flash: 'rgba(16, 185, 129, 0.42)',
        ctaBg: 'linear-gradient(135deg, #ECFDF5 0%, #34D399 100%)',
        ringStroke: '#34D399',
        spotRgb: '16, 185, 129',
    },
    rare: {
        color: '#0ea5e9',
        ribbonColor: '#e0f2fe',
        glowColor: '#38bdf8',
        flash: 'rgba(56, 189, 248, 0.5)',
        ctaBg: 'linear-gradient(135deg, #E0F2FE 0%, #38BDF8 100%)',
        ringStroke: '#38BDF8',
        spotRgb: '56, 189, 248',
    },
    epic: {
        color: '#8b5cf6',
        ribbonColor: '#f3e8ff',
        glowColor: '#c084fc',
        flash: 'rgba(168, 85, 247, 0.58)',
        ctaBg: 'linear-gradient(135deg, #F3E8FF 0%, #C084FC 100%)',
        ringStroke: '#C084FC',
        spotRgb: '168, 85, 247',
    },
    legendary: {
        color: '#eab308',
        ribbonColor: '#fef9c3',
        glowColor: '#fde047',
        flash: 'rgba(251, 191, 36, 0.68)',
        ctaBg: 'linear-gradient(135deg, #FFFBEB 0%, #FDE047 48%, #F59E0B 100%)',
        ringStroke: '#FDE047',
        spotRgb: '250, 204, 21',
    },
    mythic: {
        color: '#e11d48',
        ribbonColor: '#fef08a',
        glowColor: '#fb7185',
        flash: 'rgba(244, 63, 94, 0.72)',
        ctaBg: 'linear-gradient(135deg, #FEF08A 0%, #F59E0B 52%, #FB7185 100%)',
        ringStroke: '#FDE047',
        spotRgb: '244, 63, 94',
    },
}

function buildSmoothSpotlight(rgb: string, peakAlpha: number): string {
    const a1 = (peakAlpha * 1.0).toFixed(3)
    const a2 = (peakAlpha * 0.52).toFixed(3)
    const a3 = (peakAlpha * 0.22).toFixed(3)
    const a4 = (peakAlpha * 0.06).toFixed(3)
    return `radial-gradient(ellipse 68% 62% at 50% 48%, rgba(${rgb}, ${a1}) 0%, rgba(${rgb}, ${a2}) 24%, rgba(${rgb}, ${a3}) 48%, rgba(${rgb}, ${a4}) 72%, rgba(3, 5, 11, 0) 100%)`
}

const MYSTERY_PALETTE = {
    color: '#283652',
    ribbonColor: '#cbd5e1',
    glowColor: '#7dd3fc',
}

type UnboxPhase = 'tension' | 'ready' | 'unwrapping' | 'revealed'

const RING_RADIUS = 138
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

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
    const reduced = useReducedMotion()
    const [phase, setPhase] = useState<UnboxPhase>('tension')
    const [charge, setCharge] = useState(0)
    const [boxOpen, setBoxOpen] = useState(false)
    const [cardMounted, setCardMounted] = useState(false)
    const [flashVisible, setFlashVisible] = useState(false)
    const [impactImpulse, setImpactImpulse] = useState(false)
    const [burstActive, setBurstActive] = useState(false)
    const [burstKey, setBurstKey] = useState(0)
    const [handoffBeam, setHandoffBeam] = useState(false)

    const dialogRef = useRef<HTMLDivElement | null>(null)
    const ctaRef = useRef<HTMLButtonElement | null>(null)
    const backdropPointerDownRef = useRef(false)
    const unwrapTimersRef = useRef<number[]>([])
    const chargeRafRef = useRef<number>(0)
    const chargeValueRef = useRef(0)
    const holdingRef = useRef(false)
    const autoChargingRef = useRef(false)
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
    }, [])

    const popGiftOpen = useCallback(() => {
        if (!result || phaseRef.current !== 'ready') return
        holdingRef.current = false
        autoChargingRef.current = false
        if (chargeRafRef.current) {
            cancelAnimationFrame(chargeRafRef.current)
            chargeRafRef.current = 0
        }

        // Beat 3a: Clasp release + brief 70ms peak-compression anticipation
        setPhase('unwrapping')
        soundEngine.playRibbonUntie()

        unwrapTimersRef.current.push(
            window.setTimeout(() => {
                chargeValueRef.current = 0
                setCharge(0)
                setBoxOpen(true)
                setHandoffBeam(true)
                setBurstKey((k) => k + 1)
                setBurstActive(true)
                soundEngine.playVaultBurst(result.rarity)
                soundEngine.playWinFanfare(result.rarity)

                if (result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic') {
                    setImpactImpulse(true)
                    unwrapTimersRef.current.push(window.setTimeout(() => setImpactImpulse(false), 380))
                }

                // Beat 3b (480ms): Launch RewardDropShowcase continuously out of the rising light column
                // right as the bow unfurls, lid clears the chamber, and god-rays peak (zero dead gap!)
                unwrapTimersRef.current.push(
                    window.setTimeout(() => {
                        setCardMounted(true)
                    }, 480)
                )

                // Soften the vertical handoff bridge into the showcase's own ambient halo
                unwrapTimersRef.current.push(
                    window.setTimeout(() => {
                        setHandoffBeam(false)
                    }, 980)
                )

                // Cleanly unmount receded box once showcase has settled
                unwrapTimersRef.current.push(
                    window.setTimeout(() => {
                        setPhase('revealed')
                    }, 1080)
                )
            }, 70)
        )
    }, [result])

    const startChargeLoop = useCallback(() => {
        if (chargeRafRef.current) return
        let last = performance.now()
        const tick = (now: number) => {
            const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
            last = now

            if (phaseRef.current !== 'ready') {
                chargeRafRef.current = 0
                return
            }

            if (holdingRef.current || autoChargingRef.current) {
                const rate = autoChargingRef.current ? 1 / 0.43 : 1 / 0.58
                chargeValueRef.current = Math.min(1, chargeValueRef.current + dt * rate)
                setCharge(chargeValueRef.current)

                if (now - lastSoundTickRef.current > 78) {
                    lastSoundTickRef.current = now
                    soundEngine.playChargeTick(chargeValueRef.current)
                    soundEngine.vibrate(6 + Math.round(chargeValueRef.current * 14))
                }

                if (chargeValueRef.current >= 1) {
                    chargeRafRef.current = 0
                    popGiftOpen()
                    return
                }
                chargeRafRef.current = requestAnimationFrame(tick)
            } else {
                // Smooth damped release if pointer lifts early
                chargeValueRef.current = Math.max(0, chargeValueRef.current - dt * 3.0)
                setCharge(chargeValueRef.current)
                if (chargeValueRef.current > 0.001) {
                    chargeRafRef.current = requestAnimationFrame(tick)
                } else {
                    chargeValueRef.current = 0
                    setCharge(0)
                    chargeRafRef.current = 0
                }
            }
        }
        chargeRafRef.current = requestAnimationFrame(tick)
    }, [popGiftOpen])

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
        // Quick tap (< 240ms) smoothly auto-charges to 100% so taps preserve the tactile pressure ritual
        if (heldMs < 240) {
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
            setImpactImpulse(false)
            setBurstActive(false)
            setHandoffBeam(false)
            return
        }

        const preferReduced =
            Boolean(reduced) ||
            (typeof window !== 'undefined' &&
                window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

        if (preferReduced) {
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
        setImpactImpulse(false)
        setBurstActive(false)
        setHandoffBeam(false)

        // Beat 1: Weighted Arrival & Harmonic Signature Calibration (700ms)
        const timers: number[] = []
        for (let i = 0; i < 4; i++) {
            timers.push(
                window.setTimeout(() => {
                    soundEngine.playChargeTick(i / 7)
                }, 80 + i * 145)
            )
        }

        // Beat 1 -> Beat 2: Crisp Rarity-Tier Lock-in Flash & Obsidian Material Shift
        const lockTimer = window.setTimeout(() => {
            soundEngine.playLockIn(result.rarity)
            setFlashVisible(true)
            setPhase('ready')
            if (result.rarity === 'legendary' || result.rarity === 'mythic') {
                setImpactImpulse(true)
                timers.push(window.setTimeout(() => setImpactImpulse(false), 320))
            }
            timers.push(window.setTimeout(() => setFlashVisible(false), 380))
        }, 700)

        return () => {
            timers.forEach((t) => window.clearTimeout(t))
            window.clearTimeout(lockTimer)
            clearAllAsync()
        }
    }, [open, result, reduced, clearAllAsync])

    // Focus trap + Escape/Enter/Space keyboard handling so background buttons can never re-fire
    useEffect(() => {
        if (!open || !result) return

        // Immediately blur any background trigger button and move focus into the dialog
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
        }
        const focusTimer = window.setTimeout(() => {
            dialogRef.current?.focus({ preventScroll: true })
        }, 20)

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                onClose(false)
                return
            }

            // Prevent Enter/Space from leaking to background page buttons while modal is open
            if (e.key === 'Enter' || e.key === ' ') {
                const target = e.target as HTMLElement | null
                const insideDialog = Boolean(target && dialogRef.current?.contains(target))
                if (!insideDialog) {
                    e.preventDefault()
                    e.stopPropagation()
                }
                if (phaseRef.current === 'ready' && !autoChargingRef.current) {
                    const isCloseBtn = Boolean(target?.closest('[data-vault-close="true"]'))
                    if (!isCloseBtn) {
                        e.preventDefault()
                        e.stopPropagation()
                        autoChargingRef.current = true
                        startChargeLoop()
                    }
                }
            }
        }

        window.addEventListener('keydown', onKeyDown, true)
        return () => {
            window.clearTimeout(focusTimer)
            window.removeEventListener('keydown', onKeyDown, true)
        }
    }, [open, result, onClose, startChargeLoop])

    // Auto-focus the Unseal CTA when transitioning into Beat 2 ('ready')
    useEffect(() => {
        if (open && phase === 'ready') {
            const id = window.setTimeout(() => {
                ctaRef.current?.focus({ preventScroll: true })
            }, 40)
            return () => window.clearTimeout(id)
        }
    }, [open, phase])

    if (!open || !result) return null
    const meta = RARITY_META[result.rarity] ?? RARITY_META.common
    const rarityPalette = GIFT_PALETTES[result.rarity] ?? GIFT_PALETTES.common
    const boxPalette = phase === 'tension' ? MYSTERY_PALETTE : rarityPalette
    const isHighTier = result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic'

    return (
        <AnimatePresence>
            <motion.div
                ref={dialogRef}
                role='dialog'
                aria-modal='true'
                aria-label={`Day ${dayNumber} Vault Unboxing`}
                tabIndex={-1}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                className='fixed inset-0 z-[95] bg-[#03050b]/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-y-auto outline-none'
                onPointerDown={(e: React.PointerEvent<HTMLDivElement>) => {
                    backdropPointerDownRef.current = e.target === e.currentTarget
                }}
                onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                    if (
                        phase === 'revealed' &&
                        e.target === e.currentTarget &&
                        backdropPointerDownRef.current
                    ) {
                        onClose(false)
                    }
                    backdropPointerDownRef.current = false
                }}
            >
                {/* Subtle Top-Right Close Button (always reachable via pointer or Tab, Escape also closes) */}
                <button
                    type='button'
                    data-vault-close='true'
                    aria-label='Close vault modal'
                    onClick={(e) => {
                        e.stopPropagation()
                        onClose(false)
                    }}
                    className='fixed top-4 right-4 sm:top-6 sm:right-6 z-[35] inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/15 bg-[#080c16]/85 text-slate-300 hover:text-white hover:border-white/30 hover:bg-[#111827]/90 active:scale-[0.95] transition-[color,background-color,border-color,transform] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40'
                >
                    <X className='w-4 h-4' />
                </button>

                {/* Smooth Multi-Stop Studio Radial Spotlight (zero circular edge banding) */}
                <motion.div
                    aria-hidden='true'
                    className='pointer-events-none fixed inset-0 z-0'
                    animate={{
                        background:
                            phase === 'tension'
                                ? buildSmoothSpotlight('125, 211, 252', 0.14)
                                : buildSmoothSpotlight(
                                      rarityPalette.spotRgb,
                                      isHighTier ? 0.24 : 0.16
                                  ),
                        opacity: phase === 'tension' ? 0.9 : 0.72 + charge * 0.28,
                    }}
                    transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                />

                {/* Subtle Obsidian Plinth Horizon Reflection Line */}
                <div
                    aria-hidden='true'
                    className='pointer-events-none fixed inset-x-0 top-[62%] h-px z-[1]'
                    style={{
                        background: `linear-gradient(90deg, transparent 8%, ${phase === 'tension' ? 'rgba(148,163,184,0.12)' : meta.border} 50%, transparent 92%)`,
                        opacity: phase === 'revealed' ? 0.16 : 0.32,
                        transition: 'opacity 0.5s ease',
                    }}
                />

                {/* Rarity Burst Overlay layered cleanly ABOVE dark backdrop and BEHIND emerging hero showcase */}
                <RarityBurstOverlay
                    active={burstActive}
                    rarity={result.rarity}
                    triggerKey={burstKey}
                    zIndex={12}
                />

                {/* Continuous Vertical Handoff Light Column bridging Box Eruption -> RewardDropShowcase */}
                <AnimatePresence>
                    {handoffBeam && !reduced && (
                        <motion.div
                            aria-hidden='true'
                            initial={{ opacity: 0, scaleX: 0.55, scaleY: 0.4 }}
                            animate={{ opacity: 0.85, scaleX: 1, scaleY: 1 }}
                            exit={{ opacity: 0, scaleX: 1.18 }}
                            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                            className='pointer-events-none fixed left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[440px] h-[72vh] z-[14]'
                            style={{
                                mixBlendMode: 'screen',
                                background: `radial-gradient(ellipse 52% 58% at 50% 56%, rgba(255,255,255,0.42) 0%, ${rarityPalette.flash} 36%, transparent 74%)`,
                                filter: 'blur(26px)',
                            }}
                        />
                    )}
                </AnimatePresence>

                {/* Beat 1 -> Beat 2 Crisp Rarity Lock-in Flash + Anamorphic Specular Streak */}
                <AnimatePresence>
                    {flashVisible && !reduced && (
                        <motion.div
                            aria-hidden='true'
                            initial={{ opacity: 0.88 }}
                            animate={{ opacity: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                            className='pointer-events-none fixed inset-0 z-[25]'
                            style={{
                                mixBlendMode: 'screen',
                                background: `radial-gradient(circle at 50% 48%, rgba(255,255,255,0.78) 0%, ${rarityPalette.flash} 36%, transparent 72%)`,
                            }}
                        >
                            <motion.div
                                initial={{ scaleX: 0.25, opacity: 0.95 }}
                                animate={{ scaleX: 1.15, opacity: 0 }}
                                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                                className='absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 h-[2px] w-[62vw] max-w-[760px]'
                                style={{
                                    background: `linear-gradient(90deg, transparent 0%, ${rarityPalette.glowColor} 32%, #ffffff 50%, ${rarityPalette.glowColor} 68%, transparent 100%)`,
                                    boxShadow: `0 0 22px 3px ${rarityPalette.glowColor}`,
                                }}
                            />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main Stage Container with Damped Physical Impulse (never jarring linear zig-zag) */}
                <motion.div
                    animate={
                        impactImpulse && !reduced
                            ? { y: [0, 4, -2, 0], scale: [1, 1.008, 0.998, 1] }
                            : { y: 0, scale: 1 }
                    }
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className='relative z-20 w-full max-w-3xl flex flex-col items-center justify-center my-auto min-h-[520px]'
                    onClick={(e: React.MouseEvent) => e.stopPropagation()}
                >
                    {/* LAYER 1: Weighted Obsidian 3D Gift Box Stage */}
                    {phase !== 'revealed' && (
                        <motion.div
                            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -26, scale: 0.94 }}
                            animate={
                                cardMounted
                                    ? { opacity: 0, y: 96, scale: 0.86 }
                                    : { opacity: 1, y: 0, scale: 1 }
                            }
                            transition={
                                cardMounted
                                    ? { duration: 0.54, ease: [0.16, 1, 0.3, 1] }
                                    : { type: 'spring', stiffness: 250, damping: 26, mass: 1.0 }
                            }
                            style={{ pointerEvents: cardMounted ? 'none' : 'auto' }}
                            className='absolute inset-x-0 flex flex-col items-center text-center'
                        >
                            {/* Clean Stage Header / Rarity Tier Lock-in (zero blank-header gap on phase flip) */}
                            <div className='relative w-full min-h-[76px] flex flex-col items-center justify-center'>
                                <AnimatePresence initial={false}>
                                    {phase === 'tension' ? (
                                        <motion.div
                                            key='header-tension'
                                            initial={{ opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -6, transition: { duration: 0.14, ease: [0.23, 1, 0.32, 1] } }}
                                            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                                            className='absolute inset-0 flex flex-col items-center justify-center'
                                        >
                                            <h2 className='text-xl sm:text-2xl font-black tracking-tight text-white'>
                                                Day {dayNumber} Vault
                                            </h2>
                                            <p className='text-xs font-medium text-sky-200/75 mt-1'>
                                                Calibrating rarity signature
                                            </p>
                                        </motion.div>
                                    ) : (
                                        <motion.div
                                            key='header-ready'
                                            initial={{ opacity: 0, scale: 1.14, y: -4 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                                            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                                            className='absolute inset-0 flex flex-col items-center justify-center'
                                        >
                                            <span
                                                className='inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-[0.2em] border bg-[#080c16]/90'
                                                style={{
                                                    color: meta.text,
                                                    borderColor: meta.border,
                                                    boxShadow: `0 12px 30px -6px rgba(0,0,0,0.78), 0 0 24px ${meta.glow}`,
                                                }}
                                            >
                                                <Sparkles className='w-3.5 h-3.5 shrink-0' />
                                                <span>{formatRarityHeadline(result.rarity)}</span>
                                            </span>
                                            <p className='text-xs sm:text-sm font-medium text-slate-300 mt-2.5'>
                                                {phase === 'ready'
                                                    ? charge > 0.04
                                                        ? 'Building vault pressure…'
                                                        : 'Hold or tap the vault to unseal'
                                                    : 'Unsealing obsidian vault…'}
                                            </p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Optically Centered 3D Obsidian Gift Box + Tactile Pressure Ring */}
                            <div className='relative flex items-center justify-center -my-4'>
                                {/* Arrival Touchdown Pulse Ring */}
                                {!reduced && (
                                    <motion.div
                                        aria-hidden='true'
                                        initial={{ scale: 0.72, opacity: 0.55 }}
                                        animate={{ scale: 1.32, opacity: 0 }}
                                        transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                                        className='pointer-events-none absolute bottom-[44px] w-[220px] h-[64px] rounded-full border'
                                        style={{ borderColor: boxPalette.glowColor }}
                                    />
                                )}

                                {/* Precision Circular SVG Pressure Ring surrounding the Gift Stage */}
                                <svg
                                    aria-hidden='true'
                                    viewBox='0 0 320 320'
                                    className='pointer-events-none absolute w-[290px] h-[290px] sm:w-[310px] sm:h-[310px] -rotate-90 transition-opacity duration-300'
                                    style={{
                                        opacity: phase === 'ready' ? (charge > 0.01 ? 0.95 : 0.24) : phase === 'tension' ? 0.18 : 0,
                                    }}
                                >
                                    <circle
                                        cx='160'
                                        cy='160'
                                        r={RING_RADIUS}
                                        fill='none'
                                        stroke='rgba(255,255,255,0.08)'
                                        strokeWidth='1.5'
                                    />
                                    <circle
                                        cx='160'
                                        cy='160'
                                        r={RING_RADIUS}
                                        fill='none'
                                        stroke={rarityPalette.ringStroke}
                                        strokeWidth={charge > 0.01 ? '2.5' : '1.5'}
                                        strokeLinecap='round'
                                        strokeDasharray={RING_CIRCUMFERENCE}
                                        strokeDashoffset={RING_CIRCUMFERENCE * (1 - charge)}
                                        style={{
                                            filter: charge > 0.05 ? `drop-shadow(0 0 8px ${rarityPalette.glowColor})` : 'none',
                                        }}
                                    />
                                </svg>

                                <GiftReveal
                                    open={boxOpen}
                                    trigger='manual'
                                    once={true}
                                    shaking={phase === 'tension'}
                                    charge={charge}
                                    color={boxPalette.color}
                                    ribbonColor={boxPalette.ribbonColor}
                                    glowColor={boxPalette.glowColor}
                                    size={172}
                                    speed={1.04}
                                    label={`Hold or tap to unseal Day ${dayNumber} ${meta.label} Vault`}
                                    onPointerDown={phase === 'ready' ? handlePressStart : undefined}
                                    onPointerUp={phase === 'ready' ? handlePressEnd : undefined}
                                    onPointerLeave={phase === 'ready' ? handlePressCancel : undefined}
                                    onPointerCancel={phase === 'ready' ? handlePressCancel : undefined}
                                />
                            </div>

                            {/* Tactile Hold-or-Tap Metallic CTA with Smooth Exit Choreography */}
                            <div className='min-h-[56px] flex items-center justify-center mt-2'>
                                <AnimatePresence mode='wait'>
                                    {phase === 'ready' && (
                                        <motion.button
                                            ref={ctaRef}
                                            key='unseal-cta'
                                            type='button'
                                            initial={{ opacity: 0, y: 10, scale: 0.96 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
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
                                            className='relative overflow-hidden inline-flex items-center gap-2.5 rounded-full px-8 py-3.5 text-xs font-black uppercase tracking-[0.16em] text-[#080c16] shadow-[0_14px_38px_rgba(0,0,0,0.75)] hover:brightness-105 active:scale-[0.97] transition-[transform,filter] duration-150 cursor-pointer select-none touch-none'
                                            style={{
                                                background: rarityPalette.ctaBg,
                                                boxShadow: isHighTier
                                                    ? `0 14px 38px rgba(0,0,0,0.78), 0 0 28px ${meta.glow}`
                                                    : '0 14px 36px rgba(0,0,0,0.75)',
                                            }}
                                        >
                                            {/* GPU-accelerated pressure fill sweep */}
                                            <span
                                                aria-hidden='true'
                                                className='pointer-events-none absolute inset-0 origin-left bg-white/45'
                                                style={{ transform: `scaleX(${charge})` }}
                                            />
                                            <Sparkles className='relative z-10 w-4 h-4 text-[#080c16] shrink-0' />
                                            <span className='relative z-10 tabular-nums'>
                                                {charge > 0.04
                                                    ? `Unsealing ${Math.round(charge * 100)}%`
                                                    : `Hold to Unseal ${result.rarity === 'mythic' ? 'Mythic' : meta.label}`}
                                            </span>
                                        </motion.button>
                                    )}
                                </AnimatePresence>
                            </div>
                        </motion.div>
                    )}

                    {/* LAYER 2: Hero 3D Artifact Rising Continuously out of the Volumetric Light Column */}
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
    )
}
