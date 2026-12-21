import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
    Volume2,
    VolumeX,
    Sparkles,
    Zap,
    Clock,
    Package,
    Snowflake,
    ArrowRight,
    ShieldAlert,
    Flame,
    Wrench,
    AlertTriangle,
    RefreshCw,
} from 'lucide-react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import ConnectDiscordModal from '@/components/dashboard/ConnectDiscordModal'
import http from '@/api/http'
import { useStoreActions } from '@/state'
import useNotify from '@/util/useNotify'
import { usePageVisibility } from '@/util/usePageVisibility'
import {
    formatCountdown,
    InventoryResponse,
    RARITY_META,
    RewardRarity,
    WheelSlice,
    WheelSpinResult,
    WheelStatusResponse,
} from './types'
import type { FreeVpsPassConfig } from '@/components/dashboard/VpsDeployModal'
import { soundEngine } from './soundEngine'
import { DEFAULT_WHEEL_SLICES, WheelCanvas3D, WheelCanvas3DHandle } from './WheelCanvas3D'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import { RewardDropShowcase } from './RewardDropShowcase'
import { LootBagTab } from './LootBagTab'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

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
                setStatusError('Wheel status returned an unexpected response. Retry to sync.')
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
    const wheelSlices = status?.slices?.length ? status.slices : DEFAULT_WHEEL_SLICES
    const wheelCanSpin = Boolean(
        status && !loadingStatus && ((status.is_admin && adminTestMode) || status.cooldown.can_spin || !status.booster.discord_linked)
    )
    const pointerMeta = pointerSlice ? RARITY_META[pointerSlice.rarity] ?? RARITY_META.common : null
    const mythicCap = status?.mythic_bolts_cap ?? 8000
    const mythicBps = status?.odds_bps?.mythic ?? 0
    const mythicPct = mythicBps > 0 ? (mythicBps / 100).toFixed(2) : null
    const mythicOneIn = mythicBps > 0 ? Math.round(10000 / mythicBps).toLocaleString() : null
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
                className='space-y-6 pb-8 font-sans'
            >
                {/* Header */}
                <div className='flex flex-col md:flex-row md:items-end justify-between gap-4'>
                    <div>
                        <h1 className='text-2xl font-normal tracking-tight text-foreground leading-8'>
                            Daily Wheel
                        </h1>
                        <p className='text-sm text-accent-600 mt-1 max-w-2xl'>
                            Spin for up to 8,000 BOLTs, Lucky Crates, +VPS Days, discount vouchers, and 2&times; tokens.
                        </p>
                    </div>

                    <div className='flex items-center gap-2.5 flex-wrap'>
                        {booster && booster.effective_boosts > 0 && (
                            <span className='px-3 py-1.5 rounded-xl text-[11px] font-medium uppercase tracking-wider border border-white/10 bg-neutral-900/70 text-accent-700 inline-flex items-center gap-1.5'>
                                <Flame className='w-3.5 h-3.5 text-blue-400' aria-hidden='true' /> {booster.tier_label}
                            </span>
                        )}
                        {!hideEventLink && (
                            <Link
                                to='/events/2027'
                                className='px-4 py-2 rounded-xl bg-neutral-900/70 hover:bg-neutral-800 border border-white/10 hover:border-white/20 text-foreground text-xs font-medium flex items-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                            >
                                <Snowflake className='w-4 h-4 text-blue-400' aria-hidden='true' />
                                <span>11 Days to 2027</span>
                                <ArrowRight className='w-3.5 h-3.5 text-accent-600' aria-hidden='true' />
                            </Link>
                        )}
                        <button
                            type='button'
                            onClick={toggleMute}
                            title={muted ? 'Unmute SFX' : 'Mute SFX'}
                            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                            className='p-2 rounded-xl bg-neutral-900/70 hover:bg-neutral-800 border border-white/10 hover:border-white/20 text-accent-600 hover:text-foreground transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                        >
                            {muted ? <VolumeX className='w-4 h-4' aria-hidden='true' /> : <Volume2 className='w-4 h-4' aria-hidden='true' />}
                        </button>
                    </div>
                </div>

                {/* Navigation Tabs */}
                <div className='flex items-center gap-2 border-b border-white/10 pb-3'>
                    <button
                        type='button'
                        onClick={() => setActiveTab('wheel')}
                        className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                            activeTab === 'wheel'
                                ? 'bg-neutral-900 text-foreground border border-white/15'
                                : 'bg-transparent text-accent-600 hover:text-foreground border border-transparent'
                        }`}
                    >
                        <Sparkles className='w-3.5 h-3.5 text-[#E5BE66]' aria-hidden='true' /> Daily Wheel
                    </button>
                    <button
                        type='button'
                        onClick={() => setActiveTab('bag')}
                        className={`px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                            activeTab === 'bag'
                                ? 'bg-neutral-900 text-foreground border border-white/15'
                                : 'bg-transparent text-accent-600 hover:text-foreground border border-transparent'
                        }`}
                    >
                        <Package className='w-3.5 h-3.5 text-blue-400' aria-hidden='true' /> Loot Bag
                        {availableBagCount > 0 && (
                            <span className='px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-blue-600 text-white tabular-nums'>
                                {availableBagCount}
                            </span>
                        )}
                    </button>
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
                        {/* Main Wheel Stage & Rail */}
                        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6'>
                            {/* Left: Flat Dark Wheel Stage Card */}
                            <div className='lg:col-span-8 rounded-2xl bg-neutral-900/60 border border-white/10 p-6 sm:p-8 flex flex-col items-center'>
                                {/* Compact Jackpot Bar (Real data only — CSPRNG moved to tooltip) */}
                                <div
                                    title='Results are selected fairly via server CSPRNG.'
                                    className='w-full max-w-2xl rounded-xl bg-neutral-950/75 border border-white/10 px-4 py-3 mb-3'
                                >
                                    <div className='flex flex-wrap items-center justify-between gap-2'>
                                        <div className='flex items-center gap-2.5 min-w-0'>
                                            <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C518]'>
                                                <span className='w-2 h-2 rounded-full bg-[#F5C518]' aria-hidden='true' />
                                                MYTHIC JACKPOT
                                            </span>
                                            <span className='text-sm sm:text-base font-bold text-white tabular-nums'>
                                                {mythicCap.toLocaleString()} BOLTs
                                            </span>
                                        </div>
                                        {mythicPct && mythicOneIn && (
                                            <div className='text-xs font-medium text-accent-600 tabular-nums'>
                                                {mythicPct}% odds &middot; 1 in {mythicOneIn}
                                            </div>
                                        )}
                                    </div>
                                    {oddsSummary.length > 0 && (
                                        <div className='mt-2.5 pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 text-[11px] text-accent-600 tabular-nums'>
                                            {oddsSummary.map(item => (
                                                <span key={item.tier} className='inline-flex items-center gap-1.5'>
                                                    <span
                                                        className='w-1.5 h-1.5 rounded-full shrink-0'
                                                        style={{
                                                            backgroundColor:
                                                                item.tier === 'mythic'
                                                                    ? '#F5C518'
                                                                    : item.tier === 'legendary'
                                                                        ? '#F97316'
                                                                        : item.tier === 'epic'
                                                                            ? '#A855F7'
                                                                            : item.tier === 'rare'
                                                                                ? '#2DA8FF'
                                                                                : item.tier === 'uncommon'
                                                                                    ? '#34D399'
                                                                                    : '#94A3B8',
                                                        }}
                                                        aria-hidden='true'
                                                    />
                                                    <span>{item.label}</span>
                                                    <span className='text-accent-700 font-medium'>{item.pct}%</span>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Small Uppercase Cooldown Caption / Live Readout */}
                                <div className='min-h-[28px] flex items-center justify-center mb-1'>
                                    {pointerSlice && pointerMeta ? (
                                        <div className='inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-neutral-950/70 text-[11px] font-medium uppercase tracking-[0.14em] text-accent-700'>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                style={{ backgroundColor: pointerMeta.color }}
                                            />
                                            <span>{pointerSlice.label}</span>
                                            <span className='text-accent-600'>&middot; {pointerMeta.label}</span>
                                        </div>
                                    ) : (
                                        <div className='text-[11px] font-medium uppercase tracking-[0.2em] text-accent-600 text-center'>
                                            {booster?.cooldown_hours ?? 24}H COOLDOWN WHEEL
                                            {(status?.two_x_tokens ?? 0) > 0 && (
                                                <span className='ml-2 text-[#EAB308]'>
                                                    &middot; {status?.two_x_tokens}&times; DOUBLE TOKEN READY
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Always-visible Flat High-Contrast Prize Wheel (~520px desktop) */}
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

                                {/* Single Unified Status / Error Line Below Wheel (never stacked) */}
                                <div className='mt-3 w-full flex justify-center min-h-[40px]'>
                                    {statusError ? (
                                        <div
                                            role='alert'
                                            className='inline-flex flex-wrap sm:flex-nowrap items-center justify-center gap-x-3 gap-y-1.5 max-w-xl rounded-full bg-neutral-950/80 border border-red-500/40 px-4 py-2 text-xs text-red-200'
                                        >
                                            <span className='inline-flex items-center gap-2 min-w-0'>
                                                <AlertTriangle className='w-3.5 h-3.5 text-red-400 shrink-0' aria-hidden='true' />
                                                <span className='whitespace-normal break-words'>
                                                    Wheel offline &mdash; {statusError}
                                                </span>
                                            </span>
                                            <button
                                                type='button'
                                                onClick={() => {
                                                    setLoadingStatus(true)
                                                    fetchWheelStatus()
                                                }}
                                                className='px-2.5 py-1 rounded-full bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-red-100 font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                                            >
                                                <RefreshCw className='w-3 h-3' aria-hidden='true' />
                                                <span>Retry</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <div className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-950/75 border border-white/10 text-xs font-medium'>
                                            <Clock className='w-3.5 h-3.5 text-accent-600' aria-hidden='true' />
                                            {loadingStatus && !status ? (
                                                <span className='text-accent-600'>Syncing wheel status&hellip;</span>
                                            ) : status && !status.booster.discord_linked ? (
                                                <button
                                                    type='button'
                                                    onClick={() => setConnectModalOpen(true)}
                                                    className='bg-transparent border-0 p-0 text-blue-400 hover:underline cursor-pointer font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded'
                                                >
                                                    Link Discord to unlock your free Daily Spin &rarr;
                                                </button>
                                            ) : secondsLeft > 0 ? (
                                                <span className='text-accent-600'>
                                                    Next spin in{' '}
                                                    <span className='text-foreground tabular-nums ml-1'>
                                                        {formatCountdown(secondsLeft)}
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className='text-foreground'>Ready to spin</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right Rail: Cooldown, Booster Speedup, Recent Drops */}
                            <div className='lg:col-span-4 space-y-4'>
                                {/* Cooldown & Status Readout */}
                                <div className='rounded-2xl bg-neutral-900/60 border border-white/10 p-5 space-y-3'>
                                    <div className='flex items-center justify-between text-xs'>
                                        <span className='text-accent-600'>Next spin</span>
                                        {loadingStatus && !status ? (
                                            <span className='font-medium tabular-nums text-accent-600'>Syncing&hellip;</span>
                                        ) : statusError && !status ? (
                                            <span className='font-medium text-red-300'>Unavailable</span>
                                        ) : status && !status.booster.discord_linked ? (
                                            <span className='font-medium text-blue-400'>Link Discord</span>
                                        ) : secondsLeft > 0 ? (
                                            <span className='font-medium tabular-nums text-foreground'>
                                                {formatCountdown(secondsLeft)}
                                            </span>
                                        ) : (
                                            <span className='font-medium text-emerald-400'>Ready</span>
                                        )}
                                    </div>
                                    <div className='h-px bg-white/[0.07]' />
                                    <div className='flex items-center justify-between text-xs'>
                                        <span className='text-accent-600'>Cooldown</span>
                                        <span className='font-medium text-foreground tabular-nums'>
                                            {statusError && !status ? '—' : `${booster?.cooldown_hours ?? 24}h`}
                                        </span>
                                    </div>
                                    <div className='h-px bg-white/[0.07]' />
                                    <div className='flex items-center justify-between text-xs'>
                                        <span className='text-accent-600'>Active Boosts</span>
                                        <span className='font-medium text-foreground tabular-nums'>
                                            {statusError && !status ? '—' : (booster?.active_boosts ?? 0)}
                                        </span>
                                    </div>
                                </div>

                                {/* Booster Speedup Panel */}
                                <div className='rounded-2xl p-5 border border-white/10 border-l-2 border-l-blue-500 bg-neutral-900/60'>
                                    <div className='flex items-center gap-3'>
                                        <div className='w-9 h-9 rounded-xl bg-neutral-800 border border-white/10 flex items-center justify-center shrink-0 text-blue-400'>
                                            <Zap className='w-4 h-4' aria-hidden='true' />
                                        </div>
                                        <div>
                                            <div className='text-sm font-medium text-foreground'>
                                                {isHyper
                                                    ? 'HYPERCHARGE enabled'
                                                    : isOver
                                                        ? 'OVERDRIVE enabled'
                                                        : 'Unlock booster speedup'}
                                            </div>
                                            <div className='text-xs text-accent-600 mt-0.5 leading-relaxed'>
                                                {isHyper
                                                    ? '2× active boosts → spin every 12h.'
                                                    : isOver
                                                        ? '1 boost → 20h. Add 1 more for 12h HYPERCHARGE.'
                                                        : '1 Boost = 20h OVERDRIVE · 2 Boosts = 12h HYPERCHARGE.'}
                                            </div>
                                        </div>
                                    </div>
                                    {booster?.is_blacklisted && (
                                        <div className='mt-3 flex items-center gap-1.5 text-xs font-medium text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-2.5 py-1.5'>
                                            <ShieldAlert className='w-3.5 h-3.5 shrink-0' aria-hidden='true' />
                                            Booster perks restricted on this account.
                                        </div>
                                    )}
                                </div>

                                {/* Recent Wins Live Ticker */}
                                <div className='rounded-2xl bg-neutral-900/60 border border-white/10 p-5'>
                                    <div className='flex items-center justify-between mb-3'>
                                        <h3 className='text-xs font-medium uppercase tracking-[0.14em] text-accent-600'>
                                            Recent Drops
                                        </h3>
                                        <span className='inline-flex items-center gap-1.5 text-[11px] font-medium text-accent-600'>
                                            <span className='w-1.5 h-1.5 rounded-full bg-emerald-400' /> Live
                                        </span>
                                    </div>
                                    <div className='space-y-2 max-h-[224px] overflow-y-auto pr-1'>
                                        {(status?.recent_wins ?? []).length === 0 ? (
                                            <div className='text-xs text-accent-600 py-5 text-center'>
                                                No spins yet &mdash; be the first to claim a drop.
                                            </div>
                                        ) : (
                                            status?.recent_wins.map(w => {
                                                const meta = RARITY_META[w.rarity] || RARITY_META.common
                                                return (
                                                    <div
                                                        key={w.id}
                                                        className='flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-neutral-950/60 border border-white/[0.06]'
                                                    >
                                                        <span className='text-accent-700 truncate'>{w.username}</span>
                                                        <span className='inline-flex items-center gap-1.5 font-medium text-foreground truncate'>
                                                            <span
                                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                                style={{ backgroundColor: meta.color }}
                                                            />
                                                            {w.prize_label}
                                                        </span>
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* How It Works Strip */}
                        <div className='rounded-2xl bg-neutral-900/60 border border-white/10 px-5 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                            {[
                                { n: '1', t: 'Press SPIN at the center hub.' },
                                { n: '2', t: 'Server CSPRNG locks your exact prize.' },
                                { n: '3', t: 'BOLTs credit instantly; items go to Loot Bag.' },
                                { n: '4', t: `Return in ${booster?.cooldown_hours ?? 24}h (or faster with Boosts).` },
                            ].map(step => (
                                <div key={step.n} className='flex items-center gap-3 text-xs text-accent-600'>
                                    <span className='w-6 h-6 rounded-full bg-neutral-800 border border-white/10 text-foreground font-medium tabular-nums flex items-center justify-center shrink-0'>
                                        {step.n}
                                    </span>
                                    <span>{step.t}</span>
                                </div>
                            ))}
                        </div>

                        {/* Root Admin Test Mode & Preview Controls */}
                        {status?.is_admin && (
                            <div className='rounded-2xl bg-[#221206]/70 border border-amber-500/35 p-4 space-y-3'>
                                <div className='flex flex-wrap items-center justify-between gap-3'>
                                    <div className='flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-[#F5D07A]'>
                                        <Wrench className='w-3.5 h-3.5' /> Admin Test Mode (Zero DB / Credit Writes)
                                    </div>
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
                                            className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider border cursor-pointer transition-[background-color,border-color,color] duration-150 ${
                                                adminTestMode
                                                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                                                    : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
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
                                                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer transition-[background-color,border-color,color] duration-150 ${
                                                            simBoosts === n
                                                                ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                                                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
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
                                    <span className='text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1'>
                                        Trigger Reveal:
                                    </span>
                                    <button
                                        type='button'
                                        disabled={isSpinning}
                                        onClick={() => handleAdminPreview('random')}
                                        className='px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border border-white/25 bg-white/10 text-white cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 disabled:opacity-40'
                                    >
                                        Random RNG
                                    </button>
                                    {(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => (
                                        <button
                                            key={r}
                                            type='button'
                                            disabled={isSpinning}
                                            onClick={() => handleAdminPreview(r)}
                                            className='px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border cursor-pointer transition-transform duration-150 hover:scale-105 active:scale-95 disabled:opacity-40'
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
                                <div className='flex flex-wrap items-center gap-2 pt-1.5 border-t border-amber-500/20'>
                                    <span className='text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1'>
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
                                            className='px-2.5 py-1 rounded-lg text-[11px] font-bold border border-cyan-400/35 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer transition-[background-color] duration-150 disabled:opacity-40'
                                        >
                                            {btn.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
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
                        transition={{ duration: prefersReducedMotion ? 0.14 : 0.28, ease: [0.23, 1, 0.32, 1] }}
                        className='fixed inset-0 z-[100] bg-[#04060d]/88 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto'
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
                        <div className='w-full max-w-3xl my-auto' onClick={e => e.stopPropagation()}>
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
