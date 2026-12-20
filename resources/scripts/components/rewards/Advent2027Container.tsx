import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import {
    Snowflake,
    Lock,
    CheckCircle2,
    Sparkles,
    Volume2,
    VolumeX,
    Clock,
    Flame,
    Award,
    ChevronDown,
    ChevronUp,
    ArrowLeft,
    RotateCcw,
    Wrench,
    AlertCircle,
    Zap,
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
import { AmbientFrostCanvas } from './AmbientFrostCanvas'
import { VaultUnboxingModal } from './VaultUnboxingModal'
import {
    BoltsCardStyle,
    getStoredBoltsCardStyle,
    setStoredBoltsCardStyle,
} from './RewardDropShowcase'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))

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
    const [oddsOpen, setOddsOpen] = useState(true)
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
    const [boltsCardStyle, setBoltsCardStyle] = useState<BoltsCardStyle>(getStoredBoltsCardStyle)

    const handleStyleSelect = (next: BoltsCardStyle) => {
        setBoltsCardStyle(next)
        setStoredBoltsCardStyle(next)
    }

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
    const progressPct = status ? Math.round((status.opened_count / status.total_days) * 100) : 0

    return (
        <PageContentBlock title='11 Days to 2027'>
            <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 font-sans'>
                {/* Top Navigation Row */}
                <div className='flex items-center justify-between gap-3'>
                    <Link
                        to='/rewards'
                        className='inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white transition'
                    >
                        <ArrowLeft className='w-4 h-4' /> Back to Daily Wheel
                    </Link>
                    <button
                        onClick={toggleMute}
                        title={muted ? 'Unmute SFX' : 'Mute SFX'}
                        className='p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer'
                    >
                        {muted ? <VolumeX className='w-4 h-4' /> : <Volume2 className='w-4 h-4 text-sky-300' />}
                    </button>
                </div>

                {/* Frosted NYE Hero Vault Frame */}
                <div className='relative rounded-3xl border border-sky-300/25 bg-gradient-to-b from-[#0d192f] via-[#091122] to-[#080c17] overflow-hidden shadow-[0_25px_70px_-20px_rgba(14,165,233,0.28)]'>
                    <AmbientFrostCanvas />
                    <div className='pointer-events-none absolute -top-24 left-1/4 w-96 h-60 bg-sky-400/20 blur-3xl rounded-full' />
                    <div className='pointer-events-none absolute -top-20 right-1/4 w-80 h-56 bg-amber-300/12 blur-3xl rounded-full' />

                    <div className='relative z-10 p-6 sm:p-8 space-y-6'>
                        {/* Title + Countdown Row */}
                        <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-5'>
                            <div>
                                <div className='inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/15 border border-sky-300/35 text-[10px] font-black uppercase tracking-[0.22em] text-sky-200 mb-2.5'>
                                    <Snowflake className='w-3.5 h-3.5' /> Vertex Winter Event • Dec 21 – Dec 31, 2026
                                </div>
                                <h1 className='text-3xl sm:text-4xl font-black tracking-tight text-white'>
                                    11 Days to{' '}
                                    <span className='bg-gradient-to-r from-sky-200 via-white to-amber-300 bg-clip-text text-transparent'>
                                        2027
                                    </span>
                                </h1>
                                <p className='text-xs sm:text-sm text-sky-100/75 mt-1.5 max-w-xl'>
                                    Every day unlocks a frosted vault with pure luck-based drops — up to{' '}
                                    <span className='font-extrabold text-amber-300'>8,000 BOLTs Mythic</span>, VPS Nano Passes,
                                    Vouchers, Site Slots &amp; exclusive chance bumps on Days 3, 6 &amp; 11!
                                </p>
                            </div>

                            <div className='flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0'>
                                <div className='rounded-2xl bg-black/45 border border-sky-300/25 px-4 py-3 text-center min-w-[140px]'>
                                    <div className='text-[10px] font-bold uppercase tracking-widest text-sky-300 flex items-center justify-center gap-1'>
                                        <Clock className='w-3 h-3' /> 2027 In
                                    </div>
                                    <div className='text-lg font-black text-white tabular-nums mt-0.5'>
                                        {formatCountdown(countdownTo2027)}
                                    </div>
                                </div>
                                {nextDropSec > 0 && (
                                    <div className='rounded-2xl bg-black/45 border border-white/15 px-4 py-3 text-center min-w-[130px]'>
                                        <div className='text-[10px] font-bold uppercase tracking-widest text-slate-400'>
                                            Next Vault
                                        </div>
                                        <div className='text-lg font-black text-amber-300 tabular-nums mt-0.5'>
                                            {formatCountdown(nextDropSec)}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Progress Bar + Total BOLTs Won */}
                        <div className='space-y-2'>
                            <div className='flex items-center justify-between text-xs font-bold'>
                                <span className='text-sky-100'>
                                    <span className='font-black text-white'>{status?.opened_count ?? 0}</span> /{' '}
                                    {status?.total_days ?? 11} vaults opened
                                </span>
                                <span className='text-amber-300 flex items-center gap-1.5 font-black tabular-nums'>
                                    <Zap className='w-3.5 h-3.5' />
                                    <NumberFlow value={Math.round(status?.total_bolts_won ?? 0)} /> BOLTs won
                                </span>
                            </div>
                            <div className='h-2.5 rounded-full bg-black/50 border border-white/10 overflow-hidden'>
                                <motion.div
                                    className='h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-amber-300'
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progressPct}%` }}
                                    transition={{ duration: 0.8, ease: 'easeOut' }}
                                />
                            </div>
                        </div>

                        {/* 11 Interactive 3D Vault Bays */}
                        {loading || !status ? (
                            <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5'>
                                {Array.from({ length: 11 }).map((_, idx) => (
                                    <div key={idx} className='h-36 rounded-2xl bg-white/5 border border-white/10 animate-pulse' />
                                ))}
                            </div>
                        ) : (
                            <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5'>
                                {status.days.map(day => {
                                    const isOpenable =
                                        (status.is_admin && adminTestMode) ||
                                        day.state === 'available' ||
                                        day.state === 'recoverable' ||
                                        day.state === 'requires_discord'
                                    const isOpened = day.state === 'opened'
                                    const isPeak = day.is_peak
                                    const claimMeta = day.claim ? RARITY_META[day.claim.rarity] : null

                                    return (
                                        <motion.button
                                            key={day.day}
                                            onClick={() => handleVaultClick(day)}
                                            disabled={!isOpenable || openingDay !== null}
                                            whileHover={isOpenable ? { y: -4, scale: 1.02 } : {}}
                                            whileTap={isOpenable ? { scale: 0.97 } : {}}
                                            className={`relative rounded-2xl p-4 text-left border transition flex flex-col justify-between min-h-[146px] overflow-hidden ${
                                                isPeak ? 'col-span-2 sm:col-span-2 md:col-span-2' : ''
                                            } ${isOpenable ? 'cursor-pointer' : 'cursor-default'}`}
                                            style={
                                                isOpened && claimMeta
                                                    ? {
                                                          background: `linear-gradient(155deg, ${claimMeta.bg}, #0a0f1c)`,
                                                          borderColor: claimMeta.border,
                                                          boxShadow: `0 0 28px -12px ${claimMeta.glow}`,
                                                      }
                                                    : day.state === 'available'
                                                        ? {
                                                              background: isPeak
                                                                  ? 'linear-gradient(145deg, rgba(245,158,11,0.22), rgba(14,165,233,0.18), #0b1120)'
                                                                  : 'linear-gradient(145deg, rgba(56,189,248,0.22), rgba(139,92,246,0.12), #0b1120)',
                                                              borderColor: isPeak ? '#FBBF24' : '#38BDF8',
                                                              boxShadow: isPeak
                                                                  ? '0 0 36px -8px rgba(251,191,36,0.55)'
                                                                  : '0 0 28px -10px rgba(56,189,248,0.55)',
                                                          }
                                                        : day.state === 'recoverable'
                                                            ? {
                                                                  background: 'linear-gradient(145deg, rgba(34,211,238,0.15), #0b1120)',
                                                                  borderColor: '#22D3EE',
                                                              }
                                                            : {
                                                                  backgroundColor: 'rgba(11, 16, 30, 0.72)',
                                                                  borderColor: isPeak ? 'rgba(251,191,36,0.35)' : 'rgba(255,255,255,0.08)',
                                                              }
                                            }
                                        >
                                            {/* Top Tag Row */}
                                            <div className='flex items-center justify-between gap-2 w-full'>
                                                <span className='text-[11px] font-bold text-slate-400'>
                                                    {day.date_utc.slice(5)} UTC
                                                </span>
                                                <div className='flex items-center gap-1'>
                                                    {day.is_surge && (
                                                        <span className='px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'>
                                                            2× Odds
                                                        </span>
                                                    )}
                                                    {isPeak && (
                                                        <span className='px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/25 text-amber-200 border border-amber-400/50 flex items-center gap-1'>
                                                            <Sparkles className='w-2.5 h-2.5' /> 5× Mythic Odds
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Center Day Number / Result */}
                                            <div className='my-2'>
                                                {isOpened && day.claim && claimMeta ? (
                                                    <>
                                                        <div className='text-[10px] font-black uppercase tracking-wider' style={{ color: claimMeta.text }}>
                                                            Day {day.day} • {claimMeta.label}
                                                        </div>
                                                        <div className='text-sm sm:text-base font-black text-white mt-0.5 leading-snug'>
                                                            {day.claim.final_bolts > 0
                                                                ? `+${Math.round(day.claim.final_bolts).toLocaleString()} BOLTs`
                                                                : day.claim.prize_label}
                                                        </div>
                                                        {day.claim.is_recovery && (
                                                            <div className='text-[10px] font-bold text-cyan-300 mt-0.5'>Recovered</div>
                                                        )}
                                                    </>
                                                ) : (
                                                    <div className='flex items-baseline gap-2'>
                                                        <span
                                                            className={`text-3xl font-black tracking-tight ${
                                                                isPeak
                                                                    ? 'bg-gradient-to-r from-amber-200 to-yellow-400 bg-clip-text text-transparent'
                                                                    : day.state === 'available'
                                                                        ? 'text-white'
                                                                        : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {day.day}
                                                        </span>
                                                        {isPeak && (
                                                            <span className='text-xs font-extrabold text-amber-200/90'>
                                                                NYE Finale Vault
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Bottom Status Row */}
                                            <div className='flex items-center justify-between w-full text-[11px] font-bold'>
                                                {isOpened ? (
                                                    <span className='text-emerald-300 inline-flex items-center gap-1'>
                                                        <CheckCircle2 className='w-3.5 h-3.5' /> Opened
                                                    </span>
                                                ) : day.state === 'available' ? (
                                                    <span className='text-sky-200 inline-flex items-center gap-1 animate-pulse'>
                                                        <Sparkles className='w-3.5 h-3.5' />
                                                        {openingDay === day.day ? 'Opening...' : 'Tap to Open Vault'}
                                                    </span>
                                                ) : day.state === 'requires_discord' ? (
                                                    <span className='text-cyan-300'>Link Discord to Open</span>
                                                ) : day.state === 'recoverable' ? (
                                                    <span className='text-cyan-200 inline-flex items-center gap-1'>
                                                        <RotateCcw className='w-3.5 h-3.5' /> Recover (1 left)
                                                    </span>
                                                ) : day.state === 'missed' ? (
                                                    <span className='text-slate-500 inline-flex items-center gap-1'>
                                                        <AlertCircle className='w-3.5 h-3.5' /> Missed
                                                    </span>
                                                ) : (
                                                    <span className='text-slate-500 inline-flex items-center gap-1'>
                                                        <Lock className='w-3.5 h-3.5' /> Locked
                                                    </span>
                                                )}

                                                {day.has_badge_bonus && !isOpened && (
                                                    <span className='inline-flex items-center gap-1 text-[10px] text-amber-300'>
                                                        <Award className='w-3 h-3' /> +2027 Badge
                                                    </span>
                                                )}
                                            </div>
                                        </motion.button>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Booster Perks Callout Strip */}
                <div
                    className={`rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                        isHyper
                            ? 'bg-gradient-to-r from-cyan-950/70 via-[#0c1628] to-amber-950/40 border-cyan-400/45'
                            : isOver
                                ? 'bg-gradient-to-r from-amber-950/50 to-[#0b1120] border-amber-400/40'
                                : 'bg-[#0b101d] border-white/10'
                    }`}
                >
                    <div className='flex items-center gap-3.5'>
                        <div className='w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-300/35 flex items-center justify-center text-sky-200 shrink-0'>
                            <Flame className='w-5 h-5' />
                        </div>
                        <div>
                            <div className='text-sm font-black text-white'>
                                {isHyper
                                    ? 'HYPERCHARGE ENABLED — 1.5× BOLTs + 1 Missed-Day Recovery'
                                    : isOver
                                        ? 'OVERDRIVE ENABLED — 1.25× BOLTs on Vault Drops'
                                        : 'Boost Our Discord for Event Multipliers'}
                            </div>
                            <p className='text-xs text-slate-300 mt-0.5'>
                                1 active boost gives <strong className='text-amber-300'>1.25× BOLTs</strong>. 2 active boosts give{' '}
                                <strong className='text-cyan-300'>1.5× BOLTs</strong> and unlock{' '}
                                <strong className='text-white'>1 missed-day recovery</strong> (until Jan 3, 2027). Item drops &amp; the 8k Mythic cap stay 1×.
                            </p>
                        </div>
                    </div>
                    {status && status.recoveries_used >= status.max_recoveries && isHyper && (
                        <span className='px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] font-bold text-slate-300 shrink-0'>
                            Recovery Used ({status.recoveries_used}/{status.max_recoveries})
                        </span>
                    )}
                </div>

                {/* Live Public Odds & Loot Table Drawer */}
                {status && (
                    <div className='rounded-2xl bg-[#0b101d] border border-white/10 overflow-hidden'>
                        <button
                            onClick={() => setOddsOpen(o => !o)}
                            className='w-full px-6 py-4 flex items-center justify-between text-left cursor-pointer hover:bg-white/[0.02] transition'
                        >
                            <div>
                                <h2 className='text-sm font-black text-white'>Loot Table &amp; Exact Drop Rates</h2>
                                <p className='text-[11px] text-slate-400 mt-0.5'>
                                    No guaranteed rarity floors — pure CSPRNG math with chance bumps on Days 3, 6 &amp; 11.
                                </p>
                            </div>
                            {oddsOpen ? <ChevronUp className='w-4 h-4 text-slate-400' /> : <ChevronDown className='w-4 h-4 text-slate-400' />}
                        </button>

                        {oddsOpen && (
                            <div className='px-6 pb-6 space-y-5 border-t border-white/10 pt-5'>
                                {/* Odds Table */}
                                <div className='overflow-x-auto'>
                                    <table className='w-full text-xs text-left'>
                                        <thead>
                                            <tr className='border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider'>
                                                <th className='py-2 pr-4'>Day Tier</th>
                                                {(['common', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => (
                                                    <th key={r} className='py-2 px-3' style={{ color: RARITY_META[r].text }}>
                                                        {RARITY_META[r].label}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className='divide-y divide-white/5 font-bold tabular-nums'>
                                            {(['standard', 'surge', 'peak'] as const).map(pk => {
                                                const prof = status.odds_profiles[pk]
                                                if (!prof) return null
                                                return (
                                                    <tr key={pk}>
                                                        <td className='py-2.5 pr-4 text-white'>{prof.label}</td>
                                                        {(['common', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => (
                                                            <td key={r} className='py-2.5 px-3 text-slate-200'>
                                                                {((prof.weights_bps[r] ?? 0) / 100).toFixed(2)}%
                                                            </td>
                                                        ))}
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Possible Drops Grid */}
                                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3'>
                                    {(['common', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => {
                                        const meta = RARITY_META[r]
                                        const pool = status.loot_pool[r] || []
                                        return (
                                            <div
                                                key={r}
                                                className='rounded-xl border p-3.5 bg-black/30'
                                                style={{ borderColor: meta.border }}
                                            >
                                                <div className='text-[10px] font-black uppercase tracking-widest mb-2' style={{ color: meta.text }}>
                                                    {meta.label}
                                                </div>
                                                <ul className='space-y-1 text-[11px] text-slate-200 font-medium'>
                                                    {pool.map(item => (
                                                        <li key={item.key}>• {item.label}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )
                                    })}
                                </div>

                                <div className='text-[11px] text-slate-400'>
                                    Vaults unlock daily at <strong className='text-slate-200'>00:00 UTC</strong>.
                                    {status.day_11_badge_guaranteed && (
                                        <> Opening the Day 11 vault also awards the exclusive <strong className='text-amber-300'>2027 Pioneer</strong> badge alongside your pure-RNG drop.</>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Root Admin Test Mode & Preview Unboxing Controls */}
                {status?.is_admin && (
                    <div className='rounded-2xl bg-amber-950/20 border border-amber-500/35 p-4 space-y-3'>
                        <div className='flex flex-wrap items-center justify-between gap-3'>
                            <div className='flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-amber-300'>
                                <Wrench className='w-3.5 h-3.5' /> Admin Test Mode (Zero DB Writes)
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
                                    {adminTestMode ? 'Test Mode: ON (All 11 Vaults Openable)' : 'Test Mode: OFF'}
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
                                                {n === 0 ? '0B (1×)' : n === 1 ? '1B (1.25×)' : '2B (1.5×)'}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className='flex flex-wrap items-center gap-2'>
                            <span className='text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1'>
                                Test Day 11 Unboxing:
                            </span>
                            <button
                                onClick={() => handleAdminPreview('random', 11)}
                                className='px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border border-white/25 bg-white/10 text-white cursor-pointer transition hover:scale-105 active:scale-95'
                            >
                                Random RNG
                            </button>
                            {(['common', 'rare', 'epic', 'legendary', 'mythic'] as RewardRarity[]).map(r => (
                                <button
                                    key={r}
                                    onClick={() => handleAdminPreview(r, 11)}
                                    className='px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase tracking-wider border cursor-pointer transition hover:scale-105 active:scale-95'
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
                                    onClick={() => handleAdminPreview(btn.rarity, 11, btn.type)}
                                    className='px-2.5 py-1 rounded-lg text-[11px] font-bold border border-sky-400/35 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 cursor-pointer transition'
                                >
                                    {btn.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            <VaultUnboxingModal
                open={unboxOpen}
                dayNumber={unboxDay}
                result={unboxResult}
                servers={ownedServers}
                boltsCardStyle={boltsCardStyle}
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
