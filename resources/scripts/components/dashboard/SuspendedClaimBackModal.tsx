import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    X,
    ExternalLink,
    ShieldAlert,
    Clock,
    AlertOctagon,
    RotateCw,
    CheckCircle2,
    Sparkles,
    Power,
    Loader2,
} from 'lucide-react'
import {
    startServerActivitySession,
    getServerSessionStatus,
    getServerActivityStatus,
    ActivityRenewalSession,
} from '@/api/server/activity'

interface Props {
    opened: boolean
    server: {
        id: string
        internal_id: number
        name: string
        hostname: string
        deletion_remaining_seconds?: number | null
        reactivation_progress?: {
            completed: number
            required: number
            remaining: number
            display: string
        } | null
        lifecycle_phase?: string
    } | null
    onClose: () => void
    onSuccess: () => void
}

const formatSecondsToTime = (totalSeconds: number): string => {
    if (totalSeconds <= 0) return '00:00:00'
    const days = Math.floor(totalSeconds / 86400)
    const hours = Math.floor((totalSeconds % 86400) / 3600)
    const minutes = Math.floor((totalSeconds % 3600) / 60)
    const seconds = Math.floor(totalSeconds % 60)

    if (days > 0) return `${days}d ${hours}h ${minutes}m ${seconds}s`
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
}

export const SuspendedClaimBackModal: React.FC<Props> = ({ opened, server, onClose, onSuccess }) => {
    const [loadingLink, setLoadingLink] = useState(false)
    const [session, setSession] = useState<ActivityRenewalSession | null>(null)
    const [errorMsg, setErrorMsg] = useState<string | null>(null)
    const [successMsg, setSuccessMsg] = useState<string | null>(null)
    const [completedSteps, setCompletedSteps] = useState<number>(0)
    const [isFullyRestored, setIsFullyRestored] = useState(false)
    const [polling, setPolling] = useState(false)
    const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

    // Local ticking countdown
    const [secondsLeft, setSecondsLeft] = useState<number>(0)

    useEffect(() => {
        if (server?.deletion_remaining_seconds != null) {
            setSecondsLeft(server.deletion_remaining_seconds)
        }
        if (server?.reactivation_progress) {
            setCompletedSteps(server.reactivation_progress.completed)
        }
    }, [server])

    useEffect(() => {
        const timer = setInterval(() => {
            setSecondsLeft((prev) => Math.max(0, prev - 1))
        }, 1000)
        return () => clearInterval(timer)
    }, [])

    // BroadcastChannel handshake listener (two-tab security)
    useEffect(() => {
        if (!opened) return

        let channel: BroadcastChannel | null = null
        try {
            channel = new BroadcastChannel('vertex_activity_handshake')
            channel.onmessage = (evt) => {
                const data = evt.data
                if (!data) return
                if (data.type === 'CHALLENGE_REQUEST') {
                    const currentNonce =
                        (data.session ? localStorage.getItem(`vertex_activity_client_nonce_${data.session}`) : null) ||
                        localStorage.getItem('vertex_activity_client_nonce') ||
                        sessionStorage.getItem('vertex_activity_client_nonce')
                    if (currentNonce && channel) {
                        channel.postMessage({
                            type: 'CHALLENGE_RESPONSE',
                            session: data.session,
                            clientNonce: currentNonce,
                        })
                    }
                } else if (data.type === 'GRANT_COMPLETE') {
                    handleStepComplete(data)
                }
            }
        } catch (e) {
            // Ignore if BroadcastChannel not available
        }

        return () => {
            channel?.close()
        }
    }, [opened])

    // Reset state when opened
    useEffect(() => {
        if (opened && server) {
            setSession(null)
            setErrorMsg(null)
            setSuccessMsg(null)
            setIsFullyRestored(false)
            setCompletedSteps(server.reactivation_progress?.completed ?? 0)
            setPolling(false)
        } else {
            stopPolling()
        }
    }, [opened, server?.internal_id])

    const stopPolling = () => {
        if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
        }
        setPolling(false)
    }

    const startPolling = (serverId: number) => {
        setPolling(true)
        pollIntervalRef.current = setInterval(async () => {
            try {
                const status = await getServerSessionStatus(serverId)
                if (status.is_claimed) {
                    stopPolling()
                    // Re-read server status to get updated step count
                    try {
                        const freshStatus = await getServerActivityStatus(serverId)
                        const newCompleted = freshStatus.reactivation_progress?.completed ?? completedSteps + 1
                        handleStepComplete({ newCompleted, restored: !freshStatus.is_suspended })
                    } catch {
                        handleStepComplete({ newCompleted: completedSteps + 1, restored: false })
                    }
                }
            } catch {
                // Silently retry
            }
        }, 3000)
    }

    const handleStepComplete = (data: { newCompleted?: number; restored?: boolean; message?: string }) => {
        stopPolling()
        const newCompleted = data.newCompleted ?? completedSteps + 1

        if (data.restored || newCompleted >= 3) {
            setCompletedSteps(3)
            setIsFullyRestored(true)
            setSuccessMsg(data.message || 'All 3 links verified! Server is being unsuspended…')
            setTimeout(() => {
                onSuccess()
                onClose()
            }, 2200)
        } else {
            setCompletedSteps(newCompleted)
            setSession(null)
            setSuccessMsg(data.message || `Step ${newCompleted}/3 complete! Open Link ${newCompleted + 1} to continue.`)
        }
    }

    if (!opened || !server) return null

    const currentStepNumber = Math.min(3, completedSteps + 1)
    const isFinalCritical = secondsLeft <= 1800 // Final 30 minutes before deletion

    const handleStartStepLink = async () => {
        setLoadingLink(true)
        setErrorMsg(null)
        setSuccessMsg(null)
        try {
            const clientNonce =
                typeof crypto !== 'undefined' && crypto.randomUUID
                    ? crypto.randomUUID()
                    : Math.random().toString(36).substring(2) + Date.now().toString(36)
            try {
                sessionStorage.setItem('vertex_activity_client_nonce', clientNonce)
                localStorage.setItem('vertex_activity_client_nonce', clientNonce)
            } catch {}

            const data = await startServerActivitySession(server.internal_id, clientNonce)
            setSession(data)

            if (data?.token) {
                try {
                    localStorage.setItem(`vertex_activity_client_nonce_${data.token}`, clientNonce)
                } catch {}
            }

            if (data.shrinkme_url) {
                window.open(data.shrinkme_url, '_blank', 'noopener,noreferrer')
            }

            startPolling(server.internal_id)
        } catch (err: any) {
            const rawMsg = err.response?.data?.message
            const safeMsg =
                rawMsg && !rawMsg.includes('No query results') && !rawMsg.includes('Convoy\\')
                    ? rawMsg
                    : 'Failed to generate step verification link. Please try again.'
            setErrorMsg(safeMsg)
        } finally {
            setLoadingLink(false)
        }
    }

    return (
        <AnimatePresence>
            <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/[0.85] backdrop-blur-xl overflow-y-auto'>
                <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 12 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                    className={`relative w-full max-w-lg bg-[#0e1118] border rounded-3xl p-6 sm:p-7 text-white overflow-hidden font-sans text-left transition-all ${
                        isFinalCritical
                            ? 'border-rose-500/40 shadow-[0_30px_70px_-20px_rgba(225,29,72,0.3)]'
                            : 'border-white/[0.08] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.9)]'
                    }`}
                >
                    {/* Subtle top highlight hairline */}
                    <div
                        className={`absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r ${
                            isFinalCritical
                                ? 'from-transparent via-rose-500/50 to-transparent animate-pulse'
                                : 'from-transparent via-white/[0.15] to-transparent'
                        }`}
                    />

                    {/* Close Button */}
                    <button
                        type='button'
                        onClick={onClose}
                        className='absolute top-5 right-5 p-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white border border-white/[0.06] transition cursor-pointer'
                        aria-label='Close'
                    >
                        <X className='w-4 h-4' />
                    </button>

                    {/* Header */}
                    <div className='flex items-start gap-4 mb-5'>
                        <div
                            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shadow-inner shrink-0 mt-0.5 ${
                                isFinalCritical
                                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                    : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                            }`}
                        >
                            <Power className='w-5 h-5' />
                        </div>
                        <div>
                            <div className='flex items-center gap-2 flex-wrap'>
                                <span className='text-[10px] uppercase font-mono font-semibold tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20'>
                                    VPS Suspended
                                </span>
                                {isFinalCritical && (
                                    <span className='text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/30 animate-pulse flex items-center gap-1'>
                                        <AlertOctagon className='w-3 h-3' /> Final 30m Window
                                    </span>
                                )}
                            </div>
                            <h3 className='text-lg font-bold text-zinc-100 mt-1.5'>Claim Back Your Server</h3>
                            <p className='text-xs text-zinc-400 mt-0.5'>
                                Complete 3 sequential links to unsuspend{' '}
                                <span className='text-zinc-200 font-semibold'>{server.name}</span>.
                            </p>
                        </div>
                    </div>

                    {/* Live Deletion Countdown Warning */}
                    <div
                        className={`p-3.5 rounded-2xl border mb-4 flex items-center justify-between ${
                            isFinalCritical
                                ? 'bg-rose-950/30 border-rose-500/40 text-rose-300 animate-pulse'
                                : 'bg-white/[0.02] border-white/[0.06] text-zinc-300'
                        }`}
                    >
                        <div className='flex items-center gap-3'>
                            <div
                                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                                    isFinalCritical
                                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                                        : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                }`}
                            >
                                <Clock className='w-4 h-4' />
                            </div>
                            <div>
                                <span className='text-[10px] font-mono uppercase tracking-wider block text-zinc-400 font-medium'>
                                    {isFinalCritical
                                        ? 'FINAL CHANCE BEFORE DELETION (GG)'
                                        : 'Permanent Deletion Deadline'}
                                </span>
                                <span
                                    className={`text-sm font-bold font-mono tracking-tight ${isFinalCritical ? 'text-rose-400' : 'text-amber-300'}`}
                                >
                                    {formatSecondsToTime(secondsLeft)}
                                </span>
                            </div>
                        </div>
                        <span
                            className={`text-[10px] font-mono px-2 py-1 rounded-lg border ${
                                isFinalCritical
                                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                                    : 'bg-white/[0.03] border-white/[0.06] text-zinc-400'
                            }`}
                        >
                            48h Grace Window
                        </span>
                    </div>

                    {/* 3-Step Progress Stepper */}
                    <div className='p-3.5 rounded-2xl bg-white/[0.02] border border-white/[0.06] mb-4'>
                        <div className='flex items-center justify-between mb-2.5'>
                            <span className='text-xs font-semibold text-zinc-300'>Recovery Progress</span>
                            <span
                                className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border font-medium ${
                                    completedSteps === 3
                                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                                        : 'bg-white/[0.04] text-zinc-300 border-white/10'
                                }`}
                            >
                                {completedSteps}/3 Links Completed
                            </span>
                        </div>

                        <div className='grid grid-cols-3 gap-2'>
                            {[1, 2, 3].map((step) => {
                                const isDone = completedSteps >= step
                                const isCurrent = currentStepNumber === step && !isFullyRestored

                                return (
                                    <div
                                        key={step}
                                        className={`py-2 px-3 rounded-xl border text-center transition-all ${
                                            isDone
                                                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400 font-medium'
                                                : isCurrent
                                                  ? 'bg-blue-600/[0.15] border-blue-500/40 text-blue-200 font-semibold ring-1 ring-blue-500/30 shadow-sm'
                                                  : 'bg-white/[0.02] border-white/[0.04] text-zinc-500 font-normal'
                                        }`}
                                    >
                                        <div className='flex items-center justify-center gap-1.5 text-xs'>
                                            {isDone ? (
                                                <CheckCircle2 className='w-3.5 h-3.5 text-emerald-400 shrink-0' />
                                            ) : (
                                                <span
                                                    className={`w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center ${
                                                        isCurrent
                                                            ? 'bg-blue-500 text-white'
                                                            : 'bg-white/[0.06] text-zinc-400'
                                                    }`}
                                                >
                                                    {step}
                                                </span>
                                            )}
                                            <span>Link {step}</span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* Alerts */}
                    {errorMsg && (
                        <div className='mb-4 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 font-medium flex items-start gap-2 leading-relaxed'>
                            <AlertOctagon className='w-4 h-4 shrink-0 mt-0.5 text-rose-400' />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {successMsg && (
                        <div className='mb-4 p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-medium flex items-center gap-2'>
                            <CheckCircle2 className='w-4 h-4 shrink-0 text-emerald-400' />
                            <span>{successMsg}</span>
                        </div>
                    )}

                    {/* Active Step UI */}
                    {!isFullyRestored ? (
                        <div className='p-4 rounded-2xl bg-white/[0.02] border border-white/[0.06] space-y-3'>
                            <div className='flex items-center justify-between mb-1'>
                                <span className='text-xs font-semibold text-zinc-200 flex items-center gap-2'>
                                    <span className='w-5 h-5 rounded-full bg-blue-500/[0.15] text-blue-400 text-[10px] font-bold flex items-center justify-center border border-blue-500/30'>
                                        {currentStepNumber}
                                    </span>
                                    Open Sponsored Link #{currentStepNumber}
                                </span>
                                {session && !polling && (
                                    <span className='text-[10px] font-mono text-emerald-400 font-medium flex items-center gap-1'>
                                        <CheckCircle2 className='w-3 h-3' /> Link #{currentStepNumber} Active
                                    </span>
                                )}
                            </div>
                            <p className='text-xs text-zinc-400 leading-relaxed'>
                                Click below to start verification link #{currentStepNumber} of 3.
                                Complete the sponsor steps — your progress will advance automatically.
                            </p>

                            <button
                                type='button'
                                onClick={handleStartStepLink}
                                disabled={loadingLink || polling}
                                className='w-full py-2.5 px-4 rounded-xl bg-gradient-to-t from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white text-xs font-semibold shadow-lg shadow-blue-950/40 border border-blue-400/40 flex items-center justify-center gap-2 cursor-pointer transition active:scale-95 disabled:opacity-50'
                            >
                                {loadingLink ? (
                                    <>
                                        <RotateCw className='w-4 h-4 animate-spin' /> Generating
                                        Link #{currentStepNumber}...
                                    </>
                                ) : session ? (
                                    <>
                                        <ExternalLink className='w-4 h-4' /> Re-open Link #
                                        {currentStepNumber}
                                    </>
                                ) : (
                                    <>
                                        <ExternalLink className='w-4 h-4' /> Start Link #
                                        {currentStepNumber} of 3
                                    </>
                                )}
                            </button>

                            {/* Polling indicator */}
                            {polling && (
                                <div className='flex items-center gap-2 text-[11px] text-blue-300 bg-blue-500/10 px-3 py-2.5 rounded-xl border border-blue-500/20 animate-pulse'>
                                    <Loader2 className='w-3.5 h-3.5 text-blue-400 shrink-0 animate-spin' />
                                    <span>
                                        Waiting for link #{currentStepNumber} to complete… Progress
                                        will advance automatically.
                                    </span>
                                </div>
                            )}

                            {session && !polling && (
                                <div className='flex items-center gap-2 text-[11px] text-blue-300 bg-blue-500/10 px-3 py-1.5 rounded-lg border border-blue-500/20'>
                                    <Sparkles className='w-3.5 h-3.5 text-blue-400 shrink-0' />
                                    <span>
                                        Complete the sponsor steps in the new window. No code needed
                                        — your progress updates automatically.
                                    </span>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className='py-8 text-center space-y-3'>
                            <div className='w-14 h-14 rounded-full bg-emerald-500/[0.15] border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-950/50'>
                                <CheckCircle2 className='w-7 h-7' />
                            </div>
                            <h4 className='text-base font-bold text-zinc-100'>Server Unsuspended &amp; Booting!</h4>
                            <p className='text-xs text-zinc-400 max-w-sm mx-auto'>
                                All 3 links have been verified. Your VPS is being started and granted
                                72 hours of active time.
                            </p>
                        </div>
                    )}

                    {/* Anti-Bypass Footer */}
                    <div className='mt-4 flex items-center gap-1.5 text-[11px] text-zinc-500 justify-center'>
                        <ShieldAlert className='w-3.5 h-3.5 text-zinc-400 shrink-0' />
                        <span>Protected by Anti-Bypass Guard. Automated tools will be rejected.</span>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    )
}

export default SuspendedClaimBackModal
