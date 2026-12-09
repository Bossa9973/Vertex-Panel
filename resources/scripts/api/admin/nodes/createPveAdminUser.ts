import http from '@/api/http'

export interface CreatePveAdminUserPayload {
    username: string
    password: string
    email?: string
    comment?: string
}

export interface CreatePveAdminUserResponse {
    success: boolean
    userid: string
    role: string
    message: string
}

const createPveAdminUser = async (
    nodeId: number,
    payload: CreatePveAdminUserPayload
): Promise<CreatePveAdminUserResponse> => {
    const { data } = await http.post<CreatePveAdminUserResponse>(
        `/api/admin/nodes/${nodeId}/create-admin-user`,
        payload
    )
    return data
}

export default createPveAdminUser
