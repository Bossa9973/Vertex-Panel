import { useEffect, useState } from 'react'
import http from '@/api/http'
import { FeedDrop } from './types'

const POLL_INTERVAL_MS = 15000

interface FeedSnapshot {
    items: FeedDrop[]
    loading: boolean
    live: boolean
    newIds: Set<string>
}

let state: FeedSnapshot = {
    items: [],
    loading: true,
    live: true,
    newIds: new Set<string>(),
}

let seenIds = new Set<string>()
let hasLoadedOnce = false
let pollTimer: number | null = null
let inFlight: Promise<void> | null = null
let lastFetchAt = 0
let listeners = new Set<(snap: FeedSnapshot) => void>()
let visibilityBound = false

function emit() {
    listeners.forEach(fn => fn(state))
}

async function fetchFeed(): Promise<void> {
    if (inFlight) return inFlight

    inFlight = (async () => {
        try {
            const res = await http.get('/api/client/rewards/feed')
            const payload = res.data?.data
            const rows: FeedDrop[] = Array.isArray(payload) ? payload : []
            const freshIds = new Set<string>()

            if (hasLoadedOnce) {
                for (const row of rows) {
                    if (!seenIds.has(row.id)) {
                        freshIds.add(row.id)
                    }
                }
            }
            seenIds = new Set(rows.map(r => r.id))
            hasLoadedOnce = true
            lastFetchAt = Date.now()

            state = {
                items: rows,
                loading: false,
                live: true,
                newIds: freshIds,
            }
        } catch {
            // Silent failure: flip Live dot to gray without interrupting UI.
            state = {
                ...state,
                loading: false,
                live: false,
                newIds: new Set<string>(),
            }
        } finally {
            inFlight = null
            emit()
        }
    })()

    return inFlight
}

function stopTimer() {
    if (pollTimer !== null) {
        window.clearInterval(pollTimer)
        pollTimer = null
    }
}

function startTimer() {
    if (pollTimer !== null || listeners.size === 0) return
    if (typeof document !== 'undefined' && document.hidden) return

    pollTimer = window.setInterval(() => {
        if (document.hidden) {
            stopTimer()
            return
        }
        void fetchFeed()
    }, POLL_INTERVAL_MS)
}

function handleVisibilityChange() {
    if (document.hidden) {
        stopTimer()
        return
    }
    if (listeners.size > 0) {
        if (Date.now() - lastFetchAt >= POLL_INTERVAL_MS) {
            void fetchFeed()
        }
        startTimer()
    }
}

function ensureVisibilityListener() {
    if (visibilityBound || typeof document === 'undefined') return
    visibilityBound = true
    document.addEventListener('visibilitychange', handleVisibilityChange)
}

function teardownVisibilityListenerIfIdle() {
    if (!visibilityBound || listeners.size > 0 || typeof document === 'undefined') return
    visibilityBound = false
    document.removeEventListener('visibilitychange', handleVisibilityChange)
}

/**
 * Shared singleton poller for GET /api/client/rewards/feed.
 * Ensures a single 15s polling loop even when multiple components are mounted.
 * Pauses automatically while document.hidden is true.
 */
export function useRewardsFeed(): FeedSnapshot {
    const [snapshot, setSnapshot] = useState<FeedSnapshot>(state)

    useEffect(() => {
        listeners.add(setSnapshot)
        ensureVisibilityListener()
        setSnapshot(state)

        const isStale = !hasLoadedOnce || Date.now() - lastFetchAt >= POLL_INTERVAL_MS
        if (!document.hidden && isStale) {
            void fetchFeed()
        }
        startTimer()

        return () => {
            listeners.delete(setSnapshot)
            if (listeners.size === 0) {
                stopTimer()
                teardownVisibilityListenerIfIdle()
            }
        }
    }, [])

    return snapshot
}

export default useRewardsFeed
