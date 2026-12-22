import React, { useEffect, useRef, useState } from 'react'
import { Modal } from '@mantine/core'
import {
    AlertCircle,
    ArrowRight,
    Check,
    CheckCircle2,
    Copy,
    ExternalLink,
    Globe,
    Loader2,
    Rocket,
    ShieldCheck,
} from 'lucide-react'
import {
    SiteAdUnlockStatus,
    SiteLimits,
    SlugCheckResult,
    UserSiteRecord,
    checkSiteSlug,
    getSiteUnlockStatus,
    publishSite,
    saveSiteDraft,
    startSiteUnlockSession,
} from '@/api/sites'
import useNotify from '@/util/useNotify'

type Step = 'subdomain' | 'unlock' | 'live'

interface Props {
    opened: boolean
    onClose: () => void
    site: UserSiteRecord
    baseDomain: string
    initialAdUnlock: SiteAdUnlockStatus | null
    mode?: 'publish' | 'rename'
    onSiteUpdated: (site: UserSiteRecord, limits?: SiteLimits) => void
    onOpenCustomDomain?: (site: UserSiteRecord) => void
}

function suggestInitialSlug(site: UserSiteRecord): string {
    if (site.slug) return site.slug
    const rawBrand = String(site.draft_config?.brand?.name || '')
    const cleaned = rawBrand
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
    if (cleaned.length >= 3) return cleaned.slice(0, 32)
    return ''
}

export default function ClaimPublishModal({
    opened,
    onClose,
    site,
    baseDomain,
    initialAdUnlock,
    mode = 'publish',
    onSiteUpdated,
    onOpenCustomDomain,
}: Props) {
    const notify = useNotify()

    const [step, setStep] = useState<Step>('subdomain')
    const [slugInput, setSlugInput] = useState('')
    const [checkingSlug, setCheckingSlug] = useState(false)
    const [slugCheck, setSlugCheck] = useState<SlugCheckResult | null>(null)

    const [adStatus, setAdStatus] = useState<SiteAdUnlockStatus | null>(initialAdUnlock)
    const [startingLink, setStartingLink] = useState(false)
    const [activeLink, setActiveLink] = useState<string | null>(null)
    const [publishing, setPublishing] = useState(false)
    const [liveSite, setLiveSite] = useState<UserSiteRecord | null>(null)
    const [copied, setCopied] = useState(false)

    const autoPublishedRef = useRef(false)

    useEffect(() => {
        if (!opened) return
        autoPublishedRef.current = false
        setStep('subdomain')
        setSlugInput(suggestInitialSlug(site))
        setSlugCheck(null)
        setAdStatus(initialAdUnlock)
        setActiveLink(null)
        setLiveSite(null)
    }, [opened, site.uuid])

    // Live debounced subdomain validation
    useEffect(() => {
        if (!opened || step !== 'subdomain') return
        const clean = slugInput.trim().toLowerCase()
        if (!clean) {
            setSlugCheck(null)
            setCheckingSlug(false)
            return
        }

        let cancelled = false
        setCheckingSlug(true)
        const timer = setTimeout(async () => {
            try {
                const res = await checkSiteSlug(clean, site.uuid)
                if (!cancelled) setSlugCheck(res)
            } catch {
                if (!cancelled) setSlugCheck(null)
            } finally {
                if (!cancelled) setCheckingSlug(false)
            }
        }, 280)

        return () => {
            cancelled = true
            clearTimeout(timer)
        }
    }, [opened, step, slugInput, site.uuid])

    // Background polling during Step 2 (Shrinkme Unlock)
    useEffect(() => {
        if (!opened || step !== 'unlock') return
        let cancelled = false

        const poll = async () => {
            try {
                const next = await getSiteUnlockStatus()
                if (cancelled) return
                setAdStatus(next)
                if (next.unlocked && !autoPublishedRef.current) {
                    autoPublishedRef.current = true
                    await executePublish(slugInput.trim().toLowerCase())
                }
            } catch {
                // ignore transient polling errors
            }
        }

        poll()
        const interval = setInterval(poll, 2500)
        return () => {
            cancelled = true
            clearInterval(interval)
        }
    }, [opened, step])

    const needsUnlock =
        mode === 'publish' &&
        site.published_at === null &&
        Boolean(adStatus?.required && !adStatus?.unlocked)

    const executePublish = async (chosenSlug: string) => {
        setPublishing(true)
        try {
            const { site: updated, limits } = await publishSite(site.uuid, chosenSlug)
            onSiteUpdated(updated, limits)
            setLiveSite(updated)
            setStep('live')
            notify({
                title: 'Website Published',
                message: `Live at ${updated.default_url}`,
                color: 'green',
            })
        } catch (err: any) {
            if (err?.response?.status === 402 && err?.response?.data?.requires_unlock) {
                setAdStatus(err.response.data.ad_unlock)
                autoPublishedRef.current = false
                setStep('unlock')
            } else {
                const msg = err?.response?.data?.message || 'Could not publish website.'
                notify({ title: 'Publish Failed', message: msg, color: 'red' })
                autoPublishedRef.current = false
                setStep('subdomain')
                // Refresh slug check in case someone else claimed it concurrently
                checkSiteSlug(chosenSlug, site.uuid).then(setSlugCheck).catch(() => {})
            }
        } finally {
            setPublishing(false)
        }
    }

    const handleContinueFromSubdomain = async (e: React.FormEvent) => {
        e.preventDefault()
        const clean = slugInput.trim().toLowerCase()
        if (!clean) return

        if (mode === 'rename') {
            setPublishing(true)
            try {
                const updated = await saveSiteDraft(site.uuid, { slug: clean })
                onSiteUpdated(updated)
                notify({
                    title: 'Subdomain Updated',
                    message: updated.default_hostname
                        ? `Subdomain set to ${updated.default_hostname}`
                        : 'Subdomain updated.',
                    color: 'green',
                })
                onClose()
            } catch (err: any) {
                notify({
                    title: 'Could Not Update Subdomain',
                    message: err?.response?.data?.message || 'Validation failed.',
                    color: 'red',
                })
                checkSiteSlug(clean, site.uuid).then(setSlugCheck).catch(() => {})
            } finally {
                setPublishing(false)
            }
            return
        }

        // Check unlock status fresh before deciding step 2 vs direct publish
        if (site.published_at === null) {
            try {
                const freshUnlock = await getSiteUnlockStatus()
                setAdStatus(freshUnlock)
                if (freshUnlock.required && !freshUnlock.unlocked) {
                    setStep('unlock')
                    return
                }
            } catch {
                if (needsUnlock) {
                    setStep('unlock')
                    return
                }
            }
        }

        await executePublish(clean)
    }

    const handleStartShrinkme = async () => {
        setStartingLink(true)
        try {
            const nonce = crypto?.randomUUID ? crypto.randomUUID() : String(Date.now())
            const session = await startSiteUnlockSession(nonce)
            setActiveLink(session.shrinkme_url)
            window.open(session.shrinkme_url, '_blank', 'noopener,noreferrer')
        } catch (err: any) {
            notify({
                title: 'Could Not Start Link',
                message: err?.response?.data?.message || err?.message || 'Please try again.',
                color: 'red',
            })
        } finally {
            setStartingLink(false)
        }
    }

    const copyLiveUrl = (url: string) => {
        navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
    }

    const completed = adStatus?.completed ?? 0
    const required = adStatus?.links_required ?? 3
    const nextStepNum = Math.min(required, completed + 1)

    const stepsMeta =
        mode === 'rename'
            ? [{ id: 'subdomain', label: 'Subdomain' }]
            : [
                  { id: 'subdomain', label: '1. Subdomain' },
                  ...(site.published_at === null && adStatus?.required ? [{ id: 'unlock', label: '2. Verify' }] : []),
                  { id: 'live', label: site.published_at === null && adStatus?.required ? '3. Live' : '2. Live' },
              ]

    const canSubmitSlug =
        slugInput.trim().length >= 3 && !checkingSlug && Boolean(slugCheck?.available) && !publishing

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            centered
            size='lg'
            title={
                <div className='flex items-center gap-2 text-white font-semibold text-sm'>
                    <Rocket className='h-4 w-4 text-blue-400' />
                    <span>
                        {mode === 'rename'
                            ? 'Change Website Subdomain'
                            : site.published_at
                            ? 'Publish Site Update'
                            : 'Claim & Publish Website'}
                    </span>
                </div>
            }
            styles={{
                modal: { backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' },
                header: { backgroundColor: '#0a0a0a' },
            }}
        >
            <div className='space-y-5 text-xs'>
                {/* Stepper Pills */}
                {stepsMeta.length > 1 && (
                    <div className='flex items-center gap-2 rounded-xl border border-white/10 bg-neutral-900/60 p-1.5'>
                        {stepsMeta.map((s, idx) => {
                            const active = s.id === step
                            const isDone =
                                (step === 'unlock' && s.id === 'subdomain') ||
                                (step === 'live' && s.id !== 'live')
                            return (
                                <div
                                    key={s.id}
                                    className={`flex-1 rounded-lg px-3 py-1.5 text-center font-medium transition ${
                                        active
                                            ? 'bg-blue-600 text-white shadow-sm'
                                            : isDone
                                            ? 'bg-emerald-500/[0.15] text-emerald-300 border border-emerald-500/25'
                                            : 'text-neutral-500'
                                    }`}
                                >
                                    {isDone ? `✓ ${s.label}` : s.label}
                                    {idx < stepsMeta.length - 1 && <span className='sr-only'> next </span>}
                                </div>
                            )
                        })}
                    </div>
                )}

                {/* STEP 1: SUBDOMAIN PICKER & LIVE CHECK */}
                {step === 'subdomain' && (
                    <form onSubmit={handleContinueFromSubdomain} className='space-y-4'>
                        <div className='space-y-1.5'>
                            <label className='block font-medium text-neutral-300'>
                                Choose your free <span className='font-mono text-white'>.{baseDomain}</span> address
                            </label>
                            <div
                                className={`flex items-center rounded-xl bg-neutral-950 border overflow-hidden transition ${
                                    slugCheck?.available
                                        ? 'border-emerald-500/60'
                                        : slugCheck && !slugCheck.available
                                        ? 'border-rose-500/60'
                                        : 'border-white/[0.15] focus-within:border-blue-500/70'
                                }`}
                            >
                                <input
                                    type='text'
                                    required
                                    autoFocus
                                    minLength={3}
                                    maxLength={48}
                                    value={slugInput}
                                    onChange={e =>
                                        setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                                    }
                                    placeholder='my-brand'
                                    className='flex-1 bg-transparent px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none font-mono'
                                />
                                <span className='border-l border-white/10 bg-neutral-900 px-3.5 py-2.5 font-mono text-xs text-neutral-400'>
                                    .{baseDomain}
                                </span>
                            </div>

                            {/* Live Status Indicator */}
                            <div className='min-h-[20px] pt-1'>
                                {checkingSlug ? (
                                    <div className='flex items-center gap-1.5 text-[11px] text-neutral-400'>
                                        <Loader2 className='h-3.5 w-3.5 animate-spin text-blue-400' />
                                        <span>Checking availability...</span>
                                    </div>
                                ) : slugCheck?.available ? (
                                    <div className='flex items-center gap-1.5 text-[11px] text-emerald-400'>
                                        <CheckCircle2 className='h-3.5 w-3.5' />
                                        <span>
                                            Available! Your site will be live at{' '}
                                            <span className='font-mono font-semibold'>
                                                https://{slugCheck.hostname}
                                            </span>
                                        </span>
                                    </div>
                                ) : slugCheck && !slugCheck.available ? (
                                    <div className='space-y-2'>
                                        <div className='flex items-center gap-1.5 text-[11px] text-rose-400'>
                                            <AlertCircle className='h-3.5 w-3.5 shrink-0' />
                                            <span>{slugCheck.reason}</span>
                                        </div>
                                        {slugCheck.suggestions.length > 0 && (
                                            <div className='flex flex-wrap items-center gap-1.5'>
                                                <span className='text-[11px] text-neutral-500'>Try available:</span>
                                                {slugCheck.suggestions.map(sug => (
                                                    <button
                                                        key={sug}
                                                        type='button'
                                                        onClick={() => setSlugInput(sug)}
                                                        className='rounded-lg border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 font-mono text-[11px] text-blue-300 hover:bg-blue-500/20 transition'
                                                    >
                                                        {sug}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <p className='text-[11px] text-neutral-500'>
                                        3–48 lowercase letters, numbers, or hyphens. You can also attach a custom domain later.
                                    </p>
                                )}
                            </div>
                        </div>

                        {needsUnlock && (
                            <div className='rounded-xl border border-blue-500/25 bg-blue-500/10 p-3 text-[11px] text-blue-200 flex items-start gap-2'>
                                <ShieldCheck className='h-4 w-4 text-blue-400 shrink-0 mt-0.5' />
                                <span>
                                    Free accounts complete a one-time {required}-link sponsored check in the next step to go live.
                                    Editing stays unlimited forever.
                                </span>
                            </div>
                        )}

                        <div className='flex items-center justify-end gap-2 pt-2 border-t border-white/10'>
                            <button
                                type='button'
                                onClick={onClose}
                                className='rounded-xl border border-white/10 bg-neutral-900 px-4 py-2 text-xs text-neutral-300 hover:text-white'
                            >
                                Cancel
                            </button>
                            <button
                                type='submit'
                                disabled={!canSubmitSlug}
                                className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-blue-900/30 hover:opacity-95 disabled:opacity-40'
                            >
                                {publishing && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                                <span>
                                    {mode === 'rename'
                                        ? 'Save Subdomain'
                                        : needsUnlock
                                        ? 'Continue to Free Verification'
                                        : site.published_at
                                        ? 'Update Live Site'
                                        : 'Publish Live Now'}
                                </span>
                                <ArrowRight className='h-3.5 w-3.5' />
                            </button>
                        </div>
                    </form>
                )}

                {/* STEP 2: SHRINKME FREE VERIFICATION */}
                {step === 'unlock' && (
                    <div className='space-y-4'>
                        <div className='rounded-xl border border-white/10 bg-neutral-900/60 p-3.5 flex items-center justify-between'>
                            <div>
                                <div className='text-[11px] text-neutral-400'>Claiming Subdomain</div>
                                <div className='font-mono text-sm font-semibold text-white'>
                                    {slugInput}.{baseDomain}
                                </div>
                            </div>
                            <button
                                type='button'
                                onClick={() => setStep('subdomain')}
                                className='text-[11px] text-blue-400 hover:underline'
                            >
                                Change
                            </button>
                        </div>

                        <p className='text-neutral-400 leading-relaxed'>
                            Complete this one-time {required}-step sponsored check to activate and host{' '}
                            <span className='font-mono text-neutral-200'>{slugInput}.{baseDomain}</span> for free.
                            Your site will publish automatically as soon as the final step finishes.
                        </p>

                        <div className='grid grid-cols-3 gap-2'>
                            {Array.from({ length: required }).map((_, idx) => {
                                const done = idx < completed
                                const current = idx === completed
                                return (
                                    <div
                                        key={idx}
                                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-medium ${
                                            done
                                                ? 'border-emerald-500/40 bg-emerald-500/[0.15] text-emerald-300'
                                                : current
                                                ? 'border-blue-500/40 bg-blue-500/[0.15] text-blue-300'
                                                : 'border-white/10 bg-neutral-900/60 text-neutral-500'
                                        }`}
                                    >
                                        {done && <CheckCircle2 className='h-3.5 w-3.5' />}
                                        <span>
                                            Step {idx + 1}/{required}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>

                        <div className='flex flex-col gap-2 pt-1'>
                            <button
                                type='button'
                                disabled={startingLink || publishing || Boolean(adStatus?.unlocked)}
                                onClick={handleStartShrinkme}
                                className='inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50'
                            >
                                {startingLink || publishing ? (
                                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                                ) : (
                                    <ExternalLink className='h-3.5 w-3.5' />
                                )}
                                <span>
                                    {publishing
                                        ? 'Publishing your website...'
                                        : `Open Sponsored Link (${nextStepNum}/${required})`}
                                </span>
                            </button>

                            {activeLink && (
                                <a
                                    href={activeLink}
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    className='text-center text-[11px] text-blue-400 hover:underline'
                                >
                                    Tab didn&apos;t open? Click here to open Link {nextStepNum}/{required}
                                </a>
                            )}
                        </div>

                        <div className='flex items-center justify-center gap-2 text-[11px] text-neutral-500'>
                            <Loader2 className='h-3 w-3 animate-spin text-blue-400' />
                            <span>
                                Waiting automatically for step completion ({completed}/{required})...
                            </span>
                        </div>
                    </div>
                )}

                {/* STEP 3: LIVE CONFIRMATION */}
                {step === 'live' && liveSite && (
                    <div className='space-y-4'>
                        <div className='rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-2'>
                            <CheckCircle2 className='mx-auto h-9 w-9 text-emerald-400' />
                            <h3 className='text-base font-semibold text-white'>Your website is live!</h3>
                            <p className='text-xs text-emerald-200/80'>
                                Deployed to Cloudflare edge network with automatic HTTPS.
                            </p>
                        </div>

                        {liveSite.default_url && (
                            <div className='flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-neutral-950 px-3.5 py-2.5'>
                                <a
                                    href={liveSite.default_url}
                                    target='_blank'
                                    rel='noopener noreferrer'
                                    className='font-mono text-xs text-blue-400 hover:underline truncate'
                                >
                                    {liveSite.default_url}
                                </a>
                                <div className='flex items-center gap-1.5 shrink-0'>
                                    <button
                                        type='button'
                                        onClick={() => copyLiveUrl(liveSite.default_url!)}
                                        className='inline-flex items-center gap-1 rounded-lg border border-white/10 bg-neutral-900 px-2.5 py-1 text-[11px] text-neutral-200 hover:bg-neutral-800'
                                    >
                                        {copied ? (
                                            <Check className='h-3 w-3 text-emerald-400' />
                                        ) : (
                                            <Copy className='h-3 w-3' />
                                        )}
                                        <span>{copied ? 'Copied' : 'Copy'}</span>
                                    </button>
                                    <a
                                        href={liveSite.default_url}
                                        target='_blank'
                                        rel='noopener noreferrer'
                                        className='inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-500'
                                    >
                                        <span>Visit</span>
                                        <ExternalLink className='h-3 w-3' />
                                    </a>
                                </div>
                            </div>
                        )}

                        <div className='flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10'>
                            {onOpenCustomDomain ? (
                                <button
                                    type='button'
                                    onClick={() => {
                                        onClose()
                                        onOpenCustomDomain(liveSite)
                                    }}
                                    className='inline-flex items-center gap-1.5 rounded-xl border border-white/[0.15] bg-neutral-900 px-3.5 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-800'
                                >
                                    <Globe className='h-3.5 w-3.5 text-blue-400' />
                                    <span>Connect Custom Domain</span>
                                </button>
                            ) : (
                                <span />
                            )}

                            <button
                                type='button'
                                onClick={onClose}
                                className='rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-500'
                            >
                                Done
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    )
}
