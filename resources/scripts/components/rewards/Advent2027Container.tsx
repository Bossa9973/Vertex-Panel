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
    AlertCircle,
    Snowflake,
    Gift,
    Clock,
    Calendar,
    ExternalLink,
    Package,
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
    formatCountdown,
    OwnedServer,
    RARITY_META,
    RewardRarity,
} from './types'
import type { FreeVpsPassConfig } from '@/components/dashboard/VpsDeployModal'
import { soundEngine } from './soundEngine'
import { getPrizeIcon } from './prizeIcons'
import { VaultUnboxingModal } from './VaultUnboxingModal'
import { RecentDrops } from './RecentDrops'
import { useSeasonalTheme } from './useSeasonalTheme'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

const LOOT_RARITIES: RewardRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic']

const FOCUS_RING =
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-accent-100'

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

export const Advent2027Container: React.FC = () => {
    const notify = useNotify()
    const navigate = useNavigate()
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideRewardsLink = isHiddenFromCurrentUser('rewards')
    const prefersReducedMotion = Boolean(useReducedMotion())
    const { christmas } = useSeasonalTheme()
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)

    const [status, setStatus] = useState<AdventStatusResponse | null>(null)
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

    // Admin Test Mode (root_admin only — unlocks all 11 vaults in read-only simulation)
    const [adminTestMode, setAdminTestMode] = useState(false)
    const [simBoosts, setSimBoosts] = useState<0 | 1 | 2 | null>(null)

    const fetchStatus = useCallback(async () => {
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
            }
            if (invRes?.data?.data?.servers) {
                setOwnedServers(invRes.data.data.servers)
            }
        } catch (err) {
            console.error('Failed to load 11 Days to 2027 status:', err)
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
        day = 11,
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
    const totalDays = status?.total_days ?? 11
    const openedCount = status?.opened_count ?? 0
    const activeBoostCount = booster?.effective_boosts ?? 0
    const activeMultiplierText = isHyper ? '1.5× BOLTs' : isOver ? '1.25× BOLTs' : '1× (1 boost = 1.25×, 2 boosts = 1.5×)'

    // Determine today's active odds tier for highlighting in the loot table
    const activeTierKey: 'standard' | 'surge' | 'peak' | null = (() => {
        if (!status?.days?.length) return null
        const todayVault =
            status.days.find(d => d.state === 'available' || d.state === 'requires_discord') ??
            [...status.days].reverse().find(d => d.state !== 'locked') ??
            status.days[0]
        return todayVault?.odds_profile ?? null
    })()

    return (
        <PageContentBlock title='11 Days to 2027'>
            <div
                data-season={christmas ? 'christmas' : undefined}
                className='font-sans space-y-6 pb-8'
            >
                {/* Top Navigation Row */}
                <div className='relative flex items-center justify-between gap-4 pb-3 border-b border-white/10'>
                    {!hideRewardsLink ? (
                        <Link
                            to='/rewards'
                            className={`inline-flex items-center gap-2 text-xs font-medium leading-4 text-accent-600 hover:text-foreground transition-colors rounded ${FOCUS_RING}`}
                        >
                            <ArrowLeft className='w-4 h-4' aria-hidden='true' />
                            <span>Back to Daily Wheel</span>
                        </Link>
                    ) : (
                        <Link
                            to='/'
                            className={`inline-flex items-center gap-2 text-xs font-medium leading-4 text-accent-600 hover:text-foreground transition-colors rounded ${FOCUS_RING}`}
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
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-neutral-900/70 border border-white/10 hover:border-white/20 text-accent-600 hover:text-foreground transition-colors cursor-pointer ${FOCUS_RING}`}
                    >
                        {muted ? (
                            <VolumeX className='w-4 h-4' aria-hidden='true' />
                        ) : (
                            <Volume2 className='w-4 h-4' aria-hidden='true' />
                        )}
                    </button>
                    {christmas && (
                        <div className='xmas-hairline absolute bottom-[-1px] left-0 right-0' aria-hidden='true' />
                    )}
                </div>

                {/* Hero & Stats */}
                <header className='space-y-6'>
                    {/* Hero Row: mobile puts timer block on top (flex-col-reverse), desktop puts timer on right */}
                    <div className='flex flex-col-reverse lg:flex-row lg:items-end justify-between gap-6'>
                        <div className='space-y-2'>
                            <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-xs font-medium leading-4 text-blue-300'>
                                <Snowflake className='w-3.5 h-3.5 text-blue-400' aria-hidden='true' />
                                <span>Vertex Winter Event &middot; Dec 21 &ndash; Dec 31, 2026</span>
                            </span>
                            <h1 className='text-5xl sm:text-[54px] font-semibold leading-[1.05] tracking-[-0.035em] text-foreground'>
                                11 Days to 2027
                            </h1>
                            <p className='text-sm font-normal leading-5 text-accent-600 max-w-xl'>
                                Every day unlocks a vault with pure luck-based drops &mdash; up to 8,000 BOLTs Mythic, VPS Nano
                                Passes, vouchers, site slots, and boosted odds on Days 3, 6 &amp; 11.
                            </p>
                        </div>

                        {/* Primary Next Vault Countdown CTA Block */}
                        <div className='rounded-2xl border border-white/10 bg-neutral-900/60 px-6 py-4 flex flex-col justify-between gap-1 shrink-0 min-w-[240px]'>
                            <span className='text-xs font-medium uppercase tracking-[0.14em] text-accent-600'>
                                Next vault
                            </span>
                            <div className='text-3xl sm:text-4xl font-semibold leading-10 tracking-tight text-foreground tabular-nums'>
                                {nextDropSec > 0 ? formatCountdown(nextDropSec) : 'Available now'}
                            </div>
                            <span className='inline-flex items-center gap-1.5 text-xs font-normal leading-4 text-accent-600'>
                                <Clock className='w-3.5 h-3.5' aria-hidden='true' />
                                <span>Unlocks 00:00 UTC</span>
                            </span>
                        </div>
                    </div>

                    {/* Stats Card with Dividers + 11-Segment Progress Bar Merged into Bottom Edge */}
                    <div className='rounded-2xl border border-white/10 bg-neutral-900/60 overflow-hidden'>
                        <dl className='grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]'>
                            <div className='p-4 sm:px-6 sm:py-4 space-y-2'>
                                <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-accent-600'>
                                    <Clock className='w-3.5 h-3.5 text-accent-600 shrink-0' aria-hidden='true' />
                                    <span>Next vault in</span>
                                </dt>
                                <dd className='text-2xl font-semibold leading-8 text-foreground tabular-nums'>
                                    {nextDropSec > 0 ? formatCountdown(nextDropSec) : 'Ready'}
                                </dd>
                            </div>
                            <div className='p-4 sm:px-6 sm:py-4 space-y-2 border-l border-white/[0.08] lg:border-l-0'>
                                <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-accent-600'>
                                    <Calendar className='w-3.5 h-3.5 text-accent-600 shrink-0' aria-hidden='true' />
                                    <span>Days to 2027</span>
                                </dt>
                                <dd className='text-xl sm:text-2xl font-semibold leading-8 text-foreground tabular-nums whitespace-nowrap'>
                                    {formatCountdown(countdownTo2027)}
                                </dd>
                            </div>
                            <div className='p-4 sm:px-6 sm:py-4 space-y-2'>
                                <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-accent-600'>
                                    <Gift className='w-3.5 h-3.5 text-accent-600 shrink-0' aria-hidden='true' />
                                    <span>Vaults opened</span>
                                </dt>
                                <dd className='text-2xl font-semibold leading-8 text-foreground tabular-nums'>
                                    {openedCount} <span className='text-base font-normal text-accent-600'>/ {totalDays}</span>
                                </dd>
                            </div>
                            <div className='p-4 sm:px-6 sm:py-4 space-y-2 border-l border-white/[0.08] lg:border-l-0'>
                                <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-accent-600'>
                                    {getPrizeIcon('bolts', 'w-4 h-4 text-blue-400')}
                                    <span>BOLTs won</span>
                                </dt>
                                <dd className='text-2xl font-semibold leading-8 text-foreground tabular-nums'>
                                    <NumberFlow value={Math.round(status?.total_bolts_won ?? 0)} />
                                </dd>
                            </div>
                            <div className='p-4 sm:px-6 sm:py-4 space-y-2 col-span-2 lg:col-span-1'>
                                <dt className='flex items-center gap-2 text-xs font-normal leading-4 text-accent-600'>
                                    <Package className='w-3.5 h-3.5 text-accent-600 shrink-0' aria-hidden='true' />
                                    <span>Items won</span>
                                </dt>
                                <dd className='text-2xl font-semibold leading-8 text-foreground tabular-nums'>
                                    {status?.items_won ?? 0}
                                </dd>
                            </div>
                        </dl>

                        {/* 11-Segment Progress Strip (1 segment per day) merged into card bottom */}
                        <div
                            role='progressbar'
                            aria-valuenow={openedCount}
                            aria-valuemin={0}
                            aria-valuemax={totalDays}
                            aria-label={`Vault progress: ${openedCount} of ${totalDays} opened`}
                            className='px-4 sm:px-6 py-3 bg-neutral-950/50 border-t border-white/[0.06] grid grid-cols-11 gap-2'
                        >
                            {Array.from({ length: totalDays }).map((_, idx) => {
                                const dayObj = status?.days?.[idx]
                                const segOpened = dayObj ? dayObj.state === 'opened' : idx < openedCount
                                const segAvailable = dayObj?.state === 'available'
                                return (
                                    <span
                                        key={idx}
                                        title={`Day ${idx + 1}: ${segOpened ? 'Opened' : segAvailable ? 'Available' : dayObj?.state ?? 'Locked'}`}
                                        className={`h-1.5 rounded-full transition-colors motion-reduce:transition-none ${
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
                    <div className='flex items-center justify-between gap-4 pb-3 border-b border-white/[0.06]'>
                        <h2 className='text-sm font-medium leading-5 text-foreground'>Daily vaults</h2>
                        <span className='inline-flex items-center gap-1.5 text-xs font-normal leading-4 text-accent-600'>
                            <Clock className='w-3.5 h-3.5' aria-hidden='true' />
                            <span>Unlocks daily at 00:00 UTC</span>
                        </span>
                    </div>

                    {loading || !status ? (
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                            {Array.from({ length: 11 }).map((_, idx) => (
                                <div
                                    key={idx}
                                    className={`min-h-[176px] rounded-2xl border border-white/[0.06] bg-neutral-900/40 ${
                                        idx === 10 ? 'col-span-1 sm:col-span-2 lg:col-span-2' : ''
                                    }`}
                                />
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
                                const isChristmasDay = day.day === 5
                                const isAdminPreviewable = Boolean(status.is_admin && adminTestMode)
                                const isOpenable = isAvailable || isRecoverable || needsDiscord
                                const isInteractiveCard = isOpenable || isAdminPreviewable
                                const claimMeta = day.claim ? RARITY_META[day.claim.rarity] : null
                                const isJustOpened = recentlyOpened?.day === day.day
                                const showRareSweep =
                                    isJustOpened &&
                                    (recentlyOpened.rarity === 'rare' ||
                                        recentlyOpened.rarity === 'epic' ||
                                        recentlyOpened.rarity === 'legendary' ||
                                        recentlyOpened.rarity === 'mythic')

                                // Card surface, border & elevation per state
                                const cardStateClasses = isAvailable
                                    ? isPeak
                                        ? 'bg-neutral-900/60 border-amber-400 shadow-[0_0_32px_-8px_rgba(251,191,36,0.3)]'
                                        : 'bg-blue-500/[0.08] border-blue-500 shadow-[0_0_32px_-8px_rgba(59,130,246,0.32)]'
                                    : isOpened
                                        ? isPeak
                                            ? 'bg-neutral-900/60 border-amber-400/60'
                                            : 'bg-neutral-900/60 border-blue-500/25'
                                        : isMissed || isRecoverable
                                            ? 'bg-neutral-950/60 border-dashed border-amber-500/[0.45]'
                                            : isPeak
                                                ? 'bg-neutral-900/60 border-amber-400/50'
                                                : isSurge
                                                    ? 'bg-neutral-950/60 border-white/10 border-t-2 border-t-blue-500/60'
                                                    : 'bg-neutral-950/60 border-white/10'

                                const hoverLiftClass = isInteractiveCard
                                    ? 'hover:-translate-y-0.5 motion-reduce:hover:translate-y-0'
                                    : ''
                                const showChristmasDay5 = christmas && isChristmasDay && !isOpened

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
                                        className={`relative overflow-hidden rounded-2xl border p-4 flex flex-col justify-between gap-4 min-h-[176px] transition-[transform,border-color,background-color] duration-200 motion-reduce:transition-none ${cardStateClasses} ${
                                            showChristmasDay5 ? 'xmas-day5-card' : ''
                                        } ${hoverLiftClass} ${
                                            isPeak ? 'col-span-1 sm:col-span-2 lg:col-span-2' : ''
                                        }`}
                                    >
                                        {/* Day 5 Christmas ribbon (2px red band with 6px gold center) */}
                                        {showChristmasDay5 && (
                                            <div className='xmas-day5-ribbon' aria-hidden='true' />
                                        )}
                                        {/* Subtle Rare/Epic/Legendary/Mythic Light Sweep on Reveal */}
                                        {showRareSweep && !prefersReducedMotion && (
                                            <motion.div
                                                aria-hidden='true'
                                                initial={{ x: '-120%' }}
                                                animate={{ x: '220%' }}
                                                transition={{ duration: 0.65, ease: 'easeOut' }}
                                                className='pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/[0.15] to-transparent'
                                            />
                                        )}

                                        {/* Faint Closed-Vault Watermark on Locked Cards */}
                                        {isLocked && (
                                            <Gift
                                                aria-hidden='true'
                                                className='pointer-events-none absolute -right-3 -bottom-3 w-20 h-20 text-white/[0.03]'
                                            />
                                        )}

                                        {/* Top Metadata Row */}
                                        <div className='relative z-10 flex items-center justify-between gap-2'>
                                            <span className='text-xs font-normal leading-4 text-accent-600 tabular-nums'>
                                                {day.date_utc.slice(5)} UTC
                                            </span>
                                            <div className='flex items-center gap-1.5 flex-wrap justify-end'>
                                                {isAvailable && (
                                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-medium leading-4 bg-blue-500/[0.15] border border-blue-500/40 text-blue-300'>
                                                        Ready
                                                    </span>
                                                )}
                                                {isChristmasDay && (
                                                    showChristmasDay5 ? (
                                                        <span className='xmas-day5-label'>Christmas</span>
                                                    ) : !isOpened ? (
                                                        <span className='px-2 py-0.5 rounded-full text-[11px] font-medium leading-4 bg-neutral-800 border border-white/10 text-accent-700'>
                                                            Christmas
                                                        </span>
                                                    ) : null
                                                )}
                                                {isSurge && (
                                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-medium leading-4 bg-blue-500/10 border border-blue-500/25 text-blue-300'>
                                                        2&times; ODDS
                                                    </span>
                                                )}
                                                {(isMissed || isRecoverable) && (
                                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-medium leading-4 bg-amber-500/10 border border-amber-500/30 text-amber-400'>
                                                        Missed
                                                    </span>
                                                )}
                                                {isOpened && (
                                                    <span className='inline-flex items-center gap-1 text-xs font-medium leading-4 text-blue-400'>
                                                        <CheckCircle2 className='w-3.5 h-3.5' aria-hidden='true' />
                                                        Opened
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Center Content */}
                                        <div className='relative z-10 flex-1 flex flex-col justify-center'>
                                            {isOpened && day.claim && claimMeta ? (
                                                <motion.div
                                                    initial={isJustOpened && !prefersReducedMotion ? { opacity: 0, y: 6 } : false}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ duration: 0.35 }}
                                                    className='space-y-1.5'
                                                >
                                                    <div className='flex items-center gap-1.5 text-[11px] font-medium leading-4 text-accent-600'>
                                                        <span
                                                            aria-hidden='true'
                                                            className='w-2 h-2 rounded-full shrink-0'
                                                            style={{ backgroundColor: claimMeta.color }}
                                                        />
                                                        <span>
                                                            Day {day.day} &middot; {claimMeta.label}
                                                        </span>
                                                    </div>
                                                    <div className='flex items-center gap-2 text-xl font-semibold leading-6 text-foreground tabular-nums'>
                                                        <span className='shrink-0' style={{ color: claimMeta.color }}>
                                                            {getPrizeIcon(day.claim.prize_type, 'w-5 h-5', {
                                                                isJackpot: day.claim.rarity === 'mythic',
                                                            })}
                                                        </span>
                                                        <span className='truncate'>
                                                            {day.claim.final_bolts > 0
                                                                ? `+${Math.round(day.claim.final_bolts).toLocaleString()} BOLTs`
                                                                : day.claim.prize_label}
                                                        </span>
                                                    </div>
                                                    {day.claim.is_recovery && (
                                                        <div className='text-xs leading-4 text-accent-600'>Recovered</div>
                                                    )}
                                                </motion.div>
                                            ) : isLocked ? (
                                                <div className='flex items-center justify-between gap-4'>
                                                    <div className='flex flex-col'>
                                                        <span className='text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-600'>
                                                            DAY
                                                        </span>
                                                        <span
                                                            className={`font-semibold leading-none tabular-nums mt-1 ${
                                                                isPeak
                                                                    ? 'text-4xl sm:text-5xl text-foreground'
                                                                    : 'text-3xl text-accent-600'
                                                            }`}
                                                        >
                                                            {day.day}
                                                        </span>
                                                        {isPeak && (
                                                            <span className='text-xs font-medium leading-4 text-amber-300 mt-2'>
                                                                NYE Finale &middot; 5&times; Mythic odds
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className='flex flex-col items-center justify-center text-center gap-1.5 pr-1'>
                                                        <span className='w-8 h-8 rounded-full bg-neutral-900 border border-white/[0.08] flex items-center justify-center text-accent-600'>
                                                            <Lock className='w-3.5 h-3.5' aria-hidden='true' />
                                                        </span>
                                                        <span className='text-[11px] font-normal leading-4 text-accent-600 tabular-nums whitespace-nowrap'>
                                                            {formatRelativeUnlock(day.unlock_at, nowMs)}
                                                        </span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className='flex flex-col'>
                                                    <span className='text-[10px] font-semibold uppercase tracking-[0.16em] text-accent-600'>
                                                        DAY
                                                    </span>
                                                    <div className='flex items-baseline gap-3 mt-1'>
                                                        <span
                                                            className={`font-semibold leading-none tabular-nums ${
                                                                isPeak
                                                                    ? 'text-4xl sm:text-5xl text-foreground'
                                                                    : 'text-3xl text-foreground'
                                                            }`}
                                                        >
                                                            {day.day}
                                                        </span>
                                                        {isPeak && (
                                                            <span className='text-xs font-medium leading-4 text-amber-300'>
                                                                NYE Finale &middot; 5&times; Mythic odds
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Bottom Action / Status Row */}
                                        <div className='relative z-10 flex flex-wrap items-center justify-between gap-2'>
                                            {isOpened ? (
                                                <div className='flex items-center justify-between gap-2 w-full'>
                                                    {day.has_badge_bonus ? (
                                                        <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-400/30 text-[11px] font-medium text-amber-300'>
                                                            <Award className='w-3.5 h-3.5' aria-hidden='true' />
                                                            +2027 Pioneer Badge
                                                        </span>
                                                    ) : (
                                                        <span className='text-xs leading-4 text-accent-600'>Claimed</span>
                                                    )}
                                                    {isAdminPreviewable && (
                                                        <button
                                                            type='button'
                                                            onClick={() => handleVaultClick(day)}
                                                            disabled={openingDay !== null}
                                                            className={`px-2 py-1 rounded border border-white/10 bg-neutral-900 hover:bg-neutral-800 text-accent-700 text-xs font-normal leading-4 transition-colors cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
                                                        >
                                                            Preview
                                                        </button>
                                                    )}
                                                </div>
                                            ) : isAvailable ? (
                                                <div className='w-full space-y-2'>
                                                    {day.has_badge_bonus && (
                                                        <div className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-400/30 text-xs font-medium text-amber-300'>
                                                            <Award className='w-3.5 h-3.5' aria-hidden='true' />
                                                            <span>+2027 Pioneer Badge</span>
                                                        </div>
                                                    )}
                                                    <button
                                                        type='button'
                                                        onClick={() => handleVaultClick(day)}
                                                        disabled={openingDay !== null}
                                                        className={`w-full py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 border border-blue-500 text-white text-xs font-medium leading-4 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                                                    >
                                                        {openingDay === day.day ? 'Opening...' : 'Open vault'}
                                                    </button>
                                                </div>
                                            ) : isRecoverable ? (
                                                <button
                                                    type='button'
                                                    onClick={() => handleVaultClick(day)}
                                                    disabled={openingDay !== null}
                                                    className={`w-full py-2 px-4 rounded-xl bg-amber-500/[0.15] hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-medium leading-4 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                                                >
                                                    <RotateCcw className='w-3.5 h-3.5' aria-hidden='true' />
                                                    <span>{openingDay === day.day ? 'Opening...' : 'Recover with 2 boosts'}</span>
                                                </button>
                                            ) : needsDiscord ? (
                                                <button
                                                    type='button'
                                                    onClick={() => handleVaultClick(day)}
                                                    disabled={openingDay !== null}
                                                    className={`w-full py-2 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/[0.15] hover:border-white/25 text-foreground text-xs font-medium leading-4 transition-colors cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
                                                >
                                                    Link Discord to open
                                                </button>
                                            ) : isMissed ? (
                                                <div className='flex items-center justify-between gap-2 w-full'>
                                                    <span className='inline-flex items-center gap-1.5 text-xs leading-4 text-amber-400/90'>
                                                        <AlertCircle className='w-3.5 h-3.5 shrink-0' aria-hidden='true' />
                                                        <span>
                                                            {status.recoveries_used < status.max_recoveries
                                                                ? 'Recover with 2 boosts'
                                                                : 'Missed'}
                                                        </span>
                                                    </span>
                                                    {isAdminPreviewable && (
                                                        <button
                                                            type='button'
                                                            onClick={() => handleVaultClick(day)}
                                                            disabled={openingDay !== null}
                                                            className={`px-2 py-1 rounded border border-white/10 bg-neutral-900 hover:bg-neutral-800 text-accent-700 text-xs font-normal leading-4 transition-colors cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
                                                        >
                                                            Preview
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className='flex items-center justify-between gap-2 w-full'>
                                                    {day.has_badge_bonus ? (
                                                        <div className='inline-flex items-center gap-2 px-2.5 py-1 rounded-xl bg-neutral-950/60 border border-amber-400/40 text-xs font-medium text-amber-300'>
                                                            {getPrizeIcon('badge', 'w-4 h-4 text-amber-400 shrink-0')}
                                                            <span>+2027 Pioneer Badge</span>
                                                            <span className='text-[10px] uppercase tracking-wider text-accent-600'>
                                                                &middot; Legendary
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className='text-xs leading-4 text-accent-600'>Locked</span>
                                                    )}
                                                    {isAdminPreviewable && (
                                                        <button
                                                            type='button'
                                                            onClick={() => handleVaultClick(day)}
                                                            disabled={openingDay !== null}
                                                            className={`px-2 py-1 rounded border border-white/10 bg-neutral-900 hover:bg-neutral-800 text-accent-700 text-xs font-normal leading-4 transition-colors cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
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

                {/* Secondary Area: Boost Banner + Loot Table (left) | Live Drops (right 320px on desktop) */}
                <div className='grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start'>
                    <div className='space-y-6 min-w-0'>
                        {/* Boost Discord Banner */}
                        <aside
                            role='status'
                            className='rounded-2xl border border-white/10 border-l-2 border-l-blue-500 bg-neutral-900/60 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4'
                        >
                    <div className='flex items-start gap-3.5 min-w-0'>
                        <div className='w-10 h-10 rounded-xl bg-neutral-950/60 border border-white/10 flex items-center justify-center text-blue-400 shrink-0'>
                            <DiscordSvgIcon className='w-5 h-5 fill-current' />
                        </div>
                        <div className='space-y-1 min-w-0'>
                            <div className='text-sm font-medium leading-5 text-foreground'>
                                {isHyper
                                    ? 'HYPERCHARGE enabled — 1.5× BOLTs + 1 missed-day recovery'
                                    : isOver
                                        ? 'OVERDRIVE enabled — 1.25× BOLTs on vault drops'
                                        : 'Boost our Discord for event multipliers'}
                            </div>
                            <p className='text-xs sm:text-sm font-normal leading-5 text-accent-600'>
                                1 active boost gives <span className='text-foreground font-medium'>1.25&times; BOLTs</span>. 2
                                active boosts give <span className='text-foreground font-medium'>1.5&times; BOLTs</span> and
                                unlock <span className='text-foreground font-medium'>1 missed-day recovery</span> (until Jan 3,
                                2027). Item drops &amp; the 8k Mythic cap stay 1&times;.
                            </p>
                            <div className='text-xs font-medium leading-4 text-accent-700 pt-0.5 tabular-nums'>
                                Your boosts:{' '}
                                <span className='text-foreground'>
                                    {activeBoostCount} active &rarr; {activeMultiplierText}
                                </span>
                                {status && status.recoveries_used >= status.max_recoveries && isHyper && (
                                    <span className='ml-2 text-accent-600'>
                                        &middot; Recovery used ({status.recoveries_used}/{status.max_recoveries})
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <a
                        href='https://discord.gg/freevps'
                        target='_blank'
                        rel='noreferrer'
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 border border-blue-500 text-white text-xs font-medium leading-4 transition-colors shrink-0 ${FOCUS_RING}`}
                    >
                        <DiscordSvgIcon className='w-4 h-4 fill-current' />
                        <span>Boost Discord</span>
                        <ExternalLink className='w-3.5 h-3.5 opacity-80' aria-hidden='true' />
                    </a>
                </aside>

                {/* Live Public Odds & Loot Table Drawer (Collapsed by default) */}
                {status && (
                    <section className='rounded-2xl border border-white/10 bg-neutral-900/60 overflow-hidden'>
                        <button
                            type='button'
                            onClick={() => setOddsOpen(o => !o)}
                            aria-expanded={oddsOpen}
                            aria-controls='event-loot-table'
                            className={`w-full px-6 py-4 bg-transparent border-0 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.03] transition-colors ${FOCUS_RING} focus-visible:ring-inset`}
                        >
                            <div className='space-y-1'>
                                <h2 className='text-sm font-medium leading-5 text-foreground'>
                                    Loot Table &amp; Exact Drop Rates
                                </h2>
                                <p className='text-xs font-normal leading-4 text-accent-600'>
                                    No guaranteed rarity floors &mdash; pure CSPRNG math with chance bumps on Days 3, 6 &amp; 11.
                                </p>
                            </div>
                            {oddsOpen ? (
                                <ChevronUp className='w-4 h-4 text-accent-600 shrink-0' aria-hidden='true' />
                            ) : (
                                <ChevronDown className='w-4 h-4 text-accent-600 shrink-0' aria-hidden='true' />
                            )}
                        </button>

                        {oddsOpen && (
                            <div id='event-loot-table' className='px-6 pb-6 pt-4 border-t border-white/10 space-y-6'>
                                {/* Clean Drop Rates Table with Sticky Header & Active Tier Highlight */}
                                <div className='overflow-x-auto max-h-72 overflow-y-auto rounded-xl border border-white/[0.08]'>
                                    <table className='w-full text-sm border-collapse'>
                                        <thead className='sticky top-0 z-10 bg-neutral-950'>
                                            <tr className='border-b border-white/10 text-xs font-medium leading-4 text-accent-600'>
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
                                                        <td className='py-2.5 px-4 text-left text-sm font-normal text-foreground whitespace-nowrap'>
                                                            <span className='inline-flex items-center gap-2'>
                                                                <span>{prof.label}</span>
                                                                {isActiveTier && (
                                                                    <span className='px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-500/[0.15] border border-blue-500/[0.35] text-blue-300'>
                                                                        Today
                                                                    </span>
                                                                )}
                                                            </span>
                                                        </td>
                                                        {LOOT_RARITIES.map(r => (
                                                            <td
                                                                key={r}
                                                                className={`py-2.5 px-4 text-right text-sm whitespace-nowrap ${
                                                                    isActiveTier
                                                                        ? 'text-foreground font-medium'
                                                                        : 'text-accent-700 font-normal'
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

                                {/* Simple 5-Column Reward List (No colored boxes) */}
                                <div className='border-t border-white/10 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4'>
                                    {LOOT_RARITIES.map(r => {
                                        const meta = RARITY_META[r]
                                        const pool = status.loot_pool[r] || []
                                        return (
                                            <div key={r} className='space-y-2'>
                                                <div className='flex items-center gap-2 text-xs font-medium leading-4 text-foreground'>
                                                    <span
                                                        aria-hidden='true'
                                                        className='w-2 h-2 rounded-full shrink-0'
                                                        style={{ backgroundColor: meta.color }}
                                                    />
                                                    <span>{meta.label}</span>
                                                </div>
                                                <ul className='space-y-1 text-xs font-normal leading-4 text-accent-600 list-none p-0 m-0'>
                                                    {pool.map(item => (
                                                        <li key={item.key}>{item.label}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )
                                    })}
                                </div>

                                <p className='text-xs font-normal leading-4 text-accent-600'>
                                    Vaults unlock daily at <span className='text-foreground font-medium'>00:00 UTC</span>.
                                    {status.day_11_badge_guaranteed && (
                                        <>
                                            {' '}
                                            Opening the Day 11 vault also awards the exclusive{' '}
                                            <span className='text-foreground font-medium'>2027 Pioneer</span> badge alongside
                                            your pure-RNG drop.
                                        </>
                                    )}
                                </p>
                            </div>
                        )}
                    </section>
                )}
                    </div>

                    <aside className='rounded-2xl border border-white/10 bg-neutral-900/40 px-5 py-5'>
                        <RecentDrops limit={6} compact />
                    </aside>
                </div>

                {/* Collapsed Admin Dev Panel (Root admins only) */}
                {status?.is_admin && (
                    <section className='rounded-2xl border border-white/10 bg-neutral-950/60 font-mono overflow-hidden'>
                        <button
                            type='button'
                            onClick={() => setAdminOpen(o => !o)}
                            aria-expanded={adminOpen}
                            aria-controls='event-admin-panel'
                            className={`w-full px-4 py-2 bg-transparent border-0 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/[0.03] transition-colors font-mono ${FOCUS_RING} focus-visible:ring-inset`}
                        >
                            <div className='flex items-center gap-2 text-xs text-accent-600'>
                                <Terminal className='w-3.5 h-3.5' aria-hidden='true' />
                                <span className='text-accent-700'>Admin</span>
                                <span>(zero DB writes)</span>
                                {adminTestMode && (
                                    <span className='px-2 py-0.5 rounded-full bg-neutral-800 border border-blue-500/60 text-blue-400 text-[11px] leading-4'>
                                        test_mode=on
                                    </span>
                                )}
                            </div>
                            {adminOpen ? (
                                <ChevronUp className='w-3.5 h-3.5 text-accent-600 shrink-0' aria-hidden='true' />
                            ) : (
                                <ChevronDown className='w-3.5 h-3.5 text-accent-600 shrink-0' aria-hidden='true' />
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
                                        className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors ${FOCUS_RING} ${
                                            adminTestMode
                                                ? 'bg-neutral-900 border-blue-500 text-blue-400'
                                                : 'bg-neutral-900 border-white/10 text-accent-700 hover:border-white/25'
                                        }`}
                                    >
                                        {adminTestMode ? 'Test Mode: ON (All 11 Vaults Openable)' : 'Test Mode: OFF'}
                                    </button>
                                    {adminTestMode && (
                                        <div className='flex items-center gap-1'>
                                            {([0, 1, 2] as const).map(n => (
                                                <button
                                                    key={n}
                                                    type='button'
                                                    onClick={() => setSimBoosts(n)}
                                                    className={`px-2 py-1 rounded text-[11px] font-mono border cursor-pointer transition-colors ${FOCUS_RING} ${
                                                        simBoosts === n
                                                            ? 'bg-neutral-800 border-blue-500 text-blue-400'
                                                            : 'bg-neutral-900 border-white/10 text-accent-600 hover:text-foreground hover:border-white/25'
                                                    }`}
                                                >
                                                    {n === 0 ? '0B (1×)' : n === 1 ? '1B (1.25×)' : '2B (1.5×)'}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className='flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]'>
                                    <span className='text-[11px] text-accent-600 mr-1'>day11_preview:</span>
                                    <button
                                        type='button'
                                        onClick={() => handleAdminPreview('random', 11)}
                                        className={`px-2 py-1 rounded text-[11px] font-mono border border-white/10 bg-neutral-900 hover:bg-neutral-800 hover:border-white/25 text-accent-700 cursor-pointer transition-colors ${FOCUS_RING}`}
                                    >
                                        random
                                    </button>
                                    {LOOT_RARITIES.map(r => (
                                        <button
                                            key={r}
                                            type='button'
                                            onClick={() => handleAdminPreview(r, 11)}
                                            className={`px-2 py-1 rounded text-[11px] font-mono border border-white/10 bg-neutral-900 hover:bg-neutral-800 hover:border-white/25 text-accent-700 cursor-pointer transition-colors inline-flex items-center gap-1.5 ${FOCUS_RING}`}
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
                                    <span className='text-[11px] text-accent-600 mr-1'>card_preview:</span>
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
                                            onClick={() => handleAdminPreview(btn.rarity, 11, btn.type)}
                                            className={`px-2 py-1 rounded text-[11px] font-mono border border-white/10 bg-neutral-900 hover:bg-neutral-800 hover:border-white/25 text-accent-700 cursor-pointer transition-colors ${FOCUS_RING}`}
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
