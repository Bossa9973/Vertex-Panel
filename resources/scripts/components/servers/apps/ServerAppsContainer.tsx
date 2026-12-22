import { useCallback, useEffect, useState } from 'react'
import { ServerContext } from '@/state/server'
import {
    ArrowPathIcon,
    CommandLineIcon,
    CubeTransparentIcon,
    ExclamationTriangleIcon,
    NoSymbolIcon,
    ServerStackIcon,
} from '@heroicons/react/24/outline'

import { httpErrorToHuman } from '@/api/http'
import {
    getServerIncusBot,
    getServerPterodactyl,
    preflightServerIncusBot,
    preflightServerPterodactyl,
    resumeServerPterodactyl,
    type IncusBotPreflightResult,
    type PterodactylPreflightResult,
    type ServerIncusBotDeploy,
    type ServerIncusBotResponse,
    type ServerPterodactylDeploy,
    type ServerPterodactylResponse,
} from '@/api/server/apps'
import { getBrowserTimezone } from '@/lib/timezone'

import PageMaintenanceGuard from '@/components/elements/PageMaintenanceGuard'
import Spinner from '@/components/elements/Spinner'
import ServerContentBlock from '@/components/servers/ServerContentBlock'
import IncusBotDeployCard from '@/components/servers/apps/IncusBotDeployCard'
import IncusBotInstallForm from '@/components/servers/apps/IncusBotInstallForm'
import PterodactylDeployCard from '@/components/servers/apps/PterodactylDeployCard'
import PterodactylInstallForm from '@/components/servers/apps/PterodactylInstallForm'

type FormMode = 'none' | 'reconfigure' | 'retry'
type SelectedApp = 'pterodactyl' | 'incus_bot'

const isActiveStatus = (
    status?: ServerPterodactylDeploy['status'] | ServerIncusBotDeploy['status']
) => status === 'pending' || status === 'provisioning' || status === 'installing'

const statusBadge = (status?: string | null) => {
    if (!status) return null
    if (status === 'complete') {
        return (
            <span className='text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/[0.15] text-emerald-400 border border-emerald-500/30 font-semibold'>
                Installed
            </span>
        )
    }
    if (status === 'pending' || status === 'provisioning' || status === 'installing') {
        return (
            <span className='text-[10px] px-2 py-0.5 rounded-full bg-blue-500/[0.15] text-blue-300 border border-blue-500/30 font-semibold'>
                Installing…
            </span>
        )
    }
    if (status === 'failed') {
        return (
            <span className='text-[10px] px-2 py-0.5 rounded-full bg-rose-500/[0.15] text-rose-300 border border-rose-500/30 font-semibold'>
                Failed
            </span>
        )
    }
    return null
}

const ServerAppsContainer = () => {
    const server = ServerContext.useStoreState(state => state.server.data!)

    const [selectedApp, setSelectedApp] = useState<SelectedApp>('pterodactyl')

    // Pterodactyl state
    const [pteroData, setPteroData] = useState<ServerPterodactylResponse | null>(null)
    const [pteroFormMode, setPteroFormMode] = useState<FormMode>('none')
    const [pteroPreflight, setPteroPreflight] = useState<PterodactylPreflightResult | null>(null)
    const [pteroPreflightLoading, setPteroPreflightLoading] = useState(false)
    const [pteroPreflightError, setPteroPreflightError] = useState<string | null>(null)
    const [pteroPreflightFetched, setPteroPreflightFetched] = useState(false)
    const [pteroResuming, setPteroResuming] = useState(false)
    const [pteroResumeError, setPteroResumeError] = useState<string | null>(null)

    // Incus Bot state
    const [incusData, setIncusData] = useState<ServerIncusBotResponse | null>(null)
    const [incusFormMode, setIncusFormMode] = useState<FormMode>('none')
    const [incusPreflight, setIncusPreflight] = useState<IncusBotPreflightResult | null>(null)
    const [incusPreflightLoading, setIncusPreflightLoading] = useState(false)
    const [incusPreflightError, setIncusPreflightError] = useState<string | null>(null)
    const [incusPreflightFetched, setIncusPreflightFetched] = useState(false)

    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [autoSelectedDone, setAutoSelectedDone] = useState(false)

    const fetchAllApps = useCallback(
        async (silent = false) => {
            if (!silent) setRefreshing(true)
            try {
                const [pRes, iRes] = await Promise.all([
                    getServerPterodactyl(server.uuid),
                    getServerIncusBot(server.uuid).catch(() => null),
                ])
                setPteroData(pRes)
                if (iRes) setIncusData(iRes)
                setLoadError(null)
            } catch (err: any) {
                if (!silent) {
                    setLoadError(
                        httpErrorToHuman(err) || 'Failed to load server apps information.'
                    )
                }
            } finally {
                setLoading(false)
                setRefreshing(false)
            }
        },
        [server.uuid]
    )

    const runPteroPreflight = useCallback(async () => {
        setPteroPreflightLoading(true)
        setPteroPreflightError(null)
        try {
            setPteroPreflight(await preflightServerPterodactyl(server.uuid))
        } catch (err: any) {
            setPteroPreflightError(
                httpErrorToHuman(err) || 'Failed to run VPS pre-flight check.'
            )
        } finally {
            setPteroPreflightLoading(false)
            setPteroPreflightFetched(true)
        }
    }, [server.uuid])

    const runIncusPreflight = useCallback(async () => {
        setIncusPreflightLoading(true)
        setIncusPreflightError(null)
        try {
            setIncusPreflight(await preflightServerIncusBot(server.uuid))
        } catch (err: any) {
            setIncusPreflightError(
                httpErrorToHuman(err) || 'Failed to run VPS pre-flight check.'
            )
        } finally {
            setIncusPreflightLoading(false)
            setIncusPreflightFetched(true)
        }
    }, [server.uuid])

    useEffect(() => {
        setLoading(true)
        setPteroFormMode('none')
        setIncusFormMode('none')
        setPteroPreflight(null)
        setPteroPreflightFetched(false)
        setIncusPreflight(null)
        setIncusPreflightFetched(false)
        setAutoSelectedDone(false)
        fetchAllApps(false)
    }, [fetchAllApps])

    // Auto-select Incus Bot tab on load if it has an active/existing deploy while Pterodactyl doesn't
    useEffect(() => {
        if (!autoSelectedDone && pteroData && incusData) {
            if (!pteroData.deploy && incusData.deploy) {
                setSelectedApp('incus_bot')
            }
            setAutoSelectedDone(true)
        }
    }, [autoSelectedDone, pteroData, incusData])

    const pteroDeploy = pteroData?.deploy ?? null
    const incusDeploy = incusData?.deploy ?? null
    const pteroEnabled = pteroData?.app_installation_enabled ?? false
    const incusEnabled = incusData?.app_installation_enabled ?? pteroEnabled

    // Auto-poll every 10s while either app is actively installing
    const anyActive = isActiveStatus(pteroDeploy?.status) || isActiveStatus(incusDeploy?.status)
    useEffect(() => {
        if (!anyActive) return
        const timer = setInterval(() => {
            fetchAllApps(true)
        }, 10_000)
        return () => clearInterval(timer)
    }, [anyActive, fetchAllApps])

    const showingPteroForm = Boolean(
        selectedApp === 'pterodactyl' &&
            pteroData &&
            pteroEnabled &&
            (!pteroDeploy ||
                (pteroDeploy.status === 'complete' && pteroFormMode === 'reconfigure') ||
                (pteroDeploy.status === 'failed' && pteroFormMode === 'retry'))
    )

    const showingIncusForm = Boolean(
        selectedApp === 'incus_bot' &&
            incusData &&
            incusEnabled &&
            (!incusDeploy ||
                (incusDeploy.status === 'complete' && incusFormMode === 'reconfigure') ||
                (incusDeploy.status === 'failed' && incusFormMode === 'retry'))
    )

    useEffect(() => {
        if (showingPteroForm && !pteroPreflightFetched && !pteroPreflightLoading) {
            runPteroPreflight()
        }
    }, [showingPteroForm, pteroPreflightFetched, pteroPreflightLoading, runPteroPreflight])

    useEffect(() => {
        if (showingIncusForm && !incusPreflightFetched && !incusPreflightLoading) {
            runIncusPreflight()
        }
    }, [showingIncusForm, incusPreflightFetched, incusPreflightLoading, runIncusPreflight])

    const handlePteroResume = async () => {
        setPteroResuming(true)
        setPteroResumeError(null)
        try {
            const res = await resumeServerPterodactyl(server.uuid, {
                timezone: getBrowserTimezone(),
            })
            setPteroData(prev => (prev ? { ...prev, deploy: res.deploy } : prev))
            setPteroFormMode('none')
        } catch (err: any) {
            setPteroResumeError(
                httpErrorToHuman(err) || 'Failed to continue Pterodactyl installation.'
            )
        } finally {
            setPteroResuming(false)
        }
    }

    return (
        <PageMaintenanceGuard pageKey='servers'>
            <ServerContentBlock title='Apps'>
                <div className='space-y-6'>
                    {/* Page Header */}
                    <div>
                        <h1 className='text-lg font-bold text-white flex items-center gap-2'>
                            <CubeTransparentIcon className='w-5 h-5 text-blue-400' />
                            1-Click Server Apps
                        </h1>
                        <p className='text-xs text-gray-400 mt-0.5'>
                            Install and manage automated applications directly on this VPS via QEMU Guest Agent.
                        </p>
                    </div>

                    {loading && !pteroData && (
                        <div className='py-12 flex justify-center'>
                            <Spinner />
                        </div>
                    )}

                    {!loading && loadError && !pteroData && (
                        <div className='rounded-2xl border border-rose-500/[0.35] bg-neutral-900/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                            <div className='flex items-start gap-3'>
                                <ExclamationTriangleIcon className='w-6 h-6 text-rose-400 shrink-0 mt-0.5' />
                                <div>
                                    <h3 className='text-sm font-bold text-rose-300'>
                                        Unable to Load Apps
                                    </h3>
                                    <p className='text-xs text-rose-200/[0.85] mt-0.5'>{loadError}</p>
                                </div>
                            </div>
                            <button
                                type='button'
                                onClick={() => fetchAllApps(false)}
                                className='py-2 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer'
                            >
                                <ArrowPathIcon className='w-4 h-4' />
                                Retry
                            </button>
                        </div>
                    )}

                    {/* 2-App Catalog Selector */}
                    {pteroData && (
                        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                            <button
                                type='button'
                                onClick={() => setSelectedApp('pterodactyl')}
                                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex items-start gap-3.5 ${
                                    selectedApp === 'pterodactyl'
                                        ? 'bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 border-blue-500 ring-1 ring-blue-500/40 shadow-[0_0_24px_-6px_rgba(59,130,246,0.4)]'
                                        : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/80'
                                }`}
                            >
                                <div className='w-10 h-10 rounded-xl bg-blue-500/[0.15] border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0'>
                                    <ServerStackIcon className='w-5 h-5' />
                                </div>
                                <div className='flex-1 min-w-0'>
                                    <div className='flex flex-wrap items-center justify-between gap-2'>
                                        <span className='text-sm font-bold text-white'>
                                            Pterodactyl Panel + Wings
                                        </span>
                                        <div className='flex items-center gap-1.5'>
                                            {statusBadge(pteroDeploy?.status)}
                                            <span className='text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 font-semibold'>
                                                Free
                                            </span>
                                        </div>
                                    </div>
                                    <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                                        Game server panel, Wings daemon, Docker, MariaDB &amp; Cloudflare Tunnel.
                                    </p>
                                </div>
                            </button>

                            <button
                                type='button'
                                onClick={() => setSelectedApp('incus_bot')}
                                className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex items-start gap-3.5 ${
                                    selectedApp === 'incus_bot'
                                        ? 'bg-gradient-to-r from-neutral-900 via-neutral-800/90 to-neutral-900 border-indigo-500 ring-1 ring-indigo-500/40 shadow-[0_0_24px_-6px_rgba(99,102,241,0.4)]'
                                        : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/80'
                                }`}
                            >
                                <div className='w-10 h-10 rounded-xl bg-indigo-500/[0.15] border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0'>
                                    <CommandLineIcon className='w-5 h-5' />
                                </div>
                                <div className='flex-1 min-w-0'>
                                    <div className='flex flex-wrap items-center justify-between gap-2'>
                                        <span className='text-sm font-bold text-white'>
                                            Incus VPS Discord Bot + VMGuard
                                        </span>
                                        <div className='flex items-center gap-1.5'>
                                            {statusBadge(incusDeploy?.status)}
                                            <span className='text-[10px] px-2 py-0.5 rounded-md bg-amber-500/[0.15] text-amber-300 border border-amber-500/30 font-semibold'>
                                                {incusData?.ad_unlock.required
                                                    ? incusData.ad_unlock.unlocked
                                                        ? 'Unlocked'
                                                        : '3 Ads (Free VPS)'
                                                    : 'Included'}
                                            </span>
                                        </div>
                                    </div>
                                    <p className='text-xs text-gray-400 mt-1 leading-relaxed'>
                                        Encrypted Incus Discord bot with tmate terminal, anti-miner VMGuard &amp; locked host ports.
                                    </p>
                                </div>
                            </button>
                        </div>
                    )}

                    {/* Selected App View: Pterodactyl */}
                    {pteroData && selectedApp === 'pterodactyl' && (
                        <>
                            {!pteroEnabled && !pteroDeploy ? (
                                <div className='rounded-2xl border border-neutral-800 bg-neutral-900/75 p-8 text-center space-y-3'>
                                    <div className='w-12 h-12 rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center mx-auto text-gray-400'>
                                        <NoSymbolIcon className='w-6 h-6' />
                                    </div>
                                    <h2 className='text-base font-bold text-white'>
                                        1-Click App Auto-Installation Disabled
                                    </h2>
                                    <p className='text-xs text-gray-400 max-w-md mx-auto leading-relaxed'>
                                        Automated app installation is currently disabled by the panel administrator.
                                    </p>
                                </div>
                            ) : showingPteroForm ? (
                                <PterodactylInstallForm
                                    key={`${pteroFormMode}-${pteroDeploy?.id ?? 'new'}`}
                                    serverUuid={server.uuid}
                                    managedDomain={pteroData.managed_domain}
                                    defaults={pteroData.defaults}
                                    preflight={pteroPreflight}
                                    preflightLoading={pteroPreflightLoading}
                                    preflightError={pteroPreflightError}
                                    onRecheckPreflight={runPteroPreflight}
                                    priorDeploy={pteroDeploy}
                                    isReinstall={
                                        pteroDeploy?.status === 'complete' &&
                                        pteroFormMode === 'reconfigure'
                                    }
                                    onCancel={
                                        pteroDeploy ? () => setPteroFormMode('none') : undefined
                                    }
                                    onInstalled={newDeploy => {
                                        setPteroData(prev =>
                                            prev ? { ...prev, deploy: newDeploy } : prev
                                        )
                                        setPteroFormMode('none')
                                    }}
                                />
                            ) : pteroDeploy ? (
                                <PterodactylDeployCard
                                    deploy={pteroDeploy}
                                    appInstallationEnabled={pteroEnabled}
                                    onReconfigure={
                                        pteroDeploy.status === 'complete' && pteroEnabled
                                            ? () => {
                                                  setPteroFormMode('reconfigure')
                                                  setPteroPreflightFetched(false)
                                              }
                                            : undefined
                                    }
                                    onRetry={
                                        pteroDeploy.status === 'failed' && pteroEnabled
                                            ? () => {
                                                  setPteroResumeError(null)
                                                  setPteroFormMode('retry')
                                                  setPteroPreflightFetched(false)
                                              }
                                            : undefined
                                    }
                                    onResume={
                                        pteroDeploy.status === 'failed' &&
                                        pteroDeploy.can_resume &&
                                        pteroEnabled
                                            ? handlePteroResume
                                            : undefined
                                    }
                                    resuming={pteroResuming}
                                    resumeError={pteroResumeError}
                                    onRefresh={() => fetchAllApps(false)}
                                    refreshing={refreshing}
                                />
                            ) : null}
                        </>
                    )}

                    {/* Selected App View: Incus Discord Bot + VMGuard */}
                    {incusData && selectedApp === 'incus_bot' && (
                        <>
                            {!incusEnabled && !incusDeploy ? (
                                <div className='rounded-2xl border border-neutral-800 bg-neutral-900/75 p-8 text-center space-y-3'>
                                    <div className='w-12 h-12 rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center mx-auto text-gray-400'>
                                        <NoSymbolIcon className='w-6 h-6' />
                                    </div>
                                    <h2 className='text-base font-bold text-white'>
                                        1-Click App Auto-Installation Disabled
                                    </h2>
                                    <p className='text-xs text-gray-400 max-w-md mx-auto leading-relaxed'>
                                        Automated app installation is currently disabled by the panel administrator.
                                    </p>
                                </div>
                            ) : showingIncusForm ? (
                                <IncusBotInstallForm
                                    key={`${incusFormMode}-${incusDeploy?.id ?? 'new'}`}
                                    serverUuid={server.uuid}
                                    defaults={incusData.defaults}
                                    adUnlock={incusData.ad_unlock}
                                    preflight={incusPreflight}
                                    preflightLoading={incusPreflightLoading}
                                    preflightError={incusPreflightError}
                                    onRecheckPreflight={runIncusPreflight}
                                    onRefreshState={() => fetchAllApps(true)}
                                    priorDeploy={incusDeploy}
                                    isReinstall={
                                        incusDeploy?.status === 'complete' &&
                                        incusFormMode === 'reconfigure'
                                    }
                                    onCancel={
                                        incusDeploy ? () => setIncusFormMode('none') : undefined
                                    }
                                    onInstalled={newDeploy => {
                                        setIncusData(prev =>
                                            prev ? { ...prev, deploy: newDeploy } : prev
                                        )
                                        setIncusFormMode('none')
                                    }}
                                />
                            ) : incusDeploy ? (
                                <IncusBotDeployCard
                                    deploy={incusDeploy}
                                    appInstallationEnabled={incusEnabled}
                                    onReconfigure={
                                        incusDeploy.status === 'complete' && incusEnabled
                                            ? () => {
                                                  setIncusFormMode('reconfigure')
                                                  setIncusPreflightFetched(false)
                                              }
                                            : undefined
                                    }
                                    onRetry={
                                        incusDeploy.status === 'failed' && incusEnabled
                                            ? () => {
                                                  setIncusFormMode('retry')
                                                  setIncusPreflightFetched(false)
                                              }
                                            : undefined
                                    }
                                    onRefresh={() => fetchAllApps(false)}
                                    refreshing={refreshing}
                                />
                            ) : null}
                        </>
                    )}
                </div>
            </ServerContentBlock>
        </PageMaintenanceGuard>
    )
}

export default ServerAppsContainer
