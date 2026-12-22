import React, { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    DollarSign,
    UserCheck,
    RefreshCw,
    ShieldCheck,
    ShoppingCart,
    Percent,
    Layers,
    Plus,
    Pencil,
    Trash2,
    Cpu,
    Server,
    HardDrive,
    Info,
    ExternalLink,
} from 'lucide-react'
import {
    getAdminResellers,
    toggleAdminResellerStatus,
    getAdminWithdrawals,
    approveAdminWithdrawal,
    rejectAdminWithdrawal,
    AdminResellerUser,
    AdminWithdrawalItem,
} from '@/api/admin/reseller'
import http from '@/api/http'
import useNotify from '@/util/useNotify'
import { Link } from 'react-router-dom'

interface ResellerVpsPlan {
    id: number
    name: string
    ram: number
    cpu: number
    disk: number
    price: number
    plan_type?: 'platform' | 'reseller' | 'both'
    description?: string
}

export default function AdminResellerManagementContainer() {
    const notify = useNotify()
    const [activeTab, setActiveTab] = useState<'withdrawals' | 'users' | 'plans'>('withdrawals')
    const [loading, setLoading] = useState(true)

    // Users state
    const [users, setUsers] = useState<AdminResellerUser[]>([])
    const [search, setSearch] = useState('')
    const [resellersOnly, setResellersOnly] = useState(false)

    // Withdrawals state
    const [withdrawals, setWithdrawals] = useState<AdminWithdrawalItem[]>([])
    const [selectedWithdrawal, setSelectedWithdrawal] = useState<AdminWithdrawalItem | null>(null)
    const [txHash, setTxHash] = useState('')
    const [adminNotes, setAdminNotes] = useState('')
    const [actionLoading, setActionLoading] = useState(false)

    // Grant modal state
    const [grantTarget, setGrantTarget] = useState<AdminResellerUser | null>(null)
    const [selectedPlanType, setSelectedPlanType] = useState<'own_inventory' | 'zero_cost'>('zero_cost')
    const [grantNotes, setGrantNotes] = useState('')

    // Reseller Base Plans state
    const [resellerPlans, setResellerPlans] = useState<ResellerVpsPlan[]>([])
    const [planModalOpen, setPlanModalOpen] = useState(false)
    const [editingPlanId, setEditingPlanId] = useState<number | null>(null)
    const [planName, setPlanName] = useState('')
    const [planRam, setPlanRam] = useState(2048)
    const [planCpu, setPlanCpu] = useState(2)
    const [planDisk, setPlanDisk] = useState(40)
    const [planPrice, setPlanPrice] = useState(10.0)
    const [planTargetType, setPlanTargetType] = useState<'reseller' | 'both'>('reseller')
    const [planDesc, setPlanDesc] = useState('')
    const [planSubmitting, setPlanSubmitting] = useState(false)

    useEffect(() => {
        loadData()
    }, [activeTab, resellersOnly])

    const loadData = async () => {
        setLoading(true)
        try {
            if (activeTab === 'users') {
                const res = await getAdminResellers({ resellers_only: resellersOnly, search })
                setUsers(res.users.data)
            } else if (activeTab === 'plans') {
                const res = await http.get('/api/admin/plans?type=reseller')
                setResellerPlans(res.data.plans || [])
            } else {
                const res = await getAdminWithdrawals()
                setWithdrawals(res.withdrawals.data)
            }
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleToggleReseller = async (user: AdminResellerUser) => {
        if (!user || !user.id) {
            notify({ title: 'Error', message: 'Invalid user account ID', color: 'red' })
            return
        }
        // Revoking — no plan dialog needed
        if (user.is_reseller) {
            if (!confirm(`Revoke reseller access for ${user.name}?`)) return
            try {
                await toggleAdminResellerStatus(user.id, { is_reseller: false })
                notify({ title: 'Success', message: `Reseller access revoked for ${user.name}`, color: 'green' })
                loadData()
            } catch (err: any) {
                notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to revoke reseller status', color: 'red' })
            }
            return
        }
        // Granting — show plan type selection modal
        setGrantTarget(user)
        setSelectedPlanType('zero_cost')
        setGrantNotes('')
    }

    const handleConfirmGrant = async () => {
        if (!grantTarget || !grantTarget.id) return
        setActionLoading(true)
        try {
            await toggleAdminResellerStatus(grantTarget.id, {
                is_reseller: true,
                plan_type: selectedPlanType,
                reseller_notes: grantNotes || undefined,
            })
            notify({
                title: 'Success',
                message: `Reseller access granted for ${grantTarget.name} (${selectedPlanType === 'own_inventory' ? 'Own Inventory' : 'Zero Cost 30%'})`,
                color: 'green',
            })
            setGrantTarget(null)
            loadData()
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to grant reseller status', color: 'red' })
        } finally {
            setActionLoading(false)
        }
    }

    const handleApprove = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedWithdrawal || !txHash) return

        setActionLoading(true)
        try {
            await approveAdminWithdrawal(selectedWithdrawal.id, { tx_hash: txHash, admin_notes: adminNotes })
            notify({ title: 'Success', message: 'Withdrawal approved and TxID recorded!', color: 'green' })
            setSelectedWithdrawal(null)
            setTxHash('')
            setAdminNotes('')
            loadData()
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Approval failed', color: 'red' })
        } finally {
            setActionLoading(false)
        }
    }

    const handleReject = async (w: AdminWithdrawalItem) => {
        const reason = prompt('Enter reason for rejecting withdrawal (locked balance will be refunded):')
        if (!reason) return

        try {
            await rejectAdminWithdrawal(w.id, { admin_notes: reason })
            notify({ title: 'Info', message: 'Withdrawal rejected and balance unlocked.', color: 'blue' })
            loadData()
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Rejection failed', color: 'red' })
        }
    }

    // Plan Management handlers
    const handleOpenCreatePlan = () => {
        setEditingPlanId(null)
        setPlanName('')
        setPlanRam(2048)
        setPlanCpu(2)
        setPlanDisk(40)
        setPlanPrice(10.0)
        setPlanTargetType('reseller')
        setPlanDesc('')
        setPlanModalOpen(true)
    }

    const handleOpenEditPlan = (plan: ResellerVpsPlan) => {
        setEditingPlanId(plan.id)
        setPlanName(plan.name)
        setPlanRam(plan.ram)
        setPlanCpu(plan.cpu)
        setPlanDisk(plan.disk)
        setPlanPrice(plan.price)
        setPlanTargetType(plan.plan_type === 'both' ? 'both' : 'reseller')
        setPlanDesc(plan.description || '')
        setPlanModalOpen(true)
    }

    const handleSavePlan = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!planName.trim()) {
            notify({ title: 'Validation Error', message: 'Please specify a plan name.', color: 'red' })
            return
        }
        setPlanSubmitting(true)
        try {
            await http.post('/api/admin/plans', {
                id: editingPlanId,
                name: planName.trim(),
                ram: Number(planRam),
                cpu: Number(planCpu),
                disk: Number(planDisk),
                price: Number(planPrice),
                plan_type: planTargetType,
                description: planDesc.trim(),
            })
            setPlanModalOpen(false)
            loadData()
        } catch (err: any) {
            notify({ title: 'Error', message: err?.response?.data?.message || 'Failed to save plan', color: 'red' })
        } finally {
            setPlanSubmitting(false)
        }
    }

    const handleDeletePlan = async (id: number, name: string) => {
        if (!confirm(`Are you sure you want to delete "${name}" from the reseller wholesale catalog?`)) return
        try {
            await http.delete(`/api/admin/plans/${id}`)
            loadData()
        } catch (err: any) {
            notify({ title: 'Error', message: 'Failed to delete plan', color: 'red' })
        }
    }

    return (
        <div className="space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">Reseller Management & Operations</h1>
                    <p className="text-slate-400 text-xs md:text-sm mt-1">
                        Authorize resellers, inspect wholesale base plans ($ USD), and review crypto withdrawal payouts.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={loadData} className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-xs px-3 py-2 rounded-xl flex items-center transition cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
                    </button>
                    <Link
                        to="/admin/plans"
                        className="bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-300 text-xs font-semibold px-3 py-2 rounded-xl flex items-center transition"
                    >
                        <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Full VPS Plans Manager
                    </Link>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-800 space-x-2 md:space-x-6 text-xs md:text-sm font-semibold overflow-x-auto pb-1">
                <button
                    onClick={() => setActiveTab('withdrawals')}
                    className={`pb-3 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                        activeTab === 'withdrawals' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <DollarSign className="w-4 h-4" /> Crypto Withdrawal Queue
                </button>
                <button
                    onClick={() => setActiveTab('users')}
                    className={`pb-3 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                        activeTab === 'users' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <UserCheck className="w-4 h-4" /> Reseller User Accounts
                </button>
                <button
                    onClick={() => setActiveTab('plans')}
                    className={`pb-3 border-b-2 transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                        activeTab === 'plans' ? 'border-cyan-500 text-cyan-400' : 'border-transparent text-slate-400 hover:text-white'
                    }`}
                >
                    <Layers className="w-4 h-4" /> Reseller Wholesale Plans ($ USD)
                </button>
            </div>

            {loading ? (
                <div className="flex items-center justify-center min-h-[300px]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
                </div>
            ) : activeTab === 'withdrawals' ? (
                <div className="space-y-6">
                    <Card className="bg-slate-900/60 border-slate-800 rounded-2xl overflow-hidden">
                        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                            <h4 className="font-bold text-white text-sm">Pending & Historic Crypto Withdrawals</h4>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase bg-slate-950/40">
                                        <th className="p-3">Reseller</th>
                                        <th className="p-3">Coin</th>
                                        <th className="p-3">Amount</th>
                                        <th className="p-3">Wallet Address</th>
                                        <th className="p-3">Status</th>
                                        <th className="p-3">Date</th>
                                        <th className="p-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {withdrawals.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="p-6 text-center text-slate-500">
                                                No withdrawal requests found.
                                            </td>
                                        </tr>
                                    ) : (
                                        withdrawals.map(w => (
                                            <tr key={w.id} className="border-b border-slate-800/60 hover:bg-slate-800/20">
                                                <td className="p-3">
                                                    <span className="font-bold text-white block">{w.user?.name || `User #${w.user_id}`}</span>
                                                    <span className="text-xs text-slate-400">{w.user?.email}</span>
                                                </td>
                                                <td className="p-3 font-mono text-cyan-400 font-bold">{w.coin}</td>
                                                <td className="p-3 font-mono font-extrabold text-white">{w.amount}</td>
                                                <td className="p-3 font-mono text-xs text-slate-300 truncate max-w-[180px]">
                                                    {w.wallet_address}
                                                </td>
                                                <td className="p-3">
                                                    {w.status === 'approved' ? (
                                                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]">
                                                            APPROVED & PAID
                                                        </Badge>
                                                    ) : w.status === 'rejected' ? (
                                                        <Badge className="bg-rose-500/20 text-rose-400 border-rose-500/30 text-[10px]">
                                                            REJECTED
                                                        </Badge>
                                                    ) : (
                                                        <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]">
                                                            PENDING APPROVAL
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="p-3 text-xs text-slate-400">
                                                    {new Date(w.created_at).toLocaleDateString()}
                                                </td>
                                                <td className="p-3 text-right space-x-2">
                                                    {w.status === 'pending' && (
                                                        <>
                                                            <button
                                                                onClick={() => {
                                                                    setSelectedWithdrawal(w)
                                                                    setTxHash('')
                                                                    setAdminNotes('')
                                                                }}
                                                                className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs px-2.5 py-1 rounded-lg transition"
                                                            >
                                                                Approve & Pay
                                                            </button>
                                                            <button
                                                                onClick={() => handleReject(w)}
                                                                className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs px-2.5 py-1 rounded-lg transition"
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>
            ) : activeTab === 'users' ? (
                <Card className="bg-slate-900/60 border-slate-800 rounded-2xl overflow-hidden">
                    <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <h4 className="font-bold text-white text-sm">Reseller Permissions & Operating Models</h4>
                        <div className="flex items-center gap-3">
                            <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={resellersOnly}
                                    onChange={e => setResellersOnly(e.target.checked)}
                                    className="rounded border-slate-700 bg-slate-950 text-cyan-500"
                                />
                                Resellers Only
                            </label>
                            <input
                                placeholder="Search by name or email..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && loadData()}
                                className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 w-56"
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-800 text-slate-400 text-xs uppercase bg-slate-950/40">
                                    <th className="p-3">User</th>
                                    <th className="p-3">Available Balance</th>
                                    <th className="p-3">Locked (In Payout)</th>
                                    <th className="p-3">Reseller Model</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map(u => (
                                    <tr key={u.id} className="border-b border-slate-800/60 hover:bg-slate-800/20">
                                        <td className="p-3">
                                            <span className="font-bold text-white block">{u.name}</span>
                                            <span className="text-xs text-slate-400">{u.email}</span>
                                        </td>
                                        <td className="p-3 font-mono font-bold text-emerald-400">
                                            ${parseFloat(String(u.reseller_balance || 0)).toFixed(2)}
                                        </td>
                                        <td className="p-3 font-mono text-amber-400">
                                            ${parseFloat(String(u.locked_reseller_balance || 0)).toFixed(2)}
                                        </td>
                                        <td className="p-3">
                                            {u.reseller_plan_type === 'own_inventory' ? (
                                                <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30 text-[10px] flex items-center gap-1 w-fit">
                                                    <ShoppingCart className="w-2.5 h-2.5" /> Own Inventory
                                                </Badge>
                                            ) : u.reseller_plan_type === 'zero_cost' ? (
                                                <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-[10px] flex items-center gap-1 w-fit">
                                                    <Percent className="w-2.5 h-2.5" /> Zero Cost (30% cap)
                                                </Badge>
                                            ) : (
                                                <span className="text-slate-600 text-xs">—</span>
                                            )}
                                        </td>
                                        <td className="p-3">
                                            {u.is_reseller ? (
                                                <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30 text-[10px]">
                                                    AUTHORIZED RESELLER
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-slate-500 border-slate-800 text-[10px]">
                                                    STANDARD USER
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="p-3 text-right">
                                            <button
                                                onClick={() => handleToggleReseller(u)}
                                                className={`text-xs font-bold px-3 py-1.5 rounded-lg transition ${
                                                    u.is_reseller
                                                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30'
                                                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                                                }`}
                                            >
                                                {u.is_reseller ? 'Revoke Reseller' : 'Grant Reseller Access'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            ) : (
                /* Tab 3: Reseller Wholesale Plans ($ USD) */
                <div className="space-y-6">
                    {/* Information Banner */}
                    <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-800/40 text-cyan-200 flex items-start justify-between gap-4 shadow-lg shadow-cyan-950/10">
                        <div className="flex items-start gap-3">
                            <Info className="w-5 h-5 text-cyan-400 mt-0.5 flex-shrink-0" />
                            <div className="text-xs space-y-1">
                                <h4 className="font-bold text-cyan-300 text-sm">Reseller Wholesale Base Pricing ($ USD)</h4>
                                <p className="text-cyan-200/80 leading-relaxed">
                                    These plans represent the base hardware costs available to authorized resellers. When an end-customer buys via a storefront or checkout link, the reseller pays Vertex this wholesale rate in USD (processed through cryptocurrency). Resellers under the Zero-Cost model can mark up these plans by up to <strong>+30% profit</strong>.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleOpenCreatePlan}
                            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition whitespace-nowrap cursor-pointer active:scale-95"
                        >
                            <Plus className="w-4 h-4" /> Add Wholesale Plan
                        </button>
                    </div>

                    {/* Plans Grid */}
                    {resellerPlans.length === 0 ? (
                        <Card className="bg-slate-900/60 border-slate-800 rounded-2xl p-12 text-center">
                            <Server className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                            <h3 className="text-base font-bold text-white mb-1">No Reseller Wholesale Plans Found</h3>
                            <p className="text-xs text-slate-400 max-w-md mx-auto mb-4">
                                You haven't designated any VPS plans for resellers yet. Create a wholesale plan to allow resellers to publish it to their storefronts.
                            </p>
                            <button
                                onClick={handleOpenCreatePlan}
                                className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5 transition"
                            >
                                <Plus className="w-4 h-4" /> Create Wholesale Plan
                            </button>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {resellerPlans.map(plan => {
                                const basePrice = plan.price ?? 0
                                const maxRetail = basePrice * 1.3
                                const maxProfit = basePrice * 0.3
                                const isShared = !plan.plan_type || plan.plan_type === 'both'

                                return (
                                    <Card
                                        key={plan.id}
                                        className="bg-slate-900/60 border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between transition"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/[0.15] text-cyan-300 border border-cyan-500/30">
                                                    {isShared ? 'Shared (Platform + Reseller)' : 'Reseller Wholesale Exclusive'}
                                                </span>
                                                <span className="text-[10px] text-slate-500 font-mono">#{plan.id}</span>
                                            </div>

                                            <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                                            <p className="text-xs text-slate-400 mt-0.5 mb-4 line-clamp-2">
                                                {plan.description || 'Virtual Private Server instance for reseller distribution.'}
                                            </p>

                                            {/* Hardware Specs */}
                                            <div className="space-y-2 text-xs font-semibold text-slate-300 border-t border-slate-800/80 pt-3 pb-4">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-400 flex items-center gap-1.5">
                                                        <Cpu className="w-3.5 h-3.5 text-blue-400" /> Compute:
                                                    </span>
                                                    <span className="text-white font-bold">{plan.cpu} vCPU Core{plan.cpu > 1 ? 's' : ''}</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-400 flex items-center gap-1.5">
                                                        <Server className="w-3.5 h-3.5 text-emerald-400" /> Memory:
                                                    </span>
                                                    <span className="text-white font-bold">
                                                        {plan.ram >= 1024 ? `${(plan.ram / 1024).toFixed(0)} GB` : `${plan.ram} MB`} RAM
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-slate-400 flex items-center gap-1.5">
                                                        <HardDrive className="w-3.5 h-3.5 text-indigo-400" /> NVMe Storage:
                                                    </span>
                                                    <span className="text-white font-bold">{plan.disk} GB SSD</span>
                                                </div>
                                            </div>

                                            {/* Pricing & 30% Profit Highlight */}
                                            <div className="border-t border-slate-800/80 pt-3 space-y-2">
                                                <div className="flex items-baseline justify-between">
                                                    <span className="text-xs text-slate-400">Vertex Wholesale Base:</span>
                                                    <span className="text-lg font-extrabold text-cyan-400">
                                                        ${basePrice.toFixed(2)} <span className="text-xs text-slate-400 font-normal">USD/mo</span>
                                                    </span>
                                                </div>
                                                <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-800/30 text-[11px] space-y-1">
                                                    <div className="flex justify-between text-slate-300">
                                                        <span>Max Zero-Cost Retail:</span>
                                                        <span className="font-bold text-white">${maxRetail.toFixed(2)} USD</span>
                                                    </div>
                                                    <div className="flex justify-between text-emerald-400 font-semibold">
                                                        <span>Reseller Margin Cap (+30%):</span>
                                                        <span>+${maxProfit.toFixed(2)} USD</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 mt-5 pt-3 border-t border-slate-800">
                                            <button
                                                onClick={() => handleOpenEditPlan(plan)}
                                                className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center justify-center gap-1 transition"
                                            >
                                                <Pencil className="w-3.5 h-3.5" /> Edit Base Price
                                            </button>
                                            <button
                                                onClick={() => handleDeletePlan(plan.id, plan.name)}
                                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition"
                                                title="Delete Plan"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </Card>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* Grant Reseller Modal — Plan Type Selection */}
            {grantTarget && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <Card className="bg-slate-900 border-slate-700 p-6 rounded-2xl max-w-lg w-full space-y-5">
                        <div className="flex items-center gap-3">
                            <div className="bg-cyan-500/20 p-2.5 rounded-xl">
                                <ShieldCheck className="w-5 h-5 text-cyan-400" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-white">Grant Reseller Access</h3>
                                <p className="text-xs text-slate-400">Granting to <strong className="text-slate-200">{grantTarget.name}</strong> ({grantTarget.email})</p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Select Reseller Plan Model</p>
                            <div
                                onClick={() => setSelectedPlanType('zero_cost')}
                                className={`cursor-pointer border rounded-xl p-4 transition-all ${
                                    selectedPlanType === 'zero_cost'
                                        ? 'border-blue-500 bg-blue-500/10'
                                        : 'border-slate-700 hover:border-slate-600'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="bg-blue-500/20 p-2 rounded-lg">
                                        <Percent className="w-4 h-4 text-blue-400" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-white text-sm">Zero Cost</p>
                                        <p className="text-xs text-slate-400">Reseller marks up our base plans up to 30%. Zero cost to us on sales, we earn on what we sell to them.</p>
                                    </div>
                                </div>
                            </div>
                            <div
                                onClick={() => setSelectedPlanType('own_inventory')}
                                className={`cursor-pointer border rounded-xl p-4 transition-all ${
                                    selectedPlanType === 'own_inventory'
                                        ? 'border-violet-500 bg-violet-500/10'
                                        : 'border-slate-700 hover:border-slate-600'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="bg-violet-500/20 p-2 rounded-lg">
                                        <ShoppingCart className="w-4 h-4 text-violet-400" />
                                    </div>
                                    <div>
                                        <p className="font-bold text-white text-sm">Own Inventory</p>
                                        <p className="text-xs text-slate-400">Reseller purchases servers from us at our price and sets any custom markup. We profit from their wholesale orders.</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-slate-400 mb-1 block">Admin Notes (optional)</label>
                            <input
                                placeholder="e.g. Partner discount applied"
                                value={grantNotes}
                                onChange={e => setGrantNotes(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm"
                            />
                        </div>

                        <div className="flex gap-2 pt-1">
                            <button
                                onClick={handleConfirmGrant}
                                disabled={actionLoading}
                                className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 rounded-lg text-sm transition"
                            >
                                {actionLoading ? 'Granting...' : 'Confirm Grant Access'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setGrantTarget(null)}
                                className="bg-slate-800 text-slate-300 border border-slate-700 px-4 py-2.5 rounded-lg text-sm"
                            >
                                Cancel
                            </button>
                        </div>
                    </Card>
                </div>
            )}

            {/* Approve Withdrawal Modal */}
            {selectedWithdrawal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <Card className="bg-slate-900 border-slate-700 p-6 rounded-2xl max-w-md w-full space-y-4">
                        <h3 className="text-lg font-bold text-white">Approve Payout #{selectedWithdrawal.id}</h3>
                        <p className="text-xs text-slate-400">
                            Transferring <strong>{selectedWithdrawal.amount} {selectedWithdrawal.coin}</strong> to {selectedWithdrawal.wallet_address}
                        </p>
                        <form onSubmit={handleApprove} className="space-y-4">
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Blockchain Transaction Hash (TxID) *</label>
                                <input
                                    required
                                    placeholder="e.g. 0xabc123..."
                                    value={txHash}
                                    onChange={e => setTxHash(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono text-xs"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Admin Notes (optional)</label>
                                <input
                                    placeholder="e.g. Sent via Binance"
                                    value={adminNotes}
                                    onChange={e => setAdminNotes(e.target.value)}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs"
                                />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2 rounded-lg text-sm transition"
                                >
                                    {actionLoading ? 'Recording...' : 'Confirm Paid'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedWithdrawal(null)}
                                    className="bg-slate-800 text-slate-300 border border-slate-700 px-4 py-2 rounded-lg text-sm"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}

            {/* Create/Edit Reseller Wholesale Plan Modal */}
            {planModalOpen && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <Card className="bg-slate-900 border-slate-700 p-6 rounded-2xl max-w-lg w-full space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <h3 className="text-lg font-bold text-white">
                                {editingPlanId ? 'Edit Wholesale Base Plan' : 'Create Reseller Wholesale Plan'}
                            </h3>
                            <button onClick={() => setPlanModalOpen(false)} className="text-slate-400 hover:text-white text-xs">
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleSavePlan} className="space-y-4">
                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Plan Name *</label>
                                <input
                                    required
                                    value={planName}
                                    onChange={e => setPlanName(e.target.value)}
                                    placeholder="e.g. Reseller Starter VPS"
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="text-xs text-slate-400 mb-1 block">vCPU Cores</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={planCpu}
                                        onChange={e => setPlanCpu(Math.max(1, Number(e.target.value)))}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-slate-400 mb-1 block">RAM (MB)</label>
                                    <input
                                        type="number"
                                        min="256"
                                        step="256"
                                        value={planRam}
                                        onChange={e => setPlanRam(Math.max(128, Number(e.target.value)))}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm"
                                    />
                                    <span className="text-[10px] text-slate-500">{(planRam / 1024).toFixed(1)} GB</span>
                                </div>
                                <div>
                                    <label className="text-xs text-slate-400 mb-1 block">Disk (GB)</label>
                                    <input
                                        type="number"
                                        min="5"
                                        value={planDisk}
                                        onChange={e => setPlanDisk(Math.max(1, Number(e.target.value)))}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">
                                    Base Wholesale Price ($ USD / month) *
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={planPrice}
                                    onChange={e => setPlanPrice(Math.max(0, Number(e.target.value)))}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm"
                                />
                            </div>

                            {/* Profit calculation summary */}
                            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-800/30 text-xs space-y-1 text-cyan-200">
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Vertex Wholesale Cost:</span>
                                    <span className="font-bold text-white">${(planPrice || 0).toFixed(2)} USD</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-400">Max Reseller Retail (30% Cap):</span>
                                    <span className="font-bold text-white">${((planPrice || 0) * 1.3).toFixed(2)} USD</span>
                                </div>
                                <div className="flex justify-between text-emerald-400 font-semibold border-t border-cyan-800/30 pt-1">
                                    <span>Max Reseller Profit:</span>
                                    <span>+${((planPrice || 0) * 0.3).toFixed(2)} USD</span>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Target Availability</label>
                                <select
                                    value={planTargetType}
                                    onChange={e => setPlanTargetType(e.target.value as 'reseller' | 'both')}
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-xs"
                                >
                                    <option value="reseller">Reseller Only (Wholesale Catalog)</option>
                                    <option value="both">Shared (Available to both Platform & Resellers)</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-xs text-slate-400 mb-1 block">Description (optional)</label>
                                <input
                                    value={planDesc}
                                    onChange={e => setPlanDesc(e.target.value)}
                                    placeholder="Short plan summary"
                                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm"
                                />
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="submit"
                                    disabled={planSubmitting}
                                    className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 rounded-lg text-sm transition disabled:opacity-50"
                                >
                                    {planSubmitting ? 'Saving...' : editingPlanId ? 'Update Wholesale Price' : 'Create Wholesale Plan'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPlanModalOpen(false)}
                                    className="bg-slate-800 text-slate-300 border border-slate-700 px-4 py-2.5 rounded-lg text-sm"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}
        </div>
    )
}
