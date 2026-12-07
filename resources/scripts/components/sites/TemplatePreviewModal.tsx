import React, { useState } from 'react'
import { Modal } from '@mantine/core'
import { ArrowRight, Monitor, Smartphone, X } from 'lucide-react'
import { SiteTemplateDefinition } from '@/api/sites'
import SiteLivePreview from './SiteLivePreview'

interface Props {
    template: SiteTemplateDefinition | null
    onClose: () => void
    onUseTemplate: (templateId: string, presetId?: string) => void
}

export default function TemplatePreviewModal({ template, onClose, onUseTemplate }: Props) {
    const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop')
    const [selectedPresetId, setSelectedPresetId] = useState<string>('')

    if (!template) return null

    const activePreset = template.presets?.find(p => p.id === selectedPresetId) || null
    const previewConfig = activePreset ? { ...template.defaults, ...activePreset.config } : template.defaults

    return (
        <Modal
            opened={!!template}
            onClose={onClose}
            size='92%'
            padding={0}
            withCloseButton={false}
            centered
            styles={{
                modal: {
                    backgroundColor: '#09090b',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    maxWidth: '1280px',
                },
                body: { padding: 0 },
            }}
        >
            <div className='flex h-[82vh] flex-col bg-neutral-950 text-white'>
                {/* Top Toolbar */}
                <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-neutral-900/80 px-5 py-3'>
                    <div className='flex items-center gap-3'>
                        <div>
                            <div className='flex items-center gap-2'>
                                <h3 className='text-sm font-semibold text-white'>{template.name}</h3>
                                <span className='rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-300'>
                                    {template.category}
                                </span>
                            </div>
                            <p className='text-[11px] text-neutral-400 line-clamp-1'>{template.description}</p>
                        </div>
                    </div>

                    <div className='flex items-center gap-2.5'>
                        {template.presets && template.presets.length > 0 && (
                            <select
                                value={selectedPresetId}
                                onChange={e => setSelectedPresetId(e.target.value)}
                                className='rounded-xl border border-white/10 bg-neutral-950 px-3 py-1.5 text-xs text-neutral-200 outline-none focus:border-blue-500'
                            >
                                <option value=''>Default Style</option>
                                {template.presets.map(p => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        )}

                        <div className='flex items-center rounded-xl border border-white/10 bg-neutral-950 p-0.5'>
                            <button
                                type='button'
                                onClick={() => setViewport('desktop')}
                                className={`rounded-lg p-1.5 transition ${
                                    viewport === 'desktop' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'
                                }`}
                                title='Desktop view'
                            >
                                <Monitor className='h-3.5 w-3.5' />
                            </button>
                            <button
                                type='button'
                                onClick={() => setViewport('mobile')}
                                className={`rounded-lg p-1.5 transition ${
                                    viewport === 'mobile' ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'
                                }`}
                                title='Mobile view'
                            >
                                <Smartphone className='h-3.5 w-3.5' />
                            </button>
                        </div>

                        <button
                            type='button'
                            onClick={() => {
                                onUseTemplate(template.id, selectedPresetId || undefined)
                                onClose()
                            }}
                            className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 transition'
                        >
                            <span>Use This Template</span>
                            <ArrowRight className='h-3.5 w-3.5' />
                        </button>

                        <button
                            type='button'
                            onClick={onClose}
                            className='rounded-xl border border-white/10 bg-neutral-900 p-1.5 text-neutral-400 hover:text-white transition'
                            title='Close preview'
                        >
                            <X className='h-4 w-4' />
                        </button>
                    </div>
                </div>

                {/* Live Preview Body */}
                <div className='flex-1 min-h-0 overflow-hidden'>
                    <SiteLivePreview
                        templateId={template.id}
                        config={previewConfig}
                        viewport={viewport}
                        urlLabel={`${template.id}.vertexnodes.top`}
                    />
                </div>
            </div>
        </Modal>
    )
}
