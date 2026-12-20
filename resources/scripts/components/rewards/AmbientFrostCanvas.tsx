import React, { useEffect, useRef } from 'react'

/**
 * Subtle ambient frost crystals & silver NYE sparks for the 11 Days to 2027 page.
 */
export const AmbientFrostCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
    const ref = useRef<HTMLCanvasElement | null>(null)

    useEffect(() => {
        const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        if (reduced) return

        const canvas = ref.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        let raf = 0
        const resize = () => {
            canvas.width = canvas.offsetWidth
            canvas.height = canvas.offsetHeight
        }
        resize()
        window.addEventListener('resize', resize)

        const flakes = Array.from({ length: 48 }).map(() => ({
            x: Math.random() * (canvas.width || 1200),
            y: Math.random() * (canvas.height || 800),
            r: 0.9 + Math.random() * 2.1,
            vy: 0.25 + Math.random() * 0.55,
            vx: (Math.random() - 0.5) * 0.3,
            alpha: 0.16 + Math.random() * 0.38,
            gold: Math.random() > 0.85,
        }))

        const draw = () => {
            const w = canvas.width
            const h = canvas.height
            ctx.clearRect(0, 0, w, h)

            for (const f of flakes) {
                f.y += f.vy
                f.x += f.vx + Math.sin(f.y * 0.012) * 0.18
                if (f.y > h + 8) {
                    f.y = -8
                    f.x = Math.random() * w
                }
                if (f.x > w + 8) f.x = -8
                if (f.x < -8) f.x = w + 8

                ctx.beginPath()
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
                ctx.fillStyle = f.gold
                    ? `rgba(251, 191, 36, ${f.alpha})`
                    : `rgba(186, 230, 253, ${f.alpha})`
                ctx.fill()
            }
            raf = requestAnimationFrame(draw)
        }
        raf = requestAnimationFrame(draw)

        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener('resize', resize)
        }
    }, [])

    return <canvas ref={ref} className={`pointer-events-none absolute inset-0 w-full h-full ${className}`} />
}

export default AmbientFrostCanvas
