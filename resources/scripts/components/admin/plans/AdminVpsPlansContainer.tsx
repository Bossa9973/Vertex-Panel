import PageContentBlock from '@/components/elements/PageContentBlock'
import { Modal, LoadingOverlay } from '@mantine/core'
import { useState, useEffect } from 'react'
import http from '@/api/http'
import {
    PlusIcon,
    TrashIcon,
    PencilIcon,
    CpuChipIcon,
    CircleStackIcon,
    ServerIcon,
    CurrencyDollarIcon,
    InformationCircleIcon,
    ShieldCheckIcon,
    Squares2X2Icon,
} from '@heroicons/react/24/outline'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import useNotify from '@/util/useNotify'

interface VpsPlan {
    id: number
    name: string
    ram: number
    cpu: number
    disk: number
    price: number
    plan_type?: 'platform' | 'reseller' | 'both'
    description?: string
}

type TabType = 'platform' | 'reseller' | 'all'

const AdminVpsPlansContainer = () => {
    const notify = useNotify()
    const [plans, setPlans] = useState<VpsPlan[]>([])
    const [loading, setLoading] = useState(true)
    const [opened, setOpened] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [activeTab, setActiveTab] = useState<TabType>('platform')

    // Form fields
    const [editingId, setEditingId] = useState<number | null>(null)
    const [name, setName] = useState('')
    const [ram, setRam] = useState(2048)
    const [cpu, setCpu] = useState(2)
    const [disk, setDisk] = useState(40)
    const [price, setPrice] = useState(10.0)
    const [planType, setPlanType] = useState<'platform' | 'reseller' | 'both'>('platform')
    const [description, setDescription] = useState('')

    const fetchPlans = () => {
        setLoading(true)
        http.get('/api/admin/plans')
            .then(res => setPlans(res.data.plans || []))
            .catch(err => console.error(err))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        fetchPlans()
    }, [])

    const handleOpenCreate = () => {
        setEditingId(null)
        setName('')
        setRam(2048)
        setCpu(2)
        setDisk(40)
        setPrice(10.0)
        setPlanType(activeTab === 'reseller' ? 'reseller' : activeTab === 'all' ? 'both' : 'platform')
        setDescription('')
        setOpened(true)
    }

    const handleOpenEdit = (plan: VpsPlan) => {
        setEditingId(plan.id)
        setName(plan.name)
        setRam(plan.ram)
        setCpu(plan.cpu)
        setDisk(plan.disk)
        setPrice(plan.price)
        setPlanType(plan.plan_type || 'both')
        setDescription(plan.description || '')
        setOpened(true)
    }

    const handleSave = async () => {
        if (!name.trim()) {
            notify({ title: 'Validation Error', message: 'Please specify a plan name.', color: 'red' })
            return
        }
        setSubmitting(true)
        try {
            await http.post('/api/admin/plans', {
                id: editingId,
                name: name.trim(),
                ram: Number(ram),
                cpu: Number(cpu),
                disk: Number(disk),
                price: Number(price),
                plan_type: planType,
                description: description.trim(),
            })
            fetchPlans()
            setOpened(false)
        } catch (e: any) {
            notify({ title: 'Error', message: e.response?.data?.message || 'Failed to save VPS plan.', color: 'red' })
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async (id: number, planName: string) => {
        if (!confirm(`Are you sure you want to delete "${planName}"? This cannot be undone.`)) return
        try {
            await http.delete(`/api/admin/plans/${id}`)
            fetchPlans()
        } catch (e) {
            console.error(e)
            notify({ title: 'Error', message: 'Failed to delete VPS plan.', color: 'red' })
        }
    }

    // Filter calculations
    const platformPlans = plans.filter(p => !p.plan_type || p.plan_type === 'platform' || p.plan_type === 'both')
    const resellerPlans = plans.filter(p => p.plan_type === 'reseller' || p.plan_type === 'both')

    const displayedPlans = activeTab === 'platform'
        ? platformPlans
        : activeTab === 'reseller'
        ? resellerPlans
        : plans

    return (
        <PageContentBlock title='Admin > VPS Plans Management'>
            {/* Top header */}
            <div className='flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-gray-800 pb-5'>
                <div>
                    <h1 className='text-2xl md:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2'>
                        VPS Plans Management
                    </h1>
                    <p className='text-xs md:text-sm text-gray-400 mt-1 max-w-2xl'>
                        Configure hardware resource tiers and pricing. Keep platform client plans (billed in BOLTs) and reseller wholesale base plans (billed in USD) cleanly separated.
                    </p>
                </div>
                <button
                    onClick={handleOpenCreate}
                    className='px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs md:text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition active:scale-95 cursor-pointer self-start md:self-auto'
                >
                    <PlusIcon className='w-4 h-4' />
                    {activeTab === 'reseller' ? 'Create Reseller Base Plan' : activeTab === 'platform' ? 'Create Platform Plan' : 'Create New VPS Plan'}
                </button>
            </div>

            {/* Navigation Tabs */}
            <div className='flex flex-wrap items-center gap-2 mb-6 border-b border-gray-800 pb-3'>
                <button
                    onClick={() => setActiveTab('platform')}
                    className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                        activeTab === 'platform'
                            ? 'bg-amber-500/[0.15] text-amber-300 border border-amber-500/30 shadow-md shadow-amber-500/5'
                            : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                    }`}
                >
                    <BoltSvgIcon className='w-4 h-4 text-amber-400' />
                    Platform Plans (BOLTs)
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${activeTab === 'platform' ? 'bg-amber-500/20 text-amber-300' : 'bg-gray-800 text-gray-400'}`}>
                        {platformPlans.length}
                    </span>
                </button>

                <button
                    onClick={() => setActiveTab('reseller')}
                    className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                        activeTab === 'reseller'
                            ? 'bg-cyan-500/[0.15] text-cyan-300 border border-cyan-500/30 shadow-md shadow-cyan-500/5'
                            : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                    }`}
                >
                    <CurrencyDollarIcon className='w-4 h-4 text-cyan-400' />
                    Reseller Base Plans ($ USD)
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${activeTab === 'reseller' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-gray-800 text-gray-400'}`}>
                        {resellerPlans.length}
                    </span>
                </button>

                <button
                    onClick={() => setActiveTab('all')}
                    className={`px-4 py-2 rounded-xl text-xs md:text-sm font-bold flex items-center gap-2 transition cursor-pointer ${
                        activeTab === 'all'
                            ? 'bg-blue-500/[0.15] text-blue-300 border border-blue-500/30 shadow-md shadow-blue-500/5'
                            : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                    }`}
                >
                    <Squares2X2Icon className='w-4 h-4 text-blue-400' />
                    All Plans Catalog
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${activeTab === 'all' ? 'bg-blue-500/20 text-blue-300' : 'bg-gray-800 text-gray-400'}`}>
                        {plans.length}
                    </span>
                </button>
            </div>

            {/* Context Notice / Information Banner */}
            {activeTab === 'reseller' && (
                <div className='mb-6 p-4 rounded-2xl bg-cyan-950/20 border border-cyan-800/40 text-cyan-200 flex items-start gap-3 shadow-lg shadow-cyan-950/10'>
                    <InformationCircleIcon className='w-5 h-5 text-cyan-400 mt-0.5 flex-shrink-0' />
                    <div className='text-xs space-y-1'>
                        <div className='font-bold text-cyan-300 text-sm'>Reseller Wholesale Pricing & Catalog Isolation</div>
                        <p className='text-cyan-200/80 leading-relaxed'>
                            These plans populate the Reseller Hub and reseller storefronts. Resellers purchase or zero-cost broker these instances at the wholesale base price in <strong>USD ($)</strong> via cryptocurrency (NowPayments). Under the Zero-Cost model, reseller retail markup is automatically capped at <strong>+30% profit</strong> above your base cost.
                        </p>
                    </div>
                </div>
            )}

            {activeTab === 'platform' && (
                <div className='mb-6 p-4 rounded-2xl bg-amber-950/20 border border-amber-800/40 text-amber-200 flex items-start gap-3 shadow-lg shadow-amber-950/10'>
                    <InformationCircleIcon className='w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0' />
                    <div className='text-xs space-y-1'>
                        <div className='font-bold text-amber-300 text-sm'>Vertex Platform Client Plans</div>
                        <p className='text-amber-200/80 leading-relaxed'>
                            These plans are available for standard Vertex Panel clients to deploy, operate, and upgrade cloud VPS servers. All monthly recurring renewals and server upgrades are billed directly in <strong>BOLTs</strong> credits.
                        </p>
                    </div>
                </div>
            )}

            {loading ? (
                <div className='py-20 text-center'>
                    <div className='w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3' />
                    <span className='text-xs text-gray-400 font-medium'>Loading VPS plans...</span>
                </div>
            ) : displayedPlans.length === 0 ? (
                <div className='bg-[#141619] border border-gray-800 rounded-2xl p-12 text-center'>
                    <ServerIcon className='w-10 h-10 text-gray-600 mx-auto mb-3' />
                    <h3 className='text-base font-bold text-white mb-1'>No VPS Plans Found</h3>
                    <p className='text-xs text-gray-400 max-w-md mx-auto mb-4'>
                        {activeTab === 'reseller'
                            ? 'No wholesale plans configured for resellers yet. Create a reseller-specific or shared VPS plan.'
                            : activeTab === 'platform'
                            ? 'No plans configured for regular platform clients. Create a platform-specific or shared VPS plan.'
                            : 'No plans exist yet. Click the create button to add your first VPS plan.'}
                    </p>
                    <button
                        onClick={handleOpenCreate}
                        className='px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs inline-flex items-center gap-1.5 transition'
                    >
                        <PlusIcon className='w-4 h-4' /> Add Plan
                    </button>
                </div>
            ) : (
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
                    {displayedPlans.map(plan => {
                        const isResellerSpecific = plan.plan_type === 'reseller'
                        const isPlatformSpecific = plan.plan_type === 'platform'
                        const isBoth = !plan.plan_type || plan.plan_type === 'both'

                        const basePrice = plan.price ?? 0
                        const maxZeroCostRetail = basePrice * 1.3
                        const maxProfit = basePrice * 0.3

                        return (
                            <div
                                key={plan.id}
                                className='bg-[#141619] border border-gray-800 hover:border-gray-700/80 rounded-2xl p-6 shadow-xl flex flex-col justify-between relative transition duration-150'
                            >
                                <div>
                                    {/* Availability Badge */}
                                    <div className='flex items-center justify-between mb-3'>
                                        {isResellerSpecific ? (
                                            <span className='inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/[0.15] text-cyan-300 border border-cyan-500/30'>
                                                <CurrencyDollarIcon className='w-3 h-3 text-cyan-400' /> Reseller Only
                                            </span>
                                        ) : isPlatformSpecific ? (
                                            <span className='inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/[0.15] text-amber-300 border border-amber-500/30'>
                                                <BoltSvgIcon className='w-3 h-3 text-amber-400' /> Platform Only
                                            </span>
                                        ) : (
                                            <span className='inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/[0.15] text-emerald-300 border border-emerald-500/30'>
                                                <ShieldCheckIcon className='w-3 h-3 text-emerald-400' /> Shared (Platform + Reseller)
                                            </span>
                                        )}
                                        <span className='text-[10px] text-gray-500 font-mono'>#{plan.id}</span>
                                    </div>

                                    {/* Plan Name & Description */}
                                    <h3 className='text-lg font-bold text-white tracking-tight'>{plan.name}</h3>
                                    <p className='text-xs text-gray-400 mt-1 mb-4 line-clamp-2'>
                                        {plan.description || 'High-performance KVM virtual server instance.'}
                                    </p>

                                    {/* Hardware Specifications */}
                                    <div className='space-y-2 text-xs font-semibold text-gray-300 border-t border-gray-800/80 pt-3 pb-4'>
                                        <div className='flex items-center justify-between'>
                                            <span className='text-gray-400 flex items-center gap-1.5'>
                                                <CpuChipIcon className='w-4 h-4 text-blue-400' /> Compute:
                                            </span>
                                            <span className='text-white font-bold'>{plan.cpu} vCPU Core{plan.cpu > 1 ? 's' : ''}</span>
                                        </div>
                                        <div className='flex items-center justify-between'>
                                            <span className='text-gray-400 flex items-center gap-1.5'>
                                                <ServerIcon className='w-4 h-4 text-emerald-400' /> Memory:
                                            </span>
                                            <span className='text-white font-bold'>
                                                {plan.ram >= 1024 ? `${(plan.ram / 1024).toFixed(0)} GB` : `${plan.ram} MB`} RAM
                                            </span>
                                        </div>
                                        <div className='flex items-center justify-between'>
                                            <span className='text-gray-400 flex items-center gap-1.5'>
                                                <CircleStackIcon className='w-4 h-4 text-indigo-400' /> Storage:
                                            </span>
                                            <span className='text-white font-bold'>{plan.disk} GB NVMe SSD</span>
                                        </div>
                                    </div>

                                    {/* Price Card Section */}
                                    <div className='border-t border-gray-800/80 pt-4'>
                                        {activeTab === 'reseller' || isResellerSpecific ? (
                                            <div className='space-y-2'>
                                                <div className='flex items-baseline justify-between'>
                                                    <span className='text-xs font-medium text-gray-400'>Wholesale Base:</span>
                                                    <span className='text-xl font-extrabold text-cyan-400 flex items-center gap-1'>
                                                        <CurrencyDollarIcon className='w-4 h-4 text-cyan-400' />
                                                        {basePrice.toFixed(2)}
                                                        <span className='text-xs text-gray-400 font-normal'>USD/mo</span>
                                                    </span>
                                                </div>
                                                <div className='p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-800/30 text-[11px] space-y-1 text-cyan-200'>
                                                    <div className='flex justify-between'>
                                                        <span className='text-gray-400'>Max Reseller Retail:</span>
                                                        <span className='font-bold text-white'>${maxZeroCostRetail.toFixed(2)} USD</span>
                                                    </div>
                                                    <div className='flex justify-between text-emerald-400 font-medium'>
                                                        <span>Max Profit Cap (+30%):</span>
                                                        <span>+${maxProfit.toFixed(2)} USD</span>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : activeTab === 'platform' || isPlatformSpecific ? (
                                            <div className='space-y-2'>
                                                <div className='flex items-baseline justify-between'>
                                                    <span className='text-xs font-medium text-gray-400'>Client Price:</span>
                                                    <span className='text-xl font-extrabold text-amber-400 flex items-center gap-1'>
                                                        <BoltSvgIcon className='w-4 h-4 text-amber-400' />
                                                        {basePrice.toFixed(2)}
                                                        <span className='text-xs text-gray-400 font-normal'>BOLTs/mo</span>
                                                    </span>
                                                </div>
                                                <div className='p-2 rounded-xl bg-gray-800/40 text-[11px] text-gray-400 text-center'>
                                                    Auto-billed from user BOLT balance
                                                </div>
                                            </div>
                                        ) : (
                                            /* Shared All Plans View */
                                            <div className='space-y-2'>
                                                <div className='flex items-baseline justify-between'>
                                                    <span className='text-xs font-medium text-gray-400'>Base Cost:</span>
                                                    <span className='text-xl font-extrabold text-white'>
                                                        {basePrice.toFixed(2)}
                                                        <span className='text-xs text-gray-400 font-normal ml-1'>
                                                            {isBoth ? 'BOLTs / USD' : isResellerSpecific ? 'USD' : 'BOLTs'}
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Action Buttons */}
                                <div className='flex items-center gap-2 mt-6 pt-4 border-t border-gray-800'>
                                    <button
                                        onClick={() => handleOpenEdit(plan)}
                                        className='flex-1 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95'
                                    >
                                        <PencilIcon className='w-3.5 h-3.5' /> Edit Plan
                                    </button>
                                    <button
                                        onClick={() => handleDelete(plan.id, plan.name)}
                                        className='p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition cursor-pointer active:scale-95'
                                        title='Delete Plan'
                                    >
                                        <TrashIcon className='w-4 h-4' />
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Create & Edit Modal */}
            <Modal
                opened={opened}
                onClose={() => setOpened(false)}
                title={<div className='font-bold text-lg text-white'>{editingId ? 'Edit VPS Plan' : 'Create New VPS Plan'}</div>}
                centered
                size='lg'
                styles={{
                    modal: { backgroundColor: '#141619', color: '#fff', border: '1px solid #2a2d34', borderRadius: '16px' },
                    header: { backgroundColor: '#141619', color: '#fff', borderBottom: '1px solid #2a2d34' },
                    close: { color: '#9ca3af', '&:hover': { backgroundColor: '#1c1e22', color: '#fff' } },
                }}
            >
                <div className='relative pt-1 space-y-4'>
                    <LoadingOverlay visible={submitting} radius='md' />

                    {/* Target Availability Selector */}
                    <div>
                        <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-2'>
                            Plan Target / Audience
                        </label>
                        <div className='grid grid-cols-3 gap-2'>
                            <button
                                type='button'
                                onClick={() => setPlanType('platform')}
                                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                    planType === 'platform'
                                        ? 'bg-amber-500/[0.15] border-amber-500/50 text-white'
                                        : 'bg-[#1c1e22] border-gray-800 text-gray-400 hover:text-white'
                                }`}
                            >
                                <div className='flex items-center gap-1.5 font-bold text-xs text-amber-400'>
                                    <BoltSvgIcon className='w-3.5 h-3.5' /> Platform Only
                                </div>
                                <p className='text-[10px] text-gray-400 mt-0.5 leading-tight'>Regular clients (BOLTs)</p>
                            </button>

                            <button
                                type='button'
                                onClick={() => setPlanType('reseller')}
                                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                    planType === 'reseller'
                                        ? 'bg-cyan-500/[0.15] border-cyan-500/50 text-white'
                                        : 'bg-[#1c1e22] border-gray-800 text-gray-400 hover:text-white'
                                }`}
                            >
                                <div className='flex items-center gap-1.5 font-bold text-xs text-cyan-400'>
                                    <CurrencyDollarIcon className='w-3.5 h-3.5' /> Reseller Only
                                </div>
                                <p className='text-[10px] text-gray-400 mt-0.5 leading-tight'>Wholesale catalog ($ USD)</p>
                            </button>

                            <button
                                type='button'
                                onClick={() => setPlanType('both')}
                                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                    planType === 'both'
                                        ? 'bg-emerald-500/[0.15] border-emerald-500/50 text-white'
                                        : 'bg-[#1c1e22] border-gray-800 text-gray-400 hover:text-white'
                                }`}
                            >
                                <div className='flex items-center gap-1.5 font-bold text-xs text-emerald-400'>
                                    <ShieldCheckIcon className='w-3.5 h-3.5' /> Shared
                                </div>
                                <p className='text-[10px] text-gray-400 mt-0.5 leading-tight'>Both Platform & Resellers</p>
                            </button>
                        </div>
                    </div>

                    {/* Plan Name */}
                    <div>
                        <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1'>Plan Name</label>
                        <input
                            type='text'
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className='w-full px-3 py-2 rounded-xl border border-gray-800 bg-[#1c1e22] text-white text-sm font-medium focus:outline-none focus:border-blue-500'
                            placeholder='e.g. KVM Starter, Ryzen Dedicated, etc.'
                        />
                    </div>

                    {/* Hardware Specifications */}
                    <div className='grid grid-cols-3 gap-3'>
                        <div>
                            <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1'>vCPU Cores</label>
                            <input
                                type='number'
                                min='1'
                                value={cpu}
                                onChange={e => setCpu(Math.max(1, Number(e.target.value)))}
                                className='w-full px-3 py-2 rounded-xl border border-gray-800 bg-[#1c1e22] text-white text-sm font-medium focus:outline-none focus:border-blue-500'
                            />
                        </div>
                        <div>
                            <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1'>RAM (MB)</label>
                            <input
                                type='number'
                                step='512'
                                min='512'
                                value={ram}
                                onChange={e => setRam(Math.max(128, Number(e.target.value)))}
                                className='w-full px-3 py-2 rounded-xl border border-gray-800 bg-[#1c1e22] text-white text-sm font-medium focus:outline-none focus:border-blue-500'
                            />
                            <div className='text-[10px] text-gray-400 mt-1'>
                                = {(ram / 1024).toFixed(1)} GB RAM
                            </div>
                        </div>
                        <div>
                            <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1'>NVMe Disk (GB)</label>
                            <input
                                type='number'
                                min='5'
                                value={disk}
                                onChange={e => setDisk(Math.max(1, Number(e.target.value)))}
                                className='w-full px-3 py-2 rounded-xl border border-gray-800 bg-[#1c1e22] text-white text-sm font-medium focus:outline-none focus:border-blue-500'
                            />
                        </div>
                    </div>

                    {/* Quick RAM presets */}
                    <div className='flex items-center gap-1.5 flex-wrap'>
                        <span className='text-[10px] text-gray-500 font-bold uppercase mr-1'>RAM Presets:</span>
                        {[
                            { label: '1 GB', mb: 1024 },
                            { label: '2 GB', mb: 2048 },
                            { label: '4 GB', mb: 4096 },
                            { label: '8 GB', mb: 8192 },
                            { label: '16 GB', mb: 16384 },
                            { label: '32 GB', mb: 32768 },
                        ].map(preset => (
                            <button
                                key={preset.mb}
                                type='button'
                                onClick={() => setRam(preset.mb)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                                    ram === preset.mb
                                        ? 'bg-blue-600 border-blue-500 text-white'
                                        : 'bg-gray-800 border-gray-700 text-gray-300 hover:border-gray-600'
                                }`}
                            >
                                {preset.label}
                            </button>
                        ))}
                    </div>

                    {/* Price Input & Dynamic Calculation */}
                    <div>
                        <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1'>
                            {planType === 'reseller'
                                ? 'Base Wholesale Price ($ USD / month)'
                                : planType === 'platform'
                                ? 'Monthly Price (BOLTs / month)'
                                : 'Base Price (BOLTs on Platform / USD for Resellers)'}
                        </label>
                        <input
                            type='number'
                            step='0.01'
                            min='0'
                            value={price}
                            onChange={e => setPrice(Math.max(0, Number(e.target.value)))}
                            className='w-full px-3 py-2 rounded-xl border border-gray-800 bg-[#1c1e22] text-white text-sm font-medium focus:outline-none focus:border-blue-500'
                        />
                    </div>

                    {/* Live Reseller 30% Profit Preview */}
                    {(planType === 'reseller' || planType === 'both') && (
                        <div className='p-3 rounded-xl bg-cyan-950/30 border border-cyan-800/40 text-xs space-y-1.5 text-cyan-200'>
                            <div className='font-bold text-cyan-300 flex items-center justify-between'>
                                <span>Zero-Cost Wholesale Calculation:</span>
                                <span className='text-[10px] font-normal text-cyan-400'>Max 30% Margin Cap</span>
                            </div>
                            <div className='flex justify-between text-gray-300 text-xs'>
                                <span>Vertex Base Wholesale Cost:</span>
                                <span className='font-bold text-white'>${(price || 0).toFixed(2)} USD</span>
                            </div>
                            <div className='flex justify-between text-gray-300 text-xs'>
                                <span>Maximum Reseller Retail Price:</span>
                                <span className='font-bold text-white'>${((price || 0) * 1.3).toFixed(2)} USD</span>
                            </div>
                            <div className='flex justify-between text-emerald-400 font-semibold text-xs border-t border-cyan-800/30 pt-1'>
                                <span>Max Reseller Profit Margin:</span>
                                <span>+${((price || 0) * 0.3).toFixed(2)} USD (+30%)</span>
                            </div>
                        </div>
                    )}

                    {/* Description */}
                    <div>
                        <label className='block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1'>Description</label>
                        <input
                            type='text'
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            className='w-full px-3 py-2 rounded-xl border border-gray-800 bg-[#1c1e22] text-white text-sm font-medium focus:outline-none focus:border-blue-500'
                            placeholder='Short summary for this hardware tier'
                        />
                    </div>

                    <div className='flex items-center gap-3 pt-2'>
                        <button
                            type='button'
                            onClick={() => setOpened(false)}
                            className='flex-1 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 font-bold text-xs transition cursor-pointer'
                        >
                            Cancel
                        </button>
                        <button
                            type='button'
                            onClick={handleSave}
                            disabled={submitting}
                            className='flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/25 transition cursor-pointer active:scale-95 disabled:opacity-50'
                        >
                            {submitting ? 'Saving...' : editingId ? 'Update Plan' : 'Create Plan'}
                        </button>
                    </div>
                </div>
            </Modal>
        </PageContentBlock>
    )
}

export default AdminVpsPlansContainer
