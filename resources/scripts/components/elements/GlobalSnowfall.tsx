import React, { useEffect, useRef } from 'react'

const MAX_FLAKES = 60
const MAX_DPR = 1.5

export interface GlobalSnowfallProps {
    maxFlakes?: number
    className?: string
}

/**
 * Subtle seasonal snowfall overlay mounted only on landing, rewards, and event routes.
 * Non-interactive (pointer-events-none), stops on document.hidden & unmount,
 * caps at maxFlakes (default 60) and DPR <= 1.5, and disables automatically on prefers-reduced-motion.
 */
export const GlobalSnowfall: React.FC<GlobalSnowfallProps> = ({ maxFlakes = MAX_FLAKES, className = '' }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)

    useEffect(() => {
        if (typeof window === 'undefined') return
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        if (reduced) return

        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let raf = 0
        let width = window.innerWidth
        let height = window.innerHeight

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
            width = window.innerWidth
            height = window.innerHeight
            canvas.width = Math.max(1, Math.round(width * dpr))
            canvas.height = Math.max(1, Math.round(height * dpr))
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        }
        resize()
        window.addEventListener('resize', resize)

        const cap = Math.max(1, Math.min(MAX_FLAKES, maxFlakes))
        const count = Math.min(cap, Math.max(18, Math.floor(width / 32)))
        const flakes = Array.from({ length: count }).map(() => ({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 0.8 + Math.random() * 1.6,
            vy: 0.22 + Math.random() * 0.42,
            vx: (Math.random() - 0.5) * 0.22,
            alpha: 0.1 + Math.random() * 0.24,
        }))

        const draw = () => {
            if (document.hidden) {
                raf = 0
                return
            }

            ctx.clearRect(0, 0, width, height)

            for (const f of flakes) {
                f.y += f.vy
                f.x += f.vx + Math.sin(f.y * 0.01) * 0.14
                if (f.y > height + 6) {
                    f.y = -6
                    f.x = Math.random() * width
                }
                if (f.x > width + 6) f.x = -6
                if (f.x < -6) f.x = width + 6

                ctx.beginPath()
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
                ctx.fillStyle = `rgba(226, 232, 240, ${f.alpha})`
                ctx.fill()
            }
            raf = requestAnimationFrame(draw)
        }

        const start = () => {
            if (!raf && !document.hidden) {
                raf = requestAnimationFrame(draw)
            }
        }

        const onVisibilityChange = () => {
            if (document.hidden) {
                if (raf) {
                    cancelAnimationFrame(raf)
                    raf = 0
                }
            } else {
                start()
            }
        }

        document.addEventListener('visibilitychange', onVisibilityChange)
        start()

        return () => {
            if (raf) cancelAnimationFrame(raf)
            raf = 0
            window.removeEventListener('resize', resize)
            document.removeEventListener('visibilitychange', onVisibilityChange)
        }
    }, [])

    return (
        <canvas
            ref={canvasRef}
            aria-hidden='true'
            className={`pointer-events-none fixed inset-0 w-full h-full z-[5] ${className}`}
        />
    )
}

export default GlobalSnowfall
