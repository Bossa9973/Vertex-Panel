import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Modal } from '@mantine/core'
import { Copy, Check, Award, Package, Sparkles, Flame, Ticket, Eye } from 'lucide-react'
import http from '@/api/http'
import useNotify from '@/util/useNotify'
import { InventoryItem, OwnedServer, RARITY_META, UserBadge } from './types'
import { getPrizeIcon } from './prizeIcons'
import { RewardDropShowcase } from './RewardDropShowcase'
import './rewards-reveal.css'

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
                    <div key={i} className='h-36 rounded-2xl bg-neutral-900/60 border border-white/10 animate-pulse' />
                ))}
            </div>
        )
    }

    return (
        <div className='rewards-reveal-root space-y-6 font-sans'>
            {/* 2x Active Banner */}
            {twoXTokens > 0 && (
                <div className='rounded-2xl bg-neutral-900/60 border border-white/10 border-l-2 border-l-blue-500 p-4 flex items-center justify-between gap-4'>
                    <div className='flex items-center gap-3'>
                        <div className='w-10 h-10 rounded-xl bg-neutral-950/60 border border-white/10 flex items-center justify-center text-blue-400 shrink-0'>
                            <Sparkles className='w-5 h-5' aria-hidden='true' />
                        </div>
                        <div>
                            <div className='text-sm font-semibold text-foreground'>
                                {twoXTokens}&times; Active Double-Spin Token{twoXTokens > 1 ? 's' : ''} Primed
                            </div>
                            <div className='text-xs text-accent-600 mt-0.5'>
                                Auto-applies on your next eligible BOLT spin (&le; 1,000 BOLTs). Automatically saved if you hit an item or the capped 8,000 BOLTs Jackpot.
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Earned Badges */}
            {badges.length > 0 && (
                <div>
                    <h3 className='text-xs font-medium uppercase tracking-[0.16em] text-accent-600 mb-3 flex items-center gap-2'>
                        <Award className='w-4 h-4 text-blue-400' aria-hidden='true' /> Limited Badges
                    </h3>
                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'>
                        {badges.map(b => {
                            const meta = RARITY_META[b.rarity] || RARITY_META.legendary
                            return (
                                <div
                                    key={b.badge_key}
                                    className='rounded-2xl p-4 border border-white/10 bg-neutral-900/60 flex items-center gap-3'
                                >
                                    <div
                                        className='w-11 h-11 rounded-xl flex items-center justify-center border bg-neutral-950/60 shrink-0'
                                        style={{ borderColor: meta.border, color: meta.color }}
                                    >
                                        {getPrizeIcon('badge', 'w-5 h-5')}
                                    </div>
                                    <div className='min-w-0'>
                                        <div className='text-sm font-semibold text-foreground truncate'>{b.label}</div>
                                        <div className='flex items-center gap-1.5 text-[11px] font-medium text-accent-600 mt-0.5'>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                style={{ backgroundColor: meta.color }}
                                                aria-hidden='true'
                                            />
                                            <span>{meta.label} &middot; Exclusive</span>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Loot Bag Items */}
            <div>
                <h3 className='text-xs font-medium uppercase tracking-[0.16em] text-accent-600 mb-3 flex items-center gap-2'>
                    <Package className='w-4 h-4 text-blue-400' aria-hidden='true' /> Loot Bag Items ({items.length})
                </h3>
                {items.length === 0 ? (
                    <div className='rounded-2xl bg-neutral-900/60 border border-white/10 p-10 text-center'>
                        <Package className='w-10 h-10 text-accent-600 mx-auto mb-3' aria-hidden='true' />
                        <div className='text-sm font-medium text-foreground'>Your Loot Bag is empty</div>
                        <p className='text-xs text-accent-600 mt-1'>
                            Spin the Daily Wheel or open vaults in 11 Days to 2027 to collect vouchers, +VPS days, recharges, and 2&times; tokens.
                        </p>
                    </div>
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
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`r-${item.rarity} rounded-[16px] border border-white/10 hover:border-white/20 p-5 bg-neutral-900/60 flex flex-col justify-between gap-4 transition-colors ${
                                        isAvailable ? '' : 'opacity-55'
                                    }`}
                                >
                                    <div className='flex items-start gap-3.5'>
                                        <div
                                            className='w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0'
                                            style={{ backgroundColor: 'rgba(255,255,255,0.04)', color: 'var(--ink-1)' }}
                                        >
                                            {getPrizeIcon(item.item_type, 'w-4 h-4')}
                                        </div>
                                        <div className='min-w-0 flex-1'>
                                            <div className='flex items-center gap-2 flex-wrap'>
                                                <span
                                                    className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]'
                                                    style={{ color: 'var(--ink-2)' }}
                                                >
                                                    <span
                                                        className='w-1.5 h-1.5 rounded-full shrink-0'
                                                        style={{ backgroundColor: 'var(--accent)' }}
                                                        aria-hidden='true'
                                                    />
                                                    {meta.label}
                                                </span>
                                                <span className='text-[11px] font-medium' style={{ color: 'var(--ink-3)' }}>
                                                    {item.source === 'advent_2027' ? '2027 Event' : 'Wheel'}
                                                </span>
                                            </div>
                                            <h4
                                                className='text-[15px] font-semibold mt-1 truncate'
                                                style={{ color: 'var(--ink-1)' }}
                                            >
                                                {item.label}
                                            </h4>
                                            {item.expires_at && isAvailable && (
                                                <div
                                                    className={`text-[12px] mt-0.5 tabular-nums ${
                                                        expiringSoon ? 'text-amber-300' : ''
                                                    }`}
                                                    style={expiringSoon ? undefined : { color: 'var(--ink-3)' }}
                                                >
                                                    Expires {new Date(item.expires_at).toLocaleDateString()}
                                                </div>
                                            )}
                                            {!isAvailable && (
                                                <div className='text-[12px] font-medium mt-0.5' style={{ color: 'var(--ink-3)' }}>
                                                    {item.status}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {isAvailable && (
                                        <div className='flex items-center gap-2'>
                                            {item.item_type === 'vps_voucher' && code ? (
                                                <>
                                                    <button
                                                        type='button'
                                                        onClick={() => copyVoucher(code)}
                                                        className='rr-btn-secondary rr-btn-secondary--sm flex-1 flex items-center justify-center gap-1.5 cursor-pointer'
                                                    >
                                                        {copiedCode === code ? (
                                                            <Check className='w-3.5 h-3.5 text-emerald-400' strokeWidth={1.5} />
                                                        ) : (
                                                            <Copy className='w-3.5 h-3.5' strokeWidth={1.5} style={{ color: 'var(--ink-2)' }} />
                                                        )}
                                                        <span className='font-mono text-[13px]'>{code}</span>
                                                    </button>
                                                    <button
                                                        type='button'
                                                        onClick={() => setActiveItem(item)}
                                                        title='Inspect voucher ticket'
                                                        aria-label='Inspect voucher ticket'
                                                        className='rr-btn-secondary rr-btn-secondary--sm flex items-center justify-center cursor-pointer'
                                                    >
                                                        <Eye className='w-4 h-4' strokeWidth={1.5} />
                                                    </button>
                                                </>
                                            ) : item.item_type === 'two_x_token' ? (
                                                <div
                                                    className='flex-1 h-10 px-3 rounded-[12px] border border-white/10 flex items-center justify-center text-[13px] font-medium'
                                                    style={{ backgroundColor: 'var(--glass)', color: 'var(--ink-2)' }}
                                                >
                                                    Auto-applies on next eligible spin
                                                </div>
                                            ) : (
                                                <button
                                                    type='button'
                                                    onClick={() => setActiveItem(item)}
                                                    className='rr-btn-primary rr-btn-primary--sm flex-1 cursor-pointer flex items-center justify-center gap-1.5'
                                                >
                                                    {item.item_type === 'wheel_recharge' ? (
                                                        <>
                                                            <Flame className='w-4 h-4' strokeWidth={1.5} /> Reset cooldown
                                                        </>
                                                    ) : item.item_type === 'vps_days' ? (
                                                        <>
                                                            <Ticket className='w-4 h-4' strokeWidth={1.5} /> Apply to server
                                                        </>
                                                    ) : item.item_type === 'vps_nano_pass' ? (
                                                        <>
                                                            <Ticket className='w-4 h-4' strokeWidth={1.5} /> Activate Nano Pass
                                                        </>
                                                    ) : (
                                                        'Activate'
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </motion.div>
                            )
                        })}
                    </div>
                )}
            </div>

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
                    modal: {
                        backgroundColor: 'transparent',
                        boxShadow: 'none',
                        overflow: 'visible',
                    },
                    body: { padding: 0 },
                    overlay: {
                        backgroundColor: 'rgba(3, 5, 11, 0.88)',
                        backdropFilter: 'blur(16px)',
                    },
                }}
            >
                {activeItem && (
                    <div className='p-2'>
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
