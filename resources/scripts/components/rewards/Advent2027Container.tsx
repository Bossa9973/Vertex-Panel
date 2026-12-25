import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    Lock,
    CheckCircle2,
    Volume2,
    VolumeX,
    Award,
    ChevronDown,
    ChevronUp,
    ArrowLeft,
    RotateCcw,
    Terminal,
    Snowflake,
    Gift,
    Clock,
    Calendar,
    ExternalLink,
} from 'lucide-react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import DiscordSvgIcon from '@/components/elements/DiscordSvgIcon'
import ConnectDiscordModal from '@/components/dashboard/ConnectDiscordModal'
import http from '@/api/http'
import { useStoreActions } from '@/state'
import useNotify from '@/util/useNotify'
import { usePageVisibility } from '@/util/usePageVisibility'
import {
    AdventDay,
    AdventOpenResult,
    AdventStatusResponse,
    formatBolts,
    formatBoltsInText,
    formatCountdown,
    OwnedServer,
    RARITY_META,
    RewardRarity,
} from './types'
import type { FreeVpsPassConfig } from '@/components/dashboard/VpsDeployModal'
import Button from '@/components/elements/Button'
import { soundEngine } from './soundEngine'
import { getPrizeIcon } from './prizeIcons'
import { VaultUnboxingModal } from './VaultUnboxingModal'
import { RecentDrops } from './RecentDrops'
import './rewards-reveal.css'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

const LOOT_RARITIES: RewardRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic']

const FOCUS_RING =
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black/40'

const CARD_SURFACE =
    'rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.015] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm'

function formatRelativeUnlock(unlockAtIso: string, nowMs: number): string {
    const targetMs = Date.parse(unlockAtIso)
    if (!Number.isFinite(targetMs)) return 'Locked'
    const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000))
    if (diffSec <= 0) return 'Unlocking soon'
    const days = Math.floor(diffSec / 86400)
    const hours = Math.floor((diffSec % 86400) / 3600)
    const mins = Math.floor((diffSec % 3600) / 60)
    if (days > 0) return `Unlocks in ${days}d ${hours}h`
    if (hours > 0) return `Unlocks in ${hours}h ${mins}m`
    return `Unlocks in ${Math.max(1, mins)}m`
}

const UTC_SHORT_DATE_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const UTC_FULL_DATE_FMT = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
})

function formatUtcDateRange(startIso?: string, endIso?: string): string {
    if (!startIso || !endIso) return 'Dec 25 – Dec 31, 2026'
    const startMs = Date.parse(startIso)
    const endMs = Date.parse(endIso)
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 'Dec 25 – Dec 31, 2026'
    const start = new Date(startMs)
    const end = new Date(endMs)
    if (start.getUTCFullYear() === end.getUTCFullYear()) {
        return `${UTC_SHORT_DATE_FMT.format(start)} – ${UTC_FULL_DATE_FMT.format(end)}`
    }
    return `${UTC_FULL_DATE_FMT.format(start)} – ${UTC_FULL_DATE_FMT.format(end)}`
}

function formatUtcFullDate(iso?: string, fallback = 'Jan 3, 2027'): string {
    if (!iso) return fallback
    const ms = Date.parse(iso)
    if (!Number.isFinite(ms)) return fallback
    return UTC_FULL_DATE_FMT.format(new Date(ms))
}

function formatBoostDaysList(surgeDays: number[], peakDay: number): string {
    const unique = Array.from(new Set([...surgeDays, peakDay].filter(n => Number.isFinite(n) && n > 0))).sort(
        (a, b) => a - b
    )
    if (unique.length === 0) return `Day ${peakDay}`
    if (unique.length === 1) return `Day ${unique[0]}`
    if (unique.length === 2) return `Days ${unique[0]} & ${unique[1]}`
    return `Days ${unique.slice(0, -1).join(', ')} & ${unique[unique.length - 1]}`
}

export const Advent2027Container: React.FC = () => {
    const notify = useNotify()
    const navigate = useNavigate()
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideRewardsLink = isHiddenFromCurrentUser('rewards')
    const prefersReducedMotion = Boolean(useReducedMotion())
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)

    const [status, setStatus] = useState<AdventStatusResponse | null>(null)
    const [statusError, setStatusError] = useState<string | null>(null)
    const [loading, setLoading] = useState(true)
    const [openingDay, setOpeningDay] = useState<number | null>(null)
    const openInFlightRef = useRef(false)
    const [recentlyOpened, setRecentlyOpened] = useState<{ day: number; rarity: RewardRarity } | null>(null)
    const [countdownTo2027, setCountdownTo2027] = useState(0)
    const [nextDropSec, setNextDropSec] = useState(0)
    const [nowMs, setNowMs] = useState(() => Date.now())
    const [muted, setMuted] = useState(soundEngine.isMuted())
    const [oddsOpen, setOddsOpen] = useState(false)
    const [adminOpen, setAdminOpen] = useState(false)
    const [connectModalOpen, setConnectModalOpen] = useState(false)

    // Unboxing modal state
    const [unboxOpen, setUnboxOpen] = useState(false)
    const [unboxDay, setUnboxDay] = useState(1)
    const [unboxResult, setUnboxResult] = useState<AdventOpenResult | null>(null)
    const [ownedServers, setOwnedServers] = useState<OwnedServer[]>([])
    const [freePassDeploy, setFreePassDeploy] = useState<FreeVpsPassConfig | null>(null)

    // Admin Test Mode (root_admin only — unlocks all event vaults in read-only simulation)
    const [adminTestMode, setAdminTestMode] = useState(false)
    const [simBoosts, setSimBoosts] = useState<0 | 1 | 2 | null>(null)

    const fetchStatus = useCallback(async () => {
        setStatusError(null)
        try {
            const [statusRes, invRes] = await Promise.all([
                http.get('/api/client/events/2027/status'),
                http.get('/api/client/rewards/inventory').catch(() => null),
            ])
            if (statusRes.data?.data) {
                const d: AdventStatusResponse = statusRes.data.data
                setStatus(d)
                const serverNow = Date.parse(d.server_time_utc) || Date.now()
                setNowMs(serverNow)
                setCountdownTo2027(Math.max(0, Math.floor((Date.parse(d.countdown_target) - serverNow) / 1000)))
                setNextDropSec(d.next_unlock_at ? Math.max(0, Math.floor((Date.parse(d.next_unlock_at) - serverNow) / 1000)) : 0)
            } else {
                setStatusError('Unable to load event status.')
            }
            if (invRes?.data?.data?.servers) {
                setOwnedServers(invRes.data.data.servers)
            }
        } catch (err: any) {
            console.error('Failed to load Countdown to 2027 status:', err)
            setStatusError(err?.response?.data?.message || 'Unable to reach the rewards server.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        soundEngine.ensureDefaultPreload()
        fetchStatus()
    }, [fetchStatus])

    useEffect(() => {
        const id = window.setInterval(() => {
            setCountdownTo2027(prev => Math.max(0, prev - 1))
            setNextDropSec(prev => (prev > 0 ? prev - 1 : 0))
            setNowMs(prev => prev + 1000)
        }, 1000)
        return () => window.clearInterval(id)
    }, [])

    const toggleMute = () => setMuted(soundEngine.toggleMute())

    const handleVaultClick = async (day: AdventDay) => {
        if (openingDay !== null || openInFlightRef.current) return

        // Admin Test Mode: allow opening ANY vault (even locked/missed/opened) with zero DB writes
        if (status?.is_admin && adminTestMode) {
            await handleAdminPreview('random', day.day)
            return
        }

        if (day.state === 'requires_discord') {
            setConnectModalOpen(true)
            return
        }
        if (day.state !== 'available' && day.state !== 'recoverable') {
            return
        }

        openInFlightRef.current = true
        setOpeningDay(day.day)
        try {
            const res = await http.post(`/api/client/events/2027/open/${day.day}`)
            if (res.data?.success) {
                const data: AdventOpenResult = res.data.data
                setRecentlyOpened({ day: day.day, rarity: data.rarity })
                setUnboxDay(day.day)
                setUnboxResult(data)
                setUnboxOpen(true)
                if (typeof data.new_balance === 'number') {
                    updateCredits(data.new_balance)
                }
                fetchStatus()
            }
        } catch (err: any) {
            notify({
                title: 'Cannot Open Vault',
                message: err?.response?.data?.message || 'Vault unavailable right now.',
                color: 'red',
            })
        } finally {
            openInFlightRef.current = false
            setOpeningDay(null)
        }
    }

    const handleAdminPreview = async (
        rarity: RewardRarity | 'random',
        day = status?.peak_day ?? status?.total_days ?? 7,
        prizeType?: 'bolts' | 'vps_voucher' | 'wheel_recharge' | 'vps_nano_pass' | 'vps_days'
    ) => {
        try {
            const res = await http.post('/api/client/rewards/admin/preview', {
                mode: 'advent',
                rarity,
                day,
                ...(prizeType ? { prize_type: prizeType } : {}),
            })
            if (res.data?.success) {
                setUnboxDay(day)
                setUnboxResult(res.data.data)
                setUnboxOpen(true)
            }
        } catch (err: any) {
            notify({ title: 'Preview Error', message: err?.response?.data?.message || 'Failed preview.', color: 'red' })
        }
    }

    const handleBurnRecharge = async (inventoryId: number | null, isPreview: boolean) => {
        if (isPreview || !inventoryId) {
            notify({
                title: 'Preview Cooldown Burned',
                message: 'Admin Test Mode: In live mode this resets your Daily Wheel cooldown immediately.',
                color: 'cyan',
            })
            return
        }
        try {
            const res = await http.post(`/api/client/rewards/inventory/${inventoryId}/redeem`)
            notify({
                title: 'Cooldown Burned!',
                message: res.data?.data?.message || 'Your Daily Wheel is ready to spin again!',
                color: 'green',
            })
        } catch (err: any) {
            notify({
                title: 'Burn Failed',
                message: err?.response?.data?.message || 'Could not activate Wheel Recharge.',
                color: 'red',
            })
        }
    }

    const handleActivateFreeVps = (inventoryId: number | null, isPreview: boolean) => {
        setUnboxOpen(false)
        setFreePassDeploy({ inventoryId, isPreview })
    }

    const handleRedeemVpsDays = async (inventoryId: number | null, serverId: number, isPreview: boolean) => {
        if (isPreview || !inventoryId) {
            notify({
                title: 'Preview Extended',
                message: 'Admin Test Mode: In live mode this extends your selected VPS expiry.',
                color: 'cyan',
            })
            return
        }
        try {
            const res = await http.post(`/api/client/rewards/inventory/${inventoryId}/redeem`, {
                server_id: serverId,
            })
            notify({
                title: 'VPS Extended!',
                message: res.data?.data?.message || 'Free VPS days applied!',
                color: 'green',
            })
            fetchStatus()
        } catch (err: any) {
            notify({
                title: 'Extension Failed',
                message: err?.response?.data?.message || 'Could not apply free VPS days.',
                color: 'red',
            })
        }
    }

    const rawBooster = status?.booster
    const effectiveSim = status?.is_admin && adminTestMode && simBoosts !== null ? simBoosts : null
    const booster =
        rawBooster && effectiveSim !== null
            ? {
                  ...rawBooster,
                  active_boosts: effectiveSim,
                  effective_boosts: effectiveSim,
                  is_blacklisted: false,
                  tier_key: (effectiveSim >= 2 ? 'hypercharge' : effectiveSim === 1 ? 'overdrive' : 'standard') as
                      | 'standard'
                      | 'overdrive'
                      | 'hypercharge',
                  tier_label: effectiveSim >= 2 ? 'HYPERCHARGE ENABLED' : effectiveSim === 1 ? 'OVERDRIVE ENABLED' : 'STANDARD TIER',
                  cooldown_hours: effectiveSim >= 2 ? 12 : effectiveSim === 1 ? 20 : 24,
                  advent_multiplier: effectiveSim >= 2 ? 1.5 : effectiveSim === 1 ? 1.25 : 1.0,
              }
            : rawBooster
    const isHyper = booster?.tier_key === 'hypercharge'
    const isOver = booster?.tier_key === 'overdrive'
    const eventTitle = status?.title || 'Countdown to 2027'
    const totalDays = status?.total_days ?? 7
    const peakDay = status?.peak_day ?? totalDays
    const surgeDays = status?.surge_days ?? status?.days?.filter(d => d.is_surge).map(d => d.day) ?? [1, 4]
    const eventDateRange = formatUtcDateRange(status?.start_at, status?.end_at)
    const recoveryEndLabel = formatUtcFullDate(status?.recovery_end_at, 'Jan 3, 2027')
    const boostDaysLabel = formatBoostDaysList(surgeDays, peakDay)
    const openedCount = status?.opened_count ?? 0
    const itemsWonCount =
        typeof status?.items_won === 'number'
            ? status.items_won
            : (status?.days ?? []).filter(d => d.state === 'opened' && d.claim && d.claim.prize_type !== 'bolts').length
    const activeBoostCount = booster?.effective_boosts ?? 0
    const activeMultiplierText = isHyper ? '1.5× BOLTs' : isOver ? '1.25× BOLTs' : '1× (1 boost = 1.25×, 2 boosts = 1.5×)'

    const activeTierKey: 'standard' | 'surge' | 'peak' | null = (() => {
        if (!status?.days?.length) return null
        const todayVault =
            status.days.find(d => d.state === 'available' || d.state === 'requires_discord') ??
            [...status.days].reverse().find(d => d.state !== 'locked') ??
            status.days[0]
        return todayVault?.odds_profile ?? null
    })()

    return (
        <PageContentBlock title={eventTitle}>
            <div className='rewards-reveal-root relative font-sans space-y-8 pb-8'>
                {/* Top Navigation Row */}
                <div className='relative z-10 flex items-center justify-between gap-4'>
                    {!hideRewardsLink ? (
                        <Link
                            to='/rewards'
                            className={`inline-flex items-center gap-2 text-[13px] font-normal text-[var(--ink-2)] hover:text-[var(--ink-1)] transition-colors duration-150 rounded ${FOCUS_RING}`}
                        >
                            <ArrowLeft className='w-4 h-4' aria-hidden='true' />
                            <span>Back to Daily Wheel</span>
                        </Link>
                    ) : (
                        <Link
                            to='/'
                            className={`inline-flex items-center gap-2 text-[13px] font-normal text-[var(--ink-2)] hover:text-[var(--ink-1)] transition-colors duration-150 rounded ${FOCUS_RING}`}
                        >
                            <ArrowLeft className='w-4 h-4' aria-hidden='true' />
                            <span>Back to Dashboard</span>
                        </Link>
                    )}
                    <button
                        type='button'
                        onClick={toggleMute}
                        title={muted ? 'Unmute SFX' : 'Mute SFX'}
                        aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/10 bg-white/[0.04] hover:border-white/20 text-[var(--ink-2)] hover:text-[var(--ink-1)] transition-colors duration-150 cursor-pointer ${FOCUS_RING}`}
                    >
                        {muted ? (
                            <VolumeX className='w-4 h-4' aria-hidden='true' />
                        ) : (
                            <Volume2 className='w-4 h-4' aria-hidden='true' />
                        )}
                    </button>
                </div>

                {/* Hero & Stats — compact vertical budget so hero + stats + first 2 card rows fit at 890px height */}
                <header className='relative z-10 space-y-6'>
                    <div className='flex flex-col-reverse lg:flex-row lg:items-end justify-between gap-6 py-[clamp(16px,3dvh,32px)]'>
                        <div className='space-y-2'>
                            <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-white/10 bg-white/[0.05] text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-2)]'>
                                <Snowflake className='w-3.5 h-3.5 text-blue-400' aria-hidden='true' />
                                <span>Vertex Winter Event &middot; {eventDateRange}</span>
                            </span>
                            <h1 className='text-2xl font-semibold leading-tight tracking-tight text-[var(--ink-1)] m-0'>
                                {eventTitle}
                            </h1>
                            <p className='text-[13px] font-normal leading-5 text-[var(--ink-2)] max-w-xl m-0'>
                                Every day unlocks a vault with pure luck-based drops &mdash; up to 8,000 BOLTs Mythic, VPS Nano
                                Passes, vouchers, site slots, and boosted odds on {boostDaysLabel}.
                            </p>
                        </div>

                        {/* Hero Timer Box sharing the same card surface */}
                        <div className={`${CARD_SURFACE} px-5 py-4 shrink-0 min-w-[240px] flex flex-col justify-between gap-1`}>
                            <span className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>
                                Next vault
                            </span>
                            {loading && !status ? (
                                <div className='h-8 w-32 rounded bg-white/10 animate-pulse my-0.5' />
                            ) : (
                                <div className='text-[28px] font-semibold leading-8 tracking-tight text-[var(--ink-1)] tabular-nums'>
                                    {nextDropSec > 0 ? formatCountdown(nextDropSec) : 'Available now'}
                                </div>
                            )}
                            <span className='inline-flex items-center gap-1.5 text-xs font-normal leading-4 text-[var(--ink-3)]'>
                                <Clock className='w-3.5 h-3.5' aria-hidden='true' />
                                <span>Unlocks 00:00 UTC</span>
                            </span>
                        </div>
                    </div>

                    {/* 4-Cell Stats Row (same surface, 1px dividers, 14px icon + 12px ink-3 label above 28px/600 tabular-nums value) */}
                    <div>
                        <div className={`${CARD_SURFACE} overflow-hidden`}>
                            <dl className='grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10 m-0'>
                                <div className='px-5 py-4 flex flex-col justify-between gap-2 text-left'>
                                    <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-[var(--ink-3)] whitespace-nowrap'>
                                        <Calendar className='w-3.5 h-3.5 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                                        <span>Days to 2027</span>
                                    </dt>
                                    <dd className='m-0 text-[28px] font-semibold leading-8 text-[var(--ink-1)] tabular-nums'>
                                        {loading && !status ? (
                                            <span className='block h-7 w-28 rounded bg-white/10 animate-pulse' />
                                        ) : (
                                            formatCountdown(countdownTo2027)
                                        )}
                                    </dd>
                                </div>
                                <div className='px-5 py-4 flex flex-col justify-between gap-2 text-left border-l border-white/10 lg:border-l-0'>
                                    <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-[var(--ink-3)] whitespace-nowrap'>
                                        <Gift className='w-3.5 h-3.5 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                                        <span>Vaults opened</span>
                                    </dt>
                                    <dd className='m-0 text-[28px] font-semibold leading-8 text-[var(--ink-1)] tabular-nums'>
                                        {loading && !status ? (
                                            <span className='block h-7 w-16 rounded bg-white/10 animate-pulse' />
                                        ) : (
                                            <>
                                                {openedCount}{' '}
                                                <span className='text-sm font-normal text-[var(--ink-3)]'>/ {totalDays}</span>
                                            </>
                                        )}
                                    </dd>
                                </div>
                                <div className='px-5 py-4 flex flex-col justify-between gap-2 text-left'>
                                    <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-[var(--ink-3)] whitespace-nowrap'>
                                        {getPrizeIcon('bolts', 'w-3.5 h-3.5 text-[var(--ink-3)] shrink-0')}
                                        <span>BOLTs won</span>
                                    </dt>
                                    <dd className='m-0 text-[28px] font-semibold leading-8 text-[var(--ink-1)] tabular-nums'>
                                        {loading && !status ? (
                                            <span className='block h-7 w-24 rounded bg-white/10 animate-pulse' />
                                        ) : (
                                            <NumberFlow
                                                value={Math.round(status?.total_bolts_won ?? 0)}
                                                locales='en-US'
                                                format={{ useGrouping: true }}
                                            />
                                        )}
                                    </dd>
                                </div>
                                <div className='px-5 py-4 flex flex-col justify-between gap-2 text-left border-l border-white/10 lg:border-l-0'>
                                    <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-[var(--ink-3)] whitespace-nowrap'>
                                        <Award className='w-3.5 h-3.5 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                                        <span>Items won</span>
                                    </dt>
                                    <dd className='m-0 text-[28px] font-semibold leading-8 text-[var(--ink-1)] tabular-nums'>
                                        {loading && !status ? (
                                            <span className='block h-7 w-14 rounded bg-white/10 animate-pulse' />
                                        ) : (
                                            formatBolts(itemsWonCount)
                                        )}
                                    </dd>
                                </div>
                            </dl>
                        </div>

                        {/* Dynamic Segment Progress Strip: 12px below, height 4px, gap 8px */}
                        <div
                            role='progressbar'
                            aria-valuenow={openedCount}
                            aria-valuemin={0}
                            aria-valuemax={totalDays}
                            aria-label={`Vault progress: ${openedCount} of ${totalDays} opened`}
                            style={{ gridTemplateColumns: `repeat(${totalDays}, minmax(0, 1fr))` }}
                            className='mt-3 grid gap-2'
                        >
                            {Array.from({ length: totalDays }).map((_, idx) => {
                                const dayObj = status?.days?.[idx]
                                const segOpened = dayObj ? dayObj.state === 'opened' : idx < openedCount
                                const segAvailable = dayObj?.state === 'available'
                                return (
                                    <span
                                        key={idx}
                                        title={`Day ${idx + 1}: ${segOpened ? 'Opened' : segAvailable ? 'Available' : dayObj?.state ?? 'Locked'}`}
                                        className={`h-1 rounded-full transition-colors duration-150 motion-reduce:transition-none ${
                                            segOpened
                                                ? 'bg-blue-500'
                                                : segAvailable
                                                    ? 'bg-blue-500/40'
                                                    : 'bg-white/[0.08]'
                                        }`}
                                    />
                                )
                            })}
                        </div>
                    </div>
                </header>

                {/* Vault Grid: 4 columns desktop, 2 tablet, 1 mobile */}
                <section aria-label='Daily vaults' className='space-y-4'>
                    <div className='flex items-center justify-between gap-4 pb-3 border-b border-white/10'>
                        <h2 className='text-[15px] font-semibold leading-5 text-[var(--ink-1)] m-0'>Daily vaults</h2>
                        <span className='inline-flex items-center gap-1.5 text-xs font-normal leading-4 text-[var(--ink-3)]'>
                            <Clock className='w-3.5 h-3.5' aria-hidden='true' />
                            <span>Unlocks daily at 00:00 UTC</span>
                        </span>
                    </div>

                    {statusError && !status ? (
                        <div
                            role='alert'
                            className={`${CARD_SURFACE} px-5 py-4 flex items-center justify-between gap-4 text-[13px] text-[var(--ink-2)]`}
                        >
                            <span>{statusError}</span>
                            <button
                                type='button'
                                onClick={() => {
                                    setLoading(true)
                                    fetchStatus()
                                }}
                                className={`bg-transparent border-0 p-0 text-[13px] font-semibold text-[var(--ink-1)] hover:underline underline-offset-4 cursor-pointer rounded ${FOCUS_RING}`}
                            >
                                Retry
                            </button>
                        </div>
                    ) : loading || !status ? (
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                            {Array.from({ length: totalDays }).map((_, idx) => (
                                <div
                                    key={idx}
                                    className={`${CARD_SURFACE} h-[148px] p-4 flex flex-col justify-between ${
                                        idx === totalDays - 1 ? 'col-span-1 sm:col-span-2 lg:col-span-2' : ''
                                    }`}
                                >
                                    <span className='h-3 w-16 rounded bg-white/10 animate-pulse' />
                                    <span className='h-8 w-12 rounded bg-white/10 animate-pulse' />
                                    <span className='h-3 w-24 rounded bg-white/10 animate-pulse' />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                            {status.days.map(day => {
                                const isOpened = day.state === 'opened'
                                const isAvailable = day.state === 'available'
                                const isRecoverable = day.state === 'recoverable'
                                const needsDiscord = day.state === 'requires_discord'
                                const isMissed = day.state === 'missed'
                                const isLocked = day.state === 'locked'
                                const isPeak = day.is_peak
                                const isSurge = day.is_surge
                                const isChristmas = day.date_utc.endsWith('-12-25')
                                const isAdminPreviewable = Boolean(status.is_admin && adminTestMode)
                                const isInteractiveCard = isAvailable || isRecoverable || needsDiscord || isAdminPreviewable
                                const claimMeta = day.claim ? RARITY_META[day.claim.rarity] : null
                                const isJustOpened = recentlyOpened?.day === day.day
                                const showRareSweep =
                                    isJustOpened &&
                                    (recentlyOpened.rarity === 'rare' ||
                                        recentlyOpened.rarity === 'epic' ||
                                        recentlyOpened.rarity === 'legendary' ||
                                        recentlyOpened.rarity === 'mythic')

                                // Single chip only when action or attention is needed; never Opened or Locked
                                const singleChip = isAvailable ? (
                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-semibold leading-4 border bg-blue-500/[0.15] border-blue-500/40 text-blue-300'>
                                        Ready
                                    </span>
                                ) : isMissed || isRecoverable ? (
                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-semibold leading-4 border bg-amber-500/10 border-amber-500/30 text-amber-300'>
                                        Missed
                                    </span>
                                ) : isSurge ? (
                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-semibold leading-4 border bg-white/[0.06] border-white/10 text-[var(--ink-2)]'>
                                        2&times; ODDS
                                    </span>
                                ) : isChristmas ? (
                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-semibold leading-4 border bg-white/[0.06] border-white/10 text-[var(--ink-2)]'>
                                        Christmas
                                    </span>
                                ) : null

                                const cardStateClasses = isAvailable
                                    ? 'border-blue-500/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_28px_-10px_rgba(59,130,246,0.45)]'
                                    : ''

                                const hoverClasses = isInteractiveCard
                                    ? 'hover:border-white/20 hover:-translate-y-[2px] motion-reduce:hover:translate-y-0'
                                    : ''

                                return (
                                    <motion.div
                                        key={day.day}
                                        animate={
                                            !prefersReducedMotion && openingDay === day.day
                                                ? { rotateX: [0, -10, 0], scale: [1, 0.985, 1] }
                                                : !prefersReducedMotion && isJustOpened
                                                    ? { rotateY: [90, 0], opacity: [0.3, 1] }
                                                    : undefined
                                        }
                                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                                        className={`relative overflow-hidden ${CARD_SURFACE} h-[148px] p-4 flex flex-col justify-between transition-[transform,border-color,box-shadow] duration-150 motion-reduce:transition-none ${cardStateClasses} ${hoverClasses} ${
                                            isPeak ? 'col-span-1 sm:col-span-2 lg:col-span-2' : ''
                                        }`}
                                    >
                                        {/* Subtle Rare/Epic/Legendary/Mythic Light Sweep on Reveal */}
                                        {showRareSweep && !prefersReducedMotion && (
                                            <motion.div
                                                aria-hidden='true'
                                                initial={{ x: '-120%' }}
                                                animate={{ x: '220%' }}
                                                transition={{ duration: 0.65, ease: 'easeOut' }}
                                                className='pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.15] to-transparent z-[5]'
                                            />
                                        )}

                                        <div
                                            className={`relative z-10 h-full flex flex-col justify-between ${
                                                isLocked ? 'opacity-70' : ''
                                            }`}
                                        >
                                            {/* Row 1: Date (left, ink-3) + Christmas tag when corner chip is occupied + single action/attention chip (right) */}
                                            <div className='flex items-center justify-between gap-2 min-w-0'>
                                                <span className='text-xs font-normal leading-4 text-[var(--ink-3)] tabular-nums truncate'>
                                                    {day.date_utc.slice(5)} UTC
                                                    {isChristmas && (isAvailable || isMissed || isRecoverable || isSurge) && (
                                                        <span className='text-[#EBCB6F] font-medium'> &middot; Christmas</span>
                                                    )}
                                                </span>
                                                {singleChip}
                                            </div>

                                            {/* Row 2: Numeral + opened reward (or Peak 56px numeral + champagne subtitle) */}
                                            {isPeak ? (
                                                <div className='flex items-end justify-between gap-4 min-w-0'>
                                                    <div className='min-w-0'>
                                                        <div className='text-[56px] font-semibold leading-[0.88] tabular-nums text-[var(--ink-1)]'>
                                                            {day.day}
                                                        </div>
                                                        <div className='text-[14px] font-medium leading-4 text-[#EBCB6F] mt-1.5 truncate'>
                                                            NYE Finale &middot; 5&times; Mythic odds
                                                        </div>
                                                    </div>

                                                    {isOpened && day.claim && claimMeta ? (
                                                        <motion.div
                                                            initial={isJustOpened && !prefersReducedMotion ? { opacity: 0, y: 6 } : false}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className='min-w-0 text-right space-y-0.5'
                                                        >
                                                            <div className='flex items-center justify-end gap-1.5 text-xs font-normal leading-4 text-[var(--ink-3)]'>
                                                                <span
                                                                    aria-hidden='true'
                                                                    className='w-1.5 h-1.5 rounded-full shrink-0'
                                                                    style={{ backgroundColor: claimMeta.color }}
                                                                />
                                                                <span className='truncate'>{claimMeta.label}</span>
                                                            </div>
                                                            <div className='text-[18px] font-semibold leading-6 text-[var(--ink-1)] tabular-nums truncate'>
                                                                {day.claim.final_bolts > 0
                                                                    ? `+${formatBolts(Math.round(day.claim.final_bolts))} BOLTs`
                                                                    : formatBoltsInText(day.claim.prize_label)}
                                                            </div>
                                                        </motion.div>
                                                    ) : isChristmas && isSurge && (isAvailable || isMissed || isRecoverable) ? (
                                                        <span className='text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-2)] shrink-0'>
                                                            2&times; odds
                                                        </span>
                                                    ) : null}
                                                </div>
                                            ) : (
                                                <div className='flex items-end justify-between gap-3 min-w-0'>
                                                    <div className='flex flex-col shrink-0'>
                                                        <span className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)] leading-none'>
                                                            DAY
                                                        </span>
                                                        <span className='text-[36px] font-semibold leading-none tabular-nums text-[var(--ink-1)] mt-1'>
                                                            {day.day}
                                                        </span>
                                                    </div>

                                                    {isOpened && day.claim && claimMeta ? (
                                                        <motion.div
                                                            initial={isJustOpened && !prefersReducedMotion ? { opacity: 0, y: 6 } : false}
                                                            animate={{ opacity: 1, y: 0 }}
                                                            transition={{ duration: 0.2 }}
                                                            className='min-w-0 text-right space-y-0.5'
                                                        >
                                                            <div className='flex items-center justify-end gap-1.5 text-xs font-normal leading-4 text-[var(--ink-3)]'>
                                                                <span
                                                                    aria-hidden='true'
                                                                    className='w-1.5 h-1.5 rounded-full shrink-0'
                                                                    style={{ backgroundColor: claimMeta.color }}
                                                                />
                                                                <span className='truncate'>{claimMeta.label}</span>
                                                            </div>
                                                            <div className='text-[18px] font-semibold leading-6 text-[var(--ink-1)] tabular-nums truncate'>
                                                                {day.claim.final_bolts > 0
                                                                    ? `+${formatBolts(Math.round(day.claim.final_bolts))} BOLTs`
                                                                    : formatBoltsInText(day.claim.prize_label)}
                                                            </div>
                                                        </motion.div>
                                                    ) : isChristmas && isSurge && (isAvailable || isMissed || isRecoverable) ? (
                                                        <span className='text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-2)] shrink-0'>
                                                            2&times; odds
                                                        </span>
                                                    ) : null}
                                                </div>
                                            )}

                                            {/* Row 3: One message per state (or full-width 40px primary CTA for Ready) */}
                                            {isPeak ? (
                                                <div className='flex items-center justify-between gap-3 min-w-0'>
                                                    <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-white/10 bg-white/[0.05] text-xs font-normal text-[var(--ink-2)] shrink-0'>
                                                        <Award className='w-3.5 h-3.5 text-[#EBCB6F] shrink-0' aria-hidden='true' />
                                                        <span>2027 Pioneer badge</span>
                                                    </span>

                                                    <div className='flex items-center justify-end gap-2 min-w-0'>
                                                        {isAvailable ? (
                                                            <Button
                                                                type='button'
                                                                variant='primary'
                                                                size='sm'
                                                                disabled={openingDay !== null}
                                                                loading={openingDay === day.day}
                                                                onClick={() => handleVaultClick(day)}
                                                            >
                                                                Open vault
                                                            </Button>
                                                        ) : isRecoverable ? (
                                                            <Button
                                                                type='button'
                                                                variant='secondary'
                                                                size='sm'
                                                                disabled={openingDay !== null}
                                                                loading={openingDay === day.day}
                                                                onClick={() => handleVaultClick(day)}
                                                            >
                                                                <RotateCcw className='w-3.5 h-3.5' aria-hidden='true' />
                                                                <span>Recover</span>
                                                            </Button>
                                                        ) : needsDiscord ? (
                                                            <Button
                                                                type='button'
                                                                variant='secondary'
                                                                size='sm'
                                                                disabled={openingDay !== null}
                                                                onClick={() => handleVaultClick(day)}
                                                            >
                                                                Link Discord
                                                            </Button>
                                                        ) : isOpened ? (
                                                            <span className='inline-flex items-center gap-1.5 text-xs font-normal text-[var(--ink-3)]'>
                                                                <CheckCircle2 className='w-4 h-4 text-emerald-400 shrink-0' aria-hidden='true' />
                                                                <span>{day.claim?.is_recovery ? 'Recovered' : 'Claimed'}</span>
                                                            </span>
                                                        ) : isMissed ? (
                                                            <span className='text-xs font-normal text-amber-300 truncate'>
                                                                {status.recoveries_used < status.max_recoveries
                                                                    ? 'Recover w/ 2 boosts'
                                                                    : 'Missed'}
                                                            </span>
                                                        ) : (
                                                            <span className='inline-flex items-center gap-1.5 text-xs font-normal text-[var(--ink-3)] tabular-nums truncate'>
                                                                <Lock className='w-4 h-4 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                                                                <span>{formatRelativeUnlock(day.unlock_at, nowMs)}</span>
                                                            </span>
                                                        )}

                                                        {isAdminPreviewable && !isAvailable && !isRecoverable && !needsDiscord && (
                                                            <button
                                                                type='button'
                                                                onClick={() => handleVaultClick(day)}
                                                                disabled={openingDay !== null}
                                                                className={`px-2 py-0.5 rounded border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-[var(--ink-2)] text-[11px] font-normal leading-4 transition-colors duration-150 cursor-pointer disabled:opacity-50 shrink-0 ${FOCUS_RING}`}
                                                            >
                                                                Preview
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : isAvailable ? (
                                                <Button
                                                    type='button'
                                                    variant='primary'
                                                    size='md'
                                                    disabled={openingDay !== null}
                                                    loading={openingDay === day.day}
                                                    onClick={() => handleVaultClick(day)}
                                                    className='w-full !h-[40px]'
                                                >
                                                    Open vault
                                                </Button>
                                            ) : needsDiscord ? (
                                                <Button
                                                    type='button'
                                                    variant='secondary'
                                                    size='md'
                                                    disabled={openingDay !== null}
                                                    onClick={() => handleVaultClick(day)}
                                                    className='w-full !h-[40px]'
                                                >
                                                    Link Discord
                                                </Button>
                                            ) : (
                                                <div className='flex items-center justify-between gap-2 min-w-0'>
                                                    <div className='flex items-center gap-1.5 min-w-0'>
                                                        {isOpened ? (
                                                            <>
                                                                <CheckCircle2 className='w-4 h-4 text-emerald-400 shrink-0' aria-hidden='true' />
                                                                <span className='text-xs font-normal text-[var(--ink-3)] truncate'>
                                                                    {day.claim?.is_recovery ? 'Recovered' : 'Claimed'}
                                                                </span>
                                                            </>
                                                        ) : isRecoverable ? (
                                                            <>
                                                                <span className='text-xs font-normal text-amber-300 shrink-0'>
                                                                    Missed
                                                                </span>
                                                                <Button
                                                                    type='button'
                                                                    variant='secondary'
                                                                    size='sm'
                                                                    disabled={openingDay !== null}
                                                                    loading={openingDay === day.day}
                                                                    onClick={() => handleVaultClick(day)}
                                                                    className='ml-auto'
                                                                >
                                                                    <RotateCcw className='w-3.5 h-3.5' aria-hidden='true' />
                                                                    <span>Recover</span>
                                                                </Button>
                                                            </>
                                                        ) : isMissed ? (
                                                            <span className='text-xs font-normal text-amber-300 truncate'>
                                                                {status.recoveries_used < status.max_recoveries
                                                                    ? 'Recover w/ 2 boosts'
                                                                    : 'Missed'}
                                                            </span>
                                                        ) : (
                                                            <>
                                                                <Lock className='w-4 h-4 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                                                                <span className='text-xs font-normal text-[var(--ink-3)] tabular-nums truncate'>
                                                                    {formatRelativeUnlock(day.unlock_at, nowMs)}
                                                                </span>
                                                            </>
                                                        )}
                                                    </div>

                                                    {isAdminPreviewable && !isRecoverable && (
                                                        <button
                                                            type='button'
                                                            onClick={() => handleVaultClick(day)}
                                                            disabled={openingDay !== null}
                                                            className={`px-2 py-0.5 rounded border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-[var(--ink-2)] text-[11px] font-normal leading-4 transition-colors duration-150 cursor-pointer disabled:opacity-50 shrink-0 ${FOCUS_RING}`}
                                                        >
                                                            Preview
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )
                            })}
                        </div>
                    )}
                </section>

                {/* Boost Discord Banner — neutral surface, no blue left border */}
                <aside
                    role='status'
                    className={`${CARD_SURFACE} p-5 flex flex-col md:flex-row md:items-center justify-between gap-4`}
                >
                    <div className='flex items-start gap-4 min-w-0'>
                        <div className='w-10 h-10 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-[var(--ink-1)] shrink-0'>
                            <DiscordSvgIcon className='w-5 h-5 fill-current' />
                        </div>
                        <div className='space-y-1 min-w-0'>
                            <div className='text-[15px] font-semibold leading-5 text-[var(--ink-1)]'>
                                {isHyper
                                    ? 'HYPERCHARGE enabled — 1.5× BOLTs + 1 missed-day recovery'
                                    : isOver
                                        ? 'OVERDRIVE enabled — 1.25× BOLTs on vault drops'
                                        : 'Boost our Discord for event multipliers'}
                            </div>
                            <p className='text-[13px] font-normal leading-5 text-[var(--ink-2)] m-0'>
                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>1</span> active boost gives{' '}
                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>1.25&times; BOLTs</span>.{' '}
                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>2</span> active boosts give{' '}
                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>1.5&times; BOLTs</span> and
                                unlock{' '}
                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>1 missed-day recovery</span>{' '}
                                (until {recoveryEndLabel}). Item drops &amp; the{' '}
                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>8,000</span> Mythic cap stay{' '}
                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>1&times;</span>.
                            </p>
                            <div className='text-xs font-normal leading-4 text-[var(--ink-3)] pt-0.5 tabular-nums'>
                                Your boosts:{' '}
                                <span className='text-[var(--ink-1)] font-semibold'>
                                    {activeBoostCount} active &rarr; {activeMultiplierText}
                                </span>
                                {status && status.recoveries_used >= status.max_recoveries && isHyper && (
                                    <span className='ml-2 text-[var(--ink-3)]'>
                                        &middot; Recovery used ({status.recoveries_used}/{status.max_recoveries})
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <Button
                        as='a'
                        href='https://discord.gg/freevps'
                        target='_blank'
                        rel='noreferrer'
                        variant='discord'
                        size='md'
                        className='shrink-0'
                    >
                        <DiscordSvgIcon className='w-4 h-4 fill-current' />
                        <span>Boost Discord</span>
                        <ExternalLink className='w-3.5 h-3.5 opacity-80' aria-hidden='true' />
                    </Button>
                </aside>

                {/* Live Drops Feed */}
                <section aria-label='Recent drops' className={`${CARD_SURFACE} p-5`}>
                    <RecentDrops limit={6} compact />
                </section>

                {/* Live Public Odds & Loot Table Drawer (Collapsed by default) */}
                {status && (
                    <section className={`${CARD_SURFACE} overflow-hidden`}>
                        <button
                            type='button'
                            onClick={() => setOddsOpen(o => !o)}
                            aria-expanded={oddsOpen}
                            aria-controls='event-loot-table'
                            className={`w-full px-5 py-4 bg-transparent border-0 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.03] transition-colors duration-150 ${FOCUS_RING} focus-visible:ring-inset`}
                        >
                            <div className='space-y-1'>
                                <h2 className='text-[15px] font-semibold leading-5 text-[var(--ink-1)] m-0'>
                                    Loot Table &amp; Exact Drop Rates
                                </h2>
                                <p className='text-[13px] font-normal leading-4 text-[var(--ink-2)] m-0'>
                                    No guaranteed rarity floors &mdash; pure CSPRNG math with chance bumps on {boostDaysLabel}.
                                </p>
                            </div>
                            {oddsOpen ? (
                                <ChevronUp className='w-4 h-4 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                            ) : (
                                <ChevronDown className='w-4 h-4 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                            )}
                        </button>

                        {oddsOpen && (
                            <div id='event-loot-table' className='px-5 pb-5 pt-4 border-t border-white/10 space-y-6'>
                                <div className='overflow-x-auto max-h-72 overflow-y-auto rounded-xl border border-white/10'>
                                    <table className='w-full text-[13px] border-collapse'>
                                        <thead className='sticky top-0 z-10 bg-neutral-950'>
                                            <tr className='border-b border-white/10 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>
                                                <th scope='col' className='py-2.5 px-4 text-left whitespace-nowrap'>
                                                    Day Tier
                                                </th>
                                                {LOOT_RARITIES.map(r => (
                                                    <th
                                                        key={r}
                                                        scope='col'
                                                        className='py-2.5 px-4 text-right whitespace-nowrap'
                                                    >
                                                        <span className='inline-flex items-center justify-end gap-2'>
                                                            <span
                                                                aria-hidden='true'
                                                                className='w-2 h-2 rounded-full shrink-0'
                                                                style={{ backgroundColor: RARITY_META[r].color }}
                                                            />
                                                            <span>{RARITY_META[r].label}</span>
                                                        </span>
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className='divide-y divide-white/[0.06] tabular-nums'>
                                            {(['standard', 'surge', 'peak'] as const).map(pk => {
                                                const prof = status.odds_profiles[pk]
                                                if (!prof) return null
                                                const isActiveTier = activeTierKey === pk
                                                return (
                                                    <tr
                                                        key={pk}
                                                        className={isActiveTier ? 'bg-blue-500/[0.08]' : undefined}
                                                    >
                                                        <td className='py-2.5 px-4 text-left text-[13px] font-normal text-[var(--ink-1)] whitespace-nowrap'>
                                                            <span className='inline-flex items-center gap-2'>
                                                                <span>{prof.label}</span>
                                                                {isActiveTier && (
                                                                    <span className='px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-500/[0.15] border border-blue-500/[0.35] text-blue-300'>
                                                                        Today
                                                                    </span>
                                                                )}
                                                            </span>
                                                        </td>
                                                        {LOOT_RARITIES.map(r => (
                                                            <td
                                                                key={r}
                                                                className={`py-2.5 px-4 text-right text-[13px] whitespace-nowrap ${
                                                                    isActiveTier
                                                                        ? 'text-[var(--ink-1)] font-semibold'
                                                                        : 'text-[var(--ink-2)] font-normal'
                                                                }`}
                                                            >
                                                                {((prof.weights_bps[r] ?? 0) / 100).toFixed(2)}%
                                                            </td>
                                                        ))}
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                <div className='border-t border-white/10 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4'>
                                    {LOOT_RARITIES.map(r => {
                                        const meta = RARITY_META[r]
                                        const pool = status.loot_pool[r] || []
                                        return (
                                            <div key={r} className='space-y-2'>
                                                <div className='flex items-center gap-2 text-xs font-semibold leading-4 text-[var(--ink-1)]'>
                                                    <span
                                                        aria-hidden='true'
                                                        className='w-2 h-2 rounded-full shrink-0'
                                                        style={{ backgroundColor: meta.color }}
                                                    />
                                                    <span>{meta.label}</span>
                                                </div>
                                                <ul className='space-y-1 text-xs font-normal leading-4 text-[var(--ink-2)] list-none p-0 m-0'>
                                                    {pool.map(item => (
                                                        <li key={item.key}>{item.label}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )
                                    })}
                                </div>

                                <p className='text-xs font-normal leading-4 text-[var(--ink-3)] m-0'>
                                    Vaults unlock daily at <span className='text-[var(--ink-1)] font-semibold'>00:00 UTC</span>.
                                    {status.peak_day_badge_guaranteed && (
                                        <>
                                            {' '}
                                            Opening the Day {peakDay} vault also awards the exclusive{' '}
                                            <span className='text-[var(--ink-1)] font-semibold'>2027 Pioneer</span> badge alongside
                                            your pure-RNG drop.
                                        </>
                                    )}
                                </p>
                            </div>
                        )}
                    </section>
                )}

                {/* Collapsed Admin Dev Panel (Root admins only) */}
                {status?.is_admin && (
                    <section className={`${CARD_SURFACE} font-mono overflow-hidden`}>
                        <button
                            type='button'
                            onClick={() => setAdminOpen(o => !o)}
                            aria-expanded={adminOpen}
                            aria-controls='event-admin-panel'
                            className={`w-full px-4 py-2.5 bg-transparent border-0 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.03] transition-colors duration-150 font-mono ${FOCUS_RING} focus-visible:ring-inset`}
                        >
                            <div className='flex items-center gap-2 text-xs text-[var(--ink-3)]'>
                                <Terminal className='w-3.5 h-3.5' aria-hidden='true' />
                                <span className='text-[var(--ink-2)]'>Admin</span>
                                <span>(zero DB writes)</span>
                                {adminTestMode && (
                                    <span className='px-2 py-0.5 rounded-full bg-white/[0.06] border border-blue-500/60 text-blue-400 text-[11px] leading-4'>
                                        test_mode=on
                                    </span>
                                )}
                            </div>
                            {adminOpen ? (
                                <ChevronUp className='w-3.5 h-3.5 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                            ) : (
                                <ChevronDown className='w-3.5 h-3.5 text-[var(--ink-3)] shrink-0' aria-hidden='true' />
                            )}
                        </button>

                        {adminOpen && (
                            <div id='event-admin-panel' className='px-4 pb-4 pt-3 border-t border-white/10 space-y-3 text-xs'>
                                <div className='flex flex-wrap items-center gap-2'>
                                    <button
                                        type='button'
                                        onClick={() => {
                                            setAdminTestMode(on => {
                                                const next = !on
                                                if (!next) setSimBoosts(null)
                                                return next
                                            })
                                        }}
                                        className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors duration-150 ${FOCUS_RING} ${
                                            adminTestMode
                                                ? 'bg-white/[0.08] border-blue-500 text-blue-400'
                                                : 'bg-white/[0.04] border-white/10 text-[var(--ink-2)] hover:border-white/25'
                                        }`}
                                    >
                                        {adminTestMode ? `Test Mode: ON (All ${totalDays} Vaults Openable)` : 'Test Mode: OFF'}
                                    </button>
                                    {adminTestMode && (
                                        <div className='flex items-center gap-1'>
                                            {([0, 1, 2] as const).map(n => (
                                                <button
                                                    key={n}
                                                    type='button'
                                                    onClick={() => setSimBoosts(n)}
                                                    className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors duration-150 ${FOCUS_RING} ${
                                                        simBoosts === n
                                                            ? 'bg-white/[0.08] border-blue-500 text-blue-400'
                                                            : 'bg-white/[0.04] border-white/10 text-[var(--ink-3)] hover:text-[var(--ink-1)] hover:border-white/25'
                                                    }`}
                                                >
                                                    {n === 0 ? '0B (1×)' : n === 1 ? '1B (1.25×)' : '2B (1.5×)'}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className='flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]'>
                                    <span className='text-[11px] text-[var(--ink-3)] mr-1'>day{peakDay}_preview:</span>
                                    <button
                                        type='button'
                                        onClick={() => handleAdminPreview('random', peakDay)}
                                        className={`px-2 py-1 rounded text-[11px] font-mono border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/25 text-[var(--ink-2)] cursor-pointer transition-colors duration-150 ${FOCUS_RING}`}
                                    >
                                        random
                                    </button>
                                    {LOOT_RARITIES.map(r => (
                                        <button
                                            key={r}
                                            type='button'
                                            onClick={() => handleAdminPreview(r, peakDay)}
                                            className={`px-2 py-1 rounded text-[11px] font-mono border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/25 text-[var(--ink-2)] cursor-pointer transition-colors duration-150 inline-flex items-center gap-1.5 ${FOCUS_RING}`}
                                        >
                                            <span
                                                aria-hidden='true'
                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                style={{ backgroundColor: RARITY_META[r].color }}
                                            />
                                            <span>{r}</span>
                                        </button>
                                    ))}
                                </div>

                                <div className='flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]'>
                                    <span className='text-[11px] text-[var(--ink-3)] mr-1'>card_preview:</span>
                                    {(
                                        [
                                            { type: 'bolts', label: 'BOLTs (8k SpinPass)', rarity: 'mythic' },
                                            { type: 'vps_voucher', label: 'Voucher (AdmitOne)', rarity: 'epic' },
                                            { type: 'wheel_recharge', label: 'Recharge (Burn)', rarity: 'rare' },
                                            { type: 'vps_nano_pass', label: 'Free VPS (Tear Pass)', rarity: 'legendary' },
                                            { type: 'vps_days', label: '+7 VPS Days (Tear Pass)', rarity: 'epic' },
                                        ] as const
                                    ).map(btn => (
                                        <button
                                            key={btn.type}
                                            type='button'
                                            onClick={() => handleAdminPreview(btn.rarity, peakDay, btn.type)}
                                            className={`px-2 py-1 rounded text-[11px] font-mono border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] hover:border-white/25 text-[var(--ink-2)] cursor-pointer transition-colors duration-150 ${FOCUS_RING}`}
                                        >
                                            {btn.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                )}
            </div>

            <VaultUnboxingModal
                open={unboxOpen}
                dayNumber={unboxDay}
                result={unboxResult}
                servers={ownedServers}
                onClose={(didBurnRecharge) => {
                    setUnboxOpen(false)
                    if (unboxResult && !unboxResult.preview) {
                        setRecentlyOpened({ day: unboxDay, rarity: unboxResult.rarity })
                    }
                    if (didBurnRecharge && !hideRewardsLink) navigate('/rewards')
                }}
                onBurnRecharge={handleBurnRecharge}
                onActivateFreeVps={handleActivateFreeVps}
                onRedeemVpsDays={handleRedeemVpsDays}
            />

            {freePassDeploy && (
                <Suspense fallback={null}>
                    <VpsDeployModal
                        opened={Boolean(freePassDeploy)}
                        freePass={freePassDeploy}
                        onClose={() => setFreePassDeploy(null)}
                        onSuccess={() => {
                            setFreePassDeploy(null)
                            fetchStatus()
                            notify({
                                title: 'Free VPS Nano Deployed!',
                                message: 'Your Free VPS Nano Pass was redeemed and your server is provisioning.',
                                color: 'green',
                            })
                        }}
                    />
                </Suspense>
            )}

            <ConnectDiscordModal
                opened={connectModalOpen}
                onClose={() => setConnectModalOpen(false)}
                onSuccess={() => {
                    setConnectModalOpen(false)
                    fetchStatus()
                }}
            />
        </PageContentBlock>
    )
}

export default Advent2027Container
