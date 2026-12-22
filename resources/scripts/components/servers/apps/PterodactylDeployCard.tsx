import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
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
    EyeIcon,
    EyeSlashIcon,
    WrenchScrewdriverIcon,
    CpuChipIcon,
    EnvelopeIcon,
    PlayIcon,
} from '@heroicons/react/24/outline'
import type { ServerPterodactylDeploy } from '@/api/server/apps'
import { cn } from '@/lib/utils'

const STEPS = [
    {
        id: 'pending',
        label: 'Order Queued',
        desc: 'Preparing Pterodactyl deployment job for this VPS…',
    },
    {
        id: 'provisioning',
        label: 'Preparing VPS',
        desc: 'Ensuring VPS power state, QEMU Guest Agent, and OS compatibility…',
    },
    {
        id: 'installing',
        label: 'Installing Pterodactyl',
        desc: 'Installing Panel, Wings, Docker, MariaDB & Cloudflare Tunnel (~5 min)…',
    },
    {
        id: 'complete',
        label: 'Live & Ready',
        desc: 'Your Pterodactyl Panel and Wings daemon are online!',
    },
] as const

type DeployStatus = ServerPterodactylDeploy['status']

const stepIndex = (s?: DeployStatus) => STEPS.findIndex(x => x.id === s)

function CopyButton({ value, label }: { value: string; label?: string }) {
    const [copied, setCopied] = useState(false)

    const handleCopy = () => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(value).catch(() => {})
        }
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <button
            type='button'
            onClick={handleCopy}
            title={label || 'Copy'}
            className='inline-flex items-center gap-1.5 text-gray-400 hover:text-blue-400 transition-colors shrink-0 cursor-pointer'
        >
            {label && <span className='text-xs font-medium'>{copied ? 'Copied' : label}</span>}
            {copied ? (
                <ClipboardDocumentCheckIcon className='w-4 h-4 text-emerald-400' />
            ) : (
                <ClipboardDocumentIcon className='w-4 h-4' />
            )}
        </button>
    )
}

function CredentialRow({
    label,
    value,
    icon: Icon,
    link,
    secret,
    badge,
}: {
    label: string
    value: string
    icon: React.ComponentType<{ className?: string }>
    link?: boolean
    secret?: boolean
    badge?: string
}) {
    const [revealed, setRevealed] = useState(true)
    const displayValue = secret && !revealed ? '•'.repeat(Math.min(value.length || 12, 20)) : value

    return (
        <div className='flex items-start gap-3 p-3.5 rounded-xl bg-black/50 border border-neutral-800'>
            <div className='w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0 mt-0.5'>
                <Icon className='w-4 h-4 text-blue-400' />
            </div>
            <div className='flex-1 min-w-0'>
                <div className='flex items-center gap-2 mb-0.5'>
                    <p className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                        {label}
                    </p>
                    {badge && (
                        <span className='text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 capitalize'>
                            {badge}
                        </span>
                    )}
                </div>
                <div className='flex items-center gap-2'>
                    <span className='font-mono text-sm text-white break-all'>{displayValue}</span>
                    {secret && (
                        <button
                            type='button'
                            onClick={() => setRevealed(v => !v)}
                            title={revealed ? 'Hide password' : 'Show password'}
                            className='text-gray-400 hover:text-white transition-colors shrink-0 cursor-pointer'
                        >
                            {revealed ? (
                                <EyeSlashIcon className='w-4 h-4' />
                            ) : (
                                <EyeIcon className='w-4 h-4' />
                            )}
                        </button>
                    )}
                    <CopyButton value={value} />
                    {link && (
                        <a
                            href={value.startsWith('http') ? value : `https://${value}`}
                            target='_blank'
                            rel='noreferrer'
                            title='Open in new tab'
                            className='text-gray-400 hover:text-blue-400 transition-colors shrink-0'
                        >
                            <ArrowTopRightOnSquareIcon className='w-4 h-4' />
                        </a>
                    )}
                </div>
            </div>
        </div>
    )
}

export interface PterodactylDeployCardProps {
    deploy: ServerPterodactylDeploy
    appInstallationEnabled: boolean
    onReconfigure?: () => void
    onRetry?: () => void
    onResume?: () => void
    resuming?: boolean
    resumeError?: string | null
    onRefresh?: () => void
    refreshing?: boolean
}

const PterodactylDeployCard = ({
    deploy,
    appInstallationEnabled,
    onReconfigure,
    onRetry,
    onResume,
    resuming = false,
    resumeError = null,
    onRefresh,
    refreshing = false,
}: PterodactylDeployCardProps) => {
    const status = deploy.status
    const isActive = status === 'pending' || status === 'provisioning' || status === 'installing'
    const isComplete = status === 'complete'
    const isFailed = status === 'failed'

    const curIdx = stepIndex(status)
    const failedStepIdx = isFailed ? (curIdx >= 0 ? curIdx : 2) : -1

    const panelUrl =
        deploy.credentials?.panel_url ||
        (deploy.panel_fqdn ? `https://${deploy.panel_fqdn}` : null)

    return (
        <div className='space-y-6'>
            {/* Header Summary Card */}
            <div className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 p-5 shadow-xl'>
                <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                    <div className='flex items-start gap-3.5'>
                        <div
                            className={cn(
                                'w-11 h-11 rounded-xl border flex items-center justify-center shrink-0',
                                isComplete
                                    ? 'bg-emerald-500/[0.15] border-emerald-500/[0.35] text-emerald-400'
                                    : isFailed
                                    ? 'bg-rose-500/[0.15] border-rose-500/[0.35] text-rose-400'
                                    : 'bg-blue-500/[0.15] border-blue-500/[0.35] text-blue-400'
                            )}
                        >
                            <ServerStackIcon className='w-5 h-5' />
                        </div>
                        <div className='min-w-0'>
                            <div className='flex flex-wrap items-center gap-2'>
                                <h2 className='text-base font-bold text-white'>
                                    Pterodactyl Panel + Wings
                                </h2>
                                {isComplete && (
                                    <span className='inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/[0.15] text-emerald-400 border border-emerald-500/30'>
                                        <span className='w-1.5 h-1.5 rounded-full bg-emerald-400' />
                                        Active
                                    </span>
                                )}
                                {isActive && (
                                    <span className='inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/[0.15] text-blue-300 border border-blue-500/30'>
                                        <ArrowPathIcon className='w-3 h-3 animate-spin' />
                                        {status === 'pending'
                                            ? 'Queued'
                                            : status === 'provisioning'
                                            ? 'Preparing VPS'
                                            : 'Installing'}
                                    </span>
                                )}
                                {isFailed && (
                                    <span className='inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-rose-500/[0.15] text-rose-300 border border-rose-500/30'>
                                        <XCircleIcon className='w-3 h-3' />
                                        Failed
                                    </span>
                                )}
                                <span className='text-[10px] font-semibold px-2 py-0.5 rounded-md bg-neutral-800 text-gray-300 border border-neutral-700'>
                                    {deploy.is_managed ? 'Vertex Managed DNS' : 'Custom Cloudflare Tunnel'}
                                </span>
                            </div>
                            <p className='text-xs text-gray-400 mt-1'>
                                Deploy <span className='font-mono text-gray-300'>#{deploy.id}</span>
                                {deploy.panel_fqdn && (
                                    <>
                                        {' · '}
                                        <span className='font-mono text-blue-300'>
                                            {deploy.panel_fqdn}
                                        </span>
                                    </>
                                )}
                            </p>
                        </div>
                    </div>

                    <div className='flex flex-wrap items-center gap-2 shrink-0'>
                        {onRefresh && (
                            <button
                                type='button'
                                onClick={onRefresh}
                                disabled={refreshing}
                                className='py-2 px-3.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-gray-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50'
                            >
                                <ArrowPathIcon
                                    className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')}
                                />
                                Refresh
                            </button>
                        )}
                        <Link
                            to={`/deploy/pterodactyl/${deploy.id}`}
                            className='py-2 px-3.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-gray-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition'
                        >
                            Status Page
                            <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                        </Link>
                        {isComplete && panelUrl && (
                            <a
                                href={panelUrl}
                                target='_blank'
                                rel='noreferrer'
                                className='py-2 px-4 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 border border-blue-400 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-lg shadow-blue-900/40 transition active:scale-95'
                            >
                                Open Panel
                                <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                            </a>
                        )}
                    </div>
                </div>
            </div>

            {/* Live 4-Step Progress Tracker (shown while installing or failed) */}
            {(isActive || isFailed) && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/80 to-neutral-900 p-6 shadow-xl'
                >
                    <div className='space-y-5'>
                        {STEPS.map((step, i) => {
                            const isStepComplete = isFailed
                                ? i < failedStepIdx
                                : i < curIdx
                            const isCurrent = !isFailed && i === curIdx
                            const isStepFailed = isFailed && i === failedStepIdx

                            return (
                                <div key={step.id} className='flex items-start gap-4'>
                                    <div className='shrink-0 mt-0.5'>
                                        {isStepComplete ? (
                                            <CheckCircleIcon className='w-6 h-6 text-emerald-400' />
                                        ) : isStepFailed ? (
                                            <XCircleIcon className='w-6 h-6 text-rose-400' />
                                        ) : isCurrent ? (
                                            <motion.div
                                                animate={{ rotate: 360 }}
                                                transition={{
                                                    repeat: Infinity,
                                                    duration: 1.5,
                                                    ease: 'linear',
                                                }}
                                            >
                                                <ArrowPathIcon className='w-6 h-6 text-blue-400' />
                                            </motion.div>
                                        ) : (
                                            <ClockIcon className='w-6 h-6 text-neutral-600' />
                                        )}
                                    </div>
                                    <div className='flex-1'>
                                        <p
                                            className={cn(
                                                'text-sm font-semibold',
                                                isStepComplete
                                                    ? 'text-emerald-400'
                                                    : isStepFailed
                                                    ? 'text-rose-400'
                                                    : isCurrent
                                                    ? 'text-white'
                                                    : 'text-gray-500'
                                            )}
                                        >
                                            {step.label}
                                        </p>
                                        {isCurrent && (
                                            <p className='text-xs text-gray-400 mt-0.5'>
                                                {step.desc}
                                            </p>
                                        )}
                                        {isStepFailed && (
                                            <p className='text-xs text-rose-300/90 mt-0.5'>
                                                Installation halted at this stage — inspect the error diagnostics below.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {isActive && (
                        <div className='mt-5 pt-4 border-t border-neutral-800/90 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400'>
                            <span>
                                Auto-refreshing every 10 seconds — installation typically takes ~5 minutes.
                            </span>
                            <span className='font-mono text-[11px] text-gray-500'>
                                Safe to leave this page; install continues in the background.
                            </span>
                        </div>
                    )}
                </motion.div>
            )}

            {/* Failure Diagnostics */}
            {isFailed && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='rounded-2xl border border-rose-500/[0.35] bg-neutral-900/90 p-5 space-y-4'
                >
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                        <div className='flex items-center gap-2 text-rose-300 font-semibold text-sm'>
                            <XCircleIcon className='w-5 h-5 text-rose-400 shrink-0' />
                            Installation Error Details
                        </div>
                        {deploy.error && <CopyButton value={deploy.error} label='Copy error' />}
                    </div>

                    <pre className='max-h-72 overflow-auto rounded-xl bg-black/70 border border-neutral-800 p-3.5 text-xs font-mono text-rose-200 whitespace-pre-wrap break-words leading-relaxed'>
                        {deploy.error ||
                            'An unexpected error occurred during installation. Check /var/log/ptero-install.log on your VPS.'}
                    </pre>

                    {resumeError && (
                        <div className='flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/[0.35] px-3.5 py-2.5 text-xs text-rose-200'>
                            <XCircleIcon className='w-4 h-4 text-rose-400 shrink-0 mt-0.5' />
                            <span>{resumeError}</span>
                        </div>
                    )}

                    <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-neutral-800/80'>
                        <div className='text-xs text-gray-400 space-y-0.5'>
                            <p>
                                Your VPS remains accessible so you can inspect{' '}
                                <code className='text-gray-200 font-mono'>
                                    /var/log/ptero-install.log
                                </code>{' '}
                                via SSH or console.
                            </p>
                            {deploy.can_resume && appInstallationEnabled && onResume && (
                                <p className='text-[11px] text-emerald-300/90'>
                                    Already-completed packages and steps will be skipped automatically when continuing.
                                </p>
                            )}
                        </div>

                        {appInstallationEnabled && (onResume || onRetry) ? (
                            <div className='flex flex-wrap items-center gap-2 shrink-0'>
                                {deploy.can_resume && onResume && (
                                    <button
                                        type='button'
                                        onClick={onResume}
                                        disabled={resuming}
                                        className='py-2.5 px-5 rounded-xl bg-gradient-to-t from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 border border-emerald-400 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 transition cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'
                                    >
                                        {resuming ? (
                                            <>
                                                <ArrowPathIcon className='w-4 h-4 animate-spin' />
                                                Continuing…
                                            </>
                                        ) : (
                                            <>
                                                <PlayIcon className='w-4 h-4' />
                                                {deploy.failed_step
                                                    ? `Continue from ${deploy.failed_step}`
                                                    : 'Continue Installation'}
                                            </>
                                        )}
                                    </button>
                                )}
                                {onRetry && (
                                    <button
                                        type='button'
                                        onClick={onRetry}
                                        disabled={resuming}
                                        className={cn(
                                            'py-2.5 px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-50',
                                            deploy.can_resume && onResume
                                                ? 'bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-gray-200 hover:text-white'
                                                : 'bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 border border-blue-400 text-white shadow-lg shadow-blue-900/40'
                                        )}
                                    >
                                        <ArrowPathIcon className='w-4 h-4' />
                                        {deploy.can_resume && onResume
                                            ? 'Edit Settings & Retry'
                                            : 'Retry Installation'}
                                    </button>
                                )}
                            </div>
                        ) : (
                            <span className='text-xs text-gray-500'>
                                Retries are currently disabled by administrator.
                            </span>
                        )}
                    </div>
                </motion.div>
            )}

            {/* Complete: Saved Credentials & Reconfigure Action */}
            {isComplete && (
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className='rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-800/95 to-neutral-900 border border-blue-500/40 shadow-[0px_0px_28px_0px_rgba(9,0,255,0.18)] p-6 space-y-5'
                >
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                        <h3 className='text-base font-bold text-white flex items-center gap-2'>
                            <KeyIcon className='w-5 h-5 text-blue-400' />
                            Saved Panel Credentials
                        </h3>
                        <a
                            href='/guides/pterodactyl'
                            target='_blank'
                            rel='noreferrer'
                            className='text-xs font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 transition-colors'
                        >
                            Setup Guide
                            <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                        </a>
                    </div>

                    {deploy.credentials ? (
                        <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                            <CredentialRow
                                label='Panel URL'
                                value={
                                    deploy.credentials.panel_url ||
                                    `https://${deploy.panel_fqdn}`
                                }
                                icon={GlobeAltIcon}
                                link
                            />
                            <CredentialRow
                                label='Admin Email'
                                value={deploy.credentials.admin_email}
                                icon={EnvelopeIcon}
                            />
                            <CredentialRow
                                label='Admin Password'
                                value={deploy.credentials.admin_password}
                                icon={KeyIcon}
                                secret
                            />
                            {deploy.wings_fqdn && (
                                <CredentialRow
                                    label='Wings FQDN'
                                    value={deploy.wings_fqdn}
                                    icon={ServerStackIcon}
                                    link
                                />
                            )}
                            {deploy.credentials.node_id !== undefined &&
                                deploy.credentials.node_id !== null && (
                                    <CredentialRow
                                        label='Wings Node ID'
                                        value={`#${deploy.credentials.node_id}`}
                                        icon={CpuChipIcon}
                                        badge={deploy.credentials.node_status || undefined}
                                    />
                                )}
                        </div>
                    ) : (
                        <p className='text-xs text-gray-400'>
                            Panel installed at{' '}
                            <span className='font-mono text-white'>
                                {panelUrl || deploy.panel_fqdn}
                            </span>
                            .
                        </p>
                    )}

                    {/* Cloudflare Info Box */}
                    <div className='p-4 rounded-xl bg-black/50 border border-neutral-800'>
                        {deploy.is_managed ? (
                            <>
                                <p className='text-xs font-semibold text-emerald-400 mb-1'>
                                    Cloudflare Tunnel &amp; DNS Active
                                </p>
                                <p className='text-xs text-gray-400 leading-relaxed'>
                                    Your managed Cloudflare Tunnel and DNS records for{' '}
                                    <code className='text-blue-300 font-mono'>
                                        {deploy.panel_fqdn}
                                    </code>{' '}
                                    and{' '}
                                    <code className='text-blue-300 font-mono'>
                                        {deploy.wings_fqdn}
                                    </code>{' '}
                                    are configured automatically.
                                </p>
                            </>
                        ) : (
                            <>
                                <p className='text-xs font-semibold text-gray-200 mb-1.5'>
                                    Custom Cloudflare Tunnel Routing
                                </p>
                                <p className='text-xs text-gray-400 leading-relaxed'>
                                    Ensure Cloudflare Zero Trust → Tunnels → Public Hostnames routes{' '}
                                    <code className='text-blue-300 font-mono'>
                                        {deploy.panel_fqdn}
                                    </code>{' '}
                                    → <code className='text-gray-200 font-mono'>http://localhost:80</code>{' '}
                                    and{' '}
                                    <code className='text-blue-300 font-mono'>
                                        {deploy.wings_fqdn}
                                    </code>{' '}
                                    → <code className='text-gray-200 font-mono'>http://localhost:8080</code>{' '}
                                    using <strong className='text-gray-200'>HTTP</strong> (not HTTPS).
                                </p>
                            </>
                        )}
                    </div>

                    {/* Footer Actions */}
                    <div className='flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-800/80'>
                        <div className='flex flex-wrap items-center gap-2.5'>
                            {panelUrl && (
                                <a
                                    href={panelUrl}
                                    target='_blank'
                                    rel='noreferrer'
                                    className='py-2.5 px-5 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 border border-blue-400 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-blue-900/40 transition active:scale-95'
                                >
                                    Open Panel
                                    <ArrowTopRightOnSquareIcon className='w-4 h-4' />
                                </a>
                            )}
                        </div>

                        {appInstallationEnabled && onReconfigure ? (
                            <button
                                type='button'
                                onClick={onReconfigure}
                                className='py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-amber-500/40 text-gray-300 hover:text-amber-200 text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer'
                            >
                                <WrenchScrewdriverIcon className='w-4 h-4 text-amber-400' />
                                Reconfigure / Re-install
                            </button>
                        ) : !appInstallationEnabled ? (
                            <span className='text-xs text-gray-500'>
                                Re-installation disabled by administrator.
                            </span>
                        ) : null}
                    </div>
                </motion.div>
            )}
        </div>
    )
}

export default PterodactylDeployCard
