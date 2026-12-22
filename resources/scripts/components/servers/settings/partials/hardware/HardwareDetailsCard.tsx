import { ServerContext } from '@/state/server'
import { bytesToString } from '@/util/helpers'
import { useTranslation } from 'react-i18next'

import FormCard from '@/components/elements/FormCard'
import Display from '@/components/elements/displays/DisplayRow'

import { Dd, Dt } from '@/components/dashboard/ServerCard'

const HardwareDetailsCard = () => {
    const { t } = useTranslation('server.settings')
    const { t: tStrings } = useTranslation('strings')
    const server = ServerContext.useStoreState(state => state.server.data!)

    const allAddresses = [
        ...server.limits.addresses.ipv4,
        ...server.limits.addresses.ipv6,
    ]
    const primaryAddress = server.primaryIp
        ? (allAddresses.find(a => a.address === server.primaryIp) ?? allAddresses[0] ?? null)
        : (allAddresses[0] ?? null)

    return (
        <>
            <FormCard className='w-full'>
                <FormCard.Body>
                    <FormCard.Title>{tStrings('hardware')}</FormCard.Title>
                    <div className='flex flex-col space-y-3 mt-3'>
                        <div className='flex space-x-10 sm:space-x-12'>
                            <dl>
                                <Dt>{tStrings('cpu')}</Dt>
                                <Dd>{server.limits.cpu}</Dd>
                            </dl>
                            <dl>
                                <Dt>{tStrings('memory')}</Dt>
                                <Dd>{bytesToString(server.limits.memory)}</Dd>
                            </dl>
                            <dl>
                                <Dt>{tStrings('disk')}</Dt>
                                <Dd>{bytesToString(server.limits.disk)}</Dd>
                            </dl>
                        </div>
                        <div className='flex space-x-10 sm:space-x-12'>
                            <dl>
                                <Dt>{t('hardware.bandwidth_used')}</Dt>
                                <Dd>
                                    {bytesToString(server.usages.bandwidth)}
                                </Dd>
                            </dl>
                            <dl>
                                <Dt>{t('hardware.bandwidth_alloted')}</Dt>
                                <Dd>
                                    {server.limits.bandwidth
                                        ? bytesToString(server.limits.bandwidth)
                                        : tStrings('unlimited')}
                                </Dd>
                            </dl>
                        </div>

                        <dl>
                            <Dt>IP Address</Dt>
                            {!primaryAddress ? (
                                <Dd>{t('ip_allocation.empty_state')}</Dd>
                            ) : (
                                <Display.Group className='mt-3'>
                                    <Display.Row
                                        key={primaryAddress.id}
                                        className='grid-cols-1 md:grid-cols-3 text-sm'
                                    >
                                        <div>
                                            <div className='flex items-center gap-1.5'>
                                                <p className='description-small !text-xs'>
                                                    {tStrings('address_one')}
                                                </p>
                                                <span className='px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-blue-500/[0.15] text-blue-300 border border-blue-500/30'>
                                                    {primaryAddress.type}
                                                </span>
                                            </div>
                                            <p className='font-semibold text-foreground'>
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
                                                {primaryAddress.macAddress ??
                                                    tStrings('none')}
                                            </p>
                                        </div>
                                    </Display.Row>
                                </Display.Group>
                            )}
                        </dl>
                    </div>
                </FormCard.Body>
            </FormCard>
        </>
    )
}

export default HardwareDetailsCard
