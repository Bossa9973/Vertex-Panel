import { ServerContext } from '@/state/server'
import { useFlashKey } from '@/util/useFlash'
import { LockClosedIcon } from '@heroicons/react/24/outline'
import { Loader } from '@mantine/core'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import http from '@/api/http'

import createConsoleSession, {
    ConsoleType,
} from '@/api/server/createConsoleSession'

import ServerContentBlock from '@/components/servers/ServerContentBlock'


const ServerTerminalContainer = () => {
    const [params] = useSearchParams()
    const serverData = ServerContext.useStoreState(state => state.server.data!)
    const uuid = serverData.uuid
    const shortId = serverData.id
    const { clearAndAddHttpError } = useFlashKey(
        `servers.${uuid}.console`
    )
    const [message, setMessage] = useState('Initializing')
    const [lockedMessage, setLockedMessage] = useState<string | null>(
        serverData.appInstallLock?.locked ? serverData.appInstallLock.message : null
    )
    const messages = [
        'Checking remote health',
        'Generating token',
        'Connecting',
    ]

    useEffect(() => {
        if (serverData.appInstallLock?.locked) {
            setLockedMessage(serverData.appInstallLock.message)
            return
        }

        // select a message but pause at random intervals
        messages.forEach(message => {
            setTimeout(() => {
                setMessage(message)
            }, Math.random() * 3000)
        })

        const main = async () => {
            try {
                if (params.get('type') === 'sshx') {
                    const res = await http.post(`/api/client/servers/${uuid}/create-sshx-session`)
                    if (res.data?.data?.app_install_lock?.locked) {
                        setLockedMessage(res.data.data.app_install_lock.message)
                        return
                    }
                    if (res.data?.data?.url) {
                        window.location.href = res.data.data.url
                        return
                    }
                }

                const creds = await createConsoleSession(
                    uuid,
                    params.get('type')! as ConsoleType
                )

                if ('ticket' in creds) {
                    window.location.href = `https://${creds.fqdn}:${
                        creds.port
                    }/novnc/novnc.html?console=qemu&virtualization=qemu&node=${encodeURIComponent(
                        creds.node
                    )}&vmid=${creds.vmid}&token=${encodeURIComponent(
                        creds.ticket
                    )}${params.get('type') === 'xtermjs' ? '&xtermjs=1' : ''}`
                } else {
                    window.location.href = `${
                        creds.isTlsEnabled ? 'https' : 'http'
                    }://${creds.fqdn}:${creds.port}/?type=${encodeURIComponent(
                        params.get('type')!
                    )}&token=${encodeURIComponent(creds.token)}`
                }
            } catch (e: any) {
                if (e?.response?.status === 423) {
                    setLockedMessage(
                        e?.response?.data?.message ||
                            e?.response?.data?.errors?.[0]?.detail ||
                            'Terminal access is temporarily locked while an application is installing on this VPS.'
                    )
                    return
                }
                clearAndAddHttpError(e as Error)
            }
        }

        main()
    }, [])

    return (
        <ServerContentBlock
            title='Terminal'
            showFlashKey={`servers.${uuid}.console`}
        >
            <div className='grid place-items-center w-full mt-20'>
                {lockedMessage ? (
                    <div className='max-w-md w-full rounded-2xl border border-indigo-500/[0.35] bg-neutral-900/90 p-6 text-center space-y-4 shadow-2xl'>
                        <div className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/[0.15] border border-indigo-400/40 text-indigo-300'>
                            <LockClosedIcon className='h-6 w-6' />
                        </div>
                        <div className='space-y-1.5'>
                            <h6 className='text-base font-bold text-white'>
                                Terminal Locked During App Installation
                            </h6>
                            <p className='text-xs text-gray-300 leading-relaxed'>
                                {lockedMessage}
                            </p>
                        </div>
                        <div className='flex items-center justify-center gap-2 pt-1'>
                            <Link
                                to={`/servers/${shortId}/apps`}
                                className='px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold border border-indigo-400/70 transition'
                            >
                                View Install Progress
                            </Link>
                            <Link
                                to={`/servers/${shortId}`}
                                className='px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-gray-200 text-xs font-semibold border border-neutral-700 transition'
                            >
                                Back to Overview
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className='flex flex-col items-center'>
                        <h6 className='h6'>Starting Terminal</h6>
                        <p className='description-small'>{message}</p>
                        <Loader className='mt-3' size='lg' />
                    </div>
                )}
            </div>
        </ServerContentBlock>
    )
}

export default ServerTerminalContainer