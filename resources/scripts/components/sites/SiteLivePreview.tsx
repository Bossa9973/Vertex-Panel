import React from 'react'
import { getTemplateEntry } from '@site-renderer/templates/registry'

interface Props {
    templateId: string
    config: Record<string, any>
    viewport: 'desktop' | 'mobile'
    urlLabel?: string
}

export default function SiteLivePreview({ templateId, config, viewport, urlLabel }: Props) {
    const entry = getTemplateEntry(templateId)
    const TemplateComponent = entry.Component

    return (
        <div className='flex h-full flex-col bg-neutral-900/60 overflow-hidden'>
            <div className='flex items-center gap-2 border-b border-white/10 bg-neutral-950/80 px-4 py-2'>
                <div className='flex gap-1.5'>
                    <span className='h-2.5 w-2.5 rounded-full bg-rose-500/70' />
                    <span className='h-2.5 w-2.5 rounded-full bg-amber-500/70' />
                    <span className='h-2.5 w-2.5 rounded-full bg-emerald-500/70' />
                </div>
                <div className='mx-auto flex-1 max-w-md rounded-lg border border-white/10 bg-black/60 px-3 py-1 text-center font-mono text-[11px] text-neutral-400 truncate'>
                    {urlLabel || 'preview.vertexnodes.top'}
                </div>
            </div>

            <div className='flex-1 overflow-y-auto p-4 flex justify-center bg-[radial-gradient(circle_at_top,rgba(37,99,235,0.12),transparent_60%)]'>
                <div
                    className={`h-fit min-h-full overflow-hidden rounded-xl border border-white/[0.15] shadow-2xl transition-all duration-200 ${
                        viewport === 'mobile' ? 'w-[390px] max-w-full' : 'w-full'
                    }`}
                >
                    <TemplateComponent
                        runtime={{
                            templateId,
                            previewMode: true,
                            config,
                        }}
                    />
                </div>
            </div>
        </div>
    )
}
