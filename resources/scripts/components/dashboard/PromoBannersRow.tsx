import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import http from '@/api/http'
import { usePageVisibility } from '@/util/usePageVisibility'

const BANNER_SRC = '/images/christmas-2026-banner.jpg'

const PromoBannersRow = () => {
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const hideEvent = isHiddenFromCurrentUser('event_2027')
    const hideRewards = isHiddenFromCurrentUser('rewards')

    const [enabled, setEnabled] = useState<boolean | null>(() => {
        try {
            const cached = sessionStorage.getItem('vertex_announcement_enabled')
            return cached !== null ? cached === 'true' : null
        } catch {
            return null
        }
    })

    useEffect(() => {
        if (enabled !== null) return

        http.get('/api/client/announcement-status')
            .then(res => {
                const isEnabled = res.data?.data?.enabled !== undefined ? Boolean(res.data.data.enabled) : true
                setEnabled(isEnabled)
                try {
                    sessionStorage.setItem('vertex_announcement_enabled', String(isEnabled))
                } catch {}
            })
            .catch(() => setEnabled(true))
    }, [enabled])

    if (enabled === false) {
        return null
    }

    const targetHref = !hideEvent ? '/events/2027' : !hideRewards ? '/rewards' : '/earn'
    const ctaLabel = !hideEvent ? 'Open Vaults' : !hideRewards ? 'Spin Wheel' : 'Earn BOLTs'

    return (
        <div className='mb-6 font-sans'>
            <Link
                to={targetHref}
                aria-label={`Vertex Nodes — Merry Christmas & Countdown to 2027. ${ctaLabel}`}
                className='group relative block w-full overflow-hidden rounded-2xl border border-white/10 bg-[#051225] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[border-color,transform] duration-150 hover:border-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black/40'
            >
                {/* Ambient blurred backdrop so full 16:9 artwork renders uncropped across wide screens */}
                <img
                    src={BANNER_SRC}
                    alt=''
                    aria-hidden='true'
                    className='pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-55 blur-2xl'
                />

                {/* Foreground uncropped banner artwork */}
                <img
                    src={BANNER_SRC}
                    alt='Vertex Nodes — Merry Christmas. Win exclusive free rewards, discounts and more.'
                    className='relative z-[1] mx-auto block h-auto max-h-[360px] w-full object-contain'
                />

                {/* Subtle bottom-right CTA pill */}
                <span className='absolute bottom-3.5 right-3.5 z-[2] inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-neutral-950/75 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md transition-[background-color,border-color,transform] duration-150 group-hover:border-white/35 group-hover:bg-neutral-950/90 sm:bottom-4 sm:right-4'>
                    <span>{ctaLabel}</span>
                    <ArrowRight
                        className='h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5'
                        aria-hidden='true'
                    />
                </span>
            </Link>
        </div>
    )
}

export default PromoBannersRow
