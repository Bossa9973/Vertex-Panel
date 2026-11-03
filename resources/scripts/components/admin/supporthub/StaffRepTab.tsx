import React, { useState, useEffect } from 'react'
import http from '@/api/http'
import {
    ArrowPathIcon,
    MagnifyingGlassIcon,
    ShieldCheckIcon,
    ShieldExclamationIcon,
    StarIcon,
    BanknotesIcon,
    CheckCircleIcon,
    XCircleIcon,
    UserIcon,
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

export interface StaffRepItem {
    discord_id: string
    user_id: number | null
    username: string
    email: string | null
    current_credits: number
    root_admin: boolean
    reputation_score: number
    tier?: 'elite' | 'senior' | 'junior' | 'probationary'
    reputation_breakdown?: {
        csat: number
        audit: number
        responsiveness: number
        throughput: number
        discipline: number
    }
    inactivity_drops?: number
    takeovers?: number
    claimed_count: number
    closed_count: number
    lifetime_bolts_earned: number
    average_stars: number
    star_breakdown: Record<string, number>
    audit_passes: number
    audit_fails: number
    audit_avg_score: number
    strikes_count: number
    is_suspended: boolean
}

interface StaffRepTabProps {
    refreshTrigger: number
    onSelectStaff?: (discordId: string) => void
}

export const StaffRepTab: React.FC<StaffRepTabProps> = ({ refreshTrigger, onSelectStaff }) => {
    const [staffList, setStaffList] = useState<StaffRepItem[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')

    const fetchStaff = async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/admin/support-hub/staff')
            if (res.data?.ok) {
                setStaffList(res.data.staff || [])
            }
        } catch (err) {
            console.error('Failed to load staff reputation directory:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStaff()
    }, [refreshTrigger])

    const filtered = staffList.filter((s) => {
        if (!search.trim()) return true
        const q = search.toLowerCase()
        return (
            s.username.toLowerCase().includes(q) ||
            s.discord_id.toLowerCase().includes(q) ||
            (s.email && s.email.toLowerCase().includes(q))
        )
    })

    const getRepBadge = (score: number, tier?: string) => {
        if (tier === 'elite' || score >= 90) {
            return {
                label: 'Tier 1 • Elite',
                bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
                bar: 'bg-emerald-500',
            }
        }
        if (tier === 'senior' || score >= 75) {
            return {
                label: 'Tier 2 • Senior',
                bg: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
                bar: 'bg-blue-500',
            }
        }
        if (tier === 'junior' || score >= 55) {
            return {
                label: 'Tier 3 • Junior',
                bg: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
                bar: 'bg-slate-400',
            }
        }
        return {
            label: 'Probationary / At-Risk',
            bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
            bar: 'bg-rose-500',
        }
    }

    return (
        <div className='space-y-4'>
            {/* Top Toolbar */}
            <div className='flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-[#111625] p-3.5 rounded-xl border border-gray-800'>
                <div>
                    <h3 className='text-sm font-semibold text-white'>Staff Reputation & Support Quality Leaderboard</h3>
                    <p className='text-xs text-gray-400 mt-0.5'>
                        Dynamic 100-pt reputation model factoring client star ratings, AI audit pass rate, response reliability, and strike history.
                    </p>
                </div>

                <div className='flex items-center gap-2'>
                    <div className='relative min-w-[240px]'>
                        <MagnifyingGlassIcon className='w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2' />
                        <input
                            type='text'
                            placeholder='Search staff by name, ID...'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className='w-full bg-[#0b0e18] border border-gray-800 rounded-lg pl-9 pr-3 py-2 text-xs text-gray-200 placeholder-gray-500 outline-none focus:border-blue-500'
                        />
                    </div>

                    <button
                        onClick={fetchStaff}
                        className='p-2 bg-[#0b0e18] hover:bg-gray-800 text-gray-400 hover:text-white rounded-lg border border-gray-800 transition cursor-pointer'
                        title='Refresh Staff'
                    >
                        <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Staff Directory Table */}
            <div className='overflow-x-auto rounded-xl border border-gray-800 bg-[#0e121e]'>
                <table className='w-full text-left text-sm border-collapse'>
                    <thead>
                        <tr className='bg-[#111625] text-gray-400 font-semibold text-xs uppercase tracking-wider border-b border-gray-800'>
                            <th className='py-3.5 px-4'>Staff Member</th>
                            <th className='py-3.5 px-4'>Reputation Score</th>
                            <th className='py-3.5 px-4'>Client Star Rating</th>
                            <th className='py-3.5 px-4'>AI Quality Audit</th>
                            <th className='py-3.5 px-4'>Tickets Handled</th>
                            <th className='py-3.5 px-4'>BOLT Earnings</th>
                            <th className='py-3.5 px-4 text-right'>Strikes & Discipline</th>
                        </tr>
                    </thead>
                    <tbody className='divide-y divide-gray-800/60 text-gray-300'>
                        {loading ? (
                            <tr>
                                <td colSpan={7} className='py-12 text-center text-gray-500'>
                                    <ArrowPathIcon className='w-6 h-6 animate-spin mx-auto mb-2 text-blue-400' />
                                    Calculating staff reputation & metrics...
                                </td>
                            </tr>
                        ) : filtered.length === 0 ? (
                            <tr>
                                <td colSpan={7} className='py-12 text-center text-gray-500'>
                                    No staff records found matching your search.
                                </td>
                            </tr>
                        ) : (
                            filtered.map((s) => {
                                const repBadge = getRepBadge(s.reputation_score, s.tier)
                                return (
                                    <tr key={s.discord_id} className='hover:bg-blue-500/[0.02] transition-colors'>
                                        {/* Staff Info */}
                                        <td className='py-3.5 px-4 whitespace-nowrap'>
                                            <div className='flex items-center gap-2.5'>
                                                <div className='w-8 h-8 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center font-bold text-xs shrink-0'>
                                                    {s.username.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className='flex items-center gap-1.5'>
                                                        <span className='font-semibold text-xs text-white'>
                                                            {s.username}
                                                        </span>
                                                        {s.root_admin && (
                                                            <span className='bg-amber-500/20 text-amber-300 text-[10px] px-1.5 py-0.2 rounded border border-amber-500/30 font-bold'>
                                                                ADMIN
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className='text-[11px] text-gray-400 font-mono'>
                                                        {s.discord_id}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>

                                        {/* 100-pt Rep Score & 5 Pillars */}
                                        <td className='py-3.5 px-4 whitespace-nowrap'>
                                            <div className='flex items-center gap-2'>
                                                <span className='font-mono font-bold text-base text-white'>
                                                    {s.reputation_score}
                                                </span>
                                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border uppercase font-mono ${repBadge.bg}`}>
                                                    {repBadge.label}
                                                </span>
                                            </div>
                                            {/* Progress bar */}
                                            <div className='w-32 h-1.5 bg-gray-800 rounded-full mt-1.5 overflow-hidden'>
                                                <div
                                                    className={`h-full rounded-full ${repBadge.bar}`}
                                                    style={{ width: `${s.reputation_score}%` }}
                                                />
                                            </div>
                                            {/* 5-Pillar Score Pills */}
                                            {s.reputation_breakdown && (
                                                <div className='flex items-center gap-1 mt-1.5 text-[9px] font-mono text-gray-400'>
                                                    <span className='bg-gray-800/80 px-1 py-0.2 rounded' title='CSAT (25 pts max)'>★{s.reputation_breakdown.csat}</span>
                                                    <span className='bg-gray-800/80 px-1 py-0.2 rounded' title='AI Audit Quality (25 pts max)'>✓{s.reputation_breakdown.audit}</span>
                                                    <span className={`px-1 py-0.2 rounded ${(s.inactivity_drops ?? 0) > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-gray-800/80'}`} title={`Responsiveness (20 pts max): ${s.inactivity_drops ?? 0} drops, ${s.takeovers ?? 0} takeovers`}>
                                                        ⚡{s.reputation_breakdown.responsiveness}
                                                    </span>
                                                    <span className='bg-gray-800/80 px-1 py-0.2 rounded' title='Resolution Throughput (15 pts max)'>📈{s.reputation_breakdown.throughput}</span>
                                                    <span className='bg-gray-800/80 px-1 py-0.2 rounded' title='Disciplinary Standing (15 pts max)'>🛡️{s.reputation_breakdown.discipline}</span>
                                                </div>
                                            )}
                                        </td>

                                        {/* Client Star Rating */}
                                        <td className='py-3.5 px-4 whitespace-nowrap'>
                                            <div className='flex items-center gap-1'>
                                                <StarSolid className='w-4 h-4 text-amber-400' />
                                                <span className='font-mono font-bold text-xs text-gray-200'>
                                                    {s.average_stars > 0 ? `${s.average_stars}★` : 'N/A'}
                                                </span>
                                            </div>
                                            {/* Micro star breakdown */}
                                            <div className='text-[10px] text-gray-400 font-mono mt-1'>
                                                5★:{s.star_breakdown['5']} | 4★:{s.star_breakdown['4']} | 3★:{s.star_breakdown['3']} | 1-2★:{s.star_breakdown['1'] + s.star_breakdown['2']}
                                            </div>
                                        </td>

                                        {/* AI Quality Audit */}
                                        <td className='py-3.5 px-4 whitespace-nowrap'>
                                            <div className='flex items-center gap-1.5'>
                                                <span className='text-xs font-mono font-bold text-emerald-400'>
                                                    {s.audit_passes + s.audit_fails > 0
                                                        ? `${Math.round((s.audit_passes / (s.audit_passes + s.audit_fails)) * 100)}% Pass`
                                                        : '100%'}
                                                </span>
                                                {s.audit_avg_score > 0 && (
                                                    <span className='text-[10px] text-gray-400 font-mono'>
                                                        ({s.audit_avg_score} avg)
                                                    </span>
                                                )}
                                            </div>
                                            <div className='text-[10px] text-gray-400 font-mono mt-1'>
                                                {s.audit_passes} Passed / {s.audit_fails} Rejected
                                            </div>
                                        </td>

                                        {/* Tickets Handled */}
                                        <td className='py-3.5 px-4 whitespace-nowrap'>
                                            <div className='font-mono text-xs text-gray-200 font-semibold'>
                                                {s.closed_count} Resolved
                                            </div>
                                            <div className='text-[10px] text-gray-400 font-mono mt-0.5'>
                                                {s.claimed_count} Claimed
                                                {(s.inactivity_drops ?? 0) > 0 && (
                                                    <span className='text-amber-400 ml-1'>
                                                        • {s.inactivity_drops} drop{s.inactivity_drops! > 1 ? 's' : ''}
                                                    </span>
                                                )}
                                                {(s.takeovers ?? 0) > 0 && (
                                                    <span className='text-rose-400 ml-1'>
                                                        • {s.takeovers} takeover{s.takeovers! > 1 ? 's' : ''}
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        {/* BOLT Earnings */}
                                        <td className='py-3.5 px-4 whitespace-nowrap'>
                                            <div className='font-mono text-xs text-emerald-400 font-bold'>
                                                +{s.lifetime_bolts_earned.toFixed(2)} Lifetime
                                            </div>
                                            <div className='text-[10px] text-gray-400 font-mono mt-0.5'>
                                                Balance: {s.current_credits.toFixed(2)} BOLTs
                                            </div>
                                        </td>

                                        {/* Strikes & Discipline */}
                                        <td className='py-3.5 px-4 text-right whitespace-nowrap'>
                                            {s.is_suspended ? (
                                                <span className='inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/30 uppercase font-mono'>
                                                    <ShieldExclamationIcon className='w-3.5 h-3.5' /> SUSPENDED
                                                </span>
                                            ) : s.strikes_count > 0 ? (
                                                <span className='inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 font-mono'>
                                                    {s.strikes_count} Strike{s.strikes_count > 1 ? 's' : ''}
                                                </span>
                                            ) : (
                                                <span className='inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400 font-mono'>
                                                    <ShieldCheckIcon className='w-3.5 h-3.5 text-emerald-500' /> Clean Record
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    )
}
