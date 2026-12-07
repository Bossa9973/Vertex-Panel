export type SchemaFieldType =
  | 'text'
  | 'textarea'
  | 'color'
  | 'image'
  | 'url'
  | 'boolean'
  | 'select'
  | 'string_list'
  | 'list'

export interface SchemaSelectOption {
  label: string
  value: string
}

export interface TemplateFieldSchema {
  key: string
  label: string
  type: SchemaFieldType
  group?: string
  placeholder?: string
  help?: string
  required?: boolean
  maxLength?: number
  options?: SchemaSelectOption[]
  minItems?: number
  maxItems?: number
  itemLabelKey?: string
  itemFields?: TemplateFieldSchema[]
}

export interface TemplateSchema {
  id: string
  name: string
  category: string
  description: string
  badge?: string
  groups: { id: string; label: string }[]
  fields: TemplateFieldSchema[]
}

export interface SiteRuntimePayload {
  siteUuid?: string
  templateId: string
  slug?: string
  customDomain?: string | null
  turnstileSiteKey?: string
  previewMode?: boolean
  config: Record<string, any>
}

export function sanitizeSafeUrl(raw: unknown, allowRelativeAnchor = true): string {
  if (typeof raw !== 'string') return '#'
  const value = raw.trim()
  if (!value) return '#'
  if (allowRelativeAnchor && value.startsWith('#')) return value
  if (value.startsWith('mailto:')) return value
  try {
    const parsed = new URL(value)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    return '#'
  }
  return '#'
}

export function sanitizeHexColor(raw: unknown, fallback = '#3b82f6'): string {
  if (typeof raw !== 'string') return fallback
  const trimmed = raw.trim()
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback
}
