import { ArrowLeftIcon, ArrowPathIcon, CheckIcon, CpuChipIcon, GlobeAltIcon, KeyIcon, LockClosedIcon, LockOpenIcon, ServerIcon, TrashIcon } from '@heroicons/react/20/solid'
import { zodResolver } from '@hookform/resolvers/zod'
import { Badge, Code } from '@mantine/core'
import { useEffect, useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'

import updateCoterm from '@/api/admin/coterms/updateCoterm'
import useAttachedNodes from '@/api/admin/coterms/useAttachedNodes'
import useCotermSWR from '@/api/admin/coterms/useCotermSWR'
import { useFlashKey } from '@/util/useFlash'
import { port } from '@/util/validation'

import CotermNodesMultiSelectForm from '@/components/admin/coterms/CotermNodesMultiSelect'
import CotermResetModal from '@/components/admin/coterms/CotermResetModal'
import CotermTokenModal from '@/components/admin/coterms/CotermTokenModal'
import DeleteCotermModal from '@/components/admin/coterms/DeleteCotermModal'
import FlashMessageRender from '@/components/elements/FlashMessageRenderer'
import PageContentBlock from '@/components/elements/PageContentBlock'
import Spinner from '@/components/elements/Spinner'
import CheckboxForm from '@/components/elements/forms/CheckboxForm'
import TextInputForm from '@/components/elements/forms/TextInputForm'

const schema = z.object({
    name: z.string().min(1, 'Name is required').max(191),
    isTlsEnabled: z.boolean(),
    fqdn: z.string().min(1, 'FQDN is required').max(191),
    port: port(z.coerce.number()),
    nodeIds: z.array(z.coerce.number()),
})

type FormData = z.infer<typeof schema>

const CotermDetailsContainer = () => {
    const { t: tStrings } = useTranslation('strings')
    const navigate = useNavigate()
    const { cotermId, id: paramId } = useParams()
    const cotermNumericId = parseInt((cotermId || paramId) || '0', 10)

    const { data: coterm, error, isLoading, mutate } = useCotermSWR()
    const { data: attachedNodes, mutate: mutateNodes } = useAttachedNodes(cotermNumericId, {})

    const [isDeleting, setIsDeleting] = useState(false)
    const [isResetting, setIsResetting] = useState(false)
    const [freshToken, setFreshToken] = useState<string | null>(null)
    const [copiedEndpoint, setCopiedEndpoint] = useState(false)
    const [copiedToken, setCopiedToken] = useState(false)
    const [saveSuccess, setSaveSuccess] = useState(false)

    const { clearFlashes, clearAndAddHttpError } = useFlashKey(
        `admin.coterms.${cotermNumericId}.update`
    )

    const form = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: {
            name: '',
            isTlsEnabled: false,
            fqdn: '',
            port: 443,
            nodeIds: [],
        },
    })

    useEffect(() => {
        if (coterm) {
            form.reset({
                name: coterm.name,
                isTlsEnabled: coterm.isTlsEnabled,
                fqdn: coterm.fqdn,
                port: coterm.port,
                nodeIds: attachedNodes?.items ? attachedNodes.items.map(n => n.id) : [],
            })
        }
    }, [coterm, attachedNodes])

    const onSubmit = async (values: FormData) => {
        clearFlashes()
        setSaveSuccess(false)
        try {
            const updated = await updateCoterm(cotermNumericId, values)
            await mutate(updated, false)
            await mutateNodes()
            setSaveSuccess(true)
            setTimeout(() => setSaveSuccess(false), 4000)
        } catch (e: any) {
            clearAndAddHttpError(e)
        }
    }

    const handleCopy = (text: string, type: 'endpoint' | 'token') => {
        navigator.clipboard.writeText(text)
        if (type === 'endpoint') {
            setCopiedEndpoint(true)
            setTimeout(() => setCopiedEndpoint(false), 2000)
        } else {
            setCopiedToken(true)
            setTimeout(() => setCopiedToken(false), 2000)
        }
    }

    if (isLoading) {
        return (
            <div className='bg-background min-h-screen py-16 flex items-center justify-center'>
                <Spinner />
            </div>
        )
    }

    if (error || !coterm) {
        return (
            <div className='bg-background min-h-screen'>
                <PageContentBlock title='Coterm Instance Not Found'>
                    <div className='max-w-2xl mx-auto py-16 text-center space-y-4'>
                        <div className='inline-flex p-4 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20'>
                            <ServerIcon className='w-10 h-10' />
                        </div>
                        <h2 className='text-xl font-bold text-white'>Coterm Instance Not Found</h2>
                        <p className='text-sm text-stone-400 max-w-md mx-auto'>
                            The requested Coterm instance could not be found or you might not have permission to view it.
                        </p>
                        <div className='pt-2'>
                            <Link
                                to='/admin/coterms'
                                className='inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition shadow-md'
                            >
                                <ArrowLeftIcon className='w-4 h-4' />
                                Back to Coterms
                            </Link>
                        </div>
                    </div>
                </PageContentBlock>
            </div>
        )
    }

    const wsProtocol = coterm.isTlsEnabled ? 'wss' : 'ws'
    const daemonEndpoint = `${wsProtocol}://${coterm.fqdn}:${coterm.port}`
    const nodeCount = attachedNodes?.items?.length ?? coterm.nodesCount ?? 0

    return (
        <div className='bg-background min-h-screen pb-16'>
            <PageContentBlock title={`Coterm | ${coterm.name}`}>
                {/* Modals */}
                <CotermResetModal
                    coterm={isResetting ? coterm : null}
                    onReset={token => {
                        setFreshToken(token)
                        setIsResetting(false)
                        mutate()
                    }}
                    onClose={() => setIsResetting(false)}
                />
                <CotermTokenModal
                    value={freshToken}
                    onClose={() => setFreshToken(null)}
                />
                <DeleteCotermModal
                    coterm={isDeleting ? coterm : null}
                    onClose={() => {
                        setIsDeleting(false)
                        navigate('/admin/coterms')
                    }}
                />

                {/* Back Link */}
                <div className='mb-6'>
                    <Link
                        to='/admin/coterms'
                        className='inline-flex items-center gap-2 text-xs font-semibold text-stone-400 hover:text-white transition bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] px-3.5 py-1.5 rounded-xl'
                    >
                        <ArrowLeftIcon className='w-3.5 h-3.5' />
                        Back to Coterm Instances
                    </Link>
                </div>

                {/* Header Banner */}
                <div className='relative overflow-hidden rounded-2xl bg-neutral-900/80 border border-white/[0.08] p-6 mb-8 backdrop-blur-xl'>
                    <div className='absolute -right-16 -top-16 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none' />
                    
                    <div className='relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4'>
                        <div className='space-y-1.5'>
                            <div className='flex items-center gap-3 flex-wrap'>
                                <h1 className='text-2xl font-bold tracking-tight text-white flex items-center gap-2.5'>
                                    <ServerIcon className='w-6 h-6 text-blue-400' />
                                    {coterm.name}
                                </h1>
                                <Badge color='dark' variant='outline' className='text-xs font-mono font-bold text-stone-400 border-stone-800'>
                                    ID #{coterm.id}
                                </Badge>
                                {coterm.isTlsEnabled ? (
                                    <Badge color='teal' variant='filled' className='text-xs font-semibold flex items-center gap-1'>
                                        <LockClosedIcon className='w-3 h-3 inline mr-1' />
                                        TLS Enabled
                                    </Badge>
                                ) : (
                                    <Badge color='orange' variant='outline' className='text-xs font-semibold flex items-center gap-1'>
                                        <LockOpenIcon className='w-3 h-3 inline mr-1' />
                                        Plain TCP
                                    </Badge>
                                )}
                                <Badge color='blue' variant='light' className='text-xs font-semibold'>
                                    {nodeCount} {nodeCount === 1 ? 'Node' : 'Nodes'} Attached
                                </Badge>
                            </div>
                            <p className='text-xs text-stone-400 font-mono'>
                                {daemonEndpoint}
                            </p>
                        </div>

                        {/* Top Action Buttons */}
                        <div className='flex items-center gap-2.5 flex-wrap'>
                            <button
                                type='button'
                                onClick={() => setIsResetting(true)}
                                className='inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-stone-200 hover:text-white transition shadow-sm'
                            >
                                <KeyIcon className='w-3.5 h-3.5 text-amber-400' />
                                Reset Daemon Token
                            </button>
                            <button
                                type='button'
                                onClick={() => setIsDeleting(true)}
                                className='inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-xs font-semibold text-rose-400 hover:text-rose-300 transition shadow-sm'
                            >
                                <TrashIcon className='w-3.5 h-3.5' />
                                Delete Instance
                            </button>
                        </div>
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
                    {/* Left: Configuration Form & Attached Nodes (2 Cols) */}
                    <div className='lg:col-span-2 space-y-6'>
                        {/* Settings Form Card */}
                        <div className='rounded-2xl bg-neutral-900/60 border border-white/[0.08] p-6 backdrop-blur-md'>
                            <div className='flex items-center justify-between mb-5'>
                                <div>
                                    <h3 className='text-base font-bold text-white'>Instance Settings</h3>
                                    <p className='text-xs text-stone-400 mt-0.5'>
                                        Configure daemon network binding, encryption, and attached nodes.
                                    </p>
                                </div>
                            </div>

                            <FlashMessageRender
                                className='mb-4'
                                byKey={`admin.coterms.${cotermNumericId}.update`}
                            />

                            {saveSuccess && (
                                <div className='mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-medium text-emerald-400 flex items-center gap-2'>
                                    <CheckIcon className='w-4 h-4 text-emerald-400' />
                                    Coterm instance configuration saved successfully.
                                </div>
                            )}

                            <FormProvider {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
                                    <TextInputForm
                                        name='name'
                                        label={tStrings('name') ?? 'Name'}
                                        placeholder='e.g. Frankfurt Daemon 01'
                                    />

                                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                                        <TextInputForm
                                            name='fqdn'
                                            label={tStrings('fqdn') ?? 'FQDN'}
                                            placeholder='e.g. coterm-01.vertex.host'
                                        />
                                        <TextInputForm
                                            name='port'
                                            label={tStrings('port') ?? 'Port'}
                                            placeholder='443'
                                        />
                                    </div>

                                    <div className='pt-1'>
                                        <CheckboxForm
                                            name='isTlsEnabled'
                                            label='Enable TLS / SSL Encryption'
                                        />
                                        <p className='text-[11px] text-stone-500 mt-1 pl-6'>
                                            When enabled, websocket connections will use wss:// over the designated port.
                                        </p>
                                    </div>

                                    <div className='pt-2 border-t border-white/[0.06]'>
                                        <CotermNodesMultiSelectForm />
                                        <p className='text-[11px] text-stone-500 mt-1'>
                                            Nodes selected will route their live interactive VM terminal sessions through this Coterm daemon.
                                        </p>
                                    </div>

                                    <div className='pt-4 flex items-center justify-end gap-3'>
                                        <button
                                            type='button'
                                            onClick={() => form.reset()}
                                            disabled={!form.formState.isDirty}
                                            className='px-4 py-2 rounded-xl text-xs font-semibold text-stone-400 hover:text-white transition disabled:opacity-40'
                                        >
                                            Reset Changes
                                        </button>
                                        <button
                                            type='submit'
                                            disabled={form.formState.isSubmitting}
                                            className='px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/20 transition disabled:opacity-50 flex items-center gap-2'
                                        >
                                            {form.formState.isSubmitting ? (
                                                <>
                                                    <ArrowPathIcon className='w-3.5 h-3.5 animate-spin' />
                                                    Saving...
                                                </>
                                            ) : (
                                                'Save Configuration'
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </FormProvider>
                        </div>

                        {/* Attached Nodes Card */}
                        <div className='rounded-2xl bg-neutral-900/60 border border-white/[0.08] p-6 backdrop-blur-md'>
                            <div className='flex items-center justify-between mb-4'>
                                <div>
                                    <h3 className='text-base font-bold text-white flex items-center gap-2'>
                                        <CpuChipIcon className='w-4 h-4 text-blue-400' />
                                        Attached Cluster Nodes
                                    </h3>
                                    <p className='text-xs text-stone-400 mt-0.5'>
                                        Hardware nodes actively routed to this terminal instance.
                                    </p>
                                </div>
                                <span className='text-xs font-mono text-stone-400 bg-white/[0.04] px-2.5 py-1 rounded-lg border border-white/[0.06]'>
                                    {nodeCount} Nodes
                                </span>
                            </div>

                            {attachedNodes && attachedNodes.items.length > 0 ? (
                                <div className='divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.06] bg-black/20'>
                                    {attachedNodes.items.map(node => (
                                        <div
                                            key={node.id}
                                            className='flex items-center justify-between p-3.5 hover:bg-white/[0.02] transition'
                                        >
                                            <div className='space-y-0.5'>
                                                <Link
                                                    to={`/admin/nodes/${node.id}`}
                                                    className='text-xs font-bold text-white hover:text-blue-400 transition flex items-center gap-1.5'
                                                >
                                                    {node.name}
                                                    <span className='text-[10px] font-mono text-stone-500'>#{node.id}</span>
                                                </Link>
                                                <p className='text-[11px] font-mono text-stone-400'>
                                                    {node.fqdn}
                                                </p>
                                            </div>

                                            <div className='flex items-center gap-3'>
                                                <span className='text-xs text-stone-400 font-mono bg-white/[0.03] px-2 py-0.5 rounded border border-white/[0.04]'>
                                                    {node.serversCount} {node.serversCount === 1 ? 'server' : 'servers'}
                                                </span>
                                                <Link
                                                    to={`/admin/nodes/${node.id}`}
                                                    className='text-xs font-semibold text-blue-400 hover:text-blue-300 transition'
                                                >
                                                    Manage &rarr;
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className='p-8 rounded-xl border border-dashed border-white/[0.08] text-center space-y-2 bg-black/10'>
                                    <ServerIcon className='w-8 h-8 text-stone-600 mx-auto' />
                                    <p className='text-xs font-semibold text-stone-300'>No nodes currently attached</p>
                                    <p className='text-[11px] text-stone-500 max-w-sm mx-auto'>
                                        Assign hardware nodes to this Coterm daemon in the settings form above to enable web console redirection.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Quick Info, Daemon Connection & Guides (1 Col) */}
                    <div className='space-y-6'>
                        {/* Connection Card */}
                        <div className='rounded-2xl bg-neutral-900/60 border border-white/[0.08] p-5 backdrop-blur-md space-y-4'>
                            <h3 className='text-sm font-bold text-white flex items-center gap-2'>
                                <GlobeAltIcon className='w-4 h-4 text-emerald-400' />
                                Connection Details
                            </h3>

                            <div className='space-y-2'>
                                <span className='text-[11px] font-semibold text-stone-400 block'>WebSocket Endpoint</span>
                                <div className='flex items-center gap-2'>
                                    <input
                                        type='text'
                                        readOnly
                                        value={daemonEndpoint}
                                        className='w-full bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs font-mono text-stone-200 select-all'
                                    />
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(daemonEndpoint, 'endpoint')}
                                        className='px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-stone-200 hover:text-white transition shrink-0'
                                    >
                                        {copiedEndpoint ? 'Copied!' : 'Copy'}
                                    </button>
                                </div>
                            </div>

                            <div className='grid grid-cols-2 gap-3 pt-2 border-t border-white/[0.06] text-xs'>
                                <div>
                                    <span className='text-stone-500 block text-[10px] uppercase font-bold tracking-wider'>Protocol</span>
                                    <span className='font-mono font-semibold text-stone-200 uppercase'>{wsProtocol}</span>
                                </div>
                                <div>
                                    <span className='text-stone-500 block text-[10px] uppercase font-bold tracking-wider'>Port</span>
                                    <span className='font-mono font-semibold text-stone-200'>{coterm.port}</span>
                                </div>
                            </div>
                        </div>

                        {/* Daemon Token Card */}
                        <div className='rounded-2xl bg-neutral-900/60 border border-white/[0.08] p-5 backdrop-blur-md space-y-3.5'>
                            <div className='flex items-center justify-between'>
                                <h3 className='text-sm font-bold text-white flex items-center gap-2'>
                                    <KeyIcon className='w-4 h-4 text-amber-400' />
                                    Daemon Authentication
                                </h3>
                            </div>

                            <p className='text-xs text-stone-400 leading-relaxed'>
                                The Coterm daemon process running on the host server authenticates with Vertex Panel via an API token.
                            </p>

                            {freshToken ? (
                                <div className='p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2'>
                                    <span className='text-[11px] font-bold text-amber-400 block'>
                                        New Daemon Token Generated:
                                    </span>
                                    <Code block color='dark' className='font-mono text-xs break-all'>
                                        {freshToken}
                                    </Code>
                                    <button
                                        type='button'
                                        onClick={() => handleCopy(freshToken, 'token')}
                                        className='w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-bold transition'
                                    >
                                        {copiedToken ? 'Token Copied!' : 'Copy Token to Clipboard'}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type='button'
                                    onClick={() => setIsResetting(true)}
                                    className='w-full py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-stone-200 hover:text-white transition flex items-center justify-center gap-2'
                                >
                                    <KeyIcon className='w-3.5 h-3.5 text-amber-400' />
                                    Generate New Daemon Token
                                </button>
                            )}
                        </div>

                        {/* Architecture Note */}
                        <div className='rounded-2xl bg-neutral-900/40 border border-white/[0.06] p-5 space-y-2'>
                            <h4 className='text-xs font-bold uppercase tracking-wider text-stone-400'>
                                What is Coterm?
                            </h4>
                            <p className='text-xs text-stone-400 leading-relaxed'>
                                Coterm is a lightweight terminal proxy daemon that enables real-time serial and VNC terminal sessions in the browser without opening VM management ports to the public internet.
                            </p>
                        </div>
                    </div>
                </div>
            </PageContentBlock>
        </div>
    )
}

export default CotermDetailsContainer
