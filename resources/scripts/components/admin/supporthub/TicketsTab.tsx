import React, { useState, useEffect } from 'react'
import http from '@/api/http'
import {
    MagnifyingGlassIcon,
    FunnelIcon,
    ArrowPathIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    EyeIcon,
    StarIcon,
    CheckCircleIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'
import { SupportTicketDetail } from './TranscriptDrawer'

interface TicketsTabProps {
    onInspectTicket: (channelId: string) => void
    refreshTrigger: number
}

export const TicketsTab: React.FC<TicketsTabProps> = ({ onInspectTicket, refreshTrigger }) => {
    const [tickets, setTickets] = useState<SupportTicketDetail[]>([])
    const [loading, setLoading] = useState(true)
    const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'needs_staff' | 'claimed' | 'closed'>('all')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const [perPage, setPerPage] = useState(25)
    const [totalPages, setTotalPages] = useState(1)
    const [totalTickets, setTotalTickets] = useState(0)

    const fetchTickets = async () => {
        setLoading(true)
        try {
            const params: Record<string, any> = {
                page,
                per_page: perPage,
            }
            if (statusFilter !== 'all') params.status = statusFilter
            if (categoryFilter !== 'all') params.category = categoryFilter
            if (search.trim()) params.search = search.trim()

            const res = await http.get('/api/admin/support-hub/tickets', { params })
            if (res.data?.ok) {
                setTickets(res.data.tickets?.data || [])
                setTotalPages(res.data.tickets?.last_page || 1)
                setTotalTickets(res.data.tickets?.total || 0)
            }
        } catch (err) {
            console.error('Failed to load tickets:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        setPage(1)
    }, [statusFilter, categoryFilter, search, perPage])

    useEffect(() => {
        fetchTickets()
    }, [statusFilter, categoryFilter, search, page, perPage, refreshTrigger])

    return (
        <div className='space-y-4'>
            {/* Filter Bar */}
            <div className='flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-[#111625] p-3.5 rounded-xl border border-gray-800'>
                {/* Status Tabs */}
                <div className='flex items-center gap-1 bg-[#0b0e18] p-1 rounded-lg border border-gray-800/80 overflow-x-auto'>
                    {(['all', 'open', 'needs_staff', 'claimed', 'closed'] as const).map((st) => (
                        <button
                            key={st}
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize transition cursor-pointer whitespace-nowrap ${
                                statusFilter === st
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                            }`}
                        >
                            {st === 'all' ? 'All Tickets' : st.replace('_', ' ')}
                        </button>
                    ))}
                </div>

                {/* Search & Category Filter */}
                <div className='flex items-center gap-2'>
                    {/* Category Select */}
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className='bg-[#0b0e18] border border-gray-800 text-gray-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-blue-500 cursor-pointer'
                    >
                        <option value='all'>All Categories</option>
                        <option value='general_support'>General Support</option>
                        <option value='purchase_vps'>Ready to Purchase VPS</option>
                        <option value='billing_issue'>Billing & Invoices</option>
                        <option value='technical_issue'>Technical Assistance</option>
                    </select>

                    {/* Search Input */}
                    <div className='relative min-w-[220px]'>
                        <MagnifyingGlassIcon className='w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2' />
                        <input
                            type='text'
                            placeholder='Search tickets, IDs...'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className='w-full bg-[#0b0e18] border border-gray-800 rounded-lg pl-9 pr-3 py-2 text-xs text-gray-200 placeholder-gray-500 outline-none focus:border-blue-500'
                        />
                    </div>

                    <button
                        onClick={fetchTickets}
                        className='p-2 bg-[#0b0e18] hover:bg-gray-800 text-gray-400 hover:text-white rounded-lg border border-gray-800 transition cursor-pointer'
                        title='Refresh List'
                    >
                        <ArrowPathIcon className={`w-4 h-4 ${loading ? 'animate-spin text-blue-400' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Table Container */}
            <div className='overflow-x-auto rounded-xl border border-gray-800 bg-[#0e121e]'>
                <table className='w-full text-left text-sm border-collapse'>
                    <thead>
                        <tr className='bg-[#111625] text-gray-400 font-semibold text-xs uppercase tracking-wider border-b border-gray-800'>
                            <th className='py-3 px-4'>Ticket ID</th>
                            <th className='py-3 px-4'>Customer</th>
                            <th className='py-3 px-4'>Category</th>
                            <th className='py-3 px-4'>Status</th>
                            <th className='py-3 px-4'>Assigned Staff</th>
                            <th className='py-3 px-4'>Quality & Rating</th>
                            <th className='py-3 px-4'>Created</th>
                            <th className='py-3 px-4 text-right'>Action</th>
                        </tr>
                    </thead>
                    <tbody className='divide-y divide-gray-800/60 text-gray-300'>
                        {loading ? (
                            <tr>
                                <td colSpan={8} className='py-12 text-center text-gray-500'>
                                    <ArrowPathIcon className='w-6 h-6 animate-spin mx-auto mb-2 text-blue-400' />
                                    Loading tickets...
                                </td>
                            </tr>
                        ) : tickets.length === 0 ? (
                            <tr>
                                <td colSpan={8} className='py-12 text-center text-gray-500'>
                                    No tickets found matching your query or filter.
                                </td>
                            </tr>
                        ) : (
                            tickets.map((t) => (
                                <tr key={t.id} className='hover:bg-blue-500/[0.02] transition-colors'>
                                    {/* Ticket Channel & Number */}
                                    <td className='py-3 px-4 whitespace-nowrap'>
                                        <div className='flex items-center gap-2'>
                                            <span className='font-mono font-bold text-xs text-white'>
                                                #{t.ticket_number ?? t.id}
                                            </span>
                                            <span className='text-[11px] font-mono text-gray-400 block truncate max-w-[150px]' title={t.ticket_channel_id}>
                                                {t.ticket_channel_id}
                                            </span>
                                        </div>
                                    </td>

                                    {/* Customer */}
                                    <td className='py-3 px-4 whitespace-nowrap'>
                                        <div className='text-xs font-medium text-gray-200'>
                                            {t.user_username || 'Discord User'}
                                        </div>
                                        <div className='text-[11px] text-gray-500 font-mono'>
                                            {t.user_discord_id}
                                        </div>
                                    </td>

                                    {/* Category */}
                                    <td className='py-3 px-4 whitespace-nowrap'>
                                        <span className='text-xs px-2 py-0.5 rounded-md bg-[#131929] border border-gray-700/80 text-gray-300 font-mono'>
                                            {t.category}
                                        </span>
                                    </td>

                                    {/* Status Pill */}
                                    <td className='py-3 px-4 whitespace-nowrap'>
                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider font-mono ${
                                            t.status === 'open' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                            t.status === 'needs_staff' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                            t.status === 'claimed' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                                            'bg-gray-800 text-gray-400 border border-gray-700'
                                        }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${
                                                t.status === 'open' ? 'bg-emerald-400 animate-pulse' :
                                                t.status === 'needs_staff' ? 'bg-amber-400 animate-pulse' :
                                                t.status === 'claimed' ? 'bg-indigo-400' :
                                                'bg-gray-500'
                                            }`} />
                                            {t.status.replace('_', ' ')}
                                        </span>
                                    </td>

                                    {/* Assigned Staff */}
                                    <td className='py-3 px-4 whitespace-nowrap'>
                                        {t.claimed_by_discord_id ? (
                                            <div>
                                                <span className='font-mono text-xs text-indigo-300 font-medium block'>
                                                    {t.claimed_by_discord_id}
                                                </span>
                                                {t.claimed_at && (
                                                    <span className='text-[10px] text-gray-500 font-mono block'>
                                                        {new Date(t.claimed_at).toLocaleTimeString()}
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className='text-xs text-gray-500 italic'>Unassigned (AI)</span>
                                        )}
                                    </td>

                                    {/* AI Quality & Rating */}
                                    <td className='py-3 px-4 whitespace-nowrap'>
                                        <div className='flex items-center gap-2'>
                                            {t.ai_audit_verdict ? (
                                                <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded border font-mono ${
                                                    t.ai_audit_verdict === 'PASS' 
                                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                                }`}>
                                                    {t.ai_audit_verdict}
                                                    {t.ai_audit_score !== null && ` ${t.ai_audit_score}%`}
                                                </span>
                                            ) : (
                                                <span className='text-[11px] text-gray-500 font-mono'>-</span>
                                            )}

                                            {t.rating_stars ? (
                                                <span className='inline-flex items-center gap-0.5 text-xs text-amber-400 font-mono font-bold'>
                                                    <StarSolid className='w-3.5 h-3.5' /> {t.rating_stars}★
                                                </span>
                                            ) : null}
                                        </div>
                                    </td>

                                    {/* Created At */}
                                    <td className='py-3 px-4 whitespace-nowrap text-xs text-gray-400 font-mono'>
                                        {new Date(t.created_at).toLocaleDateString()}
                                    </td>

                                    {/* Action */}
                                    <td className='py-3 px-4 text-right whitespace-nowrap'>
                                        <button
                                            onClick={() => onInspectTicket(t.ticket_channel_id)}
                                            className='inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#141a2e] hover:bg-blue-600 text-gray-300 hover:text-white rounded-lg border border-gray-700/80 transition cursor-pointer text-xs font-semibold'
                                        >
                                            <EyeIcon className='w-3.5 h-3.5' />
                                            Inspect
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            <div className='flex items-center justify-between px-2 text-xs text-gray-400'>
                <div>
                    Showing <span className='text-gray-200 font-semibold'>{tickets.length}</span> of{' '}
                    <span className='text-gray-200 font-semibold'>{totalTickets}</span> tickets
                </div>

                <div className='flex items-center gap-2'>
                    <button
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page <= 1}
                        className='px-2.5 py-1.5 bg-[#111625] hover:bg-gray-800 disabled:opacity-40 disabled:hover:bg-[#111625] text-gray-300 rounded-lg border border-gray-800 transition cursor-pointer disabled:cursor-not-allowed'
                    >
                        <ChevronLeftIcon className='w-4 h-4' />
                    </button>
                    <span className='font-mono'>
                        Page {page} of {totalPages}
                    </span>
                    <button
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page >= totalPages}
                        className='px-2.5 py-1.5 bg-[#111625] hover:bg-gray-800 disabled:opacity-40 disabled:hover:bg-[#111625] text-gray-300 rounded-lg border border-gray-800 transition cursor-pointer disabled:cursor-not-allowed'
                    >
                        <ChevronRightIcon className='w-4 h-4' />
                    </button>
                </div>
            </div>
        </div>
    )
}
