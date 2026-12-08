import React, { useEffect, useState } from 'react'
import {
    CheckCircleIcon,
    NoSymbolIcon,
    PlusIcon,
    ShieldCheckIcon,
    ShieldExclamationIcon,
    TrashIcon,
} from '@heroicons/react/24/outline'
import { Button, Select, TextInput } from '@mantine/core'
import http from '@/api/http'
import useNotify from '@/util/useNotify'

interface CustomRule {
    id: string
    pattern: string
    match_type: 'exact' | 'substring' | 'regex'
    note: string
    created_at?: string
}

interface FlaggedSite {
    uuid: string
    slug: string
    hostname: string | null
    status: string
    matched_rule: string
    owner_name?: string | null
    owner_email?: string | null
    updated_at?: string | null
}

interface FlaggedDeploy {
    id: number
    slug: string
    panel_fqdn?: string | null
    status: string
    matched_rule: string
    owner_name?: string | null
    owner_email?: string | null
    updated_at?: string | null
}

interface PolicySummary {
    infra_count: number
    builtin_regex_count: number
    builtin_rules: Array<{ id: string; regex: string }>
}

const inputStyles = {
    label: { color: '#9ca3af', fontSize: '12px', fontWeight: 600, marginBottom: '4px' },
    input: {
        backgroundColor: '#111111',
        borderColor: 'rgba(255,255,255,0.1)',
        color: '#ffffff',
        fontSize: '13px',
    },
}

export default function AdminDomainPolicyTab() {
    const notify = useNotify()
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [rules, setRules] = useState<CustomRule[]>([])
    const [summary, setSummary] = useState<PolicySummary | null>(null)
    const [flaggedSites, setFlaggedSites] = useState<FlaggedSite[]>([])
    const [flaggedDeploys, setFlaggedDeploys] = useState<FlaggedDeploy[]>([])

    const [newPattern, setNewPattern] = useState('')
    const [newMatchType, setNewMatchType] = useState<'exact' | 'substring' | 'regex'>('regex')
    const [newNote, setNewNote] = useState('')

    const [testSlug, setTestSlug] = useState('')
    const [testing, setTesting] = useState(false)
    const [testResult, setTestResult] = useState<{
        allowed: boolean
        slug: string
        reason: string | null
        matched_rule: string | null
        infra_locked: boolean
    } | null>(null)

    const [busyUuid, setBusyUuid] = useState<string | null>(null)

    const fetchPolicy = async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/admin/settings/website/domain-policy')
            const data = res.data?.data
            if (data) {
                setRules(data.custom_rules || [])
                setSummary(data.policy_summary || null)
                setFlaggedSites(data.flagged_sites || [])
                setFlaggedDeploys(data.flagged_deploys || [])
            }
        } catch (err: any) {
            notify({
                title: 'Load Failed',
                message: err?.response?.data?.message || 'Could not load subdomain policy.',
                color: 'red',
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchPolicy()
    }, [])

    const persistRules = async (nextRules: CustomRule[], successMsg: string) => {
        setSaving(true)
        try {
            const res = await http.post('/api/admin/settings/website/domain-policy', { rules: nextRules })
            setRules(res.data?.data?.custom_rules || nextRules)
            notify({ title: 'Saved', message: successMsg, color: 'green' })
            fetchPolicy()
        } catch (err: any) {
            notify({
                title: 'Rule Error',
                message: err?.response?.data?.message || 'Failed to save restricted subdomain rules.',
                color: 'red',
            })
        } finally {
            setSaving(false)
        }
    }

    const handleAddRule = async (e: React.FormEvent) => {
        e.preventDefault()
        const pattern = newPattern.trim()
        if (!pattern) return

        const nextRule: CustomRule = {
            id: `rule-${Date.now().toString(36)}`,
            pattern,
            match_type: newMatchType,
            note: newNote.trim(),
        }
        await persistRules([nextRule, ...rules], `Added ${newMatchType} rule "${pattern}".`)
        setNewPattern('')
        setNewNote('')
    }

    const handleRemoveRule = async (id: string) => {
        const next = rules.filter(r => r.id !== id)
        await persistRules(next, 'Removed restricted subdomain rule.')
    }

    const handleTestSlug = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!testSlug.trim()) return
        setTesting(true)
        try {
            const res = await http.post('/api/admin/settings/website/domain-policy/test', { slug: testSlug.trim() })
            setTestResult(res.data?.data || null)
        } catch (err: any) {
            notify({
                title: 'Test Error',
                message: err?.response?.data?.message || 'Could not test slug.',
                color: 'red',
            })
        } finally {
            setTesting(false)
        }
    }

    const handleSiteAction = async (uuid: string, action: 'suspend' | 'unsuspend' | 'delete') => {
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
            await fetchPolicy()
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
                Loading subdomain restriction policy &amp; site audit...
            </div>
        )
    }

    return (
        <div className='space-y-6'>
            {/* Summary + Live Tester */}
            <div className='grid lg:grid-cols-2 gap-5'>
                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                    <div className='flex items-start justify-between gap-3'>
                        <div>
                            <h3 className='text-sm font-bold text-white flex items-center gap-2'>
                                <ShieldCheckIcon className='w-4 h-4 text-blue-400' />
                                <span>Built-In Regex &amp; Infra Protection</span>
                            </h3>
                            <p className='text-xs text-gray-400 mt-1'>
                                Enforced across both <span className='font-mono text-gray-200'>*.vertexnodes.top</span> websites and Pterodactyl managed subdomains.
                                Generic hosting words (<span className='font-mono'>vps, host, cloud, free, pro</span>) remain free unless paired with a blocked brand.
                            </p>
                        </div>
                    </div>

                    <div className='grid grid-cols-3 gap-2.5 text-center'>
                        <div className='rounded-xl border border-white/10 bg-black/50 p-3'>
                            <div className='text-lg font-bold text-white'>{summary?.infra_count ?? 0}</div>
                            <div className='text-[11px] text-gray-400'>Infra Locks</div>
                        </div>
                        <div className='rounded-xl border border-white/10 bg-black/50 p-3'>
                            <div className='text-lg font-bold text-blue-400'>{summary?.builtin_regex_count ?? 0}</div>
                            <div className='text-[11px] text-gray-400'>Regex Groups</div>
                        </div>
                        <div className='rounded-xl border border-white/10 bg-black/50 p-3'>
                            <div className='text-lg font-bold text-emerald-400'>{rules.length}</div>
                            <div className='text-[11px] text-gray-400'>Custom Rules</div>
                        </div>
                    </div>

                    {summary?.builtin_rules && summary.builtin_rules.length > 0 && (
                        <details className='rounded-xl border border-white/10 bg-black/40 p-3 text-xs'>
                            <summary className='cursor-pointer font-semibold text-gray-300 select-none'>
                                View built-in regex rule groups ({summary.builtin_rules.length})
                            </summary>
                            <div className='mt-2.5 max-h-44 overflow-y-auto space-y-1.5 pr-1 font-mono text-[11px]'>
                                {summary.builtin_rules.map(r => (
                                    <div key={r.id} className='rounded-lg bg-neutral-950 border border-white/5 px-2.5 py-1.5'>
                                        <span className='text-blue-400'>{r.id}</span>
                                        <div className='text-gray-400 break-all mt-0.5'>{r.regex}</div>
                                    </div>
                                ))}
                            </div>
                        </details>
                    )}
                </div>

                {/* Live Policy Tester */}
                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                    <div>
                        <h3 className='text-sm font-bold text-white'>Live Subdomain Rule Tester</h3>
                        <p className='text-xs text-gray-400 mt-1'>
                            Test any slug (e.g. <span className='font-mono text-gray-200'>microsoft-pro</span> or{' '}
                            <span className='font-mono text-gray-200'>cloud-host</span>) against built-in, leetspeak, and custom rules.
                        </p>
                    </div>

                    <form onSubmit={handleTestSlug} className='flex items-end gap-2'>
                        <TextInput
                            className='flex-1'
                            label='Subdomain Slug'
                            placeholder='e.g. microsoft-pro'
                            styles={inputStyles}
                            value={testSlug}
                            onChange={e => setTestSlug(e.currentTarget.value)}
                        />
                        <Button
                            type='submit'
                            loading={testing}
                            className='bg-blue-600 hover:bg-blue-500 text-white'
                        >
                            Test Rule
                        </Button>
                    </form>

                    {testResult && (
                        <div
                            className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                                testResult.allowed
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                                    : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                            }`}
                        >
                            <div className='flex items-center gap-2 font-semibold'>
                                {testResult.allowed ? (
                                    <>
                                        <CheckCircleIcon className='w-4 h-4 text-emerald-400' />
                                        <span>Allowed for registration: {testResult.slug}</span>
                                    </>
                                ) : (
                                    <>
                                        <NoSymbolIcon className='w-4 h-4 text-rose-400' />
                                        <span>Blocked for users: {testResult.slug}</span>
                                    </>
                                )}
                            </div>
                            {testResult.matched_rule && (
                                <div className='font-mono text-[11px] text-gray-200'>
                                    Matched Rule: {testResult.matched_rule}
                                    {testResult.infra_locked ? ' (Infra Lock — No Admin Override)' : ' (Admin Override Eligible)'}
                                </div>
                            )}
                            {testResult.reason && (
                                <div className='text-[11px] opacity-80'>User sees: &ldquo;{testResult.reason}&rdquo;</div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Custom Restricted Patterns */}
            <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                <div>
                    <h3 className='text-sm font-bold text-white'>Custom Restricted Patterns</h3>
                    <p className='text-xs text-gray-400 mt-0.5'>
                        Add extra exact slugs, substrings, or PCRE regex patterns immediately without redeploying.
                    </p>
                </div>

                <form onSubmit={handleAddRule} className='grid md:grid-cols-12 gap-3 items-end'>
                    <div className='md:col-span-3'>
                        <Select
                            label='Match Type'
                            styles={inputStyles}
                            value={newMatchType}
                            onChange={val => val && setNewMatchType(val as 'exact' | 'substring' | 'regex')}
                            data={[
                                { value: 'regex', label: 'Regex (e.g. ^brand-)' },
                                { value: 'substring', label: 'Substring (contains)' },
                                { value: 'exact', label: 'Exact Slug' },
                            ]}
                        />
                    </div>
                    <div className='md:col-span-4'>
                        <TextInput
                            label='Pattern'
                            required
                            placeholder={newMatchType === 'regex' ? '(?:^|-)acme(?:-|$)' : 'acme'}
                            styles={inputStyles}
                            value={newPattern}
                            onChange={e => setNewPattern(e.currentTarget.value)}
                        />
                    </div>
                    <div className='md:col-span-3'>
                        <TextInput
                            label='Reason / Note (Internal)'
                            placeholder='Phishing brand'
                            styles={inputStyles}
                            value={newNote}
                            onChange={e => setNewNote(e.currentTarget.value)}
                        />
                    </div>
                    <div className='md:col-span-2'>
                        <Button
                            type='submit'
                            fullWidth
                            loading={saving}
                            leftIcon={<PlusIcon className='w-4 h-4' />}
                            className='bg-blue-600 hover:bg-blue-500 text-white'
                        >
                            Add Rule
                        </Button>
                    </div>
                </form>

                {rules.length === 0 ? (
                    <div className='rounded-xl border border-dashed border-white/10 bg-black/30 p-6 text-center text-xs text-gray-500'>
                        No custom admin rules added yet. Built-in regex and infra protections are active.
                    </div>
                ) : (
                    <div className='overflow-x-auto rounded-xl border border-white/10'>
                        <table className='w-full text-left text-xs'>
                            <thead className='bg-black/60 text-gray-400 uppercase text-[10px]'>
                                <tr>
                                    <th className='px-4 py-2.5'>Type</th>
                                    <th className='px-4 py-2.5'>Pattern</th>
                                    <th className='px-4 py-2.5'>Internal Note</th>
                                    <th className='px-4 py-2.5 text-right'>Action</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-white/10 bg-neutral-950/60'>
                                {rules.map(rule => (
                                    <tr key={rule.id}>
                                        <td className='px-4 py-2.5'>
                                            <span className='rounded-full border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-300 uppercase'>
                                                {rule.match_type}
                                            </span>
                                        </td>
                                        <td className='px-4 py-2.5 font-mono text-white'>{rule.pattern}</td>
                                        <td className='px-4 py-2.5 text-gray-400'>{rule.note || '—'}</td>
                                        <td className='px-4 py-2.5 text-right'>
                                            <button
                                                type='button'
                                                disabled={saving}
                                                onClick={() => handleRemoveRule(rule.id)}
                                                className='inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20 disabled:opacity-50'
                                            >
                                                <TrashIcon className='w-3.5 h-3.5' />
                                                <span>Remove</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Grandfathered Flagged Existing Sites & Deploys */}
            <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                <div className='flex items-center justify-between gap-3'>
                    <div>
                        <h3 className='text-sm font-bold text-white flex items-center gap-2'>
                            <ShieldExclamationIcon className='w-4 h-4 text-amber-400' />
                            <span>Grandfathered Matches ({flaggedSites.length} Sites · {flaggedDeploys.length} Deploys)</span>
                        </h3>
                        <p className='text-xs text-gray-400 mt-0.5'>
                            Existing websites and Pterodactyl subdomains created before these rules remain active until reviewed.
                        </p>
                    </div>
                </div>

                {flaggedSites.length === 0 && flaggedDeploys.length === 0 ? (
                    <div className='rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5 text-center text-xs text-emerald-300'>
                        Clean! No existing user websites or Pterodactyl subdomains match any restricted rule.
                    </div>
                ) : (
                    <div className='space-y-4'>
                        {flaggedSites.length > 0 && (
                            <div className='overflow-x-auto rounded-xl border border-white/10'>
                                <table className='w-full text-left text-xs'>
                                    <thead className='bg-black/60 text-gray-400 uppercase text-[10px]'>
                                        <tr>
                                            <th className='px-4 py-2.5'>Website Slug</th>
                                            <th className='px-4 py-2.5'>Owner</th>
                                            <th className='px-4 py-2.5'>Matched Rule</th>
                                            <th className='px-4 py-2.5'>Status</th>
                                            <th className='px-4 py-2.5 text-right'>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className='divide-y divide-white/10 bg-neutral-950/60'>
                                        {flaggedSites.map(site => (
                                            <tr key={site.uuid}>
                                                <td className='px-4 py-2.5 font-mono text-white'>
                                                    {site.hostname || site.slug}
                                                </td>
                                                <td className='px-4 py-2.5 text-gray-300'>
                                                    {site.owner_name || 'Unknown'}{' '}
                                                    <span className='text-gray-500'>({site.owner_email || '—'})</span>
                                                </td>
                                                <td className='px-4 py-2.5 font-mono text-amber-300'>{site.matched_rule}</td>
                                                <td className='px-4 py-2.5 capitalize text-gray-300'>{site.status}</td>
                                                <td className='px-4 py-2.5 text-right space-x-2'>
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
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {flaggedDeploys.length > 0 && (
                            <div className='overflow-x-auto rounded-xl border border-white/10'>
                                <table className='w-full text-left text-xs'>
                                    <thead className='bg-black/60 text-gray-400 uppercase text-[10px]'>
                                        <tr>
                                            <th className='px-4 py-2.5'>Pterodactyl Subdomain</th>
                                            <th className='px-4 py-2.5'>Owner</th>
                                            <th className='px-4 py-2.5'>Matched Rule</th>
                                            <th className='px-4 py-2.5'>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className='divide-y divide-white/10 bg-neutral-950/60'>
                                        {flaggedDeploys.map(d => (
                                            <tr key={d.id}>
                                                <td className='px-4 py-2.5 font-mono text-white'>
                                                    {d.panel_fqdn || d.slug}
                                                </td>
                                                <td className='px-4 py-2.5 text-gray-300'>
                                                    {d.owner_name || 'Unknown'}{' '}
                                                    <span className='text-gray-500'>({d.owner_email || '—'})</span>
                                                </td>
                                                <td className='px-4 py-2.5 font-mono text-amber-300'>{d.matched_rule}</td>
                                                <td className='px-4 py-2.5 capitalize text-gray-300'>{d.status}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}
