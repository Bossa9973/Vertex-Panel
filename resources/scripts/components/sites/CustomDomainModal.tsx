import React, { useState } from 'react'
import { Modal } from '@mantine/core'
import { Check, Copy, Globe, Loader2, RefreshCw, Trash2 } from 'lucide-react'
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

export default function CustomDomainModal({ opened, onClose, site, cnameTarget, onSiteUpdated }: Props) {
    const notify = useNotify()
    const [domainInput, setDomainInput] = useState(site.custom_domain || '')
    const [busy, setBusy] = useState(false)
    const [copied, setCopied] = useState(false)
    const [dnsHint, setDnsHint] = useState<string | null>(null)

    const copyTarget = () => {
        navigator.clipboard.writeText(cnameTarget)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
    }

    const handleAttach = async (e: React.FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setDnsHint(null)
        try {
            const res = await attachCustomDomain(site.uuid, domainInput)
            onSiteUpdated(res.site)
            if (res.dns_check.matched) {
                notify({ title: 'Domain Linked', message: 'DNS matched! Cloudflare SSL provisioning started.', color: 'green' })
            } else {
                setDnsHint(`Add the CNAME record below at your DNS provider, then click "Verify DNS & SSL".`)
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
                notify({ title: 'Verifying SSL', message: 'CNAME detected. Cloudflare is issuing your SSL certificate.', color: 'blue' })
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
        pending_dns: { label: 'Waiting for DNS', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
        verifying: { label: 'Issuing SSL', cls: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
        active: { label: 'Active (HTTPS)', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
        error: { label: 'DNS / SSL Error', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
    }
    const badge = statusBadge[site.custom_domain_status] || statusBadge.none

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                <div className='flex items-center gap-2 text-white font-semibold text-sm'>
                    <Globe className='h-4 w-4 text-blue-400' />
                    <span>Custom Domain (1 Free Slot)</span>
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
                <div className='rounded-xl border border-white/10 bg-neutral-900/70 p-3.5 space-y-2'>
                    <div className='flex items-center justify-between'>
                        <span className='text-neutral-400'>Required DNS Record at Your Registrar</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}>
                            {badge.label}
                        </span>
                    </div>
                    <div className='grid grid-cols-3 gap-2 rounded-lg bg-black/70 border border-white/5 p-2.5 font-mono text-[11px]'>
                        <div>
                            <div className='text-neutral-500 text-[10px]'>TYPE</div>
                            <div className='text-white font-semibold'>CNAME</div>
                        </div>
                        <div>
                            <div className='text-neutral-500 text-[10px]'>NAME / HOST</div>
                            <div className='text-white font-semibold'>www (or subdomain)</div>
                        </div>
                        <div className='flex items-center justify-between gap-1'>
                            <div className='min-w-0'>
                                <div className='text-neutral-500 text-[10px]'>TARGET</div>
                                <div className='text-blue-300 font-semibold truncate'>{cnameTarget}</div>
                            </div>
                            <button
                                type='button'
                                onClick={copyTarget}
                                className='rounded p-1 hover:bg-white/10 text-neutral-300'
                                title='Copy CNAME target'
                            >
                                {copied ? <Check className='h-3.5 w-3.5 text-emerald-400' /> : <Copy className='h-3.5 w-3.5' />}
                            </button>
                        </div>
                    </div>
                    <p className='text-[11px] text-neutral-500'>
                        Unverified domains are automatically released after 48 hours. Use a subdomain like{' '}
                        <span className='font-mono text-neutral-300'>www.yourdomain.com</span> and redirect your root domain to{' '}
                        <span className='font-mono text-neutral-300'>www</span>.
                    </p>
                </div>

                <form onSubmit={handleAttach} className='flex gap-2'>
                    <input
                        type='text'
                        required
                        value={domainInput}
                        onChange={e => setDomainInput(e.target.value)}
                        placeholder='www.yourdomain.com'
                        className='flex-1 rounded-xl bg-neutral-950 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-blue-500/60 focus:outline-none'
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
                    <div className='rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200'>
                        {dnsHint || site.custom_domain_error}
                    </div>
                )}

                {site.custom_domain && (
                    <div className='flex items-center justify-between pt-2 border-t border-white/10'>
                        <button
                            type='button'
                            disabled={busy}
                            onClick={handleVerify}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50'
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                            <span>Verify DNS &amp; SSL</span>
                        </button>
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
