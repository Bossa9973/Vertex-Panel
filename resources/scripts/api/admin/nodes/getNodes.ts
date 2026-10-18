import http, { PaginatedResult, getPaginationSet } from '@/api/http'

export interface Node {
    id: number
    locationId: number
    name: string
    cluster: string
    verifyTls: boolean
    hidden: boolean
    allowRelocation?: boolean
    fqdn: string
    port: number
    memory: number
    memoryOverallocate: number
    memoryAllocated: number
    disk: number
    diskOverallocate: number
    diskAllocated: number
    vmStorage: string
    backupStorage: string
    isoStorage: string
    network: string
    cotermId: number | null
    serversCount: number
    flag?: string
    locationCode?: string
    locationName?: string
    // SSH / backup upload fields
    sshHost: string | null
    sshPort: number
    sshUsername: string
    backupPath: string | null
    sshKeyConfigured: boolean
}

export const rawDataToNode = (data: any): Node => ({
    id: data.id,
    locationId: data.location_id,
    name: data.name,
    cluster: data.cluster,
    verifyTls: data.verify_tls,
    hidden: Boolean(data.hidden),
    allowRelocation: data.allow_relocation !== undefined ? Boolean(data.allow_relocation) : true,
    fqdn: data.fqdn,
    port: data.port,
    memory: data.memory,
    memoryOverallocate: data.memory_overallocate,
    memoryAllocated: data.memory_allocated,
    disk: data.disk,
    diskOverallocate: data.disk_overallocate,
    diskAllocated: data.disk_allocated,
    vmStorage: data.vm_storage,
    backupStorage: data.backup_storage,
    isoStorage: data.iso_storage,
    network: data.network,
    cotermId: data.coterm_id,
    serversCount: data.servers_count,
    flag: data.flag ?? undefined,
    locationCode: data.location_code ?? undefined,
    locationName: data.location_name ?? undefined,
    sshHost: data.ssh_host ?? null,
    sshPort: data.ssh_port ?? 22,
    sshUsername: data.ssh_username ?? 'root',
    backupPath: data.backup_path ?? null,
    sshKeyConfigured: Boolean(data.ssh_key_configured),
})

export type NodeResponse = PaginatedResult<Node>

export interface QueryParams {
    query?: string | null
    cotermId?: number | null
    id?: number | number[] | string | string[]
    page?: number
    perPage?: number
}

const getNodes = async ({
    query,
    cotermId,
    id,
    perPage = 50,
    ...params
}: QueryParams): Promise<NodeResponse> => {
    const { data } = await http.get('/api/admin/nodes', {
        params: {
            'filter[*]': query,
            'filter[coterm_id]': cotermId === null ? '' : cotermId,
            'filter[id]': id
                ? Array.isArray(id)
                    ? id.join(',')
                    : id
                : undefined,
            ...params,
        },
    })

    return {
        items: (data.data || []).map((datum: any) => rawDataToNode(datum)),
        pagination: getPaginationSet(data.meta.pagination),
    }
}

export default getNodes

