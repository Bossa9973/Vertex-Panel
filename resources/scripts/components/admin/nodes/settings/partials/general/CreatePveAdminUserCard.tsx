import { UserPlusIcon } from '@heroicons/react/24/outline'

import useNodeSWR from '@/api/admin/nodes/useNodeSWR'

import Button from '@/components/elements/Button'
import FlashMessageRender from '@/components/elements/FlashMessageRenderer'
import FormCard from '@/components/elements/FormCard'
import {
    PveAdminUserFormFields,
    useCreatePveAdminForm,
} from '@/components/admin/nodes/PveAdminUserFormFields'

const CreatePveAdminUserCard = () => {
    const { data: node } = useNodeSWR()
    const flashKey = `admin.nodes.${node.id}.settings.general.create_admin_user`
    const formState = useCreatePveAdminForm({
        nodeId: node.id,
        nodeName: node.name,
        flashKey,
    })

    return (
        <FormCard className='w-full'>
            <form onSubmit={formState.handleSubmit}>
                <FormCard.Body>
                    <div className='flex items-center gap-3 mb-2'>
                        <div className='w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400'>
                            <UserPlusIcon className='w-4 h-4' />
                        </div>
                        <div>
                            <FormCard.Title>Create Proxmox (PVE) Admin User</FormCard.Title>
                        </div>
                    </div>

                    <div className='space-y-4 mt-3'>
                        <FlashMessageRender byKey={flashKey} />
                        <PveAdminUserFormFields state={formState} />
                    </div>
                </FormCard.Body>

                <FormCard.Footer>
                    <Button
                        loading={formState.loading}
                        disabled={!formState.isValid}
                        type='submit'
                        variant='filled'
                        color='primary'
                        size='sm'
                    >
                        Create PVE Admin User
                    </Button>
                </FormCard.Footer>
            </form>
        </FormCard>
    )
}

export default CreatePveAdminUserCard
