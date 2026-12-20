import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LockOpen, Sparkles } from 'lucide-react'
import { AdventOpenResult, RARITY_META, RewardRarity } from './types'
import { soundEngine } from './soundEngine'
import { HolographicRewardCard, getPrizeIcon } from './HolographicRewardCard'
import { RarityBurstOverlay } from './RarityBurstOverlay'

interface VaultUnboxingModalProps {
    open: boolean
    dayNumber: number
    result: AdventOpenResult | null
    onClose: () => void
    onOpenLootBag?: () => void
}

interface ReelTile {
    id: string
    label: string
    rarity: RewardRarity
    type: string
}

const DECOY_POOL: Array<{ label: string; rarity: RewardRarity; type: string }> = [
    { label: '50 BOLTs', rarity: 'common', type: 'bolts' },
    { label: '75 BOLTs', rarity: 'common', type: 'bolts' },
    { label: '100 BOLTs', rarity: 'common', type: 'bolts' },
    { label: '150 BOLTs', rarity: 'common', type: 'bolts' },
    { label: 'Lucky Crate', rarity: 'rare', type: 'lucky_crate' },
    { label: 'Wheel Recharge', rarity: 'rare', type: 'wheel_recharge' },
    { label: '+3 VPS Days', rarity: 'rare', type: 'vps_days' },
    { label: '2× Spin Token', rarity: 'rare', type: 'two_x_token' },
    { label: '-20% Voucher', rarity: 'epic', type: 'vps_voucher' },
    { label: '+1 Site Slot', rarity: 'epic', type: 'site_slot' },
    { label: '+7 VPS Days', rarity: 'epic', type: 'vps_days' },
    { label: '1,000 BOLTs', rarity: 'legendary', type: 'bolts' },
    { label: 'VPS Nano Pass', rarity: 'legendary', type: 'vps_nano_pass' },
    { label: '8,000 JACKPOT', rarity: 'mythic', type: 'bolts' },
]

const TILE_WIDTH = 136
const TILE_GAP = 12
const STRIDE = TILE_WIDTH + TILE_GAP
const WINNER_INDEX = 26

export const VaultUnboxingModal: React.FC<VaultUnboxingModalProps> = ({
    open,
    dayNumber,
    result,
    onClose,
    onOpenLootBag,
}) => {
    const [phase, setPhase] = useState<'shaking' | 'reel' | 'revealed'>('shaking')
    const [burstActive, setBurstActive] = useState(false)
    const [burstKey, setBurstKey] = useState(0)
    const [shakeScreen, setShakeScreen] = useState(false)
    const reelTrackRef = useRef<HTMLDivElement | null>(null)

    const reelTiles: ReelTile[] = useMemo(() => {
        if (!result) return []
        return Array.from({ length: 34 }).map((_, i) => {
            if (i === WINNER_INDEX) {
                return {
                    id: `win-${i}`,
                    label: result.prize_label,
                    rarity: result.rarity,
                    type: result.prize_type,
                }
            }
            // Weighted-ish decoy visuals so reel feels exciting & authentic
            const r = Math.random()
            let pool = DECOY_POOL
            if (r > 0.9) pool = DECOY_POOL.filter(x => x.rarity === 'mythic' || x.rarity === 'legendary')
            else if (r > 0.68) pool = DECOY_POOL.filter(x => x.rarity === 'epic')
            else if (r > 0.35) pool = DECOY_POOL.filter(x => x.rarity === 'rare')
            else pool = DECOY_POOL.filter(x => x.rarity === 'common')
            const pick = pool[Math.floor(Math.random() * pool.length)] || DECOY_POOL[0]
            return { id: `decoy-${i}`, ...pick }
        })
    }, [result])

    useEffect(() => {
        if (!open || !result) {
            setPhase('shaking')
            setBurstActive(false)
            return
        }

        const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        if (reduced) {
            setPhase('revealed')
            soundEngine.playWinFanfare(result.rarity)
            return
        }

        setPhase('shaking')
        setBurstActive(false)
        setShakeScreen(false)

        // Phase 1: Escalating metallic vault rattle (~1.25s)
        const rattleTimers: number[] = []
        for (let i = 0; i < 8; i++) {
            const delay = i * 145
            rattleTimers.push(
                window.setTimeout(() => {
                    soundEngine.playVaultRattle(i / 8)
                    soundEngine.vibrate(10 + i * 2)
                }, delay)
            )
        }

        let reelRaf = 0
        let revealTimeout = 0
        const startReelTimer = window.setTimeout(() => {
            soundEngine.playVaultBurst(result.rarity)
            setPhase('reel')

            // Drive CS2-style mystery reel via RAF with exact peg ticks
            const durationMs = result.rarity === 'mythic' || result.rarity === 'legendary' ? 2800 : 2200
            const t0 = performance.now()
            const targetOffset = WINNER_INDEX * STRIDE + (Math.random() - 0.5) * 32
            let lastIdx = -1

            const step = (now: number) => {
                const rawT = Math.min(1, (now - t0) / durationMs)
                const eased = 1 - Math.pow(1 - rawT, 3.85)
                const currentX = targetOffset * eased
                if (reelTrackRef.current) {
                    reelTrackRef.current.style.transform = `translate3d(${-currentX}px, 0, 0)`
                }

                const idx = Math.floor(currentX / STRIDE)
                if (idx !== lastIdx) {
                    lastIdx = idx
                    soundEngine.playTick(1 - rawT * 0.7)
                }

                if (rawT < 1) {
                    reelRaf = requestAnimationFrame(step)
                } else {
                    revealTimeout = window.setTimeout(() => {
                        setBurstKey(k => k + 1)
                        setBurstActive(true)
                        setPhase('revealed')
                        soundEngine.playVaultBurst(result.rarity)
                        soundEngine.playWinFanfare(result.rarity)
                        if (result.rarity === 'mythic' || result.rarity === 'legendary') {
                            setShakeScreen(true)
                            window.setTimeout(() => setShakeScreen(false), 550)
                        }
                    }, 340)
                }
            }
            reelRaf = requestAnimationFrame(step)
        }, 1250)

        return () => {
            rattleTimers.forEach(t => window.clearTimeout(t))
            window.clearTimeout(startReelTimer)
            window.clearTimeout(revealTimeout)
            if (reelRaf) cancelAnimationFrame(reelRaf)
        }
    }, [open, result])

    if (!open || !result) return null
    const meta = RARITY_META[result.rarity]

    return (
        <>
            <AnimatePresence>
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className='fixed inset-0 z-[95] bg-[#04060c]/88 backdrop-blur-xl flex flex-col items-center justify-center p-4 overflow-hidden'
                    onClick={phase === 'revealed' ? onClose : undefined}
                >
                    <motion.div
                        animate={
                            shakeScreen
                                ? { x: [-9, 9, -7, 7, -3, 3, 0], y: [4, -4, 3, -2, 0] }
                                : { x: 0, y: 0 }
                        }
                        transition={{ duration: 0.45 }}
                        className='w-full max-w-2xl flex flex-col items-center'
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                    >
                        {/* PHASE 1: Shaking 3D Frosted Vault */}
                        {phase === 'shaking' && (
                            <motion.div
                                className='flex flex-col items-center'
                                initial={{ scale: 0.7, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                            >
                                <div className='text-xs font-black uppercase tracking-[0.28em] text-sky-300 mb-6 flex items-center gap-2'>
                                    <Sparkles className='w-4 h-4' /> Decrypting Day {dayNumber} Vault...
                                </div>
                                <motion.div
                                    animate={{
                                        x: [-3, 4, -6, 6, -8, 8, -4, 4, 0],
                                        y: [-2, 3, -4, 4, -2, 2, 0],
                                        rotate: [-2, 3, -4, 4, -3, 3, 0],
                                        scale: [1, 1.04, 1.08, 1.12],
                                    }}
                                    transition={{ duration: 0.36, repeat: Infinity, ease: 'easeInOut' }}
                                    className='relative w-44 h-44 sm:w-52 sm:h-52 rounded-3xl border-2 border-sky-300/60 bg-gradient-to-br from-[#11223d] via-[#0c1428] to-[#080d1a] flex flex-col items-center justify-center shadow-[0_0_80px_rgba(56,189,248,0.45)]'
                                >
                                    {/* Growing energy core */}
                                    <motion.div
                                        className='absolute inset-3 rounded-2xl border border-cyan-300/35'
                                        animate={{ opacity: [0.3, 1, 0.3] }}
                                        transition={{ duration: 0.25, repeat: Infinity }}
                                    />
                                    <LockOpen className='w-16 h-16 text-sky-200 drop-shadow-[0_0_18px_rgba(56,189,248,0.9)]' />
                                    <div className='text-2xl font-black text-white mt-2 tracking-wider'>
                                        DAY {dayNumber}
                                    </div>
                                </motion.div>
                            </motion.div>
                        )}

                        {/* PHASE 2: CS2-Style Horizontal Mystery Reel */}
                        {phase === 'reel' && (
                            <motion.div
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className='w-full flex flex-col items-center'
                            >
                                <div className='text-xs font-black uppercase tracking-[0.25em] text-sky-200 mb-4'>
                                    Rolling Vault Outcome...
                                </div>
                                <div className='relative w-full h-[146px] rounded-2xl bg-[#090d18] border border-sky-400/35 overflow-hidden shadow-[0_0_60px_rgba(56,189,248,0.2)]'>
                                    {/* Left/right vignette masks */}
                                    <div className='pointer-events-none absolute inset-y-0 left-0 w-24 z-10 bg-gradient-to-r from-[#090d18] to-transparent' />
                                    <div className='pointer-events-none absolute inset-y-0 right-0 w-24 z-10 bg-gradient-to-l from-[#090d18] to-transparent' />

                                    {/* Center laser needle */}
                                    <div className='pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] z-20 bg-gradient-to-b from-amber-300 via-white to-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.95)]' />
                                    <div className='pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[10px] border-t-amber-300' />

                                    {/* Sliding track centered so index 0 sits at center */}
                                    <div
                                        ref={reelTrackRef}
                                        className='absolute top-1/2 -translate-y-1/2 flex items-center'
                                        style={{
                                            left: `calc(50% - ${TILE_WIDTH / 2}px)`,
                                            gap: `${TILE_GAP}px`,
                                            willChange: 'transform',
                                        }}
                                    >
                                        {reelTiles.map(tile => {
                                            const tm = RARITY_META[tile.rarity]
                                            return (
                                                <div
                                                    key={tile.id}
                                                    style={{
                                                        width: `${TILE_WIDTH}px`,
                                                        borderColor: tm.border,
                                                        background: `linear-gradient(160deg, ${tm.bg}, #0b0f1b)`,
                                                        boxShadow: `inset 0 -3px 0 ${tm.color}`,
                                                    }}
                                                    className='shrink-0 h-[112px] rounded-xl border flex flex-col items-center justify-center p-2.5 text-center'
                                                >
                                                    <div style={{ color: tm.text }} className='mb-1.5'>
                                                        {getPrizeIcon(tile.type, 'w-7 h-7')}
                                                    </div>
                                                    <div className='text-[11px] font-black text-white leading-tight line-clamp-2'>
                                                        {tile.label}
                                                    </div>
                                                    <div
                                                        className='text-[9px] font-extrabold uppercase tracking-wider mt-1'
                                                        style={{ color: tm.text }}
                                                    >
                                                        {tm.label}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* PHASE 3: 3D Holographic Reveal Card */}
                        {phase === 'revealed' && (
                            <HolographicRewardCard
                                rarity={result.rarity}
                                title={result.prize_label}
                                subtitle={
                                    result.preview
                                        ? `Preview — Day ${dayNumber} Vault (no DB write).`
                                        : result.is_recovery
                                            ? `Day ${dayNumber} recovered via HYPERCHARGE!`
                                            : `Day ${dayNumber} Vault Unlocked!`
                                }
                                prizeType={result.prize_type}
                                baseBolts={result.base_bolts}
                                bonusBolts={result.bonus_bolts}
                                multiplierApplied={result.booster_multiplier}
                                finalBolts={result.final_bolts}
                                capNotice={result.cap_notice}
                                badgeAwarded={result.badge_awarded}
                                isPreview={Boolean(result.preview)}
                                ctaLabel={result.preview ? 'Close Preview' : 'Claim Drop'}
                                onClose={onClose}
                                onSecondaryAction={
                                    result.prize_type !== 'bolts' && result.prize_type !== 'lucky_crate' && onOpenLootBag
                                        ? () => {
                                              onClose()
                                              onOpenLootBag()
                                          }
                                        : undefined
                                }
                                secondaryLabel='View Loot Bag'
                            />
                        )}
                    </motion.div>
                </motion.div>
            </AnimatePresence>

            <RarityBurstOverlay active={burstActive} rarity={result.rarity} triggerKey={burstKey} />
        </>
    )
}

export default VaultUnboxingModal
