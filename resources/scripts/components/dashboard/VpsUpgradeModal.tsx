import { useStoreActions, useStoreState } from '@/state'
import { Modal, LoadingOverlay } from '@mantine/core'
import { useState, useEffect, useRef } from 'react'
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
    ArrowRightIcon,
    ArrowLeftIcon,
    RocketLaunchIcon,
    XMarkIcon,
    ExclamationTriangleIcon,
    ShieldCheckIcon,
    ArrowPathIcon,
} from '@heroicons/react/24/outline'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import { Sparkles as SparklesComp } from '@/components/ui/sparkles'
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
    diff: {
        cpu: number
        ram: number
        disk: number
    }
}

export interface CurrentServerSpecs {
    cpu: number
    ram: number
    disk: number
}

export interface UpgradeOptionsResponse {
    server: {
        id: number | string
        uuid: string
        name: string
        hostname: string
        plan_tier: string
        current_price: number
        current_specs: CurrentServerSpecs
        current_plan?: {
            id: number
            name: string
            price: number
            cpu: number
            ram: number
            disk: number
        } | null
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
    enter: (dir: number) => ({
        x: dir > 0 ? 35 : -35,
        opacity: 0,
        scale: 0.98,
    }),
    center: {
        x: 0,
        opacity: 1,
        scale: 1,
        transition: {
            duration: 0.35,
            ease: [0.16, 1, 0.3, 1],
        },
    },
    exit: (dir: number) => ({
        x: dir > 0 ? -35 : 35,
        opacity: 0,
        scale: 0.98,
        transition: {
            duration: 0.2,
            ease: [0.7, 0, 0.84, 0],
        },
    }),
}

const STEP_TITLES = [
    { num: 1, label: '1. Select Plan' },
    { num: 2, label: '2. Review Specs' },
    { num: 3, label: '3. Checkout & Confirm' },
]

export const VpsUpgradeModal: React.FC<Props> = ({
    serverId,
    serverName,
    opened,
    onClose,
    onSuccess,
}) => {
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

    const modalRef = useRef<HTMLDivElement>(null)

    const userCredits = typeof user?.credits === 'number' ? user.credits : (upgradeData?.user_credits ?? 0)

    // Load upgrade options when opened
    useEffect(() => {
        if (!opened || !serverId) return

        setLoading(true)
        setError(null)
        setStep(1)
        setDir(1)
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
                setError(err.response?.data?.message || err.message || 'Failed to load VPS upgrade options.')
            })
            .finally(() => {
                setLoading(false)
            })
    }, [opened, serverId])

    const selectedPlan = upgradeData?.upgrade_plans.find(p => p.id === selectedPlanId) || null
    const isFreeTier = upgradeData?.server.plan_tier !== 'paid'
    const upgradeCost = selectedPlan ? selectedPlan.upgrade_cost : 0
    const hasEnoughBolts = userCredits >= upgradeCost
    const boltsShortfall = Math.max(0, upgradeCost - userCredits)

    const goToStep = (targetStep: number) => {
        if (targetStep < 1 || targetStep > 3) return
        if (targetStep > step && !selectedPlan) return
        setDir(targetStep > step ? 1 : -1)
        setStep(targetStep)
    }

    const handleExecuteUpgrade = async () => {
        if (!selectedPlanId || !serverId) return
        if (!hasEnoughBolts) {
            setError(`Insufficient BOLTs balance. You need ${boltsShortfall.toFixed(2)} more BOLTs.`)
            return
        }

        setSubmitting(true)
        setError(null)

        const targetServerId = upgradeData?.server.internal_id || upgradeData?.server.id || serverId
        try {
            const res = await http.post(`/api/client/servers/${targetServerId}/upgrade`, {
                plan_id: selectedPlanId,
            })

            if (res.data.remaining_bolts !== undefined) {
                updateCredits(res.data.remaining_bolts)
            }

            setSuccessMessage(res.data.message || 'Server successfully upgraded!')
            setUpgradeComplete(true)
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || 'Failed to complete server upgrade.')
        } finally {
            setSubmitting(false)
        }
    }

    const handleEarnBolts = () => {
        onClose()
        navigate('/credits')
    }

    const handleFinishSuccess = () => {
        onSuccess()
        onClose()
    }

    return (
        <Modal
            opened={opened}
            onClose={() => {
                if (!submitting) {
                    if (upgradeComplete) {
                        onSuccess()
                    }
                    onClose()
                }
            }}
            withCloseButton={false}
            centered
            size={900}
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
            <div className='relative bg-black min-h-[580px] overflow-hidden text-white rounded-[24px]' ref={modalRef}>
                <style>{`
                    .custom-upgrade-scrollbar::-webkit-scrollbar {
                        width: 6px;
                    }
                    .custom-upgrade-scrollbar::-webkit-scrollbar-track {
                        background: rgba(0, 0, 0, 0.25);
                        border-radius: 9999px;
                    }
                    .custom-upgrade-scrollbar::-webkit-scrollbar-thumb {
                        background: rgba(59, 130, 246, 0.4);
                        border-radius: 9999px;
                        border: 1px solid rgba(255, 255, 255, 0.1);
                    }
                    .custom-upgrade-scrollbar::-webkit-scrollbar-thumb:hover {
                        background: rgba(59, 130, 246, 0.75);
                    }
                `}</style>

                {/* Decorative Sparkles & Ambient Glow */}
                <div className='absolute top-0 left-0 right-0 h-80 w-full overflow-hidden [mask-image:radial-gradient(50%_50%,white,transparent)] pointer-events-none z-0'>
                    <SparklesComp
                        id='vps-upgrade-sparkles'
                        density={1200}
                        direction='bottom'
                        speed={1}
                        color='#FFFFFF'
                        className='absolute inset-x-0 bottom-0 h-full w-full [mask-image:radial-gradient(50%_50%,white,transparent_85%)]'
                    />
                </div>

                <div
                    className='absolute top-0 left-[10%] right-[10%] w-[80%] h-full z-0 pointer-events-none'
                    style={{
                        backgroundImage: `radial-gradient(circle at center, #206ce8 0%, transparent 70%)`,
                        opacity: 0.35,
                        mixBlendMode: 'screen',
                    }}
                />

                <LoadingOverlay visible={loading} overlayBlur={2} />

                {/* Header with Title and Close Button */}
                <div className='relative z-20 flex items-center justify-between px-6 pt-5 pb-3 border-b border-white/[0.08]'>
                    <div className='flex items-center gap-3'>
                        <div className='w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0 shadow-inner'>
                            <SparklesIcon className='w-5 h-5' />
                        </div>
                        <div>
                            <h3 className='text-base font-bold text-white font-sans flex items-center gap-2'>
                                Upgrade VPS Plan
                                {upgradeData && (
                                    <span className='text-xs font-mono font-normal text-gray-400'>
                                        ({upgradeData.server.name})
                                    </span>
                                )}
                            </h3>
                            <p className='text-xs text-gray-400 font-sans mt-0.5'>
                                Scale up vCPU, RAM, and storage allocation with seamless VM expansion
                            </p>
                        </div>
                    </div>

                    <div className='flex items-center gap-3'>
                        {/* Current User Bolts Pill */}
                        <div className='hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-900/90 border border-neutral-700/80 text-xs font-mono font-medium'>
                            <BoltSvgIcon className='w-3.5 h-3.5 text-amber-400' />
                            <span className='text-gray-300'>Balance:</span>
                            <span className='text-amber-400 font-bold'>
                                <NumberFlow value={userCredits} format={{ minimumFractionDigits: 0, maximumFractionDigits: 2 }} /> BOLTs
                            </span>
                        </div>

                        <button
                            type='button'
                            onClick={() => {
                                if (upgradeComplete) onSuccess()
                                onClose()
                            }}
                            className='p-1.5 rounded-full bg-neutral-900/80 hover:bg-neutral-800 text-gray-400 hover:text-white border border-neutral-700/60 transition cursor-pointer'
                        >
                            <XMarkIcon className='w-5 h-5' />
                        </button>
                    </div>
                </div>

                {/* Multi-Screen Step Switch Pills */}
                {!upgradeComplete && (
                    <div className='relative z-20 flex justify-center mt-3 mb-2 px-6'>
                        <div className='relative z-10 flex w-fit rounded-full bg-neutral-900/90 border border-gray-700/80 p-1 backdrop-blur-md'>
                            {STEP_TITLES.map(s => {
                                const isActive = step === s.num
                                const isAccessible = s.num <= step || (s.num === step + 1 && !!selectedPlan)
                                return (
                                    <button
                                        key={s.num}
                                        type='button'
                                        disabled={!isAccessible}
                                        onClick={() => goToStep(s.num)}
                                        className={cn(
                                            'relative z-10 w-fit h-8 rounded-full sm:px-4 px-2.5 text-xs font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5',
                                            isActive
                                                ? 'text-white font-bold'
                                                : isAccessible
                                                ? 'text-gray-400 hover:text-gray-200'
                                                : 'text-gray-600 cursor-not-allowed'
                                        )}
                                    >
                                        {isActive && (
                                            <motion.span
                                                layoutId='upgradeStepSwitch'
                                                className='absolute top-0 left-0 h-8 w-full rounded-full border-2 shadow-sm shadow-blue-600 border-blue-500 bg-gradient-to-t from-blue-600 to-blue-500'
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
                )}

                {/* Error Banner */}
                {error && (
                    <div className='relative z-20 mx-6 mt-3 p-3 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between gap-3'>
                        <div className='flex items-center gap-2'>
                            <ExclamationTriangleIcon className='w-4 h-4 shrink-0 text-rose-400' />
                            <span>{error}</span>
                        </div>
                        <button
                            type='button'
                            onClick={() => setError(null)}
                            className='text-rose-400 hover:text-rose-200'
                        >
                            <XMarkIcon className='w-4 h-4' />
                        </button>
                    </div>
                )}

                {/* Content Area */}
                <div className='relative z-10 px-6 py-3 min-h-[400px] flex flex-col justify-between overflow-y-auto max-h-[70vh] custom-upgrade-scrollbar'>
                    {upgradeComplete ? (
                        /* SUCCESS SCREEN */
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className='py-8 flex flex-col items-center justify-center text-center space-y-5 my-auto'
                        >
                            <div className='relative'>
                                <div className='w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 shadow-[0_0_50px_rgba(16,185,129,0.4)]'>
                                    <CheckCircleIcon className='w-12 h-12' />
                                </div>
                                <div className='absolute -inset-1 rounded-full border border-emerald-400/40 animate-ping opacity-30 pointer-events-none' />
                            </div>

                            <div className='space-y-2 max-w-md'>
                                <h3 className='text-2xl font-extrabold text-white tracking-tight'>
                                    VPS Upgrade Completed!
                                </h3>
                                <p className='text-sm text-gray-300 font-sans leading-relaxed'>
                                    {successMessage}
                                </p>
                            </div>

                            <div className='p-4 rounded-2xl bg-neutral-900/80 border border-neutral-700/80 max-w-md w-full space-y-2 text-xs font-sans text-left'>
                                <div className='flex items-center justify-between text-gray-300'>
                                    <span className='text-gray-400'>New Plan:</span>
                                    <span className='font-bold text-white'>{selectedPlan?.name}</span>
                                </div>
                                <div className='flex items-center justify-between text-gray-300'>
                                    <span className='text-gray-400'>Allocated Specs:</span>
                                    <span className='font-mono font-semibold text-emerald-400'>
                                        {selectedPlan?.cpu} vCPU · {((selectedPlan?.ram ?? 0) / 1024).toFixed(0)} GB RAM · {selectedPlan?.disk} GB SSD
                                    </span>
                                </div>
                                <div className='flex items-center justify-between text-gray-300 border-t border-neutral-800 pt-2'>
                                    <span className='text-gray-400'>Reboot Status:</span>
                                    <span className='text-blue-400 font-semibold flex items-center gap-1'>
                                        <ArrowPathIcon className='w-3.5 h-3.5 animate-spin' /> Restarting VM in background
                                    </span>
                                </div>
                            </div>

                            <button
                                type='button'
                                onClick={handleFinishSuccess}
                                className='mt-2 px-8 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-sm shadow-xl shadow-blue-900/50 border border-blue-400 cursor-pointer active:scale-95 transition-all'
                            >
                                Done & Refresh Overview
                            </button>
                        </motion.div>
                    ) : upgradeData && (
                        <AnimatePresence mode='wait' custom={dir}>
                            {/* SCREEN 1: SELECT PLAN */}
                            {step === 1 && (
                                <motion.div
                                    key='step-1-plans'
                                    custom={dir}
                                    variants={stepVariants}
                                    initial='enter'
                                    animate='center'
                                    exit='exit'
                                    className='space-y-4'
                                >
                                    {/* Current Plan Overview Card */}
                                    <div className='p-3.5 rounded-2xl bg-neutral-900/80 border border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3'>
                                        <div>
                                            <div className='flex items-center gap-2'>
                                                <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>
                                                    Current Active Plan
                                                </span>
                                                <span className={cn(
                                                    'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border',
                                                    isFreeTier
                                                        ? 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                                                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                                )}>
                                                    {isFreeTier ? 'FREE (72h Cycle)' : 'PAID (30-Day Cycle)'}
                                                </span>
                                            </div>
                                            <div className='font-bold text-sm text-white mt-1'>
                                                {upgradeData.server.current_plan?.name || (isFreeTier ? 'Free Tier VPS' : 'Custom Plan')}
                                            </div>
                                        </div>

                                        <div className='flex items-center gap-3 text-xs font-mono text-gray-300'>
                                            <div className='flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-lg border border-neutral-800'>
                                                <CpuChipIcon className='w-3.5 h-3.5 text-blue-400' />
                                                <span>{upgradeData.server.current_specs.cpu} vCPU</span>
                                            </div>
                                            <div className='flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-lg border border-neutral-800'>
                                                <ServerIcon className='w-3.5 h-3.5 text-indigo-400' />
                                                <span>{(upgradeData.server.current_specs.ram / 1024).toFixed(0)} GB RAM</span>
                                            </div>
                                            <div className='flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-lg border border-neutral-800'>
                                                <CircleStackIcon className='w-3.5 h-3.5 text-purple-400' />
                                                <span>{upgradeData.server.current_specs.disk} GB SSD</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Plans Selection Header */}
                                    <div className='flex items-center justify-between px-1'>
                                        <span className='text-xs font-bold uppercase tracking-wider text-gray-400'>
                                            Available Upgrade Tiers ({upgradeData.upgrade_plans.length})
                                        </span>
                                        {isFreeTier && (
                                            <span className='text-xs text-blue-400 font-medium'>
                                                ✨ Upgrading converts your VPS to a 30-Day Paid server
                                            </span>
                                        )}
                                    </div>

                                    {/* Plans Grid */}
                                    {upgradeData.upgrade_plans.length === 0 ? (
                                        <div className='p-8 rounded-2xl bg-neutral-900/50 border border-neutral-800 text-center space-y-2'>
                                            <SparklesIcon className='w-8 h-8 text-amber-400 mx-auto' />
                                            <h4 className='text-sm font-bold text-white'>Maximum Plan Reached</h4>
                                            <p className='text-xs text-gray-400 max-w-sm mx-auto'>
                                                This VPS is currently running the highest available tier plan on this hypervisor node.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5'>
                                            {upgradeData.upgrade_plans.map(plan => {
                                                const isSelected = selectedPlanId === plan.id
                                                const ramGb = (plan.ram / 1024).toFixed(0)
                                                return (
                                                    <div
                                                        key={plan.id}
                                                        onClick={() => setSelectedPlanId(plan.id)}
                                                        className={cn(
                                                            'relative p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between text-left group',
                                                            isSelected
                                                                ? 'bg-blue-950/30 border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.3)] ring-1 ring-blue-500'
                                                                : 'bg-neutral-900/60 hover:bg-neutral-900/90 border-white/[0.08] hover:border-neutral-600'
                                                        )}
                                                    >
                                                        {/* Top row: Plan Name + Checkmark */}
                                                        <div>
                                                            <div className='flex items-center justify-between'>
                                                                <h4 className='font-bold text-sm text-white group-hover:text-blue-300 transition-colors'>
                                                                    {plan.name}
                                                                </h4>
                                                                <div className={cn(
                                                                    'w-5 h-5 rounded-full flex items-center justify-center border transition-all',
                                                                    isSelected
                                                                        ? 'bg-blue-500 border-blue-400 text-white'
                                                                        : 'border-neutral-700 bg-neutral-800 text-transparent'
                                                                )}>
                                                                    <CheckCircleIcon className='w-4 h-4' />
                                                                </div>
                                                            </div>
                                                            <p className='text-[11px] text-gray-400 mt-1 line-clamp-2 leading-relaxed'>
                                                                {plan.description}
                                                            </p>

                                                            {/* Specs Chips */}
                                                            <div className='mt-3 space-y-1.5'>
                                                                <div className='flex items-center justify-between text-xs font-mono text-gray-300 bg-black/30 px-2.5 py-1.5 rounded-lg border border-neutral-800/80'>
                                                                    <span className='flex items-center gap-1.5 text-gray-400'>
                                                                        <CpuChipIcon className='w-3.5 h-3.5 text-blue-400' /> Cores
                                                                    </span>
                                                                    <span className='font-bold text-white'>
                                                                        {plan.cpu} vCPU
                                                                        {plan.diff.cpu > 0 && (
                                                                            <span className='ml-1 text-[10px] text-emerald-400 font-semibold'>
                                                                                (+{plan.diff.cpu})
                                                                            </span>
                                                                        )}
                                                                    </span>
                                                                </div>

                                                                <div className='flex items-center justify-between text-xs font-mono text-gray-300 bg-black/30 px-2.5 py-1.5 rounded-lg border border-neutral-800/80'>
                                                                    <span className='flex items-center gap-1.5 text-gray-400'>
                                                                        <ServerIcon className='w-3.5 h-3.5 text-indigo-400' /> RAM
                                                                    </span>
                                                                    <span className='font-bold text-white'>
                                                                        {ramGb} GB
                                                                        {plan.diff.ram > 0 && (
                                                                            <span className='ml-1 text-[10px] text-emerald-400 font-semibold'>
                                                                                (+{(plan.diff.ram / 1024).toFixed(0)} GB)
                                                                            </span>
                                                                        )}
                                                                    </span>
                                                                </div>

                                                                <div className='flex items-center justify-between text-xs font-mono text-gray-300 bg-black/30 px-2.5 py-1.5 rounded-lg border border-neutral-800/80'>
                                                                    <span className='flex items-center gap-1.5 text-gray-400'>
                                                                        <CircleStackIcon className='w-3.5 h-3.5 text-purple-400' /> NVMe SSD
                                                                    </span>
                                                                    <span className='font-bold text-white'>
                                                                        {plan.disk} GB
                                                                        {plan.diff.disk > 0 && (
                                                                            <span className='ml-1 text-[10px] text-emerald-400 font-semibold'>
                                                                                (+{plan.diff.disk} GB)
                                                                            </span>
                                                                        )}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Bottom: Upgrade Price Diff */}
                                                        <div className='mt-4 pt-3 border-t border-neutral-800/80 flex items-center justify-between'>
                                                            <span className='text-[10px] uppercase font-semibold text-gray-400'>
                                                                Upgrade Cost
                                                            </span>
                                                            <div className='flex items-center gap-1 font-mono text-xs font-bold text-amber-400'>
                                                                <BoltSvgIcon className='w-3.5 h-3.5' />
                                                                <span>{plan.upgrade_cost.toFixed(2)} BOLTs</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}
                                </motion.div>
                            )}

                            {/* SCREEN 2: REVIEW SPECS */}
                            {step === 2 && selectedPlan && (
                                <motion.div
                                    key='step-2-review'
                                    custom={dir}
                                    variants={stepVariants}
                                    initial='enter'
                                    animate='center'
                                    exit='exit'
                                    className='space-y-4 font-sans'
                                >
                                    <div className='text-xs text-gray-400 text-left px-1'>
                                        Carefully inspect the hardware difference between your current VPS and the upgraded tier:
                                    </div>

                                    {/* Side by side comparison table */}
                                    <div className='overflow-hidden rounded-2xl border border-white/[0.08] bg-neutral-900/70'>
                                        <table className='w-full text-left border-collapse text-xs'>
                                            <thead>
                                                <tr className='border-b border-white/[0.08] bg-black/40 text-gray-400'>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px]'>Resource</th>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px]'>Current Specs</th>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px] text-blue-400'>
                                                        Upgraded ({selectedPlan.name})
                                                    </th>
                                                    <th className='py-3 px-4 font-semibold uppercase tracking-wider text-[10px] text-right'>Net Improvement</th>
                                                </tr>
                                            </thead>
                                            <tbody className='divide-y divide-white/[0.04] font-mono'>
                                                <tr className='hover:bg-white/[0.02]'>
                                                    <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'>
                                                        <CpuChipIcon className='w-4 h-4 text-blue-400' /> CPU Cores
                                                    </td>
                                                    <td className='py-3 px-4 text-gray-400'>
                                                        {upgradeData.server.current_specs.cpu} vCPU
                                                    </td>
                                                    <td className='py-3 px-4 text-white font-bold'>
                                                        {selectedPlan.cpu} vCPU
                                                    </td>
                                                    <td className='py-3 px-4 text-right font-bold text-emerald-400'>
                                                        +{selectedPlan.diff.cpu} vCPU
                                                    </td>
                                                </tr>

                                                <tr className='hover:bg-white/[0.02]'>
                                                    <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'>
                                                        <ServerIcon className='w-4 h-4 text-indigo-400' /> Memory (RAM)
                                                    </td>
                                                    <td className='py-3 px-4 text-gray-400'>
                                                        {(upgradeData.server.current_specs.ram / 1024).toFixed(0)} GB
                                                    </td>
                                                    <td className='py-3 px-4 text-white font-bold'>
                                                        {(selectedPlan.ram / 1024).toFixed(0)} GB
                                                    </td>
                                                    <td className='py-3 px-4 text-right font-bold text-emerald-400'>
                                                        +{(selectedPlan.diff.ram / 1024).toFixed(0)} GB
                                                    </td>
                                                </tr>

                                                <tr className='hover:bg-white/[0.02]'>
                                                    <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'>
                                                        <CircleStackIcon className='w-4 h-4 text-purple-400' /> Disk Storage
                                                    </td>
                                                    <td className='py-3 px-4 text-gray-400'>
                                                        {upgradeData.server.current_specs.disk} GB SSD
                                                    </td>
                                                    <td className='py-3 px-4 text-white font-bold'>
                                                        {selectedPlan.disk} GB SSD
                                                    </td>
                                                    <td className='py-3 px-4 text-right font-bold text-emerald-400'>
                                                        +{selectedPlan.diff.disk} GB
                                                    </td>
                                                </tr>

                                                <tr className='hover:bg-white/[0.02]'>
                                                    <td className='py-3 px-4 font-sans font-medium text-gray-300 flex items-center gap-2'>
                                                        <BoltSvgIcon className='w-4 h-4 text-amber-400' /> Billing Cycle
                                                    </td>
                                                    <td className='py-3 px-4 text-gray-400 font-sans'>
                                                        {isFreeTier ? '72-Hour Free Activity' : '30-Day Paid Cycle'}
                                                    </td>
                                                    <td className='py-3 px-4 text-amber-300 font-sans font-semibold'>
                                                        30-Day Paid Cycle
                                                    </td>
                                                    <td className='py-3 px-4 text-right font-sans font-semibold text-emerald-400'>
                                                        {isFreeTier ? 'No Link Renewals' : 'Preserved Date'}
                                                    </td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Security & Reboot Notice Cards */}
                                    <div className='grid grid-cols-1 md:grid-cols-2 gap-3 text-left'>
                                        <div className='p-3.5 rounded-2xl bg-neutral-900/60 border border-neutral-800 flex items-start gap-3'>
                                            <div className='p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0'>
                                                <ShieldCheckIcon className='w-5 h-5' />
                                            </div>
                                            <div>
                                                <h5 className='font-bold text-white text-xs'>Zero Data Loss Guarantee</h5>
                                                <p className='text-[11px] text-gray-400 mt-0.5 leading-relaxed'>
                                                    All your data, custom configs, and installed software will remain untouched. Disks are expanded without shrinking partitions.
                                                </p>
                                            </div>
                                        </div>

                                        <div className='p-3.5 rounded-2xl bg-neutral-900/60 border border-neutral-800 flex items-start gap-3'>
                                            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0'>
                                                <ArrowPathIcon className='w-5 h-5' />
                                            </div>
                                            <div>
                                                <h5 className='font-bold text-white text-xs'>Automated Safe Reboot</h5>
                                                <p className='text-[11px] text-gray-400 mt-0.5 leading-relaxed'>
                                                    A safe reboot is automatically executed upon confirmation so your guest OS immediately recognizes the new vCPUs, RAM, and disk blocks.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* SCREEN 3: CHECKOUT & CONFIRM */}
                            {step === 3 && selectedPlan && (
                                <motion.div
                                    key='step-3-checkout'
                                    custom={dir}
                                    variants={stepVariants}
                                    initial='enter'
                                    animate='center'
                                    exit='exit'
                                    className='space-y-4 font-sans'
                                >
                                    {/* Summary Card */}
                                    <div className='p-4 rounded-2xl bg-gradient-to-r from-blue-950/30 via-neutral-900/90 to-neutral-900/90 border border-blue-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left'>
                                        <div>
                                            <span className='text-[10px] font-bold uppercase tracking-wider text-blue-400'>
                                                Selected Target Tier
                                            </span>
                                            <h4 className='text-lg font-bold text-white mt-0.5'>
                                                {selectedPlan.name}
                                            </h4>
                                            <p className='text-xs text-gray-400 mt-0.5 font-mono'>
                                                {selectedPlan.cpu} Cores · {((selectedPlan.ram) / 1024).toFixed(0)} GB RAM · {selectedPlan.disk} GB Storage
                                            </p>
                                        </div>
                                        <div className='text-right'>
                                            <span className='text-[10px] uppercase font-semibold text-gray-400 block'>
                                                Upgrade Fee
                                            </span>
                                            <span className='text-xl font-extrabold font-mono text-amber-400 flex items-center gap-1.5 justify-end'>
                                                <BoltSvgIcon className='w-5 h-5' />
                                                <NumberFlow value={upgradeCost} format={{ minimumFractionDigits: 2 }} /> BOLTs
                                            </span>
                                        </div>
                                    </div>

                                    {/* Balance Breakdown */}
                                    <div className='p-4 rounded-2xl bg-neutral-900/80 border border-neutral-800 space-y-2.5 text-xs text-left'>
                                        <div className='flex items-center justify-between text-gray-300'>
                                            <span className='text-gray-400'>Your Current Balance:</span>
                                            <span className='font-mono font-semibold text-white'>
                                                {userCredits.toFixed(2)} BOLTs
                                            </span>
                                        </div>

                                        <div className='flex items-center justify-between text-gray-300'>
                                            <span className='text-gray-400'>Upgrade Deduction:</span>
                                            <span className='font-mono font-semibold text-rose-400'>
                                                - {upgradeCost.toFixed(2)} BOLTs
                                            </span>
                                        </div>

                                        <div className='flex items-center justify-between border-t border-neutral-800 pt-2.5 font-bold'>
                                            <span className='text-gray-200'>Remaining Balance After Upgrade:</span>
                                            <span className={cn(
                                                'font-mono text-sm',
                                                hasEnoughBolts ? 'text-emerald-400' : 'text-rose-400'
                                            )}>
                                                {(userCredits - upgradeCost).toFixed(2)} BOLTs
                                            </span>
                                        </div>
                                    </div>

                                    {/* Shortfall Alert & Earn BOLTs action */}
                                    {!hasEnoughBolts && (
                                        <div className='p-4 rounded-2xl bg-amber-950/40 border border-amber-500/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-left animate-pulse'>
                                            <div className='flex items-center gap-3'>
                                                <div className='p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0'>
                                                    <BoltSvgIcon className='w-5 h-5' />
                                                </div>
                                                <div>
                                                    <h5 className='font-bold text-amber-300 text-xs'>
                                                        Insufficient BOLTs Balance
                                                    </h5>
                                                    <p className='text-[11px] text-amber-200/80 mt-0.5'>
                                                        You need <span className='font-mono font-bold text-white'>{boltsShortfall.toFixed(2)} more BOLTs</span> to finalize this upgrade.
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type='button'
                                                onClick={handleEarnBolts}
                                                className='py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs shadow-md border border-amber-300 cursor-pointer active:scale-95 transition-all whitespace-nowrap'
                                            >
                                                Earn BOLTs Now
                                            </button>
                                        </div>
                                    )}

                                    {/* Confirmation notice */}
                                    <div className='p-3 rounded-xl bg-black/40 border border-neutral-800/80 text-[11px] text-gray-400 text-left flex items-center gap-2'>
                                        <RocketLaunchIcon className='w-4 h-4 text-blue-400 shrink-0' />
                                        <span>
                                            Clicking confirm will charge your account and trigger an instant VM hardware reconfiguration with automatic reboot.
                                        </span>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    )}
                </div>

                {/* Bottom Navigation Toolbar */}
                {!upgradeComplete && (
                    <div className='relative z-20 flex items-center justify-between px-6 py-4 border-t border-white/[0.08] bg-black/60 backdrop-blur-md'>
                        {/* Left action: Back button */}
                        {step > 1 ? (
                            <button
                                type='button'
                                disabled={submitting}
                                onClick={() => goToStep(step - 1)}
                                className='py-2 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-gray-300 hover:text-white border border-neutral-700 font-bold text-xs transition cursor-pointer flex items-center gap-1.5'
                            >
                                <ArrowLeftIcon className='w-3.5 h-3.5' />
                                <span>Back</span>
                            </button>
                        ) : (
                            <button
                                type='button'
                                disabled={submitting}
                                onClick={onClose}
                                className='py-2 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-gray-400 hover:text-white border border-neutral-800 font-medium text-xs transition cursor-pointer'
                            >
                                Cancel
                            </button>
                        )}

                        {/* Right action: Next or Confirm */}
                        <div className='flex items-center gap-3'>
                            {step < 3 ? (
                                <button
                                    type='button'
                                    disabled={!selectedPlan || submitting}
                                    onClick={() => goToStep(step + 1)}
                                    className='py-2.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-lg shadow-blue-900/40 border border-blue-400 transition cursor-pointer flex items-center gap-1.5 active:scale-95'
                                >
                                    <span>{step === 1 ? 'Review Specs Diff' : 'Proceed to Checkout'}</span>
                                    <ArrowRightIcon className='w-3.5 h-3.5' />
                                </button>
                            ) : (
                                <button
                                    type='button'
                                    disabled={!hasEnoughBolts || submitting}
                                    onClick={handleExecuteUpgrade}
                                    className='py-2.5 px-6 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:via-indigo-500 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-xl shadow-blue-900/50 border border-blue-400 transition cursor-pointer flex items-center gap-2 active:scale-95'
                                >
                                    {submitting ? (
                                        <>
                                            <ArrowPathIcon className='w-4 h-4 animate-spin text-white' />
                                            <span>Applying Upgrade & Rebooting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <SparklesIcon className='w-4 h-4 text-amber-300' />
                                            <span>Confirm Upgrade ({upgradeCost.toFixed(0)} BOLTs) & Restart</span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    )
}

export default VpsUpgradeModal
