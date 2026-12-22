import React, { useEffect, useState } from 'react'
import {
    SparklesIcon,
    StopCircleIcon,
    UsersIcon,
    ClockIcon,
    ArrowPathIcon,
    CheckCircleIcon,
} from '@heroicons/react/24/outline'
import DiscordBoostIcon from '@/components/elements/DiscordBoostIcon'
import http from '@/api/http'

interface Event2XData {
    id: number
    title: string
    description: string | null
    reward_type: 'invites' | 'boosts' | 'both'
    bonus_cap_per_user: number
    goal_members: number | null
    goal_boosts: number | null
    duration_hours: number | null
    starts_at: string
    ends_at: string | null
    initial_member_count: number
    initial_boost_count: number
    current_member_count: number
    current_boost_count: number
    status: 'active' | 'completed' | 'cancelled'
    end_reason: string | null
    discord_event_id: string | null
    total_bonus_invites_awarded: number
    total_bonus_boosts_awarded: number
}

export const Admin2xEventCard: React.FC = () => {
    const [event, setEvent] = useState<Event2XData | null>(null)
    const [isActive, setIsActive] = useState<boolean>(false)
    const [totalUsers, setTotalUsers] = useState<number>(0)
    const [loading, setLoading] = useState<boolean>(true)
    const [stopping, setStopping] = useState<boolean>(false)
    const [confirmStop, setConfirmStop] = useState<boolean>(false)

    const fetchStatus = async () => {
        try {
            const res = await http.get('/api/admin/settings/2x-event')
            if (res.data?.success && res.data?.data) {
                setEvent(res.data.data.active_event)
                setIsActive(res.data.data.is_active)
                setTotalUsers(res.data.data.total_bonus_users || 0)
            }
        } catch (err) {
            console.error('Failed to load 2X event settings:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStatus()
        const timer = setInterval(fetchStatus, 30000)
        return () => clearInterval(timer)
    }, [])

    const handleStopEvent = async () => {
        setStopping(true)
        try {
            await http.post('/api/admin/settings/2x-event/stop')
            await fetchStatus()
            setConfirmStop(false)
        } catch (err) {
            console.error('Failed to stop 2X event:', err)
        } finally {
            setStopping(false)
        }
    }

    const calcPercent = (current: number, target: number | null) => {
        if (!target || target <= 0) return 0
        return Math.min(100, Math.max(0, Math.round((current / target) * 100)))
    }

    return (
        <div className='col-span-12 bg-neutral-900/70 border border-white/10 rounded-2xl p-6 shadow-xl shadow-purple-950/20 backdrop-blur-xl hover:border-white/20 transition-all font-sans relative overflow-hidden'>
            {/* Ambient background glow */}
            <div className={`absolute -top-24 -right-24 w-80 h-80 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${isActive ? 'bg-purple-600/[0.15]' : 'bg-blue-600/5'}`} />

            <div className='relative z-10'>
                {/* Header */}
                <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-4'>
                    <div className='flex items-center gap-3.5'>
                        <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 shadow-inner ${isActive ? 'bg-purple-500/[0.15] border-purple-500/30 text-purple-400' : 'bg-gray-800/40 border-gray-700/40 text-gray-400'}`}>
                            <SparklesIcon className='w-6 h-6 animate-pulse' />
                        </div>
                        <div>
                            <div className='flex items-center gap-2.5'>
                                <h2 className='text-lg font-bold text-white tracking-tight'>
                                    2X Multiplier Event Center
                                </h2>
                                {isActive ? (
                                    <span className='inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/[0.15] text-emerald-400 border border-emerald-500/30'>
                                        <span className='w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping' />
                                        LIVE NOW
                                    </span>
                                ) : (
                                    <span className='inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-800 text-gray-400 border border-gray-700'>
                                        INACTIVE
                                    </span>
                                )}
                            </div>
                            <p className='text-xs text-gray-400 mt-0.5'>
                                Live telemetry and executive controls for Discord CEO 2X promotional campaigns.
                            </p>
                        </div>
                    </div>

                    <div className='flex items-center gap-2'>
                        <button
                            type='button'
                            onClick={fetchStatus}
                            disabled={loading}
                            className='p-2 rounded-xl bg-gray-800/60 hover:bg-gray-700/60 text-gray-300 border border-gray-700/60 transition cursor-pointer flex items-center justify-center'
                            title='Refresh telemetry'
                        >
                            <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>

                        {isActive && !confirmStop && (
                            <button
                                type='button'
                                onClick={() => setConfirmStop(true)}
                                className='px-4 py-2 bg-rose-500/[0.15] hover:bg-rose-500/25 text-rose-300 font-bold text-xs rounded-xl border border-rose-500/30 transition cursor-pointer flex items-center gap-1.5 shrink-0'
                            >
                                <StopCircleIcon className='w-4 h-4' />
                                Stop Event
                            </button>
                        )}

                        {isActive && confirmStop && (
                            <div className='flex items-center gap-2'>
                                <button
                                    type='button'
                                    onClick={handleStopEvent}
                                    disabled={stopping}
                                    className='px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-md'
                                >
                                    {stopping ? 'Stopping...' : 'Confirm Stop'}
                                </button>
                                <button
                                    type='button'
                                    onClick={() => setConfirmStop(false)}
                                    className='px-2.5 py-1.5 bg-gray-800 text-gray-300 hover:text-white text-xs rounded-lg'
                                >
                                    Cancel
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Event Content */}
                {isActive && event ? (
                    <div className='mt-6 grid grid-cols-12 gap-5'>
                        {/* Event Details Card */}
                        <div className='col-span-12 lg:col-span-6 bg-purple-950/20 border border-purple-500/20 rounded-xl p-4'>
                            <p className='text-[10px] font-black uppercase tracking-wider text-purple-400'>Active Campaign</p>
                            <h3 className='text-base font-extrabold text-white mt-1'>{event.title}</h3>
                            {event.description && (
                                <p className='text-xs text-gray-300 mt-1 leading-relaxed'>{event.description}</p>
                            )}

                            <div className='mt-4 flex flex-wrap gap-2 text-xs'>
                                <span className='px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-gray-200'>
                                    Multiplier: <strong className='text-purple-300 uppercase'>{event.reward_type}</strong>
                                </span>
                                <span className='px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-gray-200'>
                                    Per-User Cap: <strong className='text-purple-300'>{event.bonus_cap_per_user} doubled</strong>
                                </span>
                                {event.discord_event_id && (
                                    <span className='px-2.5 py-1 bg-white/5 border border-white/10 rounded-lg text-emerald-300 font-mono'>
                                        Discord Calendar Event: #{event.discord_event_id}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Telemetry Stats */}
                        <div className='col-span-12 lg:col-span-6 grid grid-cols-3 gap-3'>
                            <div className='bg-neutral-800/40 border border-white/5 rounded-xl p-3 flex flex-col justify-between'>
                                <span className='text-[10px] font-bold text-gray-400 uppercase'>Bonus Invites</span>
                                <p className='text-2xl font-black text-white mt-1 font-mono'>
                                    {event.total_bonus_invites_awarded.toLocaleString()}
                                </p>
                                <span className='text-[10px] text-purple-400 font-medium'>Awarded to users</span>
                            </div>

                            <div className='bg-neutral-800/40 border border-white/5 rounded-xl p-3 flex flex-col justify-between'>
                                <span className='text-[10px] font-bold text-gray-400 uppercase'>Bonus Boosts</span>
                                <p className='text-2xl font-black text-white mt-1 font-mono'>
                                    {event.total_bonus_boosts_awarded.toLocaleString()}
                                </p>
                                <span className='text-[10px] text-purple-400 font-medium'>Awarded to boosters</span>
                            </div>

                            <div className='bg-neutral-800/40 border border-white/5 rounded-xl p-3 flex flex-col justify-between'>
                                <span className='text-[10px] font-bold text-gray-400 uppercase'>Claimants</span>
                                <p className='text-2xl font-black text-white mt-1 font-mono'>
                                    {totalUsers.toLocaleString()}
                                </p>
                                <span className='text-[10px] text-purple-400 font-medium'>Earning members</span>
                            </div>
                        </div>

                        {/* Progress Towards Completion Goals */}
                        <div className='col-span-12 pt-2 grid grid-cols-1 md:grid-cols-2 gap-4'>
                            {/* Member Goal Bar */}
                            {event.goal_members ? (
                                <div className='bg-neutral-800/30 border border-white/5 rounded-xl p-3.5'>
                                    <div className='flex items-center justify-between text-xs mb-1.5'>
                                        <span className='font-bold text-gray-300 flex items-center gap-1.5'>
                                            <UsersIcon className='w-4 h-4 text-blue-400' />
                                            Member Count Goal
                                        </span>
                                        <span className='font-mono font-extrabold text-blue-400'>
                                            {event.current_member_count.toLocaleString()} / {event.goal_members.toLocaleString()} ({calcPercent(event.current_member_count, event.goal_members)}%)
                                        </span>
                                    </div>
                                    <div className='w-full bg-gray-800 rounded-full h-2 overflow-hidden'>
                                        <div
                                            className='bg-gradient-to-r from-blue-500 to-indigo-500 h-2 rounded-full transition-all duration-500'
                                            style={{ width: `${calcPercent(event.current_member_count, event.goal_members)}%` }}
                                        />
                                    </div>
                                    <p className='text-[10px] text-gray-400 mt-1.5'>
                                        Event automatically concludes when server member count hits {event.goal_members.toLocaleString()}.
                                    </p>
                                </div>
                            ) : null}

                            {/* Boost Goal Bar */}
                            {event.goal_boosts ? (
                                <div className='bg-neutral-800/30 border border-white/5 rounded-xl p-3.5'>
                                    <div className='flex items-center justify-between text-xs mb-1.5'>
                                        <span className='font-bold text-gray-300 flex items-center gap-1.5'>
                                            <DiscordBoostIcon className='w-4 h-4 text-pink-400' />
                                            Server Boost Goal
                                        </span>
                                        <span className='font-mono font-extrabold text-pink-400'>
                                            {event.current_boost_count} / {event.goal_boosts} ({calcPercent(event.current_boost_count, event.goal_boosts)}%)
                                        </span>
                                    </div>
                                    <div className='w-full bg-gray-800 rounded-full h-2 overflow-hidden'>
                                        <div
                                            className='bg-gradient-to-r from-pink-500 to-purple-500 h-2 rounded-full transition-all duration-500'
                                            style={{ width: `${calcPercent(event.current_boost_count, event.goal_boosts)}%` }}
                                        />
                                    </div>
                                    <p className='text-[10px] text-gray-400 mt-1.5'>
                                        Event automatically concludes when server boost count reaches {event.goal_boosts}.
                                    </p>
                                </div>
                            ) : null}
                        </div>
                    </div>
                ) : (
                    <div className='mt-6 py-6 text-center bg-neutral-950/40 border border-dashed border-gray-800 rounded-xl'>
                        <ClockIcon className='w-8 h-8 text-gray-600 mx-auto mb-2' />
                        <h4 className='text-sm font-bold text-gray-300'>No 2X Multiplier Event Currently Active</h4>
                        <p className='text-xs text-gray-500 mt-1 max-w-md mx-auto'>
                            The CEO can launch a new 2X event at any time by running the interactive <code className='px-1.5 py-0.5 bg-gray-800 text-purple-300 rounded font-mono text-[11px]'>/2x</code> slash command in Discord.
                        </p>
                        {event && (
                            <div className='mt-4 pt-3 border-t border-gray-800/60 inline-flex items-center gap-2 text-xs text-gray-400'>
                                <CheckCircleIcon className='w-4 h-4 text-emerald-400' />
                                <span>Previous campaign: <strong>{event.title}</strong> (Concluded: {event.end_reason || 'Finished'})</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}

export default Admin2xEventCard
