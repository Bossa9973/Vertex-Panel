import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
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
} from 'lucide-react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import ConnectDiscordModal from '@/components/dashboard/ConnectDiscordModal'
import http from '@/api/http'
import { useStoreActions } from '@/state'
import useNotify from '@/util/useNotify'
import {
    formatCountdown,
    InventoryResponse,
    RARITY_META,
    RewardRarity,
    WheelSpinResult,
    WheelStatusResponse,
} from './types'
import type { FreeVpsPassConfig } from '@/components/dashboard/VpsDeployModal'
import { soundEngine } from './soundEngine'
import { WheelCanvas3D, WheelCanvas3DHandle } from './WheelCanvas3D'
import { RarityBurstOverlay } from './RarityBurstOverlay'
import {
    BoltsCardStyle,
    getStoredBoltsCardStyle,
    RewardDropShowcase,
    setStoredBoltsCardStyle,
} from './RewardDropShowcase'
import { LootBagTab } from './LootBagTab'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

export const RewardsContainer: React.FC = () => {
    const notify = useNotify()
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)
    const wheelRef = useRef<WheelCanvas3DHandle | null>(null)

    const [activeTab, setActiveTab] = useState<'wheel' | 'bag'>('wheel')
    const [status, setStatus] = useState<WheelStatusResponse | null>(null)
    const [inventory, setInventory] = useState<InventoryResponse | null>(null)
    const [loadingStatus, setLoadingStatus] = useState(true)
    const [loadingBag, setLoadingBag] = useState(false)
    const [isSpinning, setIsSpinning] = useState(false)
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
    const [boltsCardStyle, setBoltsCardStyle] = useState<BoltsCardStyle>(getStoredBoltsCardStyle)

    const handleStyleSelect = (next: BoltsCardStyle) => {
        setBoltsCardStyle(next)
        setStoredBoltsCardStyle(next)
    }

    const fetchWheelStatus = useCallback(async () => {
        try {
            const res = await http.get('/api/client/rewards/wheel/status')
            if (res.data?.data) {
                const d: WheelStatusResponse = res.data.data
                setStatus(d)
                setSecondsLeft(d.cooldown.seconds_remaining)
                if (typeof d.credits === 'number') {
                    updateCredits(d.credits)
                }
            }
        } catch (err) {
            console.error('Failed to load wheel status:', err)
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
        setBurstRarity(res.rarity)
        setBurstKey(k => k + 1)
        setBurstActive(true)
        soundEngine.playVaultBurst(res.rarity)
        soundEngine.playWinFanfare(res.rarity)

        if (res.rarity === 'mythic' || res.rarity === 'legendary') {
            setScreenShake(true)
            window.setTimeout(() => setScreenShake(false), 550)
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

    const closeReveal = () => {
        setResult(null)
        setBurstActive(false)
    }

    const availableBagCount = inventory?.items.filter(i => i.status === 'available').length ?? 0
    const rawBooster = status?.booster
    const effectiveSim = status?.is_admin && adminTestMode && simBoosts !== null ? simBoosts : null
    const booster = rawBooster && effectiveSim !== null
        ? {
              ...rawBooster,
              active_boosts: effectiveSim,
              effective_boosts: effectiveSim,
              is_blacklisted: false,
              tier_key: (effectiveSim >= 2 ? 'hypercharge' : effectiveSim === 1 ? 'overdrive' : 'standard') as 'standard' | 'overdrive' | 'hypercharge',
              tier_label: effectiveSim >= 2 ? 'HYPERCHARGE ENABLED' : effectiveSim === 1 ? 'OVERDRIVE ENABLED' : 'STANDARD TIER',
              cooldown_hours: effectiveSim >= 2 ? 12 : effectiveSim === 1 ? 20 : 24,
              advent_multiplier: effectiveSim >= 2 ? 1.5 : effectiveSim === 1 ? 1.25 : 1.0,
          }
        : rawBooster
    const isHyper = booster?.tier_key === 'hypercharge'
    const isOver = booster?.tier_key === 'overdrive'

    return (
        <PageContentBlock title='Rewards & Daily Wheel'>
            <motion.div
                animate={screenShake ? { x: [-8, 8, -6, 6, -3, 3, 0], y: [3, -3, 4, -2, 0] } : { x: 0, y: 0 }}
                transition={{ duration: 0.45 }}
                className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 font-sans'
            >
                {/* Top Hero Header */}
                <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
                    <div>
                        <div className='flex items-center gap-2 mb-1.5'>
                            <span className='px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] bg-violet-500/15 text-violet-300 border border-violet-400/30'>
                                Vertex Rewards
                            </span>
                            {booster && booster.effective_boosts > 0 && (
                                <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-[0.18em] border flex items-center gap-1 ${
                                        isHyper
                                            ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/40 shadow-[0_0_16px_rgba(34,211,238,0.3)]'
                                            : 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                                    }`}
                                >
                                    <Flame className='w-3 h-3' /> {booster.tier_label}
                                </span>
                            )}
                        </div>
                        <h1 className='text-2xl sm:text-3xl font-black text-white tracking-tight'>
                            Spin to win up to <span className='bg-gradient-to-r from-amber-300 via-yellow-400 to-rose-400 bg-clip-text text-transparent'>8,000 BOLTs</span>
                        </h1>
                        <p className='text-xs sm:text-sm text-slate-400 mt-1'>
                            Win BOLTs, Lucky Crates, +VPS Days, Discount Vouchers, Site Slots, 2× Tokens &amp; the Mythic Jackpot.
                        </p>
                    </div>

                    <div className='flex items-center gap-2.5 flex-wrap'>
                        <Link
                            to='/events/2027'
                            className='px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500/20 to-violet-500/20 hover:from-sky-500/30 hover:to-violet-500/30 border border-sky-400/35 text-sky-100 text-xs font-extrabold flex items-center gap-2 transition active:scale-95'
                        >
                            <Snowflake className='w-4 h-4 text-sky-300' />
                            <span>11 Days to 2027</span>
                            <ArrowRight className='w-3.5 h-3.5' />
                        </Link>
                        <button
                            onClick={toggleMute}
                            title={muted ? 'Unmute SFX' : 'Mute SFX'}
                            className='p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer'
                        >
                            {muted ? <VolumeX className='w-4 h-4' /> : <Volume2 className='w-4 h-4 text-cyan-300' />}
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className='flex items-center gap-2 border-b border-white/10 pb-3'>
                    <button
                        onClick={() => setActiveTab('wheel')}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                            activeTab === 'wheel'
                                ? 'bg-violet-500/20 text-white border border-violet-400/40'
                                : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                    >
                        <Sparkles className='w-3.5 h-3.5' /> Daily Wheel
                    </button>
                    <button
                        onClick={() => setActiveTab('bag')}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-2 ${
                            activeTab === 'bag'
                                ? 'bg-cyan-500/20 text-white border border-cyan-400/40'
                                : 'text-slate-400 hover:text-white border border-transparent'
                        }`}
                    >
                        <Package className='w-3.5 h-3.5' /> Loot Bag
                        {availableBagCount > 0 && (
                            <span className='px-1.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-400 text-slate-950'>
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
                        onLaunchFreeVps={(inventoryId) => setFreePassDeploy({ inventoryId, isPreview: false })}
                        onSwitchToWheel={() => setActiveTab('wheel')}
                    />
                ) : (
                    <>
                        {/* Main Wheel Grid (mirrors reference photo layout with Vertex polish) */}
                        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6'>
                            {/* Left: 3D Wheel Stage */}
                            <div className='lg:col-span-8 relative rounded-3xl bg-[#0b0f19] border border-white/10 p-6 sm:p-8 overflow-hidden shadow-2xl'>
                                {/* Subtle grid + ambient spotlight */}
                                <div className='pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#1e293b18_1px,transparent_1px),linear-gradient(to_bottom,#1e293b18_1px,transparent_1px)] bg-[size:28px_28px]' />
                                <div className='pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[220px] bg-violet-600/20 blur-3xl rounded-full' />

                                <div className='relative z-10 flex flex-col items-center'>
                                    <div className='text-center mb-2'>
                                        <div className='text-xs font-bold uppercase tracking-[0.2em] text-slate-400'>
                                            {booster?.cooldown_hours ?? 24}h Cooldown Wheel
                                            {(status?.two_x_tokens ?? 0) > 0 && (
                                                <span className='ml-2 text-cyan-300'>• {status?.two_x_tokens}× Double Token Ready</span>
                                            )}
                                        </div>
                                    </div>

                                    {loadingStatus || !status ? (
                                        <div className='w-[320px] h-[320px] sm:w-[410px] sm:h-[410px] rounded-full border-4 border-white/10 bg-white/5 animate-pulse my-4' />
                                    ) : (
                                        <WheelCanvas3D
                                            ref={wheelRef}
                                            slices={status.slices}
                                            canSpin={
                                                (status.is_admin && adminTestMode) ||
                                                status.cooldown.can_spin ||
                                                !status.booster.discord_linked
                                            }
                                            isSpinning={isSpinning}
                                            twoXActive={(status.two_x_tokens ?? 0) > 0}
                                            onSpinClick={handleSpin}
                                            onSpinStateChange={setIsSpinning}
                                        />
                                    )}

                                    {/* Bottom pill timer */}
                                    <div className='mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/50 border border-white/10 text-xs font-bold'>
                                        <Clock className='w-3.5 h-3.5 text-amber-400' />
                                        {status && !status.booster.discord_linked ? (
                                            <button
                                                onClick={() => setConnectModalOpen(true)}
                                                className='text-cyan-300 hover:underline cursor-pointer'
                                            >
                                                Link Discord to unlock your free Daily Spin →
                                            </button>
                                        ) : secondsLeft > 0 ? (
                                            <span className='text-slate-300'>
                                                Next spin in <span className='text-amber-300 font-black tabular-nums ml-1'>{formatCountdown(secondsLeft)}</span>
                                            </span>
                                        ) : (
                                            <span className='text-emerald-300 font-black'>READY TO SPIN NOW!</span>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Right: Cooldown, Booster Speedup, Recent Wins */}
                            <div className='lg:col-span-4 space-y-4'>
                                {/* Cooldown Card */}
                                <div className='rounded-2xl bg-[#0b0f19] border border-white/10 p-5 space-y-3'>
                                    <div className='flex items-center justify-between text-xs'>
                                        <span className='text-slate-400 font-semibold'>Next spin</span>
                                        <span className='font-black tabular-nums text-amber-300'>
                                            {secondsLeft > 0 ? formatCountdown(secondsLeft) : 'READY'}
                                        </span>
                                    </div>
                                    <div className='h-px bg-white/10' />
                                    <div className='flex items-center justify-between text-xs'>
                                        <span className='text-slate-400 font-semibold'>Cooldown</span>
                                        <span className='font-black text-white'>{booster?.cooldown_hours ?? 24}h</span>
                                    </div>
                                    <div className='h-px bg-white/10' />
                                    <div className='flex items-center justify-between text-xs'>
                                        <span className='text-slate-400 font-semibold'>Active Boosts</span>
                                        <span className='font-black text-cyan-300'>{booster?.active_boosts ?? 0}</span>
                                    </div>
                                </div>

                                {/* Branded Booster Speedup Card */}
                                <div
                                    className={`rounded-2xl p-5 border transition ${
                                        isHyper
                                            ? 'bg-gradient-to-br from-cyan-950/70 via-[#0b1322] to-violet-950/70 border-cyan-400/50 shadow-[0_0_30px_-10px_rgba(34,211,238,0.45)]'
                                            : isOver
                                                ? 'bg-gradient-to-br from-amber-950/60 to-[#0d111d] border-amber-400/45'
                                                : 'bg-gradient-to-br from-violet-950/40 to-[#0b0f19] border-amber-500/30'
                                    }`}
                                >
                                    <div className='flex items-center gap-3'>
                                        <div
                                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                                                isHyper
                                                    ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300'
                                                    : 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                                            }`}
                                        >
                                            <Zap className='w-5 h-5' />
                                        </div>
                                        <div>
                                            <div className='text-sm font-black text-white tracking-wide'>
                                                {isHyper
                                                    ? 'HYPERCHARGE ENABLED'
                                                    : isOver
                                                        ? 'OVERDRIVE ENABLED'
                                                        : 'Unlock Booster Speedup'}
                                            </div>
                                            <div className='text-[11px] text-slate-300 mt-0.5'>
                                                {isHyper
                                                    ? '2× active boosts → spin every 12h!'
                                                    : isOver
                                                        ? '1 boost → 20h! Add 1 more for 12h HYPERCHARGE.'
                                                        : '1 Boost = 20h OVERDRIVE · 2 Boosts = 12h HYPERCHARGE.'}
                                            </div>
                                        </div>
                                    </div>
                                    {booster?.is_blacklisted && (
                                        <div className='mt-3 flex items-center gap-1.5 text-[11px] font-bold text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2.5 py-1.5'>
                                            <ShieldAlert className='w-3.5 h-3.5 shrink-0' />
                                            Booster perks restricted on this account.
                                        </div>
                                    )}
                                </div>

                                {/* Recent Wins Live Ticker */}
                                <div className='rounded-2xl bg-[#0b0f19] border border-white/10 p-5'>
                                    <div className='flex items-center justify-between mb-3'>
                                        <h3 className='text-xs font-extrabold uppercase tracking-[0.16em] text-slate-400'>
                                            Recent Drops
                                        </h3>
                                        <span className='text-[10px] font-bold text-emerald-400'>Live</span>
                                    </div>
                                    <div className='space-y-2 max-h-[220px] overflow-y-auto pr-1'>
                                        {(status?.recent_wins ?? []).length === 0 ? (
                                            <div className='text-xs text-slate-500 py-4 text-center'>No spins yet — be the first!</div>
                                        ) : (
                                            status?.recent_wins.map(w => {
                                                const meta = RARITY_META[w.rarity] || RARITY_META.common
                                                return (
                                                    <div
                                                        key={w.id}
                                                        className='flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-white/[0.03] border border-white/5'
                                                    >
                                                        <span className='text-slate-300 font-semibold truncate'>{w.username}</span>
                                                        <span className='font-black truncate' style={{ color: meta.text }}>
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

                        {/* 4-Step How It Works Strip */}
                        <div className='rounded-2xl bg-[#0b0f19] border border-white/10 px-5 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                            {[
                                { n: '1', t: 'Tap SPIN in the center of the wheel.' },
                                { n: '2', t: 'Server CSPRNG locks your exact prize.' },
                                { n: '3', t: 'BOLTs credit instantly; items go to Loot Bag.' },
                                { n: '4', t: `Return in ${booster?.cooldown_hours ?? 24}h (or faster with Boosts!).` },
                            ].map(step => (
                                <div key={step.n} className='flex items-center gap-3 text-xs text-slate-300'>
                                    <span className='w-6 h-6 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 font-black flex items-center justify-center shrink-0'>
                                        {step.n}
                                    </span>
                                    <span>{step.t}</span>
                                </div>
                            ))}
                        </div>

                        {/* Root Admin Test Mode & Preview Controls */}
                        {status?.is_admin && (
                            <div className='rounded-2xl bg-amber-950/20 border border-amber-500/35 p-4 space-y-3'>
                                <div className='flex flex-wrap items-center justify-between gap-3'>
                                    <div className='flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-amber-300'>
                                        <Wrench className='w-3.5 h-3.5' /> Admin Test Mode (Zero DB / Credit Writes)
                                    </div>
                                    <div className='flex items-center gap-2 flex-wrap'>
                                        <button
                                            onClick={() => {
                                                setAdminTestMode(on => {
                                                    const next = !on
                                                    if (!next) setSimBoosts(null)
                                                    return next
                                                })
                                            }}
                                            className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider border cursor-pointer transition ${
                                                adminTestMode
                                                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shadow-[0_0_16px_rgba(16,185,129,0.25)]'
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
                                                        onClick={() => setSimBoosts(n)}
                                                        className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer transition ${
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
                                        disabled={isSpinning}
                                        onClick={() => handleAdminPreview('random')}
                                        className='px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border border-white/25 bg-white/10 text-white cursor-pointer transition hover:scale-105 active:scale-95 disabled:opacity-40'
                                    >
                                        Random RNG
                                    </button>
                                    {(['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => (
                                        <button
                                            key={r}
                                            disabled={isSpinning}
                                            onClick={() => handleAdminPreview(r)}
                                            className='px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border cursor-pointer transition hover:scale-105 active:scale-95 disabled:opacity-40'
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
                                <div className='flex flex-wrap items-center gap-2 pt-1 border-t border-amber-500/20'>
                                    <span className='text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1'>
                                        BOLTs Card Style:
                                    </span>
                                    {(
                                        [
                                            { id: 'classic', label: '1. Classic Framed' },
                                            { id: 'spinpass', label: '2. Full SpinPass' },
                                            { id: 'hybrid', label: '3. Hybrid (Frame + Pass)' },
                                        ] as const
                                    ).map(opt => (
                                        <button
                                            key={opt.id}
                                            onClick={() => handleStyleSelect(opt.id)}
                                            className={`px-3 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer transition ${
                                                boltsCardStyle === opt.id
                                                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                                                    : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                                <div className='flex flex-wrap items-center gap-2 pt-1 border-t border-amber-500/20'>
                                    <span className='text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1'>
                                        Test Card Components:
                                    </span>
                                    {(
                                        [
                                            { type: 'bolts', label: 'BOLTs (8k Mythic)', rarity: 'mythic' },
                                            { type: 'vps_voucher', label: 'Voucher (AdmitOne)', rarity: 'epic' },
                                            { type: 'wheel_recharge', label: 'Recharge (Burn)', rarity: 'rare' },
                                            { type: 'vps_nano_pass', label: 'Free VPS (3D Tear)', rarity: 'legendary' },
                                            { type: 'vps_days', label: '+VPS Days (3D Tear)', rarity: 'epic' },
                                        ] as const
                                    ).map(btn => (
                                        <button
                                            key={btn.type}
                                            disabled={isSpinning}
                                            onClick={() => handleAdminPreview(btn.rarity, btn.type)}
                                            className='px-2.5 py-1 rounded-lg text-[11px] font-bold border border-cyan-400/35 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer transition disabled:opacity-40'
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

            {/* Full-Viewport Particle / Ray Burst */}
            <RarityBurstOverlay active={burstActive} rarity={burstRarity} triggerKey={burstKey} />

            {/* Bespoke 3D / WebGL Reward Drop Showcase Modal (Direct Wheel Reveal) */}
            <AnimatePresence>
                {result && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className='fixed inset-0 z-[100] bg-[#04060d]/88 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto'
                        onClick={() => closeReveal()}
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
                                boltsCardStyle={boltsCardStyle}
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
