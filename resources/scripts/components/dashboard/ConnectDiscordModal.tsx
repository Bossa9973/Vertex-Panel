import React, { useState } from 'react'
import { Modal } from '@mantine/core'
import http from '@/api/http'
import { Sparkles } from '@/components/ui/sparkles'
import { VerticalCutReveal } from '@/components/ui/vertical-cut-reveal'
import {
    SparklesIcon,
    XMarkIcon,
    ArrowRightIcon,
    ShieldCheckIcon,
} from '@heroicons/react/24/outline'

interface Props {
    opened: boolean
    onClose: () => void
    onSuccess: (discordId: string, discordUsername: string) => void
    currentDiscordId?: string | null
}

export const ConnectDiscordModal: React.FC<Props> = ({
    opened,
    onClose,
    onSuccess,
    currentDiscordId,
}) => {
    const [discordInput, setDiscordInput] = useState(currentDiscordId || '')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!discordInput.trim()) {
            setError('Please enter a valid Discord User ID or Username.')
            return
        }

        setLoading(true)
        setError(null)
        try {
            const res = await http.post('/api/client/earn/connect-discord', {
                discord_id: discordInput.trim(),
                discord_username: discordInput.trim(),
            })

            if (res.data?.success) {
                onSuccess(res.data.data.discord_id, res.data.data.discord_username)
                onClose()
            }
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to connect Discord account. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    const handleOAuthClick = () => {
        window.location.href = '/auth/login/discord'
    }

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={null}
            size='lg'
            centered
            withCloseButton={false}
            padding={0}
            radius={24}
            styles={{
                modal: {
                    backgroundColor: '#000000',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0px 0px 80px 0px rgba(88, 101, 242, 0.3)',
                    overflow: 'hidden',
                },
                inner: {
                    padding: 0,
                },
                body: {
                    padding: 0,
                },
                overlay: {
                    backgroundColor: 'rgba(0, 0, 0, 0.85)',
                    backdropFilter: 'blur(16px)',
                },
            }}
        >
            <div className='relative bg-black min-h-[480px] text-white rounded-[24px] overflow-hidden p-6 md:p-8 font-sans'>
                {/* 1. Sparkles Top Layer */}
                <div className='absolute top-0 left-0 right-0 h-64 w-full overflow-hidden [mask-image:radial-gradient(50%_50%,white,transparent)] pointer-events-none z-0'>
                    <Sparkles
                        id='discord-modal-sparkles'
                        density={1200}
                        direction='bottom'
                        speed={1}
                        color='#5865F2'
                        className='absolute inset-x-0 bottom-0 h-full w-full [mask-image:radial-gradient(50%_50%,white,transparent_85%)]'
                    />
                </div>

                {/* 2. Glow Layer */}
                <div className='absolute left-1/2 top-[-100px] -translate-x-1/2 w-96 h-96 bg-[#5865F2]/[0.20] rounded-full blur-[100px] pointer-events-none z-0' />

                {/* Close Button */}
                <button
                    onClick={onClose}
                    className='absolute top-5 right-5 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/[0.15] flex items-center justify-center text-gray-300 hover:text-white transition cursor-pointer z-20'
                >
                    <XMarkIcon className='w-4 h-4' />
                </button>

                <div className='relative z-10 flex flex-col justify-between h-full'>
                    {/* Header */}
                    <div className='text-center max-w-md mx-auto mb-6'>
                        <div className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#5865F2]/[0.15] text-[#5865F2] border border-[#5865F2]/[0.30] mb-3 shadow-[0_0_15px_rgba(88,101,242,0.2)]'>
                            <SparklesIcon className='w-3.5 h-3.5' /> Community Rewards
                        </div>
                        <h2 className='text-2xl font-extrabold text-white tracking-tight mb-2'>
                            <VerticalCutReveal
                                splitBy='words'
                                staggerDuration={0.08}
                                staggerFrom='first'
                                containerClassName='justify-center gap-1.5'
                                transition={{
                                    type: 'spring',
                                    stiffness: 250,
                                    damping: 40,
                                    delay: 0,
                                }}
                            >
                                Link Discord Account
                            </VerticalCutReveal>
                        </h2>
                        <p className='text-xs text-gray-300 leading-relaxed font-sans'>
                            Link your Discord account to verify your community invite count, server boost status, and chat messages to claim free BOLTs!
                        </p>
                    </div>

                    {error && (
                        <div className='mb-4 p-3 rounded-xl bg-rose-500/[0.15] border border-rose-500/30 text-rose-300 text-xs font-semibold text-center'>
                            {error}
                        </div>
                    )}

                    {/* OAuth 1-Click Button */}
                    <div className='mb-6 p-6 rounded-2xl bg-neutral-900/80 border border-white/10 backdrop-blur-md shadow-lg text-center space-y-4'>
                        <div className='w-12 h-12 rounded-2xl bg-[#5865F2]/[0.20] border border-[#5865F2]/[0.30] flex items-center justify-center text-[#5865F2] mx-auto shadow-inner'>
                            <ShieldCheckIcon className='w-6 h-6' />
                        </div>
                        <div>
                            <h4 className='text-sm font-bold text-white'>
                                Verified Discord Connection
                            </h4>
                            <p className='text-xs text-gray-400 mt-1 max-w-sm mx-auto leading-relaxed'>
                                Authorize securely with your Discord account via OAuth. Manual ID entry is disabled to protect community rewards and prevent account impersonation.
                            </p>
                        </div>
                        <div className='pt-2'>
                            <button
                                type='button'
                                onClick={handleOAuthClick}
                                className='w-full py-3 px-6 rounded-xl bg-[#5865F2] hover:bg-[#4752C4] text-white text-xs font-bold shadow-lg shadow-[#5865F2]/[0.30] transition cursor-pointer flex items-center justify-center gap-2 active:scale-95'
                            >
                                Authorize via Discord <ArrowRightIcon className='w-4 h-4' />
                            </button>
                        </div>
                    </div>

                    <div className='flex items-center justify-center gap-2 text-[11px] text-gray-500 text-center pb-2'>
                        <ShieldCheckIcon className='w-3.5 h-3.5 text-[#5865F2] shrink-0' />
                        <span>Protected by Vertex OAuth Guard • Single-account binding</span>
                    </div>
                </div>
            </div>
        </Modal>
    )
}

export default ConnectDiscordModal
