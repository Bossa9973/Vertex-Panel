import React, { useEffect, useState } from 'react'
import { Modal } from '@mantine/core'
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck } from 'lucide-react'
import {
    SiteAdUnlockStatus,
    getSiteUnlockStatus,
    startSiteUnlockSession,
} from '@/api/sites'
import useNotify from '@/util/useNotify'

interface Props {
    opened: boolean
    onClose: () => void
    initialStatus: SiteAdUnlockStatus | null
    onUnlocked: () => void
}

export default function ShrinkmeUnlockModal({ opened, onClose, initialStatus, onUnlocked }: Props) {
    const notify = useNotify()
    const [status, setStatus] = useState<SiteAdUnlockStatus | null>(initialStatus)
    const [starting, setStarting] = useState(false)
    const [activeLink, setActiveLink] = useState<string | null>(null)

    useEffect(() => {
        setStatus(initialStatus)
    }, [initialStatus])

    useEffect(() => {
        if (!opened) return
        let cancelled = false

        const poll = async () => {
            try {
                const next = await getSiteUnlockStatus()
                if (cancelled) return
                setStatus(next)
                if (next.unlocked) {
                    onUnlocked()
                }
            } catch {
                // ignore transient errors while polling
            }
        }

        poll()
        const timer = setInterval(poll, 2500)
        return () => {
            cancelled = true
            clearInterval(timer)
        }
    }, [opened])

    const handleStartStep = async () => {
        setStarting(true)
        try {
            const nonce = crypto?.randomUUID ? crypto.randomUUID() : String(Date.now())
            const session = await startSiteUnlockSession(nonce)
            setActiveLink(session.shrinkme_url)
            window.open(session.shrinkme_url, '_blank', 'noopener,noreferrer')
        } catch (err: any) {
            notify({
                title: 'Could not start link',
                message: err?.response?.data?.message || err?.message || 'Please try again.',
                color: 'red',
            })
        } finally {
            setStarting(false)
        }
    }

    const completed = status?.completed ?? 0
    const required = status?.links_required ?? 3
    const nextStep = Math.min(required, completed + 1)

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                <div className='flex items-center gap-2 text-white font-semibold text-sm'>
                    <ShieldCheck className='h-4 w-4 text-blue-400' />
                    <span>Unlock Free Website Publishing</span>
                </div>
            }
            centered
            styles={{
                modal: { backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' },
                header: { backgroundColor: '#0a0a0a' },
            }}
        >
            <div className='space-y-4 text-xs'>
                <p className='text-neutral-400 leading-relaxed'>
                    Complete a one-time {required}-step sponsored check to publish and host your website for free.
                    Once unlocked, editing your design and content is unlimited forever.
                </p>

                <div className='grid grid-cols-3 gap-2'>
                    {Array.from({ length: required }).map((_, idx) => {
                        const done = idx < completed
                        const current = idx === completed
                        return (
                            <div
                                key={idx}
                                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-medium ${
                                    done
                                        ? 'border-emerald-500/40 bg-emerald-500/[0.15] text-emerald-300'
                                        : current
                                        ? 'border-blue-500/40 bg-blue-500/[0.15] text-blue-300'
                                        : 'border-white/10 bg-neutral-900/60 text-neutral-500'
                                }`}
                            >
                                {done && <CheckCircle2 className='h-3.5 w-3.5' />}
                                <span>Step {idx + 1}/{required}</span>
                            </div>
                        )
                    })}
                </div>

                <div className='flex flex-col gap-2 pt-1'>
                    <button
                        type='button'
                        disabled={starting || status?.unlocked}
                        onClick={handleStartStep}
                        className='inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50'
                    >
                        {starting ? (
                            <Loader2 className='h-3.5 w-3.5 animate-spin' />
                        ) : (
                            <ExternalLink className='h-3.5 w-3.5' />
                        )}
                        <span>Open Sponsored Link ({nextStep}/{required})</span>
                    </button>

                    {activeLink && (
                        <a
                            href={activeLink}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='text-center text-[11px] text-blue-400 hover:underline'
                        >
                            Tab didn&apos;t open? Click here to open Link {nextStep}/{required}
                        </a>
                    )}
                </div>

                <div className='flex items-center justify-center gap-2 text-[11px] text-neutral-500'>
                    <Loader2 className='h-3 w-3 animate-spin text-blue-400' />
                    <span>Waiting automatically for step completion ({completed}/{required})...</span>
                </div>
            </div>
        </Modal>
    )
}
