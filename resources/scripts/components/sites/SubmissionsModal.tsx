import React, { useEffect, useState } from 'react'
import { Modal } from '@mantine/core'
import { Inbox, Loader2 } from 'lucide-react'
import { SiteSubmissionItem, getSiteSubmissions } from '@/api/sites'

interface Props {
    opened: boolean
    onClose: () => void
    siteUuid: string
    siteName: string
}

export default function SubmissionsModal({ opened, onClose, siteUuid, siteName }: Props) {
    const [loading, setLoading] = useState(false)
    const [items, setItems] = useState<SiteSubmissionItem[]>([])

    useEffect(() => {
        if (!opened) return
        setLoading(true)
        getSiteSubmissions(siteUuid)
            .then(setItems)
            .catch(() => setItems([]))
            .finally(() => setLoading(false))
    }, [opened, siteUuid])

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                <div className='flex items-center gap-2 text-white font-semibold text-sm'>
                    <Inbox className='h-4 w-4 text-blue-400' />
                    <span>Form Submissions — {siteName}</span>
                </div>
            }
            centered
            size='lg'
            styles={{
                modal: { backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' },
                header: { backgroundColor: '#0a0a0a' },
            }}
        >
            {loading ? (
                <div className='flex items-center justify-center py-10 text-neutral-400'>
                    <Loader2 className='h-5 w-5 animate-spin' />
                </div>
            ) : items.length === 0 ? (
                <div className='py-8 text-center text-xs text-neutral-500'>
                    No form submissions yet. Visitors who submit your site&apos;s contact form will appear here (and in your Discord webhook if configured).
                </div>
            ) : (
                <div className='max-h-96 overflow-y-auto space-y-2.5'>
                    {items.map(item => (
                        <div key={item.id} className='rounded-xl border border-white/10 bg-neutral-900/60 p-3 text-xs space-y-1'>
                            <div className='flex items-center justify-between gap-2'>
                                <span className='font-semibold text-white'>{item.sender_name || 'Visitor'}</span>
                                <span className='text-[11px] text-neutral-500'>
                                    {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                                </span>
                            </div>
                            <div className='text-blue-400 font-mono text-[11px]'>{item.sender_email}</div>
                            <p className='text-neutral-300 whitespace-pre-wrap pt-1'>{item.message}</p>
                        </div>
                    ))}
                </div>
            )}
        </Modal>
    )
}
