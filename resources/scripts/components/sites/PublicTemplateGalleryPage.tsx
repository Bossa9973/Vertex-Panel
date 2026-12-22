import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
    ArrowLeft,
    ArrowRight,
    Eye,
    Globe,
    LayoutTemplate,
    Loader2,
    Monitor,
    Palette,
    Rocket,
    RotateCcw,
    Smartphone,
} from 'lucide-react'
import {
    SiteTemplateDefinition,
    clearGuestSiteDraft,
    getPublicTemplates,
    loadGuestSiteDraft,
    saveGuestSiteDraft,
} from '@/api/sites'
import { useStoreState } from '@/state'
import SchemaFormPanel from './SchemaFormPanel'
import SiteLivePreview from './SiteLivePreview'
import SiteThumbnailPreview from './SiteThumbnailPreview'

export default function PublicTemplateGalleryPage() {
    const navigate = useNavigate()
    const user = useStoreState(s => s.user.data)

    const [loading, setLoading] = useState(true)
    const [templates, setTemplates] = useState<SiteTemplateDefinition[]>([])
    const [previewTemplate, setPreviewTemplate] = useState<SiteTemplateDefinition | null>(null)
    const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop')
    const [baseDomain, setBaseDomain] = useState('vertexnodes.top')

    // Guest interactive split-screen test editor state
    const [guestEditingTpl, setGuestEditingTpl] = useState<SiteTemplateDefinition | null>(null)
    const [guestConfig, setGuestConfig] = useState<Record<string, any>>({})
    const [savedDraftBanner, setSavedDraftBanner] = useState<{ template_id: string; saved_at: string } | null>(null)

    useEffect(() => {
        document.title = 'Website Templates | Vertex'
        getPublicTemplates()
            .then(res => {
                setTemplates(res.templates || [])
                if (res.config?.base_domain) setBaseDomain(res.config.base_domain)
                if (res.templates?.length) setPreviewTemplate(res.templates[0])
                const existingGuest = loadGuestSiteDraft()
                if (existingGuest && res.templates?.some(t => t.id === existingGuest.template_id)) {
                    setSavedDraftBanner({
                        template_id: existingGuest.template_id,
                        saved_at: existingGuest.saved_at,
                    })
                }
            })
            .finally(() => setLoading(false))
    }, [])

    const openGuestEditor = (tpl: SiteTemplateDefinition, overrideConfig?: Record<string, any>) => {
        const initial = structuredClone(overrideConfig || tpl.defaults || {})
        setGuestEditingTpl(tpl)
        setGuestConfig(initial)
        saveGuestSiteDraft({
            template_id: tpl.id,
            preset_id: null,
            draft_config: initial,
            saved_at: new Date().toISOString(),
        })
    }

    const handleGuestConfigChange = (next: Record<string, any>) => {
        setGuestConfig(next)
        if (guestEditingTpl) {
            saveGuestSiteDraft({
                template_id: guestEditingTpl.id,
                preset_id: null,
                draft_config: next,
                saved_at: new Date().toISOString(),
            })
        }
    }

    const handleUseTemplate = (templateId: string, configToCarry?: Record<string, any>) => {
        if (configToCarry) {
            saveGuestSiteDraft({
                template_id: templateId,
                preset_id: null,
                draft_config: configToCarry,
                saved_at: new Date().toISOString(),
            })
            const target = '/sites?import_guest=1'
            if (user) navigate(target)
            else navigate(`/auth/register?return_to=${encodeURIComponent(target)}`)
            return
        }

        const target = `/sites?template=${encodeURIComponent(templateId)}`
        if (user) {
            navigate(target)
        } else {
            navigate(`/auth/register?return_to=${encodeURIComponent(target)}`)
        }
    }

    // ─── Guest Split-Screen Test Editor ─────────────────────────────────────────
    if (guestEditingTpl) {
        return (
            <div className='flex h-screen flex-col bg-black text-white'>
                <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-neutral-950/90 px-4 py-2.5'>
                    <div className='flex items-center gap-3'>
                        <button
                            type='button'
                            onClick={() => setGuestEditingTpl(null)}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:text-white'
                        >
                            <ArrowLeft className='h-3.5 w-3.5' />
                            <span>Templates</span>
                        </button>
                        <div>
                            <div className='flex items-center gap-2'>
                                <span className='text-sm font-semibold'>{guestEditingTpl.name}</span>
                                <span className='rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-300'>
                                    Guest Sandbox • Auto-saved locally
                                </span>
                            </div>
                            <div className='text-[11px] text-neutral-400'>
                                Customize freely, then click Claim &amp; Publish to go live on *.{baseDomain}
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
                            onClick={() => handleGuestConfigChange(structuredClone(guestEditingTpl.defaults || {}))}
                            className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3 py-1.5 text-xs text-neutral-300 hover:text-white'
                            title='Reset to template defaults'
                        >
                            <RotateCcw className='h-3.5 w-3.5' />
                            <span>Reset</span>
                        </button>

                        <button
                            type='button'
                            onClick={() => handleUseTemplate(guestEditingTpl.id, guestConfig)}
                            className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 px-4 py-1.5 text-xs font-semibold text-white shadow-lg shadow-blue-900/40 hover:opacity-95'
                        >
                            <Rocket className='h-3.5 w-3.5' />
                            <span>{user ? 'Save & Claim Subdomain' : 'Sign Up & Claim Subdomain'}</span>
                        </button>
                    </div>
                </div>

                <div className='grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12'>
                    <div className='lg:col-span-4 min-h-0 overflow-hidden'>
                        <SchemaFormPanel
                            siteUuid='guest'
                            schema={guestEditingTpl.schema}
                            value={guestConfig}
                            b2Configured={false}
                            onChange={handleGuestConfigChange}
                        />
                    </div>
                    <div className='hidden lg:block lg:col-span-8 min-h-0 overflow-hidden'>
                        <SiteLivePreview
                            templateId={guestEditingTpl.id}
                            config={guestConfig}
                            viewport={viewport}
                            urlLabel={`your-brand.${baseDomain}`}
                        />
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className='min-h-screen bg-black text-white'>
            <header className='border-b border-white/10 bg-black/[0.85] backdrop-blur-xl'>
                <div className='mx-auto flex max-w-7xl items-center justify-between px-6 py-4'>
                    <div className='flex items-center gap-2.5'>
                        <LayoutTemplate className='h-5 w-5 text-blue-500' />
                        <span className='text-sm font-semibold tracking-tight'>Vertex Website Templates</span>
                    </div>
                    <div className='flex items-center gap-3 text-xs'>
                        {user ? (
                            <Link
                                to='/sites'
                                className='rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500'
                            >
                                Open My Sites
                            </Link>
                        ) : (
                            <>
                                <Link to='/auth/login?return_to=/sites' className='text-neutral-300 hover:text-white'>
                                    Sign In
                                </Link>
                                <Link
                                    to='/auth/register?return_to=/sites'
                                    className='rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500'
                                >
                                    Get Started Free
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main className='mx-auto max-w-7xl px-6 py-10 space-y-8'>
                <div className='text-center max-w-2xl mx-auto space-y-3'>
                    <span className='inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-300'>
                        <Globe className='h-3.5 w-3.5' />
                        Free *.{baseDomain} + Custom Domain Support
                    </span>
                    <h1 className='text-3xl sm:text-4xl font-bold tracking-tight'>
                        Pick a template. Test-edit live before claiming.
                    </h1>
                    <p className='text-sm text-neutral-400'>
                        Customize your brand name, colors, products, and prices right now — your edits carry seamlessly into your account when you claim your subdomain.
                    </p>
                </div>

                {savedDraftBanner && (
                    <div className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 px-5 py-3.5 text-xs'>
                        <div>
                            <span className='font-semibold text-white'>Unsaved Guest Draft Ready: </span>
                            <span className='text-blue-200'>
                                Continue customizing your{' '}
                                <span className='font-mono'>{savedDraftBanner.template_id}</span> draft or claim a subdomain.
                            </span>
                        </div>
                        <div className='flex items-center gap-2'>
                            <button
                                type='button'
                                onClick={() => {
                                    clearGuestSiteDraft()
                                    setSavedDraftBanner(null)
                                }}
                                className='rounded-lg border border-white/10 bg-neutral-900 px-3 py-1.5 text-neutral-300 hover:text-white'
                            >
                                Discard
                            </button>
                            <button
                                type='button'
                                onClick={() => {
                                    const draft = loadGuestSiteDraft()
                                    const tpl = templates.find(t => t.id === savedDraftBanner.template_id)
                                    if (draft && tpl) openGuestEditor(tpl, draft.draft_config)
                                }}
                                className='rounded-lg bg-blue-600 px-3.5 py-1.5 font-semibold text-white hover:bg-blue-500'
                            >
                                Resume Editing
                            </button>
                        </div>
                    </div>
                )}

                {loading ? (
                    <div className='flex justify-center py-20'>
                        <Loader2 className='h-6 w-6 animate-spin text-neutral-400' />
                    </div>
                ) : (
                    <div className='grid gap-6 lg:grid-cols-12'>
                        <div className='lg:col-span-4 space-y-3'>
                            {templates.map(tpl => {
                                const selected = previewTemplate?.id === tpl.id
                                return (
                                    <div
                                        key={tpl.id}
                                        onClick={() => setPreviewTemplate(tpl)}
                                        className={`group cursor-pointer overflow-hidden rounded-2xl border transition ${
                                            selected
                                                ? 'border-blue-500/60 bg-neutral-900/90 shadow-lg shadow-blue-950/30'
                                                : 'border-white/10 bg-neutral-950/70 hover:border-white/25'
                                        }`}
                                    >
                                        <div className='relative border-b border-white/10'>
                                            <SiteThumbnailPreview templateId={tpl.id} config={tpl.defaults} />
                                            <div className='absolute right-3 top-3 flex items-center gap-1.5'>
                                                {tpl.badge && (
                                                    <span className='rounded-full border border-white/[0.15] bg-black/75 px-2.5 py-0.5 text-[10px] font-medium text-neutral-200 backdrop-blur-md'>
                                                        {tpl.badge}
                                                    </span>
                                                )}
                                            </div>
                                            <div className='absolute bottom-2.5 left-3 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-medium text-neutral-200 backdrop-blur-md'>
                                                <Eye className='h-3 w-3 text-blue-400' />
                                                <span>{selected ? 'Previewing' : 'Click to Preview'}</span>
                                            </div>
                                        </div>
                                        <div className='p-4 space-y-2.5'>
                                            <div className='flex items-center justify-between'>
                                                <span className='text-[11px] font-medium text-blue-400'>{tpl.category}</span>
                                            </div>
                                            <h2 className='text-base font-semibold text-white'>{tpl.name}</h2>
                                            <p className='text-xs text-neutral-400 line-clamp-2'>{tpl.description}</p>
                                            <div className='flex items-center gap-2 pt-1'>
                                                <button
                                                    type='button'
                                                    onClick={e => {
                                                        e.stopPropagation()
                                                        openGuestEditor(tpl)
                                                    }}
                                                    className='inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.15] bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition'
                                                >
                                                    <Palette className='h-3.5 w-3.5 text-blue-400' />
                                                    <span>Try Editor</span>
                                                </button>
                                                <button
                                                    type='button'
                                                    onClick={e => {
                                                        e.stopPropagation()
                                                        handleUseTemplate(tpl.id)
                                                    }}
                                                    className='flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition'
                                                >
                                                    <span>Use Template</span>
                                                    <ArrowRight className='h-3.5 w-3.5' />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>

                        <div className='lg:col-span-8 rounded-2xl border border-white/10 overflow-hidden bg-neutral-950 flex flex-col h-[680px]'>
                            {previewTemplate && (
                                <>
                                    <div className='flex items-center justify-between border-b border-white/10 px-4 py-2.5 bg-neutral-900/70'>
                                        <span className='text-xs font-medium text-neutral-300'>
                                            Live Preview — {previewTemplate.name}
                                        </span>
                                        <div className='flex items-center gap-2'>
                                            <button
                                                type='button'
                                                onClick={() => setViewport('desktop')}
                                                className={`rounded-lg p-1.5 ${
                                                    viewport === 'desktop' ? 'bg-blue-600 text-white' : 'text-neutral-400'
                                                }`}
                                            >
                                                <Monitor className='h-3.5 w-3.5' />
                                            </button>
                                            <button
                                                type='button'
                                                onClick={() => setViewport('mobile')}
                                                className={`rounded-lg p-1.5 ${
                                                    viewport === 'mobile' ? 'bg-blue-600 text-white' : 'text-neutral-400'
                                                }`}
                                            >
                                                <Smartphone className='h-3.5 w-3.5' />
                                            </button>
                                            <button
                                                type='button'
                                                onClick={() => openGuestEditor(previewTemplate)}
                                                className='ml-1 rounded-xl border border-white/[0.15] bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 hover:bg-neutral-800'
                                            >
                                                Try Live Editor
                                            </button>
                                            <button
                                                type='button'
                                                onClick={() => handleUseTemplate(previewTemplate.id)}
                                                className='rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500'
                                            >
                                                Customize Now
                                            </button>
                                        </div>
                                    </div>
                                    <div className='flex-1 min-h-0 overflow-hidden'>
                                        <SiteLivePreview
                                            templateId={previewTemplate.id}
                                            config={previewTemplate.defaults}
                                            viewport={viewport}
                                            urlLabel={`demo.${baseDomain}`}
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    )
}
