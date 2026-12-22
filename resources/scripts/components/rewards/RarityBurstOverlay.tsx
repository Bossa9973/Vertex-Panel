import React, { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RARITY_META, RewardRarity } from './types'
import { REWARDS_Z } from './modalA11y'

type ParticleKind = 'dust' | 'sparkle' | 'streak' | 'coin' | 'confetti'

interface PooledParticle {
    active: boolean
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
    kind: ParticleKind
    gravity: number
    maxLifeMs: number
    ageMs: number
}

interface RarityBurstOverlayProps {
    active: boolean
    rarity: RewardRarity
    triggerKey: number
}

const MAX_POOL = 400
const CONFETTI_MAX_MS = 3000

const PALETTES: Record<RewardRarity, string[]> = {
    common: ['#94A3B8', '#CBD5E1', '#E2E8F0'],
    uncommon: ['#10B981', '#34D399', '#A7F3D0', '#E2E8F0'],
    rare: ['#38BDF8', '#22D3EE', '#93C5FD', '#FFFFFF'],
    epic: ['#A855F7', '#C084FC', '#38BDF8', '#E9D5FF', '#FFFFFF'],
    legendary: ['#F59E0B', '#FBBF24', '#FDE68A', '#FFFFFF', '#FB923C'],
    mythic: ['#F43F5E', '#FBBF24', '#FDE047', '#38BDF8', '#A855F7', '#FFFFFF'],
}

function createPool(): PooledParticle[] {
    return Array.from({ length: MAX_POOL }, () => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#FFFFFF',
        alpha: 0,
        decay: 0.01,
        rotation: 0,
        vRot: 0,
        tilt: 0,
        vTilt: 0,
        kind: 'dust',
        gravity: 0.08,
        maxLifeMs: 2400,
        ageMs: 0,
    }))
}

export const RarityBurstOverlay: React.FC<RarityBurstOverlayProps> = ({ active, rarity, triggerKey }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const poolRef = useRef<PooledParticle[] | null>(null)
    if (!poolRef.current) {
        poolRef.current = createPool()
    }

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

        const pool = poolRef.current!
        for (let i = 0; i < MAX_POOL; i++) pool[i].active = false
        let cursor = 0

        let raf = 0
        let width = window.innerWidth
        let height = window.innerHeight
        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
            width = window.innerWidth
            height = window.innerHeight
            canvas.width = Math.max(1, Math.round(width * dpr))
            canvas.height = Math.max(1, Math.round(height * dpr))
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        }
        resize()
        window.addEventListener('resize', resize)

        const colors = PALETTES[rarity]

        const pickKind = (): ParticleKind => {
            if (rarity === 'common') return 'dust'
            if (rarity === 'uncommon' || rarity === 'rare') return 'sparkle'
            if (rarity === 'epic') return Math.random() < 0.72 ? 'streak' : 'sparkle'
            if (rarity === 'legendary') {
                const r = Math.random()
                return r < 0.48 ? 'coin' : r < 0.8 ? 'confetti' : 'sparkle'
            }
            // mythic: prismatic streaks + gold coins + <=3s confetti
            const r = Math.random()
            return r < 0.34 ? 'coin' : r < 0.68 ? 'confetti' : 'streak'
        }

        const spawnBurst = (ox: number, oy: number, count: number, speedMult = 1) => {
            const n = Math.min(count, MAX_POOL)
            for (let i = 0; i < n; i++) {
                const p = pool[cursor % MAX_POOL]
                cursor++
                const angle = Math.random() * Math.PI * 2
                const kind = pickKind()
                const baseSpeed =
                    kind === 'dust'
                        ? 1.2 + Math.random() * 3.4
                        : kind === 'streak'
                            ? 5.5 + Math.random() * 11
                            : 2.6 + Math.random() * (isBig ? 11.5 : 7.5)
                const speed = baseSpeed * speedMult

                p.active = true
                p.x = ox
                p.y = oy
                p.vx = Math.cos(angle) * speed
                p.vy = Math.sin(angle) * speed - (isBig ? 4.4 : rarity === 'common' ? 1.2 : 2.4)
                p.kind = kind
                p.color = kind === 'coin' ? '#FBBF24' : colors[Math.floor(Math.random() * colors.length)]
                p.alpha = 1
                p.rotation = angle
                p.vRot = (Math.random() - 0.5) * 0.24
                p.tilt = Math.random() * Math.PI * 2
                p.vTilt = 0.1 + Math.random() * 0.16
                p.ageMs = 0

                if (kind === 'confetti') {
                    p.size = 6 + Math.random() * 6.5
                    p.gravity = 0.2
                    p.decay = 0.0065 + Math.random() * 0.005
                    p.maxLifeMs = CONFETTI_MAX_MS
                } else if (kind === 'coin') {
                    p.size = 6.5 + Math.random() * 4.5
                    p.gravity = 0.24
                    p.decay = 0.006 + Math.random() * 0.005
                    p.maxLifeMs = 2800
                } else if (kind === 'streak') {
                    p.size = 10 + Math.random() * 14
                    p.gravity = 0.06
                    p.decay = 0.014 + Math.random() * 0.01
                    p.maxLifeMs = 1900
                } else if (kind === 'sparkle') {
                    p.size = 3 + Math.random() * 4
                    p.gravity = 0.08
                    p.decay = 0.012 + Math.random() * 0.009
                    p.maxLifeMs = 2100
                } else {
                    p.size = 2 + Math.random() * 2.8
                    p.gravity = 0.03
                    p.decay = 0.013 + Math.random() * 0.008
                    p.maxLifeMs = 1600
                }
            }
        }

        const primaryCount =
            rarity === 'mythic'
                ? 240
                : rarity === 'legendary'
                    ? 170
                    : rarity === 'epic'
                        ? 110
                        : rarity === 'rare'
                            ? 76
                            : rarity === 'uncommon'
                                ? 52
                                : 36

        spawnBurst(width * 0.5, height * 0.45, primaryCount, isMythic ? 1.2 : 1)

        let secondWaveTimer: number | null = null
        if (rarity === 'epic' || isBig) {
            secondWaveTimer = window.setTimeout(() => {
                const sideCount = isMythic ? 80 : rarity === 'legendary' ? 60 : 40
                spawnBurst(width * 0.14, height * 0.78, sideCount, 1.3)
                spawnBurst(width * 0.86, height * 0.78, sideCount, 1.3)
            }, 220)
        }

        const start = performance.now()
        let lastNow = start

        const tick = (now: number) => {
            if (document.hidden) {
                raf = 0
                return
            }

            const rawDtMs = Math.min(34, Math.max(4, now - lastNow))
            lastNow = now
            const elapsed = now - start
            // Mythic 500ms slow-mo window right after peak expansion (120ms..620ms)
            const timeScale = isMythic && elapsed >= 120 && elapsed <= 620 ? 0.35 : 1.0
            const stepFactor = (rawDtMs / 16.67) * timeScale

            ctx.clearRect(0, 0, width, height)

            // Expanding radial shockwave ring
            const ringDuration = isMythic ? 900 : 680
            if (elapsed < ringDuration) {
                const p = elapsed / ringDuration
                const radius = 20 + Math.pow(p, 0.58) * Math.max(width, height) * (isBig ? 0.52 : 0.32)
                ctx.save()
                ctx.beginPath()
                ctx.arc(width * 0.5, height * 0.45, radius, 0, Math.PI * 2)
                ctx.strokeStyle = meta.color
                ctx.globalAlpha = (1 - p) * (isBig ? 0.68 : 0.38)
                ctx.lineWidth = (1 - p) * (isMythic ? 16 : 9)
                ctx.stroke()
                ctx.restore()
            }

            let alive = 0
            for (let i = 0; i < MAX_POOL; i++) {
                const p = pool[i]
                if (!p.active) continue
                p.ageMs += rawDtMs
                if (p.ageMs >= p.maxLifeMs || p.alpha <= 0.01) {
                    p.active = false
                    continue
                }
                alive++

                const drag = Math.pow(0.985, stepFactor)
                p.vx *= drag
                p.vy += p.gravity * stepFactor
                p.x += p.vx * stepFactor
                p.y += p.vy * stepFactor
                p.rotation += p.vRot * stepFactor
                p.tilt += p.vTilt * stepFactor
                p.alpha -= p.decay * stepFactor

                // Force confetti fadeout before 3s hard cap
                const lifeFade =
                    p.kind === 'confetti' && p.ageMs > CONFETTI_MAX_MS - 450
                        ? Math.max(0, (CONFETTI_MAX_MS - p.ageMs) / 450)
                        : 1

                ctx.save()
                ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * lifeFade))
                ctx.translate(p.x, p.y)

                if (p.kind === 'confetti') {
                    ctx.rotate(p.rotation)
                    ctx.fillStyle = p.color
                    const squash = Math.cos(p.tilt)
                    ctx.fillRect(
                        -p.size / 2,
                        (-p.size * 0.45 * squash) / 2,
                        p.size,
                        Math.max(1.5, Math.abs(p.size * 0.45 * squash))
                    )
                } else if (p.kind === 'coin') {
                    const rx = Math.max(1.6, Math.abs(Math.cos(p.tilt)) * p.size * 0.65)
                    const ry = p.size * 0.65
                    ctx.rotate(p.rotation * 0.4)
                    ctx.fillStyle = '#FBBF24'
                    ctx.beginPath()
                    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
                    ctx.fill()
                    ctx.strokeStyle = '#FEF08A'
                    ctx.lineWidth = 1.2
                    ctx.stroke()
                } else if (p.kind === 'streak') {
                    const angle = Math.atan2(p.vy, p.vx)
                    ctx.rotate(angle)
                    ctx.strokeStyle = p.color
                    ctx.lineWidth = 2.2
                    ctx.lineCap = 'round'
                    ctx.beginPath()
                    ctx.moveTo(-p.size, 0)
                    ctx.lineTo(p.size * 0.3, 0)
                    ctx.stroke()
                } else if (p.kind === 'sparkle') {
                    ctx.rotate(p.rotation)
                    ctx.fillStyle = p.color
                    const s = p.size
                    ctx.beginPath()
                    ctx.moveTo(0, -s)
                    ctx.lineTo(s * 0.28, -s * 0.28)
                    ctx.lineTo(s, 0)
                    ctx.lineTo(s * 0.28, s * 0.28)
                    ctx.lineTo(0, s)
                    ctx.lineTo(-s * 0.28, s * 0.28)
                    ctx.lineTo(-s, 0)
                    ctx.lineTo(-s * 0.28, -s * 0.28)
                    ctx.closePath()
                    ctx.fill()
                } else {
                    ctx.fillStyle = p.color
                    ctx.beginPath()
                    ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2)
                    ctx.fill()
                }
                ctx.restore()
            }

            if (alive > 0 || elapsed < ringDuration) {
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
                lastNow = performance.now()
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
                    {/* Volumetric Rotating Conic Light Rays for Rare+ */}
                    {rarity !== 'common' && (
                        <motion.div
                            className='absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-[140vmax] h-[140vmax] rounded-full'
                            style={{
                                background: isMythic
                                    ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.22) 0deg 9deg, transparent 9deg 22deg, rgba(244,63,94,0.18) 22deg 28deg, transparent 28deg 45deg)'
                                    : rarity === 'legendary'
                                        ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.18) 0deg 10deg, transparent 10deg 30deg)'
                                        : rarity === 'epic'
                                            ? 'repeating-conic-gradient(from 0deg, rgba(168,85,247,0.15) 0deg 10deg, transparent 10deg 36deg)'
                                            : 'repeating-conic-gradient(from 0deg, rgba(56,189,248,0.10) 0deg 10deg, transparent 10deg 40deg)',
                                maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)',
                                WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.4) 32%, transparent 65%)',
                            }}
                            initial={{ rotate: 0, scale: 0.4, opacity: 0 }}
                            animate={{ rotate: isMythic ? 90 : 45, scale: 1.05, opacity: [0, 0.9, 0.5] }}
                            transition={{ duration: isMythic ? 4.5 : 3.2, ease: 'easeOut' }}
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

                    {/* Pooled 2D Particle Canvas (max 400 particles) */}
                    <canvas ref={canvasRef} className='w-full h-full' />
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default RarityBurstOverlay
