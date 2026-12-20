import React, { useEffect, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { RARITY_META, RewardRarity } from './types'

interface Particle {
    x: number
    y: number
    vx: number
    vy: number
    size: number
    color: string
    highlight: string
    alpha: number
    decay: number
    rotation: number
    vRot: number
    tilt: number
    vTilt: number
    shape: 'foil' | 'streak' | 'diamond'
    gravity: number
    drag: number
}

interface RarityBurstOverlayProps {
    active: boolean
    rarity: RewardRarity
    triggerKey: number
    zIndex?: number
}

const PALETTES: Record<RewardRarity, { colors: string[]; highlight: string; flare: string }> = {
    common: {
        colors: ['#CBD5E1', '#E2E8F0', '#94A3B8', '#F8FAFC'],
        highlight: '#FFFFFF',
        flare: 'rgba(203, 213, 225, 0.55)',
    },
    uncommon: {
        colors: ['#34D399', '#6EE7B7', '#A7F3D0', '#10B981', '#F0FDF4'],
        highlight: '#ECFDF5',
        flare: 'rgba(52, 211, 153, 0.62)',
    },
    rare: {
        colors: ['#38BDF8', '#7DD3FC', '#BAE6FD', '#22D3EE', '#E0F2FE'],
        highlight: '#F0F9FF',
        flare: 'rgba(56, 189, 248, 0.72)',
    },
    epic: {
        colors: ['#A855F7', '#C084FC', '#E9D5FF', '#38BDF8', '#F5D0FE'],
        highlight: '#FAF5FF',
        flare: 'rgba(192, 132, 252, 0.78)',
    },
    legendary: {
        colors: ['#F59E0B', '#FBBF24', '#FDE68A', '#FEF9C3', '#FB923C'],
        highlight: '#FFFBEB',
        flare: 'rgba(251, 191, 36, 0.88)',
    },
    mythic: {
        colors: ['#FB7185', '#FBBF24', '#FEF08A', '#38BDF8', '#C084FC', '#FFFFFF'],
        highlight: '#FFFBEB',
        flare: 'rgba(251, 191, 36, 0.92)',
    },
}

export const RarityBurstOverlay: React.FC<RarityBurstOverlayProps> = ({ active, rarity, triggerKey, zIndex = 105 }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const reduced = useReducedMotion()
    const meta = RARITY_META[rarity]
    const palette = PALETTES[rarity]
    const isEpicPlus = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic'
    const isBig = rarity === 'legendary' || rarity === 'mythic'
    const isMythic = rarity === 'mythic'

    useEffect(() => {
        if (!active || reduced) return

        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let raf = 0
        let w = window.innerWidth
        let h = window.innerHeight

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2)
            w = window.innerWidth
            h = window.innerHeight
            canvas.width = Math.round(w * dpr)
            canvas.height = Math.round(h * dpr)
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        }
        resize()
        window.addEventListener('resize', resize)

        const colors = palette.colors
        const particles: Particle[] = []
        const timers: number[] = []

        // Rarity-calibrated particle counts: restrained crisp glints for Common/Rare, lush spectacle for Epic+
        const primaryCount = isMythic
            ? 145
            : rarity === 'legendary'
                ? 105
                : rarity === 'epic'
                    ? 72
                    : rarity === 'rare'
                        ? 38
                        : rarity === 'uncommon'
                            ? 26
                            : 18

        const spawnWave = (
            ox: number,
            oy: number,
            count: number,
            speedMult: number,
            angleMin = 0,
            angleMax = Math.PI * 2,
            lift = 0
        ) => {
            for (let i = 0; i < count; i++) {
                const angle = angleMin + Math.random() * (angleMax - angleMin)
                const baseSpeed = isBig ? 3.8 + Math.random() * 12.5 : 2.2 + Math.random() * 7.8
                const speed = baseSpeed * speedMult
                const roll = Math.random()

                let shape: Particle['shape'] = 'diamond'
                if (isEpicPlus && roll < 0.36) {
                    shape = 'foil'
                } else if (roll < 0.74) {
                    shape = 'streak'
                }

                particles.push({
                    x: ox + (Math.random() - 0.5) * 18,
                    y: oy + (Math.random() - 0.5) * 14,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - lift,
                    size:
                        shape === 'foil'
                            ? 5.5 + Math.random() * 6.5
                            : shape === 'streak'
                                ? 2.2 + Math.random() * 3.2
                                : 2.8 + Math.random() * 3.8,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    highlight: palette.highlight,
                    alpha: 0.96,
                    decay:
                        shape === 'foil'
                            ? 0.0055 + Math.random() * 0.0045
                            : shape === 'streak'
                                ? 0.012 + Math.random() * 0.009
                                : 0.009 + Math.random() * 0.007,
                    rotation: Math.random() * Math.PI * 2,
                    vRot: (Math.random() - 0.5) * 0.18,
                    tilt: Math.random() * Math.PI * 2,
                    vTilt: 0.07 + Math.random() * 0.12,
                    shape,
                    gravity: shape === 'foil' ? 0.11 : shape === 'streak' ? 0.05 : -0.025,
                    drag: shape === 'foil' ? 0.976 : 0.964,
                })
            }
        }

        const cx = w / 2
        const cy = h * 0.46

        // Wave 1: Center vault eruption (biased upward like energy bursting from an open box)
        spawnWave(cx, cy, primaryCount, isMythic ? 1.18 : 1, 0, Math.PI * 2, isBig ? 4.4 : 2.4)

        // Wave 2: Secondary cinematic arcs for Epic / Legendary / Mythic
        if (rarity === 'epic') {
            timers.push(
                window.setTimeout(() => {
                    spawnWave(cx, cy - 10, 32, 0.9, -Math.PI * 0.92, -Math.PI * 0.08, 3.2)
                }, 170)
            )
        } else if (isBig) {
            timers.push(
                window.setTimeout(() => {
                    const flankCount = isMythic ? 46 : 32
                    // Left & right ascending fountains sweeping inward
                    spawnWave(w * 0.16, h * 0.78, flankCount, 1.15, -Math.PI * 0.44, -Math.PI * 0.18, 5.2)
                    spawnWave(w * 0.84, h * 0.78, flankCount, 1.15, -Math.PI * 0.82, -Math.PI * 0.56, 5.2)
                }, 200)
            )
        }

        // Wave 3 (Mythic only): Gentle floating diamond stardust halo lingering behind showcase
        if (isMythic) {
            timers.push(
                window.setTimeout(() => {
                    spawnWave(cx, cy + 20, 36, 0.65, -Math.PI * 0.95, -Math.PI * 0.05, 1.8)
                }, 420)
            )
        }

        let start: number | null = null
        const tick = (now: number) => {
            if (start === null) start = now
            ctx.clearRect(0, 0, w, h)
            const elapsed = Math.max(0, now - start)

            // Primary crisp shockwave ring (exponential ease-out expansion)
            const ring1Duration = isBig ? 760 : 540
            if (elapsed < ring1Duration) {
                const t = Math.min(1, Math.max(0, elapsed / ring1Duration))
                const ease = 1 - Math.pow(1 - t, 3)
                const radius = Math.max(0, 16 + ease * Math.max(w, h) * (isMythic ? 0.54 : isBig ? 0.44 : 0.28))
                if (radius > 0) {
                    ctx.save()
                    ctx.beginPath()
                    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
                    ctx.strokeStyle = meta.color
                    ctx.globalAlpha = (1 - t) * (isBig ? 0.65 : 0.38)
                    ctx.lineWidth = Math.max(1, (1 - t) * (isMythic ? 8 : isBig ? 5.5 : 3))
                    ctx.shadowBlur = isBig ? 18 : 8
                    ctx.shadowColor = meta.color
                    ctx.stroke()
                    ctx.restore()
                }
            }

            // Secondary harmonic echo ring for Epic+
            if (isEpicPlus && elapsed > 90 && elapsed < 920) {
                const t = Math.min(1, Math.max(0, (elapsed - 90) / 830))
                const ease = 1 - Math.pow(1 - t, 3)
                const radius = Math.max(0, 24 + ease * Math.max(w, h) * (isMythic ? 0.42 : 0.34))
                if (radius > 0) {
                    ctx.save()
                    ctx.beginPath()
                    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
                    ctx.strokeStyle = palette.highlight
                    ctx.globalAlpha = (1 - t) * 0.34
                    ctx.lineWidth = Math.max(0.75, (1 - t) * 2.4)
                    ctx.stroke()
                    ctx.restore()
                }
            }

            let alive = 0
            for (const p of particles) {
                if (p.alpha <= 0.01) continue
                alive++

                p.vx *= p.drag
                p.vy *= p.drag
                p.vy += p.gravity
                p.x += p.vx
                p.y += p.vy
                p.rotation += p.vRot
                p.tilt += p.vTilt
                p.alpha -= p.decay

                const a = Math.max(0, Math.min(1, p.alpha))
                ctx.save()
                ctx.globalAlpha = a

                if (p.shape === 'streak') {
                    // Velocity-aligned luminous spark streak
                    const speed = Math.hypot(p.vx, p.vy)
                    const angle = Math.atan2(p.vy, p.vx)
                    const len = Math.max(4, Math.min(26, speed * 2.4 + p.size))
                    ctx.translate(p.x, p.y)
                    ctx.rotate(angle)
                    const grad = ctx.createLinearGradient(-len, 0, p.size, 0)
                    grad.addColorStop(0, 'rgba(255,255,255,0)')
                    grad.addColorStop(0.65, p.color)
                    grad.addColorStop(1, p.highlight)
                    ctx.strokeStyle = grad
                    ctx.lineWidth = Math.max(1.2, p.size * 0.52)
                    ctx.lineCap = 'round'
                    ctx.beginPath()
                    ctx.moveTo(-len, 0)
                    ctx.lineTo(0, 0)
                    ctx.stroke()
                } else if (p.shape === 'foil') {
                    // Specular tumbling metallic foil ribbon
                    const cosT = Math.cos(p.tilt)
                    const glint = Math.abs(cosT) > 0.88
                    ctx.translate(p.x, p.y)
                    ctx.rotate(p.rotation)
                    ctx.fillStyle = glint ? p.highlight : p.color
                    if (glint) {
                        ctx.shadowBlur = 10
                        ctx.shadowColor = p.highlight
                    }
                    const hFoil = Math.max(1.3, Math.abs(p.size * 0.42 * cosT))
                    ctx.fillRect(-p.size / 2, -hFoil / 2, p.size, hFoil)
                } else {
                    // Crisp 4-point diamond star glint
                    const s = p.size * (0.75 + 0.25 * Math.sin(p.tilt * 2))
                    ctx.translate(p.x, p.y)
                    ctx.rotate(p.rotation * 0.4)
                    ctx.fillStyle = p.color
                    ctx.shadowBlur = isBig ? 10 : 5
                    ctx.shadowColor = p.color
                    ctx.beginPath()
                    ctx.moveTo(0, -s)
                    ctx.quadraticCurveTo(0, 0, s * 0.85, 0)
                    ctx.quadraticCurveTo(0, 0, 0, s)
                    ctx.quadraticCurveTo(0, 0, -s * 0.85, 0)
                    ctx.quadraticCurveTo(0, 0, 0, -s)
                    ctx.closePath()
                    ctx.fill()
                }

                ctx.restore()
            }

            if (alive > 0 || elapsed < 960) {
                raf = requestAnimationFrame(tick)
            }
        }

        raf = requestAnimationFrame(tick)

        return () => {
            cancelAnimationFrame(raf)
            timers.forEach((id) => window.clearTimeout(id))
            window.removeEventListener('resize', resize)
        }
    }, [active, rarity, triggerKey, reduced, isEpicPlus, isBig, isMythic, meta.color, palette])

    return (
        <AnimatePresence>
            {active && (
                <motion.div
                    key={`burst-${triggerKey}`}
                    className='pointer-events-none fixed inset-0 overflow-hidden'
                    style={{ zIndex }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                >
                    {/* Dual Counter-Rotating Volumetric God-Ray Fans for Epic / Legendary / Mythic */}
                    {isEpicPlus && !reduced && (
                        <>
                            <motion.div
                                aria-hidden='true'
                                className='absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[145vmax] h-[145vmax] rounded-full'
                                style={{
                                    mixBlendMode: 'screen',
                                    background: isMythic
                                        ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 8deg, transparent 8deg 22deg, rgba(251,113,133,0.16) 22deg 27deg, transparent 27deg 45deg)'
                                        : rarity === 'legendary'
                                            ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 9deg, transparent 9deg 30deg)'
                                            : 'repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 9deg, transparent 9deg 36deg)',
                                    maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.42) 30%, transparent 62%)',
                                    WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.42) 30%, transparent 62%)',
                                }}
                                initial={{ rotate: -8, scale: 0.55, opacity: 0 }}
                                animate={{ rotate: isMythic ? 54 : 32, scale: 1.04, opacity: [0, 0.85, 0.35, 0] }}
                                transition={{ duration: 3.6, ease: [0.16, 1, 0.3, 1] }}
                            />
                            {isBig && (
                                <motion.div
                                    aria-hidden='true'
                                    className='absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[115vmax] h-[115vmax] rounded-full'
                                    style={{
                                        mixBlendMode: 'screen',
                                        background: isMythic
                                            ? 'repeating-conic-gradient(from 15deg, rgba(56,189,248,0.14) 0deg 5deg, transparent 5deg 30deg)'
                                            : 'repeating-conic-gradient(from 18deg, rgba(254,243,199,0.14) 0deg 6deg, transparent 6deg 36deg)',
                                        maskImage: 'radial-gradient(circle, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 28%, transparent 56%)',
                                        WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 28%, transparent 56%)',
                                    }}
                                    initial={{ rotate: 12, scale: 0.65, opacity: 0 }}
                                    animate={{ rotate: -26, scale: 1.08, opacity: [0, 0.72, 0.25, 0] }}
                                    transition={{ duration: 3.4, ease: [0.16, 1, 0.3, 1] }}
                                />
                            )}
                        </>
                    )}

                    {/* Anamorphic Horizontal Lens Flare Streak on Eruption (Rare+) */}
                    {(rarity === 'rare' || isEpicPlus) && !reduced && (
                        <motion.div
                            aria-hidden='true'
                            className='absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 h-[3px] w-[72vw] max-w-[920px] rounded-full'
                            style={{
                                mixBlendMode: 'screen',
                                background: `linear-gradient(90deg, transparent 0%, ${palette.flare} 32%, #ffffff 50%, ${palette.flare} 68%, transparent 100%)`,
                                filter: isBig ? 'blur(1.5px)' : 'blur(1px)',
                                boxShadow: `0 0 28px 4px ${palette.flare}`,
                            }}
                            initial={{ scaleX: 0.2, opacity: 0.95 }}
                            animate={{ scaleX: 1.15, opacity: 0 }}
                            transition={{ duration: isBig ? 0.78 : 0.48, ease: [0.16, 1, 0.3, 1] }}
                        />
                    )}

                    {/* Calibrated Smooth Multi-Stop Core Luminance Flash */}
                    <motion.div
                        aria-hidden='true'
                        className='absolute inset-0'
                        style={{
                            mixBlendMode: 'screen',
                            background: isMythic
                                ? 'radial-gradient(ellipse 68% 62% at 50% 46%, rgba(255,255,255,0.72) 0%, rgba(251,191,36,0.34) 22%, rgba(244,63,94,0.16) 44%, rgba(244,63,94,0.04) 68%, transparent 100%)'
                                : isBig
                                    ? 'radial-gradient(ellipse 68% 62% at 50% 46%, rgba(255,255,255,0.66) 0%, rgba(250,204,21,0.30) 24%, rgba(245,158,11,0.12) 48%, rgba(245,158,11,0.03) 72%, transparent 100%)'
                                    : `radial-gradient(ellipse 64% 58% at 50% 46%, ${meta.glow} 0%, ${palette.flare} 26%, transparent 74%)`,
                        }}
                        initial={{ opacity: isBig ? 0.82 : rarity === 'epic' ? 0.56 : 0.3 }}
                        animate={{ opacity: 0 }}
                        transition={{ duration: isBig ? 0.62 : 0.36, ease: [0.23, 1, 0.32, 1] }}
                    />

                    {/* Multi-Wave Particle & Shockwave Canvas */}
                    <canvas ref={canvasRef} className='w-full h-full' />
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default RarityBurstOverlay
