import React, { useEffect, useState } from 'react'
import { Modal } from '@mantine/core'
import { Check, CheckCircle2, Copy, ExternalLink, Globe, Info, Loader2, RefreshCw, Trash2 } from 'lucide-react'
import {
    UserSiteRecord,
    attachCustomDomain,
    unlinkCustomDomain,
    verifyCustomDomain,
} from '@/api/sites'
import useNotify from '@/util/useNotify'

interface Props {
    opened: boolean
    onClose: () => void
    site: UserSiteRecord
    cnameTarget: string
    onSiteUpdated: (site: UserSiteRecord) => void
}

function extractCnameHostLabel(rawDomain: string): string {
    const clean = rawDomain
        .toLowerCase()
        .trim()
        .replace(/^https?:\/\//, '')
        .split('/')[0]
        .split(':')[0]
    const parts = clean.split('.').filter(Boolean)
    if (parts.length <= 2) return 'www'
    return parts[0] || 'www'
}

export default function CustomDomainModal({ opened, onClose, site, cnameTarget, onSiteUpdated }: Props) {
    const notify = useNotify()
    const [domainInput, setDomainInput] = useState(site.custom_domain || '')
    const [busy, setBusy] = useState(false)
    const [polling, setPolling] = useState(false)
    const [copiedField, setCopiedField] = useState<'host' | 'target' | null>(null)
    const [dnsHint, setDnsHint] = useState<string | null>(null)

    useEffect(() => {
        if (opened) {
            setDomainInput(site.custom_domain || '')
            setDnsHint(null)
        }
    }, [opened, site.uuid])

    // Auto-poll DNS & SSL every 6 seconds while pending_dns or verifying
    useEffect(() => {
        if (!opened || !site.custom_domain) return
        if (site.custom_domain_status !== 'pending_dns' && site.custom_domain_status !== 'verifying') return

        let cancelled = false
        const runPoll = async () => {
            if (busy || cancelled) return
            setPolling(true)
            try {
                const res = await verifyCustomDomain(site.uuid)
                if (cancelled) return
                onSiteUpdated(res.site)
                if (res.site.custom_domain_status === 'active') {
                    setDnsHint(null)
                    notify({
                        title: 'Custom Domain Active',
                        message: `${res.site.custom_domain} is live with HTTPS!`,
                        color: 'green',
                    })
                } else if (!res.dns_check.matched) {
                    setDnsHint(
                        res.dns_check.observed.length
                            ? `Found CNAME pointing to: ${res.dns_check.observed.join(', ')}. Expected: ${res.dns_check.expected}`
                            : `Waiting for CNAME record on ${res.site.custom_domain} -> ${res.dns_check.expected}...`
                    )
                } else {
                    setDnsHint('CNAME detected! Cloudflare is issuing your TLS/SSL certificate...')
                }
            } catch {
                // ignore transient poll errors
            } finally {
                if (!cancelled) setPolling(false)
            }
        }

        const timer = setInterval(runPoll, 6000)
        return () => {
            cancelled = true
            clearInterval(timer)
        }
    }, [opened, site.uuid, site.custom_domain, site.custom_domain_status, busy])

    const copyValue = (field: 'host' | 'target', value: string) => {
        navigator.clipboard.writeText(value)
        setCopiedField(field)
        setTimeout(() => setCopiedField(prev => (prev === field ? null : prev)), 1800)
    }

    const handleAttach = async (e: React.FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setDnsHint(null)
        try {
            const res = await attachCustomDomain(site.uuid, domainInput)
            onSiteUpdated(res.site)
            if (res.site.custom_domain_status === 'active') {
                notify({ title: 'Custom Domain Active', message: `${res.site.custom_domain} is live with HTTPS!`, color: 'green' })
            } else if (res.dns_check.matched) {
                setDnsHint('CNAME matched! Cloudflare is issuing your SSL certificate automatically.')
                notify({ title: 'Domain Linked', message: 'DNS matched! SSL provisioning started.', color: 'green' })
            } else {
                setDnsHint(`Add the CNAME record below at your DNS provider — we'll auto-detect it every few seconds.`)
                notify({ title: 'Waiting for DNS', message: 'Point your CNAME to activate SSL.', color: 'blue' })
            }
        } catch (err: any) {
            notify({
                title: 'Domain Error',
                message: err?.response?.data?.message || err?.message || 'Failed to link domain.',
                color: 'red',
            })
        } finally {
            setBusy(false)
        }
    }

    const handleVerify = async () => {
        setBusy(true)
        setDnsHint(null)
        try {
            const res = await verifyCustomDomain(site.uuid)
            onSiteUpdated(res.site)
            if (res.site.custom_domain_status === 'active') {
                notify({ title: 'Custom Domain Active', message: `${res.site.custom_domain} is live with HTTPS!`, color: 'green' })
            } else if (!res.dns_check.matched) {
                setDnsHint(
                    res.dns_check.observed.length
                        ? `Found CNAME pointing to: ${res.dns_check.observed.join(', ')}. Expected: ${res.dns_check.expected}`
                        : `No CNAME record found yet for ${res.site.custom_domain}. DNS propagation can take a few minutes.`
                )
            } else {
                setDnsHint('CNAME detected! Cloudflare is issuing your SSL certificate...')
                notify({ title: 'Verifying SSL', message: 'CNAME detected. Issuing SSL certificate.', color: 'blue' })
            }
        } catch (err: any) {
            notify({
                title: 'Verification Failed',
                message: err?.response?.data?.message || err?.message || 'Failed to verify domain.',
                color: 'red',
            })
        } finally {
            setBusy(false)
        }
    }

    const handleUnlink = async () => {
        setBusy(true)
        try {
            const updated = await unlinkCustomDomain(site.uuid)
            onSiteUpdated(updated)
            setDomainInput('')
            setDnsHint(null)
            notify({ title: 'Unlinked', message: 'Custom domain removed.', color: 'gray' })
        } catch (err: any) {
            notify({
                title: 'Error',
                message: err?.response?.data?.message || 'Could not unlink domain.',
                color: 'red',
            })
        } finally {
            setBusy(false)
        }
    }

    const statusBadge: Record<string, { label: string; cls: string }> = {
        none: { label: 'Not Linked', cls: 'bg-neutral-800 text-neutral-400 border-white/10' },
        pending_dns: { label: 'Waiting for DNS', cls: 'bg-amber-500/[0.15] text-amber-300 border-amber-500/30' },
        verifying: { label: 'Issuing SSL', cls: 'bg-blue-500/[0.15] text-blue-300 border-blue-500/30' },
        active: { label: 'Active (HTTPS)', cls: 'bg-emerald-500/[0.15] text-emerald-300 border-emerald-500/30' },
        error: { label: 'DNS / SSL Error', cls: 'bg-rose-500/[0.15] text-rose-300 border-rose-500/30' },
    }
    const badge = statusBadge[site.custom_domain_status] || statusBadge.none
    const hostLabel = extractCnameHostLabel(domainInput || site.custom_domain || 'www.yourdomain.com')

    const step1Done = Boolean(site.custom_domain)
    const step2Done = site.custom_domain_status === 'verifying' || site.custom_domain_status === 'active'
    const step3Done = site.custom_domain_status === 'active'

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                <div className='flex items-center gap-2 text-white font-semibold text-sm'>
                    <Globe className='h-4 w-4 text-blue-400' />
                    <span>Connect Custom Domain</span>
                </div>
            }
            centered
            size='lg'
            styles={{
                modal: { backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' },
                header: { backgroundColor: '#0a0a0a' },
            }}
        >
            <div className='space-y-4 text-xs'>
                {/* 3-Step Visual Tracker */}
                <div className='grid grid-cols-3 gap-2'>
                    {[
                        { label: '1. Link & Add CNAME', done: step1Done },
                        { label: '2. DNS Propagated', done: step2Done },
                        { label: '3. HTTPS Active', done: step3Done },
                    ].map((s, idx) => (
                        <div
                            key={idx}
                            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-medium ${
                                s.done
                                    ? 'border-emerald-500/[0.35] bg-emerald-500/[0.15] text-emerald-300'
                                    : 'border-white/10 bg-neutral-900/60 text-neutral-400'
                            }`}
                        >
                            {s.done && <CheckCircle2 className='h-3.5 w-3.5 shrink-0' />}
                            <span className='truncate'>{s.label}</span>
                        </div>
                    ))}
                </div>

                {/* CNAME Card */}
                <div className='rounded-xl border border-white/10 bg-neutral-900/70 p-3.5 space-y-2.5'>
                    <div className='flex items-center justify-between'>
                        <span className='text-neutral-300 font-medium'>Required DNS Record at Your Registrar</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                            {badge.label}
                        </span>
                    </div>
                    <div className='grid grid-cols-3 gap-2 rounded-lg bg-black/70 border border-white/5 p-2.5 font-mono text-[11px]'>
                        <div>
                            <div className='text-neutral-500 text-[10px]'>TYPE</div>
                            <div className='text-white font-semibold'>CNAME</div>
                        </div>
                        <div className='flex items-center justify-between gap-1'>
                            <div className='min-w-0'>
                                <div className='text-neutral-500 text-[10px]'>NAME / HOST</div>
                                <div className='text-white font-semibold truncate'>{hostLabel}</div>
                            </div>
                            <button
                                type='button'
                                onClick={() => copyValue('host', hostLabel)}
                                className='rounded p-1 hover:bg-white/10 text-neutral-300'
                                title='Copy host name'
                            >
                                {copiedField === 'host' ? (
                                    <Check className='h-3.5 w-3.5 text-emerald-400' />
                                ) : (
                                    <Copy className='h-3.5 w-3.5' />
                                )}
                            </button>
                        </div>
                        <div className='flex items-center justify-between gap-1'>
                            <div className='min-w-0'>
                                <div className='text-neutral-500 text-[10px]'>TARGET</div>
                                <div className='text-blue-300 font-semibold truncate'>{cnameTarget}</div>
                            </div>
                            <button
                                type='button'
                                onClick={() => copyValue('target', cnameTarget)}
                                className='rounded p-1 hover:bg-white/10 text-neutral-300'
                                title='Copy CNAME target'
                            >
                                {copiedField === 'target' ? (
                                    <Check className='h-3.5 w-3.5 text-emerald-400' />
                                ) : (
                                    <Copy className='h-3.5 w-3.5' />
                                )}
                            </button>
                        </div>
                    </div>

                    <div className='flex items-start gap-2 rounded-lg border border-white/5 bg-black/40 p-2.5 text-[11px] text-neutral-400'>
                        <Info className='h-3.5 w-3.5 text-blue-400 shrink-0 mt-0.5' />
                        <div>
                            Using Cloudflare DNS? Set the CNAME proxy status to <strong className='text-neutral-200'>DNS only (grey cloud)</strong> until SSL activates. Unverified domains auto-release after 48 hours.
                        </div>
                    </div>
                </div>

                {/* Domain Input Form */}
                <form onSubmit={handleAttach} className='flex gap-2'>
                    <input
                        type='text'
                        required
                        value={domainInput}
                        onChange={e => setDomainInput(e.target.value)}
                        placeholder='www.yourdomain.com'
                        className='flex-1 rounded-xl bg-neutral-950 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-blue-500/60 focus:outline-none font-mono'
                    />
                    <button
                        type='submit'
                        disabled={busy}
                        className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50'
                    >
                        {busy && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                        <span>{site.custom_domain ? 'Update Domain' : 'Link Domain'}</span>
                    </button>
                </form>

                {(dnsHint || site.custom_domain_error) && (
                    <div className='flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200'>
                        {polling && <Loader2 className='h-3.5 w-3.5 animate-spin shrink-0 text-amber-300' />}
                        <span>{dnsHint || site.custom_domain_error}</span>
                    </div>
                )}

                {site.custom_domain && (
                    <div className='flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10'>
                        <div className='flex items-center gap-2'>
                            <button
                                type='button'
                                disabled={busy}
                                onClick={handleVerify}
                                className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50'
                            >
                                <RefreshCw className={`h-3.5 w-3.5 ${busy || polling ? 'animate-spin' : ''}`} />
                                <span>Check DNS &amp; SSL Now</span>
                            </button>
                            {site.custom_domain_status === 'active' && site.custom_domain_url && (
                                <a
                                    href={site.custom_domain_url}
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    className='inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500'
                                >
                                    <span>Open Live Domain</span>
                                    <ExternalLink className='h-3.5 w-3.5' />
                                </a>
                            )}
                        </div>
                        <button
                            type='button'
                            disabled={busy}
                            onClick={handleUnlink}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50'
                        >
                            <Trash2 className='h-3.5 w-3.5' />
                            <span>Unlink Domain</span>
                        </button>
                    </div>
                )}
            </div>
        </Modal>
    )
}
