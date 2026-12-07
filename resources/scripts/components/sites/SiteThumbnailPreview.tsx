import React from 'react'
import { getTemplateEntry } from '@site-renderer/templates/registry'

interface Props {
    templateId: string
    config: Record<string, any>
    className?: string
}

/**
 * Renders a scaled-down, non-interactive live thumbnail of a site or template
 * so users can visually see the design on cards without loading external screenshots.
 */
export default function SiteThumbnailPreview({ templateId, config, className = '' }: Props) {
    const entry = getTemplateEntry(templateId)
    const TemplateComponent = entry.Component

    return (
        <div
            className={`relative w-full overflow-hidden bg-neutral-950 select-none pointer-events-none ${className}`}
            style={{ aspectRatio: '16 / 10' }}
        >
            <div
                className='origin-top-left'
                style={{
                    width: '1280px',
                    height: '800px',
                    transform: 'scale(0.28)',
                    transformOrigin: 'top left',
                }}
            >
                <TemplateComponent
                    runtime={{
                        templateId,
                        previewMode: true,
                        config,
                    }}
                />
            </div>
            <div className='absolute inset-0 bg-gradient-to-t from-neutral-950/60 via-transparent to-transparent' />
        </div>
    )
}
