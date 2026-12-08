import { useEffect } from 'react'
import { useFlashKey } from '@/util/useFlash'
import { hostname } from '@/util/validation'
import { zodResolver } from '@hookform/resolvers/zod'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import createNode from '@/api/admin/nodes/createNode'
import { IpAllocationMode, PrimaryIpVersion } from '@/api/admin/nodes/nodeTransformers'
import useNodesSWR from '@/api/admin/nodes/useNodesSWR'

import FlashMessageRender from '@/components/elements/FlashMessageRenderer'
import MessageBox from '@/components/elements/MessageBox'
import Modal from '@/components/elements/Modal'
import CheckboxForm from '@/components/elements/forms/CheckboxForm'
import SelectForm from '@/components/elements/forms/SelectForm'
import TextInputForm from '@/components/elements/forms/TextInputForm'

import LocationsSelectForm from '@/components/admin/nodes/LocationsSelectForm'


interface Props {
    open: boolean
    onClose: () => void
}

const CreateNodeModal = ({ open, onClose }: Props) => {
    const { clearFlashes, clearAndAddHttpError } = useFlashKey(
        'admin.nodes.index.create'
    )
    const { mutate } = useNodesSWR({ page: 1, query: '' })
    const { t: tStrings } = useTranslation('strings')
    const { t } = useTranslation('admin.nodes.index')

    const schema = z.object({
        name: z.string().min(1).max(191),
        locationId: z.preprocess(Number, z.number()),
        cluster: z.string().min(1).max(191),
        verifyTls: z.boolean(),
        hidden: z.boolean(),
        tokenId: z.string().min(1).max(191),
        secret: z.string().min(1).max(191),
        fqdn: hostname().min(1).max(191),
        port: z.preprocess(Number, z.number().int().min(1).max(65535)),
        memory: z.preprocess(Number, z.number().int().min(0)),
        memoryOverallocate: z.preprocess(Number, z.number().int().min(0)),
        disk: z.preprocess(Number, z.number().int().min(0)),
        diskOverallocate: z.preprocess(Number, z.number().int().min(0)),
        vmStorage: z.string().min(1).max(191),
        backupStorage: z.string().min(1).max(191),
        isoStorage: z.string().min(1).max(191),
        network: z.string().min(1).max(191),
        ipAllocationMode: z.enum(['dual_stack', 'ipv4_only', 'ipv6_only']),
        primaryIpVersion: z.enum(['ipv4', 'ipv6']),
    })

    const form = useForm({
        resolver: zodResolver(schema),
        defaultValues: {
            name: '',
            locationId: '0',
            cluster: '',
            verifyTls: true,
            hidden: false,
            tokenId: '',
            secret: '',
            fqdn: '',
            port: '8006',
            memory: '0',
            memoryOverallocate: '0',
            disk: '0',
            diskOverallocate: '0',
            vmStorage: '',
            backupStorage: '',
            isoStorage: '',
            network: '',
            ipAllocationMode: 'ipv4_only' as IpAllocationMode,
            primaryIpVersion: 'ipv4' as PrimaryIpVersion,
        },
    })

    const watchIpMode = form.watch('ipAllocationMode')
    useEffect(() => {
        if (watchIpMode === 'ipv4_only') {
            form.setValue('primaryIpVersion', 'ipv4')
        } else if (watchIpMode === 'ipv6_only') {
            form.setValue('primaryIpVersion', 'ipv6')
        }
    }, [watchIpMode])

    const handleClose = () => {
        clearFlashes()
        form.reset()
        onClose()
    }

    const submit = async (_data: any) => {
        const { memory, disk, ...data } = _data as z.infer<typeof schema>
        clearFlashes()
        try {
            const node = await createNode({
                memory: memory * 1048576,
                disk: disk * 1048576,
                ...data,
            })

            mutate(data => {
                if (!data) return data

                return {
                    ...data,
                    items: [node, ...data.items],
                }
            }, false)

            handleClose()
        } catch (error) {
            clearAndAddHttpError(error as Error)
        }
    }

    return (
        <Modal open={open} onClose={handleClose}>
            <Modal.Header>
                <Modal.Title>{t('create_modal.title')}</Modal.Title>
            </Modal.Header>

            <FormProvider {...form}>
                <form onSubmit={form.handleSubmit(submit)}>
                    <Modal.Body>
                        <FlashMessageRender
                            className='mb-5'
                            byKey={'admin.nodes.index.create'}
                        />
                        <TextInputForm
                            name='name'
                            label={tStrings('display_name')}
                        />
                        <LocationsSelectForm />
                        <TextInputForm name='cluster' label={t('pve_name')} />
                        <MessageBox
                            className='mt-3'
                            title='Warning'
                            type='warning'
                        >
                            {t('creds_warning')}
                        </MessageBox>
                        <div className='grid gap-3 grid-cols-2'>
                            <TextInputForm
                                name='tokenId'
                                label={t('token_id')}
                            />
                            <TextInputForm name='secret' label={t('secret')} />
                        </div>
                        <TextInputForm name='fqdn' label={tStrings('fqdn')} />
                        <div className='grid gap-3 grid-cols-2 mt-3'>
                            <CheckboxForm
                                name={'verifyTls'}
                                label='Verify TLS'
                                className={'relative'}
                            />
                            <CheckboxForm
                                name={'hidden'}
                                label='Hide from Deploy Menu'
                                className={'relative'}
                            />
                        </div>
                        <TextInputForm name='port' label={tStrings('port')} />
                        <div className='grid gap-3 grid-cols-2'>
                            <TextInputForm
                                name='memory'
                                label={`${t('memory_allocation')} (MiB)`}
                            />
                            <TextInputForm
                                name='memoryOverallocate'
                                label={`${t('memory_overallocation')} (%)`}
                            />
                        </div>
                        <div className='grid gap-3 grid-cols-2'>
                            <TextInputForm
                                name='disk'
                                label={`${t('disk_allocation')} (MiB)`}
                            />
                            <TextInputForm
                                name='diskOverallocate'
                                label={`${t('disk_overallocation')} (%)`}
                            />
                        </div>
                        <div className='grid gap-3 grid-cols-3'>
                            <TextInputForm
                                name='vmStorage'
                                label={t('vm_storage')}
                                placeholder='local'
                            />
                            <TextInputForm
                                name='backupStorage'
                                label={t('backup_storage')}
                                placeholder='local'
                            />
                            <TextInputForm
                                name='isoStorage'
                                label={t('iso_storage')}
                                placeholder='local'
                            />
                        </div>
                        <TextInputForm
                            name='network'
                            label={tStrings('network')}
                            placeholder='vmbr0'
                        />
                        <div className='grid gap-3 grid-cols-2 mt-3'>
                            <SelectForm
                                name='ipAllocationMode'
                                label='IP Allocation Mode'
                                data={[
                                    { value: 'dual_stack', label: 'Dual-Stack (IPv4 + IPv6)' },
                                    { value: 'ipv4_only', label: 'IPv4 Only' },
                                    { value: 'ipv6_only', label: 'IPv6 Only' },
                                ]}
                            />
                            <SelectForm
                                name='primaryIpVersion'
                                label='Default Primary IP'
                                disabled={watchIpMode !== 'dual_stack'}
                                data={[
                                    { value: 'ipv4', label: 'IPv4' },
                                    { value: 'ipv6', label: 'IPv6' },
                                ]}
                            />
                        </div>
                    </Modal.Body>
                    <Modal.Actions>
                        <Modal.Action type='button' onClick={handleClose}>
                            {tStrings('cancel')}
                        </Modal.Action>
                        <Modal.Action
                            type='submit'
                            loading={form.formState.isSubmitting}
                        >
                            {tStrings('create')}
                        </Modal.Action>
                    </Modal.Actions>
                </form>
            </FormProvider>
        </Modal>
    )
}

export default CreateNodeModal
