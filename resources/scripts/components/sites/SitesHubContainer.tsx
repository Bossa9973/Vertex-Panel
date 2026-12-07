import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Modal } from '@mantine/core'
import {
    ArrowLeft,
    Check,
    Clock,
    ExternalLink,
    Eye,
    Globe,
    Inbox,
    LayoutTemplate,
    Loader2,
    Monitor,
    Palette,
    Plus,
    Rocket,
    Save,
    Smartphone,
    Sparkles,
    Trash2,
} from 'lucide-react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import {
    SiteAdUnlockStatus,
    SiteTemplateDefinition,
    UserSiteRecord,
    createSite,
    deleteSite,
    getSitesOverview,
    publishSite,
    saveSiteDraft,
    unpublishSite,
} from '@/api/sites'
import SchemaFormPanel from './SchemaFormPanel'
import SiteLivePreview from './SiteLivePreview'
import SiteThumbnailPreview from './SiteThumbnailPreview'
import TemplatePreviewModal from './TemplatePreviewModal'
import CustomDomainModal from './CustomDomainModal'
import ShrinkmeUnlockModal from './ShrinkmeUnlockModal'
import SubmissionsModal from './SubmissionsModal'
import useNotify from '@/util/useNotify'

export default function SitesHubContainer() {
    const notify = useNotify()
    const [searchParams, setSearchParams] = useSearchParams()

    const [loading, setLoading] = useState(true)
    const [sites, setSites] = useState<UserSiteRecord[]>([])
    const [templates, setTemplates] = useState<SiteTemplateDefinition[]>([])
    const [adUnlock, setAdUnlock] = useState<SiteAdUnlockStatus | null>(null)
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

    // Modals
    const [createModalOpen, setCreateModalOpen] = useState(false)
    const [selectedTemplateId, setSelectedTemplateId] = useState<string>('starter-showcase')
    const [selectedPresetId, setSelectedPresetId] = useState<string>('')
    const [newSlug, setNewSlug] = useState('')
    const [creating, setCreating] = useState(false)

    const [domainModalSite, setDomainModalSite] = useState<UserSiteRecord | null>(null)
    const [submissionsSite, setSubmissionsSite] = useState<UserSiteRecord | null>(null)
    const [unlockModalSiteUuid, setUnlockModalSiteUuid] = useState<string | null>(null)
    const [previewTemplate, setPreviewTemplate] = useState<SiteTemplateDefinition | null>(null)

    const loadOverview = async () => {
        setLoading(true)
        try {
            const res = await getSitesOverview()
            setSites(res.sites || [])
            setTemplates(res.templates || [])
            setAdUnlock(res.ad_unlock || null)
            setConfigMeta(res.config)
            if (res.templates?.length && !selectedTemplateId) {
                setSelectedTemplateId(res.templates[0].id)
            }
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

    // Auto-open Create modal when arriving from public /templates?template=<id>
    useEffect(() => {
        const tplParam = searchParams.get('template')
        if (tplParam && templates.some(t => t.id === tplParam)) {
            setSelectedTemplateId(tplParam)
            setCreateModalOpen(true)
            const next = new URLSearchParams(searchParams)
            next.delete('template')
            setSearchParams(next, { replace: true })
        }
    }, [searchParams, templates])

    const activeSite = useMemo(
        () => sites.find(s => s.uuid === editingSiteUuid) || null,
        [sites, editingSiteUuid]
    )

    const activeTemplate = useMemo(
        () => templates.find(t => t.id === activeSite?.template_id) || templates[0] || null,
        [templates, activeSite]
    )

    const openEditor = (site: UserSiteRecord) => {
        setEditingSiteUuid(site.uuid)
        setDraftConfig(structuredClone(site.draft_config || {}))
        setDirty(false)
    }

    const updateSiteInList = (updated: UserSiteRecord) => {
        setSites(prev => prev.map(s => (s.uuid === updated.uuid ? updated : s)))
        if (domainModalSite?.uuid === updated.uuid) setDomainModalSite(updated)
    }

    const handleCreateSite = async (e: React.FormEvent) => {
        e.preventDefault()
        setCreating(true)
        try {
            const created = await createSite({
                template_id: selectedTemplateId,
                preset_id: selectedPresetId || null,
                slug: newSlug.trim().toLowerCase(),
            })
            setSites(prev => [created, ...prev])
            setCreateModalOpen(false)
            setNewSlug('')
            setSelectedPresetId('')
            openEditor(created)
            notify({ title: 'Site Created', message: 'Customize your design and click Publish when ready.', color: 'green' })
        } catch (err: any) {
            notify({
                title: 'Could Not Create Site',
                message: err?.response?.data?.message || err?.message || 'Validation failed.',
                color: 'red',
            })
        } finally {
            setCreating(false)
        }
    }

    const handleSaveDraft = async (): Promise<UserSiteRecord | null> => {
        if (!activeSite) return null
        setSaving(true)
        try {
            const updated = await saveSiteDraft(activeSite.uuid, { draft_config: draftConfig })
            updateSiteInList(updated)
            setDirty(false)
            notify({ title: 'Draft Saved', message: 'Your changes were saved.', color: 'green' })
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
    }

    const handlePublish = async (siteUuidOverride?: string) => {
        const targetUuid = siteUuidOverride || activeSite?.uuid
        if (!targetUuid) return

        // Save current editor changes first if in split-screen mode
        if (activeSite && activeSite.uuid === targetUuid && dirty) {
            const saved = await handleSaveDraft()
            if (!saved) return
        }

        setPublishing(true)
        try {
            const updated = await publishSite(targetUuid)
            updateSiteInList(updated)
            setDirty(false)
            notify({
                title: 'Website Published',
                message: `Live at ${updated.default_url}`,
                color: 'green',
            })
        } catch (err: any) {
            if (err?.response?.status === 402 && err?.response?.data?.requires_unlock) {
                setAdUnlock(err.response.data.ad_unlock)
                setUnlockModalSiteUuid(targetUuid)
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
            notify({ title: 'Unpublished', message: `${site.default_hostname} is now offline.`, color: 'gray' })
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to unpublish.', color: 'red' })
        }
    }

    const handleDelete = async (site: UserSiteRecord) => {
        if (!window.confirm(`Delete ${site.default_hostname}? This cannot be undone.`)) return
        try {
            await deleteSite(site.uuid)
            setSites(prev => prev.filter(s => s.uuid !== site.uuid))
            if (editingSiteUuid === site.uuid) setEditingSiteUuid(null)
            notify({ title: 'Deleted', message: 'Website deleted.', color: 'gray' })
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to delete site.', color: 'red' })
        }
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
                                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                    }`}
                                >
                                    {activeSite.status}
                                </span>
                                {dirty && <span className='text-[11px] text-blue-400'>• Unsaved changes</span>}
                            </div>
                            <div className='font-mono text-[11px] text-neutral-400'>{liveUrl}</div>
                        </div>
                    </div>

                    <div className='flex items-center gap-2'>
                        <div className='hidden sm:flex items-center rounded-xl border border-white/10 bg-neutral-900 p-0.5'>
                            <button
                                type='button'
                                onClick={() => setViewport('desktop')}
                                className={`rounded-lg p-1.5 ${viewport === 'desktop' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'}`}
                                title='Desktop preview'
                            >
                                <Monitor className='h-3.5 w-3.5' />
                            </button>
                            <button
                                type='button'
                                onClick={() => setViewport('mobile')}
                                className={`rounded-lg p-1.5 ${viewport === 'mobile' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'}`}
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
                            onClick={handleSaveDraft}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50'
                        >
                            {saving ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Save className='h-3.5 w-3.5' />}
                            <span>Save Draft</span>
                        </button>

                        <button
                            type='button'
                            disabled={publishing}
                            onClick={() => handlePublish(activeSite.uuid)}
                            className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 px-4 py-1.5 text-xs font-semibold text-white shadow-lg shadow-blue-900/40 hover:opacity-95 disabled:opacity-50'
                        >
                            {publishing ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Rocket className='h-3.5 w-3.5' />}
                            <span>{activeSite.status === 'published' ? 'Update Live Site' : 'Publish Site'}</span>
                        </button>

                        {activeSite.status === 'published' && (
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
                            urlLabel={liveUrl.replace(/^https?:\/\//, '')}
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

                <ShrinkmeUnlockModal
                    opened={Boolean(unlockModalSiteUuid)}
                    onClose={() => setUnlockModalSiteUuid(null)}
                    initialStatus={adUnlock}
                    onUnlocked={() => {
                        const target = unlockModalSiteUuid
                        setUnlockModalSiteUuid(null)
                        if (target) handlePublish(target)
                    }}
                />
            </div>
        )
    }

    // ─── Websites Hub & Template Gallery View ───────────────────────────────────
    const selectedTemplateObj = templates.find(t => t.id === selectedTemplateId) || templates[0]

    return (
        <PageContentBlock title='Websites'>
            <div className='space-y-8'>
                <div className='flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-neutral-900/60 p-6 backdrop-blur-xl'>
                    <div>
                        <h1 className='text-2xl font-bold tracking-tight text-white'>Websites</h1>
                        <p className='mt-1 text-sm text-neutral-400'>
                            Pick a template, customize branding, products, and prices via live controls, and publish to{' '}
                            <span className='font-mono text-neutral-200'>*.{configMeta.base_domain}</span> or your own domain.
                        </p>
                    </div>
                    <button
                        type='button'
                        onClick={() => setCreateModalOpen(true)}
                        className='inline-flex items-center gap-2 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/40 hover:opacity-95'
                    >
                        <Plus className='h-4 w-4' />
                        <span>New Website</span>
                    </button>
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
                                <div className='rounded-2xl border border-dashed border-white/15 bg-neutral-950/60 p-10 text-center'>
                                    <LayoutTemplate className='mx-auto h-8 w-8 text-blue-400 mb-3' />
                                    <h3 className='text-base font-semibold text-white'>No websites created yet</h3>
                                    <p className='mt-1 text-xs text-neutral-400 max-w-md mx-auto'>
                                        Choose a template below to open the split-screen editor. You can customize everything live before publishing.
                                    </p>
                                </div>
                            ) : (
                                <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
                                    {sites.map(site => {
                                        const tpl = templates.find(t => t.id === site.template_id)
                                        const brandName = site.draft_config?.brand?.name || site.slug
                                        return (
                                            <div
                                                key={site.uuid}
                                                className='flex flex-col justify-between rounded-2xl border border-white/10 bg-neutral-900/65 p-5 backdrop-blur-xl space-y-4'
                                            >
                                                <div className='space-y-2'>
                                                    <div className='flex items-start justify-between gap-2'>
                                                        <div>
                                                            <div className='text-base font-semibold text-white'>{brandName}</div>
                                                            <div className='text-xs text-neutral-400'>{tpl?.name || site.template_id}</div>
                                                        </div>
                                                        <span
                                                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize border ${
                                                                site.status === 'published'
                                                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                                            }`}
                                                        >
                                                            {site.status}
                                                        </span>
                                                    </div>

                                                    <div className='space-y-1 pt-1 text-xs'>
                                                        <a
                                                            href={site.default_url}
                                                            target='_blank'
                                                            rel='noopener noreferrer'
                                                            className='inline-flex items-center gap-1 font-mono text-blue-400 hover:underline break-all'
                                                        >
                                                            <span>{site.default_hostname}</span>
                                                            <ExternalLink className='h-3 w-3 shrink-0' />
                                                        </a>
                                                        {site.custom_domain && (
                                                            <div className='flex items-center gap-1.5 font-mono text-[11px] text-neutral-300'>
                                                                <Globe className='h-3 w-3 text-emerald-400 shrink-0' />
                                                                <span className='truncate'>{site.custom_domain}</span>
                                                                <span className='text-neutral-500'>({site.custom_domain_status})</span>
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
                                                        <span>Edit Design</span>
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
                                                            onClick={() => handlePublish(site.uuid)}
                                                            className='rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25'
                                                        >
                                                            Publish
                                                        </button>
                                                    )}
                                                    <button
                                                        type='button'
                                                        onClick={() => handleDelete(site)}
                                                        className='rounded-xl border border-white/10 bg-neutral-950 p-1.5 text-neutral-400 hover:text-rose-400'
                                                        title='Delete site'
                                                    >
                                                        <Trash2 className='h-4 w-4' />
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Available Templates Gallery */}
                        <div className='space-y-4'>
                            <div className='flex items-center justify-between'>
                                <h2 className='text-sm font-semibold uppercase tracking-wider text-neutral-400'>
                                    Available Templates
                                </h2>
                                <span className='text-xs text-neutral-500'>{templates.length} templates ready to customize</span>
                            </div>
                            <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
                                {templates.map(tpl => (
                                    <div
                                        key={tpl.id}
                                        className='group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/50 transition hover:border-white/20 hover:bg-neutral-900/75'
                                    >
                                        <div className='relative border-b border-white/10'>
                                            <SiteThumbnailPreview templateId={tpl.id} config={tpl.defaults} />
                                            {tpl.badge && (
                                                <span className='absolute right-3 top-3 rounded-full border border-white/15 bg-black/75 px-2.5 py-0.5 text-[10px] font-medium text-neutral-200 backdrop-blur-md'>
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
                                                <p className='text-xs text-neutral-400 leading-relaxed line-clamp-2'>{tpl.description}</p>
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
                                                    onClick={() => {
                                                        setSelectedTemplateId(tpl.id)
                                                        setSelectedPresetId('')
                                                        setCreateModalOpen(true)
                                                    }}
                                                    className='flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition'
                                                >
                                                    <Sparkles className='h-3.5 w-3.5' />
                                                    <span>Use Template</span>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Create Site Modal */}
            <Modal
                opened={createModalOpen}
                onClose={() => setCreateModalOpen(false)}
                title={<span className='text-sm font-semibold text-white'>Launch a New Website</span>}
                centered
                styles={{
                    modal: { backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' },
                    header: { backgroundColor: '#0a0a0a' },
                }}
            >
                <form onSubmit={handleCreateSite} className='space-y-4 text-xs'>
                    <div className='space-y-1.5'>
                        <label className='block font-medium text-neutral-300'>Template</label>
                        <select
                            value={selectedTemplateId}
                            onChange={e => {
                                setSelectedTemplateId(e.target.value)
                                setSelectedPresetId('')
                            }}
                            className='w-full rounded-xl bg-neutral-950 border border-white/10 px-3 py-2 text-xs text-white focus:border-blue-500/60 focus:outline-none'
                        >
                            {templates.map(t => (
                                <option key={t.id} value={t.id}>
                                    {t.name} ({t.category})
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedTemplateObj && selectedTemplateObj.presets.length > 0 && (
                        <div className='space-y-1.5'>
                            <label className='block font-medium text-neutral-300'>Starting Preset (Optional)</label>
                            <select
                                value={selectedPresetId}
                                onChange={e => setSelectedPresetId(e.target.value)}
                                className='w-full rounded-xl bg-neutral-950 border border-white/10 px-3 py-2 text-xs text-white focus:border-blue-500/60 focus:outline-none'
                            >
                                <option value=''>Default Theme</option>
                                {selectedTemplateObj.presets.map(p => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className='space-y-1.5'>
                        <label className='block font-medium text-neutral-300'>Free Subdomain</label>
                        <div className='flex items-center rounded-xl bg-neutral-950 border border-white/10 overflow-hidden focus-within:border-blue-500/60'>
                            <input
                                type='text'
                                required
                                minLength={3}
                                maxLength={48}
                                pattern='[a-z0-9-]+'
                                value={newSlug}
                                onChange={e => setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                                placeholder='my-brand'
                                className='flex-1 bg-transparent px-3 py-2 text-xs text-white placeholder:text-neutral-600 focus:outline-none font-mono'
                            />
                            <span className='border-l border-white/10 bg-neutral-900 px-3 py-2 font-mono text-[11px] text-neutral-400'>
                                .{configMeta.base_domain}
                            </span>
                        </div>
                        <p className='text-[11px] text-neutral-500'>
                            You can also link your own custom domain (<span className='font-mono'>CNAME → {configMeta.cname_target}</span>) inside the editor.
                        </p>
                    </div>

                    <button
                        type='submit'
                        disabled={creating}
                        className='inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50'
                    >
                        {creating ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Check className='h-3.5 w-3.5' />}
                        <span>Create &amp; Open Split-Screen Editor</span>
                    </button>
                </form>
            </Modal>

            <TemplatePreviewModal
                template={previewTemplate}
                onClose={() => setPreviewTemplate(null)}
                onUseTemplate={(templateId, presetId) => {
                    setSelectedTemplateId(templateId)
                    setSelectedPresetId(presetId || '')
                    setCreateModalOpen(true)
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
                    siteName={submissionsSite.draft_config?.brand?.name || submissionsSite.slug}
                />
            )}

            <ShrinkmeUnlockModal
                opened={Boolean(unlockModalSiteUuid)}
                onClose={() => setUnlockModalSiteUuid(null)}
                initialStatus={adUnlock}
                onUnlocked={() => {
                    const target = unlockModalSiteUuid
                    setUnlockModalSiteUuid(null)
                    if (target) handlePublish(target)
                }}
            />
        </PageContentBlock>
    )
}
