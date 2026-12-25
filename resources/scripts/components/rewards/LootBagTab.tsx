import React, { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Modal } from '@mantine/core'
import { Copy, Check, Sparkles, Flame, Ticket, Eye } from 'lucide-react'
import http from '@/api/http'
import useNotify from '@/util/useNotify'
import { InventoryItem, OwnedServer, RARITY_META, UserBadge, formatBoltsInText } from './types'
import { getPrizeIcon } from './prizeIcons'
import { RewardDropShowcase } from './RewardDropShowcase'
import Button from '@/components/elements/Button'
import './rewards-reveal.css'

const CARD_SURFACE =
    'rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.015] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-sm'

interface LootBagTabProps {
    items: InventoryItem[]
    badges: UserBadge[]
    servers: OwnedServer[]
    twoXTokens: number
    loading: boolean
    onRefresh: () => void
    onBalanceUpdate?: (credits: number) => void
    onLaunchFreeVps?: (inventoryId: number) => void
    onSwitchToWheel?: () => void
}

export const LootBagTab: React.FC<LootBagTabProps> = ({
    items,
    badges,
    servers,
    twoXTokens,
    loading,
    onRefresh,
    onBalanceUpdate,
    onLaunchFreeVps,
    onSwitchToWheel,
}) => {
    const notify = useNotify()
    const prefersReducedMotion = Boolean(useReducedMotion())
    const [copiedCode, setCopiedCode] = useState<string | null>(null)
    const [activeItem, setActiveItem] = useState<InventoryItem | null>(null)

    const copyVoucher = (code: string) => {
        navigator.clipboard?.writeText(code).catch(() => {})
        setCopiedCode(code)
        notify({ title: 'Voucher Copied', message: `Copied code ${code} to clipboard.`, color: 'green' })
        window.setTimeout(() => setCopiedCode(null), 2000)
    }

    const redeemById = async (inventoryId: number | null, serverId?: number) => {
        if (!inventoryId) return
        try {
            const res = await http.post(`/api/client/rewards/inventory/${inventoryId}/redeem`, {
                ...(serverId ? { server_id: serverId } : {}),
            })
            if (res.data?.success) {
                notify({
                    title: 'Item Activated!',
                    message: res.data.data?.message || 'Reward redeemed successfully.',
                    color: 'green',
                })
                if (typeof res.data.data?.new_balance === 'number') {
                    onBalanceUpdate?.(res.data.data.new_balance)
                }
                onRefresh()
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || 'Failed to redeem item.'
            notify({ title: 'Redemption Failed', message: msg, color: 'red' })
        }
    }

    if (loading) {
        return (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                {[1, 2, 3].map(i => (
                    <div key={i} className={`${CARD_SURFACE} h-[168px] p-5 flex flex-col justify-between`}>
                        <span className='h-3 w-24 rounded bg-white/10 animate-pulse' />
                        <div className='space-y-2'>
                            <span className='block h-4 w-40 rounded bg-white/10 animate-pulse' />
                            <span className='block h-3 w-28 rounded bg-white/10 animate-pulse' />
                        </div>
                        <span className='h-10 w-full rounded-xl bg-white/10 animate-pulse' />
                    </div>
                ))}
            </div>
        )
    }

    const getItemDetail = (item: InventoryItem): string => {
        if (item.item_type === 'vps_voucher') {
            return item.value?.percent ? `${item.value.percent}% off your next VPS order` : 'VPS discount code'
        }
        if (item.item_type === 'wheel_recharge') return 'Clears active Daily Wheel cooldown'
        if (item.item_type === 'vps_days') {
            return item.value?.days ? `Extends any VPS by +${item.value.days} days` : 'Extends VPS expiry date'
        }
        if (item.item_type === 'vps_nano_pass') return '1 month Free VPS Nano (0 BOLTs)'
        if (item.item_type === 'two_x_token') return 'Doubles next eligible BOLT spin (up to 1,000)'
        return 'Account reward'
    }

    return (
        <div className='rewards-reveal-root space-y-8 font-sans'>
            {/* 2x Active Banner */}
            {twoXTokens > 0 && (
                <div className={`${CARD_SURFACE} p-5 flex items-center justify-between gap-4`}>
                    <div className='flex items-center gap-4'>
                        <div className='w-10 h-10 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center shrink-0 text-[var(--ink-1)]'>
                            <Sparkles className='w-4 h-4' strokeWidth={1.5} aria-hidden='true' />
                        </div>
                        <div>
                            <div className='text-[15px] font-semibold text-[var(--ink-1)] tabular-nums'>
                                {twoXTokens}&times; Double-Spin Token{twoXTokens > 1 ? 's' : ''} primed
                            </div>
                            <div className='text-[13px] font-normal mt-0.5 text-[var(--ink-2)]'>
                                Auto-applies on your next eligible BOLT spin (&le; 1,000 BOLTs). Saved automatically on item or jackpot drops.
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Earned Badges */}
            {badges.length > 0 && (
                <section aria-label='Limited badges' className='space-y-4'>
                    <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)] m-0'>
                        Limited badges
                    </h3>
                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                        {badges.map(b => {
                            const meta = RARITY_META[b.rarity] || RARITY_META.legendary
                            return (
                                <div
                                    key={b.badge_key}
                                    className={`r-${b.rarity} ${CARD_SURFACE} p-4 flex items-center gap-3.5 transition-colors duration-150 hover:border-white/20`}
                                >
                                    <div className='w-10 h-10 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center shrink-0 text-[var(--ink-1)]'>
                                        {getPrizeIcon('badge', 'w-4 h-4')}
                                    </div>
                                    <div className='min-w-0'>
                                        <div className='flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                style={{ backgroundColor: meta.color }}
                                                aria-hidden='true'
                                            />
                                            <span>{meta.label}</span>
                                        </div>
                                        <div className='text-[15px] font-semibold truncate mt-0.5 text-[var(--ink-1)]'>
                                            {b.label}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </section>
            )}

            {/* Loot Bag Items — same card anatomy as calendar */}
            <section aria-label='Loot bag items' className='space-y-4'>
                <h3 className='text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)] m-0 tabular-nums'>
                    Loot bag items ({items.length})
                </h3>
                {items.length === 0 ? (
                    <p className='text-[13px] font-normal text-[var(--ink-3)] m-0'>
                        Your Loot Bag is empty. Spin the Daily Wheel or open vaults in Countdown to 2027 to collect items.
                    </p>
                ) : (
                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                        {items.map(item => {
                            const meta = RARITY_META[item.rarity] || RARITY_META.rare
                            const isAvailable = item.status === 'available'
                            const code = item.value?.code as string | undefined
                            const msLeft = item.expires_at ? new Date(item.expires_at).getTime() - Date.now() : null
                            const expiringSoon = msLeft !== null && msLeft > 0 && msLeft < 48 * 3600 * 1000
                            return (
                                <motion.div
                                    key={item.id}
                                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.18 }}
                                    className={`r-${item.rarity} ${CARD_SURFACE} p-5 flex flex-col justify-between gap-4 transition-[transform,border-color] duration-150 motion-reduce:transition-none ${
                                        isAvailable
                                            ? 'hover:border-white/20 hover:-translate-y-[2px] motion-reduce:hover:translate-y-0'
                                            : 'opacity-70'
                                    }`}
                                >
                                    <div className='space-y-2 min-w-0'>
                                        {/* Top row: rarity dot + label */}
                                        <div className='flex items-center justify-between gap-2'>
                                            <span className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-3)]'>
                                                <span
                                                    className='w-1.5 h-1.5 rounded-full shrink-0'
                                                    style={{ backgroundColor: meta.color }}
                                                    aria-hidden='true'
                                                />
                                                <span>{meta.label}</span>
                                            </span>
                                            <span className='text-xs font-normal text-[var(--ink-3)]'>
                                                {item.source === 'advent_2027' ? '2027 Event' : 'Wheel'}
                                            </span>
                                        </div>

                                        {/* Prize name 16/600 + detail + expiry 12 ink-3 */}
                                        <div className='min-w-0'>
                                            <h4 className='text-[16px] font-semibold leading-snug text-[var(--ink-1)] truncate m-0'>
                                                {formatBoltsInText(item.label)}
                                            </h4>
                                            <p className='text-[13px] font-normal text-[var(--ink-2)] truncate mt-0.5 m-0'>
                                                {formatBoltsInText(getItemDetail(item))}
                                            </p>
                                            {item.expires_at && isAvailable && (
                                                <div
                                                    className={`text-xs font-normal mt-1.5 tabular-nums ${
                                                        expiringSoon ? 'text-amber-300' : 'text-[var(--ink-3)]'
                                                    }`}
                                                >
                                                    Expires {new Date(item.expires_at).toLocaleDateString()}
                                                </div>
                                            )}
                                            {!isAvailable && (
                                                <div className='text-xs font-normal mt-1.5 text-[var(--ink-3)] capitalize'>
                                                    {item.status}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bottom row: one primary action Button 40px */}
                                    {isAvailable && (
                                        <div className='flex items-center gap-2'>
                                            {item.item_type === 'vps_voucher' && code ? (
                                                <>
                                                    <Button
                                                        type='button'
                                                        variant='primary'
                                                        size='md'
                                                        onClick={() => copyVoucher(code)}
                                                        className='flex-1 !h-[40px]'
                                                    >
                                                        {copiedCode === code ? (
                                                            <Check className='w-3.5 h-3.5' strokeWidth={2} />
                                                        ) : (
                                                            <Copy className='w-3.5 h-3.5' strokeWidth={1.75} />
                                                        )}
                                                        <span className='font-mono text-xs'>{code}</span>
                                                    </Button>
                                                    <Button
                                                        type='button'
                                                        variant='secondary'
                                                        size='md'
                                                        onClick={() => setActiveItem(item)}
                                                        title='Inspect voucher ticket'
                                                        aria-label='Inspect voucher ticket'
                                                        className='!h-[40px] !px-3'
                                                    >
                                                        <Eye className='w-4 h-4' strokeWidth={1.75} />
                                                    </Button>
                                                </>
                                            ) : item.item_type === 'two_x_token' ? (
                                                <div className='flex-1 h-[40px] px-3 rounded-xl border border-white/10 bg-white/[0.04] flex items-center justify-center text-xs font-normal text-[var(--ink-2)]'>
                                                    Auto-applies on next eligible spin
                                                </div>
                                            ) : (
                                                <Button
                                                    type='button'
                                                    variant='primary'
                                                    size='md'
                                                    onClick={() => setActiveItem(item)}
                                                    className='w-full !h-[40px]'
                                                >
                                                    {item.item_type === 'wheel_recharge' ? (
                                                        <>
                                                            <Flame className='w-3.5 h-3.5' strokeWidth={1.75} /> Reset cooldown
                                                        </>
                                                    ) : item.item_type === 'vps_days' ? (
                                                        <>
                                                            <Ticket className='w-3.5 h-3.5' strokeWidth={1.75} /> Apply to server
                                                        </>
                                                    ) : item.item_type === 'vps_nano_pass' ? (
                                                        <>
                                                            <Ticket className='w-3.5 h-3.5' strokeWidth={1.75} /> Activate Nano Pass
                                                        </>
                                                    ) : (
                                                        'Redeem'
                                                    )}
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                </motion.div>
                            )
                        })}
                    </div>
                )}
            </section>

            {/* Interactive Bespoke Redemption Modal */}
            <Modal
                opened={Boolean(activeItem)}
                onClose={() => setActiveItem(null)}
                title={null}
                withCloseButton={false}
                size={760}
                centered
                padding={0}
                styles={{
                    inner: {
                        padding: 0,
                        overflowY: 'auto',
                    },
                    modal: {
                        backgroundColor: 'transparent',
                        boxShadow: 'none',
                        overflow: 'visible',
                        margin: 'auto',
                    },
                    body: { padding: 0 },
                    overlay: {
                        backgroundColor: 'rgba(4, 6, 13, 0.20)',
                        backdropFilter: 'blur(24px)',
                    },
                }}
            >
                {activeItem && (
                    <div className='relative z-10'>
                        <RewardDropShowcase
                            rarity={activeItem.rarity}
                            prizeLabel={activeItem.label}
                            prizeType={activeItem.item_type}
                            finalBolts={0}
                            sourceTag={activeItem.source === 'advent_2027' ? '2027 LOOT BAG' : 'LOOT BAG'}
                            serial={`#B${activeItem.id}`}
                            delivery={{
                                mode: 'inventory',
                                inventory_id: activeItem.id,
                                voucher_code: activeItem.value?.code ?? null,
                                discount_percent: activeItem.value?.percent ?? null,
                                days: activeItem.value?.days ?? null,
                                bolt_value: activeItem.value?.bolt_value ?? null,
                            }}
                            servers={servers}
                            onClose={didBurnRecharge => {
                                setActiveItem(null)
                                if (didBurnRecharge) onSwitchToWheel?.()
                            }}
                            onBurnRecharge={async invId => {
                                await redeemById(invId)
                            }}
                            onActivateFreeVps={invId => {
                                setActiveItem(null)
                                if (invId) onLaunchFreeVps?.(invId)
                            }}
                            onRedeemVpsDays={async (invId, serverId) => {
                                await redeemById(invId, serverId)
                            }}
                        />
                    </div>
                )}
            </Modal>
        </div>
    )
}

export default LootBagTab
