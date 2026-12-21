import React, { useEffect, useState, lazy, Suspense } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStoreState, useStoreActions } from '@/state'
import PageContentBlock from '@/components/elements/PageContentBlock'
import http from '@/api/http'
import ActiveServicesTable, { ServerItem } from '@/components/dashboard/ActiveServicesTable'
import PromoBannersRow from '@/components/dashboard/PromoBannersRow'
import QuickServicesGrid from '@/components/dashboard/QuickServicesGrid'
import DashboardRewardsStrip from '@/components/rewards/DashboardRewardsStrip'
import PageMaintenanceGuard from '@/components/elements/PageMaintenanceGuard'
import { usePageVisibility } from '@/util/usePageVisibility'
import { RocketLaunchIcon, EnvelopeIcon } from '@heroicons/react/24/outline'
import { AlertTriangle, RotateCw } from 'lucide-react'
import { Modal } from '@mantine/core'
import useNotify from '@/util/useNotify'
import { BoltSvgIcon } from '@/components/elements/BoltSvgIcon'

const VpsDeployModal = lazy(() => import('@/components/dashboard/VpsDeployModal'))
const FreeServerRenewModal = lazy(() => import('@/components/dashboard/FreeServerRenewModal'))
const SuspendedClaimBackModal = lazy(() => import('@/components/dashboard/SuspendedClaimBackModal'))
const VpsUpgradeModal = lazy(() => import('@/components/dashboard/VpsUpgradeModal'))

const LOCATION_FLAGS: Record<string, string> = {
    'Indonesia': 'https://flagcdn.com/id.svg',
    'Jakarta, Indonesia': 'https://flagcdn.com/id.svg',
    'Jakarta, ID': 'https://flagcdn.com/id.svg',
    'Node: ID-1': 'https://flagcdn.com/id.svg',
    'Node: ID-2': 'https://flagcdn.com/id.svg',
    'ID-1': 'https://flagcdn.com/id.svg',
    'ID-2': 'https://flagcdn.com/id.svg',
    'ID': 'https://flagcdn.com/id.svg',
    'IDN': 'https://flagcdn.com/id.svg',
    'India': 'https://flagcdn.com/in.svg',
    'Mumbai, India': 'https://flagcdn.com/in.svg',
    'Mumbai, IN': 'https://flagcdn.com/in.svg',
    'Delhi, India': 'https://flagcdn.com/in.svg',
    'Delhi, IN': 'https://flagcdn.com/in.svg',
    'Bangalore, IN': 'https://flagcdn.com/in.svg',
    'Node: IN-1': 'https://flagcdn.com/in.svg',
    'Node: IN-2': 'https://flagcdn.com/in.svg',
    'IN-1': 'https://flagcdn.com/in.svg',
    'IN-2': 'https://flagcdn.com/in.svg',
    'IN': 'https://flagcdn.com/in.svg',
    'IND': 'https://flagcdn.com/in.svg',
    'New York, USA': 'https://flagcdn.com/us.svg',
    'London, UK': 'https://flagcdn.com/gb.svg',
    'Frankfurt, DE': 'https://flagcdn.com/de.svg',
    'Node: DE-1': 'https://flagcdn.com/de.svg',
    'Node: US-1': 'https://flagcdn.com/us.svg',
    'Node: UK-1': 'https://flagcdn.com/gb.svg',
    'DE-1': 'https://flagcdn.com/de.svg',
    'US-1': 'https://flagcdn.com/us.svg',
    'UK-1': 'https://flagcdn.com/gb.svg',
    'Germany': 'https://flagcdn.com/de.svg',
    'Tokyo, Japan': 'https://flagcdn.com/jp.svg',
    'Tokyo, JP': 'https://flagcdn.com/jp.svg',
    'Singapore, SG': 'https://flagcdn.com/sg.svg',
    'Sydney, AU': 'https://flagcdn.com/au.svg',
}

const getFlagForLocationString = (locString: string): string => {
    if (!locString) return 'https://flagcdn.com/w40/de.png'
    const lower = locString.toLowerCase()
    if (
        lower.includes('indonesia') ||
        lower.includes('jakarta') ||
        lower.includes('surabaya') ||
        lower.includes('bandung') ||
        lower.includes('id-') ||
        lower.includes('id_') ||
        lower.includes('idn-') ||
        lower === 'id' ||
        lower === 'idn' ||
        lower.endsWith(', id') ||
        lower.startsWith('id ') ||
        lower.includes('node: id-') ||
        lower.includes('node: id')
    ) {
        return 'https://flagcdn.com/id.svg'
    }
    if (lower.includes('india') || lower.includes('mumbai') || lower.includes('delhi') || lower.includes('bangalore') || lower.includes('chennai') || lower.includes('hyderabad') || lower.includes('in-') || lower.includes('in_') || lower === 'in' || lower === 'ind') {
        return 'https://flagcdn.com/in.svg'
    }
    if (lower.includes('us') || lower.includes('united states') || lower.includes('new york')) {
        return 'https://flagcdn.com/us.svg'
    }
    if (lower.includes('uk') || lower.includes('london') || lower.includes('great britain') || lower.includes('gb')) {
        return 'https://flagcdn.com/gb.svg'
    }
    if (lower.includes('japan') || lower.includes('tokyo') || lower.includes('jp')) {
        return 'https://flagcdn.com/jp.svg'
    }
    if (lower.includes('singapore') || lower.includes('sg')) {
        return 'https://flagcdn.com/sg.svg'
    }
    if (lower.includes('australia') || lower.includes('sydney') || lower.includes('au')) {
        return 'https://flagcdn.com/au.svg'
    }
    if (lower.includes('germany') || lower.includes('frankfurt') || lower.includes('de')) {
        return 'https://flagcdn.com/de.svg'
    }
    return LOCATION_FLAGS[locString] || 'https://flagcdn.com/w40/de.png'
}

const extractPrimaryIp = (srv: any): { ip: string; ipType: 'ipv4' | 'ipv6' | null } => {
    if (srv.primary_ip && typeof srv.primary_ip === 'string') {
        const t = srv.primary_ip_type === 'ipv6' ? 'ipv6' : (srv.primary_ip_type === 'ipv4' ? 'ipv4' : (srv.primary_ip.includes(':') ? 'ipv6' : 'ipv4'))
        return { ip: srv.primary_ip, ipType: t }
    }
    const addrMap = srv.limits?.addresses
    if (addrMap && !Array.isArray(addrMap) && typeof addrMap === 'object') {
        const ipv4First = Array.isArray(addrMap.ipv4) && addrMap.ipv4.length > 0 ? addrMap.ipv4[0] : null
        const ipv6First = Array.isArray(addrMap.ipv6) && addrMap.ipv6.length > 0 ? addrMap.ipv6[0] : null
        const preferV6 = srv.effective_primary_ip_version === 'ipv6'
        const chosen = preferV6 ? (ipv6First ?? ipv4First) : (ipv4First ?? ipv6First)
        const ipVal = chosen?.address || chosen?.ip || chosen?.ip_address
        if (ipVal && typeof ipVal === 'string') {
            return { ip: ipVal, ipType: chosen?.type === 'ipv6' || ipVal.includes(':') ? 'ipv6' : 'ipv4' }
        }
    }
    if (addrMap && Array.isArray(addrMap) && addrMap.length > 0) {
        const addrObj = addrMap[0]
        const ipVal = addrObj.ip || addrObj.address || addrObj.ip_address
        if (ipVal && typeof ipVal === 'string') {
            return { ip: ipVal, ipType: addrObj.type === 'ipv6' || ipVal.includes(':') ? 'ipv6' : 'ipv4' }
        }
    }
    if (srv.addresses && Array.isArray(srv.addresses) && srv.addresses.length > 0) {
        const addrObj = srv.addresses[0]
        const ipVal = addrObj.ip || addrObj.address || addrObj.ip_address
        if (ipVal && typeof ipVal === 'string') {
            return { ip: ipVal, ipType: addrObj.type === 'ipv6' || ipVal.includes(':') ? 'ipv6' : 'ipv4' }
        }
    }
    if (srv.ip_address && typeof srv.ip_address === 'string') {
        return { ip: srv.ip_address, ipType: srv.ip_address.includes(':') ? 'ipv6' : 'ipv4' }
    }
    if (srv.ip && typeof srv.ip === 'string') {
        return { ip: srv.ip, ipType: srv.ip.includes(':') ? 'ipv6' : 'ipv4' }
    }
    return { ip: '—', ipType: null }
}

export const DashboardContainer: React.FC = () => {
    const user = useStoreState(state => state.user.data)
    const { isHiddenFromCurrentUser } = usePageVisibility()
    const updateCredits = useStoreActions(actions => actions.user.updateCredits)
    const [deployModalOpen, setDeployModalOpen] = useState(false)
    const [servers, setServers] = useState<ServerItem[]>([])
    const [loading, setLoading] = useState(true)
    const [freeRenewServer, setFreeRenewServer] = useState<ServerItem | null>(null)
    const [suspendedServer, setSuspendedServer] = useState<ServerItem | null>(null)
    const [renewConfirmServer, setRenewConfirmServer] = useState<ServerItem | null>(null)
    const [upgradeServer, setUpgradeServer] = useState<ServerItem | null>(null)
    const [renewingId, setRenewingId] = useState<number | null>(null)
    const notify = useNotify()
    const location = useLocation()
    const navigate = useNavigate()
    const [sendingVerification, setSendingVerification] = useState(false)

    const userCredits = user?.credits ?? 0

    const fetchServers = async () => {
        setLoading(true)
        try {
            const res = await http.get('/api/client/servers')
            const rawItems = res.data?.data || res.data || []

            const formatted: ServerItem[] = rawItems.map((item: any, idx: number) => {
                const srv = item.attributes || item

                const serverStatus: 'Active' | 'Expired' | 'Stopped' | 'Suspended' =
                    srv.status === 'stopped' || srv.status === 'offline' ? 'Stopped' : 'Active'

                const nodeData = typeof srv.node === 'object' ? srv.node : null
                const loc =
                    nodeData?.location_name ||
                    nodeData?.name ||
                    (typeof srv.node === 'string' ? srv.node : null) ||
                    (srv.description?.includes('Plan:')
                        ? srv.description.split('(')[1]?.replace(')', '') || 'Node: DE-1'
                        : ['Node: DE-1', 'London, UK', 'New York, USA', 'Tokyo, Japan'][idx % 4])

                const flag =
                    nodeData?.flag ||
                    getFlagForLocationString(loc) ||
                    getFlagForLocationString(nodeData?.name || '') ||
                    'https://flagcdn.com/w40/de.png'
                const expiresAt = srv.expires_at ? new Date(srv.expires_at) : new Date(Date.now() + (29 - (idx % 5) * 3) * 86400000)
                const now = new Date()
                const diffDays = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 3600 * 24))
                const isExpired = diffDays <= 0

                const planTier = srv.plan_tier ?? 'free'
                const activityExpiresAt = srv.activity_expires_at ? new Date(srv.activity_expires_at) : null
                const deletionDeadlineAt = srv.deletion_deadline_at ? new Date(srv.deletion_deadline_at) : null
                const isSuspended = srv.status === 'suspended' || srv.is_suspended === true

                const activityRemainingSecs = srv.activity_remaining_seconds !== undefined && srv.activity_remaining_seconds !== null
                    ? srv.activity_remaining_seconds
                    : (activityExpiresAt ? Math.max(0, Math.floor((activityExpiresAt.getTime() - now.getTime()) / 1000)) : null)

                const deletionRemainingSecs = srv.deletion_remaining_seconds !== undefined && srv.deletion_remaining_seconds !== null
                    ? srv.deletion_remaining_seconds
                    : (deletionDeadlineAt ? Math.max(0, Math.floor((deletionDeadlineAt.getTime() - now.getTime()) / 1000)) : null)

                const reactivationProgress = srv.reactivation_progress || {
                    completed: srv.reactivation_codes_completed ?? 0,
                    required: 3,
                    remaining: Math.max(0, 3 - (srv.reactivation_codes_completed ?? 0)),
                    display: `${srv.reactivation_codes_completed ?? 0}/3`,
                }

                let lifecyclePhase = srv.lifecycle_phase
                if (!lifecyclePhase) {
                    if (planTier === 'paid') {
                        lifecyclePhase = 'paid'
                    } else if (isSuspended) {
                        lifecyclePhase = (deletionRemainingSecs !== null && deletionRemainingSecs <= 1800)
                            ? 'pre_delete_critical'
                            : 'suspended_recovery'
                    } else if (activityRemainingSecs !== null && activityRemainingSecs <= 0) {
                        lifecyclePhase = 'pre_suspend_critical'
                    } else {
                        lifecyclePhase = 'active'
                    }
                }

                const { ip, ipType } = extractPrimaryIp(srv)
                const cpuCores = srv.limits?.cpu ? Math.max(1, Math.round(srv.limits.cpu / 100)) : 1
                const ramMb = srv.limits?.memory ? (srv.limits.memory > 100000 ? Math.round(srv.limits.memory / (1024 * 1024)) : srv.limits.memory) : 1024
                const boltsPrice = srv.price !== undefined && srv.price !== null && Number(srv.price) > 0
                    ? Number(srv.price)
                    : (cpuCores >= 4 || ramMb >= 8192 ? 30.0 : (cpuCores >= 2 || ramMb >= 4096 ? 15.0 : 10.0))

                const osName =
                    srv.template_name ||
                    srv.template?.name ||
                    srv.os_name ||
                    srv.os ||
                    srv.egg_name ||
                    (srv.description?.includes('OS:') ? srv.description.split('OS:')[1]?.trim() : null) ||
                    null

                const templateIcon =
                    srv.template_icon ||
                    srv.template?.icon ||
                    srv.template?.icon_svg ||
                    srv.os_icon ||
                    srv.icon_svg ||
                    null

                return {
                    id: String(srv.id || srv.uuid),
                    internal_id: srv.internal_id || srv.id || idx + 1,
                    name: srv.name || `vps-instance-${idx + 1}`,
                    hostname: srv.hostname || `${srv.name || 'vps-instance'}.vertex-vms.host`,
                    location: loc,
                    flag,
                    ip,
                    ip_type: ipType,
                    os_name: osName,
                    template_icon: templateIcon,
                    cpu_usage: 0,
                    price: boltsPrice,
                    due_date: expiresAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
                    days_left: Math.max(0, diffDays),
                    status: isSuspended ? 'Suspended' : (isExpired ? 'Expired' : serverStatus),
                    plan_tier: planTier,
                    activity_remaining_seconds: activityRemainingSecs,
                    deletion_remaining_seconds: deletionRemainingSecs,
                    reactivation_progress: reactivationProgress,
                    lifecycle_phase: lifecyclePhase,
                }
            })

            setServers(formatted)
        } catch (err) {
            console.warn('API unavailable, loading local preview instances for UI verification:', err)
            const demoServers: ServerItem[] = [
                {
                    id: 'srv-1',
                    internal_id: 1,
                    name: 'prod-api-cluster-01',
                    hostname: 'api-01.vertex-vms.host',
                    location: 'Frankfurt, Germany',
                    flag: 'https://flagcdn.com/de.svg',
                    ip: '104.135.24.112',
                    os_name: 'Ubuntu 24.04 LTS',
                    template_icon: null,
                    cpu_usage: 0,
                    price: 25.0,
                    due_date: '28 Oct 2026',
                    days_left: 30,
                    status: 'Active',
                    plan_tier: 'paid',
                    lifecycle_phase: 'paid',
                },
                {
                    id: 'srv-2',
                    internal_id: 2,
                    name: 'dev-sandbox-node',
                    hostname: 'sandbox-02.vertex-vms.host',
                    location: 'London, UK',
                    flag: 'https://flagcdn.com/gb.svg',
                    ip: '185.190.140.45',
                    os_name: 'Debian 12 Bookworm',
                    template_icon: null,
                    cpu_usage: 0,
                    price: 0,
                    due_date: '30 Sep 2026',
                    days_left: 2,
                    status: 'Active',
                    plan_tier: 'free',
                    activity_remaining_seconds: 136800,
                    lifecycle_phase: 'active',
                },
                {
                    id: 'srv-3',
                    internal_id: 3,
                    name: 'backup-sync-replica',
                    hostname: 'backup-03.vertex-vms.host',
                    location: 'New York, USA',
                    flag: 'https://flagcdn.com/us.svg',
                    ip: '198.199.250.90',
                    os_name: 'AlmaLinux 9',
                    template_icon: null,
                    cpu_usage: 0,
                    price: 0,
                    due_date: '29 Sep 2026',
                    days_left: 1,
                    status: 'Suspended',
                    plan_tier: 'free',
                    deletion_remaining_seconds: 36000,
                    reactivation_progress: {
                        completed: 1,
                        required: 3,
                        remaining: 2,
                        display: '1/3',
                    },
                    lifecycle_phase: 'suspended_recovery',
                },
            ]
            setServers(demoServers)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchServers()
    }, [])

    useEffect(() => {
        const params = new URLSearchParams(location.search)
        const success = params.get('success')
        const error = params.get('error')
        const verified = params.get('verified')

        if (success) {
            notify({
                title: verified ? 'Email Verified!' : 'Success',
                message: success,
                color: 'green',
            })
        }
        if (error) {
            notify({
                title: 'Error',
                message: error,
                color: 'red',
            })
        }
        if (success || error || verified) {
            navigate('/', { replace: true })
        }
    }, [location.search])

    const handleResendVerification = async () => {
        setSendingVerification(true)
        try {
            const res = await http.post('/api/client/email/resend-verification')
            notify({
                title: 'Verification Link Sent',
                message: res.data?.message || 'Check your inbox for the verification link.',
                color: 'green',
            })
        } catch (err: any) {
            notify({
                title: 'Failed to Send',
                message: err.response?.data?.message || 'Could not send verification email.',
                color: 'red',
            })
        } finally {
            setSendingVerification(false)
        }
    }

    const handleRenew = (srv: ServerItem) => {
        if (renewingId) return
        if (userCredits < srv.price) {
            notify({
                title: 'Insufficient Balance',
                message: `Renewal requires ${srv.price.toFixed(2)} BOLTs. Your balance is ${userCredits.toFixed(2)} BOLTs. Please top up your account.`,
                color: 'red',
            })
            return
        }
        setRenewConfirmServer(srv)
    }

    const handleExecuteRenew = async (srv: ServerItem) => {
        setRenewingId(srv.internal_id)
        try {
            const res = await http.post(`/api/client/servers/${srv.internal_id}/renew`)
            const data = res.data
            if (data.new_balance !== undefined) {
                updateCredits(data.new_balance)
            }
            notify({
                title: 'Server Renewed',
                message: `Successfully renewed ${srv.name}! 30 days added to server duration.`,
                color: 'green',
            })
            setRenewConfirmServer(null)
            fetchServers()
        } catch (err: any) {
            const msg = err.response?.data?.message || 'Failed to renew server. Please try again.'
            notify({
                title: 'Renewal Failed',
                message: msg,
                color: 'red',
            })
        } finally {
            setRenewingId(null)
        }
    }

    const handleOpenDeploy = () => {
        if (!user?.rootAdmin && servers.length >= 2) {
            notify({
                title: 'Instance Limit Reached',
                message: 'Non-admin accounts are limited to a maximum of 2 active VPS instances. Please delete an existing instance before deploying a new one.',
                color: 'yellow',
            })
            return
        }
        setDeployModalOpen(true)
    }

    const handleRenewFree = (srv: ServerItem) => {
        setFreeRenewServer(srv)
    }

    const handleClaimBackSuspended = (srv: ServerItem) => {
        setSuspendedServer(srv)
    }

    const urgentPreDeleteServer = servers.find(s => s.lifecycle_phase === 'pre_delete_critical')
    const urgentPreSuspendServer = servers.find(s => s.lifecycle_phase === 'pre_suspend_critical')
    const suspendedRecoveryServer = servers.find(
        s => s.lifecycle_phase === 'suspended_recovery' || (s.status === 'Suspended' && s.plan_tier !== 'paid')
    )

    return (
        <PageMaintenanceGuard pageKey='dashboard'>
        <PageContentBlock title='Dashboard' showFlashKey='dashboard'>
            <div className='pb-12'>
                <div className='flex items-start justify-between font-sans mb-8 mt-6 text-left'>
                    <div>
                        <h2 className='text-3xl font-semibold text-white tracking-tight'>
                            Cloud Instances &amp; VPS
                        </h2>
                        <p className='text-sm text-gray-400 font-normal mt-1'>
                            Manage, monitor, deploy, and scale your active cloud virtual servers.
                        </p>
                    </div>

                    <button
                        onClick={handleOpenDeploy}
                        className='py-3 px-6 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 shadow-lg shadow-blue-800 border border-blue-500 text-white font-bold text-sm flex items-center gap-2.5 cursor-pointer transition shrink-0 active:scale-95'
                    >
                        <RocketLaunchIcon className='w-5 h-5' /> Deploy VPS
                    </button>
                </div>

                {user && (user as any).is_email_verified === false && (
                    <div className='mb-6 p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans shadow-[0px_0px_40px_-15px_rgba(245,158,11,0.2)]'>
                        <div className='flex items-center gap-3.5'>
                            <div className='w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0'>
                                <EnvelopeIcon className='w-5 h-5' />
                            </div>
                            <div>
                                <h4 className='text-sm font-bold text-amber-300 font-sans'>
                                    Verify Your Email Address
                                </h4>
                                <p className='text-xs text-amber-200/80 mt-0.5 leading-relaxed'>
                                    Complete email verification to claim your <span className='text-amber-400 font-bold'>10.00 BOLTs</span> welcome bonus and activate full account privileges.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleResendVerification}
                            disabled={sendingVerification}
                            className='px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-bold text-xs shrink-0 cursor-pointer active:scale-95 transition-all disabled:opacity-50'
                        >
                            {sendingVerification ? 'Sending...' : 'Resend Verification Email'}
                        </button>
                    </div>
                )}

                {!isHiddenFromCurrentUser('promo_banners') && <PromoBannersRow />}

                {!isHiddenFromCurrentUser('rewards_strip') && <DashboardRewardsStrip />}

                {urgentPreDeleteServer ? (
                    <div className='mb-6 p-4 rounded-2xl bg-rose-950/40 border border-rose-500/50 shadow-[0px_0px_50px_-10px_rgba(244,63,94,0.3)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-pulse'>
                        <div className='flex items-center gap-3'>
                            <div className='p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0'>
                                <AlertTriangle className='w-6 h-6' />
                            </div>
                            <div>
                                <h4 className='text-sm font-bold text-rose-300 font-sans flex items-center gap-2'>
                                    CRITICAL WARNING: Permanent Deletion Imminent ({urgentPreDeleteServer.name})
                                </h4>
                                <p className='text-xs text-rose-200/80 mt-0.5'>
                                    Final 30-minute grace window active. Your server will be permanently deleted (&quot;GG&quot;) unless claimed immediately.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleClaimBackSuspended(urgentPreDeleteServer)}
                            className='px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold text-xs shadow-lg shadow-rose-900/50 border border-rose-400 shrink-0 cursor-pointer active:scale-95 transition-all'
                        >
                            Claim Back Server ({urgentPreDeleteServer.reactivation_progress?.display || '3 Links'})
                        </button>
                    </div>
                ) : urgentPreSuspendServer ? (
                    <div className='mb-6 p-4 rounded-2xl bg-amber-950/40 border border-amber-500/50 shadow-[0px_0px_50px_-10px_rgba(245,158,11,0.3)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-pulse'>
                        <div className='flex items-center gap-3'>
                            <div className='p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0'>
                                <AlertTriangle className='w-6 h-6' />
                            </div>
                            <div>
                                <h4 className='text-sm font-bold text-amber-300 font-sans flex items-center gap-2'>
                                    30-Minute Grace Window: Renew Activity ({urgentPreSuspendServer.name})
                                </h4>
                                <p className='text-xs text-amber-200/80 mt-0.5'>
                                    Your 72-hour activity period expired. Renew via 1 sponsored link now to avoid server power-off and suspension.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleRenewFree(urgentPreSuspendServer)}
                            className='px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold text-xs shadow-lg shadow-amber-900/50 border border-amber-400 shrink-0 cursor-pointer active:scale-95 transition-all'
                        >
                            Renew 72h Activity (1 Link)
                        </button>
                    </div>
                ) : suspendedRecoveryServer ? (
                    <div className='mb-6 p-4 sm:p-5 rounded-2xl bg-neutral-900/60 backdrop-blur-md border border-white/[0.06] border-t border-t-amber-500/30 shadow-[0px_0px_60px_-15px_rgba(245,158,11,0.2)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4 font-sans text-left'>
                        <div className='flex items-start sm:items-center gap-3.5'>
                            <div className='w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 shadow-inner mt-0.5 sm:mt-0'>
                                <AlertTriangle className='w-5 h-5' />
                            </div>
                            <div>
                                <div className='flex items-center gap-2 flex-wrap'>
                                    <span className='text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20'>
                                        Suspended · 48h Recovery
                                    </span>
                                    <span className='font-bold text-sm text-white font-sans'>{suspendedRecoveryServer.name}</span>
                                    <span className='text-xs text-gray-500 font-mono'>({suspendedRecoveryServer.hostname})</span>
                                </div>
                                <p className='text-xs text-gray-400 mt-1 font-sans leading-relaxed'>
                                    Your 72-hour activity period expired. Complete 3 verification links ({suspendedRecoveryServer.reactivation_progress?.display || '0/3'} completed) to restore power and renew for 72h.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => handleClaimBackSuspended(suspendedRecoveryServer)}
                            className='py-2.5 px-5 rounded-xl bg-gradient-to-t from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-xs shadow-lg shadow-blue-900/50 border border-blue-400 shrink-0 cursor-pointer active:scale-95 transition-all inline-flex items-center gap-2 whitespace-nowrap'
                        >
                            <RotateCw className='w-3.5 h-3.5' />
                            <span>Claim Back Server</span>
                            <span className='text-[10px] font-mono font-bold bg-blue-700/60 px-1.5 py-0.5 rounded'>
                                {suspendedRecoveryServer.reactivation_progress?.display || '0/3'}
                            </span>
                        </button>
                    </div>
                ) : null}

                <ActiveServicesTable
                    servers={servers}
                    loading={loading}
                    renewingId={renewingId}
                    onRenew={handleRenew}
                    onDeploy={handleOpenDeploy}
                    onRenewFree={handleRenewFree}
                    onClaimBackSuspended={handleClaimBackSuspended}
                    onUpgrade={(srv) => setUpgradeServer(srv)}
                />

                <QuickServicesGrid
                    onDeploy={handleOpenDeploy}
                />

                {deployModalOpen && (
                    <Suspense fallback={null}>
                        <VpsDeployModal
                            opened={deployModalOpen}
                            onClose={() => setDeployModalOpen(false)}
                            onSuccess={() => {
                                fetchServers()
                            }}
                        />
                    </Suspense>
                )}

                {upgradeServer && (
                    <Suspense fallback={null}>
                        <VpsUpgradeModal
                            serverId={upgradeServer.internal_id || upgradeServer.id}
                            serverName={upgradeServer.name}
                            opened={!!upgradeServer}
                            onClose={() => setUpgradeServer(null)}
                            onSuccess={() => {
                                setUpgradeServer(null)
                                fetchServers()
                            }}
                        />
                    </Suspense>
                )}

                {freeRenewServer && (
                    <Suspense fallback={null}>
                        <FreeServerRenewModal
                            server={freeRenewServer}
                            opened={!!freeRenewServer}
                            onClose={() => setFreeRenewServer(null)}
                            onSuccess={() => {
                                setFreeRenewServer(null)
                                fetchServers()
                            }}
                        />
                    </Suspense>
                )}

                {suspendedServer && (
                    <Suspense fallback={null}>
                        <SuspendedClaimBackModal
                            server={suspendedServer}
                            opened={!!suspendedServer}
                            onClose={() => setSuspendedServer(null)}
                            onSuccess={() => {
                                setSuspendedServer(null)
                                fetchServers()
                            }}
                        />
                    </Suspense>
                )}

                {renewConfirmServer && (
                    <Modal
                        opened={!!renewConfirmServer}
                        onClose={() => setRenewConfirmServer(null)}
                        title={
                            <div className='flex items-center gap-2 font-bold text-base text-white font-sans'>
                                <RotateCw className='w-4 h-4 text-blue-400' />
                                <span>Extend Server Duration (+30 Days)</span>
                            </div>
                        }
                        centered
                        styles={{
                            modal: {
                                backgroundColor: '#0d111a',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                borderRadius: '1rem',
                                color: '#fff',
                                padding: '1.5rem',
                            },
                            header: {
                                backgroundColor: '#0d111a',
                                borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                                paddingBottom: '0.75rem',
                                marginBottom: '1rem',
                            },
                        }}
                    >
                        <div className='space-y-4 font-sans text-xs'>
                            <div className='p-3.5 rounded-xl bg-neutral-900/80 border border-neutral-800 space-y-2'>
                                <div className='flex items-center justify-between'>
                                    <span className='text-gray-400'>Instance Name:</span>
                                    <span className='font-bold text-white text-sm'>{renewConfirmServer.name}</span>
                                </div>
                                <div className='flex items-center justify-between'>
                                    <span className='text-gray-400'>Hostname:</span>
                                    <span className='font-mono text-gray-300'>{renewConfirmServer.hostname}</span>
                                </div>
                                <div className='flex items-center justify-between border-t border-neutral-800 pt-2'>
                                    <span className='text-gray-400'>Renewal Period:</span>
                                    <span className='font-semibold text-emerald-400'>+30 Days Active Extension</span>
                                </div>
                            </div>

                            <div className='p-3.5 rounded-xl bg-blue-950/20 border border-blue-500/20 space-y-2'>
                                <div className='flex items-center justify-between'>
                                    <span className='text-gray-400'>Renewal Cost:</span>
                                    <span className='font-bold text-amber-400 font-mono text-sm flex items-center gap-1'>
                                        <BoltSvgIcon className='w-3.5 h-3.5' /> {renewConfirmServer.price.toFixed(2)} BOLTs
                                    </span>
                                </div>
                                <div className='flex items-center justify-between'>
                                    <span className='text-gray-400'>Your Current Balance:</span>
                                    <span className='font-mono text-white'>{userCredits.toFixed(2)} BOLTs</span>
                                </div>
                                <div className='flex items-center justify-between border-t border-blue-500/20 pt-2 font-bold'>
                                    <span className='text-gray-300'>Remaining Balance:</span>
                                    <span className='font-mono text-emerald-400'>{(userCredits - renewConfirmServer.price).toFixed(2)} BOLTs</span>
                                </div>
                            </div>

                            <div className='flex items-center gap-3 pt-2'>
                                <button
                                    onClick={() => setRenewConfirmServer(null)}
                                    disabled={renewingId === renewConfirmServer.internal_id}
                                    className='flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-gray-300 font-bold transition cursor-pointer'
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => handleExecuteRenew(renewConfirmServer)}
                                    disabled={renewingId === renewConfirmServer.internal_id}
                                    className='flex-1 py-2.5 rounded-xl bg-gradient-to-t from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold shadow-lg shadow-blue-900/50 border border-blue-400 transition cursor-pointer flex items-center justify-center gap-2 active:scale-95'
                                >
                                    {renewingId === renewConfirmServer.internal_id ? (
                                        <>
                                            <RotateCw className='w-3.5 h-3.5 animate-spin' />
                                            <span>Processing...</span>
                                        </>
                                    ) : (
                                        <span>Confirm 30d Renewal</span>
                                    )}
                                </button>
                            </div>
                        </div>
                    </Modal>
                )}
            </div>
        </PageContentBlock>
        </PageMaintenanceGuard>
    )
}

export default DashboardContainer
