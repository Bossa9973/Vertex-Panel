import React, { useState } from 'react'
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2, Upload } from 'lucide-react'
import type { TemplateFieldSchema, TemplateSchema } from '@site-renderer/templates/shared/types'
import { uploadImageToB2 } from '@/api/sites'
import useNotify from '@/util/useNotify'

interface Props {
    siteUuid: string
    schema: TemplateSchema
    value: Record<string, any>
    b2Configured: boolean
    onChange: (nextConfig: Record<string, any>) => void
}

function getByPath(obj: Record<string, any>, path: string): any {
    return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj)
}

function setByPath(obj: Record<string, any>, path: string, val: any): Record<string, any> {
    const clone = structuredClone(obj || {})
    const parts = path.split('.')
    let cursor: Record<string, any> = clone
    for (let i = 0; i < parts.length - 1; i++) {
        const key = parts[i]
        if (!cursor[key] || typeof cursor[key] !== 'object' || Array.isArray(cursor[key])) {
            cursor[key] = {}
        }
        cursor = cursor[key]
    }
    cursor[parts[parts.length - 1]] = val
    return clone
}

function createEmptyItem(itemFields: TemplateFieldSchema[] = []): Record<string, any> {
    const row: Record<string, any> = {}
    for (const f of itemFields) {
        if (f.type === 'boolean') row[f.key] = false
        else if (f.type === 'string_list') row[f.key] = []
        else if (f.type === 'color') row[f.key] = '#3b82f6'
        else row[f.key] = ''
    }
    return row
}

export default function SchemaFormPanel({ siteUuid, schema, value, b2Configured, onChange }: Props) {
    const notify = useNotify()
    const groups = schema.groups?.length ? schema.groups : [{ id: 'general', label: 'Content' }]
    const [activeGroup, setActiveGroup] = useState<string>(groups[0].id)
    const [uploadingKey, setUploadingKey] = useState<string | null>(null)
    const [expandedListItems, setExpandedListItems] = useState<Record<string, number | null>>({})

    const activeFields = schema.fields.filter(f => (f.group || 'general') === activeGroup)

    const handleFieldChange = (key: string, nextVal: any) => {
        onChange(setByPath(value, key, nextVal))
    }

    const handleFileUpload = async (fieldPath: string, file: File, onDone: (url: string) => void) => {
        if (!b2Configured) {
            notify({
                title: 'Storage Not Configured',
                message: 'Backblaze B2 is not configured yet. Paste an external image URL instead.',
                color: 'yellow',
            })
            return
        }
        if (file.size > 5 * 1024 * 1024) {
            notify({ title: 'File too large', message: 'Max image size is 5 MB.', color: 'red' })
            return
        }
        setUploadingKey(fieldPath)
        try {
            const url = await uploadImageToB2(siteUuid, file)
            onDone(url)
            notify({ title: 'Uploaded', message: 'Image uploaded to Backblaze B2.', color: 'green' })
        } catch (err: any) {
            notify({ title: 'Upload Failed', message: err?.message || 'Failed to upload image.', color: 'red' })
        } finally {
            setUploadingKey(null)
        }
    }

    const renderScalarField = (
        field: TemplateFieldSchema,
        fieldVal: any,
        onFieldChange: (nextVal: any) => void,
        uniquePath: string
    ) => {
        const inputClass =
            'w-full rounded-xl bg-neutral-950 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-blue-500/60 focus:outline-none transition'

        switch (field.type) {
            case 'textarea':
                return (
                    <textarea
                        rows={3}
                        value={typeof fieldVal === 'string' ? fieldVal : ''}
                        maxLength={field.maxLength}
                        placeholder={field.placeholder || ''}
                        onChange={e => onFieldChange(e.target.value)}
                        className={inputClass}
                    />
                )

            case 'color': {
                const hex = typeof fieldVal === 'string' && /^#[0-9a-fA-F]{6}$/.test(fieldVal) ? fieldVal : '#3b82f6'
                return (
                    <div className='flex items-center gap-2'>
                        <input
                            type='color'
                            value={hex}
                            onChange={e => onFieldChange(e.target.value)}
                            className='h-8 w-10 cursor-pointer rounded-lg border border-white/10 bg-neutral-950 p-0.5'
                        />
                        <input
                            type='text'
                            value={typeof fieldVal === 'string' ? fieldVal : hex}
                            maxLength={7}
                            onChange={e => onFieldChange(e.target.value)}
                            className={`${inputClass} font-mono`}
                        />
                    </div>
                )
            }

            case 'boolean':
                return (
                    <label className='inline-flex cursor-pointer items-center gap-2.5'>
                        <input
                            type='checkbox'
                            checked={Boolean(fieldVal)}
                            onChange={e => onFieldChange(e.target.checked)}
                            className='h-4 w-4 rounded border-white/20 bg-neutral-900 text-blue-600 focus:ring-blue-500'
                        />
                        <span className='text-xs text-neutral-300'>{Boolean(fieldVal) ? 'Enabled' : 'Disabled'}</span>
                    </label>
                )

            case 'select':
                return (
                    <select
                        value={typeof fieldVal === 'string' ? fieldVal : (field.options?.[0]?.value ?? '')}
                        onChange={e => onFieldChange(e.target.value)}
                        className={inputClass}
                    >
                        {(field.options || []).map(opt => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                )

            case 'image':
                return (
                    <div className='space-y-2'>
                        <div className='flex items-center gap-2'>
                            <input
                                type='url'
                                value={typeof fieldVal === 'string' ? fieldVal : ''}
                                placeholder='https://... or upload'
                                onChange={e => onFieldChange(e.target.value)}
                                className={inputClass}
                            />
                            <label
                                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-200 hover:bg-neutral-800 transition ${
                                    !b2Configured ? 'opacity-50' : ''
                                }`}
                            >
                                {uploadingKey === uniquePath ? (
                                    <Loader2 className='h-3.5 w-3.5 animate-spin' />
                                ) : (
                                    <Upload className='h-3.5 w-3.5' />
                                )}
                                <span>Upload</span>
                                <input
                                    type='file'
                                    accept='image/png,image/jpeg,image/webp,image/gif'
                                    className='hidden'
                                    disabled={uploadingKey === uniquePath}
                                    onChange={e => {
                                        const file = e.target.files?.[0]
                                        if (file) handleFileUpload(uniquePath, file, onFieldChange)
                                        e.currentTarget.value = ''
                                    }}
                                />
                            </label>
                        </div>
                        {typeof fieldVal === 'string' && fieldVal.startsWith('http') && (
                            <img
                                src={fieldVal}
                                alt='Preview'
                                className='h-14 w-auto rounded-lg border border-white/10 object-cover'
                            />
                        )}
                    </div>
                )

            case 'string_list': {
                const items: string[] = Array.isArray(fieldVal) ? fieldVal : []
                const maxItems = field.maxItems ?? 10
                return (
                    <div className='space-y-1.5'>
                        {items.map((item, idx) => (
                            <div key={idx} className='flex items-center gap-1.5'>
                                <input
                                    type='text'
                                    value={item}
                                    maxLength={field.maxLength}
                                    onChange={e => {
                                        const next = [...items]
                                        next[idx] = e.target.value
                                        onFieldChange(next)
                                    }}
                                    className={inputClass}
                                />
                                <button
                                    type='button'
                                    onClick={() => onFieldChange(items.filter((_, i) => i !== idx))}
                                    className='rounded-lg border border-white/10 p-1.5 text-neutral-400 hover:text-rose-400'
                                >
                                    <Trash2 className='h-3.5 w-3.5' />
                                </button>
                            </div>
                        ))}
                        {items.length < maxItems && (
                            <button
                                type='button'
                                onClick={() => onFieldChange([...items, ''])}
                                className='inline-flex items-center gap-1 rounded-lg border border-white/10 bg-neutral-900/70 px-2.5 py-1 text-[11px] font-medium text-neutral-300 hover:bg-neutral-800'
                            >
                                <Plus className='h-3 w-3' /> Add line
                            </button>
                        )}
                    </div>
                )
            }

            default:
                return (
                    <input
                        type={field.type === 'url' ? 'text' : 'text'}
                        value={typeof fieldVal === 'string' ? fieldVal : ''}
                        maxLength={field.maxLength}
                        placeholder={field.placeholder || ''}
                        onChange={e => onFieldChange(e.target.value)}
                        className={inputClass}
                    />
                )
        }
    }

    return (
        <div className='flex h-full flex-col overflow-hidden bg-neutral-950/90 border-r border-white/10'>
            <div className='flex flex-wrap gap-1.5 border-b border-white/10 p-3'>
                {groups.map(group => {
                    const active = activeGroup === group.id
                    return (
                        <button
                            key={group.id}
                            type='button'
                            onClick={() => setActiveGroup(group.id)}
                            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                                active
                                    ? 'bg-blue-600 text-white shadow shadow-blue-900/40'
                                    : 'bg-neutral-900/80 text-neutral-400 hover:text-white border border-white/5'
                            }`}
                        >
                            {group.label}
                        </button>
                    )
                })}
            </div>

            <div className='flex-1 overflow-y-auto p-4 space-y-5'>
                {activeFields.map(field => {
                    const currentVal = getByPath(value, field.key)

                    if (field.type === 'list') {
                        const rows: Record<string, any>[] = Array.isArray(currentVal) ? currentVal : []
                        const minItems = field.minItems ?? 0
                        const maxItems = field.maxItems ?? 20
                        const expandedIdx = expandedListItems[field.key] ?? 0

                        return (
                            <div key={field.key} className='space-y-2.5'>
                                <div className='flex items-center justify-between'>
                                    <div>
                                        <div className='text-xs font-semibold text-white'>{field.label}</div>
                                        <div className='text-[11px] text-neutral-500'>
                                            {rows.length} / {maxItems} items
                                        </div>
                                    </div>
                                    {rows.length < maxItems && (
                                        <button
                                            type='button'
                                            onClick={() => {
                                                const next = [...rows, createEmptyItem(field.itemFields)]
                                                handleFieldChange(field.key, next)
                                                setExpandedListItems(prev => ({ ...prev, [field.key]: next.length - 1 }))
                                            }}
                                            className='inline-flex items-center gap-1 rounded-lg bg-blue-600/20 border border-blue-500/30 px-2.5 py-1 text-xs font-medium text-blue-300 hover:bg-blue-600/30'
                                        >
                                            <Plus className='h-3.5 w-3.5' /> Add
                                        </button>
                                    )}
                                </div>

                                <div className='space-y-2'>
                                    {rows.map((row, idx) => {
                                        const isOpen = expandedIdx === idx
                                        const summaryTitle =
                                            (field.itemLabelKey && row[field.itemLabelKey]) ||
                                            `Item #${idx + 1}`

                                        return (
                                            <div
                                                key={idx}
                                                className='rounded-xl border border-white/10 bg-neutral-900/50 overflow-hidden'
                                            >
                                                <div className='flex items-center justify-between px-3 py-2.5'>
                                                    <button
                                                        type='button'
                                                        onClick={() =>
                                                            setExpandedListItems(prev => ({
                                                                ...prev,
                                                                [field.key]: isOpen ? null : idx,
                                                            }))
                                                        }
                                                        className='flex-1 text-left text-xs font-medium text-neutral-200 truncate'
                                                    >
                                                        {summaryTitle}
                                                    </button>
                                                    <div className='flex items-center gap-1'>
                                                        {idx > 0 && (
                                                            <button
                                                                type='button'
                                                                onClick={() => {
                                                                    const next = [...rows]
                                                                    ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                                                                    handleFieldChange(field.key, next)
                                                                }}
                                                                className='p-1 text-neutral-400 hover:text-white'
                                                                title='Move up'
                                                            >
                                                                <ChevronUp className='h-3.5 w-3.5' />
                                                            </button>
                                                        )}
                                                        {idx < rows.length - 1 && (
                                                            <button
                                                                type='button'
                                                                onClick={() => {
                                                                    const next = [...rows]
                                                                    ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                                                                    handleFieldChange(field.key, next)
                                                                }}
                                                                className='p-1 text-neutral-400 hover:text-white'
                                                                title='Move down'
                                                            >
                                                                <ChevronDown className='h-3.5 w-3.5' />
                                                            </button>
                                                        )}
                                                        {rows.length > minItems && (
                                                            <button
                                                                type='button'
                                                                onClick={() =>
                                                                    handleFieldChange(
                                                                        field.key,
                                                                        rows.filter((_, rIdx) => rIdx !== idx)
                                                                    )
                                                                }
                                                                className='p-1 text-neutral-400 hover:text-rose-400'
                                                                title='Delete item'
                                                            >
                                                                <Trash2 className='h-3.5 w-3.5' />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {isOpen && (
                                                    <div className='border-t border-white/10 p-3 space-y-3 bg-neutral-950/50'>
                                                        {(field.itemFields || []).map(subField => (
                                                            <div key={subField.key} className='space-y-1'>
                                                                <label className='block text-[11px] font-medium text-neutral-300'>
                                                                    {subField.label}
                                                                    {subField.required && <span className='text-rose-400 ml-0.5'>*</span>}
                                                                </label>
                                                                {renderScalarField(
                                                                    subField,
                                                                    row[subField.key],
                                                                    nextSubVal => {
                                                                        const nextRows = rows.map((r, rIdx) =>
                                                                            rIdx === idx ? { ...r, [subField.key]: nextSubVal } : r
                                                                        )
                                                                        handleFieldChange(field.key, nextRows)
                                                                    },
                                                                    `${field.key}.${idx}.${subField.key}`
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    }

                    return (
                        <div key={field.key} className='space-y-1.5'>
                            <label className='block text-xs font-medium text-neutral-200'>
                                {field.label}
                                {field.required && <span className='text-rose-400 ml-0.5'>*</span>}
                            </label>
                            {renderScalarField(
                                field,
                                currentVal,
                                nextVal => handleFieldChange(field.key, nextVal),
                                field.key
                            )}
                            {field.help && <p className='text-[11px] text-neutral-500'>{field.help}</p>}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
