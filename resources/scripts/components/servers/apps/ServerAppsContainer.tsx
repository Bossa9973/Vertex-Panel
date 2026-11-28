import { useCallback, useEffect, useState } from 'react'
import { ServerContext } from '@/state/server'
import {
    ArrowPathIcon,
    CubeTransparentIcon,
    ExclamationTriangleIcon,
    NoSymbolIcon,
} from '@heroicons/react/24/outline'

import { httpErrorToHuman } from '@/api/http'
import {
    getServerPterodactyl,
    preflightServerPterodactyl,
    type PterodactylPreflightResult,
    type ServerPterodactylDeploy,
    type ServerPterodactylResponse,
} from '@/api/server/apps'

import PageMaintenanceGuard from '@/components/elements/PageMaintenanceGuard'
import Spinner from '@/components/elements/Spinner'
import ServerContentBlock from '@/components/servers/ServerContentBlock'
import PterodactylDeployCard from '@/components/servers/apps/PterodactylDeployCard'
import PterodactylInstallForm from '@/components/servers/apps/PterodactylInstallForm'

type FormMode = 'none' | 'reconfigure' | 'retry'

const isActiveStatus = (status?: ServerPterodactylDeploy['status']) =>
    status === 'pending' || status === 'provisioning' || status === 'installing'

const ServerAppsContainer = () => {
    const server = ServerContext.useStoreState(state => state.server.data!)

    const [data, setData] = useState<ServerPterodactylResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [loadError, setLoadError] = useState<string | null>(null)

    const [formMode, setFormMode] = useState<FormMode>('none')

    const [preflight, setPreflight] = useState<PterodactylPreflightResult | null>(null)
    const [preflightLoading, setPreflightLoading] = useState(false)
    const [preflightError, setPreflightError] = useState<string | null>(null)
    const [preflightFetched, setPreflightFetched] = useState(false)

    const fetchAppState = useCallback(
        async (silent = false) => {
            if (!silent) {
                setRefreshing(true)
            }
            try {
                const res = await getServerPterodactyl(server.uuid)
                setData(res)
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

    const runPreflight = useCallback(async () => {
        setPreflightLoading(true)
        setPreflightError(null)
        try {
            const res = await preflightServerPterodactyl(server.uuid)
            setPreflight(res)
        } catch (err: any) {
            setPreflightError(
                httpErrorToHuman(err) || 'Failed to run VPS pre-flight check.'
            )
        } finally {
            setPreflightLoading(false)
            setPreflightFetched(true)
        }
    }, [server.uuid])

    // Initial load
    useEffect(() => {
        setLoading(true)
        setFormMode('none')
        setPreflight(null)
        setPreflightFetched(false)
        setPreflightError(null)
        fetchAppState(false)
    }, [fetchAppState])

    const deploy = data?.deploy ?? null
    const appEnabled = data?.app_installation_enabled ?? false
    const deployStatus = deploy?.status

    // Auto-poll every 10s while installation is active
    useEffect(() => {
        if (!isActiveStatus(deployStatus)) return

        const timer = setInterval(() => {
            fetchAppState(true)
        }, 10_000)

        return () => clearInterval(timer)
    }, [deployStatus, fetchAppState])

    const showingInstallForm = Boolean(
        data &&
            appEnabled &&
            (!deploy ||
                (deploy.status === 'complete' && formMode === 'reconfigure') ||
                (deploy.status === 'failed' && formMode === 'retry'))
    )

    // Run preflight asynchronously whenever the install/reconfigure form is visible
    useEffect(() => {
        if (showingInstallForm && !preflightFetched && !preflightLoading) {
            runPreflight()
        }
    }, [showingInstallForm, preflightFetched, preflightLoading, runPreflight])

    const handleOpenReconfigure = () => {
        setFormMode('reconfigure')
        setPreflightFetched(false)
    }

    const handleOpenRetry = () => {
        setFormMode('retry')
        setPreflightFetched(false)
    }

    const handleInstalled = (newDeploy: ServerPterodactylDeploy) => {
        setData(prev => (prev ? { ...prev, deploy: newDeploy } : prev))
        setFormMode('none')
    }

    return (
        <PageMaintenanceGuard pageKey='servers'>
            <ServerContentBlock title='Apps'>
                <div className='space-y-6'>
                    {/* Page Header */}
                    <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
                        <div>
                            <h1 className='text-lg font-bold text-white flex items-center gap-2'>
                                <CubeTransparentIcon className='w-5 h-5 text-blue-400' />
                                1-Click Server Apps
                            </h1>
                            <p className='text-xs text-gray-400 mt-0.5'>
                                Install and manage automated applications directly on this VPS via QEMU Guest Agent.
                            </p>
                        </div>
                    </div>

                    {/* Loading State */}
                    {loading && !data && (
                        <div className='py-12 flex justify-center'>
                            <Spinner />
                        </div>
                    )}

                    {/* Initial Load Error */}
                    {!loading && loadError && !data && (
                        <div className='rounded-2xl border border-rose-500/35 bg-neutral-900/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                            <div className='flex items-start gap-3'>
                                <ExclamationTriangleIcon className='w-6 h-6 text-rose-400 shrink-0 mt-0.5' />
                                <div>
                                    <h3 className='text-sm font-bold text-rose-300'>
                                        Unable to Load Apps
                                    </h3>
                                    <p className='text-xs text-rose-200/85 mt-0.5'>{loadError}</p>
                                </div>
                            </div>
                            <button
                                type='button'
                                onClick={() => fetchAppState(false)}
                                className='py-2 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition cursor-pointer shrink-0'
                            >
                                <ArrowPathIcon className='w-4 h-4' />
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Main Content */}
                    {data && (
                        <>
                            {/* Case 1: Disabled & no existing deploy */}
                            {!appEnabled && !deploy ? (
                                <div className='rounded-2xl border border-neutral-800 bg-neutral-900/75 backdrop-blur-xl p-8 text-center space-y-3'>
                                    <div className='w-12 h-12 rounded-2xl bg-neutral-800 border border-neutral-700 flex items-center justify-center mx-auto text-gray-400'>
                                        <NoSymbolIcon className='w-6 h-6' />
                                    </div>
                                    <h2 className='text-base font-bold text-white'>
                                        1-Click App Auto-Installation Disabled
                                    </h2>
                                    <p className='text-xs text-gray-400 max-w-md mx-auto leading-relaxed'>
                                        Automated app installation is currently disabled by the panel administrator. Check back later or install applications manually via SSH or the terminal.
                                    </p>
                                </div>
                            ) : showingInstallForm ? (
                                /* Case 2: Install / Reconfigure / Retry Form */
                                <PterodactylInstallForm
                                    key={`${formMode}-${deploy?.id ?? 'new'}`}
                                    serverUuid={server.uuid}
                                    managedDomain={data.managed_domain}
                                    defaults={data.defaults}
                                    preflight={preflight}
                                    preflightLoading={preflightLoading}
                                    preflightError={preflightError}
                                    onRecheckPreflight={runPreflight}
                                    priorDeploy={deploy}
                                    isReinstall={
                                        deploy?.status === 'complete' &&
                                        formMode === 'reconfigure'
                                    }
                                    onCancel={
                                        deploy ? () => setFormMode('none') : undefined
                                    }
                                    onInstalled={handleInstalled}
                                />
                            ) : deploy ? (
                                /* Case 3: Active / Complete / Failed Deploy Card */
                                <PterodactylDeployCard
                                    deploy={deploy}
                                    appInstallationEnabled={appEnabled}
                                    onReconfigure={
                                        deploy.status === 'complete' && appEnabled
                                            ? handleOpenReconfigure
                                            : undefined
                                    }
                                    onRetry={
                                        deploy.status === 'failed' && appEnabled
                                            ? handleOpenRetry
                                            : undefined
                                    }
                                    onRefresh={() => fetchAppState(false)}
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
