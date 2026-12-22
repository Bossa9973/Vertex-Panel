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

// Desaturated quiet-luxury palette (radial gradients <= 8% delta, champagne gold jackpot only)
const SLICE_JACKPOT_INK = '#1A1100'
const CHAMPAGNE = '#EBCB6F'
const COMMON_TICK_GRAY = '#94A3B8'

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
            size={20}
            strokeWidth={1.5}
            plain={true}
            color={isJackpot ? 'rgba(26, 17, 0, 0.78)' : 'rgba(255, 255, 255, 0.70)'}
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
            <div className='relative flex flex-col items-center justify-center pt-2 pb-1 select-none w-full'>
                {/* Soft neutral spotlight (wheel reads as a physical object on a dark table) */}
                <div
                    aria-hidden='true'
                    className='pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] lg:w-[min(580px,70vh)] lg:h-[min(580px,70vh)] rounded-full z-0'
                    style={{
                        background: 'radial-gradient(circle, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0) 70%)',
                    }}
                />

                {/* Wheel + Dark Metal Stand */}
                <div className={`relative z-10 flex flex-col items-center ${isOffline ? 'brightness-[0.90]' : ''}`}>
                    {/* Main Circular Wheel (320px mobile, min(520px, 62vh) desktop — fully above the fold) */}
                    <div className='relative z-10 w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] lg:w-[min(520px,62vh)] lg:h-[min(520px,62vh)] shrink-0 rounded-full'>
                        {/* Layer 1A: Dark Anodized Metal Rim + Thin Champagne Ring + 16 Boundary Studs */}
                        <svg
                            viewBox='0 0 520 520'
                            width='100%'
                            height='100%'
                            className='absolute inset-0 block w-full h-full z-[1]'
                            aria-hidden='true'
                        >
                            <defs>
                                <linearGradient id='vtx-rim-metal' x1='12%' y1='8%' x2='88%' y2='92%'>
                                    <stop offset='0%' stopColor='#2B3550' />
                                    <stop offset='48%' stopColor='#1A2136' />
                                    <stop offset='100%' stopColor='#151B2C' />
                                </linearGradient>
                                <radialGradient id='vtx-stud-metal' cx='32%' cy='30%' r='70%'>
                                    <stop offset='0%' stopColor='#3B4666' />
                                    <stop offset='100%' stopColor='#151B2C' />
                                </radialGradient>
                            </defs>
                            {/* Outer anodized metal rim */}
                            <circle cx='260' cy='260' r='258' fill='url(#vtx-rim-metal)' />
                            {/* 1px top-left machined highlight */}
                            <path
                                d='M 44 166 A 248 248 0 0 1 404 56'
                                fill='none'
                                stroke='rgba(255,255,255,0.18)'
                                strokeWidth='1.2'
                                strokeLinecap='round'
                            />
                            {/* Inner rim well & subtle inner shadow */}
                            <circle cx='260' cy='260' r='239' fill='#0B1226' />
                            <circle
                                cx='260'
                                cy='260'
                                r='239.5'
                                fill='none'
                                stroke='rgba(0,0,0,0.55)'
                                strokeWidth='2'
                            />
                            {/* Thin champagne inner ring (1.5px, #EBCB6F at 70%) */}
                            <circle
                                cx='260'
                                cy='260'
                                r='245.5'
                                fill='none'
                                stroke={CHAMPAGNE}
                                strokeOpacity='0.70'
                                strokeWidth='1.5'
                            />
                            {/* 16 dark metal studs aligned to wedge boundaries */}
                            {safeSlices.map((_, idx) => {
                                const boundaryDeg = idx * sliceDeg - 90 - sliceDeg / 2
                                const rad = (boundaryDeg * Math.PI) / 180
                                const sx = 260 + 245.5 * Math.cos(rad)
                                const sy = 260 + 245.5 * Math.sin(rad)
                                return (
                                    <circle
                                        key={`stud-${idx}`}
                                        cx={sx.toFixed(2)}
                                        cy={sy.toFixed(2)}
                                        r='2.2'
                                        fill='url(#vtx-stud-metal)'
                                        stroke='rgba(255,255,255,0.22)'
                                        strokeWidth='0.8'
                                    />
                                )
                            })}
                        </svg>

                        {/* Layer 1B: GPU-Composited Rotating Segment Disc */}
                        <div
                            ref={wheelDiscRef}
                            className='absolute inset-0 z-[2] will-change-transform'
                            style={{ transformOrigin: '50% 50%', transform: 'rotate3d(0, 0, 1, 0deg)' }}
                        >
                            <svg viewBox='0 0 520 520' width='100%' height='100%' className='block w-full h-full'>
                                <defs>
                                    {/* Wedge A: #0B1226 center -> #0F1830 outer (<=8% delta) */}
                                    <radialGradient id='vtx-wedge-a' cx='260' cy='260' r='238' gradientUnits='userSpaceOnUse'>
                                        <stop offset='20%' stopColor='#0B1226' />
                                        <stop offset='100%' stopColor='#0F1830' />
                                    </radialGradient>
                                    {/* Wedge B: #17327A center -> #1D3F8F outer (<=8% delta) */}
                                    <radialGradient id='vtx-wedge-b' cx='260' cy='260' r='238' gradientUnits='userSpaceOnUse'>
                                        <stop offset='20%' stopColor='#17327A' />
                                        <stop offset='100%' stopColor='#1D3F8F' />
                                    </radialGradient>
                                    {/* Jackpot wedge: champagne gold #D9B24E -> #EBCB6F */}
                                    <radialGradient id='vtx-wedge-jackpot' cx='260' cy='260' r='238' gradientUnits='userSpaceOnUse'>
                                        <stop offset='20%' stopColor='#D9B24E' />
                                        <stop offset='100%' stopColor='#EBCB6F' />
                                    </radialGradient>
                                </defs>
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
                                    const isEvenB = idx % 2 === 0
                                    const isWin = winSlice === idx
                                    const hasWin = winSlice !== null
                                    const isDimmed = hasWin && !isWin

                                    const sliceFill = isJackpot
                                        ? 'url(#vtx-wedge-jackpot)'
                                        : isEvenB
                                            ? 'url(#vtx-wedge-b)'
                                            : 'url(#vtx-wedge-a)'

                                    const rarityTickColor =
                                        slice.rarity === 'common'
                                            ? COMMON_TICK_GRAY
                                            : RARITY_META[slice.rarity]?.color ?? COMMON_TICK_GRAY

                                    const labelLen = slice.short_label.length
                                    const isTextLabel = labelLen >= 4 && !/^\d+K?$/.test(slice.short_label)
                                    const fontSize = isJackpot
                                        ? 24
                                        : isTextLabel
                                            ? labelLen >= 6
                                                ? 17
                                                : 18
                                            : 22.5
                                    const textRadius = 192
                                    const iconRadius = 148

                                    return (
                                        <g
                                            key={`${slice.key}-${idx}`}
                                            style={{
                                                opacity: isDimmed ? 0.8 : 1,
                                                transition: prefersReducedMotion ? 'none' : 'opacity 260ms ease',
                                            }}
                                        >
                                            {/* Desaturated radial wedge fill + 1px white/10 hairline separator */}
                                            <path
                                                d={wedgePath(260, 260, 238, startDeg, endDeg)}
                                                fill={sliceFill}
                                                stroke='rgba(255,255,255,0.10)'
                                                strokeWidth='1'
                                            />

                                            {/* Winning segment: clean 1.5px white inner stroke, no fill flash */}
                                            {isWin && (
                                                <path
                                                    d={wedgePath(260, 260, 236.5, startDeg + 0.35, endDeg - 0.35)}
                                                    fill='none'
                                                    stroke='#FFFFFF'
                                                    strokeWidth='1.5'
                                                />
                                            )}

                                            {/* Wedge content: 2x10px radial rarity tick, upright label, 20px stroke-1.5 icon */}
                                            <g transform={`translate(260, 260) rotate(${wedgeRot})`}>
                                                {/* 2px x 10px radial rarity tick on outer wedge edge */}
                                                {!isJackpot && (
                                                    <rect
                                                        x='-1'
                                                        y='-235'
                                                        width='2'
                                                        height='10'
                                                        rx='1'
                                                        fill={rarityTickColor}
                                                    />
                                                )}

                                                {/* Upright Geist 600 label at identical radial position (zero text shadow) */}
                                                <text
                                                    x='0'
                                                    y={-textRadius}
                                                    transform={isBottomHalf ? `rotate(180 0 ${-textRadius})` : undefined}
                                                    textAnchor='middle'
                                                    dominantBaseline='central'
                                                    fill={isJackpot ? SLICE_JACKPOT_INK : 'rgba(255,255,255,0.94)'}
                                                    fontSize={fontSize}
                                                    fontWeight='600'
                                                    letterSpacing={isTextLabel ? '0.02em' : '-0.02em'}
                                                    style={{
                                                        fontFamily: '"Geist", -apple-system, BlinkMacSystemFont, sans-serif',
                                                        fontVariantNumeric: 'tabular-nums',
                                                    }}
                                                >
                                                    {slice.short_label}
                                                </text>

                                                {/* 20px stroke-1.5 icon from prizeIcons (white at 70%, no circles/badges) */}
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

                        {/* Layer 1C: Flat Champagne Coin Center Hub (22% diameter) with Embossed "V" */}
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
                                className={`pointer-events-auto relative w-[22%] h-[22%] min-w-[68px] min-h-[68px] rounded-full flex flex-col items-center justify-center border border-[#9E7B26] transition-[filter] duration-200 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-[3px] ${
                                    canSpin && !isSpinning ? 'cursor-pointer' : 'cursor-not-allowed'
                                } ${isHubDimmed ? 'brightness-[0.55]' : ''}`}
                                style={{
                                    background: 'radial-gradient(circle at 38% 32%, #EBCB6F 0%, #D2AA48 100%)',
                                    boxShadow: '0 6px 16px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.35)',
                                }}
                            >
                                {/* 1px darker engraved inner ring */}
                                <span
                                    aria-hidden='true'
                                    className='pointer-events-none absolute inset-[5px] rounded-full border'
                                    style={{ borderColor: 'rgba(142, 109, 30, 0.7)' }}
                                />
                                {isHubDimmed ? (
                                    <div
                                        className='relative z-10 flex flex-col items-center gap-1'
                                        style={{ color: 'rgba(59, 40, 0, 0.9)' }}
                                    >
                                        <Lock className='w-4 h-4' strokeWidth={1.75} aria-hidden='true' />
                                        <span className='text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em]'>
                                            {isOffline ? 'OFFLINE' : 'LOCKED'}
                                        </span>
                                    </div>
                                ) : (
                                    <div
                                        className='relative z-10 flex flex-col items-center gap-0.5'
                                        style={{ color: 'rgba(59, 40, 0, 0.85)' }}
                                    >
                                        <svg
                                            viewBox='0 0 245.25 214.5'
                                            className='w-6 h-5 sm:w-8 sm:h-7'
                                            fill='currentColor'
                                            aria-hidden='true'
                                        >
                                            <path d={VERTEX_LOGO_PATH} />
                                        </svg>
                                        <span className='text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] pl-[0.16em]'>
                                            {isSpinning ? '···' : twoXActive ? '2× SPIN' : 'SPIN'}
                                        </span>
                                    </div>
                                )}
                            </motion.button>
                        </div>

                        {/* Layer 1D: Slim Champagne Pointer Overlapping Rim by 8px */}
                        <div
                            ref={pointerRef}
                            aria-hidden='true'
                            className='pointer-events-none absolute -top-[14px] left-1/2 z-30'
                            style={{
                                transform: 'translateX(-50%) rotate(0deg)',
                                transformOrigin: '50% 18%',
                            }}
                        >
                            <svg
                                width='26'
                                height='34'
                                viewBox='0 0 26 34'
                                className='block overflow-visible'
                                style={{ filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.55))' }}
                            >
                                <path
                                    d='M 13 31 L 3 5 A 3 3 0 0 1 6 1 L 20 1 A 3 3 0 0 1 23 5 Z'
                                    fill={CHAMPAGNE}
                                    stroke='rgba(255,255,255,0.45)'
                                    strokeWidth='1'
                                    strokeLinejoin='round'
                                />
                                <circle cx='13' cy='7' r='2' fill='#3B2800' fillOpacity='0.55' />
                            </svg>
                        </div>
                    </div>

                    {/* Dark Metal Trapezoid Stand + 1px Top Highlight */}
                    <svg
                        viewBox='0 0 280 30'
                        className='relative z-[5] -mt-4 w-[196px] sm:w-[236px] h-auto block'
                        aria-hidden='true'
                    >
                        <path d='M 64 0 L 216 0 L 236 20 L 44 20 Z' fill='#141A2B' />
                        <rect x='26' y='19' width='228' height='9' rx='4.5' fill='#141A2B' stroke='rgba(255,255,255,0.10)' strokeWidth='1' />
                        <line x1='34' y1='20' x2='246' y2='20' stroke='rgba(255,255,255,0.16)' strokeWidth='1' />
                    </svg>

                    {/* Soft Elliptical Floor Shadow (opacity 0.45) */}
                    <div
                        aria-hidden='true'
                        className='pointer-events-none relative z-0 -mt-1 w-[210px] sm:w-[250px] h-3 rounded-full'
                        style={{
                            opacity: 0.45,
                            background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 72%)',
                        }}
                    />
                </div>
            </div>
        )
    }
)

WheelCanvas3D.displayName = 'WheelCanvas3D'
export default WheelCanvas3D
