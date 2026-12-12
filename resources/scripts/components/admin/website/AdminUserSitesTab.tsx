import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
    ArrowPathIcon,
    ArrowTopRightOnSquareIcon,
    GlobeAltIcon,
    MagnifyingGlassIcon,
} from '@heroicons/react/24/outline'
import { Button, Select, TextInput } from '@mantine/core'
import http from '@/api/http'
import useNotify from '@/util/useNotify'

interface UserSiteItem {
    uuid: string
    slug: string | null
    hostname: string | null
    custom_domain: string | null
    custom_domain_status: string
    template_id: string
    preset_id: string | null
    status: 'draft' | 'published' | 'suspended' | string
    owner_id: number
    owner_name: string | null
    owner_email: string | null
    published_at: string | null
    created_at: string | null
    updated_at: string | null
}

interface SitesSummary {
    total: number
    published: number
    draft: number
    suspended: number
    custom_domains: number
}

const inputStyles = {
    input: {
        backgroundColor: '#111111',
        borderColor: 'rgba(255,255,255,0.1)',
        color: '#ffffff',
        fontSize: '13px',
    },
}

const SITE_STATUS_BADGE: Record<string, string> = {
    published: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    draft: 'border-gray-500/30 bg-gray-500/10 text-gray-300',
    suspended: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
}

const DOMAIN_STATUS_BADGE: Record<string, string> = {
    active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    verifying: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    pending_dns: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    error: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
}

export default function AdminUserSitesTab() {
    const notify = useNotify()
    const [loading, setLoading] = useState(true)
    const [sites, setSites] = useState<UserSiteItem[]>([])
    const [summary, setSummary] = useState<SitesSummary>({
        total: 0,
        published: 0,
        draft: 0,
        suspended: 0,
        custom_domains: 0,
    })
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<string>('all')
    const [busyUuid, setBusyUuid] = useState<string | null>(null)

    const fetchSites = useCallback(async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/admin/settings/website/sites')
            const data = res.data?.data
            if (data) {
                setSites(data.sites || [])
                if (data.summary) {
                    setSummary(data.summary)
                }
            }
        } catch (err: any) {
            notify({
                title: 'Load Failed',
                message: err?.response?.data?.message || 'Could not load user websites.',
                color: 'red',
            })
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchSites()
    }, [fetchSites])

    const filteredSites = useMemo(() => {
        const q = search.trim().toLowerCase()
        return sites.filter(site => {
            if (statusFilter !== 'all' && site.status !== statusFilter) {
                return false
            }
            if (!q) return true

            const haystack = [
                site.slug,
                site.hostname,
                site.custom_domain,
                site.template_id,
                site.owner_name,
                site.owner_email,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()

            return haystack.includes(q)
        })
    }, [sites, search, statusFilter])

    const handleSiteAction = async (uuid: string, action: 'suspend' | 'unsuspend' | 'delete') => {
        if (action === 'delete' && !window.confirm('Permanently delete this user website and remove its DNS/KV routes?')) {
            return
        }

        setBusyUuid(uuid)
        try {
            if (action === 'delete') {
                await http.delete(`/api/admin/settings/website/sites/${uuid}`)
            } else {
                await http.post(`/api/admin/settings/website/sites/${uuid}/${action}`)
            }
            notify({
                title: 'Updated',
                message: `Site ${action} completed.`,
                color: action === 'delete' ? 'gray' : 'green',
            })
            await fetchSites()
        } catch (err: any) {
            notify({
                title: 'Action Failed',
                message: err?.response?.data?.message || `Could not ${action} site.`,
                color: 'red',
            })
        } finally {
            setBusyUuid(null)
        }
    }

    if (loading) {
        return (
            <div className='p-10 text-center text-sm text-gray-400 bg-neutral-900/60 border border-white/10 rounded-2xl'>
                Loading user-created websites...
            </div>
        )
    }

    return (
        <div className='space-y-6'>
            {/* Summary cards */}
            <div className='grid grid-cols-2 sm:grid-cols-5 gap-3'>
                <div className='rounded-2xl border border-white/10 bg-neutral-900/80 p-4'>
                    <div className='text-xl font-bold text-white'>{summary.total}</div>
                    <div className='text-xs text-gray-400 mt-0.5'>Total Websites</div>
                </div>
                <div className='rounded-2xl border border-white/10 bg-neutral-900/80 p-4'>
                    <div className='text-xl font-bold text-emerald-400'>{summary.published}</div>
                    <div className='text-xs text-gray-400 mt-0.5'>Published</div>
                </div>
                <div className='rounded-2xl border border-white/10 bg-neutral-900/80 p-4'>
                    <div className='text-xl font-bold text-gray-300'>{summary.draft}</div>
                    <div className='text-xs text-gray-400 mt-0.5'>Draft</div>
                </div>
                <div className='rounded-2xl border border-white/10 bg-neutral-900/80 p-4'>
                    <div className='text-xl font-bold text-rose-400'>{summary.suspended}</div>
                    <div className='text-xs text-gray-400 mt-0.5'>Suspended</div>
                </div>
                <div className='rounded-2xl border border-white/10 bg-neutral-900/80 p-4'>
                    <div className='text-xl font-bold text-blue-400'>{summary.custom_domains}</div>
                    <div className='text-xs text-gray-400 mt-0.5'>Custom Domains</div>
                </div>
            </div>

            {/* Filter bar & Table */}
            <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div>
                        <h3 className='text-sm font-bold text-white flex items-center gap-2'>
                            <GlobeAltIcon className='w-4 h-4 text-blue-400' />
                            <span>User-Created Websites ({filteredSites.length})</span>
                        </h3>
                        <p className='text-xs text-gray-400 mt-0.5'>
                            All websites created by users, including default subdomains, custom domains, and live status.
                        </p>
                    </div>
                    <Button
                        variant='default'
                        size='xs'
                        leftIcon={<ArrowPathIcon className='w-3.5 h-3.5' />}
                        onClick={fetchSites}
                        className='bg-neutral-800 hover:bg-neutral-700 text-white border border-white/10'
                    >
                        Refresh
                    </Button>
                </div>

                <div className='grid sm:grid-cols-3 gap-3'>
                    <div className='sm:col-span-2'>
                        <TextInput
                            placeholder='Search by domain, slug, template, or owner email...'
                            icon={<MagnifyingGlassIcon className='w-4 h-4 text-gray-500' />}
                            styles={inputStyles}
                            value={search}
                            onChange={e => setSearch(e.currentTarget.value)}
                        />
                    </div>
                    <Select
                        styles={inputStyles}
                        value={statusFilter}
                        onChange={val => setStatusFilter(val || 'all')}
                        data={[
                            { value: 'all', label: 'All Statuses' },
                            { value: 'published', label: 'Published' },
                            { value: 'draft', label: 'Draft' },
                            { value: 'suspended', label: 'Suspended' },
                        ]}
                    />
                </div>

                {filteredSites.length === 0 ? (
                    <div className='rounded-xl border border-dashed border-white/10 bg-black/30 p-8 text-center text-xs text-gray-500'>
                        {sites.length === 0
                            ? 'No users have created any websites yet.'
                            : 'No websites match your search or status filter.'}
                    </div>
                ) : (
                    <div className='overflow-x-auto rounded-xl border border-white/10'>
                        <table className='w-full text-left text-xs'>
                            <thead className='bg-black/60 text-gray-400 uppercase text-[10px]'>
                                <tr>
                                    <th className='px-4 py-2.5'>Subdomain / URL</th>
                                    <th className='px-4 py-2.5'>Custom Domain</th>
                                    <th className='px-4 py-2.5'>Owner</th>
                                    <th className='px-4 py-2.5'>Template</th>
                                    <th className='px-4 py-2.5'>Status</th>
                                    <th className='px-4 py-2.5'>Updated</th>
                                    <th className='px-4 py-2.5 text-right'>Actions</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-white/10 bg-neutral-950/60'>
                                {filteredSites.map(site => {
                                    const siteBadge = SITE_STATUS_BADGE[site.status] || SITE_STATUS_BADGE.draft
                                    const domainBadge = DOMAIN_STATUS_BADGE[site.custom_domain_status] || 'border-gray-500/30 bg-gray-500/10 text-gray-300'

                                    return (
                                        <tr key={site.uuid}>
                                            <td className='px-4 py-2.5 font-mono text-white'>
                                                {site.hostname ? (
                                                    site.status === 'published' ? (
                                                        <a
                                                            href={`https://${site.hostname}`}
                                                            target='_blank'
                                                            rel='noreferrer'
                                                            className='inline-flex items-center gap-1 text-blue-300 hover:text-blue-200 hover:underline'
                                                        >
                                                            <span>{site.hostname}</span>
                                                            <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5' />
                                                        </a>
                                                    ) : (
                                                        <span>{site.hostname}</span>
                                                    )
                                                ) : (
                                                    <span className='text-gray-500 italic'>no slug</span>
                                                )}
                                            </td>
                                            <td className='px-4 py-2.5'>
                                                {site.custom_domain ? (
                                                    <div className='flex flex-wrap items-center gap-1.5'>
                                                        <span className='font-mono text-gray-200'>{site.custom_domain}</span>
                                                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${domainBadge}`}>
                                                            {site.custom_domain_status}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className='text-gray-600'>—</span>
                                                )}
                                            </td>
                                            <td className='px-4 py-2.5 text-gray-300'>
                                                <div>{site.owner_name || 'Unknown'}</div>
                                                <div className='text-[11px] text-gray-500'>{site.owner_email || '—'}</div>
                                            </td>
                                            <td className='px-4 py-2.5 font-mono text-gray-300'>{site.template_id}</td>
                                            <td className='px-4 py-2.5'>
                                                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${siteBadge}`}>
                                                    {site.status}
                                                </span>
                                            </td>
                                            <td className='px-4 py-2.5 text-gray-400 whitespace-nowrap'>
                                                {site.updated_at ? new Date(site.updated_at).toLocaleString() : '—'}
                                            </td>
                                            <td className='px-4 py-2.5 text-right space-x-2 whitespace-nowrap'>
                                                {site.status === 'suspended' ? (
                                                    <button
                                                        type='button'
                                                        disabled={busyUuid === site.uuid}
                                                        onClick={() => handleSiteAction(site.uuid, 'unsuspend')}
                                                        className='rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50'
                                                    >
                                                        Restore
                                                    </button>
                                                ) : (
                                                    <button
                                                        type='button'
                                                        disabled={busyUuid === site.uuid}
                                                        onClick={() => handleSiteAction(site.uuid, 'suspend')}
                                                        className='rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300 hover:bg-amber-500/20 disabled:opacity-50'
                                                    >
                                                        Suspend
                                                    </button>
                                                )}
                                                <button
                                                    type='button'
                                                    disabled={busyUuid === site.uuid}
                                                    onClick={() => handleSiteAction(site.uuid, 'delete')}
                                                    className='rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20 disabled:opacity-50'
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}
