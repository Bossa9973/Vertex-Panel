import React, { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { RARITY_META, WheelSlice } from './types'
import { soundEngine } from './soundEngine'

export interface WheelCanvas3DHandle {
    spinToSlice: (sliceIndex: number, isBigWin: boolean) => Promise<void>
}

interface WheelCanvas3DProps {
    slices: WheelSlice[]
    canSpin: boolean
    isSpinning: boolean
    twoXActive: boolean
    onSpinClick: () => void
    onSpinStateChange?: (spinning: boolean) => void
}

const SLICE_COUNT = 12
const SLICE_DEG = 360 / SLICE_COUNT // 30deg

// Build SVG wedge path centered at (200, 200), radius 182, starting angle a0..a1 (deg, 0deg = 3 o'clock)
function wedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
    const rad1 = (startDeg * Math.PI) / 180
    const rad2 = (endDeg * Math.PI) / 180
    const x1 = cx + r * Math.cos(rad1)
    const y1 = cy + r * Math.sin(rad1)
    const x2 = cx + r * Math.cos(rad2)
    const y2 = cy + r * Math.sin(rad2)
    return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`
}

export const WheelCanvas3D = React.forwardRef<WheelCanvas3DHandle, WheelCanvas3DProps>(
    ({ slices, canSpin, isSpinning, twoXActive, onSpinClick, onSpinStateChange }, ref) => {
        const rotationRef = useRef<number>(0)
        const wheelGroupRef = useRef<SVGGElement | null>(null)
        const pointerRef = useRef<HTMLDivElement | null>(null)
        const rafRef = useRef<number | null>(null)
        const [activeSlice, setActiveSlice] = useState<number | null>(null)
        const [nearMissPulse, setNearMissPulse] = useState(false)
        const [finalCrawl, setFinalCrawl] = useState(false)
        const [chaseIdx, setChaseIdx] = useState(0)

        // Subtle LED marquee chase loop around metallic bezel
        useEffect(() => {
            const id = window.setInterval(() => {
                setChaseIdx(prev => (prev + 1) % 24)
            }, isSpinning ? 65 : 220)
            return () => window.clearInterval(id)
        }, [isSpinning])

        useEffect(() => {
            return () => {
                if (rafRef.current) cancelAnimationFrame(rafRef.current)
            }
        }, [])

        useImperativeHandle(ref, () => ({
            spinToSlice(sliceIndex: number, isBigWin: boolean): Promise<void> {
                return new Promise(resolve => {
                    if (rafRef.current) cancelAnimationFrame(rafRef.current)
                    onSpinStateChange?.(true)
                    setActiveSlice(null)
                    setNearMissPulse(false)
                    setFinalCrawl(false)
                    soundEngine.playSpinWhoosh()

                    const startRot = rotationRef.current
                    const currentMod = ((startRot % 360) + 360) % 360

                    // Slice i spans [i*30 - 15, i*30 + 15] so its center sits at i*30 deg when rot = 0.
                    // Pointer sits at 0deg (3 o'clock). To put slice i under 0deg: rot % 360 == (360 - i*30) % 360
                    const targetMod = (360 - sliceIndex * SLICE_DEG) % 360
                    let delta = targetMod - currentMod
                    if (delta < 0) delta += 360

                    // Add tiny realistic landing jitter strictly inside safe slice center (+/- 6deg)
                    const jitter = (Math.random() - 0.5) * 12
                    const fullTurns = isBigWin ? 7 : 6
                    const totalDelta = fullTurns * 360 + delta + jitter
                    const endRot = startRot + totalDelta

                    const durationMs = isBigWin ? 6200 : 5200
                    const t0 = performance.now()
                    let lastPegIndex = Math.floor((startRot + SLICE_DEG / 2) / SLICE_DEG)
                    let nearMissFired = false
                    let flapAngle = 0

                    const frame = (now: number) => {
                        const rawT = Math.min(1, (now - t0) / durationMs)
                        // Dramatic casino ease-out curve (fast launch, agonizingly suspenseful finish!)
                        const eased = 1 - Math.pow(1 - rawT, isBigWin ? 4.35 : 4.0)
                        const rot = startRot + totalDelta * eased
                        const prevRot = rotationRef.current
                        rotationRef.current = rot

                        if (wheelGroupRef.current) {
                            wheelGroupRef.current.style.transform = `rotate(${rot}deg)`
                        }

                        // Calculate instantaneous speed ratio for audio pitch & pointer kick
                        const degPerFrame = Math.abs(rot - prevRot)
                        const speedRatio = Math.min(1, degPerFrame / 18)

                        // Final-3-slices suspenseful slow-crawl spotlight
                        if (rawT > 0.78 && rawT < 0.995) {
                            setFinalCrawl(true)
                        }

                        // Detect peg crossing every 30 degrees
                        const pegIndex = Math.floor((rot + SLICE_DEG / 2) / SLICE_DEG)
                        if (pegIndex !== lastPegIndex) {
                            lastPegIndex = pegIndex
                            flapAngle = -Math.min(34, 14 + speedRatio * 20)
                            soundEngine.playTick(speedRatio)
                            if (rawT > 0.6) {
                                soundEngine.vibrate(14)
                            }

                            // Which slice is currently under the 0deg pointer?
                            const norm = ((rot % 360) + 360) % 360
                            const idxUnder = Math.round(((360 - norm) % 360) / SLICE_DEG) % SLICE_COUNT
                            setActiveSlice(idxUnder)

                            // Near-miss tension glow when crawling past Mythic(0) or Legendary(7)
                            const underSlice = slices[idxUnder]
                            if (
                                rawT > 0.72 &&
                                rawT < 0.96 &&
                                underSlice &&
                                (underSlice.rarity === 'mythic' || underSlice.rarity === 'legendary')
                            ) {
                                setNearMissPulse(true)
                                if (!nearMissFired) {
                                    nearMissFired = true
                                    soundEngine.playNearMiss()
                                }
                            } else if (rawT > 0.85 && underSlice?.rarity !== 'mythic') {
                                setNearMissPulse(false)
                            }
                        }

                        // Spring-damp pointer flapper back to 0deg
                        flapAngle *= 0.82
                        if (pointerRef.current) {
                            pointerRef.current.style.transform = `translateY(-50%) rotate(${flapAngle}deg)`
                        }

                        if (rawT < 1) {
                            rafRef.current = requestAnimationFrame(frame)
                        } else {
                            if (pointerRef.current) {
                                pointerRef.current.style.transform = 'translateY(-50%) rotate(0deg)'
                            }
                            setActiveSlice(sliceIndex)
                            setNearMissPulse(false)
                            setFinalCrawl(false)
                            onSpinStateChange?.(false)
                            resolve()
                        }
                    }

                    rafRef.current = requestAnimationFrame(frame)
                })
            },
        }))

        const ledDots = Array.from({ length: 24 }).map((_, i) => {
            const angle = (i * 360) / 24
            const rad = (angle * Math.PI) / 180
            const x = 200 + 191 * Math.cos(rad)
            const y = 200 + 191 * Math.sin(rad)
            const isLit = isSpinning
                ? (i + chaseIdx) % 3 === 0
                : nearMissPulse
                    ? true
                    : i % 2 === chaseIdx % 2
            const dotColor = nearMissPulse
                ? '#F43F5E'
                : isLit
                    ? i % 6 === 0
                        ? '#FBBF24'
                        : '#22D3EE'
                    : '#1f2937'
            return { x, y, dotColor, isLit }
        })

        return (
            <div className='relative flex items-center justify-center py-4 select-none' style={{ perspective: '1200px' }}>
                {/* Ambient radial aura behind 3D wheel */}
                <motion.div
                    className='pointer-events-none absolute w-[360px] h-[360px] sm:w-[450px] sm:h-[450px] rounded-full blur-3xl'
                    animate={{
                        opacity: nearMissPulse
                            ? [0.7, 1, 0.7]
                            : finalCrawl
                                ? [0.55, 0.85, 0.55]
                                : isSpinning
                                    ? [0.35, 0.6, 0.35]
                                    : [0.22, 0.34, 0.22],
                        scale: nearMissPulse ? [1.03, 1.14, 1.03] : finalCrawl ? [1.02, 1.08, 1.02] : [1, 1.04, 1],
                    }}
                    transition={{ repeat: Infinity, duration: nearMissPulse ? 0.32 : finalCrawl ? 0.45 : 2.8, ease: 'easeInOut' }}
                    style={{
                        background: nearMissPulse
                            ? 'radial-gradient(circle, rgba(244,63,94,0.68), rgba(251,191,36,0.42) 45%, transparent 72%)'
                            : finalCrawl
                                ? 'radial-gradient(circle, rgba(251,191,36,0.52), rgba(56,189,248,0.34) 48%, transparent 72%)'
                                : twoXActive
                                    ? 'radial-gradient(circle, rgba(34,211,238,0.45), rgba(139,92,246,0.3) 50%, transparent 72%)'
                                    : 'radial-gradient(circle, rgba(245,158,11,0.28), rgba(139,92,246,0.22) 50%, transparent 72%)',
                    }}
                />

                {/* 3D Tilted Metallic Wheel Frame */}
                <motion.div
                    className='relative w-[320px] h-[320px] sm:w-[410px] sm:h-[410px]'
                    animate={{
                        rotateX: isSpinning ? (finalCrawl ? 1 : 2.5) : 7,
                        rotateY: 0,
                        scale: nearMissPulse ? 1.03 : finalCrawl ? 1.018 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 180, damping: 22 }}
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    {/* Layered ground shadow disk for real 3D elevation */}
                    <div
                        className='absolute inset-2 rounded-full bg-black/80 blur-2xl'
                        style={{ transform: 'translateZ(-28px) translateY(22px)' }}
                    />
                    {/* Final-crawl pointer spotlight beam */}
                    {finalCrawl && (
                        <div
                            aria-hidden='true'
                            className='pointer-events-none absolute right-[-14px] top-1/2 -translate-y-1/2 w-28 h-24 rounded-full blur-xl z-10'
                            style={{
                                background: nearMissPulse
                                    ? 'radial-gradient(circle, rgba(244,63,94,0.75), transparent 72%)'
                                    : 'radial-gradient(circle, rgba(251,191,36,0.65), transparent 72%)',
                            }}
                        />
                    )}

                    {/* Main SVG Wheel */}
                    <svg viewBox='0 0 400 400' className='w-full h-full drop-shadow-[0_18px_40px_rgba(0,0,0,0.8)]'>
                        <defs>
                            <radialGradient id='vtxWheelRim' cx='50%' cy='40%' r='65%'>
                                <stop offset='0%' stopColor='#334155' />
                                <stop offset='65%' stopColor='#0f172a' />
                                <stop offset='100%' stopColor='#020617' />
                            </radialGradient>
                            <linearGradient id='vtxMythicGrad' x1='0%' y1='0%' x2='100%' y2='100%'>
                                <stop offset='0%' stopColor='#FBBF24' />
                                <stop offset='50%' stopColor='#F59E0B' />
                                <stop offset='100%' stopColor='#E11D48' />
                            </linearGradient>
                            <linearGradient id='vtxLegendGrad' x1='0%' y1='0%' x2='100%' y2='100%'>
                                <stop offset='0%' stopColor='#78350F' />
                                <stop offset='100%' stopColor='#D97706' />
                            </linearGradient>
                            <radialGradient id='vtxHubShade' cx='50%' cy='50%' r='50%'>
                                <stop offset='72%' stopColor='rgba(0,0,0,0)' />
                                <stop offset='100%' stopColor='rgba(0,0,0,0.45)' />
                            </radialGradient>
                        </defs>

                        {/* Outer metallic casing */}
                        <circle cx='200' cy='200' r='199' fill='url(#vtxWheelRim)' stroke={nearMissPulse ? '#F43F5E' : '#475569'} strokeWidth='2.5' />
                        <circle cx='200' cy='200' r='183' fill='#090d16' stroke='#1e293b' strokeWidth='2' />

                        {/* Rotating Slice Group */}
                        <g ref={wheelGroupRef} style={{ transformOrigin: '200px 200px' }}>
                            {slices.map(slice => {
                                const startDeg = slice.index * SLICE_DEG - SLICE_DEG / 2
                                const endDeg = startDeg + SLICE_DEG
                                const midDeg = slice.index * SLICE_DEG
                                const meta = RARITY_META[slice.rarity]
                                const isMythic = slice.rarity === 'mythic'
                                const isLegend = slice.rarity === 'legendary'
                                const isActive = activeSlice === slice.index
                                const fill = isMythic
                                    ? 'url(#vtxMythicGrad)'
                                    : isLegend
                                        ? 'url(#vtxLegendGrad)'
                                        : meta.sliceFill

                                const pegRad = (startDeg * Math.PI) / 180
                                const px = 200 + 178 * Math.cos(pegRad)
                                const py = 200 + 178 * Math.sin(pegRad)

                                return (
                                    <g key={slice.key}>
                                        <path
                                            d={wedgePath(200, 200, 179, startDeg, endDeg)}
                                            fill={fill}
                                            stroke={isActive ? '#FFFFFF' : isMythic ? '#FEF08A' : 'rgba(255,255,255,0.12)'}
                                            strokeWidth={isActive ? 2.6 : 1.2}
                                        />
                                        {/* Slice inner glossy edge highlight */}
                                        <g transform={`translate(200, 200) rotate(${midDeg})`}>
                                            <text
                                                x='126'
                                                y='0'
                                                textAnchor='middle'
                                                dominantBaseline='central'
                                                fill={isMythic ? '#0f172a' : isLegend ? '#FEF3C7' : meta.text}
                                                fontSize={isMythic ? '16' : '12.5'}
                                                fontWeight='900'
                                                letterSpacing='0.04em'
                                                style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}
                                            >
                                                {slice.short_label}
                                            </text>
                                            <text
                                                x='159'
                                                y='0'
                                                textAnchor='middle'
                                                dominantBaseline='central'
                                                fill={isMythic ? '#1e293b' : meta.color}
                                                fontSize='8'
                                                fontWeight='800'
                                                opacity='0.9'
                                            >
                                                {isMythic ? '★' : isLegend ? '◆' : '•'}
                                            </text>
                                        </g>
                                        {/* Metallic divider peg */}
                                        <circle
                                            cx={px}
                                            cy={py}
                                            r='4'
                                            fill='#E2E8F0'
                                            stroke='#0f172a'
                                            strokeWidth='1.5'
                                        />
                                    </g>
                                )
                            })}
                        </g>

                        {/* Inner glass vignette overlay */}
                        <circle cx='200' cy='200' r='179' fill='url(#vtxHubShade)' pointerEvents='none' />

                        {/* Outer LED marquee chase bulbs */}
                        {ledDots.map((d, idx) => (
                            <circle
                                key={idx}
                                cx={d.x}
                                cy={d.y}
                                r={d.isLit ? 3.2 : 2.3}
                                fill={d.dotColor}
                                style={{
                                    filter: d.isLit ? `drop-shadow(0 0 5px ${d.dotColor})` : 'none',
                                    transition: 'fill 120ms ease',
                                }}
                            />
                        ))}
                    </svg>

                    {/* Center Tactile 3D SPIN Hub Button */}
                    <motion.button
                        onClick={onSpinClick}
                        disabled={!canSpin || isSpinning}
                        whileHover={canSpin && !isSpinning ? { scale: 1.07 } : {}}
                        whileTap={canSpin && !isSpinning ? { scale: 0.93 } : {}}
                        className='absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[94px] h-[94px] sm:w-[112px] sm:h-[112px] rounded-full border-4 border-slate-700/90 flex flex-col items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.85),inset_0_2px_8px_rgba(255,255,255,0.22)] transition-all disabled:cursor-not-allowed cursor-pointer'
                        style={{
                            transform: 'translate(-50%, -50%) translateZ(20px)',
                            background: isSpinning
                                ? 'radial-gradient(circle at 35% 30%, #334155, #0f172a)'
                                : canSpin
                                    ? twoXActive
                                        ? 'radial-gradient(circle at 35% 30%, #22D3EE, #4F46E5 60%, #1e1b4b)'
                                        : 'radial-gradient(circle at 35% 30%, #FBBF24, #D97706 58%, #451a03)'
                                    : 'radial-gradient(circle at 35% 30%, #1e293b, #090d16)',
                        }}
                    >
                        <span
                            className={`text-base sm:text-lg font-black tracking-[0.18em] ${
                                isSpinning ? 'text-slate-300' : canSpin ? 'text-[#080c16]' : 'text-slate-500'
                            } ${twoXActive && canSpin && !isSpinning ? '!text-white' : ''}`}
                        >
                            {isSpinning ? '...' : 'SPIN'}
                        </span>
                        {twoXActive && !isSpinning && (
                            <span className='text-[9px] font-black uppercase tracking-widest text-cyan-200 mt-0.5'>
                                2× READY
                            </span>
                        )}
                    </motion.button>

                    {/* Right-side Mechanical Spring Flapper Pointer (at 3 o'clock / 0deg) */}
                    <div
                        ref={pointerRef}
                        className='pointer-events-none absolute -right-3 sm:-right-4 top-1/2 z-20'
                        style={{
                            transform: 'translateY(-50%) rotate(0deg)',
                            transformOrigin: '80% 50%',
                        }}
                    >
                        <div
                            className='w-0 h-0 border-t-[15px] border-t-transparent border-b-[15px] border-b-transparent border-r-[32px] drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]'
                            style={{
                                borderRightColor: nearMissPulse ? '#F43F5E' : '#F8FAFC',
                                filter: nearMissPulse ? 'drop-shadow(0 0 12px rgba(244,63,94,0.9))' : 'drop-shadow(0 0 8px rgba(255,255,255,0.45))',
                            }}
                        />
                    </div>
                </motion.div>
            </div>
        )
    }
)

WheelCanvas3D.displayName = 'WheelCanvas3D'
export default WheelCanvas3D
