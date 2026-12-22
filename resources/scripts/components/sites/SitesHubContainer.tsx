import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Modal } from '@mantine/core'
import {
    AlertTriangle,
    ArrowLeft,
    Check,
    Copy,
    ExternalLink,
    Eye,
    Globe,
    Inbox,
    LayoutTemplate,
    Loader2,
    Monitor,
    Palette,
    Pencil,
    Plus,
    Rocket,
    Save,
    Smartphone,
    Sparkles,
    Trash2,
    Users,
} from 'lucide-react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import {
    SiteAdUnlockStatus,
    SiteLimits,
    SiteTemplateDefinition,
    UserSiteRecord,
    clearGuestSiteDraft,
    createSite,
    deleteSite,
    getSitesOverview,
    loadGuestSiteDraft,
    publishSite,
    saveSiteDraft,
    unlockExtraSiteSlot,
    unpublishSite,
} from '@/api/sites'
import SchemaFormPanel from './SchemaFormPanel'
import SiteLivePreview from './SiteLivePreview'
import SiteThumbnailPreview from './SiteThumbnailPreview'
import TemplatePreviewModal from './TemplatePreviewModal'
import CustomDomainModal from './CustomDomainModal'
import ClaimPublishModal from './ClaimPublishModal'
import SubmissionsModal from './SubmissionsModal'
import useNotify from '@/util/useNotify'

export default function SitesHubContainer() {
    const notify = useNotify()
    const [searchParams, setSearchParams] = useSearchParams()

    const [loading, setLoading] = useState(true)
    const [sites, setSites] = useState<UserSiteRecord[]>([])
    const [templates, setTemplates] = useState<SiteTemplateDefinition[]>([])
    const [adUnlock, setAdUnlock] = useState<SiteAdUnlockStatus | null>(null)
    const [limits, setLimits] = useState<SiteLimits | null>(null)
    const [configMeta, setConfigMeta] = useState({
        base_domain: 'vertexnodes.top',
        cname_target: 'cname.vertexnodes.top',
        kv_configured: false,
        saas_configured: false,
        b2_configured: false,
    })

    // Active site in split-screen editor
    const [editingSiteUuid, setEditingSiteUuid] = useState<string | null>(null)
    const [draftConfig, setDraftConfig] = useState<Record<string, any>>({})
    const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop')
    const [saving, setSaving] = useState(false)
    const [publishing, setPublishing] = useState(false)
    const [dirty, setDirty] = useState(false)
    const [launchingTemplateId, setLaunchingTemplateId] = useState<string | null>(null)
    const [unlockingSlot, setUnlockingSlot] = useState(false)

    // Modals & Popovers
    const [claimModalState, setClaimModalState] = useState<{
        site: UserSiteRecord
        mode: 'publish' | 'rename'
    } | null>(null)
    const [domainModalSite, setDomainModalSite] = useState<UserSiteRecord | null>(null)
    const [submissionsSite, setSubmissionsSite] = useState<UserSiteRecord | null>(null)
    const [previewTemplate, setPreviewTemplate] = useState<SiteTemplateDefinition | null>(null)
    const [deleteTargetSite, setDeleteTargetSite] = useState<UserSiteRecord | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [quotaModalOpen, setQuotaModalOpen] = useState(false)
    const [copiedUuid, setCopiedUuid] = useState<string | null>(null)

    const guestImportHandledRef = useRef(false)
    const templateParamHandledRef = useRef(false)
    const templatesSectionRef = useRef<HTMLDivElement | null>(null)

    const loadOverview = async () => {
        setLoading(true)
        try {
            const res = await getSitesOverview()
            setSites(res.sites || [])
            setTemplates(res.templates || [])
            setAdUnlock(res.ad_unlock || null)
            setLimits(res.limits || null)
            setConfigMeta(res.config)
        } catch (err: any) {
            notify({
                title: 'Load Error',
                message: err?.response?.data?.message || 'Failed to load websites.',
                color: 'red',
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadOverview()
    }, [])

    const activeSite = useMemo(
        () => sites.find(s => s.uuid === editingSiteUuid) || null,
        [sites, editingSiteUuid]
    )

    const activeTemplate = useMemo(
        () => templates.find(t => t.id === activeSite?.template_id) || templates[0] || null,
        [templates, activeSite]
    )

    const openEditor = useCallback((site: UserSiteRecord) => {
        setEditingSiteUuid(site.uuid)
        setDraftConfig(structuredClone(site.draft_config || {}))
        setDirty(false)
    }, [])

    const updateSiteInList = useCallback(
        (updated: UserSiteRecord, nextLimits?: SiteLimits) => {
            setSites(prev => prev.map(s => (s.uuid === updated.uuid ? updated : s)))
            if (nextLimits) setLimits(nextLimits)
            if (domainModalSite?.uuid === updated.uuid) setDomainModalSite(updated)
        },
        [domainModalSite?.uuid]
    )

    const isAtSiteLimit = Boolean(
        limits && limits.max_sites !== null && limits.used_sites >= limits.max_sites
    )

    const launchTemplateInstant = useCallback(
        async (templateId: string, presetId?: string | null, customDraftConfig?: Record<string, any>) => {
            if (isAtSiteLimit) {
                setQuotaModalOpen(true)
                return
            }

            setLaunchingTemplateId(templateId)
            try {
                const { site: created, limits: nextLimits } = await createSite({
                    template_id: templateId,
                    preset_id: presetId || null,
                    slug: null,
                    ...(customDraftConfig ? { draft_config: customDraftConfig } : {}),
                })
                setSites(prev => [created, ...prev])
                if (nextLimits) setLimits(nextLimits)
                openEditor(created)
                notify({
                    title: 'Editor Ready',
                    message: 'Customize your design freely — claim your free subdomain when you publish.',
                    color: 'green',
                })
            } catch (err: any) {
                const errLimits = err?.response?.data?.limits as SiteLimits | undefined
                if (errLimits) setLimits(errLimits)
                if (err?.response?.status === 422 && errLimits) {
                    setQuotaModalOpen(true)
                } else {
                    notify({
                        title: 'Could Not Launch Template',
                        message: err?.response?.data?.message || err?.message || 'Failed to create draft.',
                        color: 'red',
                    })
                }
            } finally {
                setLaunchingTemplateId(null)
            }
        },
        [isAtSiteLimit, notify, openEditor]
    )

    // Auto-import guest draft from /templates (?import_guest=1) or instant-launch (?template=<id>)
    useEffect(() => {
        if (loading || templates.length === 0) return

        const importGuest = searchParams.get('import_guest')
        if (importGuest === '1' && !guestImportHandledRef.current) {
            guestImportHandledRef.current = true
            const guestDraft = loadGuestSiteDraft()
            const next = new URLSearchParams(searchParams)
            next.delete('import_guest')
            next.delete('template')
            setSearchParams(next, { replace: true })

            if (guestDraft && templates.some(t => t.id === guestDraft.template_id)) {
                clearGuestSiteDraft()
                launchTemplateInstant(guestDraft.template_id, guestDraft.preset_id, guestDraft.draft_config)
                return
            }
        }

        const tplParam = searchParams.get('template')
        if (tplParam && !templateParamHandledRef.current && templates.some(t => t.id === tplParam)) {
            templateParamHandledRef.current = true
            const next = new URLSearchParams(searchParams)
            next.delete('template')
            setSearchParams(next, { replace: true })
            launchTemplateInstant(tplParam)
        }
    }, [loading, templates, searchParams, setSearchParams, launchTemplateInstant])

    const handleSaveDraft = useCallback(
        async (silent = false): Promise<UserSiteRecord | null> => {
            if (!activeSite) return null
            setSaving(true)
            try {
                const updated = await saveSiteDraft(activeSite.uuid, { draft_config: draftConfig })
                updateSiteInList(updated)
                setDirty(false)
                if (!silent) {
                    notify({ title: 'Draft Saved', message: 'Your changes were saved.', color: 'green' })
                }
                return updated
            } catch (err: any) {
                const firstErr = Object.values(err?.response?.data?.errors || {})[0] as string[] | undefined
                notify({
                    title: 'Validation Error',
                    message: firstErr?.[0] || err?.response?.data?.message || 'Could not save draft.',
                    color: 'red',
                })
                return null
            } finally {
                setSaving(false)
            }
        },
        [activeSite, draftConfig, notify, updateSiteInList]
    )

    // Debounced auto-save in split-screen editor
    useEffect(() => {
        if (!activeSite || !dirty || saving) return
        const timer = setTimeout(() => {
            handleSaveDraft(true)
        }, 1600)
        return () => clearTimeout(timer)
    }, [activeSite, dirty, draftConfig, saving, handleSaveDraft])

    // Ctrl+S / Cmd+S shortcut inside split-screen editor
    useEffect(() => {
        if (!activeSite) return
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault()
                handleSaveDraft(false)
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [activeSite, handleSaveDraft])

    const handlePublishClick = async (targetSite: UserSiteRecord) => {
        // Save pending editor changes first
        let current = targetSite
        if (activeSite && activeSite.uuid === targetSite.uuid && dirty) {
            const saved = await handleSaveDraft(true)
            if (!saved) return
            current = saved
        }

        // If unclaimed OR first-time publish, open unified Claim & Publish stepper
        if (!current.slug || current.published_at === null) {
            setClaimModalState({ site: current, mode: 'publish' })
            return
        }

        // Already claimed & previously published -> update live site directly
        setPublishing(true)
        try {
            const { site: updated, limits: nextLimits } = await publishSite(current.uuid, current.slug)
            updateSiteInList(updated, nextLimits)
            setDirty(false)
            notify({
                title: 'Website Updated',
                message: `Live changes deployed to ${updated.default_url}`,
                color: 'green',
            })
        } catch (err: any) {
            if (err?.response?.status === 402 && err?.response?.data?.requires_unlock) {
                setAdUnlock(err.response.data.ad_unlock)
                setClaimModalState({ site: current, mode: 'publish' })
            } else {
                notify({
                    title: 'Publish Failed',
                    message: err?.response?.data?.message || 'Failed to publish website.',
                    color: 'red',
                })
            }
        } finally {
            setPublishing(false)
        }
    }

    const handleUnpublish = async (site: UserSiteRecord) => {
        try {
            const updated = await unpublishSite(site.uuid)
            updateSiteInList(updated)
            notify({
                title: 'Taken Offline',
                message: `${updated.default_hostname || 'Site'} is now in draft mode.`,
                color: 'gray',
            })
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to unpublish.', color: 'red' })
        }
    }

    const handleConfirmDelete = async () => {
        if (!deleteTargetSite) return
        setDeleting(true)
        try {
            const { limits: nextLimits } = await deleteSite(deleteTargetSite.uuid)
            setSites(prev => prev.filter(s => s.uuid !== deleteTargetSite.uuid))
            if (nextLimits) setLimits(nextLimits)
            if (editingSiteUuid === deleteTargetSite.uuid) setEditingSiteUuid(null)
            setDeleteTargetSite(null)
            notify({ title: 'Website Deleted', message: 'Your slot is now free.', color: 'gray' })
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to delete site.', color: 'red' })
        } finally {
            setDeleting(false)
        }
    }

    const handleUnlockExtraSlot = async () => {
        setUnlockingSlot(true)
        try {
            const res = await unlockExtraSiteSlot()
            setLimits(res.limits)
            setQuotaModalOpen(false)
            notify({
                title: '2nd Website Slot Unlocked',
                message: res.message || 'You can now claim up to 2 websites, subdomains & custom domains.',
                color: 'green',
            })
        } catch (err: any) {
            notify({
                title: 'Could Not Unlock Slot',
                message: err?.response?.data?.message || 'Check your unclaimed Discord invites.',
                color: 'red',
            })
        } finally {
            setUnlockingSlot(false)
        }
    }

    const copyUrl = (uuid: string, url: string) => {
        navigator.clipboard.writeText(url)
        setCopiedUuid(uuid)
        setTimeout(() => setCopiedUuid(prev => (prev === uuid ? null : prev)), 1600)
    }

    // ─── Split-Screen Editor View ───────────────────────────────────────────────
    if (activeSite && activeTemplate) {
        const liveUrl =
            activeSite.custom_domain && activeSite.custom_domain_status === 'active'
                ? activeSite.custom_domain_url!
                : activeSite.default_url

        return (
            <div className='flex h-[calc(100vh-5rem)] flex-col bg-black text-white'>
                {/* Editor Top Bar */}
                <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-neutral-950/90 px-4 py-2.5'>
                    <div className='flex items-center gap-3'>
                        <button
                            type='button'
                            onClick={() => setEditingSiteUuid(null)}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:text-white'
                        >
                            <ArrowLeft className='h-3.5 w-3.5' />
                            <span>All Sites</span>
                        </button>
                        <div>
                            <div className='flex items-center gap-2'>
                                <span className='text-sm font-semibold'>{activeTemplate.name}</span>
                                <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                        activeSite.status === 'published'
                                            ? 'bg-emerald-500/[0.15] text-emerald-300 border border-emerald-500/30'
                                            : 'bg-amber-500/[0.15] text-amber-300 border border-amber-500/30'
                                    }`}
                                >
                                    {activeSite.status === 'draft' && !activeSite.slug ? 'unclaimed draft' : activeSite.status}
                                </span>
                                {saving ? (
                                    <span className='text-[11px] text-neutral-400'>• Auto-saving...</span>
                                ) : dirty ? (
                                    <span className='text-[11px] text-blue-400'>• Unsaved changes</span>
                                ) : (
                                    <span className='text-[11px] text-neutral-500'>• Saved</span>
                                )}
                            </div>
                            <div className='flex items-center gap-2 mt-0.5'>
                                <button
                                    type='button'
                                    onClick={() => setClaimModalState({ site: activeSite, mode: 'rename' })}
                                    className='inline-flex items-center gap-1 font-mono text-[11px] text-neutral-300 hover:text-blue-400 transition'
                                    title='Click to claim or change subdomain'
                                >
                                    <span>
                                        {activeSite.default_hostname || `Pick subdomain (.${configMeta.base_domain})`}
                                    </span>
                                    <Pencil className='h-2.5 w-2.5 text-neutral-500' />
                                </button>
                                {liveUrl && activeSite.status === 'published' && (
                                    <button
                                        type='button'
                                        onClick={() => copyUrl(activeSite.uuid, liveUrl)}
                                        className='text-neutral-500 hover:text-white'
                                        title='Copy live URL'
                                    >
                                        {copiedUuid === activeSite.uuid ? (
                                            <Check className='h-3 w-3 text-emerald-400' />
                                        ) : (
                                            <Copy className='h-3 w-3' />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className='flex items-center gap-2'>
                        <div className='hidden sm:flex items-center rounded-xl border border-white/10 bg-neutral-900 p-0.5'>
                            <button
                                type='button'
                                onClick={() => setViewport('desktop')}
                                className={`rounded-lg p-1.5 ${
                                    viewport === 'desktop' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'
                                }`}
                                title='Desktop preview'
                            >
                                <Monitor className='h-3.5 w-3.5' />
                            </button>
                            <button
                                type='button'
                                onClick={() => setViewport('mobile')}
                                className={`rounded-lg p-1.5 ${
                                    viewport === 'mobile' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'
                                }`}
                                title='Mobile preview'
                            >
                                <Smartphone className='h-3.5 w-3.5' />
                            </button>
                        </div>

                        <button
                            type='button'
                            onClick={() => setDomainModalSite(activeSite)}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800'
                        >
                            <Globe className='h-3.5 w-3.5 text-blue-400' />
                            <span>Domain</span>
                        </button>

                        <button
                            type='button'
                            disabled={saving}
                            onClick={() => handleSaveDraft(false)}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50'
                        >
                            {saving ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Save className='h-3.5 w-3.5' />}
                            <span>Save</span>
                        </button>

                        <button
                            type='button'
                            disabled={publishing}
                            onClick={() => handlePublishClick(activeSite)}
                            className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 px-4 py-1.5 text-xs font-semibold text-white shadow-lg shadow-blue-900/40 hover:opacity-95 disabled:opacity-50'
                        >
                            {publishing ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Rocket className='h-3.5 w-3.5' />}
                            <span>
                                {activeSite.status === 'published'
                                    ? 'Update Live Site'
                                    : activeSite.slug
                                    ? 'Publish Site'
                                    : 'Claim & Publish'}
                            </span>
                        </button>

                        {activeSite.status === 'published' && liveUrl && (
                            <a
                                href={liveUrl}
                                target='_blank'
                                rel='noopener noreferrer'
                                className='inline-flex items-center gap-1 rounded-xl border border-white/10 bg-neutral-900 px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white'
                                title='Open live site'
                            >
                                <ExternalLink className='h-3.5 w-3.5' />
                            </a>
                        )}
                    </div>
                </div>

                {/* Split-Screen Body */}
                <div className='grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12'>
                    <div className='lg:col-span-4 xl:col-span-4 min-h-0 overflow-hidden'>
                        <SchemaFormPanel
                            siteUuid={activeSite.uuid}
                            schema={activeTemplate.schema}
                            value={draftConfig}
                            b2Configured={configMeta.b2_configured}
                            onChange={next => {
                                setDraftConfig(next)
                                setDirty(true)
                            }}
                        />
                    </div>
                    <div className='hidden lg:block lg:col-span-8 xl:col-span-8 min-h-0 overflow-hidden'>
                        <SiteLivePreview
                            templateId={activeSite.template_id}
                            config={draftConfig}
                            viewport={viewport}
                            urlLabel={
                                (liveUrl || `unclaimed.${configMeta.base_domain}`).replace(/^https?:\/\//, '')
                            }
                        />
                    </div>
                </div>

                {domainModalSite && (
                    <CustomDomainModal
                        opened={Boolean(domainModalSite)}
                        onClose={() => setDomainModalSite(null)}
                        site={domainModalSite}
                        cnameTarget={configMeta.cname_target}
                        onSiteUpdated={updateSiteInList}
                    />
                )}

                {claimModalState && (
                    <ClaimPublishModal
                        opened={Boolean(claimModalState)}
                        onClose={() => setClaimModalState(null)}
                        site={claimModalState.site}
                        baseDomain={configMeta.base_domain}
                        initialAdUnlock={adUnlock}
                        mode={claimModalState.mode}
                        onSiteUpdated={updateSiteInList}
                        onOpenCustomDomain={updatedSite => setDomainModalSite(updatedSite)}
                    />
                )}
            </div>
        )
    }

    // ─── Websites Hub & Template Gallery View ───────────────────────────────────
    const tierLabel: Record<string, string> = {
        free: limits?.extra_site_unlocked ? 'Free + Invite Boost' : 'Free Tier',
        paid: 'Paid VPS Tier',
        reseller: 'Reseller Tier',
        admin: 'Admin Unlimited',
    }

    return (
        <PageContentBlock title='Websites'>
            <div className='space-y-8'>
                {/* Hero Header + Quota Strip */}
                <div className='rounded-2xl border border-white/10 bg-neutral-900/[0.65] p-6 backdrop-blur-xl space-y-5'>
                    <div className='flex flex-wrap items-center justify-between gap-4'>
                        <div>
                            <h1 className='text-2xl font-bold tracking-tight text-white'>Websites</h1>
                            <p className='mt-1 text-sm text-neutral-400'>
                                Pick any template to start customizing immediately, then claim your free{' '}
                                <span className='font-mono text-neutral-200'>*.{configMeta.base_domain}</span> subdomain when you&apos;re ready to go live.
                            </p>
                        </div>
                        <button
                            type='button'
                            onClick={() => templatesSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
                            className='inline-flex items-center gap-2 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/40 hover:opacity-95'
                        >
                            <Plus className='h-4 w-4' />
                            <span>New Website</span>
                        </button>
                    </div>

                    {limits && (
                        <div className='flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs'>
                            <div className='flex flex-wrap items-center gap-3'>
                                <span className='rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 font-semibold text-blue-300'>
                                    {tierLabel[limits.tier] || 'Free Tier'}
                                </span>
                                <div className='text-neutral-300'>
                                    Websites &amp; Subdomains:{' '}
                                    <span className='font-mono font-semibold text-white'>
                                        {limits.used_sites}/{limits.max_sites === null ? '∞' : limits.max_sites}
                                    </span>
                                </div>
                                <div className='text-neutral-400'>
                                    Custom Domains:{' '}
                                    <span className='font-mono font-semibold text-neutral-200'>
                                        {limits.used_custom_domains}/
                                        {limits.max_custom_domains === null ? '∞' : limits.max_custom_domains}
                                    </span>
                                </div>
                            </div>

                            {limits.can_unlock_extra_with_invites && (
                                <div className='flex flex-wrap items-center gap-2.5'>
                                    <span className='text-neutral-400 flex items-center gap-1.5'>
                                        <Users className='h-3.5 w-3.5 text-blue-400' />
                                        <span>
                                            Unclaimed Invites:{' '}
                                            <strong className='text-white font-mono'>
                                                {limits.unclaimed_invites}/{limits.invites_required_for_extra}
                                            </strong>
                                        </span>
                                    </span>

                                    {!limits.discord_linked ? (
                                        <Link
                                            to='/earn'
                                            className='rounded-xl border border-white/[0.15] bg-neutral-950 px-3 py-1.5 font-semibold text-neutral-200 hover:bg-neutral-800'
                                        >
                                            Link Discord for +1 Site
                                        </Link>
                                    ) : limits.unclaimed_invites >= limits.invites_required_for_extra ? (
                                        <button
                                            type='button'
                                            disabled={unlockingSlot}
                                            onClick={handleUnlockExtraSlot}
                                            className='inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/[0.15] px-3.5 py-1.5 font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50'
                                        >
                                            {unlockingSlot && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                                            <span>Unlock +1 Site &amp; Domain (5 Invites)</span>
                                        </button>
                                    ) : (
                                        <Link
                                            to='/earn'
                                            className='rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 font-medium text-blue-300 hover:bg-blue-500/20'
                                        >
                                            Invite {limits.invites_required_for_extra - limits.unclaimed_invites} more for +1 Site
                                        </Link>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {loading ? (
                    <div className='flex items-center justify-center py-16 text-neutral-400'>
                        <Loader2 className='h-6 w-6 animate-spin' />
                    </div>
                ) : (
                    <>
                        {/* User's Existing Websites */}
                        <div className='space-y-3'>
                            <h2 className='text-sm font-semibold uppercase tracking-wider text-neutral-400'>
                                Your Sites ({sites.length})
                            </h2>

                            {sites.length === 0 ? (
                                <div className='rounded-2xl border border-dashed border-white/[0.15] bg-neutral-950/60 p-10 text-center'>
                                    <LayoutTemplate className='mx-auto h-8 w-8 text-blue-400 mb-3' />
                                    <h3 className='text-base font-semibold text-white'>No websites created yet</h3>
                                    <p className='mt-1 text-xs text-neutral-400 max-w-md mx-auto'>
                                        Click &ldquo;Use Template&rdquo; on any design below to open the split-screen editor immediately. You only claim a subdomain when you publish.
                                    </p>
                                </div>
                            ) : (
                                <div className='grid gap-5 md:grid-cols-2 lg:grid-cols-3'>
                                    {sites.map(site => {
                                        const tpl = templates.find(t => t.id === site.template_id)
                                        const brandName = site.draft_config?.brand?.name || site.slug || 'Untitled Website'
                                        const primaryUrl =
                                            site.custom_domain && site.custom_domain_status === 'active'
                                                ? site.custom_domain_url
                                                : site.default_url
                                        return (
                                            <div
                                                key={site.uuid}
                                                className='flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/[0.65] backdrop-blur-xl'
                                            >
                                                <div
                                                    onClick={() => openEditor(site)}
                                                    className='relative cursor-pointer border-b border-white/10 group'
                                                >
                                                    <SiteThumbnailPreview
                                                        templateId={site.template_id}
                                                        config={site.draft_config || {}}
                                                    />
                                                    <span
                                                        className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize border backdrop-blur-md ${
                                                            site.status === 'published'
                                                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/[0.35]'
                                                                : site.status === 'suspended'
                                                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/[0.35]'
                                                                : 'bg-amber-500/20 text-amber-300 border-amber-500/[0.35]'
                                                        }`}
                                                    >
                                                        {site.status === 'draft' && !site.slug ? 'Unclaimed Draft' : site.status}
                                                    </span>
                                                    <div className='absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100'>
                                                        <span className='inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-neutral-950/90 px-3.5 py-2 text-xs font-semibold text-white'>
                                                            <Palette className='h-3.5 w-3.5 text-blue-400' />
                                                            Open Editor
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className='flex flex-1 flex-col justify-between p-5 space-y-4'>
                                                    <div className='space-y-2'>
                                                        <div>
                                                            <div className='text-base font-semibold text-white truncate'>
                                                                {brandName}
                                                            </div>
                                                            <div className='text-xs text-neutral-400'>
                                                                {tpl?.name || site.template_id}
                                                            </div>
                                                        </div>

                                                        <div className='space-y-1.5 pt-1 text-xs'>
                                                            {site.default_hostname && site.default_url ? (
                                                                <div className='flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5'>
                                                                    <a
                                                                        href={site.default_url}
                                                                        target='_blank'
                                                                        rel='noopener noreferrer'
                                                                        className='inline-flex items-center gap-1 font-mono text-[11px] text-blue-400 hover:underline truncate'
                                                                    >
                                                                        <span className='truncate'>{site.default_hostname}</span>
                                                                        <ExternalLink className='h-3 w-3 shrink-0' />
                                                                    </a>
                                                                    <div className='flex items-center gap-1 shrink-0'>
                                                                        <button
                                                                            type='button'
                                                                            onClick={() => copyUrl(site.uuid, primaryUrl || site.default_url!)}
                                                                            className='rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white'
                                                                            title='Copy URL'
                                                                        >
                                                                            {copiedUuid === site.uuid ? (
                                                                                <Check className='h-3 w-3 text-emerald-400' />
                                                                            ) : (
                                                                                <Copy className='h-3 w-3' />
                                                                            )}
                                                                        </button>
                                                                        <button
                                                                            type='button'
                                                                            onClick={() =>
                                                                                setClaimModalState({ site, mode: 'rename' })
                                                                            }
                                                                            className='rounded p-1 text-neutral-400 hover:bg-white/10 hover:text-white'
                                                                            title='Change subdomain'
                                                                        >
                                                                            <Pencil className='h-3 w-3' />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    type='button'
                                                                    onClick={() =>
                                                                        setClaimModalState({ site, mode: 'rename' })
                                                                    }
                                                                    className='w-full text-left rounded-lg border border-dashed border-white/[0.15] bg-black/30 px-2.5 py-1.5 text-[11px] text-neutral-400 hover:border-blue-500/40 hover:text-blue-300 transition'
                                                                >
                                                                    No subdomain claimed yet — click to pick one
                                                                </button>
                                                            )}

                                                            {site.custom_domain && (
                                                                <div className='flex items-center gap-1.5 font-mono text-[11px] text-neutral-300'>
                                                                    <Globe className='h-3 w-3 text-emerald-400 shrink-0' />
                                                                    <span className='truncate'>{site.custom_domain}</span>
                                                                    <span className='text-neutral-500'>
                                                                        ({site.custom_domain_status})
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className='flex flex-wrap items-center gap-2 border-t border-white/10 pt-3'>
                                                        <button
                                                            type='button'
                                                            onClick={() => openEditor(site)}
                                                            className='flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600/20 border border-blue-500/30 px-3 py-1.5 text-xs font-semibold text-blue-300 hover:bg-blue-600/30'
                                                        >
                                                            <Palette className='h-3.5 w-3.5' />
                                                            <span>Edit</span>
                                                        </button>
                                                        <button
                                                            type='button'
                                                            onClick={() => setDomainModalSite(site)}
                                                            className='rounded-xl border border-white/10 bg-neutral-950 p-1.5 text-neutral-300 hover:text-white'
                                                            title='Custom domain'
                                                        >
                                                            <Globe className='h-4 w-4' />
                                                        </button>
                                                        <button
                                                            type='button'
                                                            onClick={() => setSubmissionsSite(site)}
                                                            className='relative rounded-xl border border-white/10 bg-neutral-950 p-1.5 text-neutral-300 hover:text-white'
                                                            title='Form submissions'
                                                        >
                                                            <Inbox className='h-4 w-4' />
                                                            {site.submissions_count > 0 && (
                                                                <span className='absolute -right-1 -top-1 rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white'>
                                                                    {site.submissions_count}
                                                                </span>
                                                            )}
                                                        </button>
                                                        {site.status === 'published' ? (
                                                            <button
                                                                type='button'
                                                                onClick={() => handleUnpublish(site)}
                                                                className='rounded-xl border border-white/10 bg-neutral-950 px-2.5 py-1.5 text-[11px] text-neutral-400 hover:text-white'
                                                            >
                                                                Take Offline
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type='button'
                                                                disabled={site.status === 'suspended'}
                                                                onClick={() => handlePublishClick(site)}
                                                                className='rounded-xl border border-emerald-500/30 bg-emerald-500/[0.15] px-2.5 py-1.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40'
                                                            >
                                                                {site.slug ? 'Publish' : 'Claim & Publish'}
                                                            </button>
                                                        )}
                                                        <button
                                                            type='button'
                                                            onClick={() => setDeleteTargetSite(site)}
                                                            className='rounded-xl border border-white/10 bg-neutral-950 p-1.5 text-neutral-400 hover:text-rose-400'
                                                            title='Delete site'
                                                        >
                                                            <Trash2 className='h-4 w-4' />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Available Templates Gallery */}
                        <div ref={templatesSectionRef} className='space-y-4'>
                            <div className='flex items-center justify-between'>
                                <h2 className='text-sm font-semibold uppercase tracking-wider text-neutral-400'>
                                    Available Templates
                                </h2>
                                <span className='text-xs text-neutral-500'>
                                    {templates.length} templates ready — instant split-screen editor
                                </span>
                            </div>
                            <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
                                {templates.map(tpl => {
                                    const isLaunching = launchingTemplateId === tpl.id
                                    return (
                                        <div
                                            key={tpl.id}
                                            className='group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/50 transition hover:border-white/20 hover:bg-neutral-900/75'
                                        >
                                            <div className='relative border-b border-white/10'>
                                                <SiteThumbnailPreview templateId={tpl.id} config={tpl.defaults} />
                                                {tpl.badge && (
                                                    <span className='absolute right-3 top-3 rounded-full border border-white/[0.15] bg-black/75 px-2.5 py-0.5 text-[10px] font-medium text-neutral-200 backdrop-blur-md'>
                                                        {tpl.badge}
                                                    </span>
                                                )}
                                                <button
                                                    type='button'
                                                    onClick={() => setPreviewTemplate(tpl)}
                                                    className='absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition group-hover:opacity-100'
                                                >
                                                    <span className='inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-neutral-950/90 px-3.5 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-md'>
                                                        <Eye className='h-3.5 w-3.5 text-blue-400' />
                                                        Live Preview
                                                    </span>
                                                </button>
                                            </div>

                                            <div className='flex flex-1 flex-col justify-between p-5 space-y-4'>
                                                <div className='space-y-1.5'>
                                                    <span className='text-xs font-medium text-blue-400'>{tpl.category}</span>
                                                    <h3 className='text-base font-semibold text-white'>{tpl.name}</h3>
                                                    <p className='text-xs text-neutral-400 leading-relaxed line-clamp-2'>
                                                        {tpl.description}
                                                    </p>
                                                </div>
                                                <div className='flex items-center gap-2'>
                                                    <button
                                                        type='button'
                                                        onClick={() => setPreviewTemplate(tpl)}
                                                        className='inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-xs font-medium text-neutral-200 hover:border-white/25 hover:text-white transition'
                                                    >
                                                        <Eye className='h-3.5 w-3.5' />
                                                        <span>Preview</span>
                                                    </button>
                                                    <button
                                                        type='button'
                                                        disabled={Boolean(launchingTemplateId)}
                                                        onClick={() => launchTemplateInstant(tpl.id)}
                                                        className='flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition'
                                                    >
                                                        {isLaunching ? (
                                                            <Loader2 className='h-3.5 w-3.5 animate-spin' />
                                                        ) : (
                                                            <Sparkles className='h-3.5 w-3.5' />
                                                        )}
                                                        <span>{isLaunching ? 'Opening...' : 'Use Template'}</span>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </>
                )}
            </div>

            <TemplatePreviewModal
                template={previewTemplate}
                onClose={() => setPreviewTemplate(null)}
                onUseTemplate={(templateId, presetId) => {
                    launchTemplateInstant(templateId, presetId)
                }}
            />

            {domainModalSite && (
                <CustomDomainModal
                    opened={Boolean(domainModalSite)}
                    onClose={() => setDomainModalSite(null)}
                    site={domainModalSite}
                    cnameTarget={configMeta.cname_target}
                    onSiteUpdated={updateSiteInList}
                />
            )}

            {submissionsSite && (
                <SubmissionsModal
                    opened={Boolean(submissionsSite)}
                    onClose={() => setSubmissionsSite(null)}
                    siteUuid={submissionsSite.uuid}
                    siteName={submissionsSite.draft_config?.brand?.name || submissionsSite.slug || 'Website'}
                />
            )}

            {claimModalState && (
                <ClaimPublishModal
                    opened={Boolean(claimModalState)}
                    onClose={() => setClaimModalState(null)}
                    site={claimModalState.site}
                    baseDomain={configMeta.base_domain}
                    initialAdUnlock={adUnlock}
                    mode={claimModalState.mode}
                    onSiteUpdated={updateSiteInList}
                    onOpenCustomDomain={updatedSite => setDomainModalSite(updatedSite)}
                />
            )}

            {/* Delete Confirmation Modal */}
            <Modal
                opened={Boolean(deleteTargetSite)}
                onClose={() => !deleting && setDeleteTargetSite(null)}
                centered
                title={
                    <div className='flex items-center gap-2 text-sm font-semibold text-rose-300'>
                        <AlertTriangle className='h-4 w-4 text-rose-400' />
                        <span>Delete Website</span>
                    </div>
                }
                styles={{
                    modal: { backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' },
                    header: { backgroundColor: '#0a0a0a' },
                }}
            >
                <div className='space-y-4 text-xs'>
                    <p className='text-neutral-300 leading-relaxed'>
                        Are you sure you want to delete{' '}
                        <span className='font-mono font-semibold text-white'>
                            {deleteTargetSite?.default_hostname ||
                                deleteTargetSite?.draft_config?.brand?.name ||
                                'this draft'}
                        </span>
                        ? Its subdomain and custom domain link will be released immediately.
                    </p>
                    <div className='flex justify-end gap-2 pt-2 border-t border-white/10'>
                        <button
                            type='button'
                            disabled={deleting}
                            onClick={() => setDeleteTargetSite(null)}
                            className='rounded-xl border border-white/10 bg-neutral-900 px-4 py-2 text-neutral-300 hover:text-white'
                        >
                            Cancel
                        </button>
                        <button
                            type='button'
                            disabled={deleting}
                            onClick={handleConfirmDelete}
                            className='inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-500 disabled:opacity-50'
                        >
                            {deleting && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                            <span>Delete Permanently</span>
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Quota Reached Modal */}
            <Modal
                opened={quotaModalOpen}
                onClose={() => setQuotaModalOpen(false)}
                centered
                title={<span className='text-sm font-semibold text-white'>Website Slot Limit Reached</span>}
                styles={{
                    modal: { backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' },
                    header: { backgroundColor: '#0a0a0a' },
                }}
            >
                <div className='space-y-4 text-xs'>
                    <p className='text-neutral-300 leading-relaxed'>
                        You are currently using{' '}
                        <strong className='text-white'>
                            {limits?.used_sites ?? 1}/{limits?.max_sites ?? 1}
                        </strong>{' '}
                        website slots.
                        {limits?.can_unlock_extra_with_invites
                            ? ' Free accounts can spend 5 unclaimed Discord invites once to permanently unlock a 2nd website, subdomain & custom domain slot.'
                            : ' Delete an existing site below if you want to start fresh with a new template.'}
                    </p>

                    {limits?.can_unlock_extra_with_invites && (
                        <div className='rounded-xl border border-blue-500/25 bg-blue-500/10 p-3.5 space-y-2.5'>
                            <div className='flex items-center justify-between'>
                                <span className='font-medium text-blue-200'>Unclaimed Valid Discord Invites</span>
                                <span className='font-mono font-bold text-white'>
                                    {limits.unclaimed_invites}/{limits.invites_required_for_extra}
                                </span>
                            </div>
                            {limits.unclaimed_invites >= limits.invites_required_for_extra ? (
                                <button
                                    type='button'
                                    disabled={unlockingSlot}
                                    onClick={handleUnlockExtraSlot}
                                    className='inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50'
                                >
                                    {unlockingSlot && <Loader2 className='h-3.5 w-3.5 animate-spin' />}
                                    <span>Spend 5 Invites &amp; Unlock 2nd Site Slot</span>
                                </button>
                            ) : (
                                <Link
                                    to='/earn'
                                    className='inline-flex w-full items-center justify-center rounded-xl bg-blue-600 py-2 font-semibold text-white hover:bg-blue-500'
                                >
                                    {limits.discord_linked ? 'Check Invites on Earn Page' : 'Link Discord on Earn Page'}
                                </Link>
                            )}
                        </div>
                    )}

                    <div className='flex justify-end pt-1'>
                        <button
                            type='button'
                            onClick={() => setQuotaModalOpen(false)}
                            className='rounded-xl border border-white/10 bg-neutral-900 px-4 py-2 text-neutral-300 hover:text-white'
                        >
                            Close
                        </button>
                    </div>
                </div>
            </Modal>
        </PageContentBlock>
    )
}
