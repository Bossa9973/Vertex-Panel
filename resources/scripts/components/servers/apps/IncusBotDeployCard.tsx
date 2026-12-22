import { useState } from 'react'
import { motion } from 'framer-motion'
import {
    ArrowPathIcon,
    CheckCircleIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    ClockIcon,
    CommandLineIcon,
    ShieldCheckIcon,
    WrenchScrewdriverIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline'

import type { ServerIncusBotDeploy } from '@/api/server/apps'

const STEPS = [
    {
        id: 'pending',
        label: 'Order Queued',
        desc: 'Installation request queued for this VPS.',
    },
    {
        id: 'provisioning',
        label: 'Preparing VPS',
        desc: 'Starting VPS (if stopped) and connecting via QEMU Guest Agent…',
    },
    {
        id: 'installing',
        label: 'Installing Incus & Encrypted Bot',
        desc: 'Setting up Incus, encrypted runtime, systemd unit & optional VMGuard (~3–5 min)…',
    },
    {
        id: 'complete',
        label: 'Live & Running',
        desc: 'Your Incus Discord VPS Bot is online!',
    },
] as const

const stepIndex = (s?: ServerIncusBotDeploy['status']) =>
    STEPS.findIndex(x => x.id === s)

function CopyBtn({ value }: { value: string }) {
    const [done, setDone] = useState(false)
    const copy = () => {
        navigator.clipboard?.writeText(value)
        setDone(true)
        setTimeout(() => setDone(false), 2000)
    }
    return (
        <button
            type='button'
            onClick={copy}
            title='Copy'
            className='ml-1.5 text-slate-400 hover:text-blue-400 transition-colors shrink-0 cursor-pointer'
        >
            {done ? (
                <ClipboardDocumentCheckIcon className='w-4 h-4 text-emerald-400' />
            ) : (
                <ClipboardDocumentIcon className='w-4 h-4' />
            )}
        </button>
    )
}

interface Props {
    deploy: ServerIncusBotDeploy
    appInstallationEnabled: boolean
    onReconfigure?: () => void
    onRetry?: () => void
    onRefresh: () => void
    refreshing?: boolean
}

const IncusBotDeployCard = ({
    deploy,
    appInstallationEnabled,
    onReconfigure,
    onRetry,
    onRefresh,
    refreshing = false,
}: Props) => {
    const current = deploy.status
    const curIdx = stepIndex(current)
    const failed = current === 'failed'
    const done = current === 'complete'
    const active =
        current === 'pending' ||
        current === 'provisioning' ||
        current === 'installing'
    const failedStepIdx = failed ? (curIdx >= 0 ? curIdx : 2) : -1

    return (
        <div className='space-y-5'>
            {/* Header + Action bar */}
            <div className='rounded-2xl border border-neutral-800 bg-neutral-900/75 backdrop-blur-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                <div className='flex items-start gap-3.5'>
                    <div className='w-11 h-11 rounded-xl bg-indigo-500/[0.15] border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0'>
                        <CommandLineIcon className='w-5 h-5' />
                    </div>
                    <div>
                        <div className='flex flex-wrap items-center gap-2'>
                            <h2 className='text-base font-bold text-white'>
                                Incus VPS Discord Bot + VMGuard
                            </h2>
                            {done && (
                                <span className='text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/[0.15] text-emerald-400 border border-emerald-500/30 font-semibold'>
                                    Running
                                </span>
                            )}
                            {active && (
                                <span className='text-[10px] px-2.5 py-0.5 rounded-full bg-blue-500/[0.15] text-blue-300 border border-blue-500/30 font-semibold'>
                                    Installing…
                                </span>
                            )}
                            {failed && (
                                <span className='text-[10px] px-2.5 py-0.5 rounded-full bg-rose-500/[0.15] text-rose-300 border border-rose-500/30 font-semibold'>
                                    Failed
                                </span>
                            )}
                        </div>
                        <p className='text-xs text-gray-400 mt-0.5'>
                            Deploy <span className='font-mono text-gray-300'>#{deploy.id}</span>
                            {deploy.guild_id ? (
                                <>
                                    {' '}
                                    · Guild{' '}
                                    <span className='font-mono text-indigo-300'>
                                        {deploy.guild_id}
                                    </span>
                                </>
                            ) : null}
                        </p>
                    </div>
                </div>

                <div className='flex flex-wrap items-center gap-2 shrink-0'>
                    <button
                        type='button'
                        onClick={onRefresh}
                        disabled={refreshing}
                        className='py-2 px-3.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-gray-200 hover:text-white inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50'
                    >
                        <ArrowPathIcon
                            className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                        />
                        Refresh
                    </button>

                    {done && appInstallationEnabled && onReconfigure && (
                        <button
                            type='button'
                            onClick={onReconfigure}
                            className='py-2 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 hover:border-blue-500/40 text-xs font-bold text-blue-300 hover:text-white inline-flex items-center gap-1.5 transition cursor-pointer'
                        >
                            <WrenchScrewdriverIcon className='w-3.5 h-3.5' />
                            Reconfigure / Re-install
                        </button>
                    )}

                    {failed && appInstallationEnabled && onRetry && (
                        <button
                            type='button'
                            onClick={onRetry}
                            className='py-2 px-4 rounded-xl bg-gradient-to-t from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 border border-blue-400 text-xs font-bold text-white inline-flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-blue-900/40'
                        >
                            <ArrowPathIcon className='w-3.5 h-3.5' />
                            Retry Installation
                        </button>
                    )}
                </div>
            </div>

            {/* Progress Stepper (when active or failed) */}
            {(active || failed) && (
                <div className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/80 to-neutral-900 p-6'>
                    <div className='space-y-5'>
                        {STEPS.map((step, i) => {
                            const isComplete = failed
                                ? i < failedStepIdx
                                : done
                                ? i <= curIdx
                                : i < curIdx
                            const isCurrent = !failed && !done && i === curIdx
                            const isFailed = failed && i === failedStepIdx

                            return (
                                <div key={step.id} className='flex items-start gap-4'>
                                    <div className='shrink-0 mt-0.5'>
                                        {isComplete ? (
                                            <CheckCircleIcon className='w-6 h-6 text-emerald-400' />
                                        ) : isFailed ? (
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
                                            className={`text-sm font-semibold ${
                                                isComplete
                                                    ? 'text-emerald-400'
                                                    : isFailed
                                                    ? 'text-rose-400'
                                                    : isCurrent
                                                    ? 'text-white'
                                                    : 'text-gray-500'
                                            }`}
                                        >
                                            {step.label}
                                        </p>
                                        {isCurrent && (
                                            <p className='text-xs text-gray-400 mt-0.5'>
                                                {step.desc}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                    {active && (
                        <p className='text-xs text-gray-500 mt-5 text-center'>
                            Auto-refreshing every 10 seconds — installation typically takes ~3–5 minutes.
                        </p>
                    )}
                </div>
            )}

            {/* Failure Diagnostics */}
            {failed && (
                <div className='rounded-2xl border border-rose-500/[0.35] bg-neutral-900/90 p-5 space-y-3'>
                    <div className='flex items-center justify-between gap-2'>
                        <div className='flex items-center gap-2 text-rose-300 font-semibold text-sm'>
                            <XCircleIcon className='w-5 h-5 text-rose-400 shrink-0' />
                            Installation Error Details
                        </div>
                        {deploy.error && (
                            <div className='flex items-center text-xs text-gray-300'>
                                <span>Copy error</span>
                                <CopyBtn value={deploy.error} />
                            </div>
                        )}
                    </div>
                    <pre className='max-h-72 overflow-auto rounded-xl bg-black/70 border border-neutral-800 p-3.5 text-xs font-mono text-rose-200 whitespace-pre-wrap break-words leading-relaxed'>
                        {deploy.error ||
                            'An unexpected error occurred during installation. Check /var/log/incus-bot-install.log on your VPS.'}
                    </pre>
                </div>
            )}

            {/* Live Deployment Summary */}
            {done && (
                <div className='rounded-2xl border border-indigo-500/[0.35] bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 p-6 space-y-4'>
                    <div className='flex items-center gap-2'>
                        <ShieldCheckIcon className='w-5 h-5 text-emerald-400' />
                        <h3 className='text-sm font-bold text-white'>
                            Active Bot &amp; Security Runtime
                        </h3>
                    </div>

                    <div className='grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs'>
                        <div className='p-3.5 rounded-xl bg-black/50 border border-neutral-800'>
                            <p className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                Discord Guild ID
                            </p>
                            <p className='font-mono text-sm text-white mt-1'>
                                {deploy.summary?.guild_id || deploy.guild_id || 'Configured'}
                            </p>
                        </div>
                        <div className='p-3.5 rounded-xl bg-black/50 border border-neutral-800'>
                            <p className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                Incus Runtime
                            </p>
                            <p className='font-mono text-sm text-emerald-400 mt-1'>
                                {deploy.summary?.incus_version || 'Active'}
                            </p>
                            <p className='text-[10px] text-gray-500 mt-0.5'>
                                Containers Ready ·{' '}
                                {deploy.summary?.kvm_available
                                    ? 'Nested KVM Available'
                                    : 'Containers Only (no /dev/kvm)'}
                            </p>
                        </div>
                        <div className='p-3.5 rounded-xl bg-black/50 border border-neutral-800'>
                            <p className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                Security &amp; Access
                            </p>
                            <p className='text-xs text-white font-semibold mt-1'>
                                tmate Terminal · Port Forwarding OFF
                            </p>
                            <p className='text-[10px] text-gray-500 mt-0.5'>
                                {deploy.install_vmguard
                                    ? `VMGuard: ${deploy.vmguard_mode}`
                                    : 'VMGuard: Disabled'}
                            </p>
                        </div>
                    </div>

                    <div className='p-4 rounded-xl bg-black/[0.45] border border-neutral-800 text-xs text-gray-400 space-y-1.5 leading-relaxed'>
                        <p className='font-semibold text-gray-200'>Quick Start in Discord</p>
                        <ul className='list-disc list-inside space-y-1'>
                            <li>
                                Run <code className='text-indigo-300 font-mono'>/create</code> as an Admin to launch Ubuntu 24.04 Incus containers for your members.
                            </li>
                            <li>
                                Members run <code className='text-indigo-300 font-mono'>/manage</code> and click <strong className='text-white'>Terminal (tmate)</strong> for an instant private SSH &amp; web terminal (zero host ports opened).
                            </li>
                            <li>
                                Inspect service logs anytime via <code className='text-gray-200 font-mono'>journalctl -u vertex-incus-bot -f</code>.
                            </li>
                        </ul>
                    </div>
                </div>
            )}
        </div>
    )
}

export default IncusBotDeployCard
