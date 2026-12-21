import { useEffect, useState } from 'react'
import http from '@/api/http'
import { useStoreState } from '@/state'

export type PageVisibilityKey =
    | 'rewards'
    | 'event_2027'
    | 'earn'
    | 'billing'
    | 'sites'
    | 'reseller'
    | 'promo_banners'
    | 'rewards_strip'

export type PageVisibilitySettings = Record<PageVisibilityKey, boolean>

export const DEFAULT_PAGE_VISIBILITY: PageVisibilitySettings = {
    rewards: false,
    event_2027: false,
    earn: false,
    billing: false,
    sites: false,
    reseller: false,
    promo_banners: false,
    rewards_strip: false,
}

const ALL_KEYS = Object.keys(DEFAULT_PAGE_VISIBILITY) as PageVisibilityKey[]

function normalizeVisibility(raw: unknown): PageVisibilitySettings {
    const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
    const out = { ...DEFAULT_PAGE_VISIBILITY }
    for (const key of ALL_KEYS) {
        if (key in source) {
            out[key] = Boolean(source[key])
        }
    }
    return out
}

function readWindowVisibility(): PageVisibilitySettings {
    if (typeof window === 'undefined') {
        return { ...DEFAULT_PAGE_VISIBILITY }
    }
    const cfg = (window as any).SiteConfiguration
    return normalizeVisibility(cfg?.pageVisibility)
}

let cachedVisibility: PageVisibilitySettings = readWindowVisibility()
let lastFetchedAt = 0
let inflightPromise: Promise<PageVisibilitySettings> | null = null
const listeners = new Set<() => void>()

function emitChange() {
    listeners.forEach(fn => fn())
}

export function updatePageVisibilityCache(next: Partial<PageVisibilitySettings>) {
    cachedVisibility = normalizeVisibility({ ...cachedVisibility, ...next })
    lastFetchedAt = Date.now()
    if (typeof window !== 'undefined' && (window as any).SiteConfiguration) {
        ;(window as any).SiteConfiguration.pageVisibility = cachedVisibility
    }
    emitChange()
}

export async function refreshPageVisibility(force = false): Promise<PageVisibilitySettings> {
    const now = Date.now()
    if (!force && lastFetchedAt > 0 && now - lastFetchedAt < 60_000) {
        return cachedVisibility
    }
    if (inflightPromise) {
        return inflightPromise
    }
    inflightPromise = http
        .get('/api/client/page-visibility')
        .then(res => {
            if (res.data?.data) {
                updatePageVisibilityCache(res.data.data)
            }
            return cachedVisibility
        })
        .catch(() => cachedVisibility)
        .finally(() => {
            inflightPromise = null
        })
    return inflightPromise
}

export function usePageVisibility() {
    const user = useStoreState(state => state.user.data)
    const isAdmin = Boolean(user?.rootAdmin || (user as any)?.root_admin)
    const [visibility, setVisibility] = useState<PageVisibilitySettings>(() => cachedVisibility)

    useEffect(() => {
        const listener = () => setVisibility(cachedVisibility)
        listeners.add(listener)
        if (cachedVisibility !== visibility) {
            setVisibility(cachedVisibility)
        }
        refreshPageVisibility()
        return () => {
            listeners.delete(listener)
        }
    }, [])

    const isHiddenFromNormalUsers = (key: PageVisibilityKey): boolean => Boolean(visibility[key])
    const isHiddenFromCurrentUser = (key: PageVisibilityKey): boolean => !isAdmin && Boolean(visibility[key])

    return {
        visibility,
        isAdmin,
        isHiddenFromNormalUsers,
        isHiddenFromCurrentUser,
    }
}

export default usePageVisibility
