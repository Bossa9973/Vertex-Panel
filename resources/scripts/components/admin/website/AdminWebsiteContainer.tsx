import React, { useEffect, useState } from 'react'
import {
    ArrowPathIcon,
    CheckCircleIcon,
    CurrencyDollarIcon,
    ExclamationTriangleIcon,
    GlobeAltIcon,
    MegaphoneIcon,
    PlusIcon,
    QuestionMarkCircleIcon,
    ShieldCheckIcon,
    SparklesIcon,
    TrashIcon,
} from '@heroicons/react/24/outline'
import { Button, NumberInput, Select, Switch, Textarea, TextInput } from '@mantine/core'
import http from '@/api/http'
import PageContentBlock from '@/components/elements/PageContentBlock'
import useNotify from '@/util/useNotify'
import AdminDomainPolicyTab from './AdminDomainPolicyTab'
import AdminUserSitesTab from './AdminUserSitesTab'

type WebsiteTab = 'announcements' | 'pricing' | 'locations' | 'faqs' | 'user-sites' | 'domains'

interface BasePlan {
    id: 'vps' | 'container'
    label: string
    baseRamGb: number
    baseCpuValue: number
    baseCpuUnit: 'vCores' | '%'
    cpuStep: number
    baseDiskGb: number
    sortOrder: number
    enabled: boolean
}

interface TopupOffer {
    id: string
    priceLabel: string
    priceUsdCents: number
    bolts: number
    boltsLabel: string
    bonusLabel: string
    popular?: boolean
    isFree?: boolean
    sortOrder: number
    enabled: boolean
}

interface ResourceItem {
    id: string
    name: string
    unitLabel: string
    cost: number
    appliesTo: Array<'vps' | 'container'>
    tone: 'emerald' | 'blue' | 'indigo' | 'sky' | 'violet' | 'cyan' | 'amber'
    quickStep?: number | null
    sortOrder: number
    enabled: boolean
}

interface PresetItem {
    id: string
    label: string
    basePlanId?: 'vps' | 'container' | null
    quantities: Record<string, number>
    sortOrder: number
    enabled: boolean
}

interface AnnouncementBanner {
    id: 'navbar_banner' | 'alert_bar'
    placement: 'navbar_banner' | 'alert_bar'
    enabled: boolean
    text: string
    couponCode: string
    backgroundColor: 'bg-blue-600' | 'bg-emerald-600' | 'bg-amber-600' | 'bg-rose-600' | 'bg-indigo-600' | 'bg-neutral-900'
    linkHref?: string | null
    linkLabel?: string | null
    startsAt?: string | null
    endsAt?: string | null
}

interface LocationItem {
    id: string
    name: string
    countryCode: string
    regionLabel: string
    regionGroup: string
    status: 'operational' | 'limited' | 'maintenance' | 'full'
    inStock: boolean
    sortOrder: number
    enabled: boolean
}

interface FaqItem {
    id: string
    question: string
    answer: string
    linkHref?: string | null
    linkLabel?: string | null
    sortOrder: number
    enabled: boolean
}

interface SiteCopy {
    discordBanner: {
        title: string
        subtitle: string
        description: string
        ctaLabel: string
        ctaHref: string
    }
    featuresNetwork: {
        heading: string
        description: string
        stats: Array<{ value: string; label: string }>
        vpsPoints: string[]
        dockerPoints: string[]
    }
    footerStatus: {
        systemsOperationalText: string
        allOperational: boolean
    }
}

interface WebsiteContent {
    pricing: {
        basePlans: BasePlan[]
        topupOffers: TopupOffer[]
        resources: ResourceItem[]
        presets: PresetItem[]
    }
    announcements: {
        navbarBanner: AnnouncementBanner
        alertBar: AnnouncementBanner
    }
    locations: LocationItem[]
    faqs: FaqItem[]
    siteCopy: SiteCopy
}

interface SyncMeta {
    configured: boolean
    last_synced_at: string | null
    last_sync_status: string | null
    last_sync_error: string | null
}

const inputStyles = {
    input: {
        backgroundColor: '#0a0c10',
        borderColor: 'rgba(255, 255, 255, 0.14)',
        color: '#e5e7eb',
        borderRadius: '10px',
    },
}

const BANNER_COLOR_OPTIONS = [
    { value: 'bg-blue-600', label: 'Cobalt Blue' },
    { value: 'bg-emerald-600', label: 'Emerald Green' },
    { value: 'bg-amber-600', label: 'Amber Gold' },
    { value: 'bg-rose-600', label: 'Crimson Rose' },
    { value: 'bg-indigo-600', label: 'Indigo' },
    { value: 'bg-neutral-900', label: 'Obsidian Dark' },
]

const LOCATION_STATUS_OPTIONS = [
    { value: 'operational', label: 'Operational' },
    { value: 'limited', label: 'Limited Stock' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'full', label: 'Full / Out of Stock' },
]

export const AdminWebsiteContainer: React.FC = () => {
    const notify = useNotify()
    const [tab, setTab] = useState<WebsiteTab>('announcements')
    const [content, setContent] = useState<WebsiteContent | null>(null)
    const [syncMeta, setSyncMeta] = useState<SyncMeta | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [syncing, setSyncing] = useState(false)

    const fetchWebsiteState = async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/admin/settings/website')
            if (res.data?.data) {
                setContent(res.data.data.content)
                setSyncMeta(res.data.data.sync)
            }
        } catch (err: any) {
            notify({
                title: 'Error',
                message: err?.response?.data?.message || 'Failed to load website settings.',
                color: 'red',
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchWebsiteState()
    }, [])

    const handleSaveAndPush = async () => {
        if (!content) return
        setSaving(true)
        try {
            const res = await http.post('/api/admin/settings/website', content)
            if (res.data?.data) {
                setContent(res.data.data.content)
                setSyncMeta(res.data.data.sync)
                const synced = Boolean(res.data.data.pushResult?.synced)
                notify({
                    title: synced ? 'Synced to Website' : 'Saved Locally',
                    message: res.data.message || (synced ? 'Website updated live.' : 'Saved, but live push failed.'),
                    color: synced ? 'green' : 'yellow',
                })
            }
        } catch (err: any) {
            notify({
                title: 'Save Failed',
                message: err?.response?.data?.message || 'Validation or network error saving website content.',
                color: 'red',
            })
        } finally {
            setSaving(false)
        }
    }

    const handleForceSync = async () => {
        setSyncing(true)
        try {
            const res = await http.post('/api/admin/settings/website/sync')
            if (res.data?.data?.sync) {
                setSyncMeta(res.data.data.sync)
            }
            notify({
                title: 'Sync Complete',
                message: res.data?.message || 'Website synced.',
                color: 'green',
            })
        } catch (err: any) {
            if (err?.response?.data?.data?.sync) {
                setSyncMeta(err.response.data.data.sync)
            }
            notify({
                title: 'Sync Failed',
                message: err?.response?.data?.message || 'Could not reach website admin API.',
                color: 'red',
            })
        } finally {
            setSyncing(false)
        }
    }

    const addLocation = () => {
        if (!content) return
        const idx = content.locations.length
        setContent({
            ...content,
            locations: [
                ...content.locations,
                {
                    id: `loc-${Date.now().toString(36)}`,
                    name: 'Frankfurt, DE',
                    countryCode: 'DE',
                    regionLabel: 'EU Central · Free IPv6',
                    regionGroup: 'EU',
                    status: 'operational',
                    inStock: true,
                    sortOrder: idx,
                    enabled: true,
                },
            ],
        })
    }

    const addFaq = () => {
        if (!content) return
        const idx = content.faqs.length
        setContent({
            ...content,
            faqs: [
                ...content.faqs,
                {
                    id: `faq-${Date.now().toString(36)}`,
                    question: 'New Question',
                    answer: 'Enter answer details here.',
                    linkHref: null,
                    linkLabel: null,
                    sortOrder: idx,
                    enabled: true,
                },
            ],
        })
    }

    return (
        <PageContentBlock title='Website Content & Pricing Sync'>
            <div className='max-w-6xl mx-auto space-y-6 font-sans pb-12'>
                {/* Header */}
                <div className='bg-gradient-to-r from-blue-950/40 via-neutral-900 to-neutral-900 border border-blue-500/20 rounded-2xl p-6 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4'>
                    <div>
                        <div className='flex items-center gap-3 flex-wrap'>
                            <h2 className='text-xl font-bold text-white tracking-tight'>
                                Public Website Control Center
                            </h2>
                            {syncMeta?.configured ? (
                                syncMeta.last_sync_status === 'failed' ? (
                                    <span className='px-3 py-0.5 rounded-full text-xs font-bold bg-rose-500/[0.15] text-rose-400 border border-rose-500/30 flex items-center gap-1.5'>
                                        <ExclamationTriangleIcon className='w-4 h-4' /> Last Sync Failed
                                    </span>
                                ) : (
                                    <span className='px-3 py-0.5 rounded-full text-xs font-bold bg-emerald-500/[0.15] text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5'>
                                        <CheckCircleIcon className='w-4 h-4' /> Sync Ready
                                    </span>
                                )
                            ) : (
                                <span className='px-3 py-0.5 rounded-full text-xs font-bold bg-amber-500/[0.15] text-amber-400 border border-amber-500/30 flex items-center gap-1.5'>
                                    <ExclamationTriangleIcon className='w-4 h-4' /> WEBSITE_API_URL / KEY Missing
                                </span>
                            )}
                        </div>
                        <p className='text-xs text-gray-400 mt-1'>
                            Manage announcements, BOLTs pricing, node locations, and FAQs on the public website. Saving automatically pushes updates over the authenticated API.
                        </p>
                        {syncMeta?.last_synced_at && (
                            <p className='text-[11px] text-gray-500 mt-1'>
                                Last sync attempt: {new Date(syncMeta.last_synced_at).toLocaleString()}
                                {syncMeta.last_sync_error ? ` — ${syncMeta.last_sync_error}` : ''}
                            </p>
                        )}
                    </div>

                    <div className='flex items-center gap-2.5 shrink-0'>
                        <Button
                            variant='default'
                            className='bg-neutral-800 hover:bg-neutral-700 text-gray-200 border border-white/10'
                            loading={syncing}
                            disabled={loading}
                            onClick={handleForceSync}
                            leftIcon={<ArrowPathIcon className='w-4 h-4' />}
                        >
                            Force Sync
                        </Button>
                        <Button
                            className='bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 font-bold'
                            loading={saving}
                            disabled={loading || !content}
                            onClick={handleSaveAndPush}
                        >
                            Save & Push to Website
                        </Button>
                    </div>
                </div>

                {/* Tab Bar */}
                <div className='flex flex-wrap gap-2 bg-neutral-900/80 border border-white/10 rounded-xl p-1.5'>
                    {[
                        { id: 'announcements', label: 'Announcements', icon: MegaphoneIcon },
                        { id: 'pricing', label: 'Pricing & BOLTs', icon: CurrencyDollarIcon },
                        { id: 'locations', label: 'Locations & Stock', icon: GlobeAltIcon },
                        { id: 'faqs', label: 'FAQs & Copy', icon: QuestionMarkCircleIcon },
                        { id: 'user-sites', label: 'User Sites', icon: SparklesIcon },
                        { id: 'domains', label: 'Restricted Domains & Sites', icon: ShieldCheckIcon },
                    ].map(item => {
                        const Icon = item.icon
                        const active = tab === item.id
                        return (
                            <button
                                key={item.id}
                                type='button'
                                onClick={() => setTab(item.id as WebsiteTab)}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                                    active
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                            >
                                <Icon className='w-4 h-4' />
                                <span>{item.label}</span>
                            </button>
                        )
                    })}
                </div>

                {tab === 'user-sites' ? (
                    <AdminUserSitesTab />
                ) : tab === 'domains' ? (
                    <AdminDomainPolicyTab />
                ) : loading || !content ? (
                    <div className='p-10 text-center text-sm text-gray-400 bg-neutral-900/60 border border-white/10 rounded-2xl'>
                        Loading website configuration...
                    </div>
                ) : (
                    <>
                        {/* TAB 1: ANNOUNCEMENTS */}
                        {tab === 'announcements' && (
                            <div className='grid md:grid-cols-2 gap-5'>
                                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                    <div className='flex items-center justify-between'>
                                        <div>
                                            <h3 className='text-sm font-bold text-white'>Top Navbar Promo Banner</h3>
                                            <p className='text-xs text-gray-400'>Shown above the main navigation bar with optional coupon code.</p>
                                        </div>
                                        <Switch
                                            checked={content.announcements.navbarBanner.enabled}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        navbarBanner: {
                                                            ...content.announcements.navbarBanner,
                                                            enabled: e.currentTarget.checked,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                    </div>
                                    <TextInput
                                        label='Banner Text'
                                        styles={inputStyles}
                                        value={content.announcements.navbarBanner.text}
                                        onChange={e =>
                                            setContent({
                                                ...content,
                                                announcements: {
                                                    ...content.announcements,
                                                    navbarBanner: {
                                                        ...content.announcements.navbarBanner,
                                                        text: e.currentTarget.value,
                                                    },
                                                },
                                            })
                                        }
                                    />
                                    <div className='grid grid-cols-2 gap-3'>
                                        <TextInput
                                            label='Coupon / Promo Code'
                                            styles={inputStyles}
                                            value={content.announcements.navbarBanner.couponCode}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        navbarBanner: {
                                                            ...content.announcements.navbarBanner,
                                                            couponCode: e.currentTarget.value,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                        <Select
                                            label='Background Color'
                                            styles={inputStyles}
                                            data={BANNER_COLOR_OPTIONS}
                                            value={content.announcements.navbarBanner.backgroundColor}
                                            onChange={val =>
                                                val &&
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        navbarBanner: {
                                                            ...content.announcements.navbarBanner,
                                                            backgroundColor: val as AnnouncementBanner['backgroundColor'],
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                    </div>
                                    <div className='grid grid-cols-2 gap-3'>
                                        <TextInput
                                            label='Link Label (Optional)'
                                            styles={inputStyles}
                                            value={content.announcements.navbarBanner.linkLabel || ''}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        navbarBanner: {
                                                            ...content.announcements.navbarBanner,
                                                            linkLabel: e.currentTarget.value || null,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                        <TextInput
                                            label='Link URL (Optional)'
                                            styles={inputStyles}
                                            value={content.announcements.navbarBanner.linkHref || ''}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        navbarBanner: {
                                                            ...content.announcements.navbarBanner,
                                                            linkHref: e.currentTarget.value || null,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                    </div>
                                </div>

                                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                    <div className='flex items-center justify-between'>
                                        <div>
                                            <h3 className='text-sm font-bold text-white'>Secondary Alert Strip</h3>
                                            <p className='text-xs text-gray-400'>Optional status or incident notice inside the top bar.</p>
                                        </div>
                                        <Switch
                                            checked={content.announcements.alertBar.enabled}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        alertBar: {
                                                            ...content.announcements.alertBar,
                                                            enabled: e.currentTarget.checked,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                    </div>
                                    <TextInput
                                        label='Alert Message'
                                        styles={inputStyles}
                                        value={content.announcements.alertBar.text}
                                        onChange={e =>
                                            setContent({
                                                ...content,
                                                announcements: {
                                                    ...content.announcements,
                                                    alertBar: {
                                                        ...content.announcements.alertBar,
                                                        text: e.currentTarget.value,
                                                    },
                                                },
                                            })
                                        }
                                    />
                                    <Select
                                        label='Alert Color'
                                        styles={inputStyles}
                                        data={BANNER_COLOR_OPTIONS}
                                        value={content.announcements.alertBar.backgroundColor}
                                        onChange={val =>
                                            val &&
                                            setContent({
                                                ...content,
                                                announcements: {
                                                    ...content.announcements,
                                                    alertBar: {
                                                        ...content.announcements.alertBar,
                                                        backgroundColor: val as AnnouncementBanner['backgroundColor'],
                                                    },
                                                },
                                            })
                                        }
                                    />
                                    <div className='grid grid-cols-2 gap-3'>
                                        <TextInput
                                            label='Link Label (Optional)'
                                            styles={inputStyles}
                                            value={content.announcements.alertBar.linkLabel || ''}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        alertBar: {
                                                            ...content.announcements.alertBar,
                                                            linkLabel: e.currentTarget.value || null,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                        <TextInput
                                            label='Link URL (Optional)'
                                            styles={inputStyles}
                                            value={content.announcements.alertBar.linkHref || ''}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    announcements: {
                                                        ...content.announcements,
                                                        alertBar: {
                                                            ...content.announcements.alertBar,
                                                            linkHref: e.currentTarget.value || null,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 2: PRICING & BOLTS */}
                        {tab === 'pricing' && (
                            <div className='space-y-6'>
                                {/* Base Free Plans */}
                                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                    <h3 className='text-sm font-bold text-white'>Base Free Plans</h3>
                                    <div className='grid md:grid-cols-2 gap-4'>
                                        {content.pricing.basePlans.map((plan, idx) => (
                                            <div key={plan.id} className='p-4 rounded-xl bg-black/40 border border-white/10 space-y-3'>
                                                <div className='flex items-center justify-between'>
                                                    <span className='text-xs font-mono uppercase text-blue-400 font-bold'>{plan.id}</span>
                                                    <Switch
                                                        size='xs'
                                                        label='Enabled'
                                                        checked={plan.enabled}
                                                        onChange={e => {
                                                            const next = [...content.pricing.basePlans]
                                                            next[idx] = { ...plan, enabled: e.currentTarget.checked }
                                                            setContent({ ...content, pricing: { ...content.pricing, basePlans: next } })
                                                        }}
                                                    />
                                                </div>
                                                <TextInput
                                                    label='Tab Label'
                                                    styles={inputStyles}
                                                    value={plan.label}
                                                    onChange={e => {
                                                        const next = [...content.pricing.basePlans]
                                                        next[idx] = { ...plan, label: e.currentTarget.value }
                                                        setContent({ ...content, pricing: { ...content.pricing, basePlans: next } })
                                                    }}
                                                />
                                                <div className='grid grid-cols-3 gap-2'>
                                                    <NumberInput
                                                        label='RAM (GB)'
                                                        styles={inputStyles}
                                                        value={plan.baseRamGb}
                                                        min={1}
                                                        onChange={val => {
                                                            const next = [...content.pricing.basePlans]
                                                            next[idx] = { ...plan, baseRamGb: Number(val || 1) }
                                                            setContent({ ...content, pricing: { ...content.pricing, basePlans: next } })
                                                        }}
                                                    />
                                                    <NumberInput
                                                        label={`CPU (${plan.baseCpuUnit})`}
                                                        styles={inputStyles}
                                                        value={plan.baseCpuValue}
                                                        min={0.5}
                                                        precision={1}
                                                        onChange={val => {
                                                            const next = [...content.pricing.basePlans]
                                                            next[idx] = { ...plan, baseCpuValue: Number(val || 1) }
                                                            setContent({ ...content, pricing: { ...content.pricing, basePlans: next } })
                                                        }}
                                                    />
                                                    <NumberInput
                                                        label='Disk (GB)'
                                                        styles={inputStyles}
                                                        value={plan.baseDiskGb}
                                                        min={1}
                                                        onChange={val => {
                                                            const next = [...content.pricing.basePlans]
                                                            next[idx] = { ...plan, baseDiskGb: Number(val || 1) }
                                                            setContent({ ...content, pricing: { ...content.pricing, basePlans: next } })
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Top-Up Packs */}
                                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                    <h3 className='text-sm font-bold text-white'>BOLTs Top-Up Packs</h3>
                                    <div className='grid md:grid-cols-3 gap-3'>
                                        {content.pricing.topupOffers.map((offer, idx) => (
                                            <div key={offer.id} className='p-4 rounded-xl bg-black/40 border border-white/10 space-y-2.5'>
                                                <div className='flex items-center justify-between'>
                                                    <span className='text-xs font-mono text-gray-400'>{offer.id}</span>
                                                    <div className='flex items-center gap-2'>
                                                        <Switch
                                                            size='xs'
                                                            label='Popular'
                                                            checked={Boolean(offer.popular)}
                                                            onChange={e => {
                                                                const next = [...content.pricing.topupOffers]
                                                                next[idx] = { ...offer, popular: e.currentTarget.checked }
                                                                setContent({ ...content, pricing: { ...content.pricing, topupOffers: next } })
                                                            }}
                                                        />
                                                        <Switch
                                                            size='xs'
                                                            checked={offer.enabled}
                                                            onChange={e => {
                                                                const next = [...content.pricing.topupOffers]
                                                                next[idx] = { ...offer, enabled: e.currentTarget.checked }
                                                                setContent({ ...content, pricing: { ...content.pricing, topupOffers: next } })
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <div className='grid grid-cols-2 gap-2'>
                                                    <TextInput
                                                        label='Price'
                                                        styles={inputStyles}
                                                        value={offer.priceLabel}
                                                        onChange={e => {
                                                            const next = [...content.pricing.topupOffers]
                                                            next[idx] = { ...offer, priceLabel: e.currentTarget.value }
                                                            setContent({ ...content, pricing: { ...content.pricing, topupOffers: next } })
                                                        }}
                                                    />
                                                    <NumberInput
                                                        label='BOLTs'
                                                        styles={inputStyles}
                                                        value={offer.bolts}
                                                        min={0}
                                                        onChange={val => {
                                                            const b = Number(val || 0)
                                                            const next = [...content.pricing.topupOffers]
                                                            next[idx] = {
                                                                ...offer,
                                                                bolts: b,
                                                                boltsLabel: `${b.toLocaleString('en-US')} BOLTs`,
                                                            }
                                                            setContent({ ...content, pricing: { ...content.pricing, topupOffers: next } })
                                                        }}
                                                    />
                                                </div>
                                                <TextInput
                                                    label='Bonus Label'
                                                    styles={inputStyles}
                                                    value={offer.bonusLabel}
                                                    onChange={e => {
                                                        const next = [...content.pricing.topupOffers]
                                                        next[idx] = { ...offer, bonusLabel: e.currentTarget.value }
                                                        setContent({ ...content, pricing: { ...content.pricing, topupOffers: next } })
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Add-on Resource Costs */}
                                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                    <h3 className='text-sm font-bold text-white'>Resource Store Add-On Rates (BOLTs)</h3>
                                    <div className='grid md:grid-cols-2 gap-3'>
                                        {content.pricing.resources.map((res, idx) => (
                                            <div key={res.id} className='p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col gap-2.5'>
                                                <div className='flex items-center justify-between'>
                                                    <span className='text-xs font-bold text-white'>{res.name} <span className='text-gray-500 font-mono'>({res.id})</span></span>
                                                    <Switch
                                                        size='xs'
                                                        checked={res.enabled}
                                                        onChange={e => {
                                                            const next = [...content.pricing.resources]
                                                            next[idx] = { ...res, enabled: e.currentTarget.checked }
                                                            setContent({ ...content, pricing: { ...content.pricing, resources: next } })
                                                        }}
                                                    />
                                                </div>
                                                <div className='grid grid-cols-3 gap-2'>
                                                    <TextInput
                                                        label='Name'
                                                        styles={inputStyles}
                                                        value={res.name}
                                                        onChange={e => {
                                                            const next = [...content.pricing.resources]
                                                            next[idx] = { ...res, name: e.currentTarget.value }
                                                            setContent({ ...content, pricing: { ...content.pricing, resources: next } })
                                                        }}
                                                    />
                                                    <TextInput
                                                        label='Unit'
                                                        styles={inputStyles}
                                                        value={res.unitLabel}
                                                        onChange={e => {
                                                            const next = [...content.pricing.resources]
                                                            next[idx] = { ...res, unitLabel: e.currentTarget.value }
                                                            setContent({ ...content, pricing: { ...content.pricing, resources: next } })
                                                        }}
                                                    />
                                                    <NumberInput
                                                        label='BOLTs Cost'
                                                        styles={inputStyles}
                                                        value={res.cost}
                                                        min={0}
                                                        onChange={val => {
                                                            const next = [...content.pricing.resources]
                                                            next[idx] = { ...res, cost: Number(val || 0) }
                                                            setContent({ ...content, pricing: { ...content.pricing, resources: next } })
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: LOCATIONS */}
                        {tab === 'locations' && (
                            <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                <div className='flex items-center justify-between'>
                                    <h3 className='text-sm font-bold text-white'>Deployable Regions & Stock Status</h3>
                                    <Button
                                        size='xs'
                                        onClick={addLocation}
                                        leftIcon={<PlusIcon className='w-3.5 h-3.5' />}
                                        className='bg-blue-600 hover:bg-blue-500 text-white'
                                    >
                                        Add Location
                                    </Button>
                                </div>
                                <div className='space-y-3'>
                                    {content.locations.map((loc, idx) => (
                                        <div key={loc.id} className='p-4 rounded-xl bg-black/40 border border-white/10 grid md:grid-cols-6 gap-3 items-end'>
                                            <TextInput
                                                label='City / Display Name'
                                                styles={inputStyles}
                                                value={loc.name}
                                                onChange={e => {
                                                    const next = [...content.locations]
                                                    next[idx] = { ...loc, name: e.currentTarget.value }
                                                    setContent({ ...content, locations: next })
                                                }}
                                            />
                                            <TextInput
                                                label='Country (2-letter)'
                                                styles={inputStyles}
                                                maxLength={2}
                                                value={loc.countryCode}
                                                onChange={e => {
                                                    const next = [...content.locations]
                                                    next[idx] = { ...loc, countryCode: e.currentTarget.value.toUpperCase() }
                                                    setContent({ ...content, locations: next })
                                                }}
                                            />
                                            <TextInput
                                                label='Region Subtitle'
                                                styles={inputStyles}
                                                value={loc.regionLabel}
                                                onChange={e => {
                                                    const next = [...content.locations]
                                                    next[idx] = { ...loc, regionLabel: e.currentTarget.value }
                                                    setContent({ ...content, locations: next })
                                                }}
                                            />
                                            <TextInput
                                                label='Group (EU / US)'
                                                styles={inputStyles}
                                                value={loc.regionGroup}
                                                onChange={e => {
                                                    const next = [...content.locations]
                                                    next[idx] = { ...loc, regionGroup: e.currentTarget.value }
                                                    setContent({ ...content, locations: next })
                                                }}
                                            />
                                            <Select
                                                label='Status'
                                                styles={inputStyles}
                                                data={LOCATION_STATUS_OPTIONS}
                                                value={loc.status}
                                                onChange={val => {
                                                    if (!val) return
                                                    const next = [...content.locations]
                                                    next[idx] = { ...loc, status: val as LocationItem['status'] }
                                                    setContent({ ...content, locations: next })
                                                }}
                                            />
                                            <div className='flex items-center justify-between gap-2 pb-1'>
                                                <Switch
                                                    size='xs'
                                                    label='In Stock'
                                                    checked={loc.inStock}
                                                    onChange={e => {
                                                        const next = [...content.locations]
                                                        next[idx] = { ...loc, inStock: e.currentTarget.checked }
                                                        setContent({ ...content, locations: next })
                                                    }}
                                                />
                                                <Switch
                                                    size='xs'
                                                    label='Show'
                                                    checked={loc.enabled}
                                                    onChange={e => {
                                                        const next = [...content.locations]
                                                        next[idx] = { ...loc, enabled: e.currentTarget.checked }
                                                        setContent({ ...content, locations: next })
                                                    }}
                                                />
                                                <button
                                                    type='button'
                                                    title='Remove location'
                                                    onClick={() => {
                                                        const next = content.locations.filter((_, i) => i !== idx)
                                                        if (next.length > 0) setContent({ ...content, locations: next })
                                                    }}
                                                    className='p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10'
                                                >
                                                    <TrashIcon className='w-4 h-4' />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* TAB 4: FAQS & SITE COPY */}
                        {tab === 'faqs' && (
                            <div className='space-y-6'>
                                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                    <div className='flex items-center justify-between'>
                                        <h3 className='text-sm font-bold text-white'>Frequently Asked Questions</h3>
                                        <Button
                                            size='xs'
                                            onClick={addFaq}
                                            leftIcon={<PlusIcon className='w-3.5 h-3.5' />}
                                            className='bg-blue-600 hover:bg-blue-500 text-white'
                                        >
                                            Add FAQ
                                        </Button>
                                    </div>
                                    <div className='space-y-3'>
                                        {content.faqs.map((faq, idx) => (
                                            <div key={faq.id} className='p-4 rounded-xl bg-black/40 border border-white/10 space-y-3'>
                                                <div className='flex items-center justify-between'>
                                                    <span className='text-xs font-mono text-gray-400'>#{idx + 1} · {faq.id}</span>
                                                    <div className='flex items-center gap-3'>
                                                        <Switch
                                                            size='xs'
                                                            label='Enabled'
                                                            checked={faq.enabled}
                                                            onChange={e => {
                                                                const next = [...content.faqs]
                                                                next[idx] = { ...faq, enabled: e.currentTarget.checked }
                                                                setContent({ ...content, faqs: next })
                                                            }}
                                                        />
                                                        <button
                                                            type='button'
                                                            onClick={() => setContent({ ...content, faqs: content.faqs.filter((_, i) => i !== idx) })}
                                                            className='p-1 rounded text-gray-400 hover:text-rose-400'
                                                        >
                                                            <TrashIcon className='w-4 h-4' />
                                                        </button>
                                                    </div>
                                                </div>
                                                <TextInput
                                                    label='Question'
                                                    styles={inputStyles}
                                                    value={faq.question}
                                                    onChange={e => {
                                                        const next = [...content.faqs]
                                                        next[idx] = { ...faq, question: e.currentTarget.value }
                                                        setContent({ ...content, faqs: next })
                                                    }}
                                                />
                                                <Textarea
                                                    label='Answer'
                                                    rows={2}
                                                    styles={inputStyles}
                                                    value={faq.answer}
                                                    onChange={e => {
                                                        const next = [...content.faqs]
                                                        next[idx] = { ...faq, answer: e.currentTarget.value }
                                                        setContent({ ...content, faqs: next })
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className='bg-neutral-900/80 border border-white/10 rounded-2xl p-5 space-y-4'>
                                    <h3 className='text-sm font-bold text-white'>Discord CTA & Footer Operational Status</h3>
                                    <div className='grid md:grid-cols-2 gap-3'>
                                        <TextInput
                                            label='CTA Title'
                                            styles={inputStyles}
                                            value={content.siteCopy.discordBanner.title}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    siteCopy: {
                                                        ...content.siteCopy,
                                                        discordBanner: {
                                                            ...content.siteCopy.discordBanner,
                                                            title: e.currentTarget.value,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                        <TextInput
                                            label='CTA Button Label'
                                            styles={inputStyles}
                                            value={content.siteCopy.discordBanner.ctaLabel}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    siteCopy: {
                                                        ...content.siteCopy,
                                                        discordBanner: {
                                                            ...content.siteCopy.discordBanner,
                                                            ctaLabel: e.currentTarget.value,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                        <TextInput
                                            label='CTA Subtitle'
                                            styles={inputStyles}
                                            value={content.siteCopy.discordBanner.subtitle}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    siteCopy: {
                                                        ...content.siteCopy,
                                                        discordBanner: {
                                                            ...content.siteCopy.discordBanner,
                                                            subtitle: e.currentTarget.value,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                        <TextInput
                                            label='Footer Status Text'
                                            styles={inputStyles}
                                            value={content.siteCopy.footerStatus.systemsOperationalText}
                                            onChange={e =>
                                                setContent({
                                                    ...content,
                                                    siteCopy: {
                                                        ...content.siteCopy,
                                                        footerStatus: {
                                                            ...content.siteCopy.footerStatus,
                                                            systemsOperationalText: e.currentTarget.value,
                                                        },
                                                    },
                                                })
                                            }
                                        />
                                    </div>
                                    <Switch
                                        label='All Systems Operational (green footer indicator)'
                                        checked={content.siteCopy.footerStatus.allOperational}
                                        onChange={e =>
                                            setContent({
                                                ...content,
                                                siteCopy: {
                                                    ...content.siteCopy,
                                                    footerStatus: {
                                                        ...content.siteCopy.footerStatus,
                                                        allOperational: e.currentTarget.checked,
                                                    },
                                                },
                                            })
                                        }
                                    />
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </PageContentBlock>
    )
}

export default AdminWebsiteContainer
