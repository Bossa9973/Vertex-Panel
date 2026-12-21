import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Calendar, Copy, Gift, Lock, RefreshCw, Star, Ticket, Zap } from 'lucide-react'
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

// Canonical Vertex "V" mark path from elements/Logo.tsx
const VERTEX_LOGO_PATH =
    'm9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0'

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

function getRarityIndicatorColor(rarity: RewardRarity): string {
    switch (rarity) {
        case 'rare':
            return '#22D3EE' // cyan
        case 'epic':
            return '#A855F7' // purple
        case 'legendary':
            return '#F97316' // orange
        case 'uncommon':
            return '#34D399' // emerald
        case 'mythic':
            return '#EAB308' // gold
        default:
            return '#94A3B8' // gray
    }
}

const SLICE_NAVY = '#0B1B3A'
const SLICE_BLUE = '#0284C7'
const SLICE_JACKPOT_GOLD = '#EAB308'

const SliceIcon: React.FC<{
    slice: WheelSlice
    x: number
    y: number
    isDarkText: boolean
    isAltBlue: boolean
    rotateDeg: number
}> = ({ slice, x, y, isDarkText, isAltBlue, rotateDeg }) => {
    const isJackpot = slice.rarity === 'mythic'
    const isBolt = slice.type === 'bolts' && !isJackpot
    const iconSize = isJackpot ? 28 : isBolt ? 18 : 22
    const offset = -iconSize / 2
    const iconColor = isJackpot ? '#0B1220' : isBolt ? (isAltBlue ? SLICE_BLUE : SLICE_NAVY) : '#FFFFFF'

    const renderGlyph = () => {
        if (isJackpot) {
            return <Star width={iconSize} height={iconSize} x={offset} y={offset} fill={iconColor} stroke={iconColor} strokeWidth={1.8} />
        }
        switch (slice.type) {
            case 'bolts':
                return <Zap width={iconSize} height={iconSize} x={offset} y={offset} fill={iconColor} stroke={iconColor} strokeWidth={1.8} />
            case 'lucky_crate':
                return <Gift width={iconSize} height={iconSize} x={offset} y={offset} stroke={iconColor} strokeWidth={2.2} fill='none' />
            case 'vps_days':
                return <Calendar width={iconSize} height={iconSize} x={offset} y={offset} stroke={iconColor} strokeWidth={2.2} fill='none' />
            case 'vps_voucher':
                return <Ticket width={iconSize} height={iconSize} x={offset} y={offset} stroke={iconColor} strokeWidth={2.2} fill='none' />
            case 'two_x_token':
                return <Copy width={iconSize} height={iconSize} x={offset} y={offset} stroke={iconColor} strokeWidth={2.2} fill='none' />
            case 'wheel_recharge':
                return <RefreshCw width={iconSize} height={iconSize} x={offset} y={offset} stroke={iconColor} strokeWidth={2.3} fill='none' />
            default:
                return <Star width={iconSize} height={iconSize} x={offset} y={offset} fill={isDarkText ? '#0B1220' : '#FFFFFF'} stroke='none' />
        }
    }

    return (
        <g transform={`translate(${x}, ${y}) rotate(${rotateDeg})`}>
            {isBolt && (
                <circle cx='0' cy='0' r='16.5' fill='#FFFFFF' />
            )}
            {renderGlyph()}
        </g>
    )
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
                        onActiveSliceChange?.(null)

                        const startRot = rotationRef.current
                        const currentMod = ((startRot % 360) + 360) % 360

                        // Slice i is centered at (i * sliceDeg - 90)deg when rot = 0 (index 0 at 12 o'clock).
                        const targetMod = (360 - clampedIdx * sliceDeg) % 360
                        let delta = targetMod - currentMod
                        if (delta < 0) delta += 360

                        // Respect prefers-reduced-motion: instant settle, no spin animation
                        if (prefersReducedMotion) {
                            const finalRot = startRot + delta
                            rotationRef.current = finalRot
                            if (wheelDiscRef.current) {
                                wheelDiscRef.current.style.transform = `rotate3d(0, 0, 1, ${finalRot.toFixed(3)}deg)`
                            }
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
                        const overshootDeg = 2.5

                        const durationMs = isBigWin ? 5900 : 5200
                        const t0 = performance.now()
                        let lastNow = t0
                        let lastPegIndex = Math.floor((startRot + sliceDeg / 2) / sliceDeg)
                        let flapAngle = 0
                        let flapVel = 0

                        const frame = (now: number) => {
                            const dt = Math.min(0.032, Math.max(0.004, (now - lastNow) / 1000))
                            lastNow = now

                            const rawT = Math.min(1, (now - t0) / durationMs)
                            // Fast start, 5-6s ease-out deceleration, slight overshoot and settle
                            const power = isBigWin ? 4.3 : 3.95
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

                            // Crossing a segment separator triggers peg-tick SFX & pointer flick
                            const pegIndex = Math.floor((rot + sliceDeg / 2) / sliceDeg)
                            if (pegIndex !== lastPegIndex) {
                                const dir = pegIndex > lastPegIndex ? 1 : -1
                                lastPegIndex = pegIndex
                                const kickDeg = rawT > 0.8 ? 16 : 10 + speedRatio * 14
                                flapAngle = Math.max(-26, Math.min(26, flapAngle - dir * kickDeg))
                                flapVel = -dir * (260 + speedRatio * 380)

                                soundEngine.playTick(speedRatio)
                                if (rawT > 0.65) {
                                    soundEngine.vibrate(10)
                                }

                                const norm = ((rot % 360) + 360) % 360
                                const idxUnder = Math.round(((360 - norm) % 360) / sliceDeg) % sliceCount
                                onActiveSliceChange?.(safeSlices[idxUnder] ?? null)
                            }

                            // Spring-damper settle for the 12 o'clock pointer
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
                                setWinSlice(clampedIdx)
                                onActiveSliceChange?.(targetSlice)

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

        const isCooldownLocked = !canSpin && !isSpinning && !isOffline

        return (
            <div className='relative flex flex-col items-center justify-center pt-5 pb-3 select-none w-full'>
                {/* Soft radial blue spotlight behind wheel */}
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[540px] sm:h-[540px] rounded-full z-0'
                    style={{
                        background:
                            'radial-gradient(circle, rgba(2,132,199,0.22) 0%, rgba(11,27,58,0.12) 44%, transparent 72%)',
                    }}
                />

                {/* Wheel + Physical Stand Wrapper */}
                <div
                    className={`relative z-10 flex flex-col items-center transition-[filter,opacity] duration-300 motion-reduce:transition-none ${
                        isOffline
                            ? 'opacity-50 saturate-50'
                            : isCooldownLocked
                                ? 'saturate-[0.65] brightness-[0.9]'
                                : 'opacity-100'
                    }`}
                >
                    {/* Main Circular Wheel (>= 460px on desktop) */}
                    <div
                        className='relative z-10 w-[312px] h-[312px] sm:w-[440px] sm:h-[440px] lg:w-[476px] lg:h-[476px] shrink-0 rounded-full'
                        style={{
                            boxShadow: '0 22px 48px rgba(0,0,0,0.68)',
                        }}
                    >
                        {/* Layer 1A: Smooth Glossy Blue Rim (no studs, no bronze) */}
                        <svg
                            viewBox='0 0 480 480'
                            width='100%'
                            height='100%'
                            className='absolute inset-0 block w-full h-full z-[1]'
                            aria-hidden='true'
                        >
                            <defs>
                                <linearGradient id='vtxBlueRim' x1='12%' y1='6%' x2='88%' y2='94%'>
                                    <stop offset='0%' stopColor='#38BDF8' />
                                    <stop offset='28%' stopColor='#0284C7' />
                                    <stop offset='68%' stopColor='#0369A1' />
                                    <stop offset='100%' stopColor='#0B2E5C' />
                                </linearGradient>
                                <linearGradient id='vtxRimHighlight' x1='0%' y1='0%' x2='100%' y2='100%'>
                                    <stop offset='0%' stopColor='#BAE6FD' stopOpacity='0.75' />
                                    <stop offset='40%' stopColor='#FFFFFF' stopOpacity='0.12' />
                                    <stop offset='100%' stopColor='#0284C7' stopOpacity='0' />
                                </linearGradient>
                            </defs>

                            {/* Thick smooth outer blue rim */}
                            <circle cx='240' cy='240' r='237' fill='url(#vtxBlueRim)' />
                            {/* Subtle top-left glossy highlight arc */}
                            <path
                                d='M 46 140 A 222 222 0 0 1 390 78'
                                fill='none'
                                stroke='url(#vtxRimHighlight)'
                                strokeWidth='4'
                                strokeLinecap='round'
                            />
                            {/* Clean inner recessed lip */}
                            <circle cx='240' cy='240' r='211' fill='#071226' />
                        </svg>

                        {/* Layer 1B: GPU-Composited Rotating Flat Segment Disc */}
                        <div
                            ref={wheelDiscRef}
                            className='absolute inset-0 z-[2] will-change-transform'
                            style={{ transformOrigin: '50% 50%', transform: 'rotate3d(0, 0, 1, 0deg)' }}
                        >
                            <svg viewBox='0 0 480 480' width='100%' height='100%' className='block w-full h-full'>
                                {safeSlices.map((slice, idx) => {
                                    // Index 0 (8K Jackpot) centered at 12 o'clock (-90deg)
                                    const midDeg = idx * sliceDeg - 90
                                    const startDeg = midDeg - sliceDeg / 2
                                    const endDeg = midDeg + sliceDeg / 2
                                    const normMid = ((midDeg % 360) + 360) % 360
                                    const flipText = normMid > 90 && normMid < 270

                                    const isJackpot = slice.rarity === 'mythic'
                                    const isAltBlue = idx % 2 === 0
                                    const isWin = winSlice === idx
                                    const hasWin = winSlice !== null
                                    const isDimmed = hasWin && !isWin

                                    const sliceFill = isJackpot
                                        ? SLICE_JACKPOT_GOLD
                                        : isAltBlue
                                            ? SLICE_BLUE
                                            : SLICE_NAVY

                                    const labelLen = slice.short_label.length
                                    const fontSize = isJackpot ? 24 : labelLen >= 6 ? 16.5 : labelLen >= 5 ? 17.5 : 20
                                    const textRadius = 158
                                    const iconRadius = 104
                                    const rarityColor = getRarityIndicatorColor(slice.rarity)

                                    return (
                                        <g
                                            key={`${slice.key}-${idx}`}
                                            style={{
                                                opacity: isDimmed ? 0.36 : 1,
                                                transition: prefersReducedMotion ? 'none' : 'opacity 280ms ease',
                                            }}
                                        >
                                            {/* Flat full-slice fill + crisp separator */}
                                            <path
                                                d={wedgePath(240, 240, 209, startDeg, endDeg)}
                                                fill={sliceFill}
                                                stroke='#071226'
                                                strokeWidth='1.8'
                                            />

                                            {/* Thin inner-edge rarity arc (no whole-slice recoloring) */}
                                            {!isJackpot && (
                                                <path
                                                    d={arcBandPath(240, 240, 62, 56, startDeg + 1.2, endDeg - 1.2)}
                                                    fill={rarityColor}
                                                    opacity='0.95'
                                                />
                                            )}

                                            {/* Winning segment gentle highlight pulse */}
                                            {isWin && (
                                                <motion.path
                                                    d={wedgePath(240, 240, 208.5, startDeg + 0.5, endDeg - 0.5)}
                                                    fill='rgba(255,255,255,0.2)'
                                                    stroke='#FFFFFF'
                                                    strokeWidth='2'
                                                    initial={{ opacity: 0.4 }}
                                                    animate={
                                                        prefersReducedMotion
                                                            ? { opacity: 0.7 }
                                                            : { opacity: [0.35, 0.95, 0.35] }
                                                    }
                                                    transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
                                                />
                                            )}

                                            {/* Radial Icon + Bold Outer Label (always upright, never mirrored/upside-down) */}
                                            <g transform={`translate(240, 240) rotate(${midDeg})`}>
                                                <SliceIcon
                                                    slice={slice}
                                                    x={iconRadius}
                                                    y={0}
                                                    isDarkText={isJackpot}
                                                    isAltBlue={isAltBlue}
                                                    rotateDeg={flipText ? 180 : 0}
                                                />

                                                <text
                                                    x={textRadius}
                                                    y='0.5'
                                                    transform={flipText ? `rotate(180 ${textRadius} 0)` : undefined}
                                                    textAnchor='middle'
                                                    dominantBaseline='central'
                                                    fill={isJackpot ? '#0B1220' : '#FFFFFF'}
                                                    fontSize={fontSize}
                                                    fontWeight='800'
                                                    letterSpacing={labelLen >= 5 ? '-0.02em' : '0.02em'}
                                                    style={{
                                                        fontFamily: '"Geist", "DM Sans", ui-sans-serif, system-ui, sans-serif',
                                                        fontVariantNumeric: 'tabular-nums',
                                                        filter: isJackpot ? 'none' : 'drop-shadow(0 1px 1px rgba(0,0,0,0.35))',
                                                    }}
                                                >
                                                    {slice.short_label}
                                                </text>

                                                {/* Small outer rarity dot */}
                                                {!isJackpot && (
                                                    <circle
                                                        cx='196'
                                                        cy='0'
                                                        r='3.6'
                                                        fill={rarityColor}
                                                        stroke='#071226'
                                                        strokeWidth='1'
                                                    />
                                                )}
                                            </g>
                                        </g>
                                    )
                                })}
                            </svg>
                        </div>

                        {/* Layer 1C: Subtle inner rim shadow + clean top-left lens bevel (no neon) */}
                        <svg
                            viewBox='0 0 480 480'
                            width='100%'
                            height='100%'
                            className='pointer-events-none absolute inset-0 block w-full h-full z-[3]'
                            aria-hidden='true'
                        >
                            <defs>
                                <radialGradient id='vtxWheelInnerShadow' cx='50%' cy='50%' r='50%'>
                                    <stop offset='88%' stopColor='rgba(0,0,0,0)' />
                                    <stop offset='100%' stopColor='rgba(4,9,20,0.42)' />
                                </radialGradient>
                            </defs>
                            <circle cx='240' cy='240' r='210' fill='url(#vtxWheelInnerShadow)' />
                        </svg>

                        {/* Layer 1D: Round Gold Coin-Style Center Hub with Embossed Vertex "V" */}
                        <div className='pointer-events-none absolute inset-0 z-20 flex items-center justify-center'>
                            <motion.button
                                type='button'
                                onClick={onSpinClick}
                                disabled={!canSpin || isSpinning}
                                aria-label={
                                    isSpinning
                                        ? 'Wheel spinning'
                                        : canSpin
                                            ? 'Spin the Daily Wheel'
                                            : 'Daily Wheel locked'
                                }
                                whileTap={canSpin && !isSpinning && !prefersReducedMotion ? { scale: 0.95 } : undefined}
                                animate={
                                    canSpin && !isSpinning && !prefersReducedMotion
                                        ? {
                                              boxShadow: [
                                                  '0 8px 22px rgba(0,0,0,0.55), 0 0 0 0 rgba(234,179,8,0)',
                                                  '0 8px 22px rgba(0,0,0,0.55), 0 0 0 7px rgba(234,179,8,0.2)',
                                                  '0 8px 22px rgba(0,0,0,0.55), 0 0 0 0 rgba(234,179,8,0)',
                                              ],
                                          }
                                        : undefined
                                }
                                transition={
                                    canSpin && !isSpinning && !prefersReducedMotion
                                        ? { repeat: Infinity, duration: 1.9, repeatDelay: 2.2, ease: 'easeInOut' }
                                        : { duration: 0.15 }
                                }
                                className={`pointer-events-auto relative w-[84px] h-[84px] sm:w-[104px] sm:h-[104px] lg:w-[112px] lg:h-[112px] rounded-full flex flex-col items-center justify-center border-2 border-[#FEF08A]/70 transition-[opacity,filter] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1B3A] ${
                                    canSpin && !isSpinning ? 'cursor-pointer' : 'cursor-not-allowed'
                                } ${isCooldownLocked || isOffline ? 'grayscale-[0.35] brightness-[0.72]' : ''}`}
                                style={{
                                    background:
                                        'linear-gradient(145deg, #FEF08A 0%, #E5B946 42%, #B5821A 82%, #8C6111 100%)',
                                    boxShadow: '0 8px 22px rgba(0,0,0,0.55), inset 0 2px 3px rgba(255,255,255,0.55), inset 0 -3px 6px rgba(92,58,6,0.5)',
                                }}
                            >
                                {/* Inner coin bevel ring */}
                                <span
                                    aria-hidden='true'
                                    className='pointer-events-none absolute inset-[6px] rounded-full border border-[#7A510A]/45'
                                />
                                {isCooldownLocked ? (
                                    <div className='relative z-10 flex flex-col items-center gap-0.5 text-[#3B2604]'>
                                        <Lock className='w-5 h-5' aria-hidden='true' />
                                        <span className='text-[9px] font-bold uppercase tracking-[0.18em]'>LOCKED</span>
                                    </div>
                                ) : (
                                    <div className='relative z-10 flex flex-col items-center gap-0.5'>
                                        <svg
                                            viewBox='0 0 245.25 214.5'
                                            className='w-6 h-5 sm:w-7 sm:h-6 text-[#3B2604]'
                                            fill='currentColor'
                                            aria-hidden='true'
                                        >
                                            <path d={VERTEX_LOGO_PATH} />
                                        </svg>
                                        <span className='text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.2em] pl-[0.2em] text-[#2A1A03]'>
                                            {isSpinning ? '···' : twoXActive ? '2× SPIN' : 'SPIN'}
                                        </span>
                                    </div>
                                )}
                            </motion.button>
                        </div>

                        {/* Layer 1E: Small Polished Gold Triangle Pointer at 12 o'clock */}
                        <div
                            ref={pointerRef}
                            aria-hidden='true'
                            className='pointer-events-none absolute -top-[12px] left-1/2 z-30'
                            style={{
                                transform: 'translateX(-50%) rotate(0deg)',
                                transformOrigin: '50% 20%',
                            }}
                        >
                            <svg
                                width='36'
                                height='34'
                                viewBox='0 0 36 34'
                                className='block overflow-visible'
                                style={{ filter: 'drop-shadow(0 5px 8px rgba(0,0,0,0.65))' }}
                            >
                                <defs>
                                    <linearGradient id='vtxPointerGoldL' x1='0%' y1='0%' x2='100%' y2='100%'>
                                        <stop offset='0%' stopColor='#FEF9C3' />
                                        <stop offset='55%' stopColor='#EAB308' />
                                        <stop offset='100%' stopColor='#9A6B12' />
                                    </linearGradient>
                                    <linearGradient id='vtxPointerGoldR' x1='100%' y1='0%' x2='0%' y2='100%'>
                                        <stop offset='0%' stopColor='#D9A126' />
                                        <stop offset='100%' stopColor='#6B4608' />
                                    </linearGradient>
                                </defs>
                                {/* Flat polished triangle arrowhead */}
                                <polygon points='18,32 3,4 18,4' fill='url(#vtxPointerGoldL)' />
                                <polygon points='18,32 18,4 33,4' fill='url(#vtxPointerGoldR)' />
                                <polygon
                                    points='18,32 3,4 33,4'
                                    fill='none'
                                    stroke='rgba(255,251,235,0.55)'
                                    strokeWidth='1'
                                    strokeLinejoin='round'
                                />
                            </svg>
                        </div>
                    </div>

                    {/* Physical Wheel Stand / Base */}
                    <svg
                        viewBox='0 0 260 36'
                        className='relative z-[5] -mt-5 w-[200px] sm:w-[250px] h-auto block'
                        aria-hidden='true'
                    >
                        <defs>
                            <linearGradient id='vtxStandBlue' x1='0%' y1='0%' x2='0%' y2='100%'>
                                <stop offset='0%' stopColor='#0369A1' />
                                <stop offset='100%' stopColor='#071633' />
                            </linearGradient>
                        </defs>
                        <path d='M 44 0 L 216 0 L 232 22 L 28 22 Z' fill='url(#vtxStandBlue)' />
                        <rect x='14' y='20' width='232' height='10' rx='5' fill='#0B2A59' />
                        <rect x='18' y='21' width='224' height='2' rx='1' fill='rgba(56,189,248,0.35)' />
                    </svg>
                </div>

                {/* Faint Floor Reflection & Ground Shadow */}
                <div
                    aria-hidden='true'
                    className='pointer-events-none relative z-0 -mt-1 w-[260px] sm:w-[340px] h-6 rounded-full'
                    style={{
                        background:
                            'radial-gradient(ellipse at center, rgba(2,132,199,0.22) 0%, rgba(0,0,0,0.55) 55%, transparent 100%)',
                        filter: 'blur(6px)',
                    }}
                />
            </div>
        )
    }
)

WheelCanvas3D.displayName = 'WheelCanvas3D'
export default WheelCanvas3D
