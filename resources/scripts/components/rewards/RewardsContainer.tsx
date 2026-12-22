import React, { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import {
    Volume2,
    VolumeX,
    ChevronDown,
    ShieldAlert,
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
import { REWARDS_Z, useModalA11y } from './modalA11y'
import './rewards-reveal.css'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

function normalizeWheelStatusPayload(payload: any): WheelStatusResponse | null {
    if (!payload || typeof payload !== 'object') return null
    return {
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
}

function readHydratedWheelStatus(): WheelStatusResponse | null {
    if (typeof window === 'undefined') return null
    const raw = (window as any).__INITIAL_WHEEL_STATUS__
    if (!raw || typeof raw !== 'object') return null
    return normalizeWheelStatusPayload(raw)
}

export const RewardsContainer: React.FC = () => {
    const notify = useNotify()
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideEventLink = isHiddenFromCurrentUser('event_2027')
    const prefersReducedMotion = useReducedMotion()
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)
    const wheelRef = useRef<WheelCanvas3DHandle | null>(null)
    const backdropPointerDownRef = useRef(false)
    const revealDialogRef = useRef<HTMLDivElement | null>(null)
    const spinInFlightRef = useRef(false)
    const statusRef = useRef<WheelStatusResponse | null>(null)
    const revealTitleId = useId()

    const [activeTab, setActiveTab] = useState<'wheel' | 'bag'>('wheel')
    const [status, setStatus] = useState<WheelStatusResponse | null>(() => readHydratedWheelStatus())
    statusRef.current = status
    const [statusError, setStatusError] = useState<string | null>(null)
    const [inventory, setInventory] = useState<InventoryResponse | null>(null)
    const [loadingStatus, setLoadingStatus] = useState(() => !readHydratedWheelStatus())
    const [loadingBag, setLoadingBag] = useState(false)
    const [isSpinning, setIsSpinning] = useState(false)
    const [pointerSlice, setPointerSlice] = useState<WheelSlice | null>(null)
    const [secondsLeft, setSecondsLeft] = useState(() => {
        const initial = readHydratedWheelStatus()
        return Math.max(0, Number(initial?.cooldown?.seconds_remaining ?? 0))
    })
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
    const [devOpen, setDevOpen] = useState(false)

    const fetchWheelStatus = useCallback(async () => {
        setStatusError(null)
        const retryDelays = [0, 700, 1800]
        let lastError: any = null

        for (let attempt = 0; attempt < retryDelays.length; attempt++) {
            if (retryDelays[attempt] > 0) {
                await new Promise(resolve => window.setTimeout(resolve, retryDelays[attempt]))
            }
            try {
                const res = await http.get('/api/client/rewards/wheel/status')
                const rawPayload = res.data?.data ?? (res.data?.slices ? res.data : undefined)
                const normalized = normalizeWheelStatusPayload(rawPayload)
                if (normalized) {
                    if ((normalized as any).degraded && (normalized as any).debug_error) {
                        console.warn('[rewards] wheel status served via safe fallback:', (normalized as any).debug_error)
                    }
                    setStatus(normalized)
                    setStatusError(null)
                    setSecondsLeft(Math.max(0, Number(normalized.cooldown?.seconds_remaining ?? 0)))
                    if (typeof normalized.credits === 'number') {
                        updateCredits(normalized.credits)
                    }
                    setLoadingStatus(false)
                    return
                }
                lastError = new Error('Wheel status returned an unexpected response.')
            } catch (err: any) {
                lastError = err
                const httpStatus = err?.response?.status
                // Do not spin retries on explicit 401/403/404 responses
                if (httpStatus === 401 || httpStatus === 403 || httpStatus === 404) {
                    break
                }
            }
        }

        console.error('Failed to load wheel status:', lastError)
        // If we already have a hydrated/cached status, keep the wheel online rather than kicking it offline
        if (!statusRef.current) {
            const msg =
                lastError?.response?.data?.message ||
                (lastError?.response?.status
                    ? `Server returned HTTP ${lastError.response.status} while loading wheel status.`
                    : 'Unable to reach the rewards server.')
            setStatusError(msg)
        }
        setLoadingStatus(false)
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
        soundEngine.ensureDefaultPreload()
        fetchWheelStatus()
        fetchInventory()
    }, [fetchWheelStatus, fetchInventory])

    // Auto-recover if the browser comes back online or tab refocuses while offline
    useEffect(() => {
        if (!statusError) return
        const recover = () => {
            if (!document.hidden) {
                fetchWheelStatus()
            }
        }
        window.addEventListener('online', recover)
        document.addEventListener('visibilitychange', recover)
        return () => {
            window.removeEventListener('online', recover)
            document.removeEventListener('visibilitychange', recover)
        }
    }, [statusError, fetchWheelStatus])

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
        soundEngine.playVaultBurst(res.rarity)
        soundEngine.playWinFanfare(res.rarity)
        window.setTimeout(() => soundEngine.playLand(), 240)

        if (!prefersReducedMotion && isHighTier) {
            setScreenShake(true)
            window.setTimeout(() => setScreenShake(false), 420)
        }
        setResult(res)
    }

    const handleSpin = async () => {
        if (isSpinning || spinInFlightRef.current || !status) return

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

        spinInFlightRef.current = true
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
            soundEngine.playError()
            const msg = err?.response?.data?.message || 'Unable to spin right now.'
            notify({ title: 'Spin Unavailable', message: msg, color: 'red' })
        } finally {
            spinInFlightRef.current = false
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

    useModalA11y({
        open: Boolean(result),
        containerRef: revealDialogRef,
        allowEscape: true,
        onEscape: closeReveal,
    })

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

    return (
        <PageContentBlock title='Rewards & Daily Wheel'>
            <motion.div
                animate={
                    screenShake && !prefersReducedMotion
                        ? { x: [-7, 7, -5, 5, -2, 2, 0], y: [2, -2, 3, -1, 0] }
                        : { x: 0, y: 0 }
                }
                transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1] }}
                className='rewards-reveal-root space-y-6 pb-8 font-sans'
            >
                {/* Header Row (one line) + Underline Tabs */}
                <div className='space-y-4'>
                    <div className='flex flex-wrap items-center justify-between gap-4'>
                        <div className='flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0'>
                            <h1
                                className='text-[24px] leading-tight font-semibold tracking-[-0.02em]'
                                style={{ color: 'var(--ink-1)' }}
                            >
                                Daily Wheel
                            </h1>
                            <p className='text-[14px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                Spin once per cooldown for BOLTs and server perks.
                            </p>
                        </div>

                        <div className='flex items-center gap-2 shrink-0'>
                            {!hideEventLink && (
                                <Link
                                    to='/events/2027'
                                    className='rr-focusable h-9 min-h-[36px] px-3.5 rounded-[12px] border hover:bg-white/[0.06] text-[13px] font-medium inline-flex items-center gap-2 transition-colors'
                                    style={{
                                        backgroundColor: 'var(--glass)',
                                        borderColor: 'var(--line)',
                                        color: 'var(--ink-1)',
                                    }}
                                >
                                    <span>11 Days to 2027</span>
                                </Link>
                            )}
                            <button
                                type='button'
                                onClick={toggleMute}
                                title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                                aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                                className='rr-focusable h-9 w-9 min-h-[36px] rounded-[12px] border hover:bg-white/[0.06] inline-flex items-center justify-center transition-colors cursor-pointer'
                                style={{
                                    backgroundColor: 'var(--glass)',
                                    borderColor: 'var(--line)',
                                    color: 'var(--ink-2)',
                                }}
                            >
                                {muted ? (
                                    <VolumeX className='w-4 h-4' strokeWidth={1.5} aria-hidden='true' />
                                ) : (
                                    <Volume2 className='w-4 h-4' strokeWidth={1.5} aria-hidden='true' />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Underline Tabs (Daily Wheel | Loot Bag) */}
                    <div className='flex items-center gap-6 border-b' style={{ borderColor: 'var(--line)' }}>
                        <button
                            type='button'
                            onClick={() => setActiveTab('wheel')}
                            className='rr-focusable relative min-h-[44px] pb-2.5 text-[14px] font-medium transition-colors cursor-pointer bg-transparent border-0'
                            style={{ color: activeTab === 'wheel' ? 'var(--ink-1)' : 'var(--ink-3)' }}
                        >
                            Daily Wheel
                            {activeTab === 'wheel' && (
                                <span
                                    aria-hidden='true'
                                    className='absolute left-0 right-0 bottom-0 h-[2px]'
                                    style={{ backgroundColor: 'var(--ink-1)' }}
                                />
                            )}
                        </button>
                        <button
                            type='button'
                            onClick={() => setActiveTab('bag')}
                            className='rr-focusable relative min-h-[44px] pb-2.5 text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer bg-transparent border-0'
                            style={{ color: activeTab === 'bag' ? 'var(--ink-1)' : 'var(--ink-3)' }}
                        >
                            <span>Loot Bag</span>
                            {availableBagCount > 0 && (
                                <span
                                    className='font-mono text-[11px] tabular-nums'
                                    style={{ color: activeTab === 'bag' ? 'var(--ink-2)' : 'var(--ink-3)' }}
                                >
                                    {availableBagCount}
                                </span>
                            )}
                            {activeTab === 'bag' && (
                                <span
                                    aria-hidden='true'
                                    className='absolute left-0 right-0 bottom-0 h-[2px]'
                                    style={{ backgroundColor: 'var(--ink-1)' }}
                                />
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
                        {/* Main 12-Col Equal-Height Grid (Wheel 8 cols, Rail 4 cols, 24px gap) */}
                        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'>
                            {/* Left: Wheel Card */}
                            <div
                                className='lg:col-span-8 rounded-2xl bg-neutral-900/60 border p-6 flex flex-col justify-between items-center'
                                style={{ borderColor: 'var(--line)' }}
                            >
                                {/* Wheel Card Top Row: Left cooldown caption, right plain Jackpot readout */}
                                <div className='w-full flex items-center justify-between gap-4'>
                                    <span
                                        className='text-[11px] font-semibold uppercase tracking-[0.14em]'
                                        style={{ color: 'var(--ink-3)' }}
                                    >
                                        {booster?.cooldown_hours ?? 24}h cooldown
                                    </span>
                                    <div className='inline-flex items-center gap-2 text-[13px]'>
                                        <span
                                            className='w-1.5 h-1.5 rounded-full shrink-0'
                                            style={{ backgroundColor: '#EBCB6F' }}
                                            aria-hidden='true'
                                        />
                                        <span style={{ color: 'var(--ink-2)' }}>Jackpot</span>
                                        <span className='font-semibold tabular-nums' style={{ color: 'var(--ink-1)' }}>
                                            {mythicCap.toLocaleString('en-US')} BOLTs
                                        </span>
                                    </div>
                                </div>

                                {/* Wheel Stage */}
                                <div className='w-full mt-5 sm:mt-1 my-auto'>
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

                                {/* Single Fixed-Height Status Line (44px, zero layout shift) */}
                                <div className='w-full h-[44px] flex items-center justify-center'>
                                    {statusError ? (
                                        <div role='alert' className='inline-flex items-center justify-center gap-3 text-[13px]'>
                                            <span className='inline-flex items-center gap-2' style={{ color: 'var(--ink-2)' }}>
                                                <span className='w-1.5 h-1.5 rounded-full bg-red-500 shrink-0' aria-hidden='true' />
                                                <span>Wheel unavailable. Try again.</span>
                                            </span>
                                            <button
                                                type='button'
                                                onClick={() => {
                                                    setLoadingStatus(true)
                                                    fetchWheelStatus()
                                                }}
                                                className='rr-focusable h-8 px-3 rounded-[8px] border text-[12px] font-medium hover:bg-white/[0.06] transition-colors cursor-pointer bg-transparent'
                                                style={{ borderColor: 'var(--line)', color: 'var(--ink-1)' }}
                                            >
                                                Retry
                                            </button>
                                        </div>
                                    ) : loadingStatus && !status ? (
                                        <span className='text-[13px] font-medium' style={{ color: 'var(--ink-3)' }}>
                                            Syncing status&hellip;
                                        </span>
                                    ) : status && !status.booster.discord_linked ? (
                                        <button
                                            type='button'
                                            onClick={() => setConnectModalOpen(true)}
                                            className='rr-focusable min-h-[44px] px-3 bg-transparent border-0 text-[13px] font-medium hover:underline cursor-pointer'
                                            style={{ color: 'var(--ink-1)' }}
                                        >
                                            Link Discord to unlock your daily spin
                                        </button>
                                    ) : pointerSlice && pointerMeta && isSpinning ? (
                                        <span className='inline-flex items-center gap-2 text-[13px] font-medium' style={{ color: 'var(--ink-1)' }}>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                style={{ backgroundColor: pointerMeta.color }}
                                                aria-hidden='true'
                                            />
                                            <span>{pointerSlice.label}</span>
                                            <span style={{ color: 'var(--ink-3)' }}>&middot; {pointerMeta.label}</span>
                                        </span>
                                    ) : secondsLeft > 0 ? (
                                        <span className='text-[13px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                            Next spin in{' '}
                                            <span className='font-mono tabular-nums ml-1' style={{ color: 'var(--ink-1)' }}>
                                                {formatCountdown(secondsLeft)}
                                            </span>
                                        </span>
                                    ) : (
                                        <span className='inline-flex items-center gap-2 text-[13px] font-medium' style={{ color: 'var(--ink-1)' }}>
                                            <span className='w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0' aria-hidden='true' />
                                            <span>Ready to spin</span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Right Rail: 3 Cards, 16px Gap, Equal Total Height on Desktop */}
                            <div className='lg:col-span-4 flex flex-col gap-4 min-h-0'>
                                {/* 1. Status Card (44px rows separated by hairline) */}
                                <div
                                    className='rounded-2xl bg-neutral-900/60 border px-5 divide-y divide-white/10'
                                    style={{ borderColor: 'var(--line)' }}
                                >
                                    <div className='h-[44px] flex items-center justify-between text-[13px]'>
                                        <span style={{ color: 'var(--ink-3)' }}>Next spin</span>
                                        {loadingStatus && !status ? (
                                            <span className='font-medium tabular-nums' style={{ color: 'var(--ink-3)' }}>
                                                Syncing&hellip;
                                            </span>
                                        ) : statusError && !status ? (
                                            <span className='font-medium' style={{ color: 'var(--ink-2)' }}>
                                                Unavailable
                                            </span>
                                        ) : status && !status.booster.discord_linked ? (
                                            <span className='font-medium' style={{ color: 'var(--ink-2)' }}>
                                                Link Discord
                                            </span>
                                        ) : secondsLeft > 0 ? (
                                            <span className='font-mono font-medium tabular-nums' style={{ color: 'var(--ink-1)' }}>
                                                {formatCountdown(secondsLeft)}
                                            </span>
                                        ) : (
                                            <span className='font-medium' style={{ color: 'var(--ink-1)' }}>
                                                Ready
                                            </span>
                                        )}
                                    </div>
                                    <div className='h-[44px] flex items-center justify-between text-[13px]'>
                                        <span style={{ color: 'var(--ink-3)' }}>Cooldown</span>
                                        <span className='font-medium tabular-nums' style={{ color: 'var(--ink-1)' }}>
                                            {statusError && !status ? '—' : `${booster?.cooldown_hours ?? 24}h`}
                                        </span>
                                    </div>
                                    <div className='h-[44px] flex items-center justify-between text-[13px]'>
                                        <span style={{ color: 'var(--ink-3)' }}>Active boosts</span>
                                        <span className='font-medium tabular-nums' style={{ color: 'var(--ink-1)' }}>
                                            {statusError && !status ? '—' : (booster?.active_boosts ?? 0)}
                                        </span>
                                    </div>
                                </div>

                                {/* 2. Booster Speedup Card */}
                                <div
                                    className='rounded-2xl bg-neutral-900/60 border p-5 flex flex-col gap-3'
                                    style={{ borderColor: 'var(--line)' }}
                                >
                                    <div>
                                        <h2 className='text-[14px] font-semibold' style={{ color: 'var(--ink-1)' }}>
                                            Booster speedup
                                        </h2>
                                        <p className='text-[13px] font-medium mt-1 leading-relaxed' style={{ color: 'var(--ink-2)' }}>
                                            {isHyper ? (
                                                <>
                                                    <span style={{ color: 'var(--ink-1)' }}>2</span> active boosts — spin every{' '}
                                                    <span style={{ color: 'var(--ink-1)' }}>12h</span>.
                                                </>
                                            ) : isOver ? (
                                                <>
                                                    <span style={{ color: 'var(--ink-1)' }}>1</span> boost active (<span style={{ color: 'var(--ink-1)' }}>20h</span>). Add{' '}
                                                    <span style={{ color: 'var(--ink-1)' }}>1</span> more for <span style={{ color: 'var(--ink-1)' }}>12h</span>.
                                                </>
                                            ) : (
                                                <>
                                                    <span style={{ color: 'var(--ink-1)' }}>1</span> boost lowers cooldown to{' '}
                                                    <span style={{ color: 'var(--ink-1)' }}>20h</span>.{' '}
                                                    <span style={{ color: 'var(--ink-1)' }}>2</span> boosts lower it to{' '}
                                                    <span style={{ color: 'var(--ink-1)' }}>12h</span>.
                                                </>
                                            )}
                                        </p>
                                    </div>
                                    {booster?.is_blacklisted ? (
                                        <div
                                            className='flex items-center gap-2 text-[12px] font-medium rounded-[8px] border px-3 py-2'
                                            style={{ borderColor: 'var(--line)', color: 'var(--ink-2)' }}
                                        >
                                            <ShieldAlert className='w-3.5 h-3.5 text-red-400 shrink-0' strokeWidth={1.5} aria-hidden='true' />
                                            <span>Booster perks restricted on this account.</span>
                                        </div>
                                    ) : (
                                        <div>
                                            <a
                                                href='https://discord.gg/freevps'
                                                target='_blank'
                                                rel='noreferrer'
                                                className='rr-focusable h-9 px-3.5 rounded-[12px] border hover:bg-white/[0.06] text-[13px] font-medium inline-flex items-center justify-center transition-colors'
                                                style={{ borderColor: 'var(--line)', color: 'var(--ink-1)' }}
                                            >
                                                Boost on Discord
                                            </a>
                                        </div>
                                    )}
                                </div>

                                {/* 3. Recent Drops Card (flex-1 so rail matches wheel card height) */}
                                <div
                                    className='rounded-2xl bg-neutral-900/60 border p-5 flex-1 flex flex-col min-h-[200px]'
                                    style={{ borderColor: 'var(--line)' }}
                                >
                                    <div className='flex items-center justify-between mb-2'>
                                        <h3
                                            className='text-[11px] font-semibold uppercase tracking-[0.14em]'
                                            style={{ color: 'var(--ink-3)' }}
                                        >
                                            Recent drops
                                        </h3>
                                        <span
                                            className='inline-flex items-center gap-1.5 text-[12px] font-medium'
                                            style={{ color: 'var(--ink-2)' }}
                                        >
                                            <span className='w-1.5 h-1.5 rounded-full bg-emerald-500' aria-hidden='true' />
                                            Live
                                        </span>
                                    </div>
                                    <div className='flex-1 overflow-y-auto divide-y divide-white/10 pr-1 max-h-[280px]'>
                                        {(status?.recent_wins ?? []).length === 0 ? (
                                            <div
                                                className='text-[13px] font-medium py-8 text-center'
                                                style={{ color: 'var(--ink-3)' }}
                                            >
                                                No spins yet — be the first to claim a drop.
                                            </div>
                                        ) : (
                                            status?.recent_wins.map(w => {
                                                const meta = RARITY_META[w.rarity] || RARITY_META.common
                                                return (
                                                    <div
                                                        key={w.id}
                                                        className='h-[36px] flex items-center justify-between gap-3 text-[13px]'
                                                    >
                                                        <span className='truncate' style={{ color: 'var(--ink-2)' }}>
                                                            {w.username}
                                                        </span>
                                                        <span
                                                            className='inline-flex items-center gap-2 font-medium truncate'
                                                            style={{ color: 'var(--ink-1)' }}
                                                        >
                                                            <span
                                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                                style={{ backgroundColor: meta.color }}
                                                                aria-hidden='true'
                                                            />
                                                            <span className='truncate'>{w.prize_label}</span>
                                                        </span>
                                                    </div>
                                                )
                                            })
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* How It Works Strip (4 steps, 24px border-only circles, thin dividers) */}
                        <div
                            className='rounded-2xl bg-neutral-900/60 border grid grid-cols-1 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10'
                            style={{ borderColor: 'var(--line)' }}
                        >
                            {[
                                { n: '1', t: 'Press Spin at the center hub.' },
                                { n: '2', t: 'Server CSPRNG locks your exact prize.' },
                                { n: '3', t: 'BOLTs credit instantly; items go to Loot Bag.' },
                                { n: '4', t: `Return in ${booster?.cooldown_hours ?? 24}h, or faster with boosts.` },
                            ].map(step => (
                                <div key={step.n} className='px-5 py-4 flex items-center gap-3 text-[13px] font-medium' style={{ color: 'var(--ink-2)' }}>
                                    <span
                                        className='w-6 h-6 rounded-full border text-[12px] font-medium tabular-nums flex items-center justify-center shrink-0'
                                        style={{ borderColor: 'var(--line)', color: 'var(--ink-2)' }}
                                    >
                                        {step.n}
                                    </span>
                                    <span>{step.t}</span>
                                </div>
                            ))}
                        </div>

                        {/* Developer Disclosure Panel (Admin Only, Collapsed by Default) */}
                        {status?.is_admin && (
                            <div
                                className='rounded-2xl bg-neutral-900/60 border font-mono text-[12px]'
                                style={{ borderColor: 'var(--line)' }}
                            >
                                <button
                                    type='button'
                                    aria-expanded={devOpen}
                                    aria-controls='wheel-developer-panel'
                                    onClick={() => setDevOpen(o => !o)}
                                    className='rr-focusable w-full min-h-[44px] px-5 py-3 flex items-center justify-between gap-3 bg-transparent border-0 cursor-pointer text-left'
                                    style={{ color: 'var(--ink-2)' }}
                                >
                                    <span className='text-[11px] font-semibold uppercase tracking-[0.14em]'>
                                        Developer
                                    </span>
                                    <ChevronDown
                                        className={`w-4 h-4 transition-transform duration-150 ${devOpen ? 'rotate-180' : ''}`}
                                        strokeWidth={1.5}
                                        style={{ color: 'var(--ink-3)' }}
                                        aria-hidden='true'
                                    />
                                </button>
                                {devOpen && (
                                    <div
                                        id='wheel-developer-panel'
                                        className='px-5 pb-4 pt-3 border-t space-y-3'
                                        style={{ borderColor: 'var(--line)' }}
                                    >
                                        <div className='flex flex-wrap items-center justify-between gap-2'>
                                            <span style={{ color: 'var(--ink-3)' }}>Zero DB / credit writes</span>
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
                                                    className='rr-focusable h-8 px-3 rounded-[8px] border text-[12px] font-medium hover:bg-white/[0.06] cursor-pointer transition-colors bg-transparent'
                                                    style={{
                                                        borderColor: adminTestMode ? 'var(--ink-2)' : 'var(--line)',
                                                        color: adminTestMode ? 'var(--ink-1)' : 'var(--ink-2)',
                                                    }}
                                                >
                                                    {adminTestMode ? 'Test mode: on' : 'Test mode: off'}
                                                </button>
                                                {adminTestMode && (
                                                    <div className='flex items-center gap-1.5'>
                                                        {([0, 1, 2] as const).map(n => (
                                                            <button
                                                                key={n}
                                                                type='button'
                                                                onClick={() => setSimBoosts(n)}
                                                                className='rr-focusable h-8 px-2.5 rounded-[8px] border text-[12px] font-medium hover:bg-white/[0.06] cursor-pointer transition-colors bg-transparent'
                                                                style={{
                                                                    borderColor: simBoosts === n ? 'var(--ink-2)' : 'var(--line)',
                                                                    color: simBoosts === n ? 'var(--ink-1)' : 'var(--ink-3)',
                                                                }}
                                                            >
                                                                {n === 0 ? '0B (24h)' : n === 1 ? '1B (20h)' : '2B (12h)'}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className='flex flex-wrap items-center gap-2'>
                                            <span className='mr-1' style={{ color: 'var(--ink-3)' }}>
                                                Reveal:
                                            </span>
                                            <button
                                                type='button'
                                                disabled={isSpinning}
                                                onClick={() => handleAdminPreview('random')}
                                                className='rr-focusable h-8 px-3 rounded-[8px] border text-[12px] font-medium hover:bg-white/[0.06] cursor-pointer transition-colors bg-transparent disabled:opacity-40'
                                                style={{ borderColor: 'var(--line)', color: 'var(--ink-1)' }}
                                            >
                                                Random
                                            </button>
                                            {(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => (
                                                <button
                                                    key={r}
                                                    type='button'
                                                    disabled={isSpinning}
                                                    onClick={() => handleAdminPreview(r)}
                                                    className='rr-focusable h-8 px-3 rounded-[8px] border text-[12px] font-medium hover:bg-white/[0.06] inline-flex items-center gap-1.5 cursor-pointer transition-colors bg-transparent disabled:opacity-40'
                                                    style={{ borderColor: 'var(--line)', color: 'var(--ink-2)' }}
                                                >
                                                    <span
                                                        className='w-1.5 h-1.5 rounded-full shrink-0'
                                                        style={{ backgroundColor: RARITY_META[r].color }}
                                                        aria-hidden='true'
                                                    />
                                                    <span>{r}</span>
                                                </button>
                                            ))}
                                        </div>
                                        <div className='flex flex-wrap items-center gap-2 pt-2 border-t' style={{ borderColor: 'var(--line)' }}>
                                            <span className='mr-1' style={{ color: 'var(--ink-3)' }}>
                                                Cards:
                                            </span>
                                            {(
                                                [
                                                    { type: 'bolts', label: 'BOLTs (8k)', rarity: 'mythic' },
                                                    { type: 'vps_voucher', label: 'Voucher', rarity: 'epic' },
                                                    { type: 'wheel_recharge', label: 'Recharge', rarity: 'rare' },
                                                    { type: 'vps_nano_pass', label: 'Free VPS', rarity: 'legendary' },
                                                    { type: 'vps_days', label: '+7 VPS Days', rarity: 'epic' },
                                                ] as const
                                            ).map(btn => (
                                                <button
                                                    key={btn.type}
                                                    type='button'
                                                    disabled={isSpinning}
                                                    onClick={() => handleAdminPreview(btn.rarity, btn.type)}
                                                    className='rr-focusable h-8 px-3 rounded-[8px] border text-[12px] font-medium hover:bg-white/[0.06] cursor-pointer transition-colors bg-transparent disabled:opacity-40'
                                                    style={{ borderColor: 'var(--line)', color: 'var(--ink-2)' }}
                                                >
                                                    {btn.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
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
                        ref={revealDialogRef}
                        role='dialog'
                        aria-modal='true'
                        aria-labelledby={revealTitleId}
                        tabIndex={-1}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0.14 : 0.28, ease: [0.23, 1, 0.32, 1] }}
                        style={{ zIndex: REWARDS_Z.MODAL }}
                        className='fixed inset-0 bg-[#04060d]/88 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto focus:outline-none'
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
                        <h2 id={revealTitleId} className='sr-only'>
                            Daily Wheel Reward — {RARITY_META[result.rarity].label}: {result.prize_label}
                        </h2>
                        <div aria-live='polite' aria-atomic='true' className='sr-only'>
                            You won a {RARITY_META[result.rarity].label} reward: {result.display_label}
                            {result.final_bolts > 0 ? `, ${Math.round(result.final_bolts).toLocaleString()} BOLTs credited.` : '.'}
                        </div>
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
