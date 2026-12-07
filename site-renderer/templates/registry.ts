import React from 'react'
import { SiteRuntimePayload, TemplateSchema } from './shared/types'
import starterSchema from './starter-showcase/schema.json'
import starterDefaults from './starter-showcase/defaults.json'
import { StarterShowcaseTemplate } from './starter-showcase/StarterShowcaseTemplate'

export interface RegisteredTemplateEntry {
  schema: TemplateSchema
  defaults: Record<string, any>
  Component: React.FC<{ runtime: SiteRuntimePayload }>
}

export const TEMPLATE_REGISTRY: Record<string, RegisteredTemplateEntry> = {
  'starter-showcase': {
    schema: starterSchema as TemplateSchema,
    defaults: starterDefaults as Record<string, any>,
    Component: StarterShowcaseTemplate,
  },
}

export function getTemplateEntry(templateId: string): RegisteredTemplateEntry {
  return TEMPLATE_REGISTRY[templateId] || TEMPLATE_REGISTRY['starter-showcase']
}
