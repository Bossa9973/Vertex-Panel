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
 * Resilient canonical 16-slice fallback matching config/rewards.php.
 * Spaced so no two adjacent wedges share a rarity and the Mythic Jackpot stands alone at index 0.
 */
export const DEFAULT_WHEEL_SLICES: WheelSlice[] = [
    { index: 0, key: 'bolts_8000', label: '8,000 BOLTs', short_label: '8K', type: 'bolts', rarity: 'mythic' },
    { index: 1, key: 'bolts_25', label: '25 BOLTs', short_label: '25', type: 'bolts', rarity: 'common' },
    { index: 2, key: 'two_x_token', label: '2× Spin', short_label: '2×', type: 'two_x_token', rarity: 'rare' },
    { index: 3, key: 'bolts_150', label: '150 BOLTs', short_label: '150', type: 'bolts', rarity: 'uncommon' },
    { index: 4, key: 'vps_voucher_15', label: '-15% VPS', short_label: '-15%', type: 'vps_voucher', rarity: 'epic' },
    { index: 5, key: 'bolts_50', label: '50 BOLTs', short_label: '50', type: 'bolts', rarity: 'common' },
    { index: 6, key: 'vps_nano_pass', label: 'Free VPS Nano Pass', short_label: 'NANO', type: 'vps_nano_pass', rarity: 'legendary' },
    { index: 7, key: 'wheel_recharge', label: 'Recharge', short_label: 'RESET', type: 'wheel_recharge', rarity: 'rare' },
    { index: 8, key: 'lucky_crate_small', label: 'Crate', short_label: '50-300', type: 'lucky_crate', rarity: 'uncommon' },
    { index: 9, key: 'bolts_75', label: '75 BOLTs', short_label: '75', type: 'bolts', rarity: 'common' },
    { index: 10, key: 'site_slot_1', label: '+1 Extra Site Slot', short_label: '+1 SLOT', type: 'site_slot', rarity: 'epic' },
    { index: 11, key: 'bolts_250', label: '250 BOLTs', short_label: '250', type: 'bolts', rarity: 'uncommon' },
    { index: 12, key: 'bolts_1000', label: '1,000 BOLTs', short_label: '1K', type: 'bolts', rarity: 'legendary' },
    { index: 13, key: 'bolts_100', label: '100 BOLTs', short_label: '100', type: 'bolts', rarity: 'common' },
    { index: 14, key: 'vps_voucher_20', label: '-20% VPS Voucher', short_label: '-20%', type: 'vps_voucher', rarity: 'epic' },
    { index: 15, key: 'vps_days_3', label: '+3 Days', short_label: '+3D', type: 'vps_days', rarity: 'rare' },
]

// Canonical Vertex "V" mark path from elements/Logo.tsx
const VERTEX_LOGO_PATH =
    'm9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0'

// Strict 2-color flat palette (Tailwind blue-600 + deep navy) + solid gold Jackpot
const SLICE_BLUE = '#2563EB'
const SLICE_DEEP_NAVY = '#0A1A3F'
const SLICE_JACKPOT_GOLD = '#FBBF24'
const RIM_BLUE = '#1D4ED8'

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

const SliceIcon: React.FC<{
    slice: WheelSlice
    x: number
    y: number
    rotateDeg: number
}> = ({ slice, x, y, rotateDeg }) => {
    const isJackpot = slice.rarity === 'mythic'
    return (
        <PrizeSvgIcon
            prizeType={slice.type}
            isJackpot={isJackpot}
            x={x}
            y={y}
            rotateDeg={rotateDeg}
            color={isJackpot ? SLICE_DEEP_NAVY : '#FFFFFF'}
            boltCircleBg='#FFFFFF'
            boltIconColor={SLICE_DEEP_NAVY}
        />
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
        const visCleanupRef = useRef<(() => void) | null>(null)

        const [winSlice, setWinSlice] = useState<number | null>(null)

        useEffect(() => {
            return () => {
                if (rafRef.current) cancelAnimationFrame(rafRef.current)
                if (handoffTimerRef.current) window.clearTimeout(handoffTimerRef.current)
                visCleanupRef.current?.()
                visCleanupRef.current = null
            }
        }, [])

        useImperativeHandle(
            ref,
            () => ({
                spinToSlice(sliceIndex: number, isBigWin: boolean): Promise<void> {
                    return new Promise(resolve => {
                        if (rafRef.current) cancelAnimationFrame(rafRef.current)
                        if (handoffTimerRef.current) window.clearTimeout(handoffTimerRef.current)
                        visCleanupRef.current?.()
                        visCleanupRef.current = null

                        const matchedPos = safeSlices.findIndex(s => s.index === sliceIndex)
                        const clampedIdx =
                            matchedPos >= 0
                                ? matchedPos
                                : ((Math.round(sliceIndex) % sliceCount) + sliceCount) % sliceCount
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
                        const overshootDeg = 2.2

                        const durationMs = isBigWin ? 5900 : 5200
                        const t0 = performance.now()
                        let lastNow = t0
                        let lastPegIndex = Math.floor((startRot + sliceDeg / 2) / sliceDeg)
                        let flapAngle = 0
                        let flapVel = 0

                        const frame = (now: number) => {
                            if (document.hidden) {
                                rafRef.current = null
                                return
                            }
                            const dt = Math.min(0.032, Math.max(0.004, (now - lastNow) / 1000))
                            lastNow = now

                            const rawT = Math.min(1, (now - t0) / durationMs)
                            const power = isBigWin ? 4.3 : 3.95
                            const baseEased = 1 - Math.pow(1 - rawT, power)
                            // Subtle damped overshoot-and-settle at the tail of the deceleration curve
                            let overshootOffset = 0
                            if (rawT > 0.82 && rawT < 1) {
                                const u = (rawT - 0.82) / 0.18
                                overshootOffset = Math.sin(u * Math.PI) * Math.exp(-u * 1.4) * overshootDeg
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
                                rafRef.current = null
                                visCleanupRef.current?.()
                                visCleanupRef.current = null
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

                        const onVisChange = () => {
                            if (document.hidden) {
                                if (rafRef.current) {
                                    cancelAnimationFrame(rafRef.current)
                                    rafRef.current = null
                                }
                            } else if (!rafRef.current) {
                                lastNow = performance.now()
                                rafRef.current = requestAnimationFrame(frame)
                            }
                        }
                        document.addEventListener('visibilitychange', onVisChange)
                        visCleanupRef.current = () => document.removeEventListener('visibilitychange', onVisChange)

                        if (!document.hidden) {
                            rafRef.current = requestAnimationFrame(frame)
                        }
                    })
                },
            }),
            [safeSlices, sliceCount, sliceDeg, onSpinStateChange, onActiveSliceChange, prefersReducedMotion]
        )

        const isHubDimmed = (!canSpin && !isSpinning) || isOffline

        return (
            <div className='relative flex flex-col items-center justify-center pt-3 pb-1 select-none w-full'>
                {/* Soft radial blue glow only — no grid or stars */}
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] lg:w-[min(580px,70vh)] lg:h-[min(580px,70vh)] rounded-full z-0'
                    style={{
                        background: 'radial-gradient(circle, rgba(37,99,235,0.22) 0%, rgba(37,99,235,0) 68%)',
                    }}
                />

                {/* Wheel + Physical Stand (offline keeps >= 85% brightness, zero desaturation) */}
                <div className={`relative z-10 flex flex-col items-center ${isOffline ? 'brightness-[0.90]' : ''}`}>
                    {/* Main Circular Wheel (fits above the fold at 1440x900 & 1366x768) */}
                    <div className='relative z-10 w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] lg:w-[min(520px,62vh)] lg:h-[min(520px,62vh)] shrink-0 rounded-full'>
                        {/* Layer 1A: Thick Glossy Blue Rim (~7% of wheel radius = 19px on r=260) */}
                        <svg
                            viewBox='0 0 520 520'
                            width='100%'
                            height='100%'
                            className='absolute inset-0 block w-full h-full z-[1]'
                            aria-hidden='true'
                        >
                            <defs>
                                <linearGradient id='vtx-wheel-rim-gloss' x1='12%' y1='8%' x2='88%' y2='92%'>
                                    <stop offset='0%' stopColor='#3B82F6' />
                                    <stop offset='42%' stopColor={RIM_BLUE} />
                                    <stop offset='100%' stopColor='#1E3A8A' />
                                </linearGradient>
                            </defs>
                            <circle cx='260' cy='260' r='258' fill='url(#vtx-wheel-rim-gloss)' />
                            {/* Glossy top-left rim highlight arc */}
                            <path
                                d='M 42 170 A 244 244 0 0 1 398 58'
                                fill='none'
                                stroke='#93C5FD'
                                strokeOpacity='0.72'
                                strokeWidth='4.5'
                                strokeLinecap='round'
                            />
                            {/* Crisp inner rim bezel */}
                            <circle cx='260' cy='260' r='239' fill={SLICE_DEEP_NAVY} />
                        </svg>

                        {/* Layer 1B: GPU-Composited Rotating Flat Segment Disc */}
                        <div
                            ref={wheelDiscRef}
                            className='absolute inset-0 z-[2] will-change-transform'
                            style={{ transformOrigin: '50% 50%', transform: 'rotate3d(0, 0, 1, 0deg)' }}
                        >
                            <svg viewBox='0 0 520 520' width='100%' height='100%' className='block w-full h-full'>
                                {safeSlices.map((slice, idx) => {
                                    // Index 0 (8K Jackpot) centered at 12 o'clock (-90deg)
                                    const midDeg = idx * sliceDeg - 90
                                    const startDeg = midDeg - sliceDeg / 2
                                    const endDeg = midDeg + sliceDeg / 2
                                    const normMid = ((midDeg % 360) + 360) % 360
                                    // Bottom half (0deg..180deg clockwise from 3 o'clock): flip 180deg so labels stay upright
                                    const isBottomHalf = normMid > 0 && normMid < 180
                                    // Tangential angle so label sits perpendicular to radius (upright at 12 o'clock)
                                    const wedgeRot = midDeg + 90

                                    const isJackpot = slice.rarity === 'mythic'
                                    const isEvenBlue = idx % 2 === 0
                                    const isWin = winSlice === idx
                                    const hasWin = winSlice !== null
                                    const isDimmed = hasWin && !isWin

                                    const sliceFill = isJackpot
                                        ? SLICE_JACKPOT_GOLD
                                        : isEvenBlue
                                            ? SLICE_BLUE
                                            : SLICE_DEEP_NAVY

                                    const rarityDotColor = RARITY_META[slice.rarity]?.color ?? '#94A3B8'
                                    const labelLen = slice.short_label.length
                                    const fontSize = isJackpot ? 22 : labelLen >= 6 ? 17.5 : labelLen >= 5 ? 18 : labelLen >= 4 ? 19 : 21
                                    const dotRadius = 224
                                    const textRadius = 194
                                    const iconRadius = 146

                                    return (
                                        <g
                                            key={`${slice.key}-${idx}`}
                                            style={{
                                                opacity: isDimmed ? 0.55 : 1,
                                                transition: prefersReducedMotion ? 'none' : 'opacity 260ms ease',
                                            }}
                                        >
                                            {/* Solid flat slice fill + thin separator */}
                                            <path
                                                d={wedgePath(260, 260, 238, startDeg, endDeg)}
                                                fill={sliceFill}
                                                stroke='#07122B'
                                                strokeWidth='1.4'
                                            />

                                            {/* Winning segment crisp highlight pulse */}
                                            {isWin && (
                                                <motion.path
                                                    d={wedgePath(260, 260, 237, startDeg + 0.4, endDeg - 0.4)}
                                                    fill='rgba(255,255,255,0.2)'
                                                    stroke='#FFFFFF'
                                                    strokeWidth='2.5'
                                                    initial={{ opacity: 0.4 }}
                                                    animate={
                                                        prefersReducedMotion
                                                            ? { opacity: 0.75 }
                                                            : { opacity: [0.35, 1, 0.35] }
                                                    }
                                                    transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
                                                />
                                            )}

                                            {/* Wedge content: small rarity dot near outer rim, upright label at outer edge, prizeIcons icon below */}
                                            <g transform={`translate(260, 260) rotate(${wedgeRot})`}>
                                                {/* Small rarity indicator dot only */}
                                                {!isJackpot && (
                                                    <circle
                                                        cx='0'
                                                        cy={-dotRadius}
                                                        r='3.6'
                                                        fill={rarityDotColor}
                                                        stroke='#07122B'
                                                        strokeWidth='1'
                                                    />
                                                )}

                                                {/* Upright semibold label at outer edge (flipped 180deg in bottom half) */}
                                                <text
                                                    x='0'
                                                    y={-textRadius}
                                                    transform={isBottomHalf ? `rotate(180 0 ${-textRadius})` : undefined}
                                                    textAnchor='middle'
                                                    dominantBaseline='central'
                                                    fill={isJackpot ? SLICE_DEEP_NAVY : '#FFFFFF'}
                                                    fontSize={fontSize}
                                                    fontWeight='600'
                                                    letterSpacing={labelLen >= 5 ? '-0.03em' : '-0.01em'}
                                                    style={{
                                                        fontFamily: '"Geist", "DM Sans", ui-sans-serif, system-ui, sans-serif',
                                                        fontVariantNumeric: 'tabular-nums',
                                                        filter: isJackpot
                                                            ? 'none'
                                                            : 'drop-shadow(0px 2px 0px rgba(5, 12, 28, 0.92))',
                                                    }}
                                                >
                                                    {slice.short_label}
                                                </text>

                                                {/* Icon from prizeIcons below label (BOLT icons in a white circle) */}
                                                <SliceIcon
                                                    slice={slice}
                                                    x={0}
                                                    y={-iconRadius}
                                                    rotateDeg={isBottomHalf ? 180 : 0}
                                                />
                                            </g>
                                        </g>
                                    )
                                })}
                            </svg>
                        </div>

                        {/* Layer 1C: Gold Coin Center Hub with Vertex "V" */}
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
                                className={`pointer-events-auto relative w-[72px] h-[72px] sm:w-[92px] sm:h-[92px] lg:w-[108px] lg:h-[108px] rounded-full flex flex-col items-center justify-center border-[3px] border-[#B8860B] transition-[filter] duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A1A3F] ${
                                    canSpin && !isSpinning ? 'cursor-pointer' : 'cursor-not-allowed'
                                } ${isHubDimmed ? 'brightness-[0.88]' : ''}`}
                                style={{
                                    backgroundColor: SLICE_JACKPOT_GOLD,
                                    boxShadow:
                                        '0 6px 18px rgba(0,0,0,0.45), inset 0 3px 0 rgba(255,235,140,0.85), inset 0 -3px 0 rgba(160,115,0,0.55)',
                                }}
                            >
                                {/* Thin darker gold inner ring */}
                                <span
                                    aria-hidden='true'
                                    className='pointer-events-none absolute inset-[6px] rounded-full border border-[#B8860B]'
                                />
                                {isHubDimmed ? (
                                    <div className='relative z-10 flex flex-col items-center gap-0.5 text-[#3B2800]'>
                                        <Lock className='w-5 h-5 sm:w-6 sm:h-6' aria-hidden='true' />
                                        <span className='text-[9px] sm:text-[10px] font-extrabold uppercase tracking-[0.16em]'>
                                            {isOffline ? 'OFFLINE' : 'LOCKED'}
                                        </span>
                                    </div>
                                ) : (
                                    <div className='relative z-10 flex flex-col items-center gap-0.5 text-[#3B2800]'>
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

                        {/* Layer 1D: Bigger Faceted Gold Pointer Overlapping Top Rim */}
                        <div
                            ref={pointerRef}
                            aria-hidden='true'
                            className='pointer-events-none absolute -top-[18px] left-1/2 z-30'
                            style={{
                                transform: 'translateX(-50%) rotate(0deg)',
                                transformOrigin: '50% 20%',
                            }}
                        >
                            <svg
                                width='54'
                                height='52'
                                viewBox='0 0 54 52'
                                className='block overflow-visible'
                                style={{ filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.65))' }}
                            >
                                <polygon points='27,48 5,5 27,5' fill='#FDE047' />
                                <polygon points='27,48 27,5 49,5' fill='#D97706' />
                                <polygon
                                    points='27,48 5,5 49,5'
                                    fill='none'
                                    stroke='#8C6200'
                                    strokeWidth='1.75'
                                    strokeLinejoin='round'
                                />
                                <circle cx='27' cy='12' r='3.5' fill='#FEF9C3' stroke='#8C6200' strokeWidth='1.2' />
                            </svg>
                        </div>
                    </div>

                    {/* Small Clean Blue Wheel Stand / Base */}
                    <svg
                        viewBox='0 0 280 34'
                        className='relative z-[5] -mt-5 w-[200px] sm:w-[240px] h-auto block'
                        aria-hidden='true'
                    >
                        <path d='M 54 0 L 226 0 L 244 21 L 36 21 Z' fill='#1E40AF' />
                        <rect x='20' y='19' width='240' height='11' rx='5.5' fill={RIM_BLUE} />
                        <rect x='28' y='21' width='224' height='2' rx='1' fill='#93C5FD' opacity='0.5' />
                    </svg>

                    {/* Clean Elliptical Shadow Under Stand */}
                    <div
                        aria-hidden='true'
                        className='pointer-events-none relative z-0 -mt-1 w-[210px] sm:w-[250px] h-3 rounded-full'
                        style={{
                            background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 74%)',
                        }}
                    />
                </div>
            </div>
        )
    }
)

WheelCanvas3D.displayName = 'WheelCanvas3D'
export default WheelCanvas3D
