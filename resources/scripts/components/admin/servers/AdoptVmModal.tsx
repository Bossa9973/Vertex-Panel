import { useState, useEffect } from 'react'
import Modal from '@/components/elements/Modal'
import Button from '@/components/elements/Button'
import Spinner from '@/components/elements/Spinner'
import useNodesSWR from '@/api/admin/nodes/useNodesSWR'
import useUsersSWR from '@/api/admin/users/useUsersSWR'
import {
    searchAdoptArchives,
    inspectAdoptVm,
    executeAdoptVm,
    AdoptArchiveItem,
    AdoptInspectionResult,
} from '@/api/admin/servers/adoptVm'

interface Props {
    open: boolean
    onClose: () => void
    onSuccess?: () => void
}

type Mode = 'archive_search' | 'manual_input'

const AdoptVmModal = ({ open, onClose, onSuccess }: Props) => {
    const [mode, setMode] = useState<Mode>('archive_search')
    const [searchQuery, setSearchQuery] = useState('')
    const [searching, setSearching] = useState(false)
    const [archives, setArchives] = useState<AdoptArchiveItem[]>([])

    // Manual input state
    const [manualNodeId, setManualNodeId] = useState<string>('')
    const [manualVmid, setManualVmid] = useState<string>('')
    const [manualUserId, setManualUserId] = useState<string>('')

    // Inspection state
    const [inspecting, setInspecting] = useState(false)
    const [inspection, setInspection] = useState<AdoptInspectionResult | null>(null)
    const [errorMsg, setErrorMsg] = useState<string | null>(null)

    // Customization state
    const [customName, setCustomName] = useState('')
    const [customPlanTier, setCustomPlanTier] = useState<'free' | 'paid'>('free')
    const [expiryType, setExpiryType] = useState<'default' | 'custom_days' | 'custom_date'>('default')
    const [customDays, setCustomDays] = useState('30')
    const [customDate, setCustomDate] = useState('')
    const [overrideQuota, setOverrideQuota] = useState(false)
    const [selectedUserId, setSelectedUserId] = useState<string>('')

    // Execution state
    const [executing, setExecuting] = useState(false)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)

    // Load nodes for dropdown
    const { data: nodesData } = useNodesSWR({ query: '' })
    // Load users for dropdown
    const { data: usersData } = useUsersSWR({ query: '' })

    // Auto-search archives on mount or query change
    useEffect(() => {
        if (!open) {
            // Reset modal state on close
            setInspection(null)
            setErrorMsg(null)
            setSuccessMessage(null)
            setOverrideQuota(false)
            return
        }

        const timer = setTimeout(async () => {
            setSearching(true)
            try {
                const results = await searchAdoptArchives(searchQuery)
                setArchives(results)
            } catch (e: any) {
                // Ignore search aborts
            } finally {
                setSearching(false)
            }
        }, 250)

        return () => clearTimeout(timer)
    }, [open, searchQuery])

    // Trigger inspection for a given Node + VMID
    const handleInspect = async (nodeId: number, vmid: number, targetUserId?: number) => {
        setInspecting(true)
        setErrorMsg(null)
        setSuccessMessage(null)

        try {
            const res = await inspectAdoptVm({
                nodeId,
                vmid,
                targetUserId: targetUserId || (selectedUserId ? parseInt(selectedUserId) : undefined),
            })

            if (!res.ok) {
                setErrorMsg(res.error || 'Failed to inspect VM on hypervisor.')
                setInspection(null)
            } else {
                setInspection(res)
                setCustomName(res.archive?.name || res.proxmox_name || `VPS #${vmid}`)
                setCustomPlanTier((res.archive?.plan_tier as 'free' | 'paid') || 'free')
                if (res.target_user?.id) {
                    setSelectedUserId(res.target_user.id.toString())
                }
                setOverrideQuota(Boolean(res.quota?.exceeded))
            }
        } catch (e: any) {
            setErrorMsg(e.response?.data?.error || e.message || 'Inspection failed.')
            setInspection(null)
        } finally {
            setInspecting(false)
        }
    }

    // Trigger execution
    const handleAdopt = async () => {
        if (!inspection || !inspection.node?.id || !inspection.vmid) return
        setExecuting(true)
        setErrorMsg(null)

        try {
            const res = await executeAdoptVm({
                nodeId: inspection.node.id,
                vmid: inspection.vmid,
                targetUserId: selectedUserId ? parseInt(selectedUserId) : inspection.target_user?.id,
                name: customName || undefined,
                planTier: customPlanTier,
                customExpiryDays: expiryType === 'custom_days' && customDays ? parseInt(customDays) : undefined,
                customExpiresAt: expiryType === 'custom_date' && customDate ? customDate : undefined,
                overrideQuota,
            })

            setSuccessMessage(res.message || 'VM adopted successfully!')
            if (onSuccess) {
                onSuccess()
            }
        } catch (e: any) {
            setErrorMsg(e.response?.data?.error || e.message || 'Adoption failed.')
        } finally {
            setExecuting(false)
        }
    }

    return (
        <Modal open={open} onClose={onClose}>
            <Modal.Header>
                <div className='flex items-center gap-3'>
                    <div className='w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400 font-black text-lg'>
                        ⚡
                    </div>
                    <div>
                        <Modal.Title>Adopt Proxmox VM</Modal.Title>
                        <p className='text-xs text-stone-400 mt-0.5'>
                            Re-bind an existing Virtual Machine on Proxmox to a user account with zero data loss.
                        </p>
                    </div>
                </div>
            </Modal.Header>

            <Modal.Body>
                {/* ─── Success Banner ─────────────────────────────────────────── */}
                {successMessage && (
                    <div className='p-4 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-3'>
                        <span className='text-xl'>✅</span>
                        <div>
                            <p className='font-bold'>{successMessage}</p>
                            <p className='text-xs text-emerald-400 mt-0.5'>
                                The server is now actively managed in the panel. All storage and configurations are intact.
                            </p>
                        </div>
                    </div>
                )}

                {/* ─── Error Banner ───────────────────────────────────────────── */}
                {errorMsg && (
                    <div className='p-4 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3'>
                        <span className='text-xl'>⚠️</span>
                        <div className='text-xs leading-relaxed'>
                            <p className='font-bold text-rose-200'>Error</p>
                            <p>{errorMsg}</p>
                        </div>
                    </div>
                )}

                {/* ─── Mode Selector (Tabs) ────────────────────────────────────── */}
                {!inspection && (
                    <div className='space-y-4'>
                        <div className='flex items-center gap-2 p-1 bg-stone-900 border border-stone-800 rounded-xl w-fit'>
                            <button
                                type='button'
                                onClick={() => setMode('archive_search')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                    mode === 'archive_search'
                                        ? 'bg-purple-600 text-white shadow-md'
                                        : 'text-stone-400 hover:text-white'
                                }`}
                            >
                                🔍 Search Deletion History
                            </button>
                            <button
                                type='button'
                                onClick={() => setMode('manual_input')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                    mode === 'manual_input'
                                        ? 'bg-purple-600 text-white shadow-md'
                                        : 'text-stone-400 hover:text-white'
                                }`}
                            >
                                ⚙️ Direct Node & VMID
                            </button>
                        </div>

                        {/* ─── Archive Search View ─────────────────────────────────── */}
                        {mode === 'archive_search' && (
                            <div className='space-y-3'>
                                <input
                                    type='text'
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    placeholder='Search by VM name, slug, hostname, VMID, or user email/discord...'
                                    className='w-full px-3.5 py-2.5 bg-stone-900/90 border border-stone-800 rounded-xl text-xs text-stone-200 placeholder-stone-500 focus:outline-none focus:border-purple-500 transition'
                                />

                                {searching ? (
                                    <div className='py-8 text-center'>
                                        <Spinner flat />
                                    </div>
                                ) : archives.length === 0 ? (
                                    <div className='p-6 text-center text-xs text-stone-500 bg-stone-900/40 border border-stone-800/60 rounded-xl'>
                                        No deleted VM archives matching query. You can also enter the Node & VMID directly via the other tab.
                                    </div>
                                ) : (
                                    <div className='max-h-72 overflow-y-auto space-y-2 pr-1'>
                                        {archives.map(arch => (
                                            <div
                                                key={arch.id}
                                                className='p-3.5 bg-stone-900/70 border border-stone-800/80 hover:border-purple-500/40 rounded-xl flex items-center justify-between gap-4 transition'
                                            >
                                                <div className='space-y-1 min-w-0'>
                                                    <div className='flex items-center gap-2'>
                                                        <span className='font-bold text-xs text-white truncate'>
                                                            {arch.name}
                                                        </span>
                                                        <span className='px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/10 text-purple-300 border border-purple-500/20'>
                                                            VMID #{arch.vmid}
                                                        </span>
                                                        <span className='px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-stone-800 text-stone-400'>
                                                            {arch.plan_tier}
                                                        </span>
                                                        {arch.is_active_in_panel && (
                                                            <span className='px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20'>
                                                                Already in panel
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className='flex items-center gap-3 text-[11px] text-stone-400'>
                                                        <span>📍 {arch.node_name}</span>
                                                        <span>👤 {arch.user_name || arch.user_email || arch.discord_id || 'Unknown'}</span>
                                                        <span>💻 {arch.cpu} Cores • {arch.memory_mb}MB • {arch.disk_gb}GB</span>
                                                    </div>
                                                </div>

                                                <Button
                                                    size='sm'
                                                    variant='outline'
                                                    disabled={inspecting || !arch.node_id || !arch.vmid}
                                                    onClick={() => handleInspect(arch.node_id!, arch.vmid!, arch.user_id || undefined)}
                                                >
                                                    Inspect
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ─── Manual Input View ──────────────────────────────────── */}
                        {mode === 'manual_input' && (
                            <div className='space-y-4 bg-stone-900/50 border border-stone-800 p-4 rounded-xl'>
                                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                                    <div>
                                        <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                            Proxmox Node
                                        </label>
                                        <select
                                            value={manualNodeId}
                                            onChange={e => setManualNodeId(e.target.value)}
                                            className='w-full px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                        >
                                            <option value=''>Select destination node...</option>
                                            {nodesData?.items.map(n => (
                                                <option key={n.id} value={n.id.toString()}>
                                                    {n.name} ({n.fqdn})
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                            Proxmox VMID
                                        </label>
                                        <input
                                            type='number'
                                            value={manualVmid}
                                            onChange={e => setManualVmid(e.target.value)}
                                            placeholder='e.g. 104'
                                            className='w-full px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                        Target User (Optional, can be set during preview)
                                    </label>
                                    <select
                                        value={manualUserId}
                                        onChange={e => setManualUserId(e.target.value)}
                                        className='w-full px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                    >
                                        <option value=''>Auto-detect or select panel user...</option>
                                        {usersData?.items.map(u => (
                                            <option key={u.id} value={u.id.toString()}>
                                                {u.name} ({u.email})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <Button
                                    variant='filled'
                                    color='accent'
                                    disabled={inspecting || !manualNodeId || !manualVmid}
                                    onClick={() => handleInspect(parseInt(manualNodeId), parseInt(manualVmid), manualUserId ? parseInt(manualUserId) : undefined)}
                                >
                                    {inspecting ? 'Connecting to Proxmox...' : 'Inspect VM on Node'}
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {/* ─── Inspection Preview & Confirmation ──────────────────────── */}
                {inspection && (
                    <div className='space-y-5 animate-element'>
                        {/* Live Telemetry Card */}
                        <div className='p-4 bg-stone-900/90 border border-stone-800 rounded-xl space-y-3'>
                            <div className='flex items-center justify-between'>
                                <div className='flex items-center gap-2.5'>
                                    <span className={`w-2.5 h-2.5 rounded-full ${
                                        inspection.power_status === 'running' ? 'bg-emerald-400 animate-pulse' : 'bg-stone-500'
                                    }`} />
                                    <span className='font-bold text-sm text-white'>
                                        Proxmox VM #{inspection.vmid} ({inspection.proxmox_name})
                                    </span>
                                </div>
                                <span className='text-[11px] font-mono uppercase font-bold px-2 py-0.5 rounded bg-stone-800 text-stone-300'>
                                    {inspection.power_status}
                                </span>
                            </div>

                            <div className='grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-stone-800/80 text-xs text-stone-400'>
                                <div>
                                    <span className='block text-[10px] uppercase font-bold text-stone-500'>Node</span>
                                    <span className='font-semibold text-stone-200'>{inspection.node?.name}</span>
                                </div>
                                <div>
                                    <span className='block text-[10px] uppercase font-bold text-stone-500'>vCPU</span>
                                    <span className='font-semibold text-stone-200'>{inspection.specs?.cpu} Cores</span>
                                </div>
                                <div>
                                    <span className='block text-[10px] uppercase font-bold text-stone-500'>RAM</span>
                                    <span className='font-semibold text-stone-200'>{inspection.specs?.memory_mb} MB</span>
                                </div>
                                <div>
                                    <span className='block text-[10px] uppercase font-bold text-stone-500'>Storage</span>
                                    <span className='font-semibold text-stone-200'>{inspection.specs?.disk_gb} GB</span>
                                </div>
                            </div>
                        </div>

                        {/* Recipient User & Settings Form */}
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                            <div>
                                <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                    Recipient Account
                                </label>
                                <select
                                    value={selectedUserId}
                                    onChange={e => setSelectedUserId(e.target.value)}
                                    className='w-full px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                >
                                    <option value=''>Choose recipient user...</option>
                                    {usersData?.items.map(u => (
                                        <option key={u.id} value={u.id.toString()}>
                                            {u.name} ({u.email})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                    Server Display Name
                                </label>
                                <input
                                    type='text'
                                    value={customName}
                                    onChange={e => setCustomName(e.target.value)}
                                    placeholder='e.g. My Ubuntu VPS'
                                    className='w-full px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                />
                            </div>

                            <div>
                                <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                    Plan Tier
                                </label>
                                <select
                                    value={customPlanTier}
                                    onChange={e => setCustomPlanTier(e.target.value as 'free' | 'paid')}
                                    className='w-full px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                >
                                    <option value='free'>Free Tier (72h activity check)</option>
                                    <option value='paid'>Paid Tier (Exempt from activity check)</option>
                                </select>
                            </div>

                            <div>
                                <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                    Expiration Policy
                                </label>
                                <select
                                    value={expiryType}
                                    onChange={e => setExpiryType(e.target.value as any)}
                                    className='w-full px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                >
                                    <option value='default'>Preserve Future / Grant 30 Days</option>
                                    <option value='custom_days'>Custom Duration in Days</option>
                                    <option value='custom_date'>Specific Expiry Date</option>
                                </select>
                            </div>
                        </div>

                        {/* Extra Expiry Inputs */}
                        {expiryType === 'custom_days' && (
                            <div>
                                <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                    Duration (Days)
                                </label>
                                <input
                                    type='number'
                                    min='1'
                                    max='3650'
                                    value={customDays}
                                    onChange={e => setCustomDays(e.target.value)}
                                    className='w-full sm:w-48 px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                />
                            </div>
                        )}

                        {expiryType === 'custom_date' && (
                            <div>
                                <label className='block text-xs font-semibold text-stone-300 mb-1.5'>
                                    Expiration Date
                                </label>
                                <input
                                    type='datetime-local'
                                    value={customDate}
                                    onChange={e => setCustomDate(e.target.value)}
                                    className='w-full sm:w-64 px-3 py-2 bg-stone-900 border border-stone-800 rounded-xl text-xs text-stone-200 focus:outline-none focus:border-purple-500'
                                />
                            </div>
                        )}

                        {/* IPAM Status */}
                        <div className='p-3.5 bg-stone-900/60 border border-stone-800 rounded-xl text-xs space-y-1.5'>
                            <span className='font-bold text-stone-300'>Networking & IP Allocation:</span>
                            {inspection.ipam?.previous_ip_available ? (
                                <p className='text-emerald-400'>
                                    ✅ Previous IP <code className='font-mono bg-emerald-500/10 px-1 py-0.5 rounded'>{inspection.ipam.previous_ip}</code> is unassigned and will be re-claimed.
                                </p>
                            ) : (
                                <p className='text-stone-400'>
                                    ℹ️ Fresh IP will be allocated from node pool ({inspection.ipam?.node_free_ips_count ?? 0} available).
                                </p>
                            )}
                        </div>

                        {/* Quota Warning Banner */}
                        {inspection.quota?.exceeded && (
                            <div className='p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2'>
                                <div className='flex items-center gap-2 text-amber-300 text-xs font-bold'>
                                    <span>⚠️</span> User Resource Quota Exceeded
                                </div>
                                <p className='text-xs text-amber-200/90 leading-relaxed'>
                                    {inspection.quota.warning}
                                </p>
                                <label className='flex items-center gap-2 pt-1 text-xs text-stone-200 cursor-pointer select-none'>
                                    <input
                                        type='checkbox'
                                        checked={overrideQuota}
                                        onChange={e => setOverrideQuota(e.target.checked)}
                                        className='rounded border-stone-700 text-purple-600 focus:ring-purple-500'
                                    />
                                    <span className='font-semibold'>CEO Override: Proceed with adoption despite quota</span>
                                </label>
                            </div>
                        )}
                    </div>
                )}
            </Modal.Body>

            <Modal.Actions>
                {inspection ? (
                    <>
                        <Button
                            variant='outline'
                            disabled={executing}
                            onClick={() => setInspection(null)}
                        >
                            Back
                        </Button>
                        <Button
                            variant='filled'
                            color='accent'
                            loading={executing}
                            disabled={executing || (inspection.quota?.exceeded && !overrideQuota)}
                            onClick={handleAdopt}
                        >
                            Adopt & Bind VM
                        </Button>
                    </>
                ) : (
                    <Button variant='outline' onClick={onClose}>
                        Close
                    </Button>
                )}
            </Modal.Actions>
        </Modal>
    )
}

export default AdoptVmModal
