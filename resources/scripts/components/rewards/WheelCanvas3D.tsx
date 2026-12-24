import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Lock } from 'lucide-react'
import { RARITY_META, RewardRarity, WheelSlice } from './types'
import { PrizeSvgIcon } from './prizeIcons'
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

// Muted premium palette (all label pairings >= 7:1 WCAG contrast)
const SLICE_A_OUTER = '#1D3F8F'
const SLICE_A_INNER = '#17327A'
const SLICE_B_OUTER = '#0F1830'
const SLICE_B_INNER = '#0B1226'
const JACKPOT_OUTER = '#EBCB6F'
const JACKPOT_INNER = '#D9B24E'
const JACKPOT_INK = '#1A1100'
const WEDGE_SEPARATOR = 'rgba(255,255,255,0.10)'
const INNER_DISC = '#0B1226'
const RIM_METAL_START = '#1A2136'
const RIM_METAL_MID = '#2B3550'
const RIM_METAL_END = '#151B2C'
const CHAMPAGNE_RING = '#EBCB6F'
const HUB_OUTER = '#EBCB6F'
const HUB_INNER = '#D2AA48'
const HUB_RING = 'rgba(169,138,46,0.6)'
const STAND_METAL = '#141A2B'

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

        const isHubDimmed = (!canSpin && !isSpinning) || isOffline

        return (
            <div className='relative flex flex-col items-center justify-center pt-5 pb-2 select-none w-full'>
                {/* Soft radial spotlight behind wheel */}
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] lg:w-[640px] lg:h-[640px] rounded-full z-0'
                    style={{
                        background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)',
                    }}
                />

                {/* Wheel + Physical Stand (NO global opacity/desaturation filter on wheel) */}
                <div className='relative z-10 flex flex-col items-center'>
                    {/* Main Circular Wheel (min(520px, 62vh) on desktop, 320px on mobile) */}
                    <div className='relative z-10 w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] lg:w-[min(520px,62vh)] lg:h-[min(520px,62vh)] shrink-0 rounded-full'>
                        {/* Layer 1A: Dark Anodized Metal Rim (~7% of wheel radius = 19px on r=260) */}
                        <svg
                            viewBox='0 0 520 520'
                            width='100%'
                            height='100%'
                            className='absolute inset-0 block w-full h-full z-[1]'
                            aria-hidden='true'
                        >
                            <defs>
                                <linearGradient id='wheel-rim-metal' x1='0%' y1='0%' x2='100%' y2='100%'>
                                    <stop offset='0%' stopColor={RIM_METAL_START} />
                                    <stop offset='50%' stopColor={RIM_METAL_MID} />
                                    <stop offset='100%' stopColor={RIM_METAL_END} />
                                </linearGradient>
                                <linearGradient id='wheel-rim-highlight' x1='0%' y1='0%' x2='55%' y2='55%'>
                                    <stop offset='0%' stopColor='rgba(255,255,255,0.16)' />
                                    <stop offset='100%' stopColor='rgba(255,255,255,0)' />
                                </linearGradient>
                            </defs>
                            <circle cx='260' cy='260' r='258' fill='url(#wheel-rim-metal)' />
                            {/* 1px subtle top-left highlight (fades out before top-right) */}
                            <circle
                                cx='260'
                                cy='260'
                                r='257.5'
                                fill='none'
                                stroke='url(#wheel-rim-highlight)'
                                strokeWidth='1'
                            />
                            {/* Inner disc backing */}
                            <circle cx='260' cy='260' r='239' fill={INNER_DISC} />
                        </svg>

                        {/* Layer 1B: GPU-Composited Rotating Segment Disc */}
                        <div
                            ref={wheelDiscRef}
                            className='absolute inset-0 z-[2] will-change-transform'
                            style={{ transformOrigin: '50% 50%', transform: 'rotate3d(0, 0, 1, 0deg)' }}
                        >
                            <svg viewBox='0 0 520 520' width='100%' height='100%' className='block w-full h-full'>
                                <defs>
                                    <radialGradient
                                        id='wheel-slice-a'
                                        cx='260'
                                        cy='260'
                                        r='238'
                                        fx='260'
                                        fy='260'
                                        gradientUnits='userSpaceOnUse'
                                    >
                                        <stop offset='0%' stopColor={SLICE_A_INNER} />
                                        <stop offset='100%' stopColor={SLICE_A_OUTER} />
                                    </radialGradient>
                                    <radialGradient
                                        id='wheel-slice-b'
                                        cx='260'
                                        cy='260'
                                        r='238'
                                        fx='260'
                                        fy='260'
                                        gradientUnits='userSpaceOnUse'
                                    >
                                        <stop offset='0%' stopColor={SLICE_B_INNER} />
                                        <stop offset='100%' stopColor={SLICE_B_OUTER} />
                                    </radialGradient>
                                    <radialGradient
                                        id='wheel-slice-jackpot'
                                        cx='260'
                                        cy='260'
                                        r='238'
                                        fx='260'
                                        fy='260'
                                        gradientUnits='userSpaceOnUse'
                                    >
                                        <stop offset='0%' stopColor={JACKPOT_INNER} />
                                        <stop offset='100%' stopColor={JACKPOT_OUTER} />
                                    </radialGradient>
                                    <radialGradient id='wheel-stud-metal' cx='32%' cy='28%' r='72%'>
                                        <stop offset='0%' stopColor='#4A5676' />
                                        <stop offset='55%' stopColor='#1E263D' />
                                        <stop offset='100%' stopColor='#0E1322' />
                                    </radialGradient>
                                </defs>
                                {safeSlices.map((slice, idx) => {
                                    // Index 0 (8K Jackpot) centered at 12 o'clock (-90deg)
                                    const midDeg = idx * sliceDeg - 90
                                    const startDeg = midDeg - sliceDeg / 2
                                    const endDeg = midDeg + sliceDeg / 2
                                    const normMid = ((midDeg % 360) + 360) % 360
                                    // Flip left-half/bottom-left slices 180deg so labels are never upside down
                                    const flipText = normMid > 90 && normMid < 270

                                    const isJackpot = slice.rarity === 'mythic'
                                    const isSliceA = idx % 2 === 0
                                    const isWin = winSlice === idx
                                    const hasWin = winSlice !== null
                                    const isDimmed = hasWin && !isWin

                                    const sliceFill = isJackpot
                                        ? 'url(#wheel-slice-jackpot)'
                                        : isSliceA
                                            ? 'url(#wheel-slice-a)'
                                            : 'url(#wheel-slice-b)'

                                    const isLongLabel =
                                        slice.short_label.length >= 4 && !/^-?\d+%?$/.test(slice.short_label)
                                    const fontSize = isJackpot ? 24 : isLongLabel ? 16 : 22
                                    const textRadius = 180
                                    const iconRadius = 114
                                    const rarityColor = RARITY_META[slice.rarity]?.color ?? RARITY_META.common.color

                                    return (
                                        <g
                                            key={`${slice.key}-${idx}`}
                                            style={{
                                                opacity: isDimmed ? 0.8 : 1,
                                                transition: prefersReducedMotion ? 'none' : 'opacity 260ms ease',
                                            }}
                                        >
                                            {/* Radial gradient slice fill with 1px subtle separator */}
                                            <path
                                                d={wedgePath(260, 260, 238, startDeg, endDeg)}
                                                fill={sliceFill}
                                                stroke={WEDGE_SEPARATOR}
                                                strokeWidth='1'
                                            />

                                            {/* Winning segment 1.5px white inner stroke */}
                                            {isWin && (
                                                <motion.path
                                                    d={wedgePath(260, 260, 236.5, startDeg + 0.35, endDeg - 0.35)}
                                                    fill='none'
                                                    stroke='#FFFFFF'
                                                    strokeWidth='1.5'
                                                    initial={{ opacity: 0.7 }}
                                                    animate={
                                                        prefersReducedMotion
                                                            ? { opacity: 1 }
                                                            : { opacity: [0.7, 1, 0.7] }
                                                    }
                                                    transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
                                                />
                                            )}

                                            {/* Fixed-radius icon, tabular label, and outer rarity marker tick */}
                                            <g transform={`translate(260, 260) rotate(${midDeg})`}>
                                                <PrizeSvgIcon
                                                    prizeType={slice.type}
                                                    isJackpot={isJackpot}
                                                    x={iconRadius}
                                                    y={0}
                                                    rotateDeg={flipText ? 180 : 0}
                                                    size={18}
                                                    strokeWidth={1.5}
                                                    color={isJackpot ? JACKPOT_INK : 'rgba(255,255,255,0.75)'}
                                                    plain
                                                />

                                                <text
                                                    x={textRadius}
                                                    y='0.5'
                                                    transform={flipText ? `rotate(180 ${textRadius} 0)` : undefined}
                                                    textAnchor='middle'
                                                    dominantBaseline='central'
                                                    fill={isJackpot ? JACKPOT_INK : 'rgba(255,255,255,0.94)'}
                                                    fontSize={fontSize}
                                                    fontWeight='600'
                                                    letterSpacing={isLongLabel ? '0.02em' : '0em'}
                                                    style={{
                                                        fontFamily: '"Geist", "DM Sans", ui-sans-serif, system-ui, sans-serif',
                                                        fontVariantNumeric: 'tabular-nums',
                                                        filter: 'none',
                                                    }}
                                                >
                                                    {slice.short_label}
                                                </text>

                                                <rect
                                                    x={226}
                                                    y={-1}
                                                    width={10}
                                                    height={2}
                                                    rx={1}
                                                    fill={rarityColor}
                                                />
                                            </g>
                                        </g>
                                    )
                                })}
                                {/* Dark metal studs at wedge boundaries */}
                                {safeSlices.map((slice, idx) => {
                                    const boundaryDeg = idx * sliceDeg - 90 - sliceDeg / 2
                                    const rad = (boundaryDeg * Math.PI) / 180
                                    const sx = 260 + 248.5 * Math.cos(rad)
                                    const sy = 260 + 248.5 * Math.sin(rad)
                                    return (
                                        <g key={`stud-${slice.key}-${idx}`}>
                                            <circle
                                                cx={sx.toFixed(3)}
                                                cy={sy.toFixed(3)}
                                                r='2.2'
                                                fill='url(#wheel-stud-metal)'
                                                stroke='#0B0F1B'
                                                strokeWidth='0.6'
                                            />
                                            <circle
                                                cx={(sx - 0.65).toFixed(3)}
                                                cy={(sy - 0.65).toFixed(3)}
                                                r='0.6'
                                                fill='rgba(255,255,255,0.4)'
                                            />
                                        </g>
                                    )
                                })}
                            </svg>
                        </div>

                        {/* Layer 1B Overlay: Static Rim Inner Shadow & 1.5px Champagne Ring */}
                        <svg
                            viewBox='0 0 520 520'
                            width='100%'
                            height='100%'
                            className='pointer-events-none absolute inset-0 block w-full h-full z-[3]'
                            aria-hidden='true'
                        >
                            <defs>
                                <radialGradient id='wheel-inner-shadow' cx='260' cy='260' r='239' gradientUnits='userSpaceOnUse'>
                                    <stop offset='93%' stopColor='#000000' stopOpacity='0' />
                                    <stop offset='100%' stopColor='#000000' stopOpacity='0.5' />
                                </radialGradient>
                            </defs>
                            <circle cx='260' cy='260' r='239' fill='url(#wheel-inner-shadow)' />
                            <circle
                                cx='260'
                                cy='260'
                                r='238.25'
                                fill='none'
                                stroke={CHAMPAGNE_RING}
                                strokeOpacity='0.7'
                                strokeWidth='1.5'
                            />
                        </svg>

                        {/* Layer 1C: Champagne Radial Center Hub (~22% of wheel diameter = 114px) */}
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
                                            : isOffline
                                                ? 'Wheel offline'
                                                : 'Daily Wheel locked'
                                }
                                whileTap={canSpin && !isSpinning && !prefersReducedMotion ? { scale: 0.95 } : undefined}
                                animate={
                                    canSpin && !isSpinning && !prefersReducedMotion
                                        ? {
                                              scale: [1, 1.035, 1],
                                          }
                                        : undefined
                                }
                                transition={
                                    canSpin && !isSpinning && !prefersReducedMotion
                                        ? { repeat: Infinity, duration: 1.8, repeatDelay: 2.4, ease: 'easeInOut' }
                                        : { duration: 0.15 }
                                }
                                className={`pointer-events-auto relative w-[72px] h-[72px] sm:w-[96px] sm:h-[96px] lg:w-[114px] lg:h-[114px] rounded-full flex flex-col items-center justify-center border-[3px] transition-[filter] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1226] ${
                                    canSpin && !isSpinning ? 'cursor-pointer' : 'cursor-not-allowed'
                                } ${isHubDimmed ? 'brightness-[0.85]' : ''}`}
                                style={{
                                    borderColor: HUB_RING,
                                    background: `radial-gradient(circle at 38% 32%, ${HUB_OUTER} 0%, ${HUB_INNER} 100%)`,
                                    boxShadow: '0 6px 16px rgba(0,0,0,0.5)',
                                }}
                            >
                                {/* Subtle champagne-bronze inner ring */}
                                <span
                                    aria-hidden='true'
                                    className='pointer-events-none absolute inset-[6px] rounded-full border'
                                    style={{ borderColor: HUB_RING }}
                                />
                                {isHubDimmed ? (
                                    <div className='relative z-10 flex flex-col items-center gap-0.5 text-[#1A1100]'>
                                        <Lock className='w-5 h-5 sm:w-6 sm:h-6' aria-hidden='true' />
                                        <span className='text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.16em]'>
                                            {isOffline ? 'OFFLINE' : 'LOCKED'}
                                        </span>
                                    </div>
                                ) : (
                                    <div className='relative z-10 flex flex-col items-center gap-0.5 text-[#1A1100]'>
                                        <svg
                                            viewBox='0 0 245.25 214.5'
                                            className='w-7 h-6 sm:w-9 sm:h-8'
                                            fill='currentColor'
                                            aria-hidden='true'
                                        >
                                            <path d={VERTEX_LOGO_PATH} />
                                        </svg>
                                        <span className='text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.18em] pl-[0.18em]'>
                                            {isSpinning ? '···' : twoXActive ? '2× SPIN' : 'SPIN'}
                                        </span>
                                    </div>
                                )}
                            </motion.button>
                        </div>

                        {/* Layer 1D: Flat Champagne Pointer Overlapping Top Rim */}
                        <div
                            ref={pointerRef}
                            aria-hidden='true'
                            className='pointer-events-none absolute -top-[16px] left-1/2 z-30'
                            style={{
                                transform: 'translateX(-50%) rotate(0deg)',
                                transformOrigin: '50% 22%',
                            }}
                        >
                            <svg
                                width='48'
                                height='46'
                                viewBox='0 0 48 46'
                                className='block overflow-visible'
                                style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.5))' }}
                            >
                                <polygon
                                    points='24,43 4,4 44,4'
                                    fill='#EBCB6F'
                                    stroke='#F5DF98'
                                    strokeWidth='1'
                                    strokeLinejoin='round'
                                />
                            </svg>
                        </div>
                    </div>

                    {/* Physical Dark Metal Wheel Stand / Base */}
                    <svg
                        viewBox='0 0 280 34'
                        className='relative z-[5] -mt-6 w-[220px] sm:w-[270px] h-auto block'
                        aria-hidden='true'
                    >
                        <path d='M 46 0 L 234 0 L 252 24 L 28 24 Z' fill={STAND_METAL} />
                        <rect x='14' y='22' width='252' height='12' rx='6' fill={STAND_METAL} />
                        <rect x='20' y='22.5' width='240' height='1' rx='0.5' fill='rgba(255,255,255,0.12)' />
                    </svg>

                    {/* Soft Elliptical Floor Shadow Under Stand */}
                    <div
                        aria-hidden='true'
                        className='pointer-events-none relative z-0 -mt-1 w-[240px] sm:w-[290px] h-3 rounded-full'
                        style={{
                            background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 72%)',
                        }}
                    />
                </div>
            </div>
        )
    }
)

WheelCanvas3D.displayName = 'WheelCanvas3D'
export default WheelCanvas3D
