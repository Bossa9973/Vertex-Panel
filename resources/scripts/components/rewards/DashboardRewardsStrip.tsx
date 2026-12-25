import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Snowflake, ArrowRight, Flame, Clock } from 'lucide-react'
import http from '@/api/http'
import { usePageVisibility } from '@/util/usePageVisibility'
import { formatCountdown, WheelStatusResponse, AdventStatusResponse } from './types'

function formatShortUtcRange(startIso?: string, endIso?: string): string {
    if (!startIso || !endIso) return 'Dec 25–31'
    const startMs = Date.parse(startIso)
    const endMs = Date.parse(endIso)
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 'Dec 25–31'
    const start = new Date(startMs)
    const end = new Date(endMs)
    const monthFmt = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
    const startMonth = monthFmt.format(start)
    const endMonth = monthFmt.format(end)
    if (startMonth === endMonth) {
        return `${startMonth} ${start.getUTCDate()}–${end.getUTCDate()}`
    }
    return `${startMonth} ${start.getUTCDate()}–${endMonth} ${end.getUTCDate()}`
}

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
                    className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.015] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm hover:border-white/20 hover:-translate-y-[2px] motion-reduce:hover:translate-y-0 p-4 sm:p-5 flex items-center justify-between gap-4 transition-[transform,border-color] duration-150 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black/40'
                >
                    <div className='relative z-10 flex items-center gap-3.5 min-w-0'>
                        <div className='w-11 h-11 rounded-xl bg-neutral-950/60 border border-white/10 flex items-center justify-center text-blue-400 shrink-0'>
                            <Sparkles className='w-5 h-5' aria-hidden='true' />
                        </div>
                        <div className='min-w-0'>
                            <div className='flex items-center gap-2 flex-wrap'>
                                <span className='text-sm font-semibold text-foreground tracking-tight'>Daily Wheel</span>
                                {spinReady && (
                                    <span className='px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-blue-500/[0.15] text-blue-300 border border-blue-500/30 inline-flex items-center gap-1'>
                                        <span className='w-1.5 h-1.5 rounded-full bg-blue-400' />
                                        Spin Ready
                                    </span>
                                )}
                                {wheel && (wheel.booster?.effective_boosts ?? 0) > 0 && (
                                    <span className='px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-neutral-950/60 text-accent-700 border border-white/10 inline-flex items-center gap-1 tabular-nums'>
                                        <Flame className='w-3 h-3 text-blue-400' aria-hidden='true' /> {wheel.booster.cooldown_hours}h
                                    </span>
                                )}
                            </div>
                            <div className='text-xs text-accent-600 mt-0.5 flex items-center gap-1.5'>
                                {wheel && !spinReady && wheelSec > 0 ? (
                                    <>
                                        <Clock className='w-3.5 h-3.5 text-blue-400 shrink-0' aria-hidden='true' />
                                        <span className='tabular-nums'>Next spin in {formatCountdown(wheelSec)}</span>
                                    </>
                                ) : (
                                    <span>Win up to 8,000 BOLTs, 2&times; Tokens &amp; VPS perks</span>
                                )}
                            </div>
                        </div>
                    </div>
                    <ArrowRight
                        className='relative z-10 w-4 h-4 text-accent-600 group-hover:text-blue-400 group-hover:translate-x-0.5 shrink-0 transition-all duration-200'
                        aria-hidden='true'
                    />
                </Link>
            )}

            {/* Countdown to 2027 Event CTA Card */}
            {!hideEvent && (
                <Link
                    to='/events/2027'
                    className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.015] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm hover:border-white/20 hover:-translate-y-[2px] motion-reduce:hover:translate-y-0 p-4 sm:p-5 flex items-center justify-between gap-4 transition-[transform,border-color] duration-150 motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black/40'
                >
                    <div className='relative z-10 flex items-center gap-3.5 min-w-0'>
                        <div className='w-11 h-11 rounded-xl bg-neutral-950/60 border border-white/10 flex items-center justify-center text-blue-400 shrink-0'>
                            <Snowflake className='w-5 h-5' aria-hidden='true' />
                        </div>
                        <div className='min-w-0'>
                            <div className='flex items-center gap-2 flex-wrap'>
                                <span className='text-sm font-semibold text-foreground tracking-tight'>
                                    {advent?.title || 'Countdown to 2027'}
                                </span>
                                {openableDay ? (
                                    <span className='px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-blue-500/[0.15] text-blue-300 border border-blue-500/30 inline-flex items-center gap-1'>
                                        <span className='w-1.5 h-1.5 rounded-full bg-blue-400' />
                                        Day {openableDay.day} Open
                                    </span>
                                ) : (
                                    <span className='px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-neutral-950/60 text-accent-600 border border-white/10'>
                                        {formatShortUtcRange(advent?.start_at, advent?.end_at)}
                                    </span>
                                )}
                            </div>
                            <div className='text-xs text-accent-600 mt-0.5 tabular-nums'>
                                {advent
                                    ? `${advent.opened_count}/${advent.total_days} vaults opened · Up to 8,000 BOLTs & 2027 Badge`
                                    : 'Open daily vaults for random drops & exclusive badges'}
                            </div>
                        </div>
                    </div>
                    <ArrowRight
                        className='relative z-10 w-4 h-4 text-accent-600 group-hover:text-blue-400 group-hover:translate-x-0.5 shrink-0 transition-all duration-200'
                        aria-hidden='true'
                    />
                </Link>
            )}
        </div>
    )
}

export default DashboardRewardsStrip
