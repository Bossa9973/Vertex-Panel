import { REWARDS_Z } from './modalA11y'
import { soundEngine } from './soundEngine'

export const BOLTS_PULSE_EVENT = 'vertex:bolts-pulse'

/**
 * Launches a lightweight reward chip that arcs (transform/opacity only)
 * from the center of the viewport to the header BOLTs counter (`[data-bolts-counter="true"]`),
 * then triggers a header counter pulse event and coin arrival chime.
 */
export function launchBoltsFlyChip(label: string, accentColor = '#3b82f6'): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
        window.dispatchEvent(new CustomEvent(BOLTS_PULSE_EVENT))
        return
    }

    const target = document.querySelector<HTMLElement>('[data-bolts-counter="true"]')
    const startX = window.innerWidth * 0.5
    const startY = window.innerHeight * 0.54
    const targetRect = target?.getBoundingClientRect()
    const endX = targetRect && targetRect.width > 0 ? targetRect.left + targetRect.width * 0.5 : window.innerWidth - 110
    const endY = targetRect && targetRect.height > 0 ? targetRect.top + targetRect.height * 0.5 : 32

    // Quadratic Bezier arc control point bowed slightly outward/upward
    const ctrlX = (startX + endX) * 0.5 + (endX > startX ? -64 : 64)
    const ctrlY = Math.min(startY, endY) - 90

    const chip = document.createElement('div')
    chip.setAttribute('aria-hidden', 'true')
    chip.textContent = label
    chip.style.position = 'fixed'
    chip.style.left = '0px'
    chip.style.top = '0px'
    chip.style.zIndex = String(REWARDS_Z.TOPMOST)
    chip.style.pointerEvents = 'none'
    chip.style.padding = '5px 12px'
    chip.style.borderRadius = '9999px'
    chip.style.fontFamily = '"Geist", "DM Sans", ui-sans-serif, system-ui, sans-serif'
    chip.style.fontSize = '12px'
    chip.style.fontWeight = '700'
    chip.style.fontVariantNumeric = 'tabular-nums'
    chip.style.color = '#ffffff'
    chip.style.backgroundColor = '#0a0a0a'
    chip.style.border = `1px solid ${accentColor}`
    chip.style.boxShadow = `0 8px 24px rgba(0,0,0,0.65), 0 0 18px ${accentColor}55`
    chip.style.willChange = 'transform, opacity'
    chip.style.transform = `translate3d(${startX}px, ${startY}px, 0) translate(-50%, -50%) scale(1)`
    chip.style.opacity = '1'
    document.body.appendChild(chip)

    const duration = 640
    const t0 = performance.now()
    let raf = 0

    const finish = () => {
        if (raf) cancelAnimationFrame(raf)
        chip.remove()
        window.dispatchEvent(new CustomEvent(BOLTS_PULSE_EVENT))
        soundEngine.playTick(0.95)
    }

    const tick = (now: number) => {
        if (document.hidden) {
            finish()
            return
        }
        const raw = Math.min(1, (now - t0) / duration)
        // Ease in-out cubic for snappy arc arrival
        const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2
        const inv = 1 - t
        const x = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX
        const y = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY
        const scale = 1 - t * 0.35
        const opacity = raw > 0.82 ? Math.max(0, 1 - (raw - 0.82) / 0.18) : 1

        chip.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`
        chip.style.opacity = opacity.toFixed(3)

        if (raw < 1) {
            raf = requestAnimationFrame(tick)
        } else {
            finish()
        }
    }

    raf = requestAnimationFrame(tick)
}
