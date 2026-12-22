import { useEffect, useRef, useState } from 'react'
import {
    ArrowPathIcon,
    CheckCircleIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    CommandLineIcon,
    ExclamationTriangleIcon,
    EyeIcon,
    EyeSlashIcon,
    LockClosedIcon,
    ShieldCheckIcon,
    SparklesIcon,
} from '@heroicons/react/24/outline'

import { httpErrorToHuman } from '@/api/http'
import {
    installServerIncusBot,
    startServerIncusBotUnlock,
    type AppAdUnlockStatus,
    type IncusBotPreflightResult,
    type ServerIncusBotDefaults,
    type ServerIncusBotDeploy,
} from '@/api/server/apps'

interface Props {
    serverUuid: string
    defaults: ServerIncusBotDefaults
    adUnlock: AppAdUnlockStatus
    preflight: IncusBotPreflightResult | null
    preflightLoading: boolean
    preflightError: string | null
    onRecheckPreflight: () => void
    onRefreshState: () => Promise<void>
    priorDeploy: ServerIncusBotDeploy | null
    isReinstall: boolean
    onCancel?: () => void
    onInstalled: (deploy: ServerIncusBotDeploy) => void
}

const QGA_FIX_CMD =
    'apt update && apt install -y qemu-guest-agent && systemctl enable --now qemu-guest-agent'

const SNOWFLAKE_RE = /^\d{15,21}$/

const extractDiscordAppId = (token: string): string | null => {
    const first = token.trim().split('.')[0]
    if (!first || first.length < 16) return null
    try {
        const normalized = first.replace(/-/g, '+').replace(/_/g, '/')
        const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
        const decoded = atob(padded).trim()
        return SNOWFLAKE_RE.test(decoded) ? decoded : null
    } catch {
        return null
    }
}

const IncusBotInstallForm = ({
    serverUuid,
    defaults,
    adUnlock,
    preflight,
    preflightLoading,
    preflightError,
    onRecheckPreflight,
    onRefreshState,
    priorDeploy,
    isReinstall,
    onCancel,
    onInstalled,
}: Props) => {
    const [discordToken, setDiscordToken] = useState('')
    const [showToken, setShowToken] = useState(false)
    const [guildId, setGuildId] = useState(priorDeploy?.guild_id || '')
    const [mainAdminId, setMainAdminId] = useState(defaults.main_admin_id || '')
    const [adminRoleId, setAdminRoleId] = useState('')
    const [installVmguard, setInstallVmguard] = useState(
        priorDeploy?.install_vmguard ?? defaults.install_vmguard
    )
    const [vmguardWebhookUrl, setVmguardWebhookUrl] = useState('')
    const [vmguardMode, setVmguardMode] = useState<'ALERT_ONLY' | 'TERMINATE_CONFIRMED'>(
        priorDeploy?.vmguard_mode === 'TERMINATE_CONFIRMED'
            ? 'TERMINATE_CONFIRMED'
            : 'ALERT_ONLY'
    )
    const [showAdvanced, setShowAdvanced] = useState(false)
    const [logChannelId, setLogChannelId] = useState('')
    const [freeUptimeSeconds, setFreeUptimeSeconds] = useState(
        String(defaults.free_uptime_seconds ?? 3600)
    )
    const [prefixEnabled, setPrefixEnabled] = useState(defaults.prefix_commands_enabled ?? true)
    const [commandPrefix, setCommandPrefix] = useState(defaults.command_prefix || '!')
    const [confirmReinstall, setConfirmReinstall] = useState(false)

    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [copiedQga, setCopiedQga] = useState(false)

    // 3-Link Shrinkme Ad Unlock state
    const [unlockLoading, setUnlockLoading] = useState(false)
    const [unlockError, setUnlockError] = useState<string | null>(null)
    const [waitingForLink, setWaitingForLink] = useState(false)
    const nonceRef = useRef<string | null>(null)
    const activeTokenRef = useRef<string | null>(null)

    // BroadcastChannel handshake so ActivityClaimPage receives client_nonce seamlessly
    useEffect(() => {
        if (typeof BroadcastChannel === 'undefined') return
        const channel = new BroadcastChannel('vertex_activity_handshake')
        channel.onmessage = evt => {
            if (
                evt.data?.type === 'CHALLENGE_REQUEST' &&
                nonceRef.current &&
                (!activeTokenRef.current || evt.data?.session === activeTokenRef.current)
            ) {
                channel.postMessage({
                    type: 'CHALLENGE_RESPONSE',
                    clientNonce: nonceRef.current,
                    session: evt.data?.session,
                })
            }
        }
        return () => channel.close()
    }, [])

    // Poll unlock status while user is completing a sponsored link
    useEffect(() => {
        if (!waitingForLink || adUnlock.unlocked) return
        const timer = setInterval(() => {
            onRefreshState().catch(() => {})
        }, 3000)
        return () => clearInterval(timer)
    }, [waitingForLink, adUnlock.unlocked, onRefreshState])

    useEffect(() => {
        if (adUnlock.unlocked && waitingForLink) {
            setWaitingForLink(false)
        }
    }, [adUnlock.unlocked, waitingForLink])

    const handleStartAdLink = async () => {
        setUnlockLoading(true)
        setUnlockError(null)
        try {
            const bytes = new Uint8Array(24)
            crypto.getRandomValues(bytes)
            const nonce = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
            nonceRef.current = nonce

            const session = await startServerIncusBotUnlock(serverUuid, nonce)
            activeTokenRef.current = session.token
            try {
                localStorage.setItem(`vertex_activity_client_nonce_${session.token}`, nonce)
                localStorage.setItem('vertex_activity_client_nonce', nonce)
            } catch {}

            setWaitingForLink(true)
            window.open(session.shrinkme_url, '_blank', 'noopener')
        } catch (err: any) {
            setUnlockError(httpErrorToHuman(err) || 'Failed to generate sponsored link.')
        } finally {
            setUnlockLoading(false)
        }
    }

    const formValid =
        adUnlock.unlocked &&
        Boolean(preflight?.can_install) &&
        discordToken.trim().length >= 40 &&
        SNOWFLAKE_RE.test(guildId.trim()) &&
        SNOWFLAKE_RE.test(mainAdminId.trim()) &&
        SNOWFLAKE_RE.test(adminRoleId.trim()) &&
        (!logChannelId.trim() || SNOWFLAKE_RE.test(logChannelId.trim())) &&
        (!isReinstall || confirmReinstall)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formValid || submitting) return

        setSubmitting(true)
        setSubmitError(null)
        try {
            const res = await installServerIncusBot(serverUuid, {
                discord_token: discordToken.trim(),
                guild_id: guildId.trim(),
                main_admin_id: mainAdminId.trim(),
                admin_role_id: adminRoleId.trim(),
                log_channel_id: logChannelId.trim() || undefined,
                free_uptime_seconds: Math.max(0, Number(freeUptimeSeconds) || 3600),
                prefix_commands_enabled: prefixEnabled,
                command_prefix: commandPrefix.trim() || '!',
                install_vmguard: installVmguard,
                vmguard_webhook_url: vmguardWebhookUrl.trim() || undefined,
                vmguard_mode: vmguardMode,
                confirm_reinstall: isReinstall ? confirmReinstall : undefined,
            })
            onInstalled(res.deploy)
        } catch (err: any) {
            setSubmitError(
                err?.response?.data?.message ||
                    httpErrorToHuman(err) ||
                    'Failed to start Incus Bot installation.'
            )
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className='space-y-5'>
            {/* 3-Link Shrinkme Unlock Gate (Free VPSes only) */}
            {adUnlock.required && !adUnlock.unlocked ? (
                <div className='rounded-2xl border border-amber-500/40 bg-amber-950/20 p-5 space-y-3.5'>
                    <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-2'>
                        <div className='flex items-start gap-3'>
                            <div className='w-10 h-10 rounded-xl bg-amber-500/[0.15] border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0'>
                                <LockClosedIcon className='w-5 h-5' />
                            </div>
                            <div>
                                <h3 className='text-sm font-bold text-amber-200'>
                                    Complete {adUnlock.links_required} Sponsored Links to Unlock on Free VPS
                                </h3>
                                <p className='text-xs text-amber-200/75 mt-0.5'>
                                    Free VPS servers require completing 3 short sponsored links to unlock the encrypted Incus Discord Bot installer. Paid VPS plans unlock immediately.
                                </p>
                            </div>
                        </div>
                        <span className='px-3 py-1 rounded-full text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/[0.35] shrink-0 w-fit'>
                            {adUnlock.display} Links
                        </span>
                    </div>

                    <div className='w-full h-2 rounded-full bg-black/60 border border-neutral-800 overflow-hidden'>
                        <div
                            className='h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-300'
                            style={{
                                width: `${Math.min(
                                    100,
                                    (adUnlock.completed / Math.max(1, adUnlock.links_required)) * 100
                                )}%`,
                            }}
                        />
                    </div>

                    {unlockError && (
                        <p className='text-xs text-rose-300 font-medium'>{unlockError}</p>
                    )}

                    <div className='flex flex-wrap items-center gap-2.5'>
                        <button
                            type='button'
                            onClick={handleStartAdLink}
                            disabled={unlockLoading}
                            className='py-2 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-neutral-950 font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50'
                        >
                            <SparklesIcon className='w-4 h-4' />
                            {unlockLoading
                                ? 'Generating Link…'
                                : `Open Sponsored Link (${adUnlock.completed + 1}/${adUnlock.links_required})`}
                        </button>
                        <button
                            type='button'
                            onClick={() => onRefreshState()}
                            className='py-2 px-3.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-gray-300 hover:text-white inline-flex items-center gap-1.5 transition cursor-pointer'
                        >
                            <ArrowPathIcon className={`w-3.5 h-3.5 ${waitingForLink ? 'animate-spin text-amber-400' : ''}`} />
                            {waitingForLink ? 'Checking Verification…' : 'Check Progress'}
                        </button>
                    </div>
                </div>
            ) : (
                <div className='rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-300'>
                    <span className='flex items-center gap-2 font-semibold'>
                        <CheckCircleIcon className='w-4 h-4 text-emerald-400 shrink-0' />
                        {adUnlock.required
                            ? `Unlocked (${adUnlock.display} sponsored links verified)`
                            : 'Unlocked Automatically (Paid VPS / Admin)'}
                    </span>
                    <span className='text-[11px] text-emerald-200/80'>
                        Encrypted Runtime · Zero Main-Node Port Forwarding
                    </span>
                </div>
            )}

            {/* VPS Pre-flight Status */}
            <div className='rounded-2xl border border-neutral-800 bg-neutral-900/75 p-5 space-y-3'>
                <div className='flex items-center justify-between gap-2'>
                    <h3 className='text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2'>
                        <ShieldCheckIcon className='w-4 h-4 text-blue-400' />
                        VPS Pre-flight Status
                    </h3>
                    <button
                        type='button'
                        onClick={onRecheckPreflight}
                        disabled={preflightLoading}
                        className='py-1.5 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-semibold text-gray-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50'
                    >
                        <ArrowPathIcon
                            className={`w-3.5 h-3.5 ${preflightLoading ? 'animate-spin' : ''}`}
                        />
                        Re-check VPS
                    </button>
                </div>

                {preflightLoading && !preflight ? (
                    <p className='text-xs text-gray-400'>Checking VM state, QGA, OS, and Incus…</p>
                ) : preflightError ? (
                    <p className='text-xs text-rose-300'>{preflightError}</p>
                ) : preflight ? (
                    <div className='space-y-2.5 text-xs'>
                        {preflight.can_install ? (
                            <div className='flex flex-wrap items-center gap-2'>
                                {preflight.will_auto_start ? (
                                    <span className='px-2.5 py-1 rounded-lg bg-amber-500/[0.15] border border-amber-500/30 text-amber-300 font-semibold'>
                                        VPS Stopped — will auto-start &amp; verify OS before installing
                                    </span>
                                ) : (
                                    <span className='px-2.5 py-1 rounded-lg bg-emerald-500/[0.15] border border-emerald-500/30 text-emerald-300 font-semibold'>
                                        OS Ready: {preflight.os_pretty_name || preflight.os_id}
                                    </span>
                                )}
                                {preflight.incus_installed && (
                                    <span className='px-2.5 py-1 rounded-lg bg-blue-500/[0.15] border border-blue-500/30 text-blue-300 font-medium'>
                                        Incus already installed
                                    </span>
                                )}
                                {preflight.kvm_available !== null && (
                                    <span className='px-2.5 py-1 rounded-lg bg-neutral-800 border border-neutral-700 text-gray-300'>
                                        {preflight.kvm_available
                                            ? 'Containers + Nested VMs'
                                            : 'Containers Ready (no /dev/kvm)'}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <div className='rounded-xl border border-rose-500/[0.35] bg-rose-500/10 p-3.5 space-y-2'>
                                <p className='text-rose-200 font-semibold flex items-center gap-1.5'>
                                    <ExclamationTriangleIcon className='w-4 h-4 text-rose-400 shrink-0' />
                                    {preflight.blocking_reason || 'VPS is not ready for installation.'}
                                </p>
                                {preflight.vm_state === 'running' &&
                                    !preflight.qga_responsive &&
                                    preflight.proxmox_agent_enabled && (
                                        <div className='flex items-center justify-between gap-2 bg-black/60 border border-neutral-800 rounded-lg px-3 py-2 font-mono text-[11px] text-gray-200'>
                                            <span className='truncate'>{QGA_FIX_CMD}</span>
                                            <button
                                                type='button'
                                                onClick={() => {
                                                    navigator.clipboard?.writeText(QGA_FIX_CMD)
                                                    setCopiedQga(true)
                                                    setTimeout(() => setCopiedQga(false), 2000)
                                                }}
                                                className='text-blue-400 hover:text-blue-300 shrink-0 cursor-pointer'
                                            >
                                                {copiedQga ? (
                                                    <ClipboardDocumentCheckIcon className='w-4 h-4 text-emerald-400' />
                                                ) : (
                                                    <ClipboardDocumentIcon className='w-4 h-4' />
                                                )}
                                            </button>
                                        </div>
                                    )}
                            </div>
                        )}
                    </div>
                ) : null}
            </div>

            {/* Configuration Form */}
            <div className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/80 to-neutral-900 p-5 space-y-4'>
                <div className='flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800'>
                    <h3 className='text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2'>
                        <CommandLineIcon className='w-4 h-4 text-indigo-400' />
                        Discord Bot &amp; VMGuard Configuration
                    </h3>
                    <span className='text-[10px] px-2.5 py-0.5 rounded-md bg-indigo-500/[0.15] text-indigo-300 border border-indigo-500/30 font-semibold'>
                        Port Forwarding Locked OFF · tmate Enabled
                    </span>
                </div>

                {submitError && (
                    <div className='rounded-xl border border-rose-500/[0.35] bg-rose-500/10 px-4 py-3 text-xs text-rose-300 font-medium'>
                        {submitError}
                    </div>
                )}

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div className='sm:col-span-2 space-y-1.5'>
                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                            Discord Bot Token <span className='text-blue-400'>*</span>
                        </label>
                        <div className='relative'>
                            <input
                                type={showToken ? 'text' : 'password'}
                                value={discordToken}
                                onChange={e => setDiscordToken(e.target.value)}
                                placeholder='Paste Bot Token from Discord Developer Portal'
                                className='w-full px-4 pr-11 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                            />
                            <button
                                type='button'
                                onClick={() => setShowToken(v => !v)}
                                className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer'
                            >
                                {showToken ? (
                                    <EyeSlashIcon className='w-4 h-4' />
                                ) : (
                                    <EyeIcon className='w-4 h-4' />
                                )}
                            </button>
                        </div>
                        <p className='text-[10px] text-gray-500'>
                            Enable <strong className='text-gray-300'>Message Content</strong> &amp; <strong className='text-gray-300'>Server Members</strong> Privileged Intents in Discord Developer Portal if using <code className='text-gray-300'>!</code> prefix commands.
                        </p>

                        {/* Required Bot Invite Banner (with dynamic 1-click OAuth2 invite link once token is pasted) */}
                        {(() => {
                            const appId = extractDiscordAppId(discordToken)
                            const inviteUrl = appId
                                ? `https://discord.com/oauth2/authorize?client_id=${appId}&permissions=8&scope=bot%20applications.commands`
                                : 'https://discord.com/developers/applications'
                            return (
                                <div className='mt-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5'>
                                    <div className='text-[11px] text-indigo-100 leading-relaxed'>
                                        <span className='font-bold text-white'>Before installing:</span> Invite your bot to the target Discord server below with <strong className='text-indigo-200'>both <code className='font-mono'>bot</code> and <code className='font-mono'>applications.commands</code></strong> scopes, otherwise slash-command sync will fail with <code className='font-mono text-indigo-200'>Missing Access</code>.
                                    </div>
                                    <a
                                        href={inviteUrl}
                                        target='_blank'
                                        rel='noreferrer'
                                        className='px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/70 text-white text-[11px] font-bold whitespace-nowrap text-center transition shrink-0'
                                    >
                                        {appId ? 'Invite Bot to Server →' : 'Discord Dev Portal →'}
                                    </a>
                                </div>
                            )
                        })()}
                    </div>

                    <div className='space-y-1.5'>
                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                            Discord Server (Guild) ID <span className='text-blue-400'>*</span>
                        </label>
                        <input
                            type='text'
                            value={guildId}
                            onChange={e => setGuildId(e.target.value.replace(/\D/g, ''))}
                            placeholder='1311706087560314920'
                            className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                        />
                    </div>

                    <div className='space-y-1.5'>
                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                            Main Admin Discord User ID <span className='text-blue-400'>*</span>
                        </label>
                        <input
                            type='text'
                            value={mainAdminId}
                            onChange={e => setMainAdminId(e.target.value.replace(/\D/g, ''))}
                            placeholder='1133055533318946837'
                            className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                        />
                    </div>

                    <div className='space-y-1.5'>
                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                            Admin Role ID <span className='text-blue-400'>*</span>
                        </label>
                        <input
                            type='text'
                            value={adminRoleId}
                            onChange={e => setAdminRoleId(e.target.value.replace(/\D/g, ''))}
                            placeholder='1540973298299572244'
                            className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                        />
                    </div>

                    <div className='space-y-1.5'>
                        <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                            VMGuard Action Mode
                        </label>
                        <select
                            value={vmguardMode}
                            onChange={e =>
                                setVmguardMode(
                                    e.target.value as 'ALERT_ONLY' | 'TERMINATE_CONFIRMED'
                                )
                            }
                            disabled={!installVmguard}
                            className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white text-xs focus:outline-none focus:border-blue-500 disabled:opacity-40'
                        >
                            <option value='ALERT_ONLY'>
                                ALERT_ONLY (Safe default — Discord alerts only)
                            </option>
                            <option value='TERMINATE_CONFIRMED'>
                                TERMINATE_CONFIRMED (Auto-kill verified miners)
                            </option>
                        </select>
                    </div>
                </div>

                {/* VMGuard Checkbox + Webhook */}
                <div className='rounded-xl bg-black/40 border border-neutral-800 p-4 space-y-3'>
                    <label className='flex items-center gap-2.5 text-xs font-semibold text-white cursor-pointer'>
                        <input
                            type='checkbox'
                            checked={installVmguard}
                            onChange={e => setInstallVmguard(e.target.checked)}
                            className='rounded border-neutral-600 bg-neutral-900 text-blue-500'
                        />
                        Install VMGuard 24/7 Incus Crypto-Miner Detector Daemon
                    </label>
                    {installVmguard && (
                        <div className='space-y-1.5'>
                            <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                VMGuard Discord Webhook URL (Optional)
                            </label>
                            <input
                                type='url'
                                value={vmguardWebhookUrl}
                                onChange={e => setVmguardWebhookUrl(e.target.value)}
                                placeholder='https://discord.com/api/webhooks/...'
                                className='w-full px-4 py-2 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500'
                            />
                            <p className='text-[10px] text-gray-500'>
                                Leave empty to run VMGuard in DRY_RUN audit logging mode until you add a webhook in <code className='text-gray-300'>/etc/vmguard/.env</code>.
                            </p>
                        </div>
                    )}
                </div>

                {/* Collapsible Advanced Options */}
                <div className='pt-2 border-t border-neutral-800 space-y-3'>
                    <button
                        type='button'
                        onClick={() => setShowAdvanced(v => !v)}
                        className='text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer'
                    >
                        {showAdvanced ? 'Hide Advanced Settings' : 'Show Advanced Settings (Logs, Free Uptime, Prefix)'}
                    </button>

                    {showAdvanced && (
                        <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                            <div className='space-y-1.5'>
                                <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                    Audit Log Channel ID
                                </label>
                                <input
                                    type='text'
                                    value={logChannelId}
                                    onChange={e => setLogChannelId(e.target.value.replace(/\D/g, ''))}
                                    placeholder='Optional channel ID'
                                    className='w-full px-3.5 py-2 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs'
                                />
                            </div>
                            <div className='space-y-1.5'>
                                <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                    Free Uptime Window (sec)
                                </label>
                                <input
                                    type='number'
                                    min={0}
                                    value={freeUptimeSeconds}
                                    onChange={e => setFreeUptimeSeconds(e.target.value)}
                                    className='w-full px-3.5 py-2 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs'
                                />
                            </div>
                            <div className='space-y-1.5'>
                                <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                    Prefix Command ({prefixEnabled ? 'On' : 'Slash Only'})
                                </label>
                                <div className='flex items-center gap-2'>
                                    <input
                                        type='checkbox'
                                        checked={prefixEnabled}
                                        onChange={e => setPrefixEnabled(e.target.checked)}
                                        className='rounded border-neutral-600 bg-neutral-900 text-blue-500'
                                    />
                                    <input
                                        type='text'
                                        maxLength={3}
                                        value={commandPrefix}
                                        disabled={!prefixEnabled}
                                        onChange={e => setCommandPrefix(e.target.value)}
                                        className='w-20 px-3 py-2 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs disabled:opacity-40'
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {isReinstall && (
                    <label className='flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 cursor-pointer'>
                        <input
                            type='checkbox'
                            checked={confirmReinstall}
                            onChange={e => setConfirmReinstall(e.target.checked)}
                            className='mt-0.5 rounded border-amber-500 bg-black text-amber-500'
                        />
                        <span>
                            I confirm reconfiguring &amp; re-installing the Incus Discord Bot service on this VPS (existing Incus containers and SQLite DB are preserved).
                        </span>
                    </label>
                )}

                <div className='flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-neutral-800'>
                    {onCancel && (
                        <button
                            type='button'
                            onClick={onCancel}
                            className='py-2.5 px-5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-bold text-gray-300 cursor-pointer'
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        type='submit'
                        disabled={!formValid || submitting}
                        className='py-2.5 px-6 rounded-xl bg-gradient-to-t from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 border border-blue-400 text-xs font-bold text-white shadow-lg shadow-blue-900/40 inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                    >
                        {submitting ? (
                            <>
                                <ArrowPathIcon className='w-4 h-4 animate-spin' />
                                Starting Installation…
                            </>
                        ) : !adUnlock.unlocked ? (
                            `Complete ${adUnlock.remaining} More Sponsored Link${adUnlock.remaining === 1 ? '' : 's'} to Install`
                        ) : isReinstall ? (
                            'Reconfigure & Re-install Incus Bot'
                        ) : (
                            'Install Incus Bot + VMGuard'
                        )}
                    </button>
                </div>
            </div>
        </form>
    )
}

export default IncusBotInstallForm
