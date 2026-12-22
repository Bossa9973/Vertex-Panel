import { useState, useEffect } from 'react'
import PageContentBlock from '@/components/elements/PageContentBlock'
import http from '@/api/http'
import {
    CpuChipIcon,
    UsersIcon,
    KeyIcon,
    BoltIcon,
    ExclamationTriangleIcon,
    ArrowPathIcon,
    MagnifyingGlassIcon,
    ShieldExclamationIcon,
    CheckCircleIcon,
    ClockIcon,
} from '@heroicons/react/24/outline'

interface EonOverview {
    active_tokens: number
    active_users: number
    total_inferences: number
    total_bolts_spent: number
    inferences_last_24h: number
    bolts_spent_last_24h: number
    recent_activity: Array<{
        id: number
        event: string
        description: string
        actor: { id: number; name: string; email: string } | null
        ip: string
        properties: Record<string, any>
        created_at: string | null
    }>
}

interface EonUser {
    id: number
    name: string
    email: string
    credits: number
    root_admin: boolean
    is_pro: boolean
    is_email_verified: boolean
    active_tokens: number
    last_token_used_at: string | null
    total_inferences: number
    total_bolts_spent: number
    created_at: string | null
}

const AdminEonContainer = () => {
    const [overview, setOverview] = useState<EonOverview | null>(null)
    const [users, setUsers] = useState<EonUser[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [actionMsg, setActionMsg] = useState<{ text: string; error?: boolean } | null>(null)

    const [revokingUserId, setRevokingUserId] = useState<number | null>(null)
    const [showEmergencyModal, setShowEmergencyModal] = useState(false)
    const [emergencyLoading, setEmergencyLoading] = useState(false)

    const fetchOverview = async () => {
        try {
            const res = await http.get('/api/admin/eon/overview')
            if (res.data?.ok) {
                setOverview(res.data.data)
            }
        } catch (err: any) {
            console.error('Failed to load EON overview:', err)
        }
    }

    const fetchUsers = async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/admin/eon/users', {
                params: {
                    page,
                    per_page: 15,
                    search: search.trim() || undefined,
                },
            })
            if (res.data?.ok) {
                setUsers(res.data.data || [])
                setTotalPages(res.data.last_page || 1)
            }
        } catch (err: any) {
            console.error('Failed to load EON users:', err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchOverview()
    }, [])

    useEffect(() => {
        fetchUsers()
    }, [page, search])

    const handleRevokeUser = async (userId: number, email: string) => {
        if (!window.confirm(`Revoke all active EON CLI tokens for ${email}?`)) {
            return
        }

        setRevokingUserId(userId)
        setActionMsg(null)
        try {
            const res = await http.post(`/api/admin/eon/users/${userId}/revoke`)
            if (res.data?.ok) {
                setActionMsg({ text: res.data.message || `Revoked tokens for ${email}.` })
                fetchUsers()
                fetchOverview()
            }
        } catch (err: any) {
            setActionMsg({ text: err.response?.data?.message || 'Failed to revoke tokens', error: true })
        } finally {
            setRevokingUserId(null)
        }
    }

    const handleEmergencyRevokeAll = async () => {
        setEmergencyLoading(true)
        setActionMsg(null)
        try {
            const res = await http.post('/api/admin/eon/emergency-revoke-all')
            if (res.data?.ok) {
                setActionMsg({ text: res.data.message })
                setShowEmergencyModal(false)
                fetchUsers()
                fetchOverview()
            }
        } catch (err: any) {
            setActionMsg({ text: err.response?.data?.message || 'Failed emergency revocation', error: true })
        } finally {
            setEmergencyLoading(false)
        }
    }

    return (
        <PageContentBlock title="EON AI Management">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-neutral-900/80 border border-white/10 rounded-2xl shadow-xl backdrop-blur-xl">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="p-2 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
                                <CpuChipIcon className="w-6 h-6" />
                            </span>
                            <div>
                                <h1 className="text-xl font-bold text-white tracking-tight">EON AI &amp; CLI Management</h1>
                                <p className="text-xs text-gray-400">Autonomous Coding Engine, Device Authorization &amp; Token Telemetry</p>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => { fetchOverview(); fetchUsers(); }}
                            className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-xs font-semibold rounded-xl transition flex items-center gap-2"
                        >
                            <ArrowPathIcon className="w-4 h-4" /> Refresh
                        </button>
                        <button
                            onClick={() => setShowEmergencyModal(true)}
                            className="px-4 py-2 bg-rose-500/[0.15] hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-lg shadow-rose-950/20"
                        >
                            <ShieldExclamationIcon className="w-4 h-4 text-rose-400" /> Emergency Killswitch
                        </button>
                    </div>
                </div>

                {/* Status Message */}
                {actionMsg && (
                    <div className={`p-4 rounded-xl border text-sm flex items-center gap-2 ${actionMsg.error ? 'bg-rose-500/[0.15] border-rose-500/30 text-rose-300' : 'bg-emerald-500/[0.15] border-emerald-500/30 text-emerald-300'}`}>
                        {actionMsg.error ? <ExclamationTriangleIcon className="w-5 h-5 shrink-0" /> : <CheckCircleIcon className="w-5 h-5 shrink-0" />}
                        <span>{actionMsg.text}</span>
                    </div>
                )}

                {/* Telemetry Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-5 bg-neutral-900/70 border border-white/10 rounded-2xl">
                        <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
                            <span>Active CLI Tokens</span>
                            <KeyIcon className="w-4 h-4 text-sky-400" />
                        </div>
                        <div className="mt-3 text-2xl font-extrabold text-white">
                            {overview ? overview.active_tokens : '...'}
                        </div>
                        <div className="mt-1 text-xs text-gray-500">Across all connected devices</div>
                    </div>

                    <div className="p-5 bg-neutral-900/70 border border-white/10 rounded-2xl">
                        <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
                            <span>Active Users</span>
                            <UsersIcon className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="mt-3 text-2xl font-extrabold text-white">
                            {overview ? overview.active_users : '...'}
                        </div>
                        <div className="mt-1 text-xs text-gray-500">With valid EON credentials</div>
                    </div>

                    <div className="p-5 bg-neutral-900/70 border border-white/10 rounded-2xl">
                        <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
                            <span>Total Inferences</span>
                            <CpuChipIcon className="w-4 h-4 text-indigo-400" />
                        </div>
                        <div className="mt-3 text-2xl font-extrabold text-white">
                            {overview ? overview.total_inferences.toLocaleString() : '...'}
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                            {overview ? `${overview.inferences_last_24h} in last 24h` : ''}
                        </div>
                    </div>

                    <div className="p-5 bg-neutral-900/70 border border-white/10 rounded-2xl">
                        <div className="flex items-center justify-between text-gray-400 text-xs font-bold uppercase tracking-wider">
                            <span>BOLTs Consumed</span>
                            <BoltIcon className="w-4 h-4 text-amber-400" />
                        </div>
                        <div className="mt-3 text-2xl font-extrabold text-amber-400">
                            ⚡ {overview ? overview.total_bolts_spent.toFixed(2) : '...'}
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                            {overview ? `⚡ ${overview.bolts_spent_last_24h.toFixed(2)} in last 24h` : ''}
                        </div>
                    </div>
                </div>

                {/* Users Table */}
                <div className="bg-neutral-900/70 border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <span>Connected Users</span>
                            <span className="px-2 py-0.5 bg-white/10 text-gray-300 rounded-full text-xs font-normal">
                                {users.length}
                            </span>
                        </h2>

                        <div className="relative w-full sm:w-72">
                            <MagnifyingGlassIcon className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Search by name, email..."
                                value={search}
                                onChange={e => { setSearch(e.target.value); setPage(1); }}
                                className="w-full bg-[#0d1017] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 outline-none focus:border-sky-500 transition"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-white/10">
                                <tr>
                                    <th className="pb-3 pl-2">User</th>
                                    <th className="pb-3">Status &amp; Verification</th>
                                    <th className="pb-3">Balance</th>
                                    <th className="pb-3">Active Tokens</th>
                                    <th className="pb-3">Inferences</th>
                                    <th className="pb-3">Total Spend</th>
                                    <th className="pb-3 text-right pr-2">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {loading ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-gray-500">
                                            Loading EON user telemetry...
                                        </td>
                                    </tr>
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-gray-500">
                                            No active EON users found matching search.
                                        </td>
                                    </tr>
                                ) : (
                                    users.map(u => (
                                        <tr key={u.id} className="hover:bg-white/[0.02] transition">
                                            <td className="py-3 pl-2 font-medium text-white">
                                                <div>{u.name}</div>
                                                <div className="text-[11px] text-gray-400">{u.email}</div>
                                            </td>
                                            <td className="py-3">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    {u.is_pro ? (
                                                        <span className="px-1.5 py-0.5 bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded text-[10px] font-bold">PRO</span>
                                                    ) : (
                                                        <span className="px-1.5 py-0.5 bg-gray-500/20 text-gray-400 border border-gray-500/30 rounded text-[10px]">FREE</span>
                                                    )}
                                                    {u.is_email_verified ? (
                                                        <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded text-[10px]">Verified</span>
                                                    ) : (
                                                        <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded text-[10px]">Unverified</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3 font-semibold text-amber-400">
                                                ⚡ {u.credits.toFixed(2)}
                                            </td>
                                            <td className="py-3 text-gray-300">
                                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${u.active_tokens > 0 ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20' : 'text-gray-500'}`}>
                                                    {u.active_tokens} active
                                                </span>
                                            </td>
                                            <td className="py-3 text-gray-300">
                                                {u.total_inferences}
                                            </td>
                                            <td className="py-3 font-semibold text-gray-200">
                                                ⚡ {u.total_bolts_spent.toFixed(2)}
                                            </td>
                                            <td className="py-3 text-right pr-2">
                                                {u.active_tokens > 0 ? (
                                                    <button
                                                        onClick={() => handleRevokeUser(u.id, u.email)}
                                                        disabled={revokingUserId === u.id}
                                                        className="px-2.5 py-1 bg-rose-500/[0.15] hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-semibold rounded-lg transition"
                                                    >
                                                        {revokingUserId === u.id ? 'Revoking...' : 'Revoke Tokens'}
                                                    </button>
                                                ) : (
                                                    <span className="text-[11px] text-gray-600">None</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs text-gray-400">
                            <div>Page {page} of {totalPages}</div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page <= 1}
                                    className="px-2.5 py-1 bg-white/5 hover:bg-white/10 rounded disabled:opacity-30"
                                >
                                    Previous
                                </button>
                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page >= totalPages}
                                    className="px-2.5 py-1 bg-white/5 hover:bg-white/10 rounded disabled:opacity-30"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Recent Activity Stream */}
                {overview?.recent_activity && overview.recent_activity.length > 0 && (
                    <div className="bg-neutral-900/70 border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
                        <h2 className="text-base font-bold text-white flex items-center gap-2">
                            <ClockIcon className="w-5 h-5 text-gray-400" />
                            <span>Recent EON Inferences &amp; Authorization Events</span>
                        </h2>
                        <div className="space-y-2">
                            {overview.recent_activity.map(act => (
                                <div key={act.id} className="p-3 bg-white/[0.02] border border-white/5 rounded-xl flex items-center justify-between gap-4 text-xs">
                                    <div className="flex items-center gap-3">
                                        <span className={`w-2 h-2 rounded-full ${act.event.includes('authorized') ? 'bg-emerald-400' : 'bg-sky-400'}`} />
                                        <div>
                                            <div className="text-white font-medium">{act.description}</div>
                                            <div className="text-[11px] text-gray-500">
                                                Actor: {act.actor ? `${act.actor.name} (${act.actor.email})` : 'System'} · IP: {act.ip}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-[11px] text-gray-500 whitespace-nowrap">
                                        {act.created_at ? new Date(act.created_at).toLocaleTimeString() : ''}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Emergency Revoke Modal */}
                {showEmergencyModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                        <div className="bg-[#12151e] border border-rose-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
                            <div className="flex items-center gap-3 text-rose-400">
                                <ShieldExclamationIcon className="w-7 h-7 shrink-0" />
                                <h3 className="text-lg font-bold text-white">Emergency Token Killswitch</h3>
                            </div>
                            <p className="text-xs text-gray-300 leading-relaxed">
                                This will immediately revoke <strong>ALL</strong> active EON CLI and Studio personal access tokens across the entire panel. All currently connected developer sessions will be immediately terminated.
                            </p>
                            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 font-medium">
                                ⚠️ Use only during an active incident or token compromise.
                            </div>
                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button
                                    onClick={() => setShowEmergencyModal(false)}
                                    disabled={emergencyLoading}
                                    className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold rounded-xl transition"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleEmergencyRevokeAll}
                                    disabled={emergencyLoading}
                                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-2"
                                >
                                    {emergencyLoading ? 'Revoking All...' : 'Confirm Revoke All'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </PageContentBlock>
    )
}

export default AdminEonContainer
