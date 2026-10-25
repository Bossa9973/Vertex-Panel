import React, { useState, useEffect } from 'react'
import http from '@/api/http'
import useNotify from '@/util/useNotify'
import {
    ArrowPathIcon,
    ShieldExclamationIcon,
    TrashIcon,
    ArrowUturnLeftIcon,
    ClockIcon,
    UserMinusIcon,
    ExclamationTriangleIcon,
    CheckBadgeIcon,
    InformationCircleIcon,
} from '@heroicons/react/24/outline'

export interface BoosterAbuseMonitorItem {
    id: number
    user_id: number
    username: string
    discord_id: string
    status: string
    is_left_server: boolean
    is_booster_blacklisted: boolean
    boost_removed_at: string | null
    freeze_due_at: string | null
    freeze_seconds_left: number | null
    wipe_due_at: string | null
    wipe_seconds_left: number | null
    frozen_at: string | null
}

export interface StaffQueueMonitorItem {
    id: number
    ticket_channel_id: string
    ticket_number: number | null
    user_discord_id: string
    user_username: string | null
    category: string
    status: string
    claimed_by_discord_id: string | null
    claimed_at: string | null
    response_age_sec: number | null
    hoarding_sec_left: number | null
}

interface AbuseMonitorTabProps {
    refreshTrigger: number
    onRefresh: () => void
}

export const AbuseMonitorTab: React.FC<AbuseMonitorTabProps> = ({ refreshTrigger, onRefresh }) => {
    const notify = useNotify()
    const [boosters, setBoosters] = useState<BoosterAbuseMonitorItem[]>([])
    const [staffQueue, setStaffQueue] = useState<StaffQueueMonitorItem[]>([])
    const [loading, setLoading] = useState(true)
    const [actionLoading, setActionLoading] = useState<string | null>(null)

    const fetchMonitoring = async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/admin/support-hub/monitoring')
            if (res.data?.ok) {
                setBoosters(res.data.monitoring?.booster_abuse || [])
                setStaffQueue(res.data.monitoring?.staff_queue || [])
            }
        } catch (err) {
            console.error('Failed to load abuse monitoring:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchMonitoring()
    }, [refreshTrigger])

    const formatSeconds = (sec: number | null) => {
        if (sec === null || sec === undefined) return 'N/A'
        if (sec <= 0) return '00:00:00 (EXPIRED)'
        const h = Math.floor(sec / 3600)
        const m = Math.floor((sec % 3600) / 60)
        const s = sec % 60
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    }

    const handleAction = async (action: string, targetId: any, confirmMsg: string) => {
        if (!confirm(confirmMsg)) return
        const key = `${action}-${targetId}`
        setActionLoading(key)
        try {
            const res = await http.post('/api/admin/support-hub/actions', {
                action,
                target_id: targetId,
            })
            if (res.data?.ok) {
                notify({ title: 'Success', message: res.data.message || 'Action executed successfully.', color: 'green' })
                fetchMonitoring()
                onRefresh()
            } else {
                notify({ title: 'Failed', message: res.data?.error || 'Action failed.', color: 'red' })
            }
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.error || err.message, color: 'red' })
        } finally {
            setActionLoading(null)
        }
    }

    return (
        <div className='space-y-6'>
            {/* System Policy Shield Banner */}
            <div className='grid grid-cols-1 md:grid-cols-3 gap-3.5'>
                <div className='bg-[#111625] p-4 rounded-xl border border-gray-800 flex items-start gap-3'>
                    <div className='p-2 bg-amber-500/10 text-amber-400 rounded-lg shrink-0 border border-amber-500/20'>
                        <ClockIcon className='w-5 h-5' />
                    </div>
                    <div>
                        <h4 className='text-xs font-semibold text-white uppercase tracking-wider'>Booster 48h 2-Stage Wipe</h4>
                        <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                            Stage 1: 24h grace upon unboost. Stage 2: Proxmox VM freeze. After 24h in frozen state (48h total), hypervisor VMs and DB records are wiped autonomously.
                        </p>
                    </div>
                </div>

                <div className='bg-[#111625] p-4 rounded-xl border border-gray-800 flex items-start gap-3'>
                    <div className='p-2 bg-blue-500/10 text-blue-400 rounded-lg shrink-0 border border-blue-500/20'>
                        <ShieldExclamationIcon className='w-5 h-5' />
                    </div>
                    <div>
                        <h4 className='text-xs font-semibold text-white uppercase tracking-wider'>Staff Anti-Hoarding</h4>
                        <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                            Staff must respond within 10 minutes of claiming. Failure auto-releases the ticket back to queue and locks the staff member in a 1-hour claim timeout.
                        </p>
                    </div>
                </div>

                <div className='bg-[#111625] p-4 rounded-xl border border-gray-800 flex items-start gap-3'>
                    <div className='p-2 bg-emerald-500/10 text-emerald-400 rounded-lg shrink-0 border border-emerald-500/20'>
                        <CheckBadgeIcon className='w-5 h-5' />
                    </div>
                    <div>
                        <h4 className='text-xs font-semibold text-white uppercase tracking-wider'>User Abuse Shield</h4>
                        <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                            Max 1 concurrent ticket per user. 10-minute cooldown on ticket closure. Anti-ping spam protection warns on &gt;3 mentions in 2m and mutes on 5+.
                        </p>
                    </div>
                </div>
            </div>

            {/* Sub-Section 1: Booster Abuse & Proxmox Wiping Monitor */}
            <div className='space-y-3'>
                <div className='flex items-center justify-between'>
                    <div>
                        <h3 className='text-sm font-semibold text-white flex items-center gap-2'>
                            <ExclamationTriangleIcon className='w-4 h-4 text-amber-400' />
                            Booster Abuse & Proxmox Wiping Queue
                            <span className='text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono font-bold'>
                                {boosters.length} active
                            </span>
                        </h3>
                        <p className='text-xs text-gray-400 mt-0.5'>
                            Live countdowns for unboosters scheduled for Proxmox freeze and permanent hypervisor wiping.
                        </p>
                    </div>

                    <button
                        onClick={fetchMonitoring}
                        className='p-1.5 bg-[#111625] hover:bg-gray-800 text-gray-400 hover:text-white rounded-lg border border-gray-800 transition cursor-pointer'
                        title='Refresh'
                    >
                        <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
                    </button>
                </div>

                <div className='overflow-x-auto rounded-xl border border-gray-800 bg-[#0e121e]'>
                    <table className='w-full text-left text-sm border-collapse'>
                        <thead>
                            <tr className='bg-[#111625] text-gray-400 font-semibold text-xs uppercase tracking-wider border-b border-gray-800'>
                                <th className='py-3 px-4'>User</th>
                                <th className='py-3 px-4'>Status</th>
                                <th className='py-3 px-4'>Stage 1 (Freeze Countdown)</th>
                                <th className='py-3 px-4'>Stage 2 (Wipe Countdown)</th>
                                <th className='py-3 px-4'>Server Leave</th>
                                <th className='py-3 px-4 text-right'>Admin Override</th>
                            </tr>
                        </thead>
                        <tbody className='divide-y divide-gray-800/60 text-gray-300'>
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className='py-8 text-center text-gray-500'>
                                        Loading booster queue...
                                    </td>
                                </tr>
                            ) : boosters.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className='py-8 text-center text-gray-500 font-medium'>
                                        No booster abuse records pending freeze or wipe. System healthy.
                                    </td>
                                </tr>
                            ) : (
                                boosters.map((b) => (
                                    <tr key={b.id} className='hover:bg-blue-500/[0.02] transition-colors'>
                                        {/* User */}
                                        <td className='py-3 px-4 whitespace-nowrap'>
                                            <div className='font-semibold text-xs text-white'>
                                                {b.username}
                                            </div>
                                            <div className='text-[11px] text-gray-400 font-mono'>
                                                {b.discord_id}
                                            </div>
                                        </td>

                                        {/* Status */}
                                        <td className='py-3 px-4 whitespace-nowrap'>
                                            <span className={`inline-block px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold uppercase ${
                                                b.status === 'frozen'
                                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                            }`}>
                                                {b.status.replace('_', ' ')}
                                            </span>
                                        </td>

                                        {/* Stage 1 */}
                                        <td className='py-3 px-4 whitespace-nowrap font-mono text-xs'>
                                            {b.freeze_seconds_left !== null ? (
                                                <span className={b.freeze_seconds_left <= 0 ? 'text-rose-400 font-bold' : 'text-amber-300'}>
                                                    {formatSeconds(b.freeze_seconds_left)}
                                                </span>
                                            ) : (
                                                <span className='text-gray-500'>-</span>
                                            )}
                                        </td>

                                        {/* Stage 2 */}
                                        <td className='py-3 px-4 whitespace-nowrap font-mono text-xs'>
                                            {b.wipe_seconds_left !== null ? (
                                                <span className={b.wipe_seconds_left <= 0 ? 'text-rose-400 font-bold animate-pulse' : 'text-rose-300'}>
                                                    {formatSeconds(b.wipe_seconds_left)}
                                                </span>
                                            ) : (
                                                <span className='text-gray-500'>-</span>
                                            )}
                                        </td>

                                        {/* Server Leave */}
                                        <td className='py-3 px-4 whitespace-nowrap'>
                                            {b.is_left_server ? (
                                                <span className='text-xs font-mono text-rose-400 font-semibold'>
                                                    Left Discord
                                                </span>
                                            ) : (
                                                <span className='text-xs font-mono text-gray-500'>In Server</span>
                                            )}
                                        </td>

                                        {/* Admin Actions */}
                                        <td className='py-3 px-4 text-right whitespace-nowrap'>
                                            <div className='flex items-center justify-end gap-1.5'>
                                                <button
                                                    onClick={() => handleAction('forgive_booster', b.id, `Restore booster status for ${b.username}? This will clear all freeze and wipe timers.`)}
                                                    disabled={actionLoading === `forgive_booster-${b.id}`}
                                                    className='inline-flex items-center gap-1 px-2.5 py-1 bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white rounded-md border border-gray-700 text-xs font-medium transition cursor-pointer disabled:opacity-50'
                                                >
                                                    <ArrowUturnLeftIcon className='w-3.5 h-3.5' />
                                                    Forgive
                                                </button>
                                                <button
                                                    onClick={() => handleAction('force_wipe_booster', b.id, `WARNING: Force wipe hypervisor VMs and blacklist ${b.username}? This cannot be undone.`)}
                                                    disabled={actionLoading === `force_wipe_booster-${b.id}`}
                                                    className='inline-flex items-center gap-1 px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500 text-rose-300 hover:text-white rounded-md border border-rose-500/30 text-xs font-medium transition cursor-pointer disabled:opacity-50'
                                                >
                                                    <TrashIcon className='w-3.5 h-3.5' />
                                                    Force Wipe
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Sub-Section 2: Staff Anti-Hoarding & Active Queue Monitor */}
            <div className='space-y-3 pt-2'>
                <div className='flex items-center justify-between'>
                    <div>
                        <h3 className='text-sm font-semibold text-white flex items-center gap-2'>
                            <ClockIcon className='w-4 h-4 text-blue-400' />
                            Staff Queue & Hoarding Watch
                            <span className='text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono font-bold'>
                                {staffQueue.length} claimed/waiting
                            </span>
                        </h3>
                        <p className='text-xs text-gray-400 mt-0.5'>
                            Monitors active tickets claimed by staff to enforce the 10-minute first-response rule.
                        </p>
                    </div>
                </div>

                <div className='overflow-x-auto rounded-xl border border-gray-800 bg-[#0e121e]'>
                    <table className='w-full text-left text-sm border-collapse'>
                        <thead>
                            <tr className='bg-[#111625] text-gray-400 font-semibold text-xs uppercase tracking-wider border-b border-gray-800'>
                                <th className='py-3 px-4'>Ticket</th>
                                <th className='py-3 px-4'>Customer</th>
                                <th className='py-3 px-4'>Claimed By Staff</th>
                                <th className='py-3 px-4'>Claim Age</th>
                                <th className='py-3 px-4'>Hoarding Response Timer</th>
                                <th className='py-3 px-4 text-right'>Action</th>
                            </tr>
                        </thead>
                        <tbody className='divide-y divide-gray-800/60 text-gray-300'>
                            {loading ? (
                                <tr>
                                    <td colSpan={6} className='py-8 text-center text-gray-500'>
                                        Loading queue...
                                    </td>
                                </tr>
                            ) : staffQueue.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className='py-8 text-center text-gray-500 font-medium'>
                                        No tickets currently held in staff queue.
                                    </td>
                                </tr>
                            ) : (
                                staffQueue.map((q) => (
                                    <tr key={q.id} className='hover:bg-blue-500/[0.02] transition-colors'>
                                        <td className='py-3 px-4 whitespace-nowrap font-mono text-xs font-bold text-white'>
                                            #{q.ticket_number ?? q.id} ({q.ticket_channel_id})
                                        </td>
                                        <td className='py-3 px-4 whitespace-nowrap'>
                                            <span className='text-xs text-gray-200'>{q.user_username || 'User'}</span>
                                            <span className='text-[11px] text-gray-500 font-mono block'>{q.user_discord_id}</span>
                                        </td>
                                        <td className='py-3 px-4 whitespace-nowrap font-mono text-xs text-indigo-300'>
                                            {q.claimed_by_discord_id ? `<@${q.claimed_by_discord_id}>` : 'Unassigned'}
                                        </td>
                                        <td className='py-3 px-4 whitespace-nowrap font-mono text-xs text-gray-400'>
                                            {q.response_age_sec !== null ? `${Math.floor(q.response_age_sec / 60)}m ${q.response_age_sec % 60}s` : 'N/A'}
                                        </td>
                                        <td className='py-3 px-4 whitespace-nowrap font-mono text-xs'>
                                            {q.hoarding_sec_left !== null ? (
                                                <span className={`px-2 py-0.5 rounded font-bold ${
                                                    q.hoarding_sec_left <= 120 
                                                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30 animate-pulse' 
                                                        : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                                                }`}>
                                                    {formatSeconds(q.hoarding_sec_left)} remaining
                                                </span>
                                            ) : (
                                                <span className='text-gray-500'>Staff Replied</span>
                                            )}
                                        </td>
                                        <td className='py-3 px-4 text-right whitespace-nowrap'>
                                            <button
                                                onClick={() => handleAction('force_unclaim_ticket', q.ticket_channel_id, `Force unclaim ticket ${q.ticket_channel_id} and return it to queue?`)}
                                                disabled={actionLoading === `force_unclaim_ticket-${q.ticket_channel_id}`}
                                                className='inline-flex items-center gap-1 px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500 text-amber-300 hover:text-white rounded-md border border-amber-500/30 text-xs font-medium transition cursor-pointer disabled:opacity-50'
                                            >
                                                <UserMinusIcon className='w-3.5 h-3.5' />
                                                Force Unclaim
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
