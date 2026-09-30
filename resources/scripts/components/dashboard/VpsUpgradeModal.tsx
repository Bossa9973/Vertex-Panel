import { useStoreActions, useStoreState } from '@/state'
import { Modal, LoadingOverlay } from '@mantine/core'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import http from '@/api/http'
import NumberFlow from '@number-flow/react'
import {
    CpuChipIcon,
    CircleStackIcon,
    ServerIcon,
    CheckCircleIcon,
    SparklesIcon,
    ArrowPathIcon,
    XMarkIcon,
    ExclamationTriangleIcon,
    ShieldCheckIcon,
    RocketLaunchIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
} from '@heroicons/react/24/outline'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import { Sparkles as SparklesComp } from '@/components/ui/sparkles'
import { VerticalCutReveal } from '@/components/ui/vertical-cut-reveal'
import { cn } from '@/lib/utils'

export interface UpgradePlanOption {
    id: number
    name: string
    cpu: number
    ram: number
    disk: number
    price: number
    upgrade_cost: number
    description: string
    diff: { cpu: number; ram: number; disk: number }
}

export interface CurrentServerSpecs { cpu: number; ram: number; disk: number }

export interface UpgradeOptionsResponse {
    server: {
        id: number | string
        internal_id: number
        uuid: string
        uuid_short: string
        name: string
        hostname: string
        plan_tier: string
        current_price: number
        current_specs: CurrentServerSpecs
        current_plan?: { id: number; name: string; price: number; cpu: number; ram: number; disk: number } | null
    }
    user_credits: number
    upgrade_plans: UpgradePlanOption[]
}

interface Props {
    serverId: number | string
    serverName?: string
    opened: boolean
    onClose: () => void
    onSuccess: () => void
}

const stepVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 35 : -35, opacity: 0, scale: 0.98 }),
    center: { x: 0, opacity: 1, scale: 1, transition: { duration: 0.38, ease: [0.16, 1, 0.3, 1] } },
    exit: (dir: number) => ({ x: dir > 0 ? -35 : 35, opacity: 0, scale: 0.98, transition: { duration: 0.22, ease: [0.7, 0, 0.84, 0] } }),
}

const PLANS_PER_PAGE = 3
const STEP_TITLES = [{ num: 1, label: '1. Select Plan' }, { num: 2, label: '2. Review Specs' }, { num: 3, label: '3. Confirm' }]

const StepPillSwitch = ({ step, onSelectStep, selectedPlan }: { step: number; onSelectStep: (s: number) => void; selectedPlan: UpgradePlanOption | null }) => (
    <div className='flex justify-center my-3'>
        <div className='relative z-10 mx-auto flex w-fit rounded-full bg-neutral-900/90 border border-gray-700/80 p-1 backdrop-blur-md'>
            {STEP_TITLES.map(s => {
                const isActive = step === s.num
                const isAccessible = s.num <= step || (s.num === step + 1 && !!selectedPlan)
                return (
                    <button key={s.num} type='button' disabled={!isAccessible} onClick={() => isAccessible && onSelectStep(s.num)}
                        className={cn('relative z-10 w-fit h-9 rounded-full sm:px-5 px-3 py-1 text-xs font-medium transition-all duration-200 flex items-center gap-1.5', isActive ? 'text-white font-bold cursor-pointer' : isAccessible ? 'text-gray-400 hover:text-gray-200 cursor-pointer' : 'text-gray-600 cursor-not-allowed')}>
                        {isActive && <motion.span layoutId='upgradeStepSwitch' className='absolute top-0 left-0 h-9 w-full rounded-full border-2 shadow-sm shadow-blue-600 border-blue-500 bg-gradient-to-t from-blue-600 to-blue-500' transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }} />}
                        <span className='relative flex items-center gap-1.5'>{s.label}</span>
                    </button>
                )
            })}
        </div>
    </div>
)

export const VpsUpgradeModal: React.FC<Props> = ({ serverId, opened, onClose, onSuccess }) => {
    const navigate = useNavigate()
    const user = useStoreState(state => state.user.data)
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)

    const [step, setStep] = useState<number>(1)
    const [dir, setDir] = useState<number>(1)
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [upgradeData, setUpgradeData] = useState<UpgradeOptionsResponse | null>(null)
    const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null)
    const [upgradeComplete, setUpgradeComplete] = useState(false)
    const [successMessage, setSuccessMessage] = useState<string>('')
    const [planPage, setPlanPage] = useState(1)
    const [planPageDir, setPlanPageDir] = useState(1)

    const userCredits = typeof user?.credits === 'number' ? user.credits : (upgradeData?.user_credits ?? 0)

    useEffect(() => {
        if (!opened || !serverId) return
        setLoading(true); setError(null); setStep(1); setDir(1); setPlanPage(1); setPlanPageDir(1); setSelectedPlanId(null); setUpgradeComplete(false)
        http.get<UpgradeOptionsResponse>(`/api/client/servers/${serverId}/upgrade-options`)
            .then(res => { setUpgradeData(res.data); if (res.data.upgrade_plans.length > 0) setSelectedPlanId(res.data.upgrade_plans[0].id) })
            .catch(err => setError(err.response?.data?.message || err.message || 'Failed to load upgrade options.'))
            .finally(() => setLoading(false))
    }, [opened, serverId])

    const selectedPlan = upgradeData?.upgrade_plans.find(p => p.id === selectedPlanId) || null
    const isFreeTier = upgradeData?.server.plan_tier !== 'paid'
    const upgradeCost = selectedPlan ? selectedPlan.upgrade_cost : 0
    const hasEnoughBolts = userCredits >= upgradeCost
    const boltsShortfall = Math.max(0, upgradeCost - userCredits)
    const totalPlans = upgradeData?.upgrade_plans.length ?? 0
    const totalPages = Math.ceil(totalPlans / PLANS_PER_PAGE)
    const pagedPlans = upgradeData?.upgrade_plans.slice((planPage - 1) * PLANS_PER_PAGE, planPage * PLANS_PER_PAGE) ?? []

    const goToStep = (t: number) => { if (t < 1 || t > 3 || (t > step && !selectedPlan)) return; setDir(t > step ? 1 : -1); setStep(t); setError(null) }

    const handleExecuteUpgrade = async () => {
        if (!selectedPlanId || !serverId || !hasEnoughBolts) { if (!hasEnoughBolts) setError(`Insufficient BOLTs. Need ${boltsShortfall.toFixed(2)} more.`); return }
        setSubmitting(true); setError(null)
        const targetId = upgradeData?.server.internal_id || upgradeData?.server.id || serverId
        try {
            const res = await http.post(`/api/client/servers/${targetId}/upgrade`, { plan_id: selectedPlanId })
            if (res.data.remaining_bolts !== undefined) updateCredits(res.data.remaining_bolts)
            setSuccessMessage(res.data.message || 'Server successfully upgraded!')
            setUpgradeComplete(true)
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || 'Failed to complete upgrade.')
        } finally { setSubmitting(false) }
    }

    return (
        <Modal opened={opened} onClose={() => { if (!submitting) { if (upgradeComplete) onSuccess(); onClose() } }} withCloseButton={false} centered size='xl' padding={0} radius={24}
            styles={{ modal: { backgroundColor: '#000000', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0px 0px 80px 0px rgba(9,0,255,0.3)', overflow: 'hidden' }, inner: { overflow: 'hidden', padding: 0 }, body: { overflow: 'hidden', padding: 0 }, overlay: { backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(16px)' } }}>
            <div className='relative bg-black min-h-[600px] overflow-hidden text-white rounded-[24px]'>
                <style>{'.upgrade-scrollbar::-webkit-scrollbar{width:6px}.upgrade-scrollbar::-webkit-scrollbar-track{background:rgba(0,0,0,0.25);border-radius:9999px}.upgrade-scrollbar::-webkit-scrollbar-thumb{background:rgba(59,130,246,0.4);border-radius:9999px;border:1px solid rgba(255,255,255,0.1)}.upgrade-scrollbar::-webkit-scrollbar-thumb:hover{background:rgba(59,130,246,0.75)}'}</style>
                {/* Sparkles */}
                <div className='absolute top-0 left-0 right-0 h-96 w-full overflow-hidden [mask-image:radial-gradient(50%_50%,white,transparent)] pointer-events-none z-0'>
                    <SparklesComp id='vps-upgrade-sparkles' density={1800} direction='bottom' speed={1} color='#FFFFFF' className='absolute inset-x-0 bottom-0 h-full w-full [mask-image:radial-gradient(50%_50%,white,transparent_85%)]' />
                </div>
                {/* Blue ring glow */}
                <div className='absolute left-0 top-[-114px] w-full h-full flex flex-col items-start justify-start overflow-hidden p-0 z-0 pointer-events-none'>
                    <div className='framer-1i5axl2 w-full'>
                        <div className='absolute left-[-568px] right-[-568px] top-0 h-[2053px] flex-none rounded-full' style={{ border: '200px solid #3131f5', filter: 'blur(92px)', WebkitFilter: 'blur(92px)', opacity: 0.25 }} />
                        <div className='absolute left-[-568px] right-[-568px] top-0 h-[2053px] flex-none rounded-full' style={{ border: '200px solid #3131f5', filter: 'blur(92px)', WebkitFilter: 'blur(92px)', opacity: 0.25 }} />
                    </div>
                </div>
                <div className='absolute top-0 left-[10%] right-[10%] w-[80%] h-full z-0 pointer-events-none' style={{ backgroundImage: 'radial-gradient(circle at center, #206ce8 0%, transparent 70%)', opacity: 0.5, mixBlendMode: 'multiply' }} />
                <LoadingOverlay visible={loading} overlayBlur={2} />

                <div className='relative z-10 px-5 pt-3 pb-6 sm:px-7 sm:pt-4 sm:pb-6 flex flex-col min-h-[600px]'>
                    {/* Header */}
                    <div>
                        <div className='flex items-center justify-between mb-1'>
                            <div className='hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-900/90 border border-neutral-700/80 text-xs font-mono font-medium'>
                                <BoltSvgIcon className='w-3.5 h-3.5 text-amber-400' />
                                <span className='text-gray-300'>Balance:</span>
                                <span className='text-amber-400 font-bold'><NumberFlow value={userCredits} format={{ minimumFractionDigits: 0, maximumFractionDigits: 2 }} /> BOLTs</span>
                            </div>
                            <button type='button' onClick={() => { if (!submitting) { if (upgradeComplete) onSuccess(); onClose() } }} className='group w-8 h-8 rounded-full bg-neutral-900/60 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-700 text-gray-400 hover:text-white backdrop-blur-md shadow-md transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-95 ml-auto' aria-label='Close modal'>
                                <XMarkIcon className='w-4 h-4 text-gray-300 group-hover:text-white transition-transform duration-200 group-hover:rotate-90' />
                            </button>
                        </div>
                        {!upgradeComplete && (
                            <>
                                <div className='text-center max-w-xl mx-auto mt-0 mb-2 space-y-1'>
                                    <h2 className='text-2xl sm:text-3xl font-medium text-white flex justify-center'>
                                        <VerticalCutReveal splitBy='words' staggerDuration={0.12} staggerFrom='first' reverse={true} containerClassName='justify-center gap-1.5' transition={{ type: 'spring', stiffness: 250, damping: 40, delay: 0 }}>Upgrade VPS Plan</VerticalCutReveal>
                                    </h2>
                                    <p className='text-xs text-gray-300 font-normal'>Scale up vCPU, RAM, and storage — changes apply immediately with an automated safe reboot.{upgradeData && <span className='ml-1 text-gray-400'>({upgradeData.server.name})</span>}</p>
                                </div>
                                <StepPillSwitch step={step} onSelectStep={goToStep} selectedPlan={selectedPlan} />
                            </>
                        )}
                    </div>

                    {/* Error */}
                    <AnimatePresence>
                        {error && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className='mx-auto my-2 p-3 max-w-lg w-full bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 font-semibold flex items-center justify-between gap-3'>
                                <div className='flex items-center gap-2'><ExclamationTriangleIcon className='w-4 h-4 shrink-0' /><span>{error}</span></div>
                                <button type='button' onClick={() => setError(null)} className='text-rose-400 hover:text-rose-200 shrink-0 cursor-pointer'><XMarkIcon className='w-4 h-4' /></button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Content */}
                    <div className='relative flex-1 flex flex-col justify-between mt-2'>
                        {upgradeComplete ? (
                            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className='flex flex-col items-center justify-center text-center space-y-5 py-10 my-auto'>
                                <div className='relative'>
                                    <div className='w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 shadow-[0_0_50px_rgba(16,185,129,0.4)]'><CheckCircleIcon className='w-12 h-12' /></div>
                                    <div className='absolute -inset-1 rounded-full border border-emerald-400/40 animate-ping opacity-30 pointer-events-none' />
                                </div>
                                <div className='space-y-2 max-w-md'>
                                    <h3 className='text-2xl font-extrabold text-white tracking-tight'>VPS Upgrade Completed!</h3>
                                    <p className='text-sm text-gray-300 leading-relaxed'>{successMessage}</p>
                                </div>
                                <div className='p-4 rounded-2xl bg-neutral-900/80 border border-neutral-700/80 max-w-md w-full space-y-2 text-xs text-left'>
                                    <div className='flex items-center justify-between text-gray-300'><span className='text-gray-400'>New Plan</span><span className='font-bold text-white'>{selectedPlan?.name}</span></div>
                                    <div className='flex items-center justify-between text-gray-300'><span className='text-gray-400'>Allocated Specs</span><span className='font-mono font-semibold text-emerald-400'>{selectedPlan?.cpu} vCPU · {((selectedPlan?.ram ?? 0) / 1024).toFixed(0)} GB RAM · {selectedPlan?.disk} GB SSD</span></div>
                                    <div className='flex items-center justify-between text-gray-300 border-t border-neutral-800 pt-2'><span className='text-gray-400'>Reboot</span><span className='text-blue-400 font-semibold flex items-center gap-1'><ArrowPathIcon className='w-3.5 h-3.5 animate-spin' /> Restarting in background</span></div>
                                </div>
                                <button type='button' onClick={() => { onSuccess(); onClose() }} className='px-8 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-sm shadow-xl shadow-blue-900/50 border border-blue-400 cursor-pointer active:scale-95 transition-all'>
                                    Done &amp; Refresh Overview
                                </button>
                            </motion.div>
                        ) : upgradeData ? (
                            <AnimatePresence mode='wait' custom={dir}>
                                {step === 1 && (
                                    <motion.div key='step-1' custom={dir} variants={stepVariants} initial='enter' animate='center' exit='exit' className='space-y-4'>
                                        {/* Current plan row */}
                                        <div className='p-3.5 rounded-2xl bg-neutral-900/70 border border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3'>
                                            <div>
                                                <div className='flex items-center gap-2 mb-1'>
                                                    <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>Current Plan</span>
                                                    <span className={cn('text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border', isFreeTier ? 'bg-blue-500/10 text-blue-300 border-blue-500/30' : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30')}>{isFreeTier ? 'FREE' : 'PAID'}</span>
                                                </div>
                                                <div className='font-bold text-sm text-white'>{upgradeData.server.current_plan?.name || (isFreeTier ? 'Free Tier VPS' : 'Custom Plan')}</div>
                                            </div>
                                            <div className='flex items-center gap-2 text-xs font-mono text-gray-300'>
                                                {([{ icon: <CpuChipIcon className='w-3.5 h-3.5 text-blue-400' />, v: String(upgradeData.server.current_specs.cpu) + ' vCPU' }, { icon: <ServerIcon className='w-3.5 h-3.5 text-indigo-400' />, v: (upgradeData.server.current_specs.ram / 1024).toFixed(0) + ' GB' }, { icon: <CircleStackIcon className='w-3.5 h-3.5 text-purple-400' />, v: String(upgradeData.server.current_specs.disk) + ' GB' }] as Array<{icon: React.ReactNode; v: string}>).map((row, i) => (
                                                    <div key={i} className='flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-lg border border-neutral-800'>{row.icon}<span>{row.v}</span></div>
                                                ))}
                                            </div>
                                        </div>
                                        {/* Header + pagination */}
                                        <div className='flex items-center justify-between px-0.5'>
                                            <span className='text-xs font-bold uppercase tracking-wider text-gray-400'>Available Upgrades ({totalPlans})</span>
                                            {totalPages > 1 && (
                                                <div className='flex items-center gap-1.5'>
                                                    <button type='button' disabled={planPage <= 1} onClick={() => { setPlanPageDir(-1); setPlanPage(p => p - 1) }} className='w-6 h-6 rounded-lg border border-neutral-700 bg-neutral-900 flex items-center justify-center text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition'><ChevronLeftIcon className='w-3.5 h-3.5' /></button>
                                                    <span className='text-xs text-gray-500 font-mono'>{planPage}/{totalPages}</span>
                                                    <button type='button' disabled={planPage >= totalPages} onClick={() => { setPlanPageDir(1); setPlanPage(p => p + 1) }} className='w-6 h-6 rounded-lg border border-neutral-700 bg-neutral-900 flex items-center justify-center text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition'><ChevronRightIcon className='w-3.5 h-3.5' /></button>
                                                </div>
                                            )}
                                        </div>
                                        {totalPlans === 0 ? (
                                            <div className='p-10 rounded-2xl bg-neutral-900/50 border border-neutral-800 text-center space-y-2'>
                                                <SparklesIcon className='w-8 h-8 text-amber-400 mx-auto' />
                                                <h4 className='text-sm font-bold text-white'>Maximum Plan Reached</h4>
                                                <p className='text-xs text-gray-400 max-w-sm mx-auto'>This VPS is already running the highest available tier on this hypervisor node.</p>
                                            </div>
                                        ) : (
                                            <AnimatePresence mode='wait' custom={planPageDir}>
                                                <motion.div key={'pp-' + planPage} custom={planPageDir} variants={stepVariants} initial='enter' animate='center' exit='exit' className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'>
                                                    {pagedPlans.map(plan => {
                                                        const isSel = selectedPlanId === plan.id
                                                        return (
                                                            <div key={plan.id} onClick={() => setSelectedPlanId(plan.id)} className={cn('relative p-4 rounded-2xl border transition-all cursor-pointer flex flex-col gap-3 group', isSel ? 'bg-blue-950/30 border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.25)] ring-1 ring-blue-500' : 'bg-neutral-900/60 hover:bg-neutral-900/90 border-white/[0.08] hover:border-neutral-600')}>
                                                                <div className='flex items-center justify-between'>
                                                                    <h4 className='font-bold text-sm text-white group-hover:text-blue-300 transition-colors'>{plan.name}</h4>
                                                                    <div className={cn('w-5 h-5 rounded-full flex items-center justify-center border transition-all', isSel ? 'bg-blue-500 border-blue-400 text-white' : 'border-neutral-700 bg-neutral-800 text-transparent')}><CheckCircleIcon className='w-4 h-4' /></div>
                                                                </div>
                                                                <p className='text-[11px] text-gray-400 line-clamp-2 leading-relaxed -mt-2'>{plan.description}</p>
                                                                <div className='space-y-1.5'>
                                                                    {([{ icon: <CpuChipIcon className='w-3.5 h-3.5 text-blue-400' />, lbl: 'vCPU', val: String(plan.cpu) + ' vCPU', diff: plan.diff.cpu > 0 ? '+' + String(plan.diff.cpu) : null }, { icon: <ServerIcon className='w-3.5 h-3.5 text-indigo-400' />, lbl: 'RAM', val: (plan.ram/1024).toFixed(0) + ' GB', diff: plan.diff.ram > 0 ? '+' + (plan.diff.ram/1024).toFixed(0) + ' GB' : null }, { icon: <CircleStackIcon className='w-3.5 h-3.5 text-purple-400' />, lbl: 'NVMe', val: String(plan.disk) + ' GB', diff: plan.diff.disk > 0 ? '+' + String(plan.diff.disk) + ' GB' : null }] as Array<{icon: React.ReactNode; lbl: string; val: string; diff: string|null}>).map(row => (
                                                                        <div key={row.lbl} className='flex items-center justify-between text-xs font-mono bg-black/30 px-2.5 py-1.5 rounded-lg border border-neutral-800/80'>
                                                                            <span className='flex items-center gap-1.5 text-gray-400'>{row.icon} {row.lbl}</span>
                                                                            <span className='font-bold text-white flex items-center gap-1'>{row.val}{row.diff && <span className='text-[10px] text-emerald-400 font-semibold'>({row.diff})</span>}</span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                                <div className='pt-2 border-t border-neutral-800/80 flex items-center justify-between'>
                                                                    <span className='text-[10px] uppercase font-semibold text-gray-400'>Upgrade Cost</span>
                                                                    <div className='flex items-center gap-1 font-mono text-xs font-bold text-amber-400'><BoltSvgIcon className='w-3.5 h-3.5' /><span>{plan.upgrade_cost.toFixed(2)} BOLTs</span></div>
                                                                </div>
                                                            </div>
                                                        )
                                                    })}
                                                </motion.div>
                                            </AnimatePresence>
                                        )}
                                        {totalPlans > 0 && (
                                            <div className='flex justify-end pt-1'>
                                                <button type='button' disabled={!selectedPlan} onClick={() => goToStep(2)} className='px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-xs shadow-lg shadow-blue-900/40 border border-blue-400 cursor-pointer active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed'>Review Specs →</button>
                                            </div>
                                        )}
                                    </motion.div>
                                )}

                                {step === 2 && selectedPlan && (
                                    <motion.div key='step-2' custom={dir} variants={stepVariants} initial='enter' animate='center' exit='exit' className='space-y-4'>
                                        <p className='text-xs text-gray-400 px-0.5'>Inspect the hardware changes between your current VPS and the target upgrade tier:</p>
                                        <div className='overflow-hidden rounded-2xl border border-white/[0.08] bg-neutral-900/70'>
                                            <table className='w-full text-left border-collapse text-xs'>
                                                <thead><tr className='border-b border-white/[0.08] bg-black/40 text-gray-400'>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px]'>Resource</th>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px]'>Current</th>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px] text-blue-400'>Upgraded ({selectedPlan.name})</th>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px] text-right'>Delta</th>
                                                </tr></thead>
                                                <tbody className='divide-y divide-white/[0.04] font-mono'>
                                                    <tr className='hover:bg-white/[0.02]'>
                                                        <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'><CpuChipIcon className='w-4 h-4 text-blue-400' /> CPU Cores</td>
                                                        <td className='py-3 px-4 text-gray-400'>{upgradeData.server.current_specs.cpu} vCPU</td>
                                                        <td className='py-3 px-4 text-white font-bold'>{selectedPlan.cpu} vCPU</td>
                                                        <td className='py-3 px-4 text-right font-bold text-emerald-400'>+{selectedPlan.diff.cpu}</td>
                                                    </tr>
                                                    <tr className='hover:bg-white/[0.02]'>
                                                        <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'><ServerIcon className='w-4 h-4 text-indigo-400' /> Memory (RAM)</td>
                                                        <td className='py-3 px-4 text-gray-400'>{(upgradeData.server.current_specs.ram / 1024).toFixed(0)} GB</td>
                                                        <td className='py-3 px-4 text-white font-bold'>{(selectedPlan.ram / 1024).toFixed(0)} GB</td>
                                                        <td className='py-3 px-4 text-right font-bold text-emerald-400'>+{(selectedPlan.diff.ram / 1024).toFixed(0)} GB</td>
                                                    </tr>
                                                    <tr className='hover:bg-white/[0.02]'>
                                                        <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'><CircleStackIcon className='w-4 h-4 text-purple-400' /> Disk Storage</td>
                                                        <td className='py-3 px-4 text-gray-400'>{upgradeData.server.current_specs.disk} GB SSD</td>
                                                        <td className='py-3 px-4 text-white font-bold'>{selectedPlan.disk} GB SSD</td>
                                                        <td className='py-3 px-4 text-right font-bold text-emerald-400'>+{selectedPlan.diff.disk} GB</td>
                                                    </tr>
                                                    <tr className='hover:bg-white/[0.02]'>
                                                        <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'><BoltSvgIcon className='w-4 h-4 text-amber-400' /> Plan Tier</td>
                                                        <td className='py-3 px-4 text-gray-400 font-sans'>{isFreeTier ? 'Free' : 'Paid'}</td>
                                                        <td className='py-3 px-4 text-gray-300 font-sans'>{isFreeTier ? 'Free (unchanged)' : 'Paid'}</td>
                                                        <td className='py-3 px-4 text-right font-sans font-semibold text-gray-500'>No change</td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                        <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                                            <div className='p-3.5 rounded-2xl bg-neutral-900/60 border border-neutral-800 flex items-start gap-3'>
                                                <div className='p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0'><ShieldCheckIcon className='w-5 h-5' /></div>
                                                <div><h5 className='font-bold text-white text-xs'>Zero Data Loss</h5><p className='text-[11px] text-gray-400 mt-0.5 leading-relaxed'>All data, configs, and software remain untouched. Disks are only expanded, never shrunk.</p></div>
                                            </div>
                                            <div className='p-3.5 rounded-2xl bg-neutral-900/60 border border-neutral-800 flex items-start gap-3'>
                                                <div className='p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0'><ArrowPathIcon className='w-5 h-5' /></div>
                                                <div><h5 className='font-bold text-white text-xs'>Automated Safe Reboot</h5><p className='text-[11px] text-gray-400 mt-0.5 leading-relaxed'>A safe reboot is triggered automatically so your OS instantly recognises the new vCPUs, RAM, and disk.</p></div>
                                            </div>
                                        </div>
                                        <div className='flex items-center justify-between pt-1'>
                                            <button type='button' onClick={() => goToStep(1)} className='px-5 py-2.5 rounded-xl border border-neutral-700 bg-neutral-900/80 hover:bg-neutral-800 text-gray-300 hover:text-white text-xs font-bold cursor-pointer transition active:scale-95'>← Back</button>
                                            <button type='button' onClick={() => goToStep(3)} className='px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-xs shadow-lg shadow-blue-900/40 border border-blue-400 cursor-pointer active:scale-95 transition-all'>Confirm &amp; Checkout →</button>
                                        </div>
                                    </motion.div>
                                )}

                                {step === 3 && selectedPlan && (
                                    <motion.div key='step-3' custom={dir} variants={stepVariants} initial='enter' animate='center' exit='exit' className='space-y-4'>
                                        <div className='p-4 rounded-2xl bg-gradient-to-br from-blue-950/30 via-neutral-900/90 to-neutral-900/90 border border-blue-500/20 space-y-3'>
                                            <div className='flex items-center gap-2'><RocketLaunchIcon className='w-4 h-4 text-blue-400' /><span className='text-xs font-bold uppercase tracking-wider text-gray-300'>Order Summary</span></div>
                                            <div className='space-y-2 text-xs font-mono'>
                                                <div className='flex items-center justify-between text-gray-300'><span className='text-gray-400'>Upgrade to</span><span className='font-bold text-white'>{selectedPlan.name}</span></div>
                                                <div className='flex items-center justify-between text-gray-300'><span className='text-gray-400'>New Specs</span><span className='font-semibold text-blue-300'>{selectedPlan.cpu} vCPU · {(selectedPlan.ram/1024).toFixed(0)} GB RAM · {selectedPlan.disk} GB SSD</span></div>
                                                <div className='h-px bg-neutral-800' />
                                                <div className='flex items-center justify-between'>
                                                    <span className='text-gray-400'>Total Cost</span>
                                                    <div className='flex items-center gap-1.5 text-amber-400 font-bold text-sm'><BoltSvgIcon className='w-4 h-4' /><NumberFlow value={upgradeCost} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} /> BOLTs</div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className={cn('p-3.5 rounded-2xl border text-xs font-mono flex items-center justify-between', hasEnoughBolts ? 'bg-emerald-950/20 border-emerald-500/20' : 'bg-rose-950/30 border-rose-500/30')}>
                                            <div>
                                                <div className='text-gray-400 text-[10px] uppercase font-sans font-semibold mb-0.5'>Your Balance</div>
                                                <div className={cn('font-bold text-base flex items-center gap-1.5', hasEnoughBolts ? 'text-emerald-400' : 'text-rose-400')}>
                                                    <BoltSvgIcon className='w-4 h-4' /><NumberFlow value={userCredits} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} /> BOLTs
                                                </div>
                                            </div>
                                            <div className='text-right'>
                                                {hasEnoughBolts ? (
                                                    <div className='flex items-center gap-1.5 text-emerald-400 font-bold'><CheckCircleIcon className='w-4 h-4' />Sufficient</div>
                                                ) : (
                                                    <div className='text-rose-400 font-bold'><div>Shortfall</div><div className='text-sm'>{boltsShortfall.toFixed(2)} BOLTs</div></div>
                                                )}
                                            </div>
                                        </div>
                                        {!hasEnoughBolts && (
                                            <button type='button' onClick={() => { onClose(); navigate('/credits') }} className='w-full py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20 font-bold text-xs cursor-pointer transition active:scale-95'>
                                                ⚡ Earn More BOLTs
                                            </button>
                                        )}
                                        <div className='flex items-center justify-between pt-1'>
                                            <button type='button' onClick={() => goToStep(2)} className='px-5 py-2.5 rounded-xl border border-neutral-700 bg-neutral-900/80 hover:bg-neutral-800 text-gray-300 hover:text-white text-xs font-bold cursor-pointer transition active:scale-95'>← Back</button>
                                            <button type='button' disabled={!hasEnoughBolts || submitting} onClick={handleExecuteUpgrade} className='relative px-7 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-xs shadow-lg shadow-blue-900/40 border border-blue-400 cursor-pointer active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2'>
                                                {submitting ? <><ArrowPathIcon className='w-3.5 h-3.5 animate-spin' />Upgrading…</> : <><RocketLaunchIcon className='w-3.5 h-3.5' />Confirm Upgrade</>}
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        ) : !loading && (
                            <div className='flex items-center justify-center flex-1 text-gray-500 text-sm py-16'>No upgrade data available.</div>
                        )}
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default VpsUpgradeModal
