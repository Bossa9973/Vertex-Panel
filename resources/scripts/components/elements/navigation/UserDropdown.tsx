import { useEffect, useState } from 'react'
import { useStoreState } from '@/state'
import { getInitials } from '@/util/helpers'
import { CpuChipIcon, ArrowLeftOnRectangleIcon, UserIcon } from '@heroicons/react/24/outline'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import { Avatar } from '@mantine/core'
import NumberFlow from '@number-flow/react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'

import Menu from '@/components/elements/Menu'
import { usePageVisibility } from '@/util/usePageVisibility'

interface Props {
    logout: () => void
}

const UserDropdown = ({ logout }: Props) => {
    const user = useStoreState(state => state.user.data)
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideBilling = isHiddenFromCurrentUser('billing')
    const isDark = useStoreState(state => state.settings.data?.theme !== 'light')
    const navigate = useNavigate()
    const { t: tAuth } = useTranslation('auth')
    const { t: tStrings } = useTranslation('strings')
    const [boltsPulse, setBoltsPulse] = useState(false)

    useEffect(() => {
        let timer: number | null = null
        const onPulse = () => {
            setBoltsPulse(true)
            if (timer) window.clearTimeout(timer)
            timer = window.setTimeout(() => setBoltsPulse(false), 520)
        }
        window.addEventListener('vertex:bolts-pulse', onPulse)
        return () => {
            window.removeEventListener('vertex:bolts-pulse', onPulse)
            if (timer) window.clearTimeout(timer)
        }
    }, [])

    const adminLabel = tStrings('admin_cp') && !tStrings('admin_cp').includes('admin_cp') ? tStrings('admin_cp') : 'Admin Control Panel'
    const signOutLabel = tAuth('sign_out') && !tAuth('sign_out').includes('sign_out') ? tAuth('sign_out') : 'Sign Out'

    if (!user) return null

    const pulseClasses = boltsPulse
        ? 'scale-110 ring-2 ring-blue-400 border-blue-400'
        : 'scale-100'

    return (
        <div className='hidden sm:flex items-center space-x-3.5'>
            {/* BOLT Balance Badge — Blue Liquid Glass */}
            {hideBilling ? (
                <div
                    data-bolts-counter='true'
                    className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-950/80 via-blue-900/40 to-neutral-950/90 text-white font-bold text-xs border border-blue-500/40 shadow-md shadow-blue-950/50 backdrop-blur-md font-sans transition-transform duration-300 ${pulseClasses}`}
                >
                    <BoltSvgIcon className='w-4 h-4 text-blue-400 shrink-0' />
                    <span className='font-sans font-extrabold tracking-tight text-white tabular-nums'>
                        <NumberFlow
                            value={user.credits ?? 0}
                            format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                        />
                    </span>
                    <span className='text-[10px] font-extrabold text-blue-400 font-sans tracking-wide uppercase'>BOLTs</span>
                </div>
            ) : (
                <Link
                    to='/credits'
                    data-bolts-counter='true'
                    className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-950/80 via-blue-900/40 to-neutral-950/90 hover:from-blue-900/90 hover:to-indigo-950/90 text-white font-bold text-xs transition-all duration-300 border border-blue-500/40 hover:border-blue-400 shadow-md shadow-blue-950/50 backdrop-blur-md cursor-pointer active:scale-95 group font-sans ${pulseClasses}`}
                    title='Click to top up account BOLTs'
                >
                    <BoltSvgIcon className='w-4 h-4 text-blue-400 shrink-0 group-hover:scale-110 transition-transform' />
                    <span className='font-sans font-extrabold tracking-tight text-white tabular-nums'>
                        <NumberFlow
                            value={user.credits ?? 0}
                            format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
                        />
                    </span>
                    <span className='text-[10px] font-extrabold text-blue-400 font-sans tracking-wide uppercase'>BOLTs</span>
                </Link>
            )}

            {/* User Dropdown */}
            <Menu width={240} position='bottom-end' withinPortal zIndex={9999} shadow='xl'>
                <Menu.Target>
                    <button className={`group flex items-center space-x-3 backdrop-blur-md rounded-2xl px-3 py-1.5 transition-all duration-200 cursor-pointer active:scale-95 ${isDark ? 'bg-neutral-900/60 hover:bg-neutral-800/80 border border-white/10 hover:border-white/20 shadow-md' : 'bg-white/80 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 shadow-xs'}`}>
                        <span className={`font-bold text-xs tracking-tight transition-colors ${isDark ? 'text-stone-200 group-hover:text-white' : 'text-slate-800 group-hover:text-slate-900'}`}>
                            {user.name}
                        </span>
                        <Avatar color='blue' size='sm' radius='xl' className='font-bold shadow-sm ring-2 ring-blue-500/40'>
                            {getInitials(user.name, ' ', 2)}
                        </Avatar>
                    </button>
                </Menu.Target>
                <Menu.Dropdown>
                    {/* User Header Details - Clicking user name opens /account */}
                    <div
                        onClick={() => navigate('/account')}
                        className={`px-3 py-2mb-1 border-b cursor-pointer transition-colors ${isDark ? 'border-white/10 hover:bg-white/5' : 'border-slate-200 hover:bg-slate-50'}`}
                        title='Click to manage profile and linked accounts'
                    >
                        <p className={`font-bold text-xs truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                            {user.name}
                        </p>
                        <p className='text-[11px] text-gray-400 truncate font-sans'>
                            {user.email}
                        </p>
                    </div>

                    <Menu.Item
                        icon={<UserIcon className='w-4 h-4 text-blue-400 shrink-0' />}
                        onClick={() => navigate('/account')}
                    >
                        <div className='flex items-center justify-between w-full font-sans'>
                            <span className={`font-semibold ${isDark ? 'text-stone-200' : 'text-slate-800'}`}>Account Profile</span>
                        </div>
                    </Menu.Item>

                    {!hideBilling && (
                        <Menu.Item
                            icon={<BoltSvgIcon className='w-4 h-4 text-blue-400 shrink-0' />}
                            onClick={() => navigate('/credits')}
                        >
                            <div className='flex items-center justify-between w-full font-sans'>
                                <span className={`font-semibold ${isDark ? 'text-stone-200' : 'text-slate-800'}`}>Billing & BOLTs</span>
                                <span className='text-[11px] font-sans font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20'>
                                    {(user.credits ?? 0).toFixed(2)} BOLTs
                                </span>
                            </div>
                        </Menu.Item>
                    )}

                    {user.rootAdmin && (
                        <>
                            <Menu.Divider />
                            <Menu.Item
                                icon={<CpuChipIcon className='w-4 h-4 text-blue-400 shrink-0' />}
                                onClick={() => navigate('/admin')}
                            >
                                <span className={`font-bold ${isDark ? 'text-stone-200' : 'text-slate-800'}`}>{adminLabel}</span>
                            </Menu.Item>
                        </>
                    )}

                    <Menu.Divider />

                    <Menu.Item
                        color='red'
                        icon={<ArrowLeftOnRectangleIcon className='w-4 h-4 text-rose-400 shrink-0' />}
                        onClick={logout}
                    >
                        <span className='font-bold'>{signOutLabel}</span>
                    </Menu.Item>
                </Menu.Dropdown>
            </Menu>
        </div>
    )
}

export default UserDropdown
