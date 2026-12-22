import { ServerContext } from '@/state/server'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import Card from '@/components/elements/Card'
import Display from '@/components/elements/displays/DisplayRow'

import { Dd, Dt } from '@/components/dashboard/ServerCard'


const ServerNetworkBlock = () => {
    const server = ServerContext.useStoreState(state => state.server.data!)
    const { t } = useTranslation('server.settings')
    const { t: tStrings } = useTranslation('strings')

    const primaryAddress = useMemo(() => {
        const all = [
            ...server.limits.addresses.ipv4,
            ...server.limits.addresses.ipv6,
        ]
        if (all.length === 0) return null
        if (server.primaryIp) {
            return all.find(a => a.address === server.primaryIp) ?? all[0]
        }
        return all[0]
    }, [server.limits.addresses, server.primaryIp])

    return (
        <Card className='flex flex-col col-span-10 relative'>
            <h5 className='h5'>{tStrings('network')}</h5>
            <div className='flex flex-col space-y-3 mt-3'>
                <dl>
                    <Dt>{tStrings('ip')}</Dt>
                    {!primaryAddress ? (
                        <Dd>{t('ip_allocation.empty_state')}</Dd>
                    ) : (
                        <Display.Group className='mt-3'>
                            <Display.Row
                                key={primaryAddress.id}
                                className='grid-cols-1 md:grid-cols-3 text-sm'
                            >
                                <div className='overflow-hidden'>
                                    <div className='flex items-center gap-1.5'>
                                        <p className='description-small !text-xs'>
                                            {tStrings('address_one')}
                                        </p>
                                        <span className='px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-blue-500/[0.15] text-blue-300 border border-blue-500/30'>
                                            {primaryAddress.type}
                                        </span>
                                    </div>
                                    <p className='font-semibold truncate text-foreground overflow-hidden overflow-ellipsis'>
                                        {primaryAddress.address}/{primaryAddress.cidr}
                                    </p>
                                </div>
                                <div>
                                    <p className='description-small !text-xs'>
                                        {tStrings('gateway')}
                                    </p>
                                    <p className='text-foreground font-semibold'>
                                        {primaryAddress.gateway}
                                    </p>
                                </div>
                                <div>
                                    <p className='description-small !text-xs'>
                                        {tStrings('mac_address')}
                                    </p>
                                    <p className='text-foreground font-semibold'>
                                        {primaryAddress.macAddress ?? tStrings('none')}
                                    </p>
                                </div>
                            </Display.Row>
                        </Display.Group>
                    )}
                </dl>
            </div>
        </Card>
    )
}

export default ServerNetworkBlock