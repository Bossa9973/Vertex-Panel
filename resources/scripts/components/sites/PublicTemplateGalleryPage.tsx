import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, Globe, LayoutTemplate, Loader2, Monitor, Smartphone } from 'lucide-react'
import { SiteTemplateDefinition, getPublicTemplates } from '@/api/sites'
import { useStoreState } from '@/state'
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

    useEffect(() => {
        document.title = 'Website Templates | Vertex'
        getPublicTemplates()
            .then(res => {
                setTemplates(res.templates || [])
                if (res.config?.base_domain) setBaseDomain(res.config.base_domain)
                if (res.templates?.length) setPreviewTemplate(res.templates[0])
            })
            .finally(() => setLoading(false))
    }, [])

    const handleUseTemplate = (templateId: string) => {
        const target = `/sites?template=${encodeURIComponent(templateId)}`
        if (user) {
            navigate(target)
        } else {
            navigate(`/auth/register?return_to=${encodeURIComponent(target)}`)
        }
    }

    return (
        <div className='min-h-screen bg-black text-white'>
            <header className='border-b border-white/10 bg-black/85 backdrop-blur-xl'>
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
                        Pick a template. Customize everything without touching code.
                    </h1>
                    <p className='text-sm text-neutral-400'>
                        Edit your brand name, logo, colors, products, and prices in a split-screen editor and publish instantly.
                    </p>
                </div>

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
                                                    <span className='rounded-full border border-white/15 bg-black/75 px-2.5 py-0.5 text-[10px] font-medium text-neutral-200 backdrop-blur-md'>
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
                                            <button
                                                type='button'
                                                onClick={e => {
                                                    e.stopPropagation()
                                                    handleUseTemplate(tpl.id)
                                                }}
                                                className='inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition'
                                            >
                                                <span>Use This Template</span>
                                                <ArrowRight className='h-3.5 w-3.5' />
                                            </button>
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
                                                className={`rounded-lg p-1.5 ${viewport === 'desktop' ? 'bg-blue-600 text-white' : 'text-neutral-400'}`}
                                            >
                                                <Monitor className='h-3.5 w-3.5' />
                                            </button>
                                            <button
                                                type='button'
                                                onClick={() => setViewport('mobile')}
                                                className={`rounded-lg p-1.5 ${viewport === 'mobile' ? 'bg-blue-600 text-white' : 'text-neutral-400'}`}
                                            >
                                                <Smartphone className='h-3.5 w-3.5' />
                                            </button>
                                            <button
                                                type='button'
                                                onClick={() => handleUseTemplate(previewTemplate.id)}
                                                className='ml-2 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500'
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
