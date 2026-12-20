import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { AdventOpenResult, OwnedServer, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'
import { GiftReveal } from '@/components/ui/gift-reveal'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import {
    BoltsCardStyle,
    formatRarityHeadline,
    RewardDropShowcase,
} from './RewardDropShowcase'

export interface VaultUnboxingModalProps {
    open: boolean
    dayNumber: number
    result: AdventOpenResult | null
    servers?: OwnedServer[]
    boltsCardStyle?: BoltsCardStyle
    onClose: (didBurnRecharge?: boolean) => void
    onBurnRecharge?: (inventoryId: number | null, isPreview: boolean) => Promise<void> | void
    onActivateFreeVps?: (inventoryId: number | null, isPreview: boolean) => void
    onRedeemVpsDays?: (inventoryId: number | null, serverId: number, isPreview: boolean) => Promise<void> | void
}

const GIFT_PALETTES: Record<
    RewardRarity,
    { color: string; ribbonColor: string; glowColor: string; flash: string; ctaBg: string }
> = {
    common: {
        color: '#2b3952',
        ribbonColor: '#e2e8f0',
        glowColor: '#93c5fd',
        flash: 'rgba(148, 163, 184, 0.35)',
        ctaBg: 'linear-gradient(135deg, #F8FAFC, #CBD5E1)',
    },
    uncommon: {
        color: '#0e4438',
        ribbonColor: '#a7f3d0',
        glowColor: '#34d399',
        flash: 'rgba(16, 185, 129, 0.45)',
        ctaBg: 'linear-gradient(135deg, #D1FAE5, #34D399)',
    },
    rare: {
        color: '#0e3c5c',
        ribbonColor: '#bae6fd',
        glowColor: '#38bdf8',
        flash: 'rgba(56, 189, 248, 0.55)',
        ctaBg: 'linear-gradient(135deg, #E0F2FE, #38BDF8)',
    },
    epic: {
        color: '#461a7a',
        ribbonColor: '#f3e8ff',
        glowColor: '#c084fc',
        flash: 'rgba(168, 85, 247, 0.65)',
        ctaBg: 'linear-gradient(135deg, #FAF5FF, #C084FC)',
    },
    legendary: {
        color: '#783908',
        ribbonColor: '#fef3c7',
        glowColor: '#fbbf24',
        flash: 'rgba(245, 158, 11, 0.78)',
        ctaBg: 'linear-gradient(135deg, #FEF9C3, #F59E0B)',
    },
    mythic: {
        color: '#7a0e30',
        ribbonColor: '#fef08a',
        glowColor: '#fb7185',
        flash: 'rgba(244, 63, 94, 0.85)',
        ctaBg: 'linear-gradient(135deg, #FEF08A, #F59E0B, #FB7185)',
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
    boltsCardStyle = 'classic',
    onClose,
    onBurnRecharge,
    onActivateFreeVps,
    onRedeemVpsDays,
}) => {
    const [phase, setPhase] = useState<UnboxPhase>('tension')
    const [boxOpen, setBoxOpen] = useState(false)
    const [cardMounted, setCardMounted] = useState(false)
    const [flashVisible, setFlashVisible] = useState(false)
    const [shakeScreen, setShakeScreen] = useState(false)
    const [burstActive, setBurstActive] = useState(false)
    const [burstKey, setBurstKey] = useState(0)
    const unwrapTimersRef = useRef<number[]>([])

    const clearUnwrapTimers = () => {
        unwrapTimersRef.current.forEach((id) => window.clearTimeout(id))
        unwrapTimersRef.current = []
    }

    useEffect(() => {
        clearUnwrapTimers()
        if (!open || !result) {
            setPhase('tension')
            setBoxOpen(false)
            setCardMounted(false)
            setFlashVisible(false)
            setShakeScreen(false)
            setBurstActive(false)
            return
        }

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

        // Stage 1: Punchy Tension Buildup (850ms) with escalating rattle
        const rattleTimers: number[] = []
        for (let i = 0; i < 6; i++) {
            rattleTimers.push(
                window.setTimeout(() => {
                    soundEngine.playVaultRattle(i / 6)
                    soundEngine.vibrate(10 + i * 2)
                }, i * 135)
            )
        }

        // Stage 2: Impact Flash + Rarity Slam + Rarity-Themed 3D Box
        const slamTimer = window.setTimeout(() => {
            soundEngine.playVaultBurst(result.rarity)
            setFlashVisible(true)
            setPhase('ready')
            if (result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic') {
                setShakeScreen(true)
                rattleTimers.push(window.setTimeout(() => setShakeScreen(false), 380))
            }
            rattleTimers.push(window.setTimeout(() => setFlashVisible(false), 450))
        }, 850)

        return () => {
            rattleTimers.forEach((t) => window.clearTimeout(t))
            window.clearTimeout(slamTimer)
            clearUnwrapTimers()
        }
    }, [open, result])

    const handleGiftOpen = () => {
        if (!result || phase !== 'ready') return
        setBoxOpen(true)
        setPhase('unwrapping')
        setBurstKey((k) => k + 1)
        setBurstActive(true)
        soundEngine.playVaultBurst(result.rarity)
        soundEngine.playWinFanfare(result.rarity)

        if (result.rarity === 'legendary' || result.rarity === 'mythic') {
            setShakeScreen(true)
            unwrapTimersRef.current.push(window.setTimeout(() => setShakeScreen(false), 460))
        }

        // Continuous Spatial Handoff: mount & launch the real reward card upward right as the lid swings open & beam peaks!
        unwrapTimersRef.current.push(
            window.setTimeout(() => {
                setCardMounted(true)
            }, 340)
        )

        // Unmount the sunken box cleanly once the hero card has settled in place
        unwrapTimersRef.current.push(
            window.setTimeout(() => {
                setPhase('revealed')
            }, 820)
        )
    }

    if (!open || !result) return null
    const meta = RARITY_META[result.rarity]
    const rarityPalette = GIFT_PALETTES[result.rarity]
    const boxPalette = phase === 'tension' ? MYSTERY_PALETTE : rarityPalette

    return (
        <>
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className='fixed inset-0 z-[95] bg-[#03050a]/92 backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-y-auto'
                    onClick={phase === 'revealed' ? () => onClose(false) : undefined}
                >
                    {/* Radial Spotlight Stage */}
                    <motion.div
                        aria-hidden='true'
                        className='pointer-events-none fixed inset-0'
                        animate={{
                            background:
                                phase === 'tension'
                                    ? 'radial-gradient(circle at center, rgba(56,189,248,0.16) 0%, rgba(3,5,10,0.86) 54%, rgba(2,4,8,0.98) 100%)'
                                    : `radial-gradient(circle at center, ${meta.glow} 0%, rgba(3,5,10,0.78) 48%, rgba(2,4,8,0.97) 100%)`,
                            opacity: phase === 'tension' ? 0.92 : 0.62,
                        }}
                        transition={{ duration: 0.4 }}
                    />

                    {/* Stage 2 Impact Flash */}
                    <AnimatePresence>
                        {flashVisible && (
                            <motion.div
                                aria-hidden='true'
                                initial={{ opacity: 0.9 }}
                                animate={{ opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.42, ease: 'easeOut' }}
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
                        className='relative z-10 w-full max-w-3xl flex flex-col items-center justify-center my-auto min-h-[480px]'
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    >
                        {/* LAYER 1: 3D GiftReveal Box (Sinks downward smoothly while card launches upward — ZERO blank fog gap) */}
                        {phase !== 'revealed' && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={
                                    cardMounted
                                        ? { opacity: 0, y: 110, scale: 0.84 }
                                        : { opacity: 1, y: 0, scale: 1 }
                                }
                                transition={{
                                    duration: cardMounted ? 0.42 : 0.28,
                                    ease: [0.23, 1, 0.32, 1],
                                }}
                                style={{ pointerEvents: cardMounted ? 'none' : 'auto' }}
                                className='absolute inset-x-0 flex flex-col items-center text-center'
                            >
                                {/* Stage Header / Rarity Slam */}
                                <div className='min-h-[72px] flex flex-col items-center justify-center mb-1'>
                                    {phase === 'tension' ? (
                                        <div className='flex flex-col items-center'>
                                            <h2 className='text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2'>
                                                <Sparkles className='w-4 h-4 text-sky-300 animate-pulse' />
                                                Day {dayNumber} Vault
                                            </h2>
                                            <p className='text-xs text-sky-200/75 mt-1'>
                                                Locking rarity signature...
                                            </p>
                                        </div>
                                    ) : (
                                        <motion.div
                                            key='rarity-slam'
                                            initial={{ opacity: 0, scale: 1.75, y: -10 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            transition={{
                                                type: 'spring',
                                                stiffness: 380,
                                                damping: 22,
                                                mass: 0.75,
                                            }}
                                            className='flex flex-col items-center'
                                        >
                                            <span
                                                className='px-4 py-1 rounded-full text-xs font-black uppercase tracking-[0.22em] border bg-[#080c16]/85'
                                                style={{
                                                    color: meta.text,
                                                    borderColor: meta.border,
                                                    boxShadow: `0 8px 28px ${meta.glow}`,
                                                }}
                                            >
                                                {formatRarityHeadline(result.rarity)} UNLOCKED
                                            </span>
                                            <p className='text-xs sm:text-sm font-semibold text-slate-100 mt-2'>
                                                {phase === 'ready'
                                                    ? 'Tap the 3D gift box to untie the ribbon and reveal your drop'
                                                    : 'Unwrapping your reward...'}
                                            </p>
                                        </motion.div>
                                    )}
                                </div>

                                {/* 3D CSS GiftReveal Box */}
                                <div className='relative flex items-center justify-center'>
                                    <GiftReveal
                                        open={boxOpen}
                                        trigger={phase === 'ready' ? 'click' : 'manual'}
                                        once={true}
                                        shaking={phase === 'tension'}
                                        color={boxPalette.color}
                                        ribbonColor={boxPalette.ribbonColor}
                                        glowColor={boxPalette.glowColor}
                                        size={176}
                                        speed={1.15}
                                        label={`Open Day ${dayNumber} ${meta.label} Gift`}
                                        onOpen={handleGiftOpen}
                                    />
                                </div>

                                {/* High-Contrast Stage 2 Unwrap Button */}
                                {phase === 'ready' && (
                                    <motion.button
                                        type='button'
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                                        onClick={handleGiftOpen}
                                        className='mt-1 inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-black uppercase tracking-[0.16em] text-slate-950 shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:brightness-105 active:scale-[0.97] transition cursor-pointer'
                                        style={{
                                            background: rarityPalette.ctaBg,
                                        }}
                                    >
                                        <Sparkles className='w-4 h-4' />
                                        Unwrap {result.rarity === 'mythic' ? 'Mythic' : meta.label} Gift
                                    </motion.button>
                                )}
                            </motion.div>
                        )}

                        {/* LAYER 2: Real Hero Reward Card Launching Directly Out of the Open Box */}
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
                                    boltsCardStyle={boltsCardStyle}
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
