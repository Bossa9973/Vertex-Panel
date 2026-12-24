import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'

const CHRISTMAS_START_MS = Date.parse('2026-12-20T00:00:00Z')
const CHRISTMAS_END_MS = Date.parse('2027-01-03T00:00:00Z')

/**
 * Pure resolver for the Christmas seasonal theme.
 * Active from 2026-12-20T00:00Z (inclusive) to 2027-01-03T00:00Z (exclusive).
 * `?theme=christmas` forces true; `?theme=off` forces false.
 */
export function isChristmasSeason(search?: string, nowMs: number = Date.now()): boolean {
    const qs = search ?? (typeof window !== 'undefined' ? window.location.search : '')
    if (qs) {
        const param = new URLSearchParams(qs).get('theme')?.toLowerCase()
        if (param === 'christmas') return true
        if (param === 'off') return false
    }
    return nowMs >= CHRISTMAS_START_MS && nowMs < CHRISTMAS_END_MS
}

/**
 * React hook returning true when the Christmas theme is active.
 */
export function useSeasonalTheme(): boolean {
    const location = useLocation()
    return useMemo(() => isChristmasSeason(location.search), [location.search])
}

/**
 * Mixes 25% of #EBCB6F (xmas-gold) into a hex or rgba() color string.
 */
export function mixWithXmasGold(color: string, ratio = 0.25): string {
    const goldR = 235
    const goldG = 203
    const goldB = 111
    const t = Math.max(0, Math.min(1, ratio))

    const rgbaMatch = color.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/i)
    if (rgbaMatch) {
        const r = Math.round(Number(rgbaMatch[1]) * (1 - t) + goldR * t)
        const g = Math.round(Number(rgbaMatch[2]) * (1 - t) + goldG * t)
        const b = Math.round(Number(rgbaMatch[3]) * (1 - t) + goldB * t)
        const a = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1
        return `rgba(${r}, ${g}, ${b}, ${a})`
    }

    const hexMatch = color.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
    if (hexMatch) {
        let hex = hexMatch[1]
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('')
        const r0 = parseInt(hex.slice(0, 2), 16)
        const g0 = parseInt(hex.slice(2, 4), 16)
        const b0 = parseInt(hex.slice(4, 6), 16)
        const r = Math.round(r0 * (1 - t) + goldR * t)
        const g = Math.round(g0 * (1 - t) + goldG * t)
        const b = Math.round(b0 * (1 - t) + goldB * t)
        return `rgb(${r}, ${g}, ${b})`
    }

    return color
}

/**
 * Checks if a Loot Bag source belongs to a holiday event.
 */
export function isHolidaySource(source?: string | null): boolean {
    if (!source) return false
    return /advent|2027|holiday|christmas|xmas|winter/i.test(source)
}

export default useSeasonalTheme
