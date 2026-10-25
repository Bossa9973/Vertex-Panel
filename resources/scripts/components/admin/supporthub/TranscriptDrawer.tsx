import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
    XMarkIcon,
    ArrowDownTrayIcon,
    CheckCircleIcon,
    XCircleIcon,
    StarIcon,
    ClockIcon,
    UserIcon,
    ShieldCheckIcon,
    ChatBubbleLeftRightIcon,
    DocumentTextIcon,
    CodeBracketIcon,
} from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'

export interface SupportTicketDetail {
    id: number
    ticket_channel_id: string
    ticket_number: number | null
    user_discord_id: string
    user_username: string | null
    category: string
    status: string
    claimed_by_discord_id: string | null
    claimed_at: string | null
    closed_at: string | null
    closed_by_discord_id: string | null
    close_reason: string | null
    ai_audit_verdict: string | null
    ai_audit_score: number | null
    ai_audit_reasoning: string | null
    rating_stars: number | null
    bolts_awarded: number
    initial_reason: string | null
    created_at: string
}

export interface SupportTranscriptData {
    html_content: string | null
    plain_text: string | null
    message_count: number
    created_at: string | null
}

interface TranscriptDrawerProps {
    open: boolean
    onClose: () => void
    ticket: SupportTicketDetail | null
    transcript: SupportTranscriptData | null
    creator: { id: number; name: string; email: string; credits: number } | null
    staff: { id: number; name: string; email: string } | null
    loading: boolean
}

const prepareTranscriptHtml = (rawHtml: string): string => {
    if (!rawHtml) return ''
    const darkStyle = `
        <style>
            html, body {
                background-color: #313338 !important;
                color: #dbdee1 !important;
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
                margin: 0;
                padding: 16px;
            }
            /* Dark scrollbars */
            ::-webkit-scrollbar { width: 8px; height: 8px; }
            ::-webkit-scrollbar-track { background: #2b2d31; }
            ::-webkit-scrollbar-thumb { background: #1a1b1e; border-radius: 4px; }
            ::-webkit-scrollbar-thumb:hover { background: #111214; }
        </style>
    `
    if (rawHtml.includes('<head>')) {
        return rawHtml.replace('<head>', `<head>${darkStyle}`)
    }
    return `${darkStyle}${rawHtml}`
}

export const TranscriptDrawer: React.FC<TranscriptDrawerProps> = ({
    open,
    onClose,
    ticket,
    transcript,
    creator,
    staff,
    loading,
}) => {
    const [viewMode, setViewMode] = useState<'html' | 'text'>('html')

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        if (open) {
            window.addEventListener('keydown', handleKeyDown)
        }
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [open, onClose])

    if (!open || !ticket) return null

    const handleDownloadHtml = () => {
        if (!transcript?.html_content) return
        const blob = new Blob([transcript.html_content], { type: 'text/html;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `transcript-${ticket.ticket_channel_id}.html`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }

    const drawerContent = (
        <div className='fixed inset-0 z-[9999] overflow-hidden bg-black/75 backdrop-blur-xs flex justify-end animate-in fade-in duration-200'>
            {/* Backdrop click to close */}
            <div className='absolute inset-0' onClick={onClose} />

            {/* Slide-over Drawer Panel */}
            <div className='relative w-full max-w-4xl bg-[#0c101c] border-l border-gray-800 shadow-2xl flex flex-col h-full z-10 animate-in slide-in-from-right duration-300'>
                {/* Header */}
                <div className='px-6 py-4 border-b border-gray-800 flex items-center justify-between bg-[#111625]'>
                    <div className='flex items-center gap-3'>
                        <div className='w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-bold'>
                            #{ticket.ticket_number ?? ticket.id}
                        </div>
                        <div>
                            <div className='flex items-center gap-2'>
                                <h2 className='text-sm font-semibold text-white font-mono'>
                                    {ticket.ticket_channel_id}
                                </h2>
                                <span className={`text-[11px] font-mono px-2 py-0.5 rounded font-semibold uppercase ${
                                    ticket.status === 'open' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                    ticket.status === 'needs_staff' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                    ticket.status === 'claimed' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                                    'bg-gray-800 text-gray-400 border border-gray-700'
                                }`}>
                                    {ticket.status}
                                </span>
                                <span className='text-[11px] bg-gray-800/80 text-gray-300 px-2 py-0.5 rounded border border-gray-700 font-mono'>
                                    {ticket.category}
                                </span>
                            </div>
                            <p className='text-xs text-gray-400 mt-0.5'>
                                Created {new Date(ticket.created_at).toLocaleString()}
                            </p>
                        </div>
                    </div>

                    <div className='flex items-center gap-2'>
                        {transcript?.html_content && (
                            <button
                                onClick={handleDownloadHtml}
                                className='flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs rounded-lg border border-gray-700 transition cursor-pointer font-medium'
                                title='Download HTML Transcript'
                            >
                                <ArrowDownTrayIcon className='w-4 h-4' />
                                Export HTML
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className='p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition cursor-pointer'
                        >
                            <XMarkIcon className='w-5 h-5' />
                        </button>
                    </div>
                </div>

                {/* Sub-Header Metadata & AI Audit Bar */}
                <div className='grid grid-cols-1 md:grid-cols-4 gap-3 p-4 bg-[#0e1322] border-b border-gray-800/80 text-xs'>
                    {/* Customer */}
                    <div className='bg-[#131929] p-3 rounded-lg border border-gray-800'>
                        <span className='text-gray-400 block text-[11px] font-semibold uppercase'>Customer</span>
                        <span className='font-semibold text-gray-200 block truncate mt-0.5'>
                            {ticket.user_username || 'Discord User'}
                        </span>
                        <span className='text-[10px] text-gray-400 font-mono block'>
                            ID: {ticket.user_discord_id}
                        </span>
                        {creator && (
                            <span className='text-[10px] text-blue-400 font-mono block mt-1 truncate'>
                                Panel: {creator.email} ({creator.credits} BOLTs)
                            </span>
                        )}
                    </div>

                    {/* Staff Assigned */}
                    <div className='bg-[#131929] p-3 rounded-lg border border-gray-800'>
                        <span className='text-gray-400 block text-[11px] font-semibold uppercase'>Assigned Staff</span>
                        {ticket.claimed_by_discord_id ? (
                            <>
                                <span className='font-semibold text-indigo-300 block truncate mt-0.5'>
                                    {staff?.name || 'Discord Staff'}
                                </span>
                                <span className='text-[10px] text-gray-400 font-mono block'>
                                    ID: {ticket.claimed_by_discord_id}
                                </span>
                                {ticket.claimed_at && (
                                    <span className='text-[10px] text-gray-400 font-mono block mt-1'>
                                        Claimed: {new Date(ticket.claimed_at).toLocaleTimeString()}
                                    </span>
                                )}
                            </>
                        ) : (
                            <span className='text-gray-500 italic block mt-1'>Unassigned / AI Managed</span>
                        )}
                    </div>

                    {/* AI Support Quality Audit */}
                    <div className='bg-[#131929] p-3 rounded-lg border border-gray-800'>
                        <span className='text-gray-400 block text-[11px] font-semibold uppercase'>AI Quality Audit</span>
                        {ticket.ai_audit_verdict ? (
                            <div className='mt-1 flex items-center gap-1.5'>
                                {ticket.ai_audit_verdict === 'PASS' ? (
                                    <span className='inline-flex items-center gap-1 text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 text-xs'>
                                        <CheckCircleIcon className='w-3.5 h-3.5' /> PASS
                                    </span>
                                ) : (
                                    <span className='inline-flex items-center gap-1 text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20 text-xs'>
                                        <XCircleIcon className='w-3.5 h-3.5' /> FAIL
                                    </span>
                                )}
                                {ticket.ai_audit_score !== null && (
                                    <span className='font-mono font-bold text-gray-200 text-xs'>
                                        {ticket.ai_audit_score}%
                                    </span>
                                )}
                            </div>
                        ) : (
                            <span className='text-gray-500 italic block mt-1'>Audit Pending / AI Only</span>
                        )}
                        {ticket.ai_audit_reasoning && (
                            <span className='text-[10px] text-gray-400 block mt-1 line-clamp-2' title={ticket.ai_audit_reasoning}>
                                {ticket.ai_audit_reasoning}
                            </span>
                        )}
                    </div>

                    {/* Star Rating & Reward */}
                    <div className='bg-[#131929] p-3 rounded-lg border border-gray-800'>
                        <span className='text-gray-400 block text-[11px] font-semibold uppercase'>Client Rating & BOLTs</span>
                        <div className='flex items-center gap-1 mt-1'>
                            {[1, 2, 3, 4, 5].map((star) => (
                                <span key={star}>
                                    {ticket.rating_stars && ticket.rating_stars >= star ? (
                                        <StarSolid className='w-3.5 h-3.5 text-amber-400' />
                                    ) : (
                                        <StarIcon className='w-3.5 h-3.5 text-gray-600' />
                                    )}
                                </span>
                            ))}
                            <span className='text-xs font-mono font-bold text-gray-300 ml-1'>
                                {ticket.rating_stars ? `${ticket.rating_stars}★` : 'Unrated'}
                            </span>
                        </div>
                        <div className='mt-1 text-[11px] font-mono text-emerald-400 font-semibold'>
                            +{Number(ticket.bolts_awarded).toFixed(2)} BOLTs
                        </div>
                    </div>
                </div>

                {/* View Mode Tabs */}
                <div className='px-6 py-2 bg-[#0e121e] border-b border-gray-800 flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                        <button
                            onClick={() => setViewMode('html')}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                                viewMode === 'html'
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                            }`}
                        >
                            <ChatBubbleLeftRightIcon className='w-3.5 h-3.5' />
                            HTML Transcript
                        </button>
                        <button
                            onClick={() => setViewMode('text')}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
                                viewMode === 'text'
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
                            }`}
                        >
                            <DocumentTextIcon className='w-3.5 h-3.5' />
                            Plaintext Log
                        </button>
                    </div>

                    <div className='text-xs text-gray-400 font-mono'>
                        {transcript?.message_count ?? 0} messages recorded
                    </div>
                </div>

                {/* Content Area */}
                <div className='flex-1 overflow-auto bg-[#0a0d17] p-4'>
                    {loading ? (
                        <div className='h-full flex items-center justify-center text-gray-500 text-sm'>
                            Loading transcript data...
                        </div>
                    ) : !transcript || (!transcript.html_content && !transcript.plain_text) ? (
                        <div className='h-full flex flex-col items-center justify-center text-gray-500 text-sm'>
                            <ChatBubbleLeftRightIcon className='w-12 h-12 text-gray-700 mb-2' />
                            <p className='text-gray-400 font-medium'>No transcript generated for this ticket yet.</p>
                            <p className='text-xs text-gray-600 mt-1 max-w-sm text-center'>
                                Transcripts are rendered and synced automatically when the ticket is closed by staff or user confirmation.
                            </p>
                        </div>
                    ) : viewMode === 'html' && transcript.html_content ? (
                        <div className='w-full h-full bg-[#313338] rounded-xl overflow-hidden border border-gray-800 shadow-inner'>
                            <iframe
                                srcDoc={prepareTranscriptHtml(transcript.html_content)}
                                title={`Transcript #${ticket.ticket_channel_id}`}
                                className='w-full h-full border-0'
                                sandbox='allow-scripts allow-same-origin allow-popups'
                            />
                        </div>
                    ) : (
                        <pre className='w-full h-full p-4 bg-[#0e121e] rounded-xl border border-gray-800 font-mono text-xs text-gray-300 overflow-auto whitespace-pre-wrap leading-relaxed'>
                            {transcript.plain_text || (transcript.html_content ? transcript.html_content.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : 'No plaintext transcript recorded.')}
                        </pre>
                    )}
                </div>

                {/* Footer */}
                <div className='px-6 py-3 border-t border-gray-800 bg-[#111625] flex items-center justify-between text-xs text-gray-400'>
                    <div>
                        {ticket.close_reason && (
                            <span>
                                Closure Reason: <span className='text-gray-300 font-mono'>{ticket.close_reason}</span>
                            </span>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        className='px-4 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg border border-gray-700 transition cursor-pointer font-medium'
                    >
                        Close Drawer
                    </button>
                </div>
            </div>
        </div>
    )

    if (typeof document !== 'undefined') {
        return createPortal(drawerContent, document.body)
    }
    return drawerContent
}
