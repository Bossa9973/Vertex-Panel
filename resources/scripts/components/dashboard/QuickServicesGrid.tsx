import React from 'react'
import { Link } from 'react-router-dom'
import { CpuChipIcon, ServerIcon, CircleStackIcon, ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline'
import { DiscordSvgIcon } from '@/components/elements/DiscordSvgIcon'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'
import { usePageVisibility } from '@/util/usePageVisibility'

interface Props {
    onDeploy: () => void
}

const QuickServicesGrid = ({ onDeploy }: Props) => {
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideEarn = isHiddenFromCurrentUser('earn')
    const cardClassName = 'bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border border-white/[0.06] rounded-2xl p-5 shadow-[0px_0px_60px_-20px_rgba(9,0,255,0.2)] flex flex-col justify-between font-sans'

    return (
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
            {/* Support & Community (Discord) Card */}
            <div className={`${cardClassName} hover:border-[#5865F2]/[0.40] transition group`}>
                <div>
                    <div className='flex items-center justify-between mb-3'>
                        <div className='w-9 h-9 rounded-xl bg-[#5865F2]/[0.15] border border-[#5865F2]/[0.30] flex items-center justify-center text-[#5865F2] shadow-inner group-hover:scale-105 transition-transform'>
                            <DiscordSvgIcon className='w-5 h-5 fill-current' />
                        </div>
                        <span className='flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-semibold font-mono'>
                            <span className='w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse' /> 24/7 Live
                        </span>
                    </div>
                    <h3 className='text-sm font-bold text-white font-sans'>Support & Community</h3>
                    <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                        Join our Discord for instant 24/7 assistance, server announcements, and community help.
                    </p>
                </div>
                <div className='mt-4 space-y-2'>
                    <a
                        href='https://discord.gg/freevps'
                        target='_blank'
                        rel='noreferrer'
                        className='w-full py-2.5 px-3 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] text-white font-bold text-xs flex items-center justify-center gap-2 transition active:scale-95 shadow-md shadow-[#5865F2]/[0.25] font-sans'
                    >
                        <DiscordSvgIcon className='w-4 h-4 fill-current' />
                        <span>Join Discord Support</span>
                        <ArrowTopRightOnSquareIcon className='w-3.5 h-3.5 text-white/80' />
                    </a>
                    {!hideEarn && (
                        <Link
                            to='/earn'
                            className='w-full py-1.5 px-3 rounded-xl bg-neutral-950/70 hover:bg-neutral-800/80 border border-neutral-800 text-gray-300 hover:text-white text-xs font-semibold flex items-center justify-between transition group/btn font-sans'
                        >
                            <span className='flex items-center gap-1.5'>
                                <BoltSvgIcon className='w-3.5 h-3.5 text-amber-400' />
                                <span>Earn Free Credits</span>
                            </span>
                            <span className='text-[10px] text-blue-400 group-hover/btn:translate-x-0.5 transition-transform font-mono font-bold'>
                                Quests &rarr;
                            </span>
                        </Link>
                    )}
                </div>
            </div>

            {/* Cloud Server Quick Deploy */}
            <div className={`${cardClassName} hover:border-blue-500/40 transition group`}>
                <div>
                    <CpuChipIcon className='w-7 h-7 text-blue-400 mb-2' />
                    <h3 className='text-sm font-bold text-white'>Cloud Server</h3>
                    <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                        Scalable virtual machines in different datacenter locations.
                    </p>
                </div>
                <button
                    onClick={onDeploy}
                    className='mt-4 text-xs font-bold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 cursor-pointer transition bg-transparent border-0 p-0 shadow-none w-fit'
                >
                    Deploy Cloud Server &rarr;
                </button>
            </div>

            {/* Dedicated Server Quick Deploy */}
            <div className={`${cardClassName} hover:border-indigo-500/40 transition group`}>
                <div>
                    <ServerIcon className='w-7 h-7 text-indigo-400 mb-2' />
                    <h3 className='text-sm font-bold text-white'>Dedicated Server</h3>
                    <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                        Offers superior performance, control, and security for hosting.
                    </p>
                </div>
                <button
                    onClick={onDeploy}
                    className='mt-4 text-xs font-bold text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 cursor-pointer transition bg-transparent border-0 p-0 shadow-none w-fit'
                >
                    Deploy Dedicated &rarr;
                </button>
            </div>

            {/* Storage Server Quick Deploy */}
            <div className={`${cardClassName} hover:border-emerald-500/40 transition group`}>
                <div>
                    <CircleStackIcon className='w-7 h-7 text-emerald-400 mb-2' />
                    <h3 className='text-sm font-bold text-white'>Storage Server</h3>
                    <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                        Provides secure, scalable storage for large data management.
                    </p>
                </div>
                <button
                    onClick={onDeploy}
                    className='mt-4 text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 cursor-pointer transition bg-transparent border-0 p-0 shadow-none w-fit'
                >
                    Deploy Storage &rarr;
                </button>
            </div>
        </div>
    )
}

export default QuickServicesGrid
