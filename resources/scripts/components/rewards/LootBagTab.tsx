import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Modal } from '@mantine/core'
import { Copy, Check, Package, Sparkles, Flame, Ticket, Eye } from 'lucide-react'
import http from '@/api/http'
import useNotify from '@/util/useNotify'
import { InventoryItem, OwnedServer, RARITY_META, UserBadge, formatBoltsInText } from './types'
import { getPrizeIcon } from './prizeIcons'
import { RewardDropShowcase } from './RewardDropShowcase'
import Button from '@/components/elements/Button'
import GlobalSnowfall from '@/components/elements/GlobalSnowfall'
import { useSeasonalTheme, isHolidaySource } from './useSeasonalTheme'
import PineGarland from './christmas/PineGarland'
import './christmas.css'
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
    const isChristmas = useSeasonalTheme()
    const primaryBtnVariant = isChristmas ? 'festive' : 'primary'
    const secondaryBtnVariant = isChristmas ? 'festive-secondary' : 'secondary'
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
        <div
            data-season={isChristmas ? 'christmas' : undefined}
            className='rewards-reveal-root space-y-6 font-sans'
        >
            {/* 2x Active Banner */}
            {twoXTokens > 0 && (
                <div
                    className='rounded-[16px] bg-neutral-900/60 border p-5 flex items-center justify-between gap-4'
                    style={{ borderColor: 'var(--line)' }}
                >
                    <div className='flex items-center gap-3.5'>
                        <div
                            className='w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0'
                            style={{ backgroundColor: 'rgba(255,255,255,0.04)', color: 'var(--ink-1)' }}
                        >
                            <Sparkles className='w-4 h-4' strokeWidth={1.5} aria-hidden='true' />
                        </div>
                        <div>
                            <div className='text-[15px] font-semibold' style={{ color: 'var(--ink-1)' }}>
                                {twoXTokens}&times; Double-Spin Token{twoXTokens > 1 ? 's' : ''} primed
                            </div>
                            <div className='text-[13px] font-medium mt-0.5' style={{ color: 'var(--ink-2)' }}>
                                Auto-applies on your next eligible BOLT spin (&le; 1,000 BOLTs). Saved automatically on item or jackpot drops.
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Earned Badges */}
            {badges.length > 0 && (
                <div>
                    <h3
                        className='text-[11px] font-semibold uppercase tracking-[0.14em] mb-3'
                        style={{ color: 'var(--ink-3)' }}
                    >
                        Limited badges
                    </h3>
                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                        {badges.map(b => {
                            const meta = RARITY_META[b.rarity] || RARITY_META.legendary
                            const holiday = isChristmas && isHolidaySource(b.source)
                            return (
                                <div
                                    key={b.badge_key}
                                    className={`r-${b.rarity} relative overflow-hidden rounded-[16px] p-5 border border-white/10 hover:border-white/20 bg-neutral-900/60 flex items-center gap-3.5 transition-colors`}
                                >
                                    {holiday && (
                                        <span
                                            aria-hidden='true'
                                            className='pointer-events-none absolute top-0 right-0 w-0 h-0 border-t-[20px] border-t-[#EBCB6F] border-l-[20px] border-l-transparent opacity-80'
                                        />
                                    )}
                                    <div
                                        className='w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0'
                                        style={{ backgroundColor: 'rgba(255,255,255,0.04)', color: 'var(--ink-1)' }}
                                    >
                                        {getPrizeIcon('badge', 'w-4 h-4')}
                                    </div>
                                    <div className='min-w-0'>
                                        <div className='flex items-center gap-1.5 flex-wrap text-[11px] font-semibold uppercase tracking-[0.12em]' style={{ color: 'var(--ink-2)' }}>
                                            <span
                                                className='w-1.5 h-1.5 rounded-full shrink-0'
                                                style={{ backgroundColor: 'var(--accent)' }}
                                                aria-hidden='true'
                                            />
                                            <span>{meta.label}</span>
                                            {holiday && (
                                                <span className='xmas-gold-pill px-1.5 py-0.5 rounded-full border text-[10px] font-semibold leading-none tracking-wide normal-case'>
                                                    Holiday
                                                </span>
                                            )}
                                        </div>
                                        <div className='text-[15px] font-semibold truncate mt-0.5' style={{ color: 'var(--ink-1)' }}>
                                            {b.label}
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
                <h3
                    className='text-[11px] font-semibold uppercase tracking-[0.14em] mb-3'
                    style={{ color: 'var(--ink-3)' }}
                >
                    Loot bag items ({items.length})
                </h3>
                {items.length === 0 ? (
                    <div
                        className='rounded-[16px] bg-neutral-900/60 border p-10 text-center'
                        style={{ borderColor: 'var(--line)' }}
                    >
                        <Package className='w-6 h-6 mx-auto mb-3' strokeWidth={1.5} style={{ color: 'var(--ink-3)' }} aria-hidden='true' />
                        <div className='text-[15px] font-semibold' style={{ color: 'var(--ink-1)' }}>Your Loot Bag is empty</div>
                        <p className='text-[13px] font-medium mt-1' style={{ color: 'var(--ink-2)' }}>
                            Spin the Daily Wheel or open vaults in 11 Days to 2027 to collect vouchers, +VPS days, recharges, and 2&times; tokens.
                        </p>
                    </div>
                ) : (
                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                        {items.map(item => {
                            const meta = RARITY_META[item.rarity] || RARITY_META.rare
                            const isAvailable = item.status === 'available'
                            const holiday = isChristmas && isHolidaySource(item.source)
                            const code = item.value?.code as string | undefined
                            const msLeft = item.expires_at ? new Date(item.expires_at).getTime() - Date.now() : null
                            const expiringSoon = msLeft !== null && msLeft > 0 && msLeft < 48 * 3600 * 1000
                            return (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`r-${item.rarity} relative overflow-hidden rounded-[16px] border border-white/10 hover:border-white/20 p-5 bg-neutral-900/60 flex flex-col justify-between gap-4 transition-colors ${
                                        isAvailable ? '' : 'opacity-[0.55]'
                                    }`}
                                >
                                    {holiday && (
                                        <span
                                            aria-hidden='true'
                                            className='pointer-events-none absolute top-0 right-0 w-0 h-0 border-t-[20px] border-t-[#EBCB6F] border-l-[20px] border-l-transparent opacity-80'
                                        />
                                    )}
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
                                                {holiday && (
                                                    <span className='xmas-gold-pill px-1.5 py-0.5 rounded-full border text-[10px] font-semibold leading-none tracking-wide'>
                                                        Holiday
                                                    </span>
                                                )}
                                            </div>
                                            <h4
                                                className='text-[15px] font-semibold mt-1 truncate'
                                                style={{ color: 'var(--ink-1)' }}
                                            >
                                                {formatBoltsInText(item.label)}
                                            </h4>
                                            <p
                                                className='text-[13px] font-medium mt-0.5 truncate'
                                                style={{ color: 'var(--ink-2)' }}
                                            >
                                                {formatBoltsInText(getItemDetail(item))}
                                            </p>
                                            {item.expires_at && isAvailable && (
                                                <div
                                                    className={`text-[12px] font-medium mt-1 tabular-nums ${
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
                                                    <Button
                                                        type='button'
                                                        variant={secondaryBtnVariant}
                                                        size='sm'
                                                        onClick={() => copyVoucher(code)}
                                                        className='flex-1'
                                                    >
                                                        {copiedCode === code ? (
                                                            <Check className='w-3.5 h-3.5 text-emerald-400' strokeWidth={1.5} />
                                                        ) : (
                                                            <Copy className='w-3.5 h-3.5' strokeWidth={1.5} style={{ color: 'var(--ink-2)' }} />
                                                        )}
                                                        <span className='font-mono text-[12px]'>{code}</span>
                                                    </Button>
                                                    <Button
                                                        type='button'
                                                        variant={secondaryBtnVariant}
                                                        size='sm'
                                                        onClick={() => setActiveItem(item)}
                                                        title='Inspect voucher ticket'
                                                        aria-label='Inspect voucher ticket'
                                                    >
                                                        <Eye className='w-4 h-4' strokeWidth={1.5} />
                                                    </Button>
                                                </>
                                            ) : item.item_type === 'two_x_token' ? (
                                                <div
                                                    className='flex-1 h-8 px-3 rounded-[12px] border border-white/10 flex items-center justify-center text-[12px] font-medium'
                                                    style={{ backgroundColor: 'var(--glass)', color: 'var(--ink-2)' }}
                                                >
                                                    Auto-applies on next eligible spin
                                                </div>
                                            ) : (
                                                <Button
                                                    type='button'
                                                    variant={primaryBtnVariant}
                                                    size='sm'
                                                    onClick={() => setActiveItem(item)}
                                                    className='flex-1'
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
                        backgroundColor: 'rgba(4, 6, 13, 0.20)',
                        backdropFilter: 'blur(24px)',
                    },
                }}
            >
                {activeItem && (
                    <div
                        data-season={isChristmas ? 'christmas' : undefined}
                        className='relative p-2'
                    >
                        {isChristmas && (
                            <>
                                <GlobalSnowfall maxFlakes={40} className='!z-[1]' />
                                <PineGarland side='left' className='fixed top-0 left-0 z-[2]' />
                                <PineGarland side='right' className='fixed top-0 right-0 z-[2]' />
                            </>
                        )}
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
                    </div>
                )}
            </Modal>
        </div>
    )
}

export default LootBagTab
