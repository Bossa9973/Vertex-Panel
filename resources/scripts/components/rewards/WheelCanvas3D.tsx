import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Lock } from 'lucide-react'
import { RARITY_META, RewardRarity, WheelSlice } from './types'
import { soundEngine } from './soundEngine'

export interface WheelCanvas3DHandle {
    spinToSlice: (sliceIndex: number, isBigWin: boolean) => Promise<void>
}

interface WheelCanvas3DProps {
    slices?: WheelSlice[] | null
    canSpin: boolean
    isSpinning: boolean
    isOffline?: boolean
    twoXActive: boolean
    onSpinClick: () => void
    onSpinStateChange?: (spinning: boolean) => void
    onActiveSliceChange?: (slice: WheelSlice | null) => void
}

/**
 * Resilient canonical 12-slice fallback matching config/rewards.php.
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

function getRarityGemColor(rarity: RewardRarity): string {
    switch (rarity) {
        case 'mythic':
            return '#090D16'
        case 'legendary':
            return '#E5BE66'
        case 'epic':
            return '#A855F7'
        case 'rare':
            return '#38BDF8'
        case 'uncommon':
            return '#34D399'
        default:
            return '#64748B'
    }
}

export const WheelCanvas3D = React.forwardRef<WheelCanvas3DHandle, WheelCanvas3DProps>(
    ({ slices, canSpin, isSpinning, isOffline = false, twoXActive, onSpinClick, onSpinStateChange, onActiveSliceChange }, ref) => {
        const prefersReducedMotion = Boolean(useReducedMotion())
        const safeSlices = useMemo(() => normalizeSlices(slices), [slices])
        const sliceCount = safeSlices.length
        const sliceDeg = 360 / sliceCount

        const rotationRef = useRef<number>(0)
        const wheelDiscRef = useRef<HTMLDivElement | null>(null)
        const pointerRef = useRef<HTMLDivElement | null>(null)
        const rafRef = useRef<number | null>(null)
        const handoffTimerRef = useRef<number | null>(null)

        const [activeSlice, setActiveSlice] = useState<number | null>(null)
        const [winSlice, setWinSlice] = useState<number | null>(null)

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

                        setWinSlice(null)
                        setActiveSlice(null)
                        onActiveSliceChange?.(null)

                        const startRot = rotationRef.current
                        const currentMod = ((startRot % 360) + 360) % 360

                        // Slice i is centered at (i * sliceDeg - 90)deg when rot = 0 (index 0 at 12 o'clock).
                        // Target rotation puts slice i cleanly under the top (12 o'clock) pointer.
                        const targetMod = (360 - clampedIdx * sliceDeg) % 360
                        let delta = targetMod - currentMod
                        if (delta < 0) delta += 360

                        // Instant settle when prefers-reduced-motion is active (no spin animation)
                        if (prefersReducedMotion) {
                            const finalRot = startRot + delta
                            rotationRef.current = finalRot
                            if (wheelDiscRef.current) {
                                wheelDiscRef.current.style.transform = `rotate3d(0, 0, 1, ${finalRot.toFixed(3)}deg)`
                            }
                            setActiveSlice(clampedIdx)
                            setWinSlice(clampedIdx)
                            onActiveSliceChange?.(targetSlice)
                            onSpinStateChange?.(false)
                            resolve()
                            return
                        }

                        onSpinStateChange?.(true)
                        soundEngine.playSpinWhoosh()

                        const maxJitter = sliceDeg * 0.14
                        const jitter = (Math.random() - 0.5) * 2 * maxJitter
                        const fullTurns = isBigWin ? 7 : 6
                        const totalDelta = fullTurns * 360 + delta + jitter
                        const overshootDeg = 2.6

                        const durationMs = isBigWin ? 6400 : 5400
                        const t0 = performance.now()
                        let lastNow = t0
                        let lastPegIndex = Math.floor((startRot + sliceDeg / 2) / sliceDeg)
                        let flapAngle = 0
                        let flapVel = 0

                        const frame = (now: number) => {
                            const dt = Math.min(0.032, Math.max(0.004, (now - lastNow) / 1000))
                            lastNow = now

                            const rawT = Math.min(1, (now - t0) / durationMs)
                            // Fast launch with long, weighted roulette ease-out + subtle mechanical overshoot & settle
                            const power = isBigWin ? 4.4 : 4.05
                            const baseEased = 1 - Math.pow(1 - rawT, power)
                            let overshootOffset = 0
                            if (rawT > 0.78 && rawT < 1) {
                                const u = (rawT - 0.78) / 0.22
                                overshootOffset = Math.pow(Math.sin(u * Math.PI), 2) * overshootDeg
                            }
                            const rot = startRot + totalDelta * baseEased + overshootOffset
                            const prevRot = rotationRef.current
                            rotationRef.current = rot

                            if (wheelDiscRef.current) {
                                wheelDiscRef.current.style.transform = `rotate3d(0, 0, 1, ${rot.toFixed(3)}deg)`
                            }

                            const degPerSec = Math.abs(rot - prevRot) / dt
                            const speedRatio = Math.min(1, degPerSec / 1100)

                            // Detect divider peg passing under 12 o'clock pointer
                            const pegIndex = Math.floor((rot + sliceDeg / 2) / sliceDeg)
                            if (pegIndex !== lastPegIndex) {
                                const dir = pegIndex > lastPegIndex ? 1 : -1
                                lastPegIndex = pegIndex
                                const kickDeg = rawT > 0.8 ? 16 : 10 + speedRatio * 14
                                flapAngle = Math.max(-28, Math.min(28, flapAngle - dir * kickDeg))
                                flapVel = -dir * (280 + speedRatio * 420)

                                soundEngine.playTick(speedRatio)
                                if (rawT > 0.65) {
                                    soundEngine.vibrate(12)
                                }

                                const norm = ((rot % 360) + 360) % 360
                                const idxUnder = Math.round(((360 - norm) % 360) / sliceDeg) % sliceCount
                                setActiveSlice(idxUnder)
                                onActiveSliceChange?.(safeSlices[idxUnder] ?? null)
                            }

                            // Spring-damper for the 12 o'clock gold pointer
                            const stiffness = 360
                            const damping = 18
                            flapVel += (-stiffness * flapAngle - damping * flapVel) * dt
                            flapAngle += flapVel * dt
                            if (Math.abs(flapAngle) < 0.05 && Math.abs(flapVel) < 0.5) {
                                flapAngle = 0
                                flapVel = 0
                            }

                            if (pointerRef.current) {
                                pointerRef.current.style.transform = `translateX(-50%) rotate(${flapAngle.toFixed(2)}deg)`
                            }

                            if (rawT < 1) {
                                rafRef.current = requestAnimationFrame(frame)
                            } else {
                                if (pointerRef.current) {
                                    pointerRef.current.style.transform = 'translateX(-50%) rotate(0deg)'
                                }
                                setActiveSlice(clampedIdx)
                                setWinSlice(clampedIdx)
                                onActiveSliceChange?.(targetSlice)

                                // Let winning segment highlight + gold light sweep register cleanly before showcase card
                                handoffTimerRef.current = window.setTimeout(() => {
                                    onSpinStateChange?.(false)
                                    resolve()
                                }, 650)
                            }
                        }

                        rafRef.current = requestAnimationFrame(frame)
                    })
                },
            }),
            [safeSlices, sliceCount, sliceDeg, onSpinStateChange, onActiveSliceChange, prefersReducedMotion]
        )

        const rimStuds = useMemo(() => {
            return Array.from({ length: 24 }).map((_, i) => {
                const angle = (i * 360) / 24 - 90
                const rad = (angle * Math.PI) / 180
                const x = 200 + 188.5 * Math.cos(rad)
                const y = 200 + 188.5 * Math.sin(rad)
                const isCardinal = i % 6 === 0
                return { x, y, isCardinal }
            })
        }, [])

        const isCooldownLocked = !canSpin && !isSpinning && !isOffline

        return (
            <div className='relative flex items-center justify-center py-6 select-none w-full'>
                {/* Soft grounded drop shadow */}
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute w-[300px] h-[300px] sm:w-[390px] sm:h-[390px] rounded-full z-0'
                    style={{
                        transform: 'translateY(16px)',
                        background: 'radial-gradient(circle, rgba(0,0,0,0.78) 48%, rgba(0,0,0,0.3) 72%, transparent 100%)',
                        filter: 'blur(16px)',
                    }}
                />

                {/* Main Luxury Wheel Assembly */}
                <div
                    className={`relative z-10 w-[316px] h-[316px] sm:w-[420px] sm:h-[420px] shrink-0 rounded-full transition-[filter,opacity] duration-300 motion-reduce:transition-none ${
                        isOffline
                            ? 'opacity-50 saturate-50'
                            : isCooldownLocked
                                ? 'saturate-[0.6] brightness-[0.88]'
                                : 'opacity-100'
                    }`}
                    style={{
                        boxShadow: '0 24px 56px rgba(0,0,0,0.82), 0 4px 14px rgba(0,0,0,0.6)',
                    }}
                >
                    {/* Layer 1A: Static Brushed-Gold Outer Bezel & Inner Dark Ring */}
                    <svg
                        viewBox='0 0 400 400'
                        width='100%'
                        height='100%'
                        className='absolute inset-0 block w-full h-full z-[1]'
                        aria-hidden='true'
                    >
                        <defs>
                            <linearGradient id='vtxOuterGoldRim' x1='15%' y1='5%' x2='85%' y2='95%'>
                                <stop offset='0%' stopColor='#F8DF9D' />
                                <stop offset='25%' stopColor='#D4A74A' />
                                <stop offset='52%' stopColor='#7C581D' />
                                <stop offset='78%' stopColor='#E5BE66' />
                                <stop offset='100%' stopColor='#6B4A14' />
                            </linearGradient>
                            <linearGradient id='vtxRimBevelInner' x1='85%' y1='95%' x2='15%' y2='5%'>
                                <stop offset='0%' stopColor='#F5D88B' stopOpacity='0.75' />
                                <stop offset='50%' stopColor='#6F4E18' stopOpacity='0.9' />
                                <stop offset='100%' stopColor='#C6963D' stopOpacity='0.85' />
                            </linearGradient>
                            <radialGradient id='vtxRimStudGold' cx='32%' cy='28%' r='70%'>
                                <stop offset='0%' stopColor='#FFFBEB' />
                                <stop offset='45%' stopColor='#E5BE66' />
                                <stop offset='100%' stopColor='#6B4A14' />
                            </radialGradient>
                        </defs>

                        {/* Thick brushed-gold outer rim */}
                        <circle cx='200' cy='200' r='199' fill='url(#vtxOuterGoldRim)' />
                        {/* Subtle top-left bevel highlight & bottom-right recess */}
                        <circle
                            cx='200'
                            cy='200'
                            r='195.5'
                            fill='none'
                            stroke='rgba(255,255,255,0.28)'
                            strokeWidth='1'
                        />
                        <circle
                            cx='200'
                            cy='200'
                            r='188.5'
                            fill='none'
                            stroke='url(#vtxRimBevelInner)'
                            strokeWidth='11'
                        />
                        {/* Dark inner ring separating rim from segments */}
                        <circle cx='200' cy='200' r='181.5' fill='#07090F' stroke='#C6963D' strokeWidth='1.6' />
                        <circle cx='200' cy='200' r='177.5' fill='#090D16' stroke='rgba(0,0,0,0.85)' strokeWidth='1.5' />

                        {/* 24 Symmetrical Brushed-Gold Rim Studs */}
                        {rimStuds.map((s, idx) => (
                            <g key={idx}>
                                <circle cx={s.x + 0.5} cy={s.y + 0.7} r={s.isCardinal ? 3.5 : 2.6} fill='rgba(0,0,0,0.5)' />
                                <circle
                                    cx={s.x}
                                    cy={s.y}
                                    r={s.isCardinal ? 3.2 : 2.3}
                                    fill='url(#vtxRimStudGold)'
                                    stroke='#4A320C'
                                    strokeWidth='0.6'
                                />
                            </g>
                        ))}
                    </svg>

                    {/* Layer 1B: GPU-Composited Rotating Wheel Disc */}
                    <div
                        ref={wheelDiscRef}
                        className='absolute inset-0 z-[2] will-change-transform'
                        style={{ transformOrigin: '50% 50%', transform: 'rotate3d(0, 0, 1, 0deg)' }}
                    >
                        <svg viewBox='0 0 400 400' width='100%' height='100%' className='block w-full h-full'>
                            <defs>
                                <linearGradient id='vtxJackpotGold' x1='0%' y1='0%' x2='100%' y2='100%'>
                                    <stop offset='0%' stopColor='#F8DF9D' />
                                    <stop offset='45%' stopColor='#D9A844' />
                                    <stop offset='100%' stopColor='#9E6E1E' />
                                </linearGradient>
                                <linearGradient id='vtxGoldDivider' x1='0%' y1='0%' x2='100%' y2='100%'>
                                    <stop offset='0%' stopColor='#E5BE66' stopOpacity='0.75' />
                                    <stop offset='100%' stopColor='#8D6420' stopOpacity='0.6' />
                                </linearGradient>
                                <linearGradient id='vtxWinSweep' x1='0%' y1='0%' x2='100%' y2='100%'>
                                    <stop offset='0%' stopColor='#F8DF9D' stopOpacity='0.34' />
                                    <stop offset='50%' stopColor='#E5BE66' stopOpacity='0.14' />
                                    <stop offset='100%' stopColor='#F8DF9D' stopOpacity='0.28' />
                                </linearGradient>
                                <radialGradient id='vtxPegGold' cx='32%' cy='28%' r='70%'>
                                    <stop offset='0%' stopColor='#FFFBEB' />
                                    <stop offset='45%' stopColor='#E5BE66' />
                                    <stop offset='100%' stopColor='#6B4A14' />
                                </radialGradient>
                            </defs>

                            {safeSlices.map((slice, idx) => {
                                // Index 0 starts centered at -90deg (12 o'clock)
                                const midDeg = idx * sliceDeg - 90
                                const startDeg = midDeg - sliceDeg / 2
                                const endDeg = midDeg + sliceDeg / 2
                                const normMid = ((midDeg % 360) + 360) % 360
                                const flipText = normMid > 90 && normMid < 270

                                const isMythic = slice.rarity === 'mythic'
                                const isLegend = slice.rarity === 'legendary'
                                const isWin = winSlice === idx
                                const hasWin = winSlice !== null
                                const isDimmed = hasWin && !isWin

                                const pegRad = (startDeg * Math.PI) / 180
                                const px = 200 + 172 * Math.cos(pegRad)
                                const py = 200 + 172 * Math.sin(pegRad)

                                // Two alternating matte black/navy tones; polished gold only for Mythic Jackpot
                                const wedgeFill = isMythic
                                    ? 'url(#vtxJackpotGold)'
                                    : idx % 2 === 0
                                        ? '#0D1017'
                                        : '#151C2B'

                                const labelLen = slice.short_label.length
                                const fontSize = isMythic ? 17 : isLegend ? 15 : labelLen >= 5 ? 11.5 : 13.5
                                const textRadius = 114
                                const gemColor = getRarityGemColor(slice.rarity)

                                return (
                                    <g
                                        key={`${slice.key}-${idx}`}
                                        style={{
                                            opacity: isDimmed ? 0.42 : 1,
                                            transition: prefersReducedMotion ? 'none' : 'opacity 280ms ease',
                                        }}
                                    >
                                        {/* Base Segment */}
                                        <path
                                            d={wedgePath(200, 200, 177, startDeg, endDeg)}
                                            fill={wedgeFill}
                                            stroke='url(#vtxGoldDivider)'
                                            strokeWidth={isMythic ? 1.5 : 1.0}
                                        />

                                        {/* Subtle inner-edge rarity arc */}
                                        {!isMythic && (
                                            <path
                                                d={arcBandPath(200, 200, 68, 64.5, startDeg + 1.4, endDeg - 1.4)}
                                                fill={gemColor}
                                                opacity={isWin ? 1 : 0.78}
                                            />
                                        )}

                                        {/* Winning segment warm gold highlight */}
                                        {isWin && (
                                            <path
                                                d={wedgePath(200, 200, 176.5, startDeg + 0.6, endDeg - 0.6)}
                                                fill={isMythic ? 'rgba(255,255,255,0.22)' : 'url(#vtxWinSweep)'}
                                                stroke='#F8DF9D'
                                                strokeWidth='1.8'
                                                pointerEvents='none'
                                            />
                                        )}

                                        {/* Radial Typography (strictly outward/upright, never mirrored or upside-down) */}
                                        <g transform={`translate(200, 200) rotate(${midDeg})`}>
                                            <text
                                                x={textRadius}
                                                y='0.5'
                                                transform={flipText ? `rotate(180 ${textRadius} 0)` : undefined}
                                                textAnchor='middle'
                                                dominantBaseline='central'
                                                fill={isMythic ? '#090D16' : '#F5EFE0'}
                                                stroke={isMythic ? 'none' : 'rgba(0,0,0,0.65)'}
                                                strokeWidth={isMythic ? 0 : 2.2}
                                                paintOrder='stroke'
                                                fontSize={fontSize}
                                                fontWeight={isMythic ? '700' : '600'}
                                                letterSpacing={labelLen >= 5 ? '0.02em' : '0.05em'}
                                                style={{
                                                    fontFamily: '"Geist", "DM Sans", ui-sans-serif, system-ui, sans-serif',
                                                    fontVariantNumeric: 'tabular-nums',
                                                }}
                                            >
                                                {slice.short_label}
                                            </text>

                                            {/* Small colored gem near outer rim */}
                                            {isMythic ? (
                                                <polygon
                                                    points='155,-4.5 159.5,0 155,4.5 150.5,0'
                                                    fill='#090D16'
                                                />
                                            ) : isLegend ? (
                                                <polygon
                                                    points='155,-4.2 159.2,0 155,4.2 150.8,0'
                                                    fill='#E5BE66'
                                                    stroke='#090D16'
                                                    strokeWidth='0.8'
                                                />
                                            ) : (
                                                <circle
                                                    cx='155'
                                                    cy='0'
                                                    r='2.6'
                                                    fill={gemColor}
                                                    stroke='rgba(9,13,22,0.85)'
                                                    strokeWidth='0.75'
                                                />
                                            )}
                                        </g>

                                        {/* Metallic Gold Divider Peg */}
                                        <circle cx={px + 0.6} cy={py + 0.8} r='3.6' fill='rgba(0,0,0,0.6)' />
                                        <circle cx={px} cy={py} r='3.1' fill='url(#vtxPegGold)' stroke='#090D16' strokeWidth='0.9' />
                                    </g>
                                )
                            })}
                        </svg>
                    </div>

                    {/* Layer 1C: Soft Top-Down Spotlight, Gentle Vignette & Faint Glass Reflection */}
                    <svg
                        viewBox='0 0 400 400'
                        width='100%'
                        height='100%'
                        className='pointer-events-none absolute inset-0 block w-full h-full z-[3]'
                        aria-hidden='true'
                    >
                        <defs>
                            <radialGradient id='vtxTopSpotlight' cx='50%' cy='16%' r='65%'>
                                <stop offset='0%' stopColor='#FFFFFF' stopOpacity='0.11' />
                                <stop offset='55%' stopColor='#FFFFFF' stopOpacity='0.02' />
                                <stop offset='100%' stopColor='#FFFFFF' stopOpacity='0' />
                            </radialGradient>
                            <radialGradient id='vtxGentleVignette' cx='50%' cy='50%' r='50%'>
                                <stop offset='28%' stopColor='rgba(0,0,0,0.38)' />
                                <stop offset='42%' stopColor='rgba(0,0,0,0)' />
                                <stop offset='86%' stopColor='rgba(0,0,0,0)' />
                                <stop offset='100%' stopColor='rgba(0,0,0,0.38)' />
                            </radialGradient>
                            <linearGradient id='vtxGlassSweep' x1='15%' y1='0%' x2='75%' y2='65%'>
                                <stop offset='0%' stopColor='#FFFFFF' stopOpacity='0.09' />
                                <stop offset='42%' stopColor='#FFFFFF' stopOpacity='0.02' />
                                <stop offset='100%' stopColor='#FFFFFF' stopOpacity='0' />
                            </linearGradient>
                        </defs>

                        <circle cx='200' cy='200' r='177' fill='url(#vtxTopSpotlight)' />
                        <circle cx='200' cy='200' r='177' fill='url(#vtxGentleVignette)' />
                        <path d='M 44 134 A 174 174 0 0 1 356 134 Q 200 182 44 134 Z' fill='url(#vtxGlassSweep)' />
                    </svg>

                    {/* Layer 1D: Metallic Dark-Glass Center Hub with Gold Ring */}
                    <div className='pointer-events-none absolute inset-0 z-20 flex items-center justify-center'>
                        <div className='rounded-full p-[3px] bg-gradient-to-b from-[#F8DF9D] via-[#C6963D] to-[#6B4A14] shadow-[0_10px_28px_rgba(0,0,0,0.85)]'>
                            <motion.button
                                type='button'
                                onClick={onSpinClick}
                                disabled={!canSpin || isSpinning}
                                aria-label={isSpinning ? 'Wheel spinning' : canSpin ? 'Spin the Daily Wheel' : 'Daily Wheel locked'}
                                whileTap={canSpin && !isSpinning && !prefersReducedMotion ? { scale: 0.96 } : undefined}
                                animate={
                                    canSpin && !isSpinning && !prefersReducedMotion
                                        ? { boxShadow: ['0 0 0 0 rgba(229,190,102,0)', '0 0 0 6px rgba(229,190,102,0.16)', '0 0 0 0 rgba(229,190,102,0)'] }
                                        : undefined
                                }
                                transition={
                                    canSpin && !isSpinning && !prefersReducedMotion
                                        ? { repeat: Infinity, duration: 1.8, repeatDelay: 2.6, ease: 'easeInOut' }
                                        : { duration: 0.15 }
                                }
                                className={`pointer-events-auto relative w-[86px] h-[86px] sm:w-[104px] sm:h-[104px] rounded-full flex flex-col items-center justify-center border border-white/10 transition-[opacity,filter] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5BE66] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090D16] ${
                                    canSpin && !isSpinning ? 'cursor-pointer' : 'cursor-not-allowed'
                                } ${isCooldownLocked || isOffline ? 'opacity-70' : 'opacity-100'}`}
                                style={{
                                    background:
                                        'radial-gradient(circle at 34% 24%, rgba(38,46,64,0.96) 0%, rgba(14,18,28,0.98) 58%, rgba(7,9,15,1) 100%)',
                                    boxShadow:
                                        'inset 0 1px 4px rgba(255,255,255,0.16), inset 0 -6px 12px rgba(0,0,0,0.85)',
                                }}
                            >
                                {/* Inner gold hairline bezel */}
                                <span
                                    aria-hidden='true'
                                    className='pointer-events-none absolute inset-[6px] rounded-full border border-[#C6963D]/35'
                                />
                                {isCooldownLocked ? (
                                    <div className='relative z-10 flex flex-col items-center gap-1'>
                                        <Lock className='w-4 h-4 text-accent-600' aria-hidden='true' />
                                        <span className='text-[10px] font-medium uppercase tracking-[0.22em] text-accent-600'>
                                            SPIN
                                        </span>
                                    </div>
                                ) : (
                                    <div className='relative z-10 flex flex-col items-center'>
                                        <span
                                            className={`text-xs sm:text-sm font-semibold uppercase tracking-[0.26em] pl-[0.26em] ${
                                                isSpinning ? 'text-accent-600' : 'text-[#F5EFE0]'
                                            }`}
                                        >
                                            SPIN
                                        </span>
                                        {twoXActive && !isSpinning && (
                                            <span className='text-[9px] font-medium uppercase tracking-[0.18em] text-[#E5BE66] mt-0.5'>
                                                2&times;
                                            </span>
                                        )}
                                    </div>
                                )}
                            </motion.button>
                        </div>
                    </div>

                    {/* Layer 1E: Slim, Sharp Gold Pointer Mounted at Top (12 o'clock) */}
                    <div
                        ref={pointerRef}
                        aria-hidden='true'
                        className='pointer-events-none absolute -top-[14px] left-1/2 z-30'
                        style={{
                            transform: 'translateX(-50%) rotate(0deg)',
                            transformOrigin: '50% 24%',
                        }}
                    >
                        <svg
                            width='28'
                            height='44'
                            viewBox='0 0 28 44'
                            className='block overflow-visible'
                            style={{
                                filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.75))',
                            }}
                        >
                            <defs>
                                <linearGradient id='vtxPointerLeft' x1='0%' y1='0%' x2='100%' y2='100%'>
                                    <stop offset='0%' stopColor='#FFFBEB' />
                                    <stop offset='50%' stopColor='#E5BE66' />
                                    <stop offset='100%' stopColor='#9E6E1E' />
                                </linearGradient>
                                <linearGradient id='vtxPointerRight' x1='100%' y1='0%' x2='0%' y2='100%'>
                                    <stop offset='0%' stopColor='#C6963D' />
                                    <stop offset='100%' stopColor='#5C3D10' />
                                </linearGradient>
                                <radialGradient id='vtxPointerPivot' cx='35%' cy='30%' r='70%'>
                                    <stop offset='0%' stopColor='#FFFBEB' />
                                    <stop offset='50%' stopColor='#C6963D' />
                                    <stop offset='100%' stopColor='#4A320C' />
                                </radialGradient>
                            </defs>
                            {/* Slim faceted gold needle */}
                            <polygon points='14,42 6,10 14,5' fill='url(#vtxPointerLeft)' />
                            <polygon points='14,42 14,5 22,10' fill='url(#vtxPointerRight)' />
                            <polygon
                                points='14,42 6,10 14,5 22,10'
                                fill='none'
                                stroke='rgba(255,251,235,0.45)'
                                strokeWidth='0.8'
                                strokeLinejoin='round'
                            />
                            {/* Pivot cap */}
                            <circle cx='14' cy='11' r='6' fill='#090D16' stroke='#C6963D' strokeWidth='1.3' />
                            <circle cx='14' cy='11' r='3.2' fill='url(#vtxPointerPivot)' />
                        </svg>
                    </div>
                </div>
            </div>
        )
    }
)

WheelCanvas3D.displayName = 'WheelCanvas3D'
export default WheelCanvas3D
