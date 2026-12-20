import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RARITY_META, RewardRarity, WheelSlice } from './types'
import { soundEngine } from './soundEngine'

export interface WheelCanvas3DHandle {
    spinToSlice: (sliceIndex: number, isBigWin: boolean) => Promise<void>
}

interface WheelCanvas3DProps {
    slices?: WheelSlice[] | null
    canSpin: boolean
    isSpinning: boolean
    twoXActive: boolean
    onSpinClick: () => void
    onSpinStateChange?: (spinning: boolean) => void
    onActiveSliceChange?: (slice: WheelSlice | null) => void
}

/**
 * Resilient canonical 12-slice fallback matching config/rewards.php.
 * Ensures the Daily Wheel ALWAYS renders visibly even if the status API
 * returns an empty/malformed slice list or is temporarily unreachable.
 */
export const DEFAULT_WHEEL_SLICES: WheelSlice[] = [
    { index: 0, key: 'bolts_8000', label: '8,000 BOLTs', short_label: '8K', type: 'bolts', rarity: 'mythic' },
    { index: 1, key: 'bolts_25', label: '25 BOLTs', short_label: '25', type: 'bolts', rarity: 'common' },
    { index: 2, key: 'bolts_150', label: '150 BOLTs', short_label: '150', type: 'bolts', rarity: 'uncommon' },
    { index: 3, key: 'two_x_token', label: '2× Spin', short_label: '2×', type: 'two_x_token', rarity: 'rare' },
    { index: 4, key: 'bolts_50', label: '50 BOLTs', short_label: '50', type: 'bolts', rarity: 'common' },
    { index: 5, key: 'vps_voucher_15', label: '-15% VPS', short_label: '-15%', type: 'vps_voucher', rarity: 'epic' },
    { index: 6, key: 'lucky_crate_small', label: 'Crate', short_label: '50-300', type: 'lucky_crate', rarity: 'uncommon' },
    { index: 7, key: 'bolts_1000', label: '1,000 BOLTs', short_label: '1K', type: 'bolts', rarity: 'legendary' },
    { index: 8, key: 'bolts_75', label: '75 BOLTs', short_label: '75', type: 'bolts', rarity: 'common' },
    { index: 9, key: 'wheel_recharge', label: 'Recharge', short_label: 'RESET', type: 'wheel_recharge', rarity: 'rare' },
    { index: 10, key: 'bolts_250', label: '250 BOLTs', short_label: '250', type: 'bolts', rarity: 'uncommon' },
    { index: 11, key: 'vps_days_3', label: '+3 Days', short_label: '+3D', type: 'vps_days', rarity: 'rare' },
]

function normalizeSlices(input?: WheelSlice[] | null): WheelSlice[] {
    if (!Array.isArray(input) || input.length === 0) {
        return DEFAULT_WHEEL_SLICES
    }
    const valid = input
        .filter((s): s is WheelSlice => Boolean(s && typeof s === 'object' && typeof s.key === 'string'))
        .map((s, idx) => ({
            index: typeof s.index === 'number' && Number.isFinite(s.index) ? s.index : idx,
            key: s.key,
            label: s.label || s.short_label || 'Prize',
            short_label: s.short_label || s.label || '?',
            type: s.type || 'bolts',
            rarity: (RARITY_META[s.rarity] ? s.rarity : 'common') as RewardRarity,
        }))
    return valid.length > 0 ? valid : DEFAULT_WHEEL_SLICES
}

function wedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
    const rad1 = (startDeg * Math.PI) / 180
    const rad2 = (endDeg * Math.PI) / 180
    const x1 = cx + r * Math.cos(rad1)
    const y1 = cy + r * Math.sin(rad1)
    const x2 = cx + r * Math.cos(rad2)
    const y2 = cy + r * Math.sin(rad2)
    const largeArc = endDeg - startDeg > 180 ? 1 : 0
    return `M ${cx} ${cy} L ${x1.toFixed(3)} ${y1.toFixed(3)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(3)} ${y2.toFixed(3)} Z`
}

function arcBandPath(cx: number, cy: number, rOuter: number, rInner: number, startDeg: number, endDeg: number): string {
    const rad1 = (startDeg * Math.PI) / 180
    const rad2 = (endDeg * Math.PI) / 180
    const ox1 = cx + rOuter * Math.cos(rad1)
    const oy1 = cy + rOuter * Math.sin(rad1)
    const ox2 = cx + rOuter * Math.cos(rad2)
    const oy2 = cy + rOuter * Math.sin(rad2)
    const ix2 = cx + rInner * Math.cos(rad2)
    const iy2 = cy + rInner * Math.sin(rad2)
    const ix1 = cx + rInner * Math.cos(rad1)
    const iy1 = cy + rInner * Math.sin(rad1)
    const largeArc = endDeg - startDeg > 180 ? 1 : 0
    return `M ${ox1.toFixed(3)} ${oy1.toFixed(3)} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${ox2.toFixed(3)} ${oy2.toFixed(3)} L ${ix2.toFixed(3)} ${iy2.toFixed(3)} A ${rInner} ${rInner} 0 ${largeArc} 0 ${ix1.toFixed(3)} ${iy1.toFixed(3)} Z`
}

function sliceFillFor(rarity: RewardRarity, idx: number): string {
    switch (rarity) {
        case 'mythic':
            return 'url(#vtxSliceMythic)'
        case 'legendary':
            return 'url(#vtxSliceLegendary)'
        case 'epic':
            return 'url(#vtxSliceEpic)'
        case 'rare':
            return 'url(#vtxSliceRare)'
        case 'uncommon':
            return 'url(#vtxSliceUncommon)'
        default:
            return idx % 2 === 0 ? 'url(#vtxSliceCommonA)' : 'url(#vtxSliceCommonB)'
    }
}

function sliceAccentBandColor(rarity: RewardRarity): string {
    switch (rarity) {
        case 'mythic':
            return '#FDE047'
        case 'legendary':
            return '#F59E0B'
        case 'epic':
            return '#C084FC'
        case 'rare':
            return '#22D3EE'
        case 'uncommon':
            return '#34D399'
        default:
            return '#64748B'
    }
}

export const WheelCanvas3D = React.forwardRef<WheelCanvas3DHandle, WheelCanvas3DProps>(
    ({ slices, canSpin, isSpinning, twoXActive, onSpinClick, onSpinStateChange, onActiveSliceChange }, ref) => {
        const prefersReducedMotion = useReducedMotion()
        const safeSlices = useMemo(() => normalizeSlices(slices), [slices])
        const sliceCount = safeSlices.length
        const sliceDeg = 360 / sliceCount

        const rotationRef = useRef<number>(0)
        const wheelDiscRef = useRef<HTMLDivElement | null>(null)
        const pointerRef = useRef<HTMLDivElement | null>(null)
        const rafRef = useRef<number | null>(null)
        const handoffTimerRef = useRef<number | null>(null)

        const [activeSlice, setActiveSlice] = useState<number | null>(null)
        const [nearMissPulse, setNearMissPulse] = useState(false)
        const [finalCrawl, setFinalCrawl] = useState(false)
        const [landingShockwave, setLandingShockwave] = useState<{ color: string; key: number } | null>(null)
        const [chaseIdx, setChaseIdx] = useState(0)

        // Subtle LED marquee chase loop around metallic bezel
        useEffect(() => {
            if (prefersReducedMotion && !isSpinning) return
            const id = window.setInterval(() => {
                setChaseIdx(prev => (prev + 1) % 24)
            }, isSpinning ? (finalCrawl ? 95 : 58) : 260)
            return () => window.clearInterval(id)
        }, [isSpinning, finalCrawl, prefersReducedMotion])

        useEffect(() => {
            return () => {
                if (rafRef.current) cancelAnimationFrame(rafRef.current)
                if (handoffTimerRef.current) window.clearTimeout(handoffTimerRef.current)
            }
        }, [])

        useImperativeHandle(
            ref,
            () => ({
                spinToSlice(sliceIndex: number, isBigWin: boolean): Promise<void> {
                    return new Promise(resolve => {
                        if (rafRef.current) cancelAnimationFrame(rafRef.current)
                        if (handoffTimerRef.current) window.clearTimeout(handoffTimerRef.current)

                        const clampedIdx = ((Math.round(sliceIndex) % sliceCount) + sliceCount) % sliceCount
                        const targetSlice = safeSlices[clampedIdx] ?? safeSlices[0]

                        onSpinStateChange?.(true)
                        setActiveSlice(null)
                        onActiveSliceChange?.(null)
                        setNearMissPulse(false)
                        setFinalCrawl(false)
                        setLandingShockwave(null)
                        soundEngine.playSpinWhoosh()

                        const startRot = rotationRef.current
                        const currentMod = ((startRot % 360) + 360) % 360

                        // Slice i is centered at i * sliceDeg when rot = 0.
                        // Pointer sits at 0deg (3 o'clock). Target rotation puts slice i at 0deg.
                        const targetMod = (360 - clampedIdx * sliceDeg) % 360
                        let delta = targetMod - currentMod
                        if (delta < 0) delta += 360

                        // Keep landing safely inside the winning wedge center (+/- 18% of slice width)
                        const maxJitter = sliceDeg * 0.18
                        const jitter = prefersReducedMotion ? 0 : (Math.random() - 0.5) * 2 * maxJitter
                        const fullTurns = prefersReducedMotion ? 2 : isBigWin ? 7 : 6
                        const totalDelta = fullTurns * 360 + delta + jitter

                        const durationMs = prefersReducedMotion ? 1100 : isBigWin ? 6400 : 5300
                        const t0 = performance.now()
                        let lastNow = t0
                        let lastPegIndex = Math.floor((startRot + sliceDeg / 2) / sliceDeg)
                        let nearMissFired = false
                        let flapAngle = 0
                        let flapVel = 0

                        const frame = (now: number) => {
                            const dt = Math.min(0.032, Math.max(0.004, (now - lastNow) / 1000))
                            lastNow = now

                            const rawT = Math.min(1, (now - t0) / durationMs)
                            // Quintic-like casino deceleration curve: explosive launch, hypnotic suspenseful crawl
                            const power = prefersReducedMotion ? 3.0 : isBigWin ? 4.45 : 4.05
                            const eased = 1 - Math.pow(1 - rawT, power)
                            const rot = startRot + totalDelta * eased
                            const prevRot = rotationRef.current
                            rotationRef.current = rot

                            if (wheelDiscRef.current) {
                                wheelDiscRef.current.style.transform = `rotate3d(0, 0, 1, ${rot.toFixed(3)}deg)`
                            }

                            const degPerSec = Math.abs(rot - prevRot) / dt
                            const speedRatio = Math.min(1, degPerSec / 1100)

                            if (!prefersReducedMotion && rawT > 0.76 && rawT < 0.995) {
                                setFinalCrawl(true)
                            }

                            // Detect machined divider peg passing under 3 o'clock pointer
                            const pegIndex = Math.floor((rot + sliceDeg / 2) / sliceDeg)
                            if (pegIndex !== lastPegIndex) {
                                lastPegIndex = pegIndex
                                // Weighty mechanical flapper impulse: harder snap at high speed, deep bend on slow crawl
                                const kickDeg = rawT > 0.8 ? 22 : 12 + speedRatio * 18
                                flapAngle = Math.max(-38, flapAngle - kickDeg)
                                flapVel = -(340 + speedRatio * 560)

                                soundEngine.playTick(speedRatio)
                                if (rawT > 0.62) {
                                    soundEngine.vibrate(14)
                                }

                                const norm = ((rot % 360) + 360) % 360
                                const idxUnder = Math.round(((360 - norm) % 360) / sliceDeg) % sliceCount
                                setActiveSlice(idxUnder)
                                const underSlice = safeSlices[idxUnder] ?? null
                                onActiveSliceChange?.(underSlice)

                                if (
                                    !prefersReducedMotion &&
                                    rawT > 0.7 &&
                                    rawT < 0.96 &&
                                    underSlice &&
                                    (underSlice.rarity === 'mythic' || underSlice.rarity === 'legendary')
                                ) {
                                    setNearMissPulse(true)
                                    if (!nearMissFired) {
                                        nearMissFired = true
                                        soundEngine.playNearMiss()
                                    }
                                } else if (rawT > 0.84 && underSlice?.rarity !== 'mythic') {
                                    setNearMissPulse(false)
                                }
                            }

                            // Frame-rate independent spring-damper for the mechanical flapper blade
                            const stiffness = 360
                            const damping = 17
                            flapVel += (-stiffness * flapAngle - damping * flapVel) * dt
                            flapAngle += flapVel * dt
                            if (Math.abs(flapAngle) < 0.05 && Math.abs(flapVel) < 0.5) {
                                flapAngle = 0
                                flapVel = 0
                            }

                            if (pointerRef.current) {
                                pointerRef.current.style.transform = `translateY(-50%) rotate(${flapAngle.toFixed(2)}deg)`
                            }

                            if (rawT < 1) {
                                rafRef.current = requestAnimationFrame(frame)
                            } else {
                                if (pointerRef.current) {
                                    pointerRef.current.style.transform = 'translateY(-50%) rotate(0deg)'
                                }
                                setActiveSlice(clampedIdx)
                                onActiveSliceChange?.(targetSlice)
                                setNearMissPulse(false)
                                setFinalCrawl(false)

                                const winColor = RARITY_META[targetSlice.rarity]?.color ?? '#F59E0B'
                                setLandingShockwave({ color: winColor, key: Date.now() })

                                // Brief lock-in beat so the winning wedge & shockwave register cleanly before showcase reveal
                                const handoffDelay = prefersReducedMotion ? 120 : 380
                                handoffTimerRef.current = window.setTimeout(() => {
                                    onSpinStateChange?.(false)
                                    resolve()
                                }, handoffDelay)
                            }
                        }

                        rafRef.current = requestAnimationFrame(frame)
                    })
                },
            }),
            [safeSlices, sliceCount, sliceDeg, onSpinStateChange, onActiveSliceChange, prefersReducedMotion]
        )

        const ledDots = useMemo(() => {
            return Array.from({ length: 24 }).map((_, i) => {
                const angle = (i * 360) / 24
                const rad = (angle * Math.PI) / 180
                const x = 200 + 189.5 * Math.cos(rad)
                const y = 200 + 189.5 * Math.sin(rad)
                const isCardinal = i % 6 === 0
                const isLit = nearMissPulse
                    ? true
                    : isSpinning
                        ? (i + chaseIdx) % 3 === 0 || (finalCrawl && (i === 0 || i === 1 || i === 23))
                        : i % 2 === chaseIdx % 2
                const dotColor = nearMissPulse
                    ? '#F43F5E'
                    : isLit
                        ? isCardinal
                            ? '#FDE68A'
                            : twoXActive
                                ? '#38BDF8'
                                : '#F5C451'
                        : '#263042'
                return { x, y, dotColor, isLit, isCardinal }
            })
        }, [chaseIdx, isSpinning, finalCrawl, nearMissPulse, twoXActive])

        const activeSliceObj = activeSlice !== null ? safeSlices[activeSlice] : null
        const activeColor = activeSliceObj ? RARITY_META[activeSliceObj.rarity]?.color ?? '#F59E0B' : '#F59E0B'

        return (
            <div
                className='relative flex items-center justify-center py-5 sm:py-6 select-none w-full'
                style={{ perspective: '1100px' }}
            >
                {/* Grounded studio aura & floor shadow — kept OUTSIDE tilted wheel plane to prevent Chromium preserve-3d SVG culling */}
                <motion.div
                    aria-hidden='true'
                    className='pointer-events-none absolute w-[340px] h-[340px] sm:w-[450px] sm:h-[450px] rounded-full blur-3xl z-0'
                    animate={
                        prefersReducedMotion
                            ? { opacity: 0.28 }
                            : {
                                  opacity: nearMissPulse
                                      ? [0.68, 0.95, 0.68]
                                      : finalCrawl
                                          ? [0.48, 0.78, 0.48]
                                          : isSpinning
                                              ? [0.32, 0.52, 0.32]
                                              : [0.22, 0.34, 0.22],
                                  scale: nearMissPulse ? [1.02, 1.1, 1.02] : finalCrawl ? [1.01, 1.06, 1.01] : [1, 1.03, 1],
                              }
                    }
                    transition={{ repeat: Infinity, duration: nearMissPulse ? 0.35 : finalCrawl ? 0.5 : 3.2, ease: 'easeInOut' }}
                    style={{
                        background: nearMissPulse
                            ? 'radial-gradient(circle, rgba(244,63,94,0.58) 0%, rgba(251,191,36,0.34) 45%, transparent 72%)'
                            : finalCrawl
                                ? 'radial-gradient(circle, rgba(245,180,65,0.48) 0%, rgba(56,189,248,0.26) 50%, transparent 72%)'
                                : twoXActive
                                    ? 'radial-gradient(circle, rgba(34,211,238,0.4) 0%, rgba(99,102,241,0.24) 52%, transparent 72%)'
                                    : 'radial-gradient(circle, rgba(234,179,8,0.26) 0%, rgba(124,58,237,0.18) 52%, transparent 72%)',
                    }}
                />
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute w-[285px] h-[285px] sm:w-[375px] sm:h-[375px] rounded-full z-0'
                    style={{
                        transform: 'translateY(22px) scaleY(0.94)',
                        background: 'radial-gradient(circle, rgba(0,0,0,0.92) 48%, rgba(0,0,0,0.45) 72%, transparent 100%)',
                        filter: 'blur(18px)',
                    }}
                />

                {/* Silky radial shockwave handoff ring on landing */}
                <AnimatePresence>
                    {landingShockwave && !prefersReducedMotion && (
                        <motion.div
                            key={landingShockwave.key}
                            aria-hidden='true'
                            className='pointer-events-none absolute z-30 rounded-full w-[320px] h-[320px] sm:w-[420px] sm:h-[420px]'
                            initial={{ scale: 0.72, opacity: 0.92 }}
                            animate={{ scale: 1.42, opacity: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
                            style={{
                                border: `2.5px solid ${landingShockwave.color}`,
                                boxShadow: `0 0 38px ${landingShockwave.color}, inset 0 0 24px ${landingShockwave.color}`,
                            }}
                        />
                    )}
                </AnimatePresence>

                {/* Main Luxury Wheel Assembly (explicit dimensions, zero preserve-3d Z-fighting) */}
                <motion.div
                    className='relative z-10 w-[316px] h-[316px] sm:w-[420px] sm:h-[420px] shrink-0 rounded-full'
                    animate={
                        prefersReducedMotion
                            ? { scale: 1 }
                            : {
                                  rotateX: isSpinning ? (finalCrawl ? 1.5 : 3) : 6.5,
                                  scale: nearMissPulse ? 1.022 : finalCrawl ? 1.012 : 1,
                              }
                    }
                    transition={{ type: 'spring', stiffness: 170, damping: 24 }}
                    style={{
                        boxShadow: nearMissPulse
                            ? '0 26px 60px rgba(0,0,0,0.88), 0 0 42px rgba(244,63,94,0.38)'
                            : '0 28px 64px rgba(0,0,0,0.86), 0 4px 16px rgba(0,0,0,0.65)',
                    }}
                >
                    {/* Final-crawl pointer spotlight bloom at 3 o'clock */}
                    <AnimatePresence>
                        {(finalCrawl || nearMissPulse) && (
                            <motion.div
                                aria-hidden='true'
                                initial={{ opacity: 0, scale: 0.85 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                                className='pointer-events-none absolute -right-5 top-1/2 -translate-y-1/2 w-32 h-28 rounded-full blur-2xl z-20'
                                style={{
                                    background: nearMissPulse
                                        ? 'radial-gradient(circle, rgba(244,63,94,0.78), rgba(251,191,36,0.32) 55%, transparent 74%)'
                                        : 'radial-gradient(circle, rgba(251,191,36,0.62), rgba(56,189,248,0.2) 55%, transparent 74%)',
                                }}
                            />
                        )}
                    </AnimatePresence>

                    {/* Layer 1A: Static Outer Machined Metallic Bezel & Recessed Marquee Ring */}
                    <svg
                        viewBox='0 0 400 400'
                        width='100%'
                        height='100%'
                        className='absolute inset-0 block w-full h-full z-[1]'
                        aria-hidden='true'
                    >
                        <defs>
                            <linearGradient id='vtxOuterGoldRim' x1='15%' y1='0%' x2='85%' y2='100%'>
                                <stop offset='0%' stopColor='#F8DF9D' />
                                <stop offset='28%' stopColor='#C6963D' />
                                <stop offset='54%' stopColor='#6F4F19' />
                                <stop offset='78%' stopColor='#E5BE66' />
                                <stop offset='100%' stopColor='#8D6420' />
                            </linearGradient>
                            <radialGradient id='vtxGunmetalBezel' cx='38%' cy='24%' r='76%'>
                                <stop offset='0%' stopColor='#262F44' />
                                <stop offset='48%' stopColor='#121826' />
                                <stop offset='88%' stopColor='#090D16' />
                                <stop offset='100%' stopColor='#05070D' />
                            </radialGradient>
                            <linearGradient id='vtxInnerChampagneLip' x1='0%' y1='0%' x2='100%' y2='100%'>
                                <stop offset='0%' stopColor='#FDE68A' stopOpacity='0.95' />
                                <stop offset='45%' stopColor='#9A6F27' stopOpacity='0.8' />
                                <stop offset='100%' stopColor='#E7C472' stopOpacity='0.95' />
                            </linearGradient>
                        </defs>

                        {/* Machined outer champagne-gold lip */}
                        <circle cx='200' cy='200' r='199' fill='url(#vtxOuterGoldRim)' />
                        {/* Brushed gunmetal-obsidian main casing */}
                        <circle
                            cx='200'
                            cy='200'
                            r='196.2'
                            fill='url(#vtxGunmetalBezel)'
                            stroke={nearMissPulse ? '#F43F5E' : 'rgba(255,255,255,0.12)'}
                            strokeWidth='1.2'
                        />
                        {/* Recessed dark marquee channel */}
                        <circle cx='200' cy='200' r='193.5' fill='none' stroke='#04060c' strokeWidth='8.5' opacity='0.78' />
                        {/* Subtle outer metallic specular arc */}
                        <path
                            d='M 48 112 A 178 178 0 0 1 335 90'
                            fill='none'
                            stroke='rgba(255,255,255,0.14)'
                            strokeWidth='1.25'
                            strokeLinecap='round'
                        />
                        {/* Inner gold collar surrounding wheel disc */}
                        <circle cx='200' cy='200' r='181.2' fill='#05070e' stroke='url(#vtxInnerChampagneLip)' strokeWidth='2.4' />

                        {/* 24 Precision Recessed Marquee Bulbs */}
                        {ledDots.map((d, idx) => (
                            <g key={idx}>
                                <circle cx={d.x} cy={d.y} r={d.isCardinal ? 4.4 : 3.5} fill='#05070d' stroke='#2b354a' strokeWidth='0.7' />
                                <circle
                                    cx={d.x}
                                    cy={d.y}
                                    r={d.isLit ? (d.isCardinal ? 3.1 : 2.5) : 1.9}
                                    fill={d.dotColor}
                                    opacity={d.isLit ? 1 : 0.65}
                                />
                                {d.isLit && (
                                    <circle cx={d.x - 0.7} cy={d.y - 0.7} r='0.9' fill='#FFFFFF' opacity='0.85' />
                                )}
                            </g>
                        ))}
                    </svg>

                    {/* Layer 1B: Dedicated GPU-Composited Rotating Wheel Disc */}
                    <div
                        ref={wheelDiscRef}
                        className='absolute inset-0 z-[2] will-change-transform'
                        style={{ transformOrigin: '50% 50%', transform: 'rotate3d(0, 0, 1, 0deg)' }}
                    >
                        <svg viewBox='0 0 400 400' width='100%' height='100%' className='block w-full h-full'>
                            <defs>
                                <radialGradient id='vtxSliceMythic' cx='50%' cy='50%' r='52%'>
                                    <stop offset='15%' stopColor='#7F1D1D' />
                                    <stop offset='54%' stopColor='#E11D48' />
                                    <stop offset='84%' stopColor='#F59E0B' />
                                    <stop offset='100%' stopColor='#FDE047' />
                                </radialGradient>
                                <radialGradient id='vtxSliceLegendary' cx='50%' cy='50%' r='52%'>
                                    <stop offset='15%' stopColor='#3B1704' />
                                    <stop offset='64%' stopColor='#9A4A0B' />
                                    <stop offset='100%' stopColor='#E29B1A' />
                                </radialGradient>
                                <radialGradient id='vtxSliceEpic' cx='50%' cy='50%' r='52%'>
                                    <stop offset='15%' stopColor='#1B0B31' />
                                    <stop offset='66%' stopColor='#3B1A6B' />
                                    <stop offset='100%' stopColor='#6D28D9' />
                                </radialGradient>
                                <radialGradient id='vtxSliceRare' cx='50%' cy='50%' r='52%'>
                                    <stop offset='15%' stopColor='#081A28' />
                                    <stop offset='68%' stopColor='#0F3650' />
                                    <stop offset='100%' stopColor='#155E75' />
                                </radialGradient>
                                <radialGradient id='vtxSliceUncommon' cx='50%' cy='50%' r='52%'>
                                    <stop offset='15%' stopColor='#071E1A' />
                                    <stop offset='68%' stopColor='#0E3E34' />
                                    <stop offset='100%' stopColor='#116350' />
                                </radialGradient>
                                <radialGradient id='vtxSliceCommonA' cx='50%' cy='50%' r='52%'>
                                    <stop offset='15%' stopColor='#101522' />
                                    <stop offset='72%' stopColor='#1B2336' />
                                    <stop offset='100%' stopColor='#252F47' />
                                </radialGradient>
                                <radialGradient id='vtxSliceCommonB' cx='50%' cy='50%' r='52%'>
                                    <stop offset='15%' stopColor='#0B0F1A' />
                                    <stop offset='72%' stopColor='#141B2B' />
                                    <stop offset='100%' stopColor='#1C253A' />
                                </radialGradient>
                                <radialGradient id='vtxPegMetal' cx='32%' cy='28%' r='70%'>
                                    <stop offset='0%' stopColor='#FFFFFF' />
                                    <stop offset='38%' stopColor='#E2E8F0' />
                                    <stop offset='78%' stopColor='#64748B' />
                                    <stop offset='100%' stopColor='#1E293B' />
                                </radialGradient>
                            </defs>

                            {safeSlices.map((slice, idx) => {
                                const startDeg = idx * sliceDeg - sliceDeg / 2
                                const endDeg = startDeg + sliceDeg
                                const midDeg = idx * sliceDeg
                                const meta = RARITY_META[slice.rarity] ?? RARITY_META.common
                                const isMythic = slice.rarity === 'mythic'
                                const isLegend = slice.rarity === 'legendary'
                                const isActive = activeSlice === idx

                                const pegRad = (startDeg * Math.PI) / 180
                                const px = 200 + 172.5 * Math.cos(pegRad)
                                const py = 200 + 172.5 * Math.sin(pegRad)

                                const labelLen = slice.short_label.length
                                const fontSize = isMythic ? 17.5 : isLegend ? 15 : labelLen >= 5 ? 11.2 : 13.5

                                return (
                                    <g key={`${slice.key}-${idx}`}>
                                        {/* Base luxury enamel wedge */}
                                        <path
                                            d={wedgePath(200, 200, 178.5, startDeg, endDeg)}
                                            fill={sliceFillFor(slice.rarity, idx)}
                                            stroke={isActive ? '#FFFFFF' : isMythic ? '#FEF08A' : 'rgba(255,255,255,0.11)'}
                                            strokeWidth={isActive ? 2.4 : isMythic ? 1.6 : 0.9}
                                        />

                                        {/* Crisp outer rarity inlay arc */}
                                        <path
                                            d={arcBandPath(200, 200, 177.2, 172.4, startDeg + 1.1, endDeg - 1.1)}
                                            fill={sliceAccentBandColor(slice.rarity)}
                                            opacity={isMythic || isLegend ? 0.95 : isActive ? 0.95 : 0.68}
                                        />

                                        {/* Active highlight sheen on winning/current slice */}
                                        {isActive && (
                                            <path
                                                d={wedgePath(200, 200, 177.5, startDeg + 0.5, endDeg - 0.5)}
                                                fill='rgba(255,255,255,0.14)'
                                                pointerEvents='none'
                                            />
                                        )}

                                        {/* Radial Typography & Drawn Vector Tier Jewel */}
                                        <g transform={`translate(200, 200) rotate(${midDeg})`}>
                                            <text
                                                x='115'
                                                y='0.5'
                                                textAnchor='middle'
                                                dominantBaseline='central'
                                                fill={isMythic ? '#090D16' : isLegend ? '#FFFBEB' : '#F8FAFC'}
                                                stroke={isMythic ? 'none' : 'rgba(4,6,13,0.72)'}
                                                strokeWidth={isMythic ? 0 : 2.6}
                                                paintOrder='stroke'
                                                fontSize={fontSize}
                                                fontWeight='800'
                                                letterSpacing={labelLen >= 5 ? '0.01em' : '0.04em'}
                                                style={{
                                                    fontFamily: '"Geist", "DM Sans", ui-sans-serif, system-ui, sans-serif',
                                                    fontVariantNumeric: 'tabular-nums',
                                                }}
                                            >
                                                {slice.short_label}
                                            </text>

                                            {/* Drawn SVG rarity jewel (no Unicode glyphs) */}
                                            {isMythic ? (
                                                <path
                                                    d='M 157 -6 L 158.9 -1.9 L 163.2 0 L 158.9 1.9 L 157 6 L 155.1 1.9 L 150.8 0 L 155.1 -1.9 Z'
                                                    fill='#090D16'
                                                />
                                            ) : isLegend ? (
                                                <polygon
                                                    points='157,-5 162,0 157,5 152,0'
                                                    fill='#FEF08A'
                                                    stroke='#451A03'
                                                    strokeWidth='0.8'
                                                />
                                            ) : (
                                                <circle
                                                    cx='157'
                                                    cy='0'
                                                    r={slice.rarity === 'epic' ? 3.2 : 2.5}
                                                    fill={meta.color}
                                                    stroke='rgba(8,12,22,0.7)'
                                                    strokeWidth='0.8'
                                                />
                                            )}
                                        </g>

                                        {/* Machined 3D metallic divider pin */}
                                        <circle cx={px + 0.8} cy={py + 1.1} r='4.3' fill='rgba(0,0,0,0.65)' />
                                        <circle cx={px} cy={py} r='3.8' fill='url(#vtxPegMetal)' stroke='#090d16' strokeWidth='1.1' />
                                    </g>
                                )
                            })}
                        </svg>
                    </div>

                    {/* Layer 1C: Static Satin Glass Lens, Hub Shadow & 3 o'clock Lock-In Spotlight */}
                    <svg
                        viewBox='0 0 400 400'
                        width='100%'
                        height='100%'
                        className='pointer-events-none absolute inset-0 block w-full h-full z-[3]'
                        aria-hidden='true'
                    >
                        <defs>
                            <radialGradient id='vtxInnerDepthVignette' cx='50%' cy='50%' r='50%'>
                                <stop offset='26%' stopColor='rgba(0,0,0,0.48)' />
                                <stop offset='40%' stopColor='rgba(0,0,0,0)' />
                                <stop offset='88%' stopColor='rgba(0,0,0,0)' />
                                <stop offset='100%' stopColor='rgba(0,0,0,0.42)' />
                            </radialGradient>
                            <linearGradient id='vtxStudioGlassSheen' x1='20%' y1='0%' x2='68%' y2='62%'>
                                <stop offset='0%' stopColor='#FFFFFF' stopOpacity='0.14' />
                                <stop offset='38%' stopColor='#FFFFFF' stopOpacity='0.03' />
                                <stop offset='100%' stopColor='#FFFFFF' stopOpacity='0' />
                            </linearGradient>
                            <radialGradient id='vtxPointerZoneGlow' cx='100%' cy='50%' r='42%'>
                                <stop offset='0%' stopColor={nearMissPulse ? '#F43F5E' : activeColor} stopOpacity='0.34' />
                                <stop offset='100%' stopColor={nearMissPulse ? '#F43F5E' : activeColor} stopOpacity='0' />
                            </radialGradient>
                        </defs>

                        {/* Inner hub recess + rim vignette */}
                        <circle cx='200' cy='200' r='178.5' fill='url(#vtxInnerDepthVignette)' />
                        {/* Upper-hemisphere studio crystal sheen */}
                        <path d='M 44 128 A 174 174 0 0 1 356 128 Q 200 176 44 128 Z' fill='url(#vtxStudioGlassSheen)' />
                        {/* Subtle 3 o'clock landing spotlight */}
                        {(finalCrawl || landingShockwave !== null) && (
                            <path d={wedgePath(200, 200, 178, -16, 16)} fill='url(#vtxPointerZoneGlow)' />
                        )}
                    </svg>

                    {/* Layer 1D: Center Tactile Machined SPIN Medallion (Static centering wrapper prevents Framer scale drift) */}
                    <div className='pointer-events-none absolute inset-0 z-20 flex items-center justify-center'>
                        <div className='rounded-full p-[5px] bg-gradient-to-b from-[#475569] via-[#1e293b] to-[#070a12] shadow-[0_12px_32px_rgba(0,0,0,0.9)]'>
                            <motion.button
                                type='button'
                                onClick={onSpinClick}
                                disabled={!canSpin || isSpinning}
                                aria-label={isSpinning ? 'Wheel spinning' : canSpin ? 'Spin the Daily Wheel' : 'Daily Wheel on cooldown'}
                                whileHover={canSpin && !isSpinning && !prefersReducedMotion ? { scale: 1.05 } : undefined}
                                whileTap={canSpin && !isSpinning && !prefersReducedMotion ? { scale: 0.94 } : undefined}
                                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                className='pointer-events-auto relative w-[86px] h-[86px] sm:w-[106px] sm:h-[106px] rounded-full flex flex-col items-center justify-center border border-white/20 cursor-pointer disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080c16] transition-[box-shadow,filter] duration-200'
                                style={{
                                    background: isSpinning
                                        ? 'radial-gradient(circle at 32% 24%, #334155 0%, #141b2c 58%, #070a12 100%)'
                                        : canSpin
                                            ? twoXActive
                                                ? 'radial-gradient(circle at 32% 22%, #67E8F9 0%, #0284C7 44%, #312E81 100%)'
                                                : 'radial-gradient(circle at 32% 22%, #FEF08A 0%, #EAB308 46%, #854D0E 100%)'
                                            : 'radial-gradient(circle at 32% 24%, #1e293b 0%, #0f172a 60%, #070a12 100%)',
                                    boxShadow: isSpinning
                                        ? 'inset 0 2px 6px rgba(255,255,255,0.12), inset 0 -4px 10px rgba(0,0,0,0.75)'
                                        : canSpin
                                            ? twoXActive
                                                ? 'inset 0 2px 8px rgba(255,255,255,0.5), inset 0 -4px 12px rgba(15,23,42,0.65), 0 0 26px rgba(34,211,238,0.45)'
                                                : 'inset 0 2px 8px rgba(255,255,255,0.65), inset 0 -4px 12px rgba(69,26,3,0.6), 0 0 26px rgba(245,158,11,0.38)'
                                            : 'inset 0 2px 4px rgba(255,255,255,0.08), inset 0 -4px 10px rgba(0,0,0,0.8)',
                                }}
                            >
                                {/* Inner machined hairline ring */}
                                <span
                                    aria-hidden='true'
                                    className='pointer-events-none absolute inset-[5px] rounded-full border border-white/25'
                                />
                                <span
                                    className={`relative z-10 text-sm sm:text-base font-black tracking-[0.2em] ${
                                        isSpinning
                                            ? 'text-slate-300'
                                            : canSpin
                                                ? twoXActive
                                                    ? 'text-white'
                                                    : 'text-[#080c16]'
                                                : 'text-slate-400'
                                    }`}
                                >
                                    {isSpinning ? 'LIVE' : 'SPIN'}
                                </span>
                                {twoXActive && !isSpinning && (
                                    <span className='relative z-10 text-[9px] font-black uppercase tracking-[0.16em] text-cyan-100 mt-0.5'>
                                        2× BOOST
                                    </span>
                                )}
                                {!canSpin && !isSpinning && (
                                    <span className='relative z-10 text-[8.5px] font-bold uppercase tracking-[0.14em] text-slate-500 mt-0.5'>
                                        LOCKED
                                    </span>
                                )}
                            </motion.button>
                        </div>
                    </div>

                    {/* Layer 1E: Sculpted Mechanical Casino Flapper Pointer at 3 o'clock (0deg) */}
                    <div
                        ref={pointerRef}
                        aria-hidden='true'
                        className='pointer-events-none absolute -right-[22px] sm:-right-[26px] top-1/2 z-30'
                        style={{
                            transform: 'translateY(-50%) rotate(0deg)',
                            transformOrigin: '80% 50%',
                        }}
                    >
                        <svg
                            width='52'
                            height='38'
                            viewBox='0 0 52 38'
                            className='block overflow-visible'
                            style={{
                                filter: nearMissPulse
                                    ? 'drop-shadow(0 0 12px rgba(244,63,94,0.9)) drop-shadow(0 4px 10px rgba(0,0,0,0.8))'
                                    : 'drop-shadow(0 4px 10px rgba(0,0,0,0.85))',
                            }}
                        >
                            <defs>
                                <linearGradient id='vtxPointerBladeTop' x1='0%' y1='0%' x2='100%' y2='100%'>
                                    <stop offset='0%' stopColor={nearMissPulse ? '#FDA4AF' : '#FFFBEB'} />
                                    <stop offset='55%' stopColor={nearMissPulse ? '#F43F5E' : '#F5D07A'} />
                                    <stop offset='100%' stopColor={nearMissPulse ? '#9F1239' : '#B47B22'} />
                                </linearGradient>
                                <linearGradient id='vtxPointerBladeBot' x1='0%' y1='100%' x2='100%' y2='0%'>
                                    <stop offset='0%' stopColor={nearMissPulse ? '#BE123C' : '#A16207'} />
                                    <stop offset='100%' stopColor={nearMissPulse ? '#4C0519' : '#451A03'} />
                                </linearGradient>
                                <radialGradient id='vtxPointerBoss' cx='35%' cy='30%' r='70%'>
                                    <stop offset='0%' stopColor='#F8FAFC' />
                                    <stop offset='45%' stopColor='#94A3B8' />
                                    <stop offset='100%' stopColor='#0F172A' />
                                </radialGradient>
                            </defs>
                            {/* Faceted upper blade */}
                            <polygon points='2,19 39,6 42,19' fill='url(#vtxPointerBladeTop)' />
                            {/* Faceted lower blade */}
                            <polygon points='2,19 42,19 39,32' fill='url(#vtxPointerBladeBot)' />
                            {/* Blade outline & center bevel spine */}
                            <polygon
                                points='2,19 39,6 42,19 39,32'
                                fill='none'
                                stroke='rgba(255,255,255,0.45)'
                                strokeWidth='0.9'
                                strokeLinejoin='round'
                            />
                            <line x1='4' y1='19' x2='36' y2='19' stroke='rgba(255,255,255,0.65)' strokeWidth='0.9' />
                            {/* Pivot mounting boss */}
                            <circle cx='40' cy='19' r='8.5' fill='#090D16' stroke='#E5BE66' strokeWidth='1.6' />
                            <circle cx='40' cy='19' r='4.6' fill='url(#vtxPointerBoss)' />
                        </svg>
                    </div>
                </motion.div>
            </div>
        )
    }
)

WheelCanvas3D.displayName = 'WheelCanvas3D'
export default WheelCanvas3D
