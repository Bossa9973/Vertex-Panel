import React, { useEffect, useState } from 'react'
import { useStoreState, useStoreActions } from '@/state'
import PageContentBlock from '@/components/elements/PageContentBlock'
import http from '@/api/http'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import DiscordSvgIcon from '@/components/elements/DiscordSvgIcon'
import DiscordBoostIcon from '@/components/elements/DiscordBoostIcon'
import ConnectDiscordModal from '@/components/dashboard/ConnectDiscordModal'
import PageMaintenanceGuard from '@/components/elements/PageMaintenanceGuard'
import { motion } from 'framer-motion'
import { Modal } from '@mantine/core'
import useNotify from '@/util/useNotify'
import {
    UserGroupIcon,
    ChatBubbleLeftRightIcon,
    CheckCircleIcon,
    ArrowRightIcon,
    LinkIcon,
    GiftIcon,
    SparklesIcon,
    ExclamationTriangleIcon,
    XMarkIcon,
    CircleStackIcon,
    ServerIcon,
    CpuChipIcon,
} from '@heroicons/react/24/outline'

interface EarnTask {
    key: string
    title: string
    category: 'invites' | 'boosts' | 'messages'
    requirement_text: string
    target_count: number
    reward_bolts: number
    is_claimed: boolean
    claimed_at: string | null
    discord_id: string | null
    current_count?: number
    is_eligible?: boolean
    specs?: {
        plan_name: string
        invites: number
        bolts: number
        storage: string
        ram: string
        cpu: string
    }
}

export const EarnBoltsContainer: React.FC = () => {
    const notify = useNotify()
    const user = useStoreState(state => state.user.data)
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)

    const [tasks, setTasks] = useState<EarnTask[]>([])
    const [loading, setLoading] = useState(true)
    const [discordId, setDiscordId] = useState<string | null>((user as any)?.discord_id || null)
    const [discordUsername, setDiscordUsername] = useState<string | null>((user as any)?.discord_username || null)
    const [claimingKey, setClaimingKey] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'all' | 'invites' | 'boosts' | 'messages'>('all')
    const [connectModalOpen, setConnectModalOpen] = useState(false)
    const [activeEvent, setActiveEvent] = useState<any | null>(null)

    const fetchStatus = async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/client/earn/status')
            if (res.data?.data) {
                const data = res.data.data
                if (data.tasks) setTasks(data.tasks)
                if (data.active_2x_event) {
                    setActiveEvent(data.active_2x_event)
                } else {
                    setActiveEvent(null)
                }
                if (data.discord_id) {
                    setDiscordId(data.discord_id)
                    setConnectModalOpen(false)
                }
                if (data.discord_username) setDiscordUsername(data.discord_username)
            }
        } catch (err) {
            console.error('Failed to load earn tasks:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchStatus()
    }, [])

    const [warningTask, setWarningTask] = useState<EarnTask | null>(null)

    const onInitiateClaim = (task: EarnTask) => {
        if (task.is_claimed || claimingKey) return

        if (!discordId) {
            setConnectModalOpen(true)
            return
        }

        // Always warn user that claiming will reset their requirement counter to 0,
        // especially if there is a higher tier or if they have more progress.
        setWarningTask(task)
    }

    const executeClaim = async (task: EarnTask) => {
        setWarningTask(null)
        setClaimingKey(task.key)
        try {
            const res = await http.post('/api/client/earn/claim', {
                task_key: task.key,
                discord_id: discordId,
            })

            if (res.data?.success) {
                notify({
                    title: 'Reward Claimed!',
                    message: res.data.message || `Successfully claimed ${task.reward_bolts} BOLTs!`,
                    color: 'green',
                })
                if (res.data.data?.new_balance !== undefined) {
                    updateCredits(res.data.data.new_balance)
                }
                fetchStatus()
            }
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Failed to claim reward. Please verify your requirement eligibility.'
            notify({
                title: 'Claim Failed',
                message: msg,
                color: 'red',
            })
        } finally {
            setClaimingKey(null)
        }
    }

    const availableCategories = Array.from(new Set(tasks.map(t => t.category)))

    useEffect(() => {
        if (activeTab !== 'all' && !availableCategories.includes(activeTab)) {
            setActiveTab('all')
        }
    }, [tasks])

    const tabOptions: { id: 'all' | 'invites' | 'boosts' | 'messages'; label: string }[] = [
        { id: 'all', label: 'All Tasks' },
        ...(availableCategories.includes('invites') ? [{ id: 'invites' as const, label: 'Invites' }] : []),
        ...(availableCategories.includes('boosts') ? [{ id: 'boosts' as const, label: 'Server Boosts' }] : []),
        ...(availableCategories.includes('messages') ? [{ id: 'messages' as const, label: 'Chat Activity' }] : []),
    ]

    const filteredTasks = tasks.filter(t => activeTab === 'all' || t.category === activeTab)
    const totalAvailableBolts = tasks.filter(t => !t.is_claimed).reduce((sum, t) => sum + t.reward_bolts, 0)

    const formattedDiscordUser = discordUsername
        ? `@${discordUsername.replace(/^@/, '')}`
        : discordId
        ? `@${discordId}`
        : null

    return (
        <PageMaintenanceGuard pageKey='earn'>
            <PageContentBlock title='Earn Free BOLTs' showFlashKey='earn'>
                <div className='font-sans text-left pb-12'>

                    {/* HERO SECTION — Floating directly on page background */}
                    <div className='mt-8 mb-6 font-sans text-left'>
                        <div className='flex flex-wrap items-center gap-2.5 mb-3'>
                            <span className='bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono font-bold text-xs uppercase px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5'>
                                <GiftIcon className='w-3.5 h-3.5' /> COMMUNITY REWARDS
                            </span>
                            <span className='bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono font-bold text-xs uppercase px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5'>
                                <BoltSvgIcon className='w-3.5 h-3.5' /> {totalAvailableBolts.toLocaleString()} AVAILABLE
                            </span>
                        </div>

                        <h1 className='text-4xl font-semibold text-white tracking-tight max-w-xl font-sans'>
                            Earn Free BOLTs for Community Activity
                        </h1>
                        <p className='text-sm text-gray-400 max-w-md mt-2 font-normal leading-relaxed font-sans'>
                            Complete Discord community challenges, invite new members, boost our server, and chat to earn free BOLTs added directly to your account balance.
                        </p>
                    </div>

                    {/* LIVE 2X MULTIPLIER PROMO HERO BANNER */}
                    {activeEvent && (
                        <div className='relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-950/80 via-indigo-950/70 to-neutral-900/90 border border-purple-500/30 p-5 mb-6 shadow-2xl shadow-purple-950/40 backdrop-blur-xl'>
                            <div className='absolute -top-12 -left-12 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none animate-pulse' />
                            <div className='absolute -bottom-12 -right-12 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none' />

                            <div className='relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4'>
                                <div className='flex items-start gap-3.5'>
                                    <div className='w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/30 shrink-0'>
                                        <SparklesIcon className='w-6 h-6 animate-pulse' />
                                    </div>
                                    <div>
                                        <div className='flex flex-wrap items-center gap-2 mb-1'>
                                            <span className='inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/40 animate-pulse'>
                                                🔥 2X REWARDS ACTIVE
                                            </span>
                                            <span className='inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/10 text-gray-200 border border-white/[0.15]'>
                                                {activeEvent.reward_type === 'both' ? 'Invites & Boosts Doubled' : `${activeEvent.reward_type.toUpperCase()} Doubled`}
                                            </span>
                                        </div>
                                        <h2 className='text-lg md:text-xl font-extrabold text-white tracking-tight'>
                                            {activeEvent.title}
                                        </h2>
                                        <p className='text-xs text-gray-300 max-w-xl mt-1 leading-relaxed'>
                                            {activeEvent.description || 'Every new member you invite or server boost you add is doubled towards milestone claims! Earn BOLTs twice as fast!'}
                                        </p>
                                    </div>
                                </div>

                                {/* User Personal 2X Cap Progress */}
                                <div className='bg-neutral-900/80 border border-white/10 rounded-xl p-3 shrink-0 flex items-center gap-4 text-left'>
                                    <div>
                                        <span className='text-[10px] font-bold text-gray-400 uppercase tracking-wider block'>Your 2X Bonus Progress</span>
                                        <span className='text-sm font-black text-white font-mono'>
                                            {activeEvent.reward_type === 'boosts'
                                                ? `${activeEvent.user_bonus_boosts || 0} / ${activeEvent.bonus_cap_per_user} Boosts Doubled`
                                                : `${activeEvent.user_bonus_invites || 0} / ${activeEvent.bonus_cap_per_user} Invites Doubled`}
                                        </span>
                                        <span className='text-[10px] text-purple-300 block font-medium'>
                                            {activeEvent.reward_type === 'boosts'
                                                ? `${activeEvent.bonus_boosts_left ?? activeEvent.bonus_cap_per_user} bonus boosts remaining`
                                                : `${activeEvent.bonus_invites_left ?? activeEvent.bonus_cap_per_user} bonus invites remaining`}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Live Goal Progress Bar if goal set */}
                            {(activeEvent.goal_members || activeEvent.goal_boosts) && (
                                <div className='mt-4 pt-3 border-t border-purple-500/20 flex flex-wrap items-center gap-6 text-xs text-gray-300'>
                                    {activeEvent.goal_members && (
                                        <div className='flex items-center gap-2'>
                                            <span className='font-bold text-gray-400'>Server Member Goal:</span>
                                            <span className='font-mono font-bold text-white'>
                                                {(activeEvent.current_member_count || 0).toLocaleString()} / {activeEvent.goal_members.toLocaleString()}
                                            </span>
                                            <div className='w-24 bg-gray-800 rounded-full h-1.5 overflow-hidden'>
                                                <div
                                                    className='bg-purple-400 h-1.5 rounded-full'
                                                    style={{ width: `${Math.min(100, Math.round(((activeEvent.current_member_count || 0) / activeEvent.goal_members) * 100))}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                    {activeEvent.goal_boosts && (
                                        <div className='flex items-center gap-2'>
                                            <span className='font-bold text-gray-400'>Server Boost Goal:</span>
                                            <span className='font-mono font-bold text-pink-400'>
                                                {activeEvent.current_boost_count || 0} / {activeEvent.goal_boosts}
                                            </span>
                                            <div className='w-24 bg-gray-800 rounded-full h-1.5 overflow-hidden'>
                                                <div
                                                    className='bg-pink-400 h-1.5 rounded-full'
                                                    style={{ width: `${Math.min(100, Math.round(((activeEvent.current_boost_count || 0) / activeEvent.goal_boosts) * 100))}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* DISCORD CONNECTION — Glass Card Status Bar */}
                    <div className='flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/[0.06] mb-6 font-sans text-left backdrop-blur-sm'>
                        <div className='flex items-center gap-3'>
                            <UserGroupIcon className='w-5 h-5 text-gray-400 shrink-0' />
                            <span className='text-sm text-gray-300 font-sans'>
                                {formattedDiscordUser ? `Connected as ${formattedDiscordUser}` : 'Discord connection required to verify rewards'}
                            </span>
                            {discordId ? (
                                <span className='bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono shrink-0'>
                                    CONNECTED
                                </span>
                            ) : (
                                <span className='bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono shrink-0'>
                                    LINK REQUIRED
                                </span>
                            )}
                        </div>

                        <button
                            type='button'
                            onClick={() => setConnectModalOpen(true)}
                            className='px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 hover:border-white/20 text-gray-200 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 active:scale-95'
                        >
                            <DiscordSvgIcon className='w-3.5 h-3.5 text-[#5865F2] fill-current' />
                            <span>{discordId ? 'Manage Discord' : 'Connect Account'}</span>
                        </button>
                    </div>

                    {/* VERTEX FREE VPS PLANS REFERENCE CARD */}
                    <div className='mb-6 rounded-2xl bg-neutral-900/60 backdrop-blur-sm border border-white/[0.06] border-t border-t-blue-500/30 shadow-[0px_0px_120px_-20px_#0900ff] p-5 relative overflow-hidden'>
                        <div className='absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none z-0 rounded-2xl' />
                        <div className='relative z-10'>
                            <div className='flex flex-wrap items-center justify-between gap-3 mb-3'>
                                <div className='flex items-center gap-2'>
                                    <div className='w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400'>
                                        <BoltSvgIcon className='w-4 h-4' />
                                    </div>
                                    <div>
                                        <h3 className='text-sm font-bold text-white tracking-tight'>
                                            Vertex Free VPS Plans & Milestones
                                        </h3>
                                        <p className='text-[11px] text-gray-400'>
                                            Earn BOLTs by inviting members to Discord. Deploy and renew any VPS tier completely free!
                                        </p>
                                    </div>
                                </div>
                                <a
                                    href='https://discord.gg/freevps'
                                    target='_blank'
                                    rel='noreferrer'
                                    className='text-xs font-semibold text-blue-400 hover:text-blue-300 transition flex items-center gap-1'
                                >
                                    <span>Invite Friends</span>
                                    <ArrowRightIcon className='w-3 h-3' />
                                </a>
                            </div>

                            {/* 10 Plans Grid */}
                            <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 pt-2'>
                                {[
                                    { name: 'VPS Nano', invites: '5 invites', bolts: '1k bolts', storage: '100GB', ram: '13 GB DDR4', cpu: '3 Cores' },
                                    { name: 'VPS Micro', invites: '8 invites', bolts: '1.6k bolts', storage: '160GB', ram: '21 GB DDR4', cpu: '4 Cores' },
                                    { name: 'VPS Mini', invites: '10 invites', bolts: '2k bolts', storage: '200GB', ram: '25 GB DDR4', cpu: '6 Cores' },
                                    { name: 'VPS Small', invites: '12 invites', bolts: '2.4k bolts', storage: '240GB', ram: '30 GB DDR4', cpu: '6 Cores' },
                                    { name: 'VPS Medium', invites: '15 invites', bolts: '3k bolts', storage: '300GB', ram: '32 GB DDR4', cpu: '8 Cores' },
                                    { name: 'VPS Large', invites: '16 invites', bolts: '3.2k bolts', storage: '320GB', ram: '40 GB DDR4', cpu: '8 Cores' },
                                    { name: 'VPS XL', invites: '20 invites', bolts: '4k bolts', storage: '400GB', ram: '50 GB DDR4', cpu: '10 Cores' },
                                    { name: 'VPS XXL', invites: '25 invites', bolts: '5k bolts', storage: '500GB', ram: '64 GB DDR4', cpu: '10 Cores' },
                                    { name: 'VPS Jumbo', invites: '30 invites', bolts: '6k bolts', storage: '650GB', ram: '80 GB DDR4', cpu: '12 Cores' },
                                    { name: 'VPS Enterprise', invites: '40 invites', bolts: '8k bolts', storage: '800GB', ram: '96 GB DDR4', cpu: '16 Cores' },
                                ].map(p => (
                                    <div key={p.name} className='rounded-xl bg-black/50 border border-white/[0.04] p-3 text-left hover:border-blue-500/30 transition'>
                                        <div className='flex items-center justify-between text-xs font-bold text-white mb-1.5'>
                                            <span>{p.name}</span>
                                            <span className='text-[10px] font-mono text-amber-400 font-bold'>{p.bolts}</span>
                                        </div>
                                        <div className='text-[10px] text-gray-400 font-mono space-y-1'>
                                            <div className='flex items-center gap-1.5'>
                                                <UserGroupIcon className='w-3 h-3 text-purple-400 shrink-0' />
                                                <span>{p.invites}</span>
                                            </div>
                                            <div className='flex items-center gap-1.5'>
                                                <CircleStackIcon className='w-3 h-3 text-indigo-400 shrink-0' />
                                                <span>{p.storage}</span>
                                            </div>
                                            <div className='flex items-center gap-1.5'>
                                                <ServerIcon className='w-3 h-3 text-emerald-400 shrink-0' />
                                                <span>{p.ram}</span>
                                            </div>
                                            <div className='flex items-center gap-1.5'>
                                                <CpuChipIcon className='w-3 h-3 text-blue-400 shrink-0' />
                                                <span>{p.cpu}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* FILTER TABS & JOIN DISCORD CTA */}
                    {tabOptions.length > 1 && (
                        <div className='flex flex-wrap items-center justify-between gap-4 mt-4 mb-6 font-sans'>
                            {/* StepPillSwitch Filter Tabs */}
                            <div className='relative z-10 flex w-fit rounded-full bg-neutral-900/90 border border-gray-700/80 p-1 backdrop-blur-md'>
                                {tabOptions.map(tab => {
                                    const isActive = activeTab === tab.id
                                    return (
                                        <button
                                            key={tab.id}
                                            type='button'
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`relative z-10 w-fit h-8 rounded-full px-4 py-1 text-xs font-medium transition-all duration-200 cursor-pointer flex items-center gap-1.5 bg-transparent ${
                                                isActive ? 'text-white font-bold' : 'text-gray-400 hover:text-gray-200'
                                            }`}
                                        >
                                            {isActive && (
                                                <motion.span
                                                    layoutId='earnFilterSwitch'
                                                    className='absolute top-0 left-0 h-8 w-full rounded-full border-2 shadow-sm shadow-blue-600 border-blue-500 bg-gradient-to-t from-blue-600 to-blue-500'
                                                    transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
                                                />
                                            )}
                                            <span className='relative flex items-center gap-1.5'>
                                                {tab.label}
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>

                            {/* Join Official Discord Button */}
                            <a
                                href='https://discord.gg/freevps'
                                target='_blank'
                                rel='noreferrer'
                                className='bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 rounded-xl shadow-lg shadow-blue-800 text-white font-bold text-xs px-4 py-2 inline-flex items-center gap-2 transition cursor-pointer active:scale-95'
                            >
                                <span>Join Official Discord</span>
                                <ArrowRightIcon className='w-3.5 h-3.5' />
                            </a>
                        </div>
                    )}

                    {/* TASK CARDS GRID */}
                    <div className='relative'>
                        {!discordId && (
                            <div className='absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-black/80 backdrop-blur-md rounded-2xl border border-white/[0.06] text-center font-sans'>
                                <div className='w-12 h-12 rounded-xl bg-[#5865F2]/[0.20] border border-[#5865F2]/[0.40] flex items-center justify-center text-[#5865F2] mb-3 shadow-lg'>
                                    <UserGroupIcon className='w-6 h-6' />
                                </div>
                                <h3 className='text-lg font-bold text-white tracking-tight mb-1'>
                                    Discord Connection Required
                                </h3>
                                <p className='text-xs text-gray-400 max-w-md leading-relaxed mb-4 font-sans'>
                                    Link your Discord account to verify server invites, boost status, and chat activity rewards!
                                </p>
                                <button
                                    onClick={() => setConnectModalOpen(true)}
                                    className='bg-gradient-to-t from-blue-500 to-blue-600 border border-blue-500 rounded-xl shadow-lg shadow-blue-800 text-white font-bold text-xs px-5 py-2.5 inline-flex items-center gap-2 transition cursor-pointer active:scale-95'
                                >
                                    <LinkIcon className='w-4 h-4' /> Connect Discord Account Now
                                </button>
                            </div>
                        )}

                        <div className={!discordId ? 'filter blur-[4px] select-none pointer-events-none opacity-40 transition-all duration-300' : ''}>
                            {loading ? (
                                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
                                    {[1, 2, 3, 4, 5, 6].map(i => (
                                        <div key={i} className='h-52 rounded-2xl bg-white/[0.02] border border-white/[0.05] animate-pulse' />
                                    ))}
                                </div>
                            ) : tasks.length === 0 ? (
                                <div className='text-center py-16 px-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl'>
                                    <GiftIcon className='w-12 h-12 text-gray-500 mx-auto mb-3 opacity-60' />
                                    <h3 className='text-base font-bold text-white mb-1'>No Active Reward Challenges</h3>
                                    <p className='text-xs text-gray-400 max-w-sm mx-auto leading-relaxed'>
                                        There are no active community challenges available right now. Please check back soon or join our Discord community!
                                    </p>
                                </div>
                            ) : filteredTasks.length === 0 ? (
                                <div className='text-center py-12 px-4 bg-white/[0.02] border border-white/[0.05] rounded-2xl'>
                                    <p className='text-xs text-gray-400'>No active challenges in this category.</p>
                                </div>
                            ) : (
                                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 font-sans mb-8'>
                                    {filteredTasks.map(task => {
                                        const isClaimed = task.is_claimed
                                        const isClaiming = claimingKey === task.key
                                        const current = isClaimed ? task.target_count : (task.current_count ?? 0)
                                        const target = task.target_count
                                        const pct = Math.min(100, Math.round((current / target) * 100))

                                        let icon = <UserGroupIcon className='w-8 h-8 text-gray-500 mb-3' />
                                        if (task.category === 'boosts') {
                                            icon = <DiscordBoostIcon className='w-8 h-8 text-gray-500 mb-3' />
                                        } else if (task.category === 'messages') {
                                            icon = <ChatBubbleLeftRightIcon className='w-8 h-8 text-gray-500 mb-3' />
                                        }

                                        return (
                                            <div
                                                key={task.key}
                                                className='bg-neutral-900/60 backdrop-blur-sm border border-white/[0.06] border-t border-t-blue-500/30 rounded-2xl p-5 shadow-[0px_0px_120px_-20px_#0900ff] hover:border-blue-500/40 hover:shadow-[0px_0px_140px_-10px_#0900ff] transition-all duration-300 flex flex-col justify-between text-left relative group overflow-hidden'
                                            >
                                                <div className='absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none z-0 rounded-2xl' />
                                                <div className='relative z-10'>
                                                    {/* Header row with Icon & Top-Right Badge */}
                                                    <div className='flex items-start justify-between gap-3'>
                                                        <div>{icon}</div>
                                                        <span className='bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full text-[10px] px-2.5 py-1 font-semibold font-mono shrink-0 inline-flex items-center gap-1'>
                                                            <BoltSvgIcon className='w-3 h-3 text-amber-400' /> {task.reward_bolts.toLocaleString()}
                                                        </span>
                                                    </div>

                                                    {/* Title & Description */}
                                                    <h3 className='text-base font-semibold text-white tracking-tight'>
                                                        {task.title}
                                                    </h3>
                                                    <p className='text-xs text-gray-300 mt-0.5 mb-2 font-normal leading-relaxed'>
                                                        {task.requirement_text}
                                                    </p>

                                                    {/* Specs Pills for VPS Plans */}
                                                    {task.specs && (
                                                        <div className='flex flex-wrap items-center gap-1.5 mb-4'>
                                                            <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-blue-500/10 text-blue-300 border border-blue-500/20'>
                                                                <CircleStackIcon className='w-3 h-3 text-indigo-400 shrink-0' />
                                                                <span>{task.specs.storage}</span>
                                                            </span>
                                                            <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20'>
                                                                <ServerIcon className='w-3 h-3 text-emerald-400 shrink-0' />
                                                                <span>{task.specs.ram}</span>
                                                            </span>
                                                            <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'>
                                                                <CpuChipIcon className='w-3 h-3 text-blue-400 shrink-0' />
                                                                <span>{task.specs.cpu}</span>
                                                            </span>
                                                        </div>
                                                    )}

                                                    {/* Progress Label & Bar */}
                                                    <div className='space-y-1 mb-5'>
                                                        <div className='flex justify-between text-[10px] text-gray-500 font-sans'>
                                                            <span>Progress</span>
                                                            <span className='text-gray-400 font-mono'>
                                                                {current.toLocaleString()} / {target.toLocaleString()} ({pct}%)
                                                            </span>
                                                        </div>
                                                        <div className='w-full h-1 rounded-full bg-white/[0.06] overflow-hidden'>
                                                            <div
                                                                style={{ width: `${pct}%` }}
                                                                className={`h-full rounded-full transition-all duration-500 ${
                                                                    isClaimed || pct >= 100
                                                                        ? 'bg-emerald-400'
                                                                        : pct > 0
                                                                        ? 'bg-amber-400'
                                                                        : ''
                                                                }`}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Action Element at Bottom — NO heavy button background */}
                                                <div className='relative z-10'>
                                                    {isClaimed ? (
                                                        <div className='text-emerald-400 text-xs flex items-center gap-1.5 font-semibold py-1'>
                                                            <CheckCircleIcon className='w-4 h-4 text-emerald-400' />
                                                            <span>✓ Reward claimed · {task.reward_bolts.toLocaleString()} BOLTs</span>
                                                        </div>
                                                    ) : task.is_eligible ? (
                                                        <button
                                                            type='button'
                                                            onClick={() => onInitiateClaim(task)}
                                                            disabled={isClaiming}
                                                            className='text-blue-400 hover:text-blue-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer py-1 transition-colors'
                                                        >
                                                            <SparklesIcon className='w-4 h-4 text-amber-300 animate-pulse' />
                                                            <span>{isClaiming ? 'Verifying requirement...' : `Verify & Claim +${task.reward_bolts.toLocaleString()} BOLTs`}</span>
                                                        </button>
                                                    ) : (
                                                        <div className='text-gray-500 text-xs flex items-center gap-1.5 py-1'>
                                                            <span>→ In progress · {current.toLocaleString()}/{target.toLocaleString()}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Requirement Reset & Staff Policy Warning Modal */}
                {warningTask && (
                    <Modal
                        opened={!!warningTask}
                        onClose={() => setWarningTask(null)}
                        title={null}
                        size='lg'
                        centered
                        withCloseButton={false}
                        padding={0}
                        radius={24}
                        styles={{
                            modal: {
                                backgroundColor: '#0c0f18',
                                border: '1px solid rgba(239, 68, 68, 0.3)',
                                boxShadow: '0px 0px 80px 0px rgba(239, 68, 68, 0.25)',
                                overflow: 'hidden',
                            },
                            inner: { padding: 0 },
                            body: { padding: 0 },
                            overlay: {
                                backgroundColor: 'rgba(0, 0, 0, 0.85)',
                                backdropFilter: 'blur(16px)',
                            },
                        }}
                    >
                        <div className='relative bg-[#0c0f18] text-white rounded-[24px] overflow-hidden p-6 md:p-8 font-sans'>
                            <button
                                onClick={() => setWarningTask(null)}
                                className='absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/[0.15] flex items-center justify-center text-gray-300 hover:text-white transition cursor-pointer z-20'
                            >
                                <XMarkIcon className='w-4 h-4' />
                            </button>

                            <div className='relative z-10'>
                                <div className='w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4'>
                                    <ExclamationTriangleIcon className='w-6 h-6' />
                                </div>

                                <h2 className='text-2xl font-bold text-white tracking-tight mb-2'>
                                    Requirement Counter Reset Warning
                                </h2>

                                <p className='text-xs text-gray-300 leading-relaxed mb-4'>
                                    You are about to claim <strong className='text-white'>{warningTask.title}</strong> for{' '}
                                    <span className='text-amber-400 font-bold'>+{warningTask.reward_bolts.toLocaleString()} BOLTs</span>.
                                </p>

                                {(() => {
                                    const higherTier = tasks.find(
                                        t => t.category === warningTask.category && t.target_count > warningTask.target_count && !t.is_claimed
                                    )
                                    const cur = warningTask.current_count || 0
                                    const qualifiesForHigher = higherTier && cur >= higherTier.target_count

                                    return (
                                        <div className='space-y-3 mb-6'>
                                            {qualifiesForHigher ? (
                                                <div className='p-4 rounded-xl bg-amber-500/[0.15] border border-amber-500/30 text-amber-200 text-xs leading-relaxed'>
                                                    <strong className='font-bold text-amber-300 block mb-1'>
                                                        ⚠️ Higher Reward Available: You have {cur} {warningTask.category}!
                                                    </strong>
                                                    You already meet the requirement for{' '}
                                                    <strong className='text-white'>{higherTier.title}</strong> (+{higherTier.reward_bolts.toLocaleString()} BOLTs).{' '}
                                                    If you claim the smaller reward now, your {warningTask.category} will immediately be{' '}
                                                    <strong className='text-white underline'>reset to 0</strong> and you will <strong>NOT</strong> receive the higher reward without starting over.
                                                </div>
                                            ) : (
                                                <div className='p-3.5 rounded-xl bg-neutral-900 border border-neutral-800 text-gray-300 text-xs leading-relaxed'>
                                                    Notice: Claiming this reward will immediately reset your{' '}
                                                    <strong className='text-white'>{warningTask.category}</strong> count to{' '}
                                                    <strong className='text-white'>0</strong>.
                                                </div>
                                            )}

                                            <div className='p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] leading-relaxed'>
                                                <strong className='font-bold text-rose-400 block mb-0.5'>🛡️ Staff Support Policy</strong>
                                                Staff will <strong>NOT</strong> provide manual balance changes, refunds, or compensation if you claim a smaller reward instead of saving for the higher tier.
                                            </div>
                                        </div>
                                    )
                                })()}

                                <div className='flex items-center justify-end gap-3 pt-2 border-t border-white/10'>
                                    <button
                                        type='button'
                                        onClick={() => setWarningTask(null)}
                                        className='px-4 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 transition cursor-pointer'
                                    >
                                        Wait / Keep My Progress
                                    </button>
                                    <button
                                        type='button'
                                        onClick={() => executeClaim(warningTask)}
                                        className='px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-t from-red-600 to-rose-600 border border-rose-500 text-white shadow-lg shadow-rose-950/40 transition cursor-pointer active:scale-95'
                                    >
                                        I Understand, Claim & Reset to 0
                                    </button>
                                </div>
                            </div>
                        </div>
                    </Modal>
                )}

                {/* Connect Discord Modal */}
                <ConnectDiscordModal
                    opened={connectModalOpen}
                    onClose={() => setConnectModalOpen(false)}
                    currentDiscordId={discordId}
                    onSuccess={(newId, newUsername) => {
                        setDiscordId(newId)
                        setDiscordUsername(newUsername)
                        setConnectModalOpen(false)
                        fetchStatus()
                    }}
                />
            </PageContentBlock>
        </PageMaintenanceGuard>
    )
}

export default EarnBoltsContainer
