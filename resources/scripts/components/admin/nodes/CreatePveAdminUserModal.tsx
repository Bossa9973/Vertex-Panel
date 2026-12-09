import { UserPlusIcon } from '@heroicons/react/24/outline'

import {
    PveAdminUserFormFields,
    useCreatePveAdminForm,
} from '@/components/admin/nodes/PveAdminUserFormFields'
import Button from '@/components/elements/Button'
import FlashMessageRender from '@/components/elements/FlashMessageRenderer'
import Modal from '@/components/elements/Modal'

interface Props {
    open: boolean
    onClose: () => void
    node: {
        id: number
        name: string
        fqdn?: string
        cluster?: string
    } | null
    onSuccess?: () => void
}

const CreatePveAdminUserModal = ({ open, onClose, node, onSuccess }: Props) => {
    const flashKey = node
        ? `admin.nodes.${node.id}.create_admin_user`
        : 'admin.nodes.create_admin_user'

    const formState = useCreatePveAdminForm({
        nodeId: node?.id,
        nodeName: node?.name,
        flashKey,
        onSuccess,
    })

    const handleClose = () => {
        formState.resetForm()
        onClose()
    }

    if (!node) return null

    return (
        <Modal open={open} onClose={handleClose}>
            <Modal.Header>
                <div className='flex items-center gap-3'>
                    <div className='w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0'>
                        <UserPlusIcon className='w-5 h-5' />
                    </div>
                    <div>
                        <Modal.Title>Create PVE Admin User</Modal.Title>
                        <p className='text-xs text-gray-400 mt-0.5'>
                            Node: <span className='text-white font-medium'>{node.name}</span> (
                            {node.fqdn || node.cluster || `#${node.id}`})
                        </p>
                    </div>
                </div>
            </Modal.Header>

            <form onSubmit={formState.handleSubmit}>
                <Modal.Body>
                    <FlashMessageRender className='mb-4' byKey={flashKey} />
                    <PveAdminUserFormFields state={formState} />
                </Modal.Body>

                <Modal.Footer>
                    <div className='flex items-center justify-end gap-2'>
                        <Button
                            type='button'
                            variant='subtle'
                            color='gray'
                            onClick={handleClose}
                            disabled={formState.loading}
                        >
                            Close
                        </Button>
                        <Button
                            type='submit'
                            variant='filled'
                            color='primary'
                            loading={formState.loading}
                            disabled={!formState.isValid}
                        >
                            Create Admin User
                        </Button>
                    </div>
                </Modal.Footer>
            </form>
        </Modal>
    )
}

export default CreatePveAdminUserModal
