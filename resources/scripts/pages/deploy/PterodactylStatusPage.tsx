import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
    CheckCircleIcon,
    XCircleIcon,
    ClockIcon,
    ArrowPathIcon,
    ClipboardDocumentIcon,
    ClipboardDocumentCheckIcon,
    ServerStackIcon,
    GlobeAltIcon,
    KeyIcon,
    ArrowTopRightOnSquareIcon,
} from '@heroicons/react/24/outline'
import { getPterodactylDeployStatus, type PterodactylDeployStatus } from '@/api/pterodactylDeploy'

// ── Status steps ─────────────────────────────────────────────────────────────
const STEPS = [
    { id: 'pending',      label: 'Order Received',           desc: 'Your order has been queued.' },
    { id: 'provisioning', label: 'Provisioning VM',          desc: 'Cloning base VM in Proxmox…' },
    { id: 'installing',   label: 'Installing Pterodactyl',   desc: 'Installing Panel, Wings, Docker & MariaDB (~5 min)…' },
    { id: 'complete',     label: 'Live & Ready',             desc: 'Your panel is up and running!' },
] as const

type DeployStatus = PterodactylDeployStatus['status']

const stepIndex = (s?: DeployStatus) => STEPS.findIndex(x => x.id === s)

// ── Copy button ───────────────────────────────────────────────────────────────
function CopyBtn({ value }: { value: string }) {
    const [done, setDone] = useState(false)
    const copy = () => {
        navigator.clipboard.writeText(value)
        setDone(true)
        setTimeout(() => setDone(false), 2000)
    }
    return (
        <button
            type='button'
            onClick={copy}
            title='Copy'
            className='ml-2 text-slate-400 hover:text-blue-400 transition-colors flex-shrink-0'
        >
            {done
                ? <ClipboardDocumentCheckIcon className='w-4 h-4 text-green-400' />
                : <ClipboardDocumentIcon className='w-4 h-4' />}
        </button>
    )
}

// ── Credential row ─────────────────────────────────────────────────────────────
function CredRow({ label, value, icon: Icon, link }: {
    label: string
    value: string
    icon: React.ComponentType<{ className?: string }>
    link?: boolean
}) {
    return (
        <div className='flex items-start gap-3 p-3.5 rounded-xl bg-black/50 border border-neutral-800'>
            <Icon className='w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5' />
            <div className='flex-1 min-w-0'>
                <p className='text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-0.5'>{label}</p>
                <div className='flex items-center gap-1'>
                    <span className='font-mono text-sm text-white break-all'>{value}</span>
                    <CopyBtn value={value} />
                    {link && (
                        <a
                            href={value.startsWith('http') ? value : `https://${value}`}
                            target='_blank'
                            rel='noreferrer'
                            className='ml-1 text-gray-400 hover:text-blue-400 transition-colors'
                        >
                            <ArrowTopRightOnSquareIcon className='w-4 h-4' />
                        </a>
                    )}
                </div>
            </div>
        </div>
    )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function PterodactylStatusPage() {
    const { deployId } = useParams<{ deployId: string }>()
    const navigate = useNavigate()
    const [status, setStatus] = useState<PterodactylDeployStatus | null>(null)
    const [error, setError]   = useState<string | null>(null)
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

    const poll = async () => {
        if (!deployId) return
        try {
            const data = await getPterodactylDeployStatus(Number(deployId))
            setStatus(data)
            if (data.status === 'complete' || data.status === 'failed') {
                if (intervalRef.current) clearInterval(intervalRef.current)
            }
        } catch (e: any) {
            const msg = e?.response?.data?.message || 'Failed to fetch deploy status.'
            setError(msg)
            if (intervalRef.current) clearInterval(intervalRef.current)
        }
    }

    useEffect(() => {
        poll()
        intervalRef.current = setInterval(poll, 10_000)
        return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
    }, [deployId])

    const current = status?.status
    const curIdx  = stepIndex(current)
    const failed  = current === 'failed'
    const done    = current === 'complete'
    const failedStepIdx = failed ? (curIdx >= 0 ? curIdx : 2) : -1

    return (
        <div className='min-h-screen flex items-start justify-center px-4 py-12'>
            {/* Background glow */}
            <div className='pointer-events-none fixed inset-0 overflow-hidden'>
                <div
                    className='absolute left-1/2 top-0 -translate-x-1/2 w-[700px] h-[700px] rounded-full opacity-20'
                    style={{ background: 'radial-gradient(circle, #3b30f5 0%, transparent 70%)' }}
                />
            </div>

            <div className='relative z-10 w-full max-w-2xl'>
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='text-center mb-10'
                >
                    <div className='inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-4'>
                        <ServerStackIcon className='w-4 h-4' />
                        Pterodactyl Auto-Deploy
                    </div>
                    <h1 className='text-3xl font-bold text-white mb-2'>
                        {done ? 'Your Panel is Ready!' : failed ? 'Installation Failed' : 'Installing Pterodactyl…'}
                    </h1>
                    <p className='text-slate-400 text-sm'>
                        Deploy ID: <span className='font-mono text-slate-300'>#{deployId}</span>
                    </p>
                </motion.div>

                {/* Fetch error */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className='mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm'
                    >
                        {error}
                    </motion.div>
                )}

                {/* Step tracker */}
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className='bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 border border-neutral-800 rounded-2xl p-6 mb-6 shadow-xl'
                >
                    <div className='space-y-5'>
                        {STEPS.map((step, i) => {
                            const isComplete = failed ? i < failedStepIdx : (done ? i <= curIdx : i < curIdx)
                            const isCurrent  = !failed && !done && i === curIdx
                            const isFailed   = failed && i === failedStepIdx

                            return (
                                <div key={step.id} className='flex items-start gap-4'>
                                    <div className='flex-shrink-0 mt-0.5'>
                                        {isComplete ? (
                                            <CheckCircleIcon className='w-6 h-6 text-emerald-400' />
                                        ) : isFailed ? (
                                            <XCircleIcon className='w-6 h-6 text-rose-400' />
                                        ) : isCurrent ? (
                                            <motion.div
                                                animate={{ rotate: 360 }}
                                                transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                                            >
                                                <ArrowPathIcon className='w-6 h-6 text-blue-400' />
                                            </motion.div>
                                        ) : (
                                            <ClockIcon className='w-6 h-6 text-neutral-600' />
                                        )}
                                    </div>
                                    <div className='flex-1'>
                                        <p className={`text-sm font-semibold ${
                                            isComplete ? 'text-emerald-400'
                                            : isFailed  ? 'text-rose-400'
                                            : isCurrent ? 'text-white'
                                            : 'text-gray-500'
                                        }`}>
                                            {step.label}
                                        </p>
                                        {isCurrent && (
                                            <p className='text-xs text-gray-400 mt-0.5'>{step.desc}</p>
                                        )}
                                        {isFailed && (
                                            <p className='text-xs text-rose-300/90 mt-0.5'>
                                                Installation halted at this stage — see diagnostics below.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {!done && !failed && !error && (
                        <p className='text-xs text-gray-500 mt-5 text-center'>
                            Auto-refreshing every 10 seconds — installation typically takes ~5 minutes.
                        </p>
                    )}
                </motion.div>

                {/* Installation failure diagnostics */}
                {failed && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className='mb-6 rounded-2xl border border-rose-500/[0.35] bg-neutral-900/90 p-5 space-y-3'
                    >
                        <div className='flex items-center justify-between gap-2'>
                            <div className='flex items-center gap-2 text-rose-300 font-semibold text-sm'>
                                <XCircleIcon className='w-5 h-5 text-rose-400 shrink-0' />
                                Installation Error Details
                            </div>
                            {status?.error && (
                                <div className='flex items-center text-xs text-gray-300'>
                                    <span className='mr-1'>Copy error</span>
                                    <CopyBtn value={status.error} />
                                </div>
                            )}
                        </div>
                        <pre className='max-h-72 overflow-auto rounded-xl bg-black/70 border border-neutral-800 p-3.5 text-xs font-mono text-rose-200 whitespace-pre-wrap break-words leading-relaxed'>
                            {status?.error || 'An unexpected error occurred during installation. Check /var/log/ptero-install.log on your VPS.'}
                        </pre>
                        <p className='text-xs text-gray-400'>
                            Your VPS remains accessible so you can inspect <code className='text-gray-200'>/var/log/ptero-install.log</code> via SSH or console.
                        </p>
                    </motion.div>
                )}

                {/* Credentials — shown only when complete */}
                <AnimatePresence>
                    {done && status?.credentials && (
                        <motion.div
                            key='creds'
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ delay: 0.2 }}
                            className='bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border border-blue-500/40 shadow-[0px_0px_28px_0px_rgba(9,0,255,0.22)] rounded-2xl p-6 mb-6'
                        >
                            <h2 className='text-lg font-bold text-white mb-4 flex items-center gap-2'>
                                <KeyIcon className='w-5 h-5 text-blue-400' />
                                Your Credentials
                            </h2>
                            <div className='space-y-3'>
                                <CredRow
                                    label='Panel URL'
                                    value={status.credentials.panel_url || `https://${status.panel_fqdn}`}
                                    icon={GlobeAltIcon}
                                    link
                                />
                                <CredRow
                                    label='Admin Email'
                                    value={status.credentials.admin_email}
                                    icon={ServerStackIcon}
                                />
                                <CredRow
                                    label='Admin Password'
                                    value={status.credentials.admin_password}
                                    icon={KeyIcon}
                                />
                                {status.wings_fqdn && (
                                    <CredRow
                                        label='Wings FQDN'
                                        value={status.wings_fqdn}
                                        icon={GlobeAltIcon}
                                        link
                                    />
                                )}
                            </div>
                            <div className='mt-5 p-4 rounded-xl bg-black/50 border border-neutral-800'>
                                {status.is_managed ? (
                                    <>
                                        <p className='text-xs font-semibold text-emerald-400 mb-1.5'>Cloudflare Tunnel &amp; DNS Ready</p>
                                        <p className='text-xs text-gray-400 leading-relaxed'>
                                            Your Cloudflare Tunnel and DNS records for <code className='text-blue-300'>{status.panel_fqdn}</code> and <code className='text-blue-300'>{status.wings_fqdn}</code> were configured automatically. Your Wings node will connect within 2 minutes.
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <p className='text-xs font-semibold text-gray-200 mb-2'>Next Steps (Cloudflare Tunnel)</p>
                                        <ol className='text-xs text-gray-400 space-y-1 list-decimal list-inside'>
                                            <li>In <strong className='text-gray-200'>Cloudflare Zero Trust → Tunnels → Public Hostnames</strong>, add <code className='text-blue-300'>{status.panel_fqdn}</code> → <code className='text-gray-200'>http://localhost:80</code> and <code className='text-blue-300'>{status.wings_fqdn}</code> → <code className='text-gray-200'>http://localhost:8080</code> (use <strong className='text-gray-200'>HTTP</strong>, not HTTPS).</li>
                                            <li>HTTPS runs on port 443 through Cloudflare Tunnel while Wings listens locally on port 8080 behind proxy.</li>
                                            <li>Log in to your panel with the credentials above — your Wings node will connect automatically within 2 minutes.</li>
                                        </ol>
                                        <div className='mt-3 pt-2.5 border-t border-neutral-800/80'>
                                            <a
                                                href='/guides/pterodactyl'
                                                target='_blank'
                                                rel='noreferrer'
                                                className='inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors'
                                            >
                                                Read the full setup guide →
                                            </a>
                                        </div>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Actions */}
                <div className='flex gap-3 justify-center flex-wrap'>
                    <button
                        type='button'
                        onClick={() => navigate('/')}
                        className='px-5 py-2.5 rounded-xl text-xs font-bold text-gray-300 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 transition-all cursor-pointer'
                    >
                        ← Back to Dashboard
                    </button>

                    {status?.server_uuid && (
                        <button
                            type='button'
                            onClick={() => navigate(`/servers/${status.server_uuid}/apps`)}
                            className='px-5 py-2.5 rounded-xl text-xs font-bold text-gray-200 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-blue-500/40 transition-all flex items-center gap-1.5 cursor-pointer'
                        >
                            <ServerStackIcon className='w-3.5 h-3.5 text-blue-400' />
                            Server Apps
                        </button>
                    )}

                    <a
                        href='/guides/pterodactyl'
                        target='_blank'
                        rel='noreferrer'
                        className='px-5 py-2.5 rounded-xl text-xs font-bold text-blue-300 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-blue-500/40 transition-all flex items-center gap-1.5'
                    >
                        Setup Guide
                        <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                    </a>

                    {done && status?.credentials && (
                        <a
                            href={status.credentials.panel_url || `https://${status.panel_fqdn}`}
                            target='_blank'
                            rel='noreferrer'
                            className='px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-lg shadow-blue-800/50 border border-blue-400 transition-all flex items-center gap-2'
                        >
                            Open Panel
                            <ArrowTopRightOnSquareIcon className='w-4 h-4' />
                        </a>
                    )}

                    {failed && status?.server_uuid && (
                        <button
                            type='button'
                            onClick={() => navigate(`/servers/${status.server_uuid}/apps`)}
                            className='px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-t from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 shadow-lg shadow-emerald-950/50 border border-emerald-400 transition-all flex items-center gap-2 cursor-pointer'
                        >
                            <ServerStackIcon className='w-4 h-4' />
                            Continue from Failed Step
                        </button>
                    )}

                    {failed && (
                        <button
                            type='button'
                            onClick={poll}
                            className='px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-lg shadow-blue-800/50 border border-blue-400 transition-all flex items-center gap-2 cursor-pointer'
                        >
                            <ArrowPathIcon className='w-4 h-4' />
                            Retry Check
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
