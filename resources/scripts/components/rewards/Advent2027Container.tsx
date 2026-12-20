import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import NumberFlow from '@number-flow/react'
import {
    Lock,
    CheckCircle2,
    Volume2,
    VolumeX,
    Info,
    Award,
    ChevronDown,
    ChevronUp,
    ArrowLeft,
    RotateCcw,
    Terminal,
    AlertCircle,
    Snowflake,
    Gift,
    Sparkles,
} from 'lucide-react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import ConnectDiscordModal from '@/components/dashboard/ConnectDiscordModal'
import http from '@/api/http'
import { useStoreActions } from '@/state'
import useNotify from '@/util/useNotify'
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
import { VaultUnboxingModal } from './VaultUnboxingModal'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

const LOOT_RARITIES: RewardRarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic']

const FOCUS_RING =
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-accent-100'

const SantaHatIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
    <svg viewBox='0 0 24 24' fill='none' aria-hidden='true' className={className}>
        <path
            d='M4 15.5C4.5 9.5 9 5.5 14.5 6.5C17.5 7 19.5 9.2 20 12.2L17 15.5H4Z'
            fill='#DC2626'
        />
        <rect x='3' y='15' width='15' height='3.5' rx='1.75' fill='#F8FAFC' />
        <circle cx='20' cy='12.5' r='2.2' fill='#F8FAFC' />
    </svg>
)

export const Advent2027Container: React.FC = () => {
    const notify = useNotify()
    const navigate = useNavigate()
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)

    const [status, setStatus] = useState<AdventStatusResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [openingDay, setOpeningDay] = useState<number | null>(null)
    const [countdownTo2027, setCountdownTo2027] = useState(0)
    const [nextDropSec, setNextDropSec] = useState(0)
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
                const nowMs = Date.parse(d.server_time_utc) || Date.now()
                setCountdownTo2027(Math.max(0, Math.floor((Date.parse(d.countdown_target) - nowMs) / 1000)))
                setNextDropSec(d.next_unlock_at ? Math.max(0, Math.floor((Date.parse(d.next_unlock_at) - nowMs) / 1000)) : 0)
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
        fetchStatus()
    }, [fetchStatus])

    useEffect(() => {
        const id = window.setInterval(() => {
            setCountdownTo2027(prev => Math.max(0, prev - 1))
            setNextDropSec(prev => (prev > 0 ? prev - 1 : 0))
        }, 1000)
        return () => window.clearInterval(id)
    }, [])

    const toggleMute = () => setMuted(soundEngine.toggleMute())

    const handleVaultClick = async (day: AdventDay) => {
        if (openingDay !== null) return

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

        setOpeningDay(day.day)
        try {
            const res = await http.post(`/api/client/events/2027/open/${day.day}`)
            if (res.data?.success) {
                const data: AdventOpenResult = res.data.data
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
    const progressPct = status ? Math.round((status.opened_count / status.total_days) * 100) : 0

    return (
        <PageContentBlock title='11 Days to 2027'>
            <div className='font-sans space-y-6 pb-8'>
                {/* Top Navigation Row */}
                <div className='flex items-center justify-between gap-4'>
                    <Link
                        to='/rewards'
                        className={`inline-flex items-center gap-2 text-xs font-medium leading-4 text-accent-600 hover:text-foreground transition-colors rounded ${FOCUS_RING}`}
                    >
                        <ArrowLeft className='w-4 h-4' aria-hidden='true' />
                        <span>Back to Daily Wheel</span>
                    </Link>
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
                </div>

                {/* Page Header & Stats */}
                <header className='space-y-4'>
                    <div className='flex flex-col items-start gap-2.5'>
                        <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-xs font-medium leading-4 text-blue-300'>
                            <Snowflake className='w-3.5 h-3.5 text-blue-400' aria-hidden='true' />
                            <span>Vertex Winter Event &middot; Dec 21 &ndash; Dec 31, 2026</span>
                        </span>
                        <h1 className='text-2xl font-medium leading-8 tracking-tight text-foreground inline-flex items-center gap-2'>
                            <span>11 Days to 2027</span>
                            <SantaHatIcon className='w-6 h-6 -mt-1' />
                        </h1>
                        <p className='text-sm font-normal leading-5 text-accent-600 max-w-2xl'>
                            Every day unlocks a vault with pure luck-based drops &mdash; up to 8,000 BOLTs Mythic, VPS Nano
                            Passes, vouchers, site slots, and boosted odds on Days 3, 6 &amp; 11.
                        </p>
                    </div>

                    {/* Unified Stats Row (Dashboard card style) */}
                    <dl className='relative overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl border border-white/[0.06] border-t border-t-blue-500/30 bg-neutral-900/60 backdrop-blur-sm p-4'>
                        <div className='pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent' />
                        <div className='relative space-y-1'>
                            <dt className='text-xs font-normal leading-4 text-accent-600'>Next vault in</dt>
                            <dd className='text-sm font-medium leading-5 text-foreground tabular-nums'>
                                {nextDropSec > 0 ? formatCountdown(nextDropSec) : 'Available now'}
                            </dd>
                        </div>
                        <div className='relative space-y-1'>
                            <dt className='text-xs font-normal leading-4 text-accent-600'>Days to 2027</dt>
                            <dd className='text-sm font-medium leading-5 text-foreground tabular-nums'>
                                {formatCountdown(countdownTo2027)}
                            </dd>
                        </div>
                        <div className='relative space-y-1'>
                            <dt className='text-xs font-normal leading-4 text-accent-600'>Vaults opened</dt>
                            <dd className='text-sm font-medium leading-5 text-foreground tabular-nums'>
                                {status?.opened_count ?? 0} / {status?.total_days ?? 11}
                            </dd>
                        </div>
                        <div className='relative space-y-1'>
                            <dt className='text-xs font-normal leading-4 text-accent-600'>BOLTs won</dt>
                            <dd className='text-sm font-medium leading-5 text-foreground tabular-nums'>
                                <NumberFlow value={Math.round(status?.total_bolts_won ?? 0)} />
                            </dd>
                        </div>
                    </dl>

                    {/* Thin Progress Bar */}
                    <div
                        role='progressbar'
                        aria-valuenow={status?.opened_count ?? 0}
                        aria-valuemin={0}
                        aria-valuemax={status?.total_days ?? 11}
                        aria-label='Vaults opened progress'
                        className='h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden'
                    >
                        <div
                            className='h-full rounded-full bg-blue-500 transition-[width] duration-300 ease-out motion-reduce:transition-none'
                            style={{ width: `${progressPct}%` }}
                        />
                    </div>
                </header>

                {/* Vault Grid: 4 columns desktop, 2 tablet, 1 mobile */}
                <section aria-label='Daily vaults' className='space-y-4'>
                    <div className='flex items-center justify-between gap-4 pb-3 border-b border-white/[0.06]'>
                        <div className='flex items-center gap-2.5'>
                            <h2 className='text-sm font-medium leading-5 text-foreground'>Daily vaults</h2>
                            <span className='hidden sm:inline-flex items-center gap-1.5' aria-hidden='true'>
                                <span className='w-1.5 h-1.5 rounded-full bg-red-500/80' />
                                <span className='w-1.5 h-1.5 rounded-full bg-emerald-500/80' />
                                <span className='w-1.5 h-1.5 rounded-full bg-amber-400/80' />
                                <span className='w-1.5 h-1.5 rounded-full bg-blue-400/80' />
                            </span>
                        </div>
                        <span className='text-xs font-normal leading-4 text-accent-600'>
                            Unlocks daily at 00:00 UTC
                        </span>
                    </div>

                    {loading || !status ? (
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                            {Array.from({ length: 11 }).map((_, idx) => (
                                <div
                                    key={idx}
                                    className={`min-h-[144px] rounded-xl border border-white/[0.06] bg-neutral-900/40 ${
                                        idx === 10 ? 'sm:col-span-2 lg:col-span-2' : ''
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
                                const isPeak = day.is_peak
                                const isAdminPreviewable = Boolean(status.is_admin && adminTestMode)
                                const isOpenable = isAvailable || isRecoverable || needsDiscord
                                const isChristmasDay = day.day === 5
                                const claimMeta = day.claim ? RARITY_META[day.claim.rarity] : null

                                const surfaceClass = isOpened
                                    ? 'bg-neutral-900/60 backdrop-blur-sm'
                                    : isOpenable
                                        ? 'bg-neutral-900/70 backdrop-blur-sm'
                                        : 'bg-neutral-950/60'

                                const borderClass = isAvailable || isPeak
                                    ? 'border-blue-500'
                                    : isRecoverable || needsDiscord
                                        ? 'border-blue-500/70'
                                        : isChristmasDay
                                            ? 'border-red-500/35 hover:border-red-500/55'
                                            : isOpened
                                                ? 'border-white/10 hover:border-white/20'
                                                : 'border-white/[0.06] hover:border-white/15'

                                return (
                                    <div
                                        key={day.day}
                                        className={`relative overflow-hidden rounded-2xl border p-4 flex flex-col justify-between gap-4 min-h-[144px] transition-colors motion-reduce:transition-none ${surfaceClass} ${borderClass} ${
                                            isPeak ? 'sm:col-span-2 lg:col-span-2' : ''
                                        }`}
                                    >
                                        <div className='pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent' />
                                        {/* Top Metadata Row */}
                                        <div className='relative flex items-center justify-between gap-2'>
                                            <span className='inline-flex items-center gap-1.5 text-xs font-normal leading-4 text-accent-600 tabular-nums'>
                                                {isChristmasDay ? (
                                                    <SantaHatIcon className='w-3.5 h-3.5 shrink-0' />
                                                ) : day.is_surge ? (
                                                    <Sparkles className='w-3 h-3 text-blue-400 shrink-0' aria-hidden='true' />
                                                ) : (
                                                    <Gift className='w-3 h-3 text-accent-500 shrink-0' aria-hidden='true' />
                                                )}
                                                <span>{day.date_utc.slice(5)} UTC</span>
                                            </span>
                                            <div className='flex items-center gap-2'>
                                                {isChristmasDay && (
                                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-medium leading-4 bg-red-500/10 border border-red-500/25 text-red-300'>
                                                        Christmas
                                                    </span>
                                                )}
                                                {day.is_surge && (
                                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-medium leading-4 bg-blue-500/10 border border-blue-500/25 text-blue-300'>
                                                        2&times; ODDS
                                                    </span>
                                                )}
                                                {isPeak && (
                                                    <span className='px-2 py-0.5 rounded-full text-[11px] font-medium leading-4 bg-blue-500/15 border border-blue-500/35 text-blue-200'>
                                                        5&times; MYTHIC ODDS
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Center Content */}
                                        <div className='space-y-1'>
                                            {isOpened && day.claim && claimMeta ? (
                                                <>
                                                    <div className='flex items-center gap-2 text-xs leading-4 text-accent-600'>
                                                        <span
                                                            aria-hidden='true'
                                                            className='w-2 h-2 rounded-full shrink-0'
                                                            style={{ backgroundColor: claimMeta.color }}
                                                        />
                                                        <span>
                                                            Day {day.day} &middot; {claimMeta.label}
                                                        </span>
                                                    </div>
                                                    <div className='text-sm font-medium leading-5 text-foreground tabular-nums'>
                                                        {day.claim.final_bolts > 0
                                                            ? `+${Math.round(day.claim.final_bolts).toLocaleString()} BOLTs`
                                                            : day.claim.prize_label}
                                                    </div>
                                                    {day.claim.is_recovery && (
                                                        <div className='text-xs leading-4 text-accent-600'>Recovered</div>
                                                    )}
                                                </>
                                            ) : (
                                                <div className='flex items-baseline gap-2'>
                                                    <span
                                                        className={`text-xl font-medium leading-7 tabular-nums ${
                                                            isOpenable || isPeak ? 'text-foreground' : 'text-accent-600'
                                                        }`}
                                                    >
                                                        Day {day.day}
                                                    </span>
                                                    {isPeak && (
                                                        <span className='text-xs font-normal leading-4 text-accent-600'>
                                                            NYE Finale
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Bottom State / Action Row */}
                                        <div className='flex flex-wrap items-center justify-between gap-2'>
                                            {isOpened ? (
                                                <div className='flex items-center justify-between gap-2 w-full'>
                                                    <span className='inline-flex items-center gap-1.5 text-xs leading-4 text-accent-700'>
                                                        <CheckCircle2 className='w-3.5 h-3.5 text-accent-600' aria-hidden='true' />
                                                        Opened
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
                                            ) : isAvailable ? (
                                                <button
                                                    type='button'
                                                    onClick={() => handleVaultClick(day)}
                                                    disabled={openingDay !== null}
                                                    className={`w-full py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 border border-blue-500 text-white text-xs font-medium leading-4 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                                                >
                                                    <SantaHatIcon className='w-4 h-4 shrink-0' />
                                                    <span>{openingDay === day.day ? 'Opening...' : 'Open vault'}</span>
                                                </button>
                                            ) : isRecoverable ? (
                                                <button
                                                    type='button'
                                                    onClick={() => handleVaultClick(day)}
                                                    disabled={openingDay !== null}
                                                    className={`w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 border border-blue-500 text-white text-xs font-medium leading-4 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${FOCUS_RING}`}
                                                >
                                                    <RotateCcw className='w-3.5 h-3.5' aria-hidden='true' />
                                                    <span>{openingDay === day.day ? 'Opening...' : 'Recover vault (1 left)'}</span>
                                                </button>
                                            ) : needsDiscord ? (
                                                <button
                                                    type='button'
                                                    onClick={() => handleVaultClick(day)}
                                                    disabled={openingDay !== null}
                                                    className={`w-full py-2 px-4 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-white/15 hover:border-white/25 text-foreground text-xs font-medium leading-4 transition-colors cursor-pointer disabled:opacity-50 ${FOCUS_RING}`}
                                                >
                                                    Link Discord to open
                                                </button>
                                            ) : (
                                                <div className='flex items-center justify-between gap-2 w-full'>
                                                    <span className='inline-flex items-center gap-1.5 text-xs leading-4 text-accent-600'>
                                                        {day.state === 'missed' ? (
                                                            <>
                                                                <AlertCircle className='w-3.5 h-3.5' aria-hidden='true' />
                                                                Missed
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Lock className='w-3.5 h-3.5' aria-hidden='true' />
                                                                Locked
                                                            </>
                                                        )}
                                                    </span>
                                                    {day.has_badge_bonus && !isAdminPreviewable && (
                                                        <span className='inline-flex items-center gap-1 text-xs leading-4 text-accent-600'>
                                                            <Award className='w-3.5 h-3.5' aria-hidden='true' />
                                                            +2027 Badge
                                                        </span>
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

                                            {day.has_badge_bonus && !isOpened && (isOpenable || isAdminPreviewable) && (
                                                <span className='inline-flex items-center gap-1 text-xs leading-4 text-accent-600'>
                                                    <Award className='w-3.5 h-3.5' aria-hidden='true' />
                                                    Includes 2027 Badge
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </section>

                {/* Boost Discord Info Banner */}
                <aside
                    role='status'
                    className='rounded-xl border border-white/10 border-l-2 border-l-blue-500 bg-neutral-900/70 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4'
                >
                    <div className='flex items-start gap-3'>
                        <Info className='w-4 h-4 text-blue-400 mt-0.5 shrink-0' aria-hidden='true' />
                        <div className='space-y-1'>
                            <div className='text-sm font-medium leading-5 text-foreground'>
                                {isHyper
                                    ? 'HYPERCHARGE enabled — 1.5× BOLTs + 1 missed-day recovery'
                                    : isOver
                                        ? 'OVERDRIVE enabled — 1.25× BOLTs on vault drops'
                                        : 'Boost our Discord for event multipliers'}
                            </div>
                            <p className='text-sm font-normal leading-5 text-accent-600'>
                                1 active boost gives <span className='text-foreground font-medium'>1.25&times; BOLTs</span>. 2
                                active boosts give <span className='text-foreground font-medium'>1.5&times; BOLTs</span> and
                                unlock <span className='text-foreground font-medium'>1 missed-day recovery</span> (until Jan 3,
                                2027). Item drops &amp; the 8k Mythic cap stay 1&times;.
                            </p>
                        </div>
                    </div>
                    {status && status.recoveries_used >= status.max_recoveries && isHyper && (
                        <span className='px-2 py-1 rounded-full bg-neutral-800 border border-white/10 text-xs font-medium leading-4 text-accent-700 shrink-0 tabular-nums'>
                            Recovery used ({status.recoveries_used}/{status.max_recoveries})
                        </span>
                    )}
                </aside>

                {/* Live Public Odds & Loot Table Drawer (Collapsed by default) */}
                {status && (
                    <section className='rounded-2xl border border-white/10 bg-neutral-900/70 overflow-hidden'>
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
                                {/* Clean Drop Rates Table */}
                                <div className='overflow-x-auto'>
                                    <table className='w-full text-sm border-collapse'>
                                        <thead>
                                            <tr className='bg-neutral-950/60 border-b border-white/10 text-xs font-medium leading-4 text-accent-600'>
                                                <th scope='col' className='py-2 px-4 text-left whitespace-nowrap'>
                                                    Day Tier
                                                </th>
                                                {LOOT_RARITIES.map(r => (
                                                    <th
                                                        key={r}
                                                        scope='col'
                                                        className='py-2 px-4 text-right whitespace-nowrap'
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
                                                return (
                                                    <tr key={pk}>
                                                        <td className='py-2 px-4 text-left text-sm font-normal text-foreground whitespace-nowrap'>
                                                            {prof.label}
                                                        </td>
                                                        {LOOT_RARITIES.map(r => (
                                                            <td
                                                                key={r}
                                                                className='py-2 px-4 text-right text-sm font-normal text-accent-700 whitespace-nowrap'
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

                {/* Collapsed Admin Dev Panel (Root admins only) */}
                {status?.is_admin && (
                    <section className='rounded-xl border border-white/10 bg-neutral-950/70 font-mono overflow-hidden'>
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
                    if (didBurnRecharge) navigate('/rewards')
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
