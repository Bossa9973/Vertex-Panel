import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Modal } from '@mantine/core'
import { Copy, Check, Server, Award, Package, Sparkles } from 'lucide-react'
import http from '@/api/http'
import useNotify from '@/util/useNotify'
import { InventoryItem, OwnedServer, RARITY_META, UserBadge } from './types'
import { getPrizeIcon } from './HolographicRewardCard'

interface LootBagTabProps {
    items: InventoryItem[]
    badges: UserBadge[]
    servers: OwnedServer[]
    twoXTokens: number
    loading: boolean
    onRefresh: () => void
    onBalanceUpdate?: (credits: number) => void
}

export const LootBagTab: React.FC<LootBagTabProps> = ({
    items,
    badges,
    servers,
    twoXTokens,
    loading,
    onRefresh,
    onBalanceUpdate,
}) => {
    const notify = useNotify()
    const [redeemingId, setRedeemingId] = useState<number | null>(null)
    const [copiedCode, setCopiedCode] = useState<string | null>(null)
    const [serverModalItem, setServerModalItem] = useState<InventoryItem | null>(null)
    const [selectedServerId, setSelectedServerId] = useState<number | null>(null)

    const copyVoucher = (code: string) => {
        navigator.clipboard?.writeText(code).catch(() => {})
        setCopiedCode(code)
        notify({ title: 'Voucher Copied', message: `Copied code ${code} to clipboard.`, color: 'green' })
        window.setTimeout(() => setCopiedCode(null), 2000)
    }

    const executeRedeem = async (item: InventoryItem, serverId?: number) => {
        if (item.item_type === 'vps_days' && !serverId) {
            setSelectedServerId(servers[0]?.id ?? null)
            setServerModalItem(item)
            return
        }

        setRedeemingId(item.id)
        try {
            const res = await http.post(`/api/client/rewards/inventory/${item.id}/redeem`, {
                server_id: serverId,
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
                setServerModalItem(null)
                onRefresh()
            }
        } catch (err: any) {
            const msg = err?.response?.data?.message || 'Failed to redeem item.'
            notify({ title: 'Redemption Failed', message: msg, color: 'red' })
        } finally {
            setRedeemingId(null)
        }
    }

    if (loading) {
        return (
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                {[1, 2, 3].map(i => (
                    <div key={i} className='h-36 rounded-2xl bg-[#0d111d] border border-white/5 animate-pulse' />
                ))}
            </div>
        )
    }

    return (
        <div className='space-y-8'>
            {/* 2x Active Banner */}
            {twoXTokens > 0 && (
                <div className='rounded-2xl bg-gradient-to-r from-cyan-950/70 via-[#0d1424] to-violet-950/70 border border-cyan-400/35 p-4 flex items-center justify-between gap-4'>
                    <div className='flex items-center gap-3'>
                        <div className='w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/35 flex items-center justify-center text-cyan-300'>
                            <Sparkles className='w-5 h-5' />
                        </div>
                        <div>
                            <div className='text-sm font-extrabold text-white'>
                                {twoXTokens}× Active Double-Spin Token{twoXTokens > 1 ? 's' : ''} Primed
                            </div>
                            <div className='text-xs text-cyan-200/80'>
                                Auto-applies on your next eligible BOLT spin (≤ 1,000 BOLTs). Automatically saved if you hit an item or the capped 8,000 BOLTs Jackpot!
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Earned Badges */}
            {badges.length > 0 && (
                <div>
                    <h3 className='text-xs font-extrabold uppercase tracking-[0.18em] text-slate-400 mb-3 flex items-center gap-2'>
                        <Award className='w-4 h-4 text-amber-400' /> Limited Badges
                    </h3>
                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'>
                        {badges.map(b => {
                            const meta = RARITY_META[b.rarity] || RARITY_META.legendary
                            return (
                                <div
                                    key={b.badge_key}
                                    className='rounded-2xl p-4 border bg-[#0c101b] flex items-center gap-3'
                                    style={{ borderColor: meta.border, boxShadow: `0 0 24px -10px ${meta.glow}` }}
                                >
                                    <div
                                        className='w-11 h-11 rounded-xl flex items-center justify-center border shrink-0'
                                        style={{ backgroundColor: meta.bg, borderColor: meta.border, color: meta.text }}
                                    >
                                        <Award className='w-6 h-6' />
                                    </div>
                                    <div className='min-w-0'>
                                        <div className='text-sm font-black text-white truncate'>{b.label}</div>
                                        <div className='text-[10px] font-bold uppercase tracking-wider' style={{ color: meta.text }}>
                                            {meta.label} • Exclusive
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
                <h3 className='text-xs font-extrabold uppercase tracking-[0.18em] text-slate-400 mb-3 flex items-center gap-2'>
                    <Package className='w-4 h-4 text-cyan-400' /> Loot Bag Items ({items.length})
                </h3>
                {items.length === 0 ? (
                    <div className='rounded-2xl bg-[#0c101b] border border-white/10 p-10 text-center'>
                        <Package className='w-10 h-10 text-slate-600 mx-auto mb-3' />
                        <div className='text-sm font-bold text-slate-300'>Your Loot Bag is empty</div>
                        <p className='text-xs text-slate-500 mt-1'>
                            Spin the Daily Wheel or open vaults in 11 Days to 2027 to collect vouchers, +VPS days, recharges, and 2× tokens!
                        </p>
                    </div>
                ) : (
                    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
                        {items.map(item => {
                            const meta = RARITY_META[item.rarity] || RARITY_META.rare
                            const isAvailable = item.status === 'available'
                            const code = item.value?.code as string | undefined
                            return (
                                <motion.div
                                    key={item.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`rounded-2xl border p-4 bg-[#0c101b] flex flex-col justify-between gap-4 ${
                                        isAvailable ? '' : 'opacity-55'
                                    }`}
                                    style={{
                                        borderColor: isAvailable ? meta.border : 'rgba(255,255,255,0.08)',
                                        boxShadow: isAvailable ? `0 0 28px -14px ${meta.glow}` : 'none',
                                    }}
                                >
                                    <div className='flex items-start gap-3'>
                                        <div
                                            className='w-12 h-12 rounded-xl flex items-center justify-center border shrink-0'
                                            style={{ backgroundColor: meta.bg, borderColor: meta.border, color: meta.text }}
                                        >
                                            {getPrizeIcon(item.item_type, 'w-6 h-6')}
                                        </div>
                                        <div className='min-w-0 flex-1'>
                                            <div className='flex items-center gap-2 flex-wrap'>
                                                <span
                                                    className='text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border'
                                                    style={{ color: meta.text, backgroundColor: meta.bg, borderColor: meta.border }}
                                                >
                                                    {meta.label}
                                                </span>
                                                <span className='text-[10px] text-slate-500 uppercase font-semibold'>
                                                    {item.source === 'advent_2027' ? '2027 Event' : 'Wheel'}
                                                </span>
                                            </div>
                                            <h4 className='text-sm font-black text-white mt-1.5 truncate'>{item.label}</h4>
                                            {item.expires_at && isAvailable && (
                                                <div className='text-[11px] text-slate-400 mt-0.5'>
                                                    Expires {new Date(item.expires_at).toLocaleDateString()}
                                                </div>
                                            )}
                                            {!isAvailable && (
                                                <div className='text-[11px] font-bold uppercase text-slate-500 mt-0.5'>
                                                    {item.status}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {isAvailable && (
                                        <div className='flex items-center gap-2'>
                                            {item.item_type === 'vps_voucher' && code ? (
                                                <button
                                                    onClick={() => copyVoucher(code)}
                                                    className='flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer transition'
                                                >
                                                    {copiedCode === code ? <Check className='w-3.5 h-3.5 text-emerald-400' /> : <Copy className='w-3.5 h-3.5' />}
                                                    <span>{code}</span>
                                                </button>
                                            ) : item.item_type === 'two_x_token' ? (
                                                <div className='flex-1 py-2 px-3 rounded-xl bg-cyan-500/10 border border-cyan-400/25 text-center text-[11px] font-bold text-cyan-200'>
                                                    Auto-applies on next eligible spin
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => executeRedeem(item)}
                                                    disabled={redeemingId === item.id}
                                                    className='flex-1 py-2 px-3 rounded-xl text-xs font-extrabold text-slate-950 transition active:scale-95 cursor-pointer disabled:opacity-50'
                                                    style={{ background: `linear-gradient(135deg, #FFFFFF, ${meta.color})` }}
                                                >
                                                    {redeemingId === item.id
                                                        ? 'Activating...'
                                                        : item.item_type === 'wheel_recharge'
                                                            ? 'Reset Wheel Cooldown'
                                                            : item.item_type === 'vps_days'
                                                                ? 'Apply to Server'
                                                                : item.item_type === 'vps_nano_pass'
                                                                    ? 'Redeem (+1,000 BOLTs)'
                                                                    : 'Activate'}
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

            {/* Select Server Modal for +VPS Days */}
            <Modal
                opened={Boolean(serverModalItem)}
                onClose={() => setServerModalItem(null)}
                title={<span className='font-bold text-white'>Choose a Server for {serverModalItem?.label}</span>}
                centered
                styles={{
                    modal: { backgroundColor: '#0c101b', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px' },
                    title: { color: '#fff' },
                }}
            >
                {servers.length === 0 ? (
                    <div className='text-xs text-slate-400 py-4 text-center'>
                        You don&apos;t have any active servers yet. Deploy a server first, then come back to apply your free days!
                    </div>
                ) : (
                    <div className='space-y-3'>
                        {servers.map(srv => (
                            <button
                                key={srv.id}
                                onClick={() => setSelectedServerId(srv.id)}
                                className={`w-full p-3 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition ${
                                    selectedServerId === srv.id
                                        ? 'border-cyan-400 bg-cyan-500/15 text-white'
                                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                                }`}
                            >
                                <Server className='w-4 h-4 text-cyan-400 shrink-0' />
                                <div className='min-w-0'>
                                    <div className='text-sm font-bold truncate'>{srv.name}</div>
                                    <div className='text-[11px] text-slate-400'>
                                        {srv.expires_at ? `Expires ${new Date(srv.expires_at).toLocaleDateString()}` : 'No expiry set'}
                                    </div>
                                </div>
                            </button>
                        ))}
                        <button
                            onClick={() => serverModalItem && selectedServerId && executeRedeem(serverModalItem, selectedServerId)}
                            disabled={!selectedServerId || Boolean(redeemingId)}
                            className='w-full mt-2 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-black text-xs cursor-pointer active:scale-95 transition disabled:opacity-50'
                        >
                            {redeemingId ? 'Applying...' : 'Confirm & Add Free Days'}
                        </button>
                    </div>
                )}
            </Modal>
        </div>
    )
}

export default LootBagTab
