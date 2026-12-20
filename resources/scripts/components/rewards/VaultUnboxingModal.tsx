import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles } from 'lucide-react'
import { AdventOpenResult, OwnedServer, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'
import { GiftReveal } from '@/components/ui/gift-reveal'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import { RewardDropShowcase } from './RewardDropShowcase'

export interface VaultUnboxingModalProps {
    open: boolean
    dayNumber: number
    result: AdventOpenResult | null
    servers?: OwnedServer[]
    onClose: () => void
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
        ribbonColor: '#cbd5e1',
        glowColor: '#93c5fd',
        flash: 'rgba(148, 163, 184, 0.35)',
    },
    uncommon: {
        color: '#0e4438',
        ribbonColor: '#6ee7b7',
        glowColor: '#34d399',
        flash: 'rgba(16, 185, 129, 0.45)',
    },
    rare: {
        color: '#0e3c5c',
        ribbonColor: '#7dd3fc',
        glowColor: '#38bdf8',
        flash: 'rgba(56, 189, 248, 0.55)',
    },
    epic: {
        color: '#3f196d',
        ribbonColor: '#e9d5ff',
        glowColor: '#c084fc',
        flash: 'rgba(168, 85, 247, 0.65)',
    },
    legendary: {
        color: '#6b3609',
        ribbonColor: '#fde68a',
        glowColor: '#fbbf24',
        flash: 'rgba(245, 158, 11, 0.75)',
    },
    mythic: {
        color: '#6e0d2c',
        ribbonColor: '#fef08a',
        glowColor: '#fb7185',
        flash: 'rgba(244, 63, 94, 0.85)',
    },
}

const MYSTERY_PALETTE = {
    color: '#1e293b',
    ribbonColor: '#94a3b8',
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
    const [phase, setPhase] = useState<UnboxPhase>('tension')
    const [boxOpen, setBoxOpen] = useState(false)
    const [flashVisible, setFlashVisible] = useState(false)
    const [shakeScreen, setShakeScreen] = useState(false)
    const [burstActive, setBurstActive] = useState(false)
    const [burstKey, setBurstKey] = useState(0)

    useEffect(() => {
        if (!open || !result) {
            setPhase('tension')
            setBoxOpen(false)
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
            soundEngine.playWinFanfare(result.rarity)
            return
        }

        setPhase('tension')
        setBoxOpen(false)
        setFlashVisible(false)
        setShakeScreen(false)
        setBurstActive(false)

        // Stage 1: Tension Buildup (~1.15s) with escalating rattle
        const rattleTimers: number[] = []
        for (let i = 0; i < 7; i++) {
            rattleTimers.push(
                window.setTimeout(() => {
                    soundEngine.playVaultRattle(i / 7)
                    soundEngine.vibrate(10 + i * 2)
                }, i * 155)
            )
        }

        // Stage 2: Impact Flash + Rarity Slam + Rarity-Themed Box
        const slamTimer = window.setTimeout(() => {
            soundEngine.playVaultBurst(result.rarity)
            setFlashVisible(true)
            setPhase('ready')
            if (result.rarity === 'epic' || result.rarity === 'legendary' || result.rarity === 'mythic') {
                setShakeScreen(true)
                window.setTimeout(() => setShakeScreen(false), 420)
            }
            window.setTimeout(() => setFlashVisible(false), 520)
        }, 1150)

        return () => {
            rattleTimers.forEach((t) => window.clearTimeout(t))
            window.clearTimeout(slamTimer)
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
            window.setTimeout(() => setShakeScreen(false), 520)
        }

        // Let the 3D bow untie, lid lift, volumetric beam & rising card play before handing off to interactive showcase
        window.setTimeout(() => {
            setPhase('revealed')
        }, 950)
    }

    if (!open || !result) return null
    const meta = RARITY_META[result.rarity]
    const palette = phase === 'tension' ? MYSTERY_PALETTE : GIFT_PALETTES[result.rarity]

    return (
        <>
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className='fixed inset-0 z-[95] bg-[#03050a]/92 backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-y-auto'
                    onClick={phase === 'revealed' ? onClose : undefined}
                >
                    {/* Tightening radial spotlight vignette */}
                    <motion.div
                        aria-hidden='true'
                        className='pointer-events-none fixed inset-0'
                        animate={{
                            background:
                                phase === 'tension'
                                    ? 'radial-gradient(circle at center, rgba(56,189,248,0.14) 0%, rgba(3,5,10,0.85) 55%, rgba(2,4,8,0.98) 100%)'
                                    : `radial-gradient(circle at center, ${meta.glow} 0%, rgba(3,5,10,0.75) 48%, rgba(2,4,8,0.96) 100%)`,
                            opacity: phase === 'tension' ? 0.9 : 0.65,
                        }}
                        transition={{ duration: 0.5 }}
                    />

                    {/* Stage 2 Impact Flash */}
                    <AnimatePresence>
                        {flashVisible && (
                            <motion.div
                                aria-hidden='true'
                                initial={{ opacity: 0.95 }}
                                animate={{ opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.48, ease: 'easeOut' }}
                                className='pointer-events-none fixed inset-0 z-[98]'
                                style={{
                                    background: `radial-gradient(circle at center, #ffffff 0%, ${GIFT_PALETTES[result.rarity].flash} 45%, transparent 80%)`,
                                }}
                            />
                        )}
                    </AnimatePresence>

                    <motion.div
                        animate={
                            shakeScreen
                                ? { x: [-9, 9, -6, 6, -3, 3, 0], y: [4, -4, 3, -2, 0] }
                                : { x: 0, y: 0 }
                        }
                        transition={{ duration: 0.42 }}
                        className='relative z-10 w-full max-w-2xl flex flex-col items-center my-auto'
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    >
                        <AnimatePresence mode='wait'>
                            {phase !== 'revealed' ? (
                                <motion.div
                                    key='gift-stage'
                                    initial={{ opacity: 0, scale: 0.88 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 1.08, filter: 'blur(10px)' }}
                                    transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                                    className='flex flex-col items-center text-center'
                                >
                                    {/* Stage Header / Rarity Slam Banner */}
                                    <div className='min-h-[76px] flex flex-col items-center justify-center mb-1'>
                                        {phase === 'tension' ? (
                                            <motion.div
                                                key='tension-label'
                                                initial={{ opacity: 0, y: 8 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className='flex flex-col items-center'
                                            >
                                                <span className='inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.28em] text-sky-300'>
                                                    <Sparkles className='w-4 h-4 animate-pulse' />
                                                    DAY {dayNumber} VAULT · CALIBRATING DROP
                                                </span>
                                                <span className='text-xs text-slate-400 mt-1'>
                                                    Locking rarity signature...
                                                </span>
                                            </motion.div>
                                        ) : (
                                            <motion.div
                                                key='rarity-slam'
                                                initial={{ opacity: 0, scale: 2.1, y: -12, filter: 'blur(10px)' }}
                                                animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
                                                transition={{
                                                    type: 'spring',
                                                    stiffness: 360,
                                                    damping: 22,
                                                    mass: 0.75,
                                                }}
                                                className='flex flex-col items-center'
                                            >
                                                <span
                                                    className='px-4 py-1 rounded-full text-xs font-black uppercase tracking-[0.26em] border'
                                                    style={{
                                                        color: meta.text,
                                                        backgroundColor: `${meta.color}28`,
                                                        borderColor: meta.border,
                                                        boxShadow: `0 0 36px ${meta.glow}`,
                                                    }}
                                                >
                                                    {meta.label}{' '}
                                                    {result.rarity === 'mythic' ? 'JACKPOT' : 'TIER'} UNLOCKED
                                                </span>
                                                <p className='text-xs sm:text-sm font-semibold text-white/90 mt-2'>
                                                    {phase === 'ready'
                                                        ? 'Tap the 3D gift box to untie the ribbon and reveal your drop!'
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
                                            color={palette.color}
                                            ribbonColor={palette.ribbonColor}
                                            glowColor={palette.glowColor}
                                            size={172}
                                            speed={1.08}
                                            label={`Open Day ${dayNumber} ${meta.label} Gift`}
                                            onOpen={handleGiftOpen}
                                        >
                                            {/* Rising teaser card that emerges inside the light beam */}
                                            <div
                                                className='w-56 rounded-2xl border p-4 text-center shadow-2xl backdrop-blur-md'
                                                style={{
                                                    background: `linear-gradient(155deg, ${meta.bg}, #0a0f1c)`,
                                                    borderColor: meta.border,
                                                    boxShadow: `0 18px 46px ${meta.glow}`,
                                                }}
                                            >
                                                <div
                                                    className='text-[10px] font-black uppercase tracking-[0.22em]'
                                                    style={{ color: meta.text }}
                                                >
                                                    {meta.label} DROP
                                                </div>
                                                <div className='mt-1 text-base font-black text-white leading-tight'>
                                                    {result.prize_label}
                                                </div>
                                                <div className='mt-1 text-[10px] font-mono uppercase tracking-wider text-slate-300'>
                                                    DAY {dayNumber} · 2027 EVENT
                                                </div>
                                            </div>
                                        </GiftReveal>
                                    </div>

                                    {/* Interactive Call-to-Action Pill in Stage 2 */}
                                    {phase === 'ready' && (
                                        <motion.button
                                            type='button'
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: 0.25 }}
                                            onClick={handleGiftOpen}
                                            className='mt-1 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-black uppercase tracking-[0.18em] text-neutral-950 shadow-xl hover:scale-105 active:scale-95 transition cursor-pointer'
                                            style={{
                                                background: `linear-gradient(135deg, ${meta.text}, ${meta.color})`,
                                                boxShadow: `0 10px 32px ${meta.glow}`,
                                            }}
                                        >
                                            <Sparkles className='w-4 h-4' />
                                            Unwrap {meta.label} Gift
                                        </motion.button>
                                    )}
                                </motion.div>
                            ) : (
                                <motion.div
                                    key='showcase-stage'
                                    className='w-full flex flex-col items-center'
                                >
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
                                                : `DAY ${dayNumber} · 2027`
                                        }
                                        serial={`#2027-D${String(dayNumber).padStart(2, '0')}`}
                                        notice={result.cap_notice}
                                        badgeAwarded={result.badge_awarded}
                                        delivery={result.delivery}
                                        isPreview={Boolean(result.preview)}
                                        servers={servers}
                                        onClose={onClose}
                                        onBurnRecharge={onBurnRecharge}
                                        onActivateFreeVps={onActivateFreeVps}
                                        onRedeemVpsDays={onRedeemVpsDays}
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>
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
