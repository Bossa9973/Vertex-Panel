import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
    ArrowPathIcon,
    CheckCircleIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    CommandLineIcon,
    ExclamationTriangleIcon,
    EyeIcon,
    EyeSlashIcon,
    InformationCircleIcon,
    RocketLaunchIcon,
    ServerStackIcon,
    ShieldCheckIcon,
    XCircleIcon,
} from '@heroicons/react/24/outline'
import { httpErrorToHuman } from '@/api/http'
import {
    checkServerPterodactylSubdomain,
    installServerPterodactyl,
    type PterodactylPreflightResult,
    type ServerPterodactylDefaults,
    type ServerPterodactylDeploy,
    type SubdomainAvailability,
} from '@/api/server/apps'
import { cn } from '@/lib/utils'
import { getBrowserTimezone, normalizeIanaTimezone } from '@/lib/timezone'

const QGA_INSTALL_CMD =
    'apt update && apt install -y qemu-guest-agent && systemctl enable --now qemu-guest-agent'

const extractCloudflareToken = (raw: string): string => {
    const trimmed = raw.trim()
    if (!trimmed) return ''

    const cmdMatch = trimmed.match(
        /(?:cloudflared(?:\.exe)?\s+service\s+install\s+|--token(?:=|\s+))["']?([A-Za-z0-9+/_=-]{20,})["']?/i
    )
    if (cmdMatch?.[1]) return cmdMatch[1].trim()

    const tokenMatch = trimmed.match(/(?:^|[\s"'=:])(eyJ[A-Za-z0-9+/_=-]{40,})/)
    if (tokenMatch?.[1]) return tokenMatch[1].trim()

    return trimmed.replace(/^["'\s]+|["'\s]+$/g, '')
}

const generateRandomSlug = () =>
    `srv-${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5)}`

export interface PterodactylInstallFormProps {
    serverUuid: string
    managedDomain: string | null
    defaults: ServerPterodactylDefaults
    preflight: PterodactylPreflightResult | null
    preflightLoading: boolean
    preflightError: string | null
    onRecheckPreflight: () => void
    priorDeploy?: ServerPterodactylDeploy | null
    isReinstall?: boolean
    onCancel?: () => void
    onInstalled: (deploy: ServerPterodactylDeploy) => void
}

const PterodactylInstallForm = ({
    serverUuid,
    managedDomain,
    defaults,
    preflight,
    preflightLoading,
    preflightError,
    onRecheckPreflight,
    priorDeploy = null,
    isReinstall = false,
    onCancel,
    onInstalled,
}: PterodactylInstallFormProps) => {
    const initialDomainMode: 'managed' | 'custom' = useMemo(() => {
        if (!managedDomain) return 'custom'
        if (priorDeploy) {
            if (priorDeploy.is_managed) return 'managed'
            if (priorDeploy.panel_fqdn || priorDeploy.wings_fqdn) return 'custom'
        }
        return 'managed'
    }, [managedDomain, priorDeploy])

    const [domainMode, setDomainMode] = useState<'managed' | 'custom'>(initialDomainMode)
    const [subdomain, setSubdomain] = useState<string>(
        priorDeploy?.subdomain_slug || defaults.subdomain_slug || generateRandomSlug()
    )
    const [subdomainCheck, setSubdomainCheck] = useState<{
        checking: boolean
        result: SubdomainAvailability | null
    }>({ checking: false, result: null })

    const [cfToken, setCfToken] = useState('')
    const [showToken, setShowToken] = useState(false)
    const [panelFqdn, setPanelFqdn] = useState(
        priorDeploy && !priorDeploy.is_managed ? priorDeploy.panel_fqdn || '' : ''
    )
    const [wingsFqdn, setWingsFqdn] = useState(
        priorDeploy && !priorDeploy.is_managed ? priorDeploy.wings_fqdn || '' : ''
    )

    const [showAdminFields, setShowAdminFields] = useState(false)
    const [adminEmail, setAdminEmail] = useState(defaults.admin_email || '')
    const [adminUsername, setAdminUsername] = useState(defaults.admin_username || 'admin')
    const [adminFirstname, setAdminFirstname] = useState(defaults.admin_firstname || 'Admin')
    const [adminLastname, setAdminLastname] = useState(defaults.admin_lastname || 'User')
    const [timezone, setTimezone] = useState(() => getBrowserTimezone())

    const [forceOverwrite, setForceOverwrite] = useState(false)
    const [confirmReinstall, setConfirmReinstall] = useState(false)
    const [copiedQgaCmd, setCopiedQgaCmd] = useState(false)

    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)

    useEffect(() => {
        if (!managedDomain && domainMode === 'managed') {
            setDomainMode('custom')
        }
    }, [managedDomain, domainMode])

    useEffect(() => {
        if (!preflight?.has_conflicts && forceOverwrite) {
            setForceOverwrite(false)
        }
    }, [preflight?.has_conflicts])

    // Debounced subdomain availability check (server-scoped so same VPS can keep its own slug)
    useEffect(() => {
        if (domainMode !== 'managed' || !managedDomain) {
            return
        }

        const slug = subdomain.trim().toLowerCase()
        if (slug.length < 3) {
            setSubdomainCheck({
                checking: false,
                result:
                    slug.length > 0
                        ? {
                              available: false,
                              slug,
                              reason: 'Subdomain must be at least 3 characters.',
                              panel_fqdn: null,
                              wings_fqdn: null,
                          }
                        : null,
            })
            return
        }

        let cancelled = false
        setSubdomainCheck({ checking: true, result: null })
        const timer = setTimeout(() => {
            checkServerPterodactylSubdomain(serverUuid, slug)
                .then(res => {
                    if (!cancelled) setSubdomainCheck({ checking: false, result: res })
                })
                .catch(() => {
                    if (!cancelled) {
                        setSubdomainCheck({
                            checking: false,
                            result: {
                                available: false,
                                slug,
                                reason: 'Unable to check subdomain availability.',
                                panel_fqdn: null,
                                wings_fqdn: null,
                            },
                        })
                    }
                })
        }, 350)

        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [serverUuid, domainMode, managedDomain, subdomain])

    const cleanToken = useMemo(() => extractCloudflareToken(cfToken), [cfToken])

    const domainReady =
        domainMode === 'managed'
            ? Boolean(managedDomain) &&
              subdomain.trim().length >= 3 &&
              !subdomainCheck.checking &&
              Boolean(subdomainCheck.result?.available)
            : cleanToken.length >= 20 &&
              panelFqdn.trim().length > 0 &&
              wingsFqdn.trim().length > 0

    const adminReady =
        adminEmail.trim().length > 0 &&
        adminUsername.trim().length > 0 &&
        adminFirstname.trim().length > 0 &&
        adminLastname.trim().length > 0

    const preflightReady = Boolean(preflight && !preflightLoading && preflight.can_install)
    const conflictsAcknowledged = !preflight?.has_conflicts || forceOverwrite
    const reinstallConfirmed = !isReinstall || confirmReinstall

    const canSubmit =
        !submitting &&
        preflightReady &&
        domainReady &&
        adminReady &&
        conflictsAcknowledged &&
        reinstallConfirmed

    const handleCopyQgaCmd = () => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(QGA_INSTALL_CMD).catch(() => {})
        }
        setCopiedQgaCmd(true)
        setTimeout(() => setCopiedQgaCmd(false), 2000)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!canSubmit) return

        setSubmitting(true)
        setSubmitError(null)

        try {
            const safeTimezone = normalizeIanaTimezone(timezone || getBrowserTimezone())

            const res = await installServerPterodactyl(serverUuid, {
                domain_mode: domainMode,
                ...(domainMode === 'managed'
                    ? { subdomain: subdomain.trim().toLowerCase() }
                    : {
                          cf_tunnel_token: cleanToken,
                          panel_fqdn: panelFqdn.trim(),
                          wings_fqdn: wingsFqdn.trim(),
                      }),
                admin_email: adminEmail.trim(),
                admin_username: adminUsername.trim(),
                admin_firstname: adminFirstname.trim(),
                admin_lastname: adminLastname.trim(),
                timezone: safeTimezone,
                force_overwrite: preflight?.has_conflicts ? forceOverwrite : false,
                confirm_reinstall: isReinstall ? confirmReinstall : false,
            })

            onInstalled(res.deploy)
        } catch (err: any) {
            setSubmitError(httpErrorToHuman(err) || 'Failed to start Pterodactyl installation.')
        } finally {
            setSubmitting(false)
        }
    }

    const detectedOsLabel =
        preflight?.os_pretty_name ||
        [preflight?.os_id, preflight?.os_codename].filter(Boolean).join(' ') ||
        null

    const isQgaBlocked =
        preflight && preflight.vm_state === 'running' && !preflight.qga_responsive
    const isOsBlocked = preflight && preflight.os_supported === false

    return (
        <form onSubmit={handleSubmit} className='space-y-5'>
            {/* Header Card */}
            <div className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4'>
                <div className='flex items-start gap-4'>
                    <div className='w-11 h-11 rounded-xl bg-blue-500/[0.15] border border-blue-500/[0.35] text-blue-400 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(59,130,246,0.2)]'>
                        <ServerStackIcon className='w-5 h-5' />
                    </div>
                    <div>
                        <div className='flex flex-wrap items-center gap-2'>
                            <h2 className='text-base font-bold text-white'>
                                {isReinstall
                                    ? 'Reconfigure / Re-install Pterodactyl'
                                    : priorDeploy?.status === 'failed'
                                    ? 'Retry Pterodactyl Installation'
                                    : 'Install Pterodactyl Panel + Wings'}
                            </h2>
                            <span className='text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/30 font-semibold'>
                                Free
                            </span>
                            <span className='text-[10px] bg-neutral-800 text-gray-300 px-2 py-0.5 rounded-md border border-neutral-700 font-semibold'>
                                Ubuntu 22.04+ / Debian 11+
                            </span>
                            <span className='text-[10px] bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded-md border border-blue-500/25 font-semibold'>
                                ~5 min setup
                            </span>
                        </div>
                        <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                            Automated in-place installation of Pterodactyl Panel, Wings daemon, Docker, MariaDB, PHP 8.3 and Cloudflare Tunnel directly on this VPS. No public IPv4 required.
                        </p>
                    </div>
                </div>

                {onCancel && (
                    <button
                        type='button'
                        onClick={onCancel}
                        className='py-2 px-3.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-gray-300 hover:text-white text-xs font-semibold transition cursor-pointer shrink-0 self-start'
                    >
                        Cancel
                    </button>
                )}
            </div>

            {/* Live VPS Pre-flight Status Panel */}
            <div className='rounded-2xl border border-neutral-800 bg-neutral-900/80 backdrop-blur-xl p-5 space-y-4'>
                <div className='flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800'>
                    <div className='flex flex-wrap items-center gap-2'>
                        <h3 className='text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2'>
                            <ShieldCheckIcon className='w-4 h-4 text-blue-400' />
                            VPS Pre-flight Status
                        </h3>
                        {preflight && (
                            <span
                                className={cn(
                                    'text-[10px] font-semibold px-2 py-0.5 rounded-md border uppercase tracking-wide',
                                    preflight.vm_state === 'running'
                                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                                        : preflight.vm_state === 'stopped'
                                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                        : 'bg-neutral-800 text-gray-400 border-neutral-700'
                                )}
                            >
                                VM: {preflight.vm_state}
                            </span>
                        )}
                        {preflight && preflight.os_supported === true && detectedOsLabel && (
                            <span className='inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/25'>
                                <CheckCircleIcon className='w-3.5 h-3.5 text-emerald-400' />
                                {detectedOsLabel}
                            </span>
                        )}
                        {preflight && preflight.os_supported === false && (
                            <span className='inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/30'>
                                <XCircleIcon className='w-3.5 h-3.5 text-rose-400' />
                                {detectedOsLabel || 'Unsupported OS'}
                            </span>
                        )}
                    </div>

                    <button
                        type='button'
                        onClick={onRecheckPreflight}
                        disabled={preflightLoading}
                        className='px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-gray-200 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50'
                    >
                        <ArrowPathIcon
                            className={cn('w-3.5 h-3.5 text-blue-400', preflightLoading && 'animate-spin')}
                        />
                        Re-check VPS
                    </button>
                </div>

                {preflightLoading && !preflight && (
                    <div className='flex items-center gap-3 p-3.5 rounded-xl bg-black/40 border border-neutral-800 text-xs text-gray-300'>
                        <ArrowPathIcon className='w-4 h-4 text-blue-400 animate-spin shrink-0' />
                        Checking VM power state, QEMU Guest Agent, OS version, and port availability…
                    </div>
                )}

                {preflightError && (
                    <div className='flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200'>
                        <XCircleIcon className='w-5 h-5 text-rose-400 shrink-0 mt-0.5' />
                        <div className='flex-1'>
                            <p className='font-semibold text-rose-300'>Pre-flight check failed</p>
                            <p className='mt-0.5 text-rose-200/90'>{preflightError}</p>
                        </div>
                    </div>
                )}

                {preflight && (
                    <div className='space-y-3'>
                        {/* Stopped VM auto-start banner */}
                        {preflight.will_auto_start && (
                            <div className='flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30'>
                                <InformationCircleIcon className='w-5 h-5 text-amber-400 shrink-0 mt-0.5' />
                                <div className='text-xs text-amber-200/90 leading-relaxed'>
                                    <p className='font-bold text-amber-300 mb-0.5'>
                                        VPS is stopped — Auto-Start enabled
                                    </p>
                                    <p>
                                        Submitting will automatically enable QEMU Guest Agent if needed, power on this VPS, and verify Ubuntu 22.04+ or Debian 11+ before installing Pterodactyl.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Unsupported OS blocker */}
                        {isOsBlocked && (
                            <div className='flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30'>
                                <XCircleIcon className='w-5 h-5 text-rose-400 shrink-0 mt-0.5' />
                                <div className='text-xs text-rose-200/90 leading-relaxed'>
                                    <p className='font-bold text-rose-300 mb-0.5'>
                                        Unsupported Operating System
                                        {detectedOsLabel ? ` (${detectedOsLabel})` : ''}
                                    </p>
                                    <p>
                                        {preflight.blocking_reason ||
                                            'Pterodactyl Panel + Wings requires Ubuntu 22.04+ or Debian 11+. Reinstall this VPS with a supported OS under Settings to continue.'}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Running & QGA unresponsive remediation */}
                        {isQgaBlocked && (
                            <div className='rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 space-y-3'>
                                <div className='flex items-start gap-3'>
                                    <ExclamationTriangleIcon className='w-5 h-5 text-rose-400 shrink-0 mt-0.5' />
                                    <div className='text-xs text-rose-200/90 leading-relaxed flex-1'>
                                        <p className='font-bold text-rose-300 mb-1'>
                                            {!preflight.proxmox_agent_enabled
                                                ? 'Proxmox Guest Agent Requires a Cold Restart'
                                                : 'QEMU Guest Agent Not Responding Inside VPS'}
                                        </p>
                                        {preflight.blocking_reason && (
                                            <p className='mb-1.5'>{preflight.blocking_reason}</p>
                                        )}
                                        {!preflight.proxmox_agent_enabled ? (
                                            <p className='text-gray-300'>
                                                Proxmox Guest Agent was not attached when this VM booted. Please{' '}
                                                <strong className='text-white'>Stop</strong> and then{' '}
                                                <strong className='text-white'>Start</strong> the VPS from the Overview tab (a cold stop &amp; start, not a guest reboot) so Proxmox attaches the Guest Agent channel, then click{' '}
                                                <strong className='text-white'>Re-check VPS</strong>.
                                            </p>
                                        ) : (
                                            <p className='text-gray-300'>
                                                Run the following command inside your VPS terminal or SSH session to install and start <code className='text-white font-mono'>qemu-guest-agent</code>, then click <strong className='text-white'>Re-check VPS</strong>:
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {preflight.proxmox_agent_enabled && (
                                    <div className='flex items-center gap-2 rounded-xl bg-black/70 border border-neutral-800 px-3.5 py-2.5'>
                                        <CommandLineIcon className='w-4 h-4 text-blue-400 shrink-0' />
                                        <code className='text-[11px] font-mono text-emerald-300 break-all flex-1 select-all'>
                                            {QGA_INSTALL_CMD}
                                        </code>
                                        <button
                                            type='button'
                                            onClick={handleCopyQgaCmd}
                                            className='px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-semibold text-gray-200 hover:text-white inline-flex items-center gap-1 transition cursor-pointer shrink-0'
                                        >
                                            {copiedQgaCmd ? (
                                                <>
                                                    <ClipboardDocumentCheckIcon className='w-3.5 h-3.5 text-emerald-400' />
                                                    Copied
                                                </>
                                            ) : (
                                                <>
                                                    <ClipboardDocumentIcon className='w-3.5 h-3.5' />
                                                    Copy
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}

                                <div className='flex justify-end'>
                                    <button
                                        type='button'
                                        onClick={onRecheckPreflight}
                                        disabled={preflightLoading}
                                        className='px-3.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50'
                                    >
                                        <ArrowPathIcon
                                            className={cn(
                                                'w-3.5 h-3.5 text-blue-400',
                                                preflightLoading && 'animate-spin'
                                            )}
                                        />
                                        Re-check VPS
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Other blocking reason */}
                        {!preflight.can_install && !isQgaBlocked && !isOsBlocked && (
                            <div className='flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200'>
                                <XCircleIcon className='w-5 h-5 text-rose-400 shrink-0 mt-0.5' />
                                <div>
                                    <p className='font-bold text-rose-300 mb-0.5'>
                                        Installation Blocked
                                    </p>
                                    <p>
                                        {preflight.blocking_reason ||
                                            'This VPS does not meet the pre-flight requirements for Pterodactyl installation.'}
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Conflicts List & Overwrite Acknowledgment */}
                        {preflight.has_conflicts && preflight.conflicts.length > 0 && (
                            <div className='rounded-xl bg-amber-500/10 border border-amber-500/[0.35] p-4 space-y-3'>
                                <div className='flex items-start gap-2.5'>
                                    <ExclamationTriangleIcon className='w-5 h-5 text-amber-400 shrink-0 mt-0.5' />
                                    <div>
                                        <p className='text-xs font-bold text-amber-200'>
                                            Existing Services or Configuration Detected ({preflight.conflicts.length})
                                        </p>
                                        <p className='text-[11px] text-amber-200/80 mt-0.5'>
                                            Review the items below before proceeding. Conflicting Nginx sites will be moved to <code className='font-mono text-amber-100'>/etc/nginx/sites-disabled-by-vertex/</code> rather than deleted.
                                        </p>
                                    </div>
                                </div>

                                <div className='space-y-2'>
                                    {preflight.conflicts.map(conflict => (
                                        <div
                                            key={`${conflict.code}-${conflict.title}`}
                                            className={cn(
                                                'rounded-xl px-3.5 py-2.5 border text-xs',
                                                conflict.severity === 'error'
                                                    ? 'bg-rose-950/40 border-rose-500/30 text-rose-200'
                                                    : 'bg-black/[0.45] border-amber-500/25 text-amber-100'
                                            )}
                                        >
                                            <div className='flex items-center gap-2'>
                                                <span
                                                    className={cn(
                                                        'text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded',
                                                        conflict.severity === 'error'
                                                            ? 'bg-rose-500/20 text-rose-300'
                                                            : 'bg-amber-500/20 text-amber-300'
                                                    )}
                                                >
                                                    {conflict.severity}
                                                </span>
                                                <span className='font-semibold text-white'>
                                                    {conflict.title}
                                                </span>
                                            </div>
                                            <p className='text-[11px] text-gray-300 mt-1 leading-relaxed'>
                                                {conflict.detail}
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                <label className='flex items-start gap-2.5 pt-2 border-t border-amber-500/20 cursor-pointer select-none'>
                                    <input
                                        type='checkbox'
                                        checked={forceOverwrite}
                                        onChange={e => setForceOverwrite(e.target.checked)}
                                        className='mt-0.5 rounded border-amber-500/50 bg-black/60 text-blue-500 focus:ring-blue-500/40 cursor-pointer'
                                    />
                                    <span className='text-xs font-medium text-amber-100 leading-relaxed'>
                                        I understand — stop conflicting web services and configure/overwrite Pterodactyl on this VPS
                                    </span>
                                </label>
                            </div>
                        )}

                        {/* All Clear Banner */}
                        {preflight.can_install &&
                            !preflight.has_conflicts &&
                            !preflight.will_auto_start && (
                                <div className='flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300 font-medium'>
                                    <CheckCircleIcon className='w-4 h-4 text-emerald-400 shrink-0' />
                                    VPS ready — QEMU Guest Agent responsive, compatible OS detected, and no conflicting services found.
                                </div>
                            )}
                    </div>
                )}
            </div>

            {/* Domain & Pterodactyl Configuration Card (matches VpsDeployModal styling) */}
            <div className='rounded-2xl border border-neutral-800 bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 p-5 space-y-4'>
                <div className='flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800'>
                    <h3 className='text-xs font-bold uppercase tracking-wider text-gray-300 flex items-center gap-2'>
                        <ServerStackIcon className='w-4 h-4 text-blue-400' />
                        Pterodactyl Configuration
                    </h3>
                    <div className='flex flex-wrap items-center gap-2'>
                        <a
                            href='/guides/pterodactyl'
                            target='_blank'
                            rel='noreferrer'
                            className='text-[11px] font-semibold text-blue-400 hover:text-blue-300 transition-colors'
                        >
                            Step-by-step setup guide →
                        </a>
                        <span
                            className={cn(
                                'text-[10px] font-semibold px-2 py-0.5 rounded-md border',
                                managedDomain
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
                                    : 'bg-blue-500/10 text-blue-300 border-blue-500/25'
                            )}
                        >
                            {managedDomain ? '1-Click Auto-DNS Ready' : 'Cloudflare Tunnel'}
                        </span>
                    </div>
                </div>

                {managedDomain && (
                    <div className='grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/50 border border-neutral-800'>
                        <button
                            type='button'
                            onClick={() => setDomainMode('managed')}
                            className={cn(
                                'py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer',
                                domainMode === 'managed'
                                    ? 'bg-gradient-to-t from-blue-600 to-blue-500 border border-blue-400/80 text-white shadow-md shadow-blue-600/30'
                                    : 'text-gray-400 hover:text-white hover:bg-neutral-800/50'
                            )}
                        >
                            Vertex Subdomain (Auto-DNS)
                        </button>
                        <button
                            type='button'
                            onClick={() => setDomainMode('custom')}
                            className={cn(
                                'py-2 px-3 rounded-lg text-xs font-bold transition cursor-pointer',
                                domainMode === 'custom'
                                    ? 'bg-gradient-to-t from-blue-600 to-blue-500 border border-blue-400/80 text-white shadow-md shadow-blue-600/30'
                                    : 'text-gray-400 hover:text-white hover:bg-neutral-800/50'
                            )}
                        >
                            Use My Own Domain
                        </button>
                    </div>
                )}

                {domainMode === 'managed' && managedDomain ? (
                    <div className='space-y-2.5'>
                        <div className='flex items-center justify-between'>
                            <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                Choose Subdomain <span className='text-blue-400'>*</span>
                            </label>
                            <button
                                type='button'
                                onClick={() => setSubdomain(generateRandomSlug())}
                                className='px-2 py-0.5 rounded-md bg-neutral-800 hover:bg-neutral-700 text-gray-300 hover:text-white text-[10px] font-bold flex items-center gap-1 transition border border-neutral-700 cursor-pointer active:scale-95'
                            >
                                <ArrowPathIcon className='w-3 h-3 text-blue-400' /> Random
                            </button>
                        </div>
                        <div className='flex items-center w-full'>
                            <input
                                type='text'
                                value={subdomain}
                                onChange={e =>
                                    setSubdomain(
                                        e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                                    )
                                }
                                placeholder='myserver'
                                maxLength={30}
                                className='flex-1 px-4 py-2.5 rounded-l-xl border border-r-0 border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                            />
                            <div className='px-3.5 py-2.5 rounded-r-xl border border-neutral-700 bg-neutral-800/90 text-blue-400 font-mono text-xs font-bold shrink-0 select-none'>
                                .{managedDomain}
                            </div>
                        </div>

                        {subdomainCheck.checking ? (
                            <p className='text-[11px] text-blue-300 flex items-center gap-1.5'>
                                <ArrowPathIcon className='w-3.5 h-3.5 animate-spin' /> Checking
                                availability…
                            </p>
                        ) : subdomainCheck.result ? (
                            subdomainCheck.result.available ? (
                                <div className='rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-[11px] text-emerald-300 space-y-0.5'>
                                    <p className='font-semibold flex items-center gap-1.5'>
                                        <CheckCircleIcon className='w-3.5 h-3.5 text-emerald-400 shrink-0' />
                                        Available — Cloudflare Tunnel &amp; DNS records will be
                                        configured automatically
                                    </p>
                                    <p className='font-mono text-[10px] text-gray-300'>
                                        Panel: https://{subdomainCheck.result.panel_fqdn} · Wings:{' '}
                                        {subdomainCheck.result.wings_fqdn}
                                    </p>
                                </div>
                            ) : (
                                <p className='text-[11px] text-rose-300'>
                                    {subdomainCheck.result.reason || 'Subdomain unavailable.'}
                                </p>
                            )
                        ) : null}
                    </div>
                ) : (
                    <>
                        <div className='space-y-1.5'>
                            <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                Cloudflare Tunnel Token <span className='text-blue-400'>*</span>
                            </label>
                            <div className='relative'>
                                <input
                                    type={showToken ? 'text' : 'password'}
                                    value={cfToken}
                                    onChange={e => setCfToken(e.target.value)}
                                    placeholder='eyJhIjoiY...'
                                    className='w-full px-4 pr-11 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                />
                                <button
                                    type='button'
                                    onClick={() => setShowToken(v => !v)}
                                    className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition cursor-pointer'
                                >
                                    {showToken ? (
                                        <EyeSlashIcon className='w-4 h-4' />
                                    ) : (
                                        <EyeIcon className='w-4 h-4' />
                                    )}
                                </button>
                            </div>
                            <p className='text-[10px] text-gray-500'>
                                {cfToken.trim() &&
                                cleanToken !== cfToken.trim() &&
                                cleanToken.length >= 20 ? (
                                    <span className='text-emerald-400 font-medium'>
                                        Token extracted automatically from Cloudflare command
                                    </span>
                                ) : (
                                    'Zero Trust → Tunnels → Create tunnel → paste token or full install command'
                                )}
                            </p>
                        </div>

                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                            {[
                                {
                                    label: 'Panel Domain',
                                    value: panelFqdn,
                                    onChange: setPanelFqdn,
                                    placeholder: 'panel.yourdomain.com',
                                    hint: 'Route to http://localhost:80',
                                },
                                {
                                    label: 'Wings Domain',
                                    value: wingsFqdn,
                                    onChange: setWingsFqdn,
                                    placeholder: 'wings.yourdomain.com',
                                    hint: 'Route to http://localhost:8080',
                                },
                            ].map(field => (
                                <div key={field.label} className='space-y-1.5'>
                                    <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                        {field.label} <span className='text-blue-400'>*</span>
                                    </label>
                                    <input
                                        type='text'
                                        value={field.value}
                                        onChange={e => field.onChange(e.target.value)}
                                        placeholder={field.placeholder}
                                        className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                    />
                                    <p className='text-[10px] text-gray-500 font-mono'>
                                        {field.hint}
                                    </p>
                                </div>
                            ))}
                        </div>

                        <div className='rounded-xl bg-black/40 border border-neutral-800 px-3.5 py-2.5 text-[11px] text-gray-400 leading-relaxed flex flex-wrap items-center justify-between gap-2'>
                            <span>
                                <span className='text-blue-400 font-semibold'>Tunnel routes:</span>{' '}
                                In Cloudflare Zero Trust → Public Hostnames, use{' '}
                                <code className='text-gray-200 font-mono'>HTTP</code> (not HTTPS)
                                for both{' '}
                                <code className='text-gray-200 font-mono'>http://localhost:80</code>{' '}
                                and{' '}
                                <code className='text-gray-200 font-mono'>
                                    http://localhost:8080
                                </code>
                                .
                            </span>
                            <a
                                href='/guides/pterodactyl#cloudflare-routes'
                                target='_blank'
                                rel='noreferrer'
                                className='text-blue-400 hover:text-blue-300 font-semibold whitespace-nowrap transition-colors'
                            >
                                Route guide →
                            </a>
                        </div>
                    </>
                )}

                {/* Collapsible Admin Login Customization */}
                <div className='pt-3 border-t border-neutral-800 space-y-3'>
                    <div className='flex items-center justify-between text-xs'>
                        <span className='text-gray-400'>
                            Admin Login:{' '}
                            <span className='font-mono text-white'>{adminEmail || 'auto'}</span>{' '}
                            <span className='text-gray-500'>({adminUsername || 'admin'})</span>
                        </span>
                        <button
                            type='button'
                            onClick={() => setShowAdminFields(v => !v)}
                            className='px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-semibold text-blue-300 hover:text-white transition cursor-pointer'
                        >
                            {showAdminFields ? 'Hide' : 'Customize'}
                        </button>
                    </div>

                    {showAdminFields && (
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                            {[
                                {
                                    label: 'Admin Email',
                                    value: adminEmail,
                                    onChange: setAdminEmail,
                                    placeholder: 'admin@example.com',
                                    hint: '',
                                },
                                {
                                    label: 'Admin Username',
                                    value: adminUsername,
                                    onChange: setAdminUsername,
                                    placeholder: 'admin',
                                    hint: 'Alphanumeric only',
                                },
                                {
                                    label: 'First Name',
                                    value: adminFirstname,
                                    onChange: setAdminFirstname,
                                    placeholder: 'Alex',
                                    hint: '',
                                },
                                {
                                    label: 'Last Name',
                                    value: adminLastname,
                                    onChange: setAdminLastname,
                                    placeholder: 'Smith',
                                    hint: '',
                                },
                            ].map(field => (
                                <div key={field.label} className='space-y-1.5'>
                                    <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                        {field.label} <span className='text-blue-400'>*</span>
                                    </label>
                                    <input
                                        type='text'
                                        value={field.value}
                                        onChange={e => field.onChange(e.target.value)}
                                        placeholder={field.placeholder}
                                        className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                    />
                                    {field.hint && (
                                        <p className='text-[10px] text-gray-500'>{field.hint}</p>
                                    )}
                                </div>
                            ))}
                            <div className='space-y-1.5 sm:col-span-2'>
                                <label className='block text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                    Panel Timezone
                                </label>
                                <input
                                    type='text'
                                    value={timezone}
                                    onChange={e => setTimezone(e.target.value)}
                                    placeholder='UTC'
                                    className='w-full px-4 py-2.5 rounded-xl border border-neutral-700 bg-black/60 text-white font-mono text-xs placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition'
                                />
                                <p className='text-[10px] text-gray-500'>
                                    Canonical IANA timezone (e.g. UTC, Asia/Kolkata, America/New_York). Legacy aliases like Asia/Calcutta are normalized automatically.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Re-install Confirmation Box */}
                {isReinstall && (
                    <div className='rounded-xl bg-amber-500/10 border border-amber-500/[0.35] p-4 space-y-2.5'>
                        <div className='flex items-start gap-2.5'>
                            <ExclamationTriangleIcon className='w-5 h-5 text-amber-400 shrink-0 mt-0.5' />
                            <div className='text-xs text-amber-100 leading-relaxed'>
                                <p className='font-bold text-amber-300 mb-0.5'>
                                    Reconfigure / Re-install Confirmation
                                </p>
                                <p className='text-amber-200/[0.85]'>
                                    Proceeding will reconfigure the existing Pterodactyl Panel, Wings daemon, admin password, and Cloudflare Tunnel setup on this VPS. Any previous managed Vertex Tunnel/DNS records will be cleaned up and replaced.
                                </p>
                            </div>
                        </div>
                        <label className='flex items-start gap-2.5 pt-2 border-t border-amber-500/20 cursor-pointer select-none'>
                            <input
                                type='checkbox'
                                checked={confirmReinstall}
                                onChange={e => setConfirmReinstall(e.target.checked)}
                                className='mt-0.5 rounded border-amber-500/50 bg-black/60 text-blue-500 focus:ring-blue-500/40 cursor-pointer'
                            />
                            <span className='text-xs font-medium text-amber-100'>
                                I confirm I want to reconfigure / re-install Pterodactyl on this VPS
                            </span>
                        </label>
                    </div>
                )}

                {/* Submission error */}
                {submitError && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className='flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/[0.35] px-3.5 py-3 text-xs text-rose-200'
                    >
                        <XCircleIcon className='w-4 h-4 text-rose-400 shrink-0 mt-0.5' />
                        <span>{submitError}</span>
                    </motion.div>
                )}

                {/* Readiness & Submit Bar */}
                <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-neutral-800'>
                    <div
                        className={cn(
                            'flex items-center gap-2 text-xs font-medium rounded-xl px-3.5 py-2 border transition-colors',
                            canSubmit
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-semibold'
                                : 'bg-black/40 border-neutral-800 text-gray-400'
                        )}
                    >
                        {canSubmit ? (
                            <>
                                <CheckCircleIcon className='w-4 h-4 shrink-0 text-emerald-400' />
                                Ready to {isReinstall ? 'reconfigure' : 'install'} Pterodactyl
                            </>
                        ) : !preflightReady ? (
                            <>
                                <ShieldCheckIcon className='w-4 h-4 shrink-0 text-amber-400' />
                                {preflightLoading
                                    ? 'Waiting for VPS pre-flight check…'
                                    : 'Resolve pre-flight issues above to continue'}
                            </>
                        ) : !conflictsAcknowledged ? (
                            <>
                                <ExclamationTriangleIcon className='w-4 h-4 shrink-0 text-amber-400' />
                                Acknowledge detected VPS conflicts above to continue
                            </>
                        ) : !domainReady ? (
                            <>
                                <ShieldCheckIcon className='w-4 h-4 shrink-0 text-blue-400/80' />
                                {domainMode === 'managed' && managedDomain
                                    ? 'Choose an available subdomain above to continue'
                                    : 'Enter your Cloudflare Tunnel token and domains above'}
                            </>
                        ) : !reinstallConfirmed ? (
                            <>
                                <ExclamationTriangleIcon className='w-4 h-4 shrink-0 text-amber-400' />
                                Confirm re-installation above to continue
                            </>
                        ) : (
                            <>
                                <ShieldCheckIcon className='w-4 h-4 shrink-0 text-blue-400/80' />
                                Complete required admin details to continue
                            </>
                        )}
                    </div>

                    <div className='flex items-center gap-2 shrink-0'>
                        {onCancel && (
                            <button
                                type='button'
                                onClick={onCancel}
                                disabled={submitting}
                                className='py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-gray-300 hover:text-white font-semibold text-xs transition cursor-pointer disabled:opacity-50'
                            >
                                Cancel
                            </button>
                        )}
                        <button
                            type='submit'
                            disabled={!canSubmit}
                            className='py-2.5 px-6 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-lg shadow-blue-800/50 border border-blue-400 text-white font-bold text-xs inline-flex items-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed'
                        >
                            {submitting ? (
                                <>
                                    <ArrowPathIcon className='w-4 h-4 animate-spin' />
                                    Starting Install…
                                </>
                            ) : (
                                <>
                                    <RocketLaunchIcon className='w-4 h-4' />
                                    {isReinstall
                                        ? 'Reconfigure Pterodactyl'
                                        : 'Install Pterodactyl'}
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </form>
    )
}

export default PterodactylInstallForm
