import React from 'react'
import { RARITY_META, formatBolts, formatBoltsInText } from './types'
import { useRewardsFeed } from './useRewardsFeed'
import './rewards-reveal.css'

export interface RecentDropsProps {
    limit?: number
    compact?: boolean
    className?: string
}

const EPIC_PLUS = new Set(['epic', 'legendary', 'mythic'])
const HIGH_TIER = new Set(['legendary', 'mythic'])

export const RecentDrops: React.FC<RecentDropsProps> = ({
    limit = 6,
    compact = false,
    className = '',
}) => {
    const { items, loading, live, newIds } = useRewardsFeed()
    const visible = items.slice(0, limit)

    return (
        <div className={className}>
            <div className='flex items-center justify-between gap-2'>
                <span className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>
                    Recent drops
                </span>
                <span
                    className='inline-flex items-center gap-1.5 text-[11px] font-normal text-[var(--ink-3)]'
                    title={live ? 'Live feed updating every 15s' : 'Reconnecting — last update failed'}
                >
                    <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-150 ${
                            live ? 'bg-emerald-400' : 'bg-neutral-500'
                        }`}
                        aria-hidden='true'
                    />
                    <span>Live</span>
                    {!live && <span className='sr-only'> (offline, retrying)</span>}
                </span>
            </div>

            {loading && visible.length === 0 ? (
                <div className='mt-2.5 divide-y divide-white/[0.06]' aria-label='Loading recent drops'>
                    {Array.from({ length: Math.min(limit, compact ? 4 : 6) }).map((_, idx) => (
                        <div key={idx} className='h-8 flex items-center justify-between gap-3'>
                            <div className='flex items-center gap-2 min-w-0'>
                                <span className='w-1.5 h-1.5 rounded-full bg-white/10 animate-pulse shrink-0' />
                                <span className='h-2.5 w-16 rounded bg-white/10 animate-pulse' />
                            </div>
                            <span className='h-2.5 w-20 rounded bg-white/10 animate-pulse' />
                        </div>
                    ))}
                </div>
            ) : visible.length === 0 ? (
                <p className='mt-3 text-[13px] text-[var(--ink-3)] m-0'>
                    Drops appear here as people spin.
                </p>
            ) : (
                <ul
                    className='mt-2.5 divide-y divide-white/[0.06] list-none p-0 m-0'
                    aria-label='Recent reward drops'
                >
                    {visible.map(drop => {
                        const meta = RARITY_META[drop.rarity] || RARITY_META.common
                        const isEpicPlus = EPIC_PLUS.has(drop.rarity)
                        const isHighTier = HIGH_TIER.has(drop.rarity)
                        const isNew = newIds.has(drop.id)
                        const labelColor =
                            drop.rarity === 'mythic' ? '#EBCB6F' : isEpicPlus ? meta.color : 'var(--ink-1)'
                        const displayLabel =
                            drop.bolts !== null && drop.bolts > 0
                                ? `${formatBolts(Math.round(drop.bolts))} BOLTs`
                                : formatBoltsInText(drop.prize_label)

                        return (
                            <li
                                key={drop.id}
                                className={`${isHighTier ? 'h-10' : 'h-8'} flex items-center justify-between gap-3 text-[13px] ${
                                    isNew ? 'rr-drop-enter' : ''
                                }`}
                            >
                                <span className='inline-flex items-center gap-2 min-w-0'>
                                    <span
                                        className='w-1.5 h-1.5 rounded-full shrink-0'
                                        style={{ backgroundColor: drop.rarity === 'mythic' ? '#EBCB6F' : meta.color }}
                                        aria-hidden='true'
                                    />
                                    <span
                                        className='truncate'
                                        style={{ color: 'var(--ink-2)' }}
                                    >
                                        {drop.user}
                                    </span>
                                </span>
                                <span
                                    className={`text-[13px] tabular-nums shrink-0 truncate max-w-[56%] ${
                                        isHighTier ? 'font-semibold' : 'font-normal'
                                    }`}
                                    style={{ color: labelColor }}
                                    title={drop.prize_label}
                                >
                                    {displayLabel}
                                </span>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}

export default RecentDrops
