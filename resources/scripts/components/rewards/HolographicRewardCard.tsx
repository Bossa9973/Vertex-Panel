import React, { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    Sparkles,
    Zap,
    Gift,
    RotateCcw,
    Clock,
    Ticket,
    Globe,
    Crown,
    Award,
    ShieldCheck,
} from 'lucide-react'
import { RARITY_META, RewardRarity } from './types'

interface HolographicRewardCardProps {
    rarity: RewardRarity
    title: string
    subtitle?: string
    prizeType: string
    baseBolts?: number
    finalBolts?: number
    multiplierApplied?: number
    bonusBolts?: number
    tokenNotice?: string | null
    capNotice?: string | null
    badgeAwarded?: { badge_key: string; label: string; rarity: RewardRarity } | null
    isPreview?: boolean
    ctaLabel?: string
    onClose: () => void
    onSecondaryAction?: () => void
    secondaryLabel?: string
}

export function getPrizeIcon(prizeType: string, className = 'w-12 h-12') {
    switch (prizeType) {
        case 'bolts':
            return <Zap className={className} />
        case 'lucky_crate':
            return <Gift className={className} />
        case 'wheel_recharge':
            return <RotateCcw className={className} />
        case 'two_x_token':
            return <Sparkles className={className} />
        case 'vps_days':
            return <Clock className={className} />
        case 'vps_voucher':
            return <Ticket className={className} />
        case 'site_slot':
            return <Globe className={className} />
        case 'vps_nano_pass':
            return <Crown className={className} />
        case 'badge_2027':
            return <Award className={className} />
        default:
            return <Gift className={className} />
    }
}

export const HolographicRewardCard: React.FC<HolographicRewardCardProps> = ({
    rarity,
    title,
    subtitle,
    prizeType,
    baseBolts = 0,
    finalBolts = 0,
    multiplierApplied = 1,
    bonusBolts = 0,
    tokenNotice,
    capNotice,
    badgeAwarded,
    isPreview = false,
    ctaLabel = 'Claim & Continue',
    onClose,
    onSecondaryAction,
    secondaryLabel,
}) => {
    const meta = RARITY_META[rarity]
    const isMythic = rarity === 'mythic'
    const isHigh = rarity === 'epic' || rarity === 'legendary' || isMythic

    const reduced = Boolean(useReducedMotion())
    const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 50 })

    const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const nx = (e.clientX - rect.left) / rect.width
        const ny = (e.clientY - rect.top) / rect.height
        setTilt({
            rx: (0.5 - ny) * 18,
            ry: (nx - 0.5) * 18,
            px: nx * 100,
            py: ny * 100,
        })
    }

    const handleLeave = () => setTilt({ rx: 0, ry: 0, px: 50, py: 50 })

    return (
        <div
            className='relative flex flex-col items-center justify-center'
            style={{ perspective: '1200px' }}
        >
            <motion.div
                onMouseMove={handleMove}
                onMouseLeave={handleLeave}
                initial={
                    reduced
                        ? { opacity: 0 }
                        : { scale: 0.78, rotateY: isHigh ? -150 : -22, y: 48, opacity: 0 }
                }
                animate={{
                    scale: 1,
                    rotateY: reduced ? 0 : tilt.ry,
                    rotateX: reduced ? 0 : tilt.rx,
                    y: 0,
                    opacity: 1,
                }}
                transition={{
                    type: 'spring',
                    stiffness: isMythic ? 240 : 290,
                    damping: isMythic ? 16 : 20,
                }}
                style={{
                    transformStyle: 'preserve-3d',
                    borderColor: meta.border,
                    boxShadow: `0 25px 70px -15px rgba(0,0,0,0.85), 0 0 ${isMythic ? '75px' : isHigh ? '45px' : '25px'} ${meta.glow}`,
                }}
                className='relative w-[340px] sm:w-[390px] rounded-3xl border-2 bg-[#0b0e17]/[0.95] backdrop-blur-2xl p-6 sm:p-7 overflow-hidden select-none'
            >
                {/* Dynamic specular holographic foil sheen tracking mouse */}
                <div
                    className='pointer-events-none absolute inset-0 transition-opacity duration-200'
                    style={{
                        background: isMythic
                            ? `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(255,255,255,0.34), rgba(251,191,36,0.2) 22%, rgba(244,63,94,0.16) 44%, transparent 72%)`
                            : isHigh
                                ? `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(255,255,255,0.25), ${meta.glow} 28%, transparent 70%)`
                                : `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(255,255,255,0.12), transparent 55%)`,
                        mixBlendMode: 'screen',
                    }}
                />

                {/* Prismatic animated rim shimmer for Mythic */}
                {isMythic && (
                    <motion.div
                        className='pointer-events-none absolute -inset-[2px] rounded-3xl opacity-55'
                        style={{
                            background: 'linear-gradient(125deg, #F43F5E, #FBBF24, #22D3EE, #A855F7, #F43F5E)',
                            backgroundSize: '300% 300%',
                            mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                            maskComposite: 'exclude',
                            WebkitMaskComposite: 'xor',
                            padding: '2px',
                        }}
                        animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
                        transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
                    />
                )}

                <div className='relative z-10 flex flex-col items-center text-center' style={{ transform: 'translateZ(26px)' }}>
                    {/* Header badges */}
                    <div className='flex items-center gap-2 mb-4'>
                        <motion.span
                            initial={{ scale: 2, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ delay: 0.16, type: 'spring', stiffness: 420, damping: 18 }}
                            className='px-3.5 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.18em] border'
                            style={{
                                color: meta.text,
                                backgroundColor: meta.bg,
                                borderColor: meta.border,
                                boxShadow: `0 0 20px ${meta.glow}`,
                            }}
                        >
                            {meta.label}
                        </motion.span>
                        {isPreview && (
                            <span className='px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/[0.15] text-amber-300 border border-amber-400/30'>
                                Preview
                            </span>
                        )}
                    </div>

                    {/* Floating 3D Reward Emblem */}
                    <motion.div
                        animate={{ y: [-5, 6, -5], rotateZ: isHigh ? [-2, 2, -2] : [0, 0, 0] }}
                        transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
                        className='relative w-28 h-28 rounded-2xl flex items-center justify-center mb-5 border'
                        style={{
                            background: `linear-gradient(145deg, ${meta.bg}, #0a0d16)`,
                            borderColor: meta.border,
                            color: meta.text,
                            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 0 38px ${meta.glow}`,
                        }}
                    >
                        {getPrizeIcon(prizeType, 'w-14 h-14 drop-shadow-[0_0_14px_currentColor]')}
                    </motion.div>

                    {/* Prize Title */}
                    <h3 className='text-2xl font-black tracking-tight text-white leading-tight font-sans'>
                        {title}
                    </h3>
                    {subtitle && (
                        <p className='text-xs text-slate-400 mt-1.5 font-sans'>{subtitle}</p>
                    )}

                    {/* Odometer BOLTs Payout */}
                    {finalBolts > 0 && (
                        <div className='mt-4 px-5 py-2.5 rounded-2xl bg-black/40 border border-white/10 flex flex-col items-center'>
                            <div className='flex items-baseline gap-1.5'>
                                <span className='text-sm font-bold text-slate-400'>+</span>
                                <span
                                    className='text-4xl font-black tracking-tight tabular-nums'
                                    style={{ color: isMythic ? '#FEF08A' : meta.text }}
                                >
                                    <NumberFlow value={Math.round(finalBolts)} />
                                </span>
                                <span className='text-xs font-extrabold uppercase tracking-widest text-amber-400 ml-1'>
                                    BOLTs
                                </span>
                            </div>
                            {(multiplierApplied > 1 || bonusBolts > 0) && (
                                <div className='text-[11px] font-bold text-cyan-300 mt-1'>
                                    Base {Math.round(baseBolts).toLocaleString()} + {Math.round(bonusBolts > 0 ? bonusBolts : finalBolts - baseBolts).toLocaleString()} ({multiplierApplied}× Boost!)
                                </div>
                            )}
                        </div>
                    )}

                    {/* Anti-overflow 2x Token Saved Notice */}
                    {(tokenNotice || capNotice) && (
                        <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                            className='mt-4 w-full rounded-xl bg-cyan-500/10 border border-cyan-400/[0.35] px-3.5 py-2.5 flex items-start gap-2.5 text-left'
                        >
                            <ShieldCheck className='w-4 h-4 text-cyan-300 shrink-0 mt-0.5' />
                            <p className='text-[11px] leading-relaxed font-medium text-cyan-100'>
                                {tokenNotice || capNotice}
                            </p>
                        </motion.div>
                    )}

                    {/* Day 11 Badge Bonus */}
                    {badgeAwarded && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.38 }}
                            className='mt-3 w-full rounded-xl bg-amber-500/[0.15] border border-amber-400/40 px-3.5 py-2 flex items-center justify-center gap-2'
                        >
                            <Award className='w-4 h-4 text-amber-300' />
                            <span className='text-[11px] font-extrabold text-amber-200 tracking-wide'>
                                Unlocked Badge: {badgeAwarded.label}
                            </span>
                        </motion.div>
                    )}

                    {/* Action buttons */}
                    <div className='mt-6 w-full flex flex-col sm:flex-row gap-2.5'>
                        <button
                            onClick={onClose}
                            className='flex-1 py-3 px-4 rounded-xl text-sm font-extrabold text-[#080c16] transition active:scale-95 cursor-pointer shadow-lg'
                            style={{
                                background: isMythic
                                    ? 'linear-gradient(135deg, #FDE047, #F59E0B, #F43F5E)'
                                    : isHigh
                                        ? `linear-gradient(135deg, #FFFFFF, ${meta.color})`
                                        : 'linear-gradient(135deg, #E2E8F0, #94A3B8)',
                            }}
                        >
                            {ctaLabel}
                        </button>
                        {onSecondaryAction && secondaryLabel && (
                            <button
                                onClick={onSecondaryAction}
                                className='py-3 px-4 rounded-xl text-xs font-bold text-slate-200 bg-white/5 hover:bg-white/10 border border-white/[0.15] transition active:scale-95 cursor-pointer'
                            >
                                {secondaryLabel}
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    )
}

export default HolographicRewardCard
