import React from 'react'
import { SiteRuntimePayload, TemplateSchema } from './shared/types'
import starterSchema from './starter-showcase/schema.json'
import starterDefaults from './starter-showcase/defaults.json'
import { StarterShowcaseTemplate } from './starter-showcase/StarterShowcaseTemplate'
import eclipseSchema from './eclipse-hosting/schema.json'
import eclipseDefaults from './eclipse-hosting/defaults.json'
import { EclipseHostingTemplate } from './eclipse-hosting/EclipseHostingTemplate'
import cosmosSchema from './cosmos-hosting/schema.json'
import cosmosDefaults from './cosmos-hosting/defaults.json'
import { CosmosHostingTemplate } from './cosmos-hosting/CosmosHostingTemplate'
import weirdhostSchema from './weirdhost/schema.json'
import weirdhostDefaults from './weirdhost/defaults.json'
import { WeirdhostTemplate } from './weirdhost/WeirdhostTemplate'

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
  'cosmos-hosting': {
    schema: cosmosSchema as TemplateSchema,
    defaults: cosmosDefaults as Record<string, any>,
    Component: CosmosHostingTemplate,
  },
  'weirdhost': {
    schema: weirdhostSchema as TemplateSchema,
    defaults: weirdhostDefaults as Record<string, any>,
    Component: WeirdhostTemplate,
  },
}

export function getTemplateEntry(templateId: string): RegisteredTemplateEntry {
  return TEMPLATE_REGISTRY[templateId] || TEMPLATE_REGISTRY['starter-showcase']
}
