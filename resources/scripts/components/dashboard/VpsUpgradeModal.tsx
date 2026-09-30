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
    ArrowRightIcon,
    ServerStackIcon,
    RocketLaunchIcon,
    XMarkIcon,
    ExclamationTriangleIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ShieldCheckIcon,
} from '@heroicons/react/24/outline'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import { Sparkles as SparklesComp } from '@/components/ui/sparkles'
import { VerticalCutReveal } from '@/components/ui/vertical-cut-reveal'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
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

export interface CurrentServerSpecs {
    cpu: number
    ram: number
    disk: number
}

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

const stepTitles = [
    { num: 1, label: '1. Select Plan' },
    { num: 2, label: '2. Review & Upgrade' },
]

const StepPillSwitch = ({
    currentStep,
    onSelectStep,
}: {
    currentStep: number
    onSelectStep: (step: number) => void
}) => {
    return (
        <div className='flex justify-center my-3'>
            <div className='relative z-10 mx-auto flex w-fit rounded-full bg-neutral-900/90 border border-gray-700/80 p-1 backdrop-blur-md'>
                {stepTitles.map(s => {
                    const isActive = currentStep === s.num
                    return (
                        <button
                            key={s.num}
                            type='button'
                            onClick={() => onSelectStep(s.num)}
                            className={cn(
                                'relative z-10 w-fit h-9 rounded-full sm:px-5 px-3 py-1 text-xs font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5',
                                isActive ? 'text-white font-bold' : 'text-gray-400 hover:text-gray-200'
                            )}
                        >
                            {isActive && (
                                <motion.span
                                    layoutId='upgradeStepSwitch'
                                    className='absolute top-0 left-0 h-9 w-full rounded-full border-2 shadow-sm shadow-blue-600 border-blue-500 bg-gradient-to-t from-blue-600 to-blue-500'
                                    transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
                                />
                            )}
                            <span className='relative flex items-center gap-1.5'>
                                {s.label}
                            </span>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}

const PLANS_PER_PAGE = 3

export const VpsUpgradeModal: React.FC<Props> = ({ serverId, opened, onClose, onSuccess }) => {
    const navigate = useNavigate()
    const user = useStoreState(state => state.user.data)
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)

    const [step, setStep] = useState<number>(1)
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
        setLoading(true)
        setError(null)
        setStep(1)
        setPlanPage(1)
        setPlanPageDir(1)
        setSelectedPlanId(null)
        setUpgradeComplete(false)

        http.get<UpgradeOptionsResponse>(`/api/client/servers/${serverId}/upgrade-options`)
            .then(res => {
                setUpgradeData(res.data)
                if (res.data.upgrade_plans.length > 0) {
                    setSelectedPlanId(res.data.upgrade_plans[0].id)
                }
            })
            .catch(err => {
                setError(err.response?.data?.message || err.message || 'Failed to load upgrade options.')
            })
            .finally(() => setLoading(false))
    }, [opened, serverId])

    const selectedPlan = upgradeData?.upgrade_plans.find(p => p.id === selectedPlanId) || null
    const isFreeTier = upgradeData?.server.plan_tier !== 'paid'
    const upgradeCost = selectedPlan ? selectedPlan.upgrade_cost : 0
    const hasEnoughBolts = userCredits >= upgradeCost
    const boltsShortfall = Math.max(0, upgradeCost - userCredits)
    const totalPlans = upgradeData?.upgrade_plans.length ?? 0
    const totalPlanPages = Math.max(1, Math.ceil(totalPlans / PLANS_PER_PAGE))
    const currentPlans = upgradeData?.upgrade_plans.slice((planPage - 1) * PLANS_PER_PAGE, planPage * PLANS_PER_PAGE) ?? []

    const handlePlanPageChange = (newPage: number) => {
        if (newPage < 1 || newPage > totalPlanPages || newPage === planPage) return
        setPlanPageDir(newPage > planPage ? 1 : -1)
        setPlanPage(newPage)
    }

    const goToStep = (t: number) => {
        if (t === 2 && !selectedPlan) return
        setStep(t)
        setError(null)
    }

    const handleExecuteUpgrade = async () => {
        if (!selectedPlanId || !serverId || !hasEnoughBolts) {
            if (!hasEnoughBolts) setError(`Insufficient BOLTs balance. Need ${boltsShortfall.toFixed(2)} more.`)
            return
        }
        setSubmitting(true)
        setError(null)
        const targetId = upgradeData?.server.internal_id || upgradeData?.server.id || serverId

        try {
            const res = await http.post(`/api/client/servers/${targetId}/upgrade`, {
                plan_id: selectedPlanId,
            })
            if (res.data.remaining_bolts !== undefined) {
                updateCredits(res.data.remaining_bolts)
            }
            setSuccessMessage(res.data.message || 'Server successfully upgraded!')
            setUpgradeComplete(true)
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || 'Failed to complete upgrade.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Modal
            opened={opened}
            onClose={() => {
                if (!submitting) {
                    if (upgradeComplete) onSuccess()
                    onClose()
                }
            }}
            title={null}
            size='xl'
            centered
            withCloseButton={false}
            padding={0}
            radius={24}
            styles={{
                modal: {
                    backgroundColor: '#000000',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0px 0px 80px 0px rgba(9, 0, 255, 0.3)',
                    overflow: 'hidden',
                },
                inner: {
                    overflow: 'hidden',
                    padding: 0,
                },
                body: {
                    overflow: 'hidden',
                    padding: 0,
                },
                overlay: {
                    backgroundColor: 'rgba(0,0,0,0.85)',
                    backdropFilter: 'blur(16px)',
                },
            }}
        >
            <div className='relative bg-black min-h-[620px] overflow-hidden text-white rounded-[24px]'>
                <style>{`
                    .custom-vps-scrollbar::-webkit-scrollbar {
                        width: 6px;
                    }
                    .custom-vps-scrollbar::-webkit-scrollbar-track {
                        background: rgba(0, 0, 0, 0.25);
                        border-radius: 9999px;
                    }
                    .custom-vps-scrollbar::-webkit-scrollbar-thumb {
                        background: rgba(59, 130, 246, 0.4);
                        border-radius: 9999px;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                    }
                    .custom-vps-scrollbar::-webkit-scrollbar-thumb:hover {
                        background: rgba(59, 130, 246, 0.75);
                    }
                `}</style>

                {/* Sparkles */}
                <div className='absolute top-0 left-0 right-0 h-96 w-full overflow-hidden [mask-image:radial-gradient(50%_50%,white,transparent)] pointer-events-none z-0'>
                    <SparklesComp
                        id='vps-upgrade-sparkles'
                        density={1800}
                        direction='bottom'
                        speed={1}
                        color='#FFFFFF'
                        className='absolute inset-x-0 bottom-0 h-full w-full [mask-image:radial-gradient(50%_50%,white,transparent_85%)]'
                    />
                </div>

                {/* Blue Ring Glow */}
                <div className='absolute left-0 top-[-114px] w-full h-full flex flex-col items-start justify-start overflow-hidden p-0 z-0 pointer-events-none'>
                    <div className='framer-1i5axl2 w-full'>
                        <div
                            className='absolute left-[-568px] right-[-568px] top-0 h-[2053px] flex-none rounded-full'
                            style={{
                                border: '200px solid #3131f5',
                                filter: 'blur(92px)',
                                WebkitFilter: 'blur(92px)',
                                opacity: 0.25,
                            }}
                        />
                        <div
                            className='absolute left-[-568px] right-[-568px] top-0 h-[2053px] flex-none rounded-full'
                            style={{
                                border: '200px solid #3131f5',
                                filter: 'blur(92px)',
                                WebkitFilter: 'blur(92px)',
                                opacity: 0.25,
                            }}
                        />
                    </div>
                </div>

                <div
                    className='absolute top-0 left-[10%] right-[10%] w-[80%] h-full z-0 pointer-events-none'
                    style={{
                        backgroundImage: `radial-gradient(circle at center, #206ce8 0%, transparent 70%)`,
                        opacity: 0.5,
                        mixBlendMode: 'multiply',
                    }}
                />

                <div className='relative z-10 px-5 pt-3 pb-6 sm:px-7 sm:pt-4 sm:pb-6 flex flex-col justify-between min-h-[620px]'>
                    {/* Header */}
                    <div>
                        <div className='flex items-center justify-end mb-1'>
                            <button
                                type='button'
                                onClick={() => {
                                    if (!submitting) {
                                        if (upgradeComplete) onSuccess()
                                        onClose()
                                    }
                                }}
                                className='group w-8 h-8 rounded-full bg-neutral-900/60 hover:bg-neutral-800/80 border border-neutral-800 hover:border-neutral-700 text-gray-400 hover:text-white backdrop-blur-md shadow-md transition-all duration-200 flex items-center justify-center cursor-pointer active:scale-95'
                                aria-label='Close modal'
                            >
                                <XMarkIcon className='w-4 h-4 text-gray-300 group-hover:text-white transition-transform duration-200 group-hover:rotate-90' />
                            </button>
                        </div>

                        {!upgradeComplete && (
                            <>
                                <div className='text-center max-w-xl mx-auto mt-0 mb-2 space-y-1'>
                                    <h2 className='text-2xl sm:text-3xl font-medium text-white flex justify-center'>
                                        <VerticalCutReveal
                                            splitBy='words'
                                            staggerDuration={0.12}
                                            staggerFrom='first'
                                            reverse={true}
                                            containerClassName='justify-center gap-1.5'
                                            transition={{
                                                type: 'spring',
                                                stiffness: 250,
                                                damping: 40,
                                                delay: 0,
                                            }}
                                        >
                                            Upgrade VPS Plan
                                        </VerticalCutReveal>
                                    </h2>
                                    <p className='text-xs text-gray-300 font-normal'>
                                        Scale up vCPU, RAM, and storage — changes apply immediately with an automated safe reboot.
                                    </p>
                                </div>

                                <StepPillSwitch currentStep={step} onSelectStep={goToStep} />
                            </>
                        )}
                    </div>

                    {/* Error Notice */}
                    <AnimatePresence>
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10 }}
                                className='mx-auto my-2 p-3 max-w-lg w-full bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 font-semibold flex items-center justify-between gap-3'
                            >
                                <div className='flex items-center gap-2'>
                                    <ExclamationTriangleIcon className='w-4 h-4 shrink-0' />
                                    <span>{error}</span>
                                </div>
                                <button
                                    type='button'
                                    onClick={() => setError(null)}
                                    className='text-rose-400 hover:text-rose-200 shrink-0 cursor-pointer'
                                >
                                    <XMarkIcon className='w-4 h-4' />
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Body */}
                    <div className='relative flex-1 flex flex-col justify-center mt-2 mb-1'>
                        <LoadingOverlay visible={loading} overlayBlur={2} radius='lg' />

                        {upgradeComplete ? (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className='flex flex-col items-center justify-center text-center space-y-4 py-8 my-auto'
                            >
                                <div className='w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto shadow-lg shadow-emerald-950/60 ring-2 ring-emerald-500/30'>
                                    <CheckCircleIcon className='w-8 h-8' />
                                </div>
                                <div className='space-y-1.5 max-w-md'>
                                    <h3 className='text-xl font-bold text-white tracking-tight'>
                                        Upgrade Applied Successfully!
                                    </h3>
                                    <p className='text-xs text-gray-300 leading-relaxed'>
                                        {successMessage || 'Your server hardware has been upgraded and a safe reboot has been triggered.'}
                                    </p>
                                </div>

                                <div className='p-4 rounded-2xl bg-neutral-900/80 border border-neutral-700/80 max-w-md w-full space-y-2 text-xs text-left shadow-inner'>
                                    <div className='flex items-center justify-between text-gray-300'>
                                        <span className='text-gray-400'>Target Plan</span>
                                        <span className='font-bold text-white'>{selectedPlan?.name}</span>
                                    </div>
                                    <div className='flex items-center justify-between text-gray-300'>
                                        <span className='text-gray-400'>New Allocation</span>
                                        <span className='font-mono font-semibold text-emerald-400'>
                                            {selectedPlan?.cpu} vCPU · {((selectedPlan?.ram ?? 0) / 1024).toFixed(0)} GB RAM · {selectedPlan?.disk} GB SSD
                                        </span>
                                    </div>
                                    <div className='flex items-center justify-between text-gray-300 border-t border-neutral-800 pt-2'>
                                        <span className='text-gray-400'>Hypervisor Status</span>
                                        <span className='text-blue-400 font-semibold flex items-center gap-1.5'>
                                            <ArrowPathIcon className='w-3.5 h-3.5 animate-spin' /> Rebooting with new specs
                                        </span>
                                    </div>
                                </div>

                                <div className='pt-2'>
                                    <button
                                        type='button'
                                        onClick={() => {
                                            onSuccess()
                                            onClose()
                                        }}
                                        className='py-2.5 px-8 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-lg shadow-blue-800/50 border border-blue-400 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95'
                                    >
                                        Done &amp; View Server <ArrowRightIcon className='w-4 h-4' />
                                    </button>
                                </div>
                            </motion.div>
                        ) : upgradeData ? (
                            <AnimatePresence mode='wait'>
                                {/* ── STEP 1: Select Plan ── */}
                                {step === 1 && (
                                    <motion.div
                                        key='step-1'
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        transition={{ duration: 0.22, ease: 'easeOut' }}
                                        className='space-y-4 max-w-4xl mx-auto w-full'
                                    >
                                        {/* Current Plan Compact Bar */}
                                        <div className='flex items-center justify-between px-2 text-xs text-gray-400'>
                                            <div className='flex items-center gap-2'>
                                                <span className='text-gray-400 text-[11px] font-medium'>Current Instance:</span>
                                                <span className='font-bold text-white'>{upgradeData.server.name}</span>
                                                <span className='px-2.5 py-0.5 rounded-full bg-neutral-800/90 border border-neutral-700 text-gray-200 font-semibold text-[11px]'>
                                                    {upgradeData.server.current_plan?.name || (isFreeTier ? 'Free Tier VPS' : 'Custom Plan')}
                                                </span>
                                                <span className={cn(
                                                    'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border',
                                                    isFreeTier ? 'bg-blue-500/10 text-blue-300 border-blue-500/30' : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                                )}>
                                                    {isFreeTier ? 'FREE' : 'PAID'}
                                                </span>
                                            </div>
                                            <div className='hidden sm:flex items-center gap-3 text-gray-400 font-mono text-[11px]'>
                                                <span>{upgradeData.server.current_specs.cpu} vCPU</span>
                                                <span>·</span>
                                                <span>{(upgradeData.server.current_specs.ram / 1024).toFixed(0)} GB RAM</span>
                                                <span>·</span>
                                                <span>{upgradeData.server.current_specs.disk} GB NVMe</span>
                                            </div>
                                        </div>

                                        {totalPlans === 0 ? (
                                            <div className='p-12 rounded-2xl bg-neutral-900/50 border border-neutral-800 text-center space-y-2 my-auto'>
                                                <SparklesIcon className='w-8 h-8 text-amber-400 mx-auto' />
                                                <h4 className='text-sm font-bold text-white'>Maximum Hardware Tier Reached</h4>
                                                <p className='text-xs text-gray-400 max-w-sm mx-auto'>
                                                    This instance is currently configured with the highest hardware tier available on this node.
                                                </p>
                                            </div>
                                        ) : (
                                            <>
                                                {/* Plan Cards Grid (Exact same layout & styling as VpsDeployModal) */}
                                                <div className='relative min-h-[350px] flex flex-col justify-center'>
                                                    <motion.div
                                                        key={planPage}
                                                        initial={{ opacity: 0, x: planPageDir * 15 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        transition={{ duration: 0.2, ease: 'easeOut' }}
                                                        className='grid grid-cols-1 sm:grid-cols-3 gap-4 py-1'
                                                    >
                                                        {currentPlans.map(plan => {
                                                            const isSelected = selectedPlanId === plan.id
                                                            return (
                                                                <Card
                                                                    key={plan.id}
                                                                    onClick={() => setSelectedPlanId(plan.id)}
                                                                    className={cn(
                                                                        'relative cursor-pointer transition-all duration-300 text-white border-neutral-800 flex flex-col justify-between',
                                                                        isSelected
                                                                            ? 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 shadow-[0px_-13px_300px_0px_#0900ff] z-20 border-blue-500 ring-2 ring-blue-500/40'
                                                                            : 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 z-10 hover:border-neutral-700'
                                                                    )}
                                                                >
                                                                    <CardHeader className='text-left p-5 pb-3'>
                                                                        <div className='flex justify-between items-center mb-1'>
                                                                            <h3 className='text-xl font-bold text-white'>{plan.name}</h3>
                                                                            {isSelected && (
                                                                                <CheckCircleIcon className='w-5 h-5 text-blue-400 shrink-0' />
                                                                            )}
                                                                        </div>
                                                                        <div className='flex items-baseline my-2'>
                                                                            <span className='text-3xl font-semibold flex items-center gap-1 text-amber-400'>
                                                                                <BoltSvgIcon className='w-5 h-5 text-amber-400 shrink-0' />
                                                                                <NumberFlow
                                                                                    value={plan.upgrade_cost}
                                                                                    className='text-3xl font-semibold text-amber-400'
                                                                                />
                                                                            </span>
                                                                            <span className='text-gray-300 text-xs ml-1.5 font-medium'>
                                                                                BOLTs {plan.upgrade_cost === 0 ? '(Free)' : 'upgrade'}
                                                                            </span>
                                                                        </div>
                                                                        <p className='text-xs text-gray-400 line-clamp-2 min-h-[32px]'>
                                                                            {plan.description || 'Optimized cloud compute tier for increased workload demand.'}
                                                                        </p>
                                                                    </CardHeader>

                                                                    <CardContent className='p-5 pt-0 mt-auto'>
                                                                        <button
                                                                            type='button'
                                                                            onClick={(e) => {
                                                                                e.stopPropagation()
                                                                                setSelectedPlanId(plan.id)
                                                                                goToStep(2)
                                                                            }}
                                                                            className={cn(
                                                                                'w-full py-2.5 px-4 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-2',
                                                                                isSelected
                                                                                    ? 'bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white'
                                                                                    : 'bg-gradient-to-t from-neutral-950 to-neutral-700 shadow-lg shadow-neutral-900 border border-neutral-800 text-white hover:border-neutral-600'
                                                                            )}
                                                                        >
                                                                            {isSelected ? 'Selected' : 'Select Plan'}
                                                                        </button>

                                                                        <div className='space-y-2 pt-4 border-t border-neutral-700/80 mt-4 text-xs'>
                                                                            <div className='flex items-center gap-2 text-gray-300'>
                                                                                <span className='h-2 w-2 bg-blue-500 rounded-full shrink-0' />
                                                                                <CpuChipIcon className='w-3.5 h-3.5 text-blue-400 shrink-0' />
                                                                                <span>
                                                                                    {plan.cpu} vCPU Cores
                                                                                    {plan.diff.cpu > 0 && (
                                                                                        <span className='text-emerald-400 font-semibold ml-1'>
                                                                                            (+{plan.diff.cpu})
                                                                                        </span>
                                                                                    )}
                                                                                </span>
                                                                            </div>
                                                                            <div className='flex items-center gap-2 text-gray-300'>
                                                                                <span className='h-2 w-2 bg-emerald-500 rounded-full shrink-0' />
                                                                                <ServerIcon className='w-3.5 h-3.5 text-emerald-400 shrink-0' />
                                                                                <span>
                                                                                    {plan.ram >= 1024 ? `${(plan.ram / 1024).toFixed(0)} GB` : `${plan.ram} MB`} RAM
                                                                                    {plan.diff.ram > 0 && (
                                                                                        <span className='text-emerald-400 font-semibold ml-1'>
                                                                                            (+{(plan.diff.ram / 1024).toFixed(0)} GB)
                                                                                        </span>
                                                                                    )}
                                                                                </span>
                                                                            </div>
                                                                            <div className='flex items-center gap-2 text-gray-300'>
                                                                                <span className='h-2 w-2 bg-indigo-500 rounded-full shrink-0' />
                                                                                <CircleStackIcon className='w-3.5 h-3.5 text-indigo-400 shrink-0' />
                                                                                <span>
                                                                                    {plan.disk} GB NVMe SSD
                                                                                    {plan.diff.disk > 0 && (
                                                                                        <span className='text-emerald-400 font-semibold ml-1'>
                                                                                            (+{plan.diff.disk} GB)
                                                                                        </span>
                                                                                    )}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </CardContent>
                                                                </Card>
                                                            )
                                                        })}
                                                    </motion.div>
                                                </div>

                                                {/* Pagination Bar (Exact match of VpsDeployModal) */}
                                                {totalPlanPages > 1 && (
                                                    <div className='flex flex-wrap items-center justify-between gap-3 pt-1 px-1'>
                                                        <div className='flex items-center gap-2 text-xs text-gray-400 font-medium'>
                                                            <span className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900/90 border border-neutral-800 text-[11px] text-gray-300 shadow-inner'>
                                                                <ServerStackIcon className='w-3.5 h-3.5 text-blue-400' />
                                                                <span>
                                                                    Showing <strong className='text-white font-semibold'>{(planPage - 1) * PLANS_PER_PAGE + 1}–{Math.min(planPage * PLANS_PER_PAGE, totalPlans)}</strong> of <strong className='text-white font-semibold'>{totalPlans}</strong> plans
                                                                </span>
                                                            </span>
                                                        </div>

                                                        <div className='flex items-center gap-2'>
                                                            <button
                                                                type='button'
                                                                onClick={() => handlePlanPageChange(planPage - 1)}
                                                                disabled={planPage === 1}
                                                                className='py-1.5 px-3 rounded-lg text-xs font-medium bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-800 text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer'
                                                            >
                                                                <ChevronLeftIcon className='w-3 h-3' /> Prev
                                                            </button>

                                                            <div className='flex items-center gap-1'>
                                                                {Array.from({ length: totalPlanPages }, (_, i) => i + 1).map((pageNum) => (
                                                                    <button
                                                                        key={pageNum}
                                                                        type='button'
                                                                        onClick={() => handlePlanPageChange(pageNum)}
                                                                        className={cn(
                                                                            'w-7 h-7 rounded-lg text-xs font-semibold flex items-center justify-center transition cursor-pointer',
                                                                            planPage === pageNum
                                                                                ? 'bg-blue-600 text-white shadow-sm border border-blue-500'
                                                                                : 'bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-800 text-gray-400 hover:text-white'
                                                                        )}
                                                                    >
                                                                        {pageNum}
                                                                    </button>
                                                                ))}
                                                            </div>

                                                            <button
                                                                type='button'
                                                                onClick={() => handlePlanPageChange(planPage + 1)}
                                                                disabled={planPage === totalPlanPages}
                                                                className='py-1.5 px-3 rounded-lg text-xs font-medium bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-800 text-gray-400 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1 cursor-pointer'
                                                            >
                                                                Next <ChevronRightIcon className='w-3 h-3' />
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Bottom Toolbar (Exact match of VpsDeployModal) */}
                                                <div className='flex items-center justify-between pt-3 border-t border-neutral-800'>
                                                    <div className='flex items-center gap-2 text-xs text-gray-400'>
                                                        <span>Selected:</span>
                                                        {selectedPlan ? (
                                                            <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 font-semibold'>
                                                                <CheckCircleIcon className='w-3.5 h-3.5' /> {selectedPlan.name}
                                                            </span>
                                                        ) : (
                                                            <span className='text-gray-500'>None</span>
                                                        )}
                                                    </div>
                                                    <button
                                                        type='button'
                                                        disabled={!selectedPlan}
                                                        onClick={() => goToStep(2)}
                                                        className='py-2.5 px-6 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-40'
                                                    >
                                                        Review Specs <ArrowRightIcon className='w-4 h-4' />
                                                    </button>
                                                </div>
                                            </>
                                        )}
                                    </motion.div>
                                )}

                                {/* ── STEP 2: Review & Upgrade (Exact match of Review & Launch in Image 5) ── */}
                                {step === 2 && selectedPlan && (
                                    <motion.div
                                        key='step-2'
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -8 }}
                                        transition={{ duration: 0.22, ease: 'easeOut' }}
                                        className='space-y-5 max-w-2xl mx-auto w-full'
                                    >
                                        <h3 className='text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2'>
                                            <SparklesIcon className='w-4 h-4 text-blue-400' />
                                            Final Confirmation &amp; Hardware Reconfiguration
                                        </h3>

                                        <Card className='p-6 bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-neutral-800 shadow-[0px_-13px_300px_0px_#0900ff] text-white relative overflow-hidden'>
                                            {/* Top row: Server Identity */}
                                            <div className='flex items-center gap-4 pb-4 border-b border-neutral-700 mb-4'>
                                                <div className='w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0'>
                                                    <ServerIcon className='w-6 h-6 text-blue-400' />
                                                </div>
                                                <div>
                                                    <h3 className='text-xl font-bold text-white'>{upgradeData.server.name}</h3>
                                                    <p className='text-xs text-gray-400 font-mono mt-0.5'>
                                                        {upgradeData.server.hostname || `${upgradeData.server.name}.vertex-vms.host`}
                                                    </p>
                                                </div>
                                                <div className='ml-auto flex flex-col items-end gap-1'>
                                                    <span className='px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30'>
                                                        {selectedPlan.name}
                                                    </span>
                                                    <span className={cn(
                                                        'px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1',
                                                        isFreeTier ? 'bg-blue-500/10 text-blue-300 border-blue-500/30' : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                                    )}>
                                                        {isFreeTier ? 'Free Tier (Preserved)' : 'Paid Tier'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* 4 Stat Boxes (Exact layout as Deploy Review step in Image 5) */}
                                            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4'>
                                                {[
                                                    { label: 'PLAN', val: selectedPlan.name, diff: null },
                                                    { label: 'VCPU', val: `${selectedPlan.cpu} Cores`, diff: selectedPlan.diff.cpu > 0 ? `+${selectedPlan.diff.cpu}` : null },
                                                    { label: 'RAM', val: (selectedPlan.ram >= 1024 ? `${(selectedPlan.ram / 1024).toFixed(0)} GB` : `${selectedPlan.ram} MB`), diff: selectedPlan.diff.ram > 0 ? `+${(selectedPlan.diff.ram / 1024).toFixed(0)} GB` : null },
                                                    { label: 'STORAGE', val: `${selectedPlan.disk} GB`, diff: selectedPlan.diff.disk > 0 ? `+${selectedPlan.diff.disk} GB` : null },
                                                ].map(item => (
                                                    <div key={item.label} className='bg-black/50 border border-neutral-800 rounded-xl p-3'>
                                                        <span className='text-gray-400 text-[10px] font-bold uppercase block'>{item.label}</span>
                                                        <span className='font-bold text-white block mt-0.5 truncate'>
                                                            {item.val}
                                                            {item.diff && <span className='text-emerald-400 font-semibold ml-1 text-[11px]'>({item.diff})</span>}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>

                                            {/* Hardware Spec Comparison Details */}
                                            <div className='space-y-2 mb-4 p-3 rounded-xl bg-black/40 border border-neutral-800 text-xs'>
                                                <div className='flex items-center justify-between text-gray-400 text-[11px]'>
                                                    <span>Current Allocation:</span>
                                                    <span className='font-mono text-gray-300'>
                                                        {upgradeData.server.current_specs.cpu} vCPU · {(upgradeData.server.current_specs.ram / 1024).toFixed(0)} GB RAM · {upgradeData.server.current_specs.disk} GB SSD
                                                    </span>
                                                </div>
                                                <div className='flex items-center justify-between text-gray-400 text-[11px]'>
                                                    <span>Data &amp; Integrity:</span>
                                                    <span className='text-emerald-400 font-medium flex items-center gap-1'>
                                                        <ShieldCheckIcon className='w-3.5 h-3.5' /> Zero Data Loss (Disks expanded only)
                                                    </span>
                                                </div>
                                                <div className='flex items-center justify-between text-gray-400 text-[11px]'>
                                                    <span>Automated Action:</span>
                                                    <span className='text-blue-400 font-medium flex items-center gap-1'>
                                                        <ArrowPathIcon className='w-3.5 h-3.5' /> Instant safe reboot with new hardware limits
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Calculated Cost row */}
                                            <div className='flex items-center justify-between bg-black/50 border border-neutral-800 rounded-xl p-3 text-xs'>
                                                <span className='text-gray-400 font-medium'>Calculated Cost</span>
                                                <span className='font-bold text-amber-400 flex items-center gap-1 text-sm'>
                                                    <BoltSvgIcon className='w-4 h-4 text-amber-400 shrink-0' />
                                                    <NumberFlow value={upgradeCost} /> BOLTs
                                                </span>
                                            </div>
                                        </Card>

                                        {/* Deployment Action Bar (Exact match of VpsDeployModal Image 5) */}
                                        <div className='flex items-center justify-between p-4 rounded-xl bg-neutral-900 border border-neutral-800'>
                                            <div>
                                                <span className='text-[10px] text-gray-400 font-bold uppercase block'>Available Credits</span>
                                                <span className='text-sm font-bold text-white flex items-center gap-1.5 mt-0.5'>
                                                    <BoltSvgIcon className='w-4 h-4 text-amber-400 shrink-0' />
                                                    {userCredits.toFixed(2)} BOLTs
                                                    {hasEnoughBolts ? (
                                                        <span className='ml-1 text-xs font-semibold text-emerald-400 flex items-center gap-0.5'>
                                                            <CheckCircleIcon className='w-3.5 h-3.5' /> Sufficient
                                                        </span>
                                                    ) : (
                                                        <span className='ml-1 text-xs font-semibold text-rose-400'>
                                                            (Shortfall: {boltsShortfall.toFixed(2)} BOLTs)
                                                        </span>
                                                    )}
                                                </span>
                                            </div>

                                            <div className='flex items-center gap-3'>
                                                <button
                                                    type='button'
                                                    onClick={() => goToStep(1)}
                                                    className='py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-gray-300 font-bold text-xs cursor-pointer transition'
                                                >
                                                    Back
                                                </button>
                                                {hasEnoughBolts ? (
                                                    <button
                                                        type='button'
                                                        onClick={handleExecuteUpgrade}
                                                        disabled={submitting}
                                                        className='py-3 px-7 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95 disabled:opacity-40'
                                                    >
                                                        {submitting ? (
                                                            <>
                                                                <ArrowPathIcon className='w-4 h-4 animate-spin' />
                                                                Upgrading VPS…
                                                            </>
                                                        ) : (
                                                            <>
                                                                <RocketLaunchIcon className='w-4 h-4' />
                                                                Confirm Upgrade
                                                            </>
                                                        )}
                                                    </button>
                                                ) : (
                                                    <button
                                                        type='button'
                                                        onClick={() => {
                                                            onClose()
                                                            navigate('/credits')
                                                        }}
                                                        className='py-3 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 transition cursor-pointer active:scale-95'
                                                    >
                                                        <BoltSvgIcon className='w-4 h-4 text-black' />
                                                        Earn BOLTs
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        ) : !loading && (
                            <div className='flex items-center justify-center flex-1 text-gray-500 text-sm py-16'>
                                No upgrade data available.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default VpsUpgradeModal
