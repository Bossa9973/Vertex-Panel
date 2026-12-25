import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Popover } from '@headlessui/react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    Volume2,
    VolumeX,
    Sparkles,
    Package,
    Snowflake,
    ArrowUpRight,
    ShieldAlert,
    Info,
} from 'lucide-react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import ConnectDiscordModal from '@/components/dashboard/ConnectDiscordModal'
import http from '@/api/http'
import { useStoreActions } from '@/state'
import useNotify from '@/util/useNotify'
import { usePageVisibility } from '@/util/usePageVisibility'
import {
    formatBolts,
    formatCountdown,
    InventoryResponse,
    RARITY_META,
    RewardRarity,
    WheelSlice,
    WheelSpinResult,
    WheelStatusResponse,
} from './types'
import type { FreeVpsPassConfig } from '@/components/dashboard/VpsDeployModal'
import Button from '@/components/elements/Button'
import { soundEngine } from './soundEngine'
import { DEFAULT_WHEEL_SLICES, WheelCanvas3D, WheelCanvas3DHandle } from './WheelCanvas3D'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import { RewardDropShowcase } from './RewardDropShowcase'
import { LootBagTab } from './LootBagTab'
import { RecentDrops } from './RecentDrops'
import './rewards-reveal.css'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

const FOCUS_RING =
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black/40'

const CARD_SURFACE =
    'rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.015] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm'

export const RewardsContainer: React.FC = () => {
    const notify = useNotify()
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideEventLink = isHiddenFromCurrentUser('event_2027')
    const prefersReducedMotion = useReducedMotion()
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)
    const wheelRef = useRef<WheelCanvas3DHandle | null>(null)
    const backdropPointerDownRef = useRef(false)

    const [activeTab, setActiveTab] = useState<'wheel' | 'bag'>('wheel')
    const [status, setStatus] = useState<WheelStatusResponse | null>(null)
    const [statusError, setStatusError] = useState<string | null>(null)
    const [inventory, setInventory] = useState<InventoryResponse | null>(null)
    const [loadingStatus, setLoadingStatus] = useState(true)
    const [loadingBag, setLoadingBag] = useState(false)
    const [isSpinning, setIsSpinning] = useState(false)
    const [pointerSlice, setPointerSlice] = useState<WheelSlice | null>(null)
    const [secondsLeft, setSecondsLeft] = useState(0)
    const [muted, setMuted] = useState(soundEngine.isMuted())
    const [connectModalOpen, setConnectModalOpen] = useState(false)

    // Celebration / Reveal modal state
    const [result, setResult] = useState<WheelSpinResult | null>(null)
    const [burstActive, setBurstActive] = useState(false)
    const [burstRarity, setBurstRarity] = useState<RewardRarity>('common')
    const [burstKey, setBurstKey] = useState(0)
    const [screenShake, setScreenShake] = useState(false)
    const [freePassDeploy, setFreePassDeploy] = useState<FreeVpsPassConfig | null>(null)

    // Admin Test Mode (root_admin only — zero DB mutations)
    const [adminTestMode, setAdminTestMode] = useState(false)
    const [simBoosts, setSimBoosts] = useState<0 | 1 | 2 | null>(null)

    const fetchWheelStatus = useCallback(async () => {
        setStatusError(null)
        try {
            const res = await http.get('/api/client/rewards/wheel/status')
            const payload: WheelStatusResponse | undefined = res.data?.data ?? (res.data?.slices ? res.data : undefined)
            if (payload && typeof payload === 'object') {
                const normalized: WheelStatusResponse = {
                    ...payload,
                    slices: Array.isArray(payload.slices) && payload.slices.length > 0 ? payload.slices : DEFAULT_WHEEL_SLICES,
                    recent_wins: Array.isArray(payload.recent_wins) ? payload.recent_wins : [],
                    cooldown: payload.cooldown ?? {
                        can_spin: false,
                        last_spin_at: null,
                        next_spin_at: new Date().toISOString(),
                        seconds_remaining: 0,
                        recharged: false,
                    },
                    booster: payload.booster ?? {
                        discord_linked: false,
                        active_boosts: 0,
                        effective_boosts: 0,
                        is_blacklisted: false,
                        synced_at: null,
                        tier_key: 'standard',
                        tier_label: 'STANDARD TIER',
                        cooldown_hours: 24,
                        advent_multiplier: 1,
                    },
                }
                setStatus(normalized)
                setSecondsLeft(Math.max(0, Number(normalized.cooldown?.seconds_remaining ?? 0)))
                if (typeof normalized.credits === 'number') {
                    updateCredits(normalized.credits)
                }
            } else {
                setStatusError('Wheel status returned an unexpected response.')
            }
        } catch (err: any) {
            console.error('Failed to load wheel status:', err)
            const msg =
                err?.response?.data?.message ||
                (err?.response?.status ? `Server returned HTTP ${err.response.status} while loading wheel status.` : 'Unable to reach the rewards server.')
            setStatusError(msg)
        } finally {
            setLoadingStatus(false)
        }
    }, [updateCredits])

    const fetchInventory = useCallback(async () => {
        setLoadingBag(true)
        try {
            const res = await http.get('/api/client/rewards/inventory')
            if (res.data?.data) {
                setInventory(res.data.data)
            }
        } catch (err) {
            console.error('Failed to load loot bag:', err)
        } finally {
            setLoadingBag(false)
        }
    }, [])

    useEffect(() => {
        fetchWheelStatus()
        fetchInventory()
    }, [fetchWheelStatus, fetchInventory])

    // Live 1-second cooldown ticker
    useEffect(() => {
        if (secondsLeft <= 0) return
        const id = window.setInterval(() => {
            setSecondsLeft(prev => {
                if (prev <= 1) {
                    fetchWheelStatus()
                    return 0
                }
                return prev - 1
            })
        }, 1000)
        return () => window.clearInterval(id)
    }, [secondsLeft, fetchWheelStatus])

    const toggleMute = () => {
        const next = soundEngine.toggleMute()
        setMuted(next)
    }

    const triggerCelebration = (res: WheelSpinResult) => {
        const isHighTier = res.rarity === 'legendary' || res.rarity === 'mythic'
        setBurstRarity(res.rarity)
        setBurstKey(k => k + 1)
        setBurstActive(isHighTier && !prefersReducedMotion)
        if (isHighTier) {
            soundEngine.playVaultBurst(res.rarity)
        }
        soundEngine.playWinFanfare(res.rarity)

        if (!prefersReducedMotion && isHighTier) {
            setScreenShake(true)
            window.setTimeout(() => setScreenShake(false), 420)
        }
        setResult(res)
    }

    const handleSpin = async () => {
        if (isSpinning || !status) return

        // Admin Test Mode: unlimited read-only CSPRNG preview spins bypassing cooldown & Discord gate
        if (status.is_admin && adminTestMode) {
            await handleAdminPreview('random')
            return
        }

        if (!status.booster.discord_linked) {
            setConnectModalOpen(true)
            return
        }
        if (!status.cooldown.can_spin && secondsLeft > 0) {
            notify({ title: 'Cooldown Active', message: `Next spin ready in ${formatCountdown(secondsLeft)}.`, color: 'cyan' })
            return
        }

        try {
            const res = await http.post('/api/client/rewards/wheel/spin')
            if (!res.data?.success) return
            const data: WheelSpinResult = res.data.data
            const isBig = data.rarity === 'legendary' || data.rarity === 'mythic'

            if (wheelRef.current) {
                await wheelRef.current.spinToSlice(data.slice_index, isBig)
            }

            triggerCelebration(data)
            if (typeof data.new_balance === 'number') {
                updateCredits(data.new_balance)
            }
            fetchWheelStatus()
            fetchInventory()
        } catch (err: any) {
            const msg = err?.response?.data?.message || 'Unable to spin right now.'
            notify({ title: 'Spin Unavailable', message: msg, color: 'red' })
        }
    }

    const handleAdminPreview = async (
        rarity: RewardRarity | 'random',
        prizeType?: 'bolts' | 'vps_voucher' | 'wheel_recharge' | 'vps_nano_pass' | 'vps_days'
    ) => {
        if (isSpinning) return
        try {
            const res = await http.post('/api/client/rewards/admin/preview', {
                mode: 'wheel',
                rarity,
                ...(prizeType ? { prize_type: prizeType } : {}),
            })
            if (!res.data?.success) return
            const data: WheelSpinResult = res.data.data
            const isBig = data.rarity === 'legendary' || data.rarity === 'mythic'
            if (wheelRef.current) {
                await wheelRef.current.spinToSlice(data.slice_index, isBig)
            }
            triggerCelebration(data)
        } catch (err: any) {
            notify({ title: 'Preview Error', message: err?.response?.data?.message || 'Failed preview.', color: 'red' })
        }
    }

    const handleBurnRecharge = async (inventoryId: number | null, isPreview: boolean) => {
        if (isPreview || !inventoryId) {
            notify({
                title: 'Preview Cooldown Burned',
                message: 'Admin Test Mode: In live mode this wipes your Daily Wheel cooldown immediately.',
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
            setSecondsLeft(0)
            fetchWheelStatus()
            fetchInventory()
        } catch (err: any) {
            notify({
                title: 'Burn Failed',
                message: err?.response?.data?.message || 'Could not activate Wheel Recharge.',
                color: 'red',
            })
        }
    }

    const handleActivateFreeVps = (inventoryId: number | null, isPreview: boolean) => {
        closeReveal()
        setFreePassDeploy({ inventoryId, isPreview })
    }

    const handleRedeemVpsDays = async (inventoryId: number | null, serverId: number, isPreview: boolean) => {
        if (isPreview || !inventoryId) {
            notify({
                title: 'Preview Extended',
                message: 'Admin Test Mode: In live mode your selected VPS expiry is extended immediately.',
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
            fetchInventory()
        } catch (err: any) {
            notify({
                title: 'Extension Failed',
                message: err?.response?.data?.message || 'Could not apply free VPS days.',
                color: 'red',
            })
        }
    }

    const closeReveal = useCallback(() => {
        setResult(null)
        setBurstActive(false)
    }, [])

    useEffect(() => {
        if (!result) return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault()
                closeReveal()
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [result, closeReveal])

    const availableBagCount = inventory?.items.filter(i => i.status === 'available').length ?? 0
    const wheelSpinsCount = Math.max(0, Number(status?.wheel_spins_count ?? 0))
    const wheelTotalBoltsWon = Math.max(0, Number(status?.wheel_total_bolts_won ?? 0))
    const wheelItemsWon =
        typeof status?.wheel_items_won === 'number'
            ? status.wheel_items_won
            : inventory?.items.length ?? 0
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
    const wheelSlices = status?.slices?.length ? status.slices : DEFAULT_WHEEL_SLICES
    const wheelCanSpin = Boolean(
        status && !loadingStatus && ((status.is_admin && adminTestMode) || status.cooldown.can_spin || !status.booster.discord_linked)
    )
    const pointerMeta = pointerSlice ? RARITY_META[pointerSlice.rarity] ?? RARITY_META.common : null
    const mythicCap = status?.mythic_bolts_cap ?? 8000
    const oddsSummary = status?.odds_bps
        ? (['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[])
              .filter(tier => typeof status.odds_bps[tier] === 'number')
              .map(tier => ({
                  tier,
                  label: tier === 'mythic' ? 'Mythic' : RARITY_META[tier].label,
                  pct: Number((status.odds_bps[tier] / 100).toFixed(2)),
              }))
        : []

    return (
        <PageContentBlock title='Rewards & Daily Wheel'>
            <motion.div
                animate={
                    screenShake && !prefersReducedMotion
                        ? { x: [-7, 7, -5, 5, -2, 2, 0], y: [2, -2, 3, -1, 0] }
                        : { x: 0, y: 0 }
                }
                transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1] }}
                className='rewards-reveal-root space-y-8 pb-12 font-sans'
            >
                {/* Header: Single row — underline tabs left, event link + audio toggle right */}
                <div className='flex items-center justify-between gap-4 border-b border-white/10'>
                    <div className='flex items-center gap-6' role='tablist' aria-label='Rewards sections'>
                        <button
                            type='button'
                            role='tab'
                            aria-selected={activeTab === 'wheel'}
                            onClick={() => setActiveTab('wheel')}
                            className={`relative pb-3.5 text-sm font-semibold transition-colors duration-150 cursor-pointer inline-flex items-center gap-2 rounded-sm ${FOCUS_RING} ${
                                activeTab === 'wheel'
                                    ? 'text-[var(--ink-1)] border-b-2 border-white -mb-px'
                                    : 'text-[var(--ink-3)] hover:text-[var(--ink-2)] border-b-2 border-transparent -mb-px'
                            }`}
                        >
                            <Sparkles
                                className={`w-3.5 h-3.5 shrink-0 ${
                                    activeTab === 'wheel' ? 'text-[#E5BE66]' : 'text-[var(--ink-3)]'
                                }`}
                                strokeWidth={1.75}
                                aria-hidden='true'
                            />
                            <span>Daily Wheel</span>
                        </button>
                        <button
                            type='button'
                            role='tab'
                            aria-selected={activeTab === 'bag'}
                            onClick={() => setActiveTab('bag')}
                            className={`relative pb-3.5 text-sm font-semibold transition-colors duration-150 cursor-pointer inline-flex items-center gap-2 rounded-sm ${FOCUS_RING} ${
                                activeTab === 'bag'
                                    ? 'text-[var(--ink-1)] border-b-2 border-white -mb-px'
                                    : 'text-[var(--ink-3)] hover:text-[var(--ink-2)] border-b-2 border-transparent -mb-px'
                            }`}
                        >
                            <Package
                                className={`w-3.5 h-3.5 shrink-0 ${
                                    activeTab === 'bag' ? 'text-[var(--ink-1)]' : 'text-[var(--ink-3)]'
                                }`}
                                strokeWidth={1.75}
                                aria-hidden='true'
                            />
                            <span>Loot Bag</span>
                            {availableBagCount > 0 && (
                                <span className='text-[13px] font-normal text-[var(--ink-3)] tabular-nums'>
                                    {availableBagCount}
                                </span>
                            )}
                        </button>
                    </div>

                    <div className='flex items-center gap-4 pb-3'>
                        {!hideEventLink && (
                            <Link
                                to='/events/2027'
                                className={`inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-2)] hover:text-[var(--ink-1)] transition-colors duration-150 rounded-sm ${FOCUS_RING}`}
                            >
                                <Snowflake
                                    className='w-3.5 h-3.5 text-sky-400/90 shrink-0'
                                    strokeWidth={1.75}
                                    aria-hidden='true'
                                />
                                <span>Countdown to 2027</span>
                                <ArrowUpRight
                                    className='w-3.5 h-3.5 text-[var(--ink-3)] shrink-0'
                                    strokeWidth={1.75}
                                    aria-hidden='true'
                                />
                            </Link>
                        )}
                        <button
                            type='button'
                            onClick={toggleMute}
                            title={muted ? 'Unmute SFX' : 'Mute SFX'}
                            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                            className={`p-1.5 -mr-1.5 rounded-lg text-[var(--ink-3)] hover:text-[var(--ink-1)] transition-colors duration-150 cursor-pointer ${FOCUS_RING}`}
                        >
                            {muted ? (
                                <VolumeX className='w-4 h-4' strokeWidth={1.75} aria-hidden='true' />
                            ) : (
                                <Volume2 className='w-4 h-4' strokeWidth={1.75} aria-hidden='true' />
                            )}
                        </button>
                    </div>
                </div>

                {activeTab === 'bag' ? (
                    <LootBagTab
                        items={inventory?.items ?? []}
                        badges={inventory?.badges ?? []}
                        servers={inventory?.servers ?? []}
                        twoXTokens={inventory?.two_x_tokens ?? 0}
                        loading={loadingBag}
                        onRefresh={() => {
                            fetchInventory()
                            fetchWheelStatus()
                        }}
                        onBalanceUpdate={updateCredits}
                        onLaunchFreeVps={inventoryId => setFreePassDeploy({ inventoryId, isPreview: false })}
                        onSwitchToWheel={() => setActiveTab('wheel')}
                    />
                ) : (
                    <>
                        {/* Main Asymmetric Grid: Wheel Hero + Fixed 360px Quiet Side Panel */}
                        <div className='grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-8 lg:gap-12 items-start'>
                            {/* Left: Wheel Hero directly on page background (no card) */}
                            <div className='flex flex-col items-center justify-center'>
                                <div className='w-full'>
                                    <WheelCanvas3D
                                        ref={wheelRef}
                                        slices={wheelSlices}
                                        canSpin={wheelCanSpin}
                                        isSpinning={isSpinning}
                                        isOffline={Boolean(statusError && !status)}
                                        twoXActive={(status?.two_x_tokens ?? 0) > 0}
                                        onSpinClick={handleSpin}
                                        onSpinStateChange={setIsSpinning}
                                        onActiveSliceChange={setPointerSlice}
                                    />
                                </div>

                                {/* Single Status Line (16px below wheel, centered, fixed 24px height) */}
                                <div className='mt-4 h-6 flex items-center justify-center text-[13px] leading-6'>
                                    {pointerSlice && pointerMeta ? (
                                        <span className='inline-flex items-center gap-2 text-[var(--ink-1)] font-semibold'>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                style={{ backgroundColor: pointerMeta.color }}
                                                aria-hidden='true'
                                            />
                                            <span>{pointerSlice.label}</span>
                                            <span className='text-[var(--ink-3)] font-normal'>
                                                &middot; {pointerMeta.label}
                                            </span>
                                        </span>
                                    ) : statusError ? (
                                        <span role='alert' className='inline-flex items-center gap-2.5 text-[var(--ink-2)]'>
                                            <span>Wheel unavailable</span>
                                            <button
                                                type='button'
                                                onClick={() => {
                                                    setLoadingStatus(true)
                                                    fetchWheelStatus()
                                                }}
                                                className={`bg-transparent border-0 p-0 text-[13px] font-semibold text-[var(--ink-1)] hover:underline underline-offset-4 cursor-pointer rounded-sm ${FOCUS_RING}`}
                                            >
                                                Retry
                                            </button>
                                        </span>
                                    ) : loadingStatus && !status ? (
                                        <span className='h-3 w-24 rounded bg-white/10 animate-pulse' aria-label='Loading wheel status' />
                                    ) : status && !status.booster.discord_linked ? (
                                        <button
                                            type='button'
                                            onClick={() => setConnectModalOpen(true)}
                                            className={`bg-transparent border-0 p-0 text-[13px] font-semibold text-[var(--ink-1)] hover:underline underline-offset-4 cursor-pointer rounded-sm ${FOCUS_RING}`}
                                        >
                                            Link Discord to spin
                                        </button>
                                    ) : secondsLeft > 0 ? (
                                        <span className='text-[var(--ink-3)]'>On cooldown</span>
                                    ) : (
                                        <span className='inline-flex items-center gap-2 text-[var(--ink-1)]'>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0'
                                                aria-hidden='true'
                                            />
                                            <span>Ready to spin</span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Right: Single Quiet Side Panel sharing dashboard card surface */}
                            <aside className={`lg:mt-5 ${CARD_SURFACE} divide-y divide-white/10 overflow-hidden`}>
                                {/* a. Timer section */}
                                <div className='px-6 py-5'>
                                    <div className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>
                                        Next spin
                                    </div>
                                    <div className='mt-2'>
                                        {loadingStatus && !status ? (
                                            <div className='h-10 w-36 rounded bg-white/10 animate-pulse' />
                                        ) : statusError && !status ? (
                                            <div className='text-[32px] leading-none font-semibold tracking-tight text-[var(--ink-3)]'>
                                                Unavailable
                                            </div>
                                        ) : status && !status.booster.discord_linked ? (
                                            <div className='text-[32px] leading-none font-semibold tracking-tight text-[var(--ink-1)]'>
                                                Link Discord
                                            </div>
                                        ) : secondsLeft > 0 ? (
                                            <div className='text-[36px] leading-none font-mono font-semibold tabular-nums text-[var(--ink-1)]'>
                                                {formatCountdown(secondsLeft)}
                                            </div>
                                        ) : (
                                            <div className='text-[36px] leading-none font-semibold tracking-tight text-[var(--ink-1)]'>
                                                Ready
                                            </div>
                                        )}
                                    </div>
                                    <div className='mt-2 text-[13px] font-normal text-[var(--ink-3)] tabular-nums'>
                                        {loadingStatus && !status ? (
                                            <span className='inline-block h-3 w-28 rounded bg-white/10 animate-pulse' />
                                        ) : statusError && !status ? (
                                            '\u2014'
                                        ) : (
                                            `Resets every ${booster?.cooldown_hours ?? 24}h`
                                        )}
                                    </div>
                                </div>

                                {/* b. Facts section */}
                                <div className='px-6 py-5'>
                                    <div className='h-8 flex items-center justify-between text-[13px]'>
                                        <span className='text-[var(--ink-3)]'>Boosts</span>
                                        <span className='text-[var(--ink-1)] tabular-nums'>
                                            {loadingStatus && !status ? (
                                                <span className='inline-block h-3 w-20 rounded bg-white/10 animate-pulse' />
                                            ) : statusError && !status ? (
                                                '\u2014'
                                            ) : (
                                                `${Math.min(2, booster?.effective_boosts ?? 0)} of 2 active`
                                            )}
                                        </span>
                                    </div>
                                    <div className='h-8 flex items-center justify-between text-[13px]'>
                                        <span className='text-[var(--ink-3)]'>Jackpot</span>
                                        <span className='inline-flex items-center gap-2 text-[var(--ink-1)] tabular-nums'>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full bg-[#E5BE66] shrink-0'
                                                aria-hidden='true'
                                            />
                                            <span>{formatBolts(mythicCap)} BOLTs</span>
                                        </span>
                                    </div>
                                </div>

                                {/* c. Your winnings totals */}
                                <div className='px-6 py-5'>
                                    <div className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)] mb-3'>
                                        Your winnings
                                    </div>
                                    <div className='grid grid-cols-2 gap-4 text-left'>
                                        <div className='min-w-0'>
                                            <div className='text-xs text-[var(--ink-3)]'>BOLTs won</div>
                                            <div className='mt-1 text-[24px] leading-tight font-semibold text-[var(--ink-1)] tabular-nums truncate'>
                                                {loadingStatus && !status ? (
                                                    <span className='inline-block h-6 w-20 rounded bg-white/10 animate-pulse' />
                                                ) : (
                                                    <NumberFlow
                                                        value={Math.round(wheelTotalBoltsWon)}
                                                        locales='en-US'
                                                        format={{ useGrouping: true }}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                        <div className='min-w-0'>
                                            <div className='text-xs text-[var(--ink-3)]'>Items won</div>
                                            <div className='mt-1 text-[24px] leading-tight font-semibold text-[var(--ink-1)] tabular-nums truncate'>
                                                {loadingStatus && !status ? (
                                                    <span className='inline-block h-6 w-12 rounded bg-white/10 animate-pulse' />
                                                ) : (
                                                    formatBolts(wheelItemsWon)
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    {wheelSpinsCount > 0 && (
                                        <div className='mt-2 text-xs text-[var(--ink-3)] tabular-nums'>
                                            From {formatBolts(wheelSpinsCount)} {wheelSpinsCount === 1 ? 'spin' : 'spins'}
                                        </div>
                                    )}
                                </div>

                                {/* d. Boost section */}
                                <div className='px-6 py-5'>
                                    {booster?.is_blacklisted ? (
                                        <p className='flex items-start gap-2 text-[13px] leading-relaxed text-[var(--ink-2)] m-0'>
                                            <ShieldAlert
                                                className='w-3.5 h-3.5 text-[var(--ink-3)] shrink-0 mt-0.5'
                                                strokeWidth={1.75}
                                                aria-hidden='true'
                                            />
                                            <span>Booster perks are restricted on this account.</span>
                                        </p>
                                    ) : (
                                        <>
                                            <p className='text-[13px] font-normal leading-relaxed text-[var(--ink-2)] m-0'>
                                                Server boosters spin every <span className='text-[var(--ink-1)] font-semibold tabular-nums'>20h</span>, or every{' '}
                                                <span className='text-[var(--ink-1)] font-semibold tabular-nums'>12h</span> with two boosts.
                                            </p>
                                            <div className='mt-3'>
                                                <Button
                                                    as='a'
                                                    href='https://discord.gg/freevps'
                                                    target='_blank'
                                                    rel='noreferrer'
                                                    variant='discord'
                                                    size='sm'
                                                >
                                                    <span>Boost on Discord</span>
                                                    <ArrowUpRight
                                                        className='w-3.5 h-3.5 shrink-0'
                                                        strokeWidth={1.75}
                                                        aria-hidden='true'
                                                    />
                                                </Button>
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* e. Live recent drops feed */}
                                <div className='px-6 py-5'>
                                    <RecentDrops limit={6} />
                                </div>
                            </aside>
                        </div>

                        {/* How it works inline trigger + compact floating popover (closed by default) */}
                        <div className='flex justify-center pt-2'>
                            <Popover className='relative'>
                                <Popover.Button
                                    className={`inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-[13px] text-[var(--ink-3)] hover:text-[var(--ink-2)] transition-colors duration-150 cursor-pointer rounded-sm ${FOCUS_RING}`}
                                >
                                    <span>How it works</span>
                                    <Info className='w-3.5 h-3.5 shrink-0' strokeWidth={1.75} aria-hidden='true' />
                                </Popover.Button>
                                <Popover.Panel className='absolute bottom-full left-1/2 -translate-x-1/2 mb-3 z-40 w-[300px] sm:w-[320px] rounded-xl border border-white/10 bg-neutral-950/95 backdrop-blur-md p-4 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)] text-left'>
                                    <div className='space-y-1.5 text-[13px] font-normal leading-relaxed text-[var(--ink-2)]'>
                                        <p className='m-0'>Press Spin.</p>
                                        <p className='m-0'>The server picks your prize.</p>
                                        <p className='m-0'>BOLTs credit instantly; items go to your Loot Bag.</p>
                                        <p className='m-0'>Come back when the timer ends.</p>
                                    </div>
                                    {oddsSummary.length > 0 && (
                                        <div className='mt-3 pt-3 border-t border-white/10'>
                                            <div className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)] mb-2'>
                                                Odds
                                            </div>
                                            <div className='grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] tabular-nums'>
                                                {oddsSummary.map(item => (
                                                    <div
                                                        key={item.tier}
                                                        className='flex items-center justify-between gap-2'
                                                    >
                                                        <span className='inline-flex items-center gap-1.5 text-[var(--ink-2)]'>
                                                            <span
                                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                                style={{
                                                                    backgroundColor:
                                                                        item.tier === 'mythic'
                                                                            ? '#E5BE66'
                                                                            : RARITY_META[item.tier].color,
                                                                }}
                                                                aria-hidden='true'
                                                            />
                                                            <span>{item.label}</span>
                                                        </span>
                                                        <span className='text-[var(--ink-1)]'>{item.pct}%</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </Popover.Panel>
                            </Popover>
                        </div>

                        {/* Admin Test Mode: collapsed disclosure at bottom, not a visible card */}
                        {status?.is_admin && (
                            <details className='pt-2'>
                                <summary
                                    className={`text-xs font-mono text-[var(--ink-3)] hover:text-[var(--ink-2)] transition-colors duration-150 cursor-pointer select-none inline-flex items-center gap-1.5 rounded ${FOCUS_RING}`}
                                >
                                    Developer
                                </summary>
                                <div className='mt-3 pl-4 border-l border-white/10 space-y-3'>
                                    <div className='flex flex-wrap items-center justify-between gap-3'>
                                        <span className='text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--ink-3)]'>
                                            Admin Test Mode (Zero DB / Credit Writes)
                                        </span>
                                        <div className='flex items-center gap-2 flex-wrap'>
                                            <button
                                                type='button'
                                                onClick={() => {
                                                    setAdminTestMode(on => {
                                                        const next = !on
                                                        if (!next) setSimBoosts(null)
                                                        return next
                                                    })
                                                }}
                                                className={`px-3 py-1 rounded-lg text-[11px] font-mono border cursor-pointer transition-colors duration-150 ${FOCUS_RING} ${
                                                    adminTestMode
                                                        ? 'bg-emerald-500/[0.15] text-emerald-300 border-emerald-400/40'
                                                        : 'bg-transparent text-[var(--ink-2)] border-white/10 hover:border-white/25'
                                                }`}
                                            >
                                                {adminTestMode ? 'Test Mode: ON (Unlimited Spins)' : 'Test Mode: OFF'}
                                            </button>
                                            {adminTestMode && (
                                                <div className='flex items-center gap-1'>
                                                    {([0, 1, 2] as const).map(n => (
                                                        <button
                                                            key={n}
                                                            type='button'
                                                            onClick={() => setSimBoosts(n)}
                                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums border cursor-pointer transition-colors duration-150 ${FOCUS_RING} ${
                                                                simBoosts === n
                                                                    ? 'bg-white/10 border-white/30 text-[var(--ink-1)]'
                                                                    : 'bg-transparent border-white/10 text-[var(--ink-3)] hover:text-[var(--ink-2)]'
                                                            }`}
                                                        >
                                                            {n === 0 ? '0B (24h)' : n === 1 ? '1B (20h)' : '2B (12h)'}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className='flex flex-wrap items-center gap-2'>
                                        <span className='text-[11px] font-mono text-[var(--ink-3)] mr-1'>
                                            Trigger Reveal:
                                        </span>
                                        <button
                                            type='button'
                                            disabled={isSpinning}
                                            onClick={() => handleAdminPreview('random')}
                                            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border border-white/[0.15] bg-transparent text-[var(--ink-1)] hover:bg-white/5 cursor-pointer transition-colors duration-150 disabled:opacity-40 ${FOCUS_RING}`}
                                        >
                                            Random RNG
                                        </button>
                                        {(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => (
                                            <button
                                                key={r}
                                                type='button'
                                                disabled={isSpinning}
                                                onClick={() => handleAdminPreview(r)}
                                                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border cursor-pointer transition-colors duration-150 disabled:opacity-40 ${FOCUS_RING}`}
                                                style={{
                                                    color: RARITY_META[r].text,
                                                    backgroundColor: RARITY_META[r].bg,
                                                    borderColor: RARITY_META[r].border,
                                                }}
                                            >
                                                {r}
                                            </button>
                                        ))}
                                    </div>
                                    <div className='flex flex-wrap items-center gap-2 pt-2 border-t border-white/10'>
                                        <span className='text-[11px] font-mono text-[var(--ink-3)] mr-1'>
                                            Test Card Components:
                                        </span>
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
                                                disabled={isSpinning}
                                                onClick={() => handleAdminPreview(btn.rarity, btn.type)}
                                                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border border-white/10 bg-transparent text-[var(--ink-2)] hover:border-white/25 hover:text-[var(--ink-1)] cursor-pointer transition-colors duration-150 disabled:opacity-40 ${FOCUS_RING}`}
                                            >
                                                {btn.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </details>
                        )}
                    </>
                )}
            </motion.div>

            {/* Full-Viewport Particle / Ray Burst (z-105 default in RarityBurstOverlay) */}
            <RarityBurstOverlay active={burstActive} rarity={burstRarity} triggerKey={burstKey} />

            {/* Bespoke 3D / WebGL Reward Drop Showcase Modal (Direct Wheel Reveal) */}
            <AnimatePresence>
                {result && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0.14 : 0.2, ease: [0.23, 1, 0.32, 1] }}
                        className='fixed inset-0 z-[100] bg-[#04060d]/[0.20] backdrop-blur-xl flex items-center justify-center overflow-y-auto'
                        onPointerDown={(e: React.PointerEvent<HTMLDivElement>) => {
                            backdropPointerDownRef.current = e.target === e.currentTarget
                        }}
                        onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                            if (e.target === e.currentTarget && backdropPointerDownRef.current) {
                                closeReveal()
                            }
                            backdropPointerDownRef.current = false
                        }}
                    >
                        {/* Dark edge vignette capped at rgba(0,0,0,0.55) */}
                        <div
                            aria-hidden='true'
                            className='pointer-events-none fixed inset-0'
                            style={{
                                background: 'radial-gradient(transparent 35%, rgba(0, 0, 0, 0.55) 100%)',
                            }}
                        />

                        <div className='relative z-10 w-full max-w-3xl my-auto' onClick={e => e.stopPropagation()}>
                            <RewardDropShowcase
                                rarity={result.rarity}
                                prizeLabel={result.prize_label}
                                prizeType={result.prize_type}
                                finalBolts={result.final_bolts}
                                baseBolts={result.base_bolts}
                                multiplierApplied={result.multiplier_applied}
                                sourceTag='DAILY WHEEL'
                                serial={`#W${result.spin_id ?? '99'}`}
                                notice={result.token_notice}
                                delivery={result.delivery}
                                isPreview={Boolean(result.preview)}
                                servers={inventory?.servers ?? []}
                                onClose={() => closeReveal()}
                                onBurnRecharge={handleBurnRecharge}
                                onActivateFreeVps={handleActivateFreeVps}
                                onRedeemVpsDays={handleRedeemVpsDays}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {freePassDeploy && (
                <Suspense fallback={null}>
                    <VpsDeployModal
                        opened={Boolean(freePassDeploy)}
                        freePass={freePassDeploy}
                        onClose={() => setFreePassDeploy(null)}
                        onSuccess={() => {
                            setFreePassDeploy(null)
                            fetchInventory()
                            fetchWheelStatus()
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
                    fetchWheelStatus()
                }}
            />
        </PageContentBlock>
    )
}

export default RewardsContainer
