import React, { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RARITY_META, RewardRarity } from './types'
import { REWARDS_Z } from './modalA11y'

interface Particle {
    x: number
    y: number
    vx: number
    vy: number
    size: number
    color: string
    alpha: number
    decay: number
    rotation: number
    vRot: number
    tilt: number
    vTilt: number
    shape: 'ribbon' | 'spark' | 'ring'
    gravity: number
}

interface RarityBurstOverlayProps {
    active: boolean
    rarity: RewardRarity
    triggerKey: number
}

const PALETTES: Record<RewardRarity, string[]> = {
    common: ['#94A3B8', '#CBD5E1', '#E2E8F0'],
    uncommon: ['#10B981', '#34D399', '#A7F3D0', '#E2E8F0'],
    rare: ['#22D3EE', '#38BDF8', '#A5F3FC', '#8B5CF6'],
    epic: ['#A855F7', '#C084FC', '#22D3EE', '#F0ABFC', '#FFFFFF'],
    legendary: ['#F59E0B', '#FBBF24', '#FDE68A', '#FFFFFF', '#FB923C'],
    mythic: ['#F43F5E', '#FBBF24', '#FDE047', '#22D3EE', '#A855F7', '#FFFFFF'],
}

export const RarityBurstOverlay: React.FC<RarityBurstOverlayProps> = ({ active, rarity, triggerKey }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const meta = RARITY_META[rarity]
    const isBig = rarity === 'legendary' || rarity === 'mythic'
    const isMythic = rarity === 'mythic'

    useEffect(() => {
        if (!active) return
        const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        if (reduced) return

        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let raf = 0
        const resize = () => {
            canvas.width = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2)
            canvas.height = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2)
            ctx.setTransform(Math.min(window.devicePixelRatio || 1, 2), 0, 0, Math.min(window.devicePixelRatio || 1, 2), 0, 0)
        }
        resize()
        window.addEventListener('resize', resize)

        const w = window.innerWidth
        const h = window.innerHeight
        const colors = PALETTES[rarity]
        const particles: Particle[] = []
        const count = isMythic ? 200 : isBig ? 135 : rarity === 'epic' ? 88 : rarity === 'rare' ? 44 : rarity === 'uncommon' ? 28 : 18
        const allowRibbons = rarity === 'epic' || isBig

        const spawnBurst = (ox: number, oy: number, n: number, speedMult = 1) => {
            for (let i = 0; i < n; i++) {
                const angle = Math.random() * Math.PI * 2
                const speed = (2.6 + Math.random() * (isBig ? 11.5 : 8.5)) * speedMult
                const shapeRoll = Math.random()
                const isRibbon = allowRibbons && shapeRoll <= 0.52
                particles.push({
                    x: ox,
                    y: oy,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - (isBig ? 4.8 : 2.2),
                    size: isRibbon ? 6 + Math.random() * 7 : 2.6 + Math.random() * 3.8,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    alpha: 1,
                    decay: (allowRibbons ? 0.006 : 0.011) + Math.random() * 0.008,
                    rotation: Math.random() * Math.PI * 2,
                    vRot: (Math.random() - 0.5) * 0.25,
                    tilt: Math.random() * Math.PI * 2,
                    vTilt: 0.08 + Math.random() * 0.14,
                    shape: isRibbon ? 'ribbon' : 'spark',
                    gravity: isRibbon ? 0.2 : 0.12,
                })
            }
        }

        // Center explosion
        spawnBurst(w / 2, h * 0.45, count, isMythic ? 1.25 : 1)

        // Side casino cannons for Epic/Legendary/Mythic
        let secondWaveTimer: number | null = null
        if (rarity === 'epic' || isBig) {
            secondWaveTimer = window.setTimeout(() => {
                spawnBurst(w * 0.12, h * 0.8, Math.floor(count * 0.45), 1.35)
                spawnBurst(w * 0.88, h * 0.8, Math.floor(count * 0.45), 1.35)
            }, 220)
        }

        const start = performance.now()
        const tick = (now: number) => {
            if (document.hidden) {
                raf = 0
                return
            }
            ctx.clearRect(0, 0, w, h)
            const elapsed = now - start

            // Expanding radial shockwave ring
            if (elapsed < 700) {
                const p = elapsed / 700
                const radius = 20 + Math.pow(p, 0.6) * Math.max(w, h) * (isBig ? 0.52 : 0.32)
                ctx.save()
                ctx.beginPath()
                ctx.arc(w / 2, h * 0.45, radius, 0, Math.PI * 2)
                ctx.strokeStyle = meta.color
                ctx.globalAlpha = (1 - p) * (isBig ? 0.65 : 0.35)
                ctx.lineWidth = (1 - p) * (isMythic ? 18 : 10)
                ctx.stroke()
                ctx.restore()
            }

            let alive = 0
            for (const p of particles) {
                if (p.alpha <= 0.01) continue
                alive++
                p.vx *= 0.985
                p.vy += p.gravity
                p.x += p.vx
                p.y += p.vy
                p.rotation += p.vRot
                p.tilt += p.vTilt
                p.alpha -= p.decay

                ctx.save()
                ctx.globalAlpha = Math.max(0, p.alpha)
                ctx.translate(p.x, p.y)
                ctx.rotate(p.rotation)
                ctx.fillStyle = p.color

                if (p.shape === 'ribbon') {
                    // Simulated 3D tumbling card ribbon via tilt cosine squash
                    const squash = Math.cos(p.tilt)
                    ctx.fillRect(-p.size / 2, (-p.size * 0.45 * squash) / 2, p.size, Math.max(1.5, Math.abs(p.size * 0.45 * squash)))
                } else {
                    ctx.shadowBlur = isBig ? 12 : 6
                    ctx.shadowColor = p.color
                    ctx.beginPath()
                    ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2)
                    ctx.fill()
                }
                ctx.restore()
            }

            if (alive > 0 || elapsed < 750) {
                raf = requestAnimationFrame(tick)
            } else {
                raf = 0
            }
        }
        const onVis = () => {
            if (document.hidden) {
                if (raf) {
                    cancelAnimationFrame(raf)
                    raf = 0
                }
            } else if (!raf) {
                raf = requestAnimationFrame(tick)
            }
        }
        document.addEventListener('visibilitychange', onVis)
        if (!document.hidden) raf = requestAnimationFrame(tick)

        return () => {
            if (raf) cancelAnimationFrame(raf)
            raf = 0
            if (secondWaveTimer) window.clearTimeout(secondWaveTimer)
            window.removeEventListener('resize', resize)
            document.removeEventListener('visibilitychange', onVis)
        }
    }, [active, rarity, triggerKey, isBig, isMythic, meta.color])

    return (
        <AnimatePresence>
            {active && (
                <motion.div
                    key={`burst-${triggerKey}`}
                    className='pointer-events-none fixed inset-0 overflow-hidden'
                    style={{ zIndex: REWARDS_Z.BURST }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                >
                    {/* Volumetric Rotating Conic Light Rays for Epic+ */}
                    {(rarity === 'epic' || isBig) && (
                        <motion.div
                            className='absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full'
                            style={{
                                background: isMythic
                                    ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)'
                                    : rarity === 'legendary'
                                        ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)'
                                        : 'repeating-conic-gradient(from 0deg, rgba(168,85,247,0.14) 0deg 10deg, transparent 10deg 36deg)',
                                maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)',
                                WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)',
                            }}
                            initial={{ rotate: 0, scale: 0.4, opacity: 0 }}
                            animate={{ rotate: isMythic ? 90 : 45, scale: 1.05, opacity: [0, 0.9, 0.55] }}
                            transition={{ duration: 4.5, ease: 'easeOut' }}
                        />
                    )}

                    {/* Impact Flash */}
                    <motion.div
                        className='absolute inset-0'
                        style={{
                            background: isMythic
                                ? 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.85), rgba(251,191,36,0.35) 35%, transparent 72%)'
                                : `radial-gradient(circle at 50% 45%, ${meta.glow}, transparent 68%)`,
                        }}
                        initial={{ opacity: isBig ? 0.95 : 0.45 }}
                        animate={{ opacity: 0 }}
                        transition={{ duration: isBig ? 0.65 : 0.35, ease: 'easeOut' }}
                    />

                    {/* Depth-layered 3D Confetti & Spark Canvas */}
                    <canvas ref={canvasRef} className='w-full h-full' />
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default RarityBurstOverlay
