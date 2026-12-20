import React, { useEffect, useRef } from 'react'

/**
 * Subtle global snowfall overlay across the Vertex dashboard.
 * Non-interactive (pointer-events-none) and respects prefers-reduced-motion.
 */
export const GlobalSnowfall: React.FC = () => {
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
        const resize = () => {
            canvas.width = window.innerWidth
            canvas.height = window.innerHeight
        }
        resize()
        window.addEventListener('resize', resize)

        const count = Math.min(36, Math.max(18, Math.floor(window.innerWidth / 45)))
        const flakes = Array.from({ length: count }).map(() => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: 0.8 + Math.random() * 1.6,
            vy: 0.22 + Math.random() * 0.42,
            vx: (Math.random() - 0.5) * 0.22,
            alpha: 0.1 + Math.random() * 0.24,
        }))

        const draw = () => {
            const w = canvas.width
            const h = canvas.height
            ctx.clearRect(0, 0, w, h)

            for (const f of flakes) {
                f.y += f.vy
                f.x += f.vx + Math.sin(f.y * 0.01) * 0.14
                if (f.y > h + 6) {
                    f.y = -6
                    f.x = Math.random() * w
                }
                if (f.x > w + 6) f.x = -6
                if (f.x < -6) f.x = w + 6

                ctx.beginPath()
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
                ctx.fillStyle = `rgba(226, 232, 240, ${f.alpha})`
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

    return (
        <canvas
            ref={canvasRef}
            aria-hidden='true'
            className='pointer-events-none fixed inset-0 w-full h-full z-[5]'
        />
    )
}

export default GlobalSnowfall
