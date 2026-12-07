import React from 'react'
import { SiteRuntimePayload, TemplateSchema } from './shared/types'
import starterSchema from './starter-showcase/schema.json'
import starterDefaults from './starter-showcase/defaults.json'
import { StarterShowcaseTemplate } from './starter-showcase/StarterShowcaseTemplate'
import eclipseSchema from './eclipse-hosting/schema.json'
import eclipseDefaults from './eclipse-hosting/defaults.json'
import { EclipseHostingTemplate } from './eclipse-hosting/EclipseHostingTemplate'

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
  'eclipse-hosting': {
    schema: eclipseSchema as TemplateSchema,
    defaults: eclipseDefaults as Record<string, any>,
    Component: EclipseHostingTemplate,
  },
}

export function getTemplateEntry(templateId: string): RegisteredTemplateEntry {
  return TEMPLATE_REGISTRY[templateId] || TEMPLATE_REGISTRY['starter-showcase']
}
