import React, { useState, useEffect } from 'react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import http from '@/api/http'
import {
    TicketIcon,
    UserGroupIcon,
    ShieldExclamationIcon,
    BanknotesIcon,
    ArrowPathIcon,
    ChatBubbleLeftRightIcon,
    ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'

import { TicketsTab } from './TicketsTab'
import { StaffRepTab } from './StaffRepTab'
import { AbuseMonitorTab } from './AbuseMonitorTab'
import {
    TranscriptDrawer,
    SupportTicketDetail,
    SupportTranscriptData,
} from './TranscriptDrawer'

interface OverviewMetrics {
    total_tickets: number
    open_tickets: number
    needs_staff_tickets: number
    claimed_tickets: number
    closed_tickets: number
    total_bolts_rewarded: number
    average_rating: number
    audit_pass_rate: number
    total_audited: number
    boosters_in_grace: number
    boosters_frozen: number
    boosters_wiped: number
    staff_strikes_total: number
}

export default function SupportHubContainer() {
    const [activeTab, setActiveTab] = useState<'tickets' | 'staff' | 'monitoring'>('tickets')
    const [metrics, setMetrics] = useState<OverviewMetrics | null>(null)
    const [metricsLoading, setMetricsLoading] = useState(true)
    const [refreshInterval, setRefreshInterval] = useState<number>(30) // seconds
    const [refreshCounter, setRefreshCounter] = useState<number>(0)

    // Slide-over drawer state
    const [drawerOpen, setDrawerOpen] = useState(false)
    const [selectedTicket, setSelectedTicket] = useState<SupportTicketDetail | null>(null)
    const [selectedTranscript, setSelectedTranscript] = useState<SupportTranscriptData | null>(null)
    const [selectedCreator, setSelectedCreator] = useState<any | null>(null)
    const [selectedStaff, setSelectedStaff] = useState<any | null>(null)
    const [drawerLoading, setDrawerLoading] = useState(false)

    const fetchOverview = async () => {
        setMetricsLoading(true)
        try {
            const res = await http.get('/api/admin/support-hub/overview')
            if (res.data?.ok) {
                setMetrics(res.data.metrics)
            }
        } catch (err) {
            console.error('Failed to load Support Hub overview:', err)
        } finally {
            setMetricsLoading(false)
        }
    }

    useEffect(() => {
        fetchOverview()
    }, [refreshCounter])

    // Auto-refresh interval
    useEffect(() => {
        if (!refreshInterval || refreshInterval <= 0) return
        const timer = setInterval(() => {
            setRefreshCounter((c) => c + 1)
        }, refreshInterval * 1000)
        return () => clearInterval(timer)
    }, [refreshInterval])

    const handleInspectTicket = async (channelId: string) => {
        setDrawerOpen(true)
        setDrawerLoading(true)
        setSelectedTicket(null)
        setSelectedTranscript(null)
        try {
            const res = await http.get(`/api/admin/support-hub/tickets/${channelId}/transcript`)
            if (res.data?.ok) {
                setSelectedTicket(res.data.ticket)
                setSelectedTranscript(res.data.transcript)
                setSelectedCreator(res.data.creator)
                setSelectedStaff(res.data.staff)
            }
        } catch (err) {
            console.error('Failed to fetch ticket transcript:', err)
        } finally {
            setDrawerLoading(false)
        }
    }

    const triggerManualRefresh = () => {
        setRefreshCounter((c) => c + 1)
    }

    const activeTicketsCount = (metrics?.open_tickets ?? 0) + (metrics?.needs_staff_tickets ?? 0) + (metrics?.claimed_tickets ?? 0)
    const abuseViolationsCount = (metrics?.boosters_in_grace ?? 0) + (metrics?.boosters_frozen ?? 0)

    return (
        <PageContentBlock title='Support Operations & Abuse Hub'>
            <div className='space-y-6'>
                {/* Header Subtitle & Global Controls */}
                <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
                    <div>
                        <h1 className='text-lg font-bold text-white tracking-tight flex items-center gap-2'>
                            <ChatBubbleLeftRightIcon className='w-6 h-6 text-blue-400' />
                            Support Operations, Transcripts & Abuse Hub
                        </h1>
                        <p className='text-xs text-gray-400 mt-0.5 max-w-2xl'>
                            Real-time management for live support tickets, full HTML transcript archives, staff reputation & earnings ledger, and autonomous booster abuse enforcement.
                        </p>
                    </div>

                    <div className='flex items-center gap-3'>
                        {/* Auto-refresh selector */}
                        <div className='flex items-center gap-1.5 text-xs text-gray-400'>
                            <span className='font-mono text-[11px] uppercase tracking-wider text-gray-500'>Auto Refresh:</span>
                            <select
                                value={refreshInterval}
                                onChange={(e) => setRefreshInterval(Number(e.target.value))}
                                className='bg-[#111625] border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 cursor-pointer font-mono'
                            >
                                <option value={0}>Off</option>
                                <option value={15}>15s</option>
                                <option value={30}>30s</option>
                                <option value={60}>60s</option>
                            </select>
                        </div>

                        <button
                            onClick={triggerManualRefresh}
                            className='flex items-center gap-1.5 px-3 py-1.5 bg-[#111625] hover:bg-gray-800 text-gray-200 text-xs rounded-lg border border-gray-800 transition cursor-pointer font-medium'
                        >
                            <ArrowPathIcon className={`w-3.5 h-3.5 ${metricsLoading ? 'animate-spin text-blue-400' : ''}`} />
                            Sync Now
                        </button>
                    </div>
                </div>

                {/* 4 KPI Summary Cards */}
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5'>
                    {/* Active Tickets */}
                    <div className='bg-[#111625] border border-gray-800 rounded-xl p-4 flex items-center gap-3.5'>
                        <div className='p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0'>
                            <TicketIcon className='w-5 h-5' />
                        </div>
                        <div>
                            <span className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider block'>Active Tickets</span>
                            <div className='flex items-baseline gap-2 mt-0.5'>
                                <span className='text-xl font-bold font-mono text-white'>
                                    {metrics ? activeTicketsCount : '-'}
                                </span>
                                <span className='text-xs font-mono text-gray-400'>
                                    ({metrics?.open_tickets ?? 0} open, {metrics?.claimed_tickets ?? 0} claimed)
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Needs Staff Queue */}
                    <div className='bg-[#111625] border border-gray-800 rounded-xl p-4 flex items-center gap-3.5'>
                        <div className='p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0'>
                            <ExclamationTriangleIcon className='w-5 h-5' />
                        </div>
                        <div>
                            <span className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider block'>Needs Staff Queue</span>
                            <div className='flex items-baseline gap-2 mt-0.5'>
                                <span className='text-xl font-bold font-mono text-amber-400'>
                                    {metrics?.needs_staff_tickets ?? 0}
                                </span>
                                <span className='text-xs font-mono text-gray-400'>waiting response</span>
                            </div>
                        </div>
                    </div>

                    {/* Booster Abuse in Grace / Freeze */}
                    <div className='bg-[#111625] border border-gray-800 rounded-xl p-4 flex items-center gap-3.5'>
                        <div className='p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 shrink-0'>
                            <ShieldExclamationIcon className='w-5 h-5' />
                        </div>
                        <div>
                            <span className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider block'>Booster Violations</span>
                            <div className='flex items-baseline gap-2 mt-0.5'>
                                <span className='text-xl font-bold font-mono text-rose-400'>
                                    {abuseViolationsCount}
                                </span>
                                <span className='text-xs font-mono text-gray-400'>
                                    ({metrics?.boosters_in_grace ?? 0} grace, {metrics?.boosters_frozen ?? 0} frozen)
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* BOLTs Distributed & Rating */}
                    <div className='bg-[#111625] border border-gray-800 rounded-xl p-4 flex items-center gap-3.5'>
                        <div className='p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0'>
                            <BanknotesIcon className='w-5 h-5' />
                        </div>
                        <div>
                            <span className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider block'>Support BOLTs Awarded</span>
                            <div className='flex items-baseline gap-2 mt-0.5'>
                                <span className='text-xl font-bold font-mono text-emerald-400'>
                                    +{metrics ? Number(metrics.total_bolts_rewarded).toFixed(0) : '0'}
                                </span>
                                <span className='text-xs font-mono text-gray-400'>
                                    ({metrics?.average_rating ? `${metrics.average_rating}★ avg` : 'Unrated'})
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Primary Navigation Tabs */}
                <div className='flex items-center gap-2 border-b border-gray-800 pb-3'>
                    <button
                        onClick={() => setActiveTab('tickets')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            activeTab === 'tickets'
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-[#111625] text-gray-400 hover:text-white hover:bg-gray-800 border border-gray-800'
                        }`}
                    >
                        <TicketIcon className='w-4 h-4' />
                        Tickets & Transcripts
                        {activeTicketsCount > 0 && (
                            <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                                activeTab === 'tickets' ? 'bg-white/20 text-white' : 'bg-blue-500/20 text-blue-300'
                            }`}>
                                {activeTicketsCount}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => setActiveTab('staff')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            activeTab === 'staff'
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-[#111625] text-gray-400 hover:text-white hover:bg-gray-800 border border-gray-800'
                        }`}
                    >
                        <UserGroupIcon className='w-4 h-4' />
                        Staff Rep & Earnings
                    </button>

                    <button
                        onClick={() => setActiveTab('monitoring')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                            activeTab === 'monitoring'
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-[#111625] text-gray-400 hover:text-white hover:bg-gray-800 border border-gray-800'
                        }`}
                    >
                        <ShieldExclamationIcon className='w-4 h-4' />
                        Abuse & System Monitor
                        {abuseViolationsCount > 0 && (
                            <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full font-bold ${
                                activeTab === 'monitoring' ? 'bg-rose-500 text-white animate-pulse' : 'bg-rose-500/20 text-rose-300'
                            }`}>
                                {abuseViolationsCount}
                            </span>
                        )}
                    </button>
                </div>

                {/* Tab Content Panels */}
                {activeTab === 'tickets' && (
                    <TicketsTab
                        onInspectTicket={handleInspectTicket}
                        refreshTrigger={refreshCounter}
                    />
                )}

                {activeTab === 'staff' && (
                    <StaffRepTab
                        refreshTrigger={refreshCounter}
                    />
                )}

                {activeTab === 'monitoring' && (
                    <AbuseMonitorTab
                        refreshTrigger={refreshCounter}
                        onRefresh={triggerManualRefresh}
                    />
                )}

                {/* High-Density Slide-Over Transcript Drawer */}
                <TranscriptDrawer
                    open={drawerOpen}
                    onClose={() => setDrawerOpen(false)}
                    ticket={selectedTicket}
                    transcript={selectedTranscript}
                    creator={selectedCreator}
                    staff={selectedStaff}
                    loading={drawerLoading}
                />
            </div>
        </PageContentBlock>
    )
}
