import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Snowflake, ArrowRight, Flame, Clock } from 'lucide-react'
import http from '@/api/http'
import { usePageVisibility } from '@/util/usePageVisibility'
import { formatCountdown, WheelStatusResponse, AdventStatusResponse } from './types'

export const DashboardRewardsStrip: React.FC = () => {
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideWheel = isHiddenFromCurrentUser('rewards')
    const hideEvent = isHiddenFromCurrentUser('event_2027')
    const [wheel, setWheel] = useState<WheelStatusResponse | null>(null)
    const [advent, setAdvent] = useState<AdventStatusResponse | null>(null)
    const [wheelSec, setWheelSec] = useState(0)

    useEffect(() => {
        if (hideWheel && hideEvent) return
        let mounted = true
        const wheelReq = hideWheel ? Promise.resolve(null) : http.get('/api/client/rewards/wheel/status')
        const adventReq = hideEvent ? Promise.resolve(null) : http.get('/api/client/events/2027/status')
        Promise.allSettled([wheelReq, adventReq]).then(([wRes, aRes]) => {
            if (!mounted) return
            if (wRes.status === 'fulfilled' && wRes.value?.data?.data) {
                const wd: WheelStatusResponse = wRes.value.data.data
                setWheel(wd)
                setWheelSec(Math.max(0, Number(wd.cooldown?.seconds_remaining ?? 0)))
            }
            if (aRes.status === 'fulfilled' && aRes.value?.data?.data) {
                setAdvent(aRes.value.data.data)
            }
        })
        return () => {
            mounted = false
        }
    }, [hideWheel, hideEvent])

    useEffect(() => {
        if (wheelSec <= 0) return
        const id = window.setInterval(() => setWheelSec(s => Math.max(0, s - 1)), 1000)
        return () => window.clearInterval(id)
    }, [wheelSec])

    if (hideWheel && hideEvent) {
        return null
    }

    const spinReady = Boolean(wheel && wheel.booster?.discord_linked && (wheel.cooldown?.can_spin || wheelSec === 0))
    const openableDay = advent?.days?.find(d => d.state === 'available' || d.state === 'recoverable')
    const gridCols = !hideWheel && !hideEvent ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'

    return (
        <div className={`grid ${gridCols} gap-4 mb-6 font-sans`}>
            {/* Daily Wheel CTA Card */}
            {!hideWheel && (
            <Link
                to='/rewards'
                className='group relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-[#120e1f] via-[#0b0f1b] to-[#1a1308] p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-amber-400/60 transition-[border-color,box-shadow] duration-200 shadow-[0_14px_36px_rgba(0,0,0,0.45)]'
            >
                <div className='pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-amber-500/[0.15] blur-2xl' />
                <div className='relative z-10 flex items-center gap-3.5 min-w-0'>
                    <div className='w-11 h-11 rounded-xl bg-amber-500/[0.15] border border-amber-400/40 flex items-center justify-center text-[#F5D07A] shrink-0 group-hover:scale-105 transition-transform duration-200'>
                        <Sparkles className='w-5 h-5' />
                    </div>
                    <div className='min-w-0'>
                        <div className='flex items-center gap-2 flex-wrap'>
                            <span className='text-sm font-black text-white tracking-tight'>Daily Wheelspin</span>
                            {spinReady && (
                                <span className='px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/[0.15] text-emerald-300 border border-emerald-400/40 inline-flex items-center gap-1'>
                                    <span className='w-1.5 h-1.5 rounded-full bg-emerald-400' />
                                    Spin Ready
                                </span>
                            )}
                            {wheel && (wheel.booster?.effective_boosts ?? 0) > 0 && (
                                <span className='px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-cyan-500/[0.15] text-cyan-200 border border-cyan-400/[0.35] inline-flex items-center gap-1'>
                                    <Flame className='w-2.5 h-2.5' /> {wheel.booster.cooldown_hours}h
                                </span>
                            )}
                        </div>
                        <div className='text-xs text-slate-300 mt-0.5 flex items-center gap-1.5'>
                            {wheel && !spinReady && wheelSec > 0 ? (
                                <>
                                    <Clock className='w-3 h-3 text-[#F5D07A]' />
                                    <span className='tabular-nums'>Next spin in {formatCountdown(wheelSec)}</span>
                                </>
                            ) : (
                                <span>Win up to 8,000 BOLTs, 2× Tokens &amp; Perks</span>
                            )}
                        </div>
                    </div>
                </div>
                <ArrowRight className='relative z-10 w-4 h-4 text-[#F5D07A] shrink-0 group-hover:translate-x-1 transition-transform duration-200' />
            </Link>
            )}

            {/* 11 Days to 2027 Event CTA Card */}
            {!hideEvent && (
            <Link
                to='/events/2027'
                className='group relative overflow-hidden rounded-2xl border border-sky-400/30 bg-gradient-to-r from-[#0a1426] via-[#0b1120] to-[#111c33] p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-sky-300/[0.65] transition-[border-color,box-shadow] duration-200 shadow-[0_14px_36px_rgba(0,0,0,0.45)]'
            >
                <div className='pointer-events-none absolute -right-10 -top-10 w-40 h-40 rounded-full bg-sky-400/[0.15] blur-2xl' />
                <div className='relative z-10 flex items-center gap-3.5 min-w-0'>
                    <div className='w-11 h-11 rounded-xl bg-sky-500/[0.15] border border-sky-300/40 flex items-center justify-center text-sky-200 shrink-0 group-hover:scale-105 transition-transform duration-200'>
                        <Snowflake className='w-5 h-5' />
                    </div>
                    <div className='min-w-0'>
                        <div className='flex items-center gap-2 flex-wrap'>
                            <span className='text-sm font-black text-white tracking-tight'>11 Days to 2027</span>
                            {openableDay ? (
                                <span className='px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-sky-400/20 text-sky-100 border border-sky-300/[0.45] inline-flex items-center gap-1'>
                                    <span className='w-1.5 h-1.5 rounded-full bg-sky-300' />
                                    Day {openableDay.day} Open
                                </span>
                            ) : (
                                <span className='px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/[0.15] text-amber-200 border border-amber-400/[0.35]'>
                                    Dec 21–31
                                </span>
                            )}
                        </div>
                        <div className='text-xs text-sky-100/75 mt-0.5'>
                            {advent
                                ? `${advent.opened_count}/${advent.total_days} vaults opened · Up to 8,000 BOLTs & 2027 Badge`
                                : 'Open daily frosted vaults for random rare drops'}
                        </div>
                    </div>
                </div>
                <ArrowRight className='relative z-10 w-4 h-4 text-sky-300 shrink-0 group-hover:translate-x-1 transition-transform duration-200' />
            </Link>
            )}
        </div>
    )
}

export default DashboardRewardsStrip
