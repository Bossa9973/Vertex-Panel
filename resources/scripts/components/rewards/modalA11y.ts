import { RefObject, useEffect } from 'react'

/**
 * Normalized z-index tiers for the Rewards & Events overlay stack.
 * Consolidates previous ad-hoc values (z-[90], z-[95], z-[98], z-[100], z-[3000])
 * into three documented layers:
 *
 * - BURST (90):     Full-viewport particle/ray bursts and impact flashes behind dialog content.
 * - MODAL (100):    Reward showcase and vault unboxing dialogs (above navbar & burst canvas).
 * - TOPMOST (3000): System-level drawers & topmost dropdown menus above dialogs.
 */
export const REWARDS_Z = {
    BURST: 90,
    MODAL: 100,
    TOPMOST: 3000,
} as const

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ')

let bodyScrollLockCount = 0
let previousBodyOverflow = ''

function lockBodyScroll(): () => void {
    if (typeof document === 'undefined') return () => {}
    if (bodyScrollLockCount === 0) {
        previousBodyOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
    }
    bodyScrollLockCount += 1

    let released = false
    return () => {
        if (released) return
        released = true
        bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1)
        if (bodyScrollLockCount === 0) {
            document.body.style.overflow = previousBodyOverflow
        }
    }
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        el => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null
    )
}

export interface UseModalA11yOptions {
    open: boolean
    containerRef: RefObject<HTMLElement | null>
    allowEscape?: boolean
    onEscape?: () => void
}

/**
 * Shared accessibility primitive for Rewards & Vault dialogs:
 * - Ref-counted body scroll lock
 * - Initial focus into dialog + focus restoration on close
 * - Tab / Shift+Tab focus trap inside dialog
 * - Optional Escape dismissal (gated by `allowEscape` so in-flight claims can never be escaped)
 */
export function useModalA11y({ open, containerRef, allowEscape = true, onEscape }: UseModalA11yOptions): void {
    // Body scroll lock + focus restore
    useEffect(() => {
        if (!open || typeof document === 'undefined') return

        const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
        const unlockScroll = lockBodyScroll()

        const focusTimer = window.requestAnimationFrame(() => {
            const container = containerRef.current
            if (!container) return
            if (container.contains(document.activeElement)) return
            const focusables = getFocusableElements(container)
            if (focusables.length > 0) {
                focusables[0].focus({ preventScroll: true })
            } else {
                container.focus({ preventScroll: true })
            }
        })

        return () => {
            window.cancelAnimationFrame(focusTimer)
            unlockScroll()
            if (previouslyFocused && document.contains(previouslyFocused)) {
                previouslyFocused.focus({ preventScroll: true })
            }
        }
    }, [open, containerRef])

    // Focus trap + gated Escape handler
    useEffect(() => {
        if (!open || typeof window === 'undefined') return

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (allowEscape && onEscape) {
                    e.preventDefault()
                    e.stopPropagation()
                    onEscape()
                }
                return
            }

            if (e.key !== 'Tab') return
            const container = containerRef.current
            if (!container) return

            const focusables = getFocusableElements(container)
            if (focusables.length === 0) {
                e.preventDefault()
                container.focus({ preventScroll: true })
                return
            }

            const first = focusables[0]
            const last = focusables[focusables.length - 1]
            const active = document.activeElement

            if (e.shiftKey) {
                if (active === first || !container.contains(active)) {
                    e.preventDefault()
                    last.focus({ preventScroll: true })
                }
            } else if (active === last || !container.contains(active)) {
                e.preventDefault()
                first.focus({ preventScroll: true })
            }
        }

        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
    }, [open, containerRef, allowEscape, onEscape])
}
