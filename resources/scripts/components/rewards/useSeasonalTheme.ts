import { useEffect, useState } from 'react'

/**
 * Single source of truth for the Christmas seasonal theme window (UTC).
 * Remove or flip these constants to disable the seasonal layer instantly.
 */
export const CHRISTMAS_START_UTC = Date.parse('2026-12-20T00:00:00Z')
export const CHRISTMAS_END_UTC = Date.parse('2027-01-03T00:00:00Z')

export function resolveChristmasSeason(): boolean {
    if (typeof window !== 'undefined') {
        try {
            const params = new URLSearchParams(window.location.search)
            const override = params.get('theme')?.toLowerCase()
            if (override === 'christmas') return true
            if (override === 'off') return false
        } catch {
            // ignore URL parsing errors
        }
    }

    const now = Date.now()
    return now >= CHRISTMAS_START_UTC && now < CHRISTMAS_END_UTC
}

/**
 * Returns `{ christmas: boolean }`.
 * True from Dec 20, 2026 00:00 UTC to Jan 3, 2027 00:00 UTC.
 * Overridable via `?theme=christmas` or `?theme=off` for testing.
 */
export function useSeasonalTheme(): { christmas: boolean } {
    const [christmas, setChristmas] = useState<boolean>(() => resolveChristmasSeason())

    useEffect(() => {
        const update = () => setChristmas(resolveChristmasSeason())
        update()
        window.addEventListener('popstate', update)
        return () => window.removeEventListener('popstate', update)
    }, [])

    return { christmas }
}

export default useSeasonalTheme
