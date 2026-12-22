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
        let width = canvas.offsetWidth || 1200
        let height = canvas.offsetHeight || 800
        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
            width = canvas.offsetWidth || 1200
            height = canvas.offsetHeight || 800
            canvas.width = Math.max(1, Math.round(width * dpr))
            canvas.height = Math.max(1, Math.round(height * dpr))
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        }
        resize()
        window.addEventListener('resize', resize)

        const flakes = Array.from({ length: 48 }).map(() => ({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 0.9 + Math.random() * 2.1,
            vy: 0.25 + Math.random() * 0.55,
            vx: (Math.random() - 0.5) * 0.3,
            alpha: 0.16 + Math.random() * 0.38,
            gold: Math.random() > 0.85,
        }))

        const draw = () => {
            if (document.hidden) {
                raf = 0
                return
            }
            ctx.clearRect(0, 0, width, height)

            for (const f of flakes) {
                f.y += f.vy
                f.x += f.vx + Math.sin(f.y * 0.012) * 0.18
                if (f.y > height + 8) {
                    f.y = -8
                    f.x = Math.random() * width
                }
                if (f.x > width + 8) f.x = -8
                if (f.x < -8) f.x = width + 8

                ctx.beginPath()
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
                ctx.fillStyle = f.gold
                    ? `rgba(251, 191, 36, ${f.alpha})`
                    : `rgba(186, 230, 253, ${f.alpha})`
                ctx.fill()
            }
            raf = requestAnimationFrame(draw)
        }

        const onVis = () => {
            if (document.hidden) {
                if (raf) {
                    cancelAnimationFrame(raf)
                    raf = 0
                }
            } else if (!raf) {
                raf = requestAnimationFrame(draw)
            }
        }
        document.addEventListener('visibilitychange', onVis)
        if (!document.hidden) raf = requestAnimationFrame(draw)

        return () => {
            if (raf) cancelAnimationFrame(raf)
            raf = 0
            window.removeEventListener('resize', resize)
            document.removeEventListener('visibilitychange', onVis)
        }
    }, [])

    return <canvas ref={ref} className={`pointer-events-none absolute inset-0 w-full h-full ${className}`} />
}

export default AmbientFrostCanvas
