import {
    IpAllocationMode,
    Node,
    PrimaryIpVersion,
    rawDataToNode,
} from '@/api/admin/nodes/nodeTransformers'
import http from '@/api/http'

interface CreateNodeParameters {
    locationId: number
    name: string
    cluster: string
    verifyTls: boolean
    hidden?: boolean
    fqdn: string
    tokenId: string
    secret: string
    port: number
    memory: number
    memoryOverallocate: number
    disk: number
    diskOverallocate: number
    vmStorage: string
    backupStorage: string
    isoStorage: string
    network: string
    ipAllocationMode?: IpAllocationMode
    primaryIpVersion?: PrimaryIpVersion
}

const createNode = async (data: CreateNodeParameters): Promise<Node> => {
    const {
        data: { data: responseData },
    } = await http.post('/api/admin/nodes', {
        location_id: data.locationId,
        name: data.name,
        cluster: data.cluster,
        verify_tls: data.verifyTls,
        hidden: data.hidden ?? false,
        fqdn: data.fqdn,
        token_id: data.tokenId,
        secret: data.secret,
        port: data.port,
        memory: data.memory,
        memory_overallocate: data.memoryOverallocate,
        disk: data.disk,
        disk_overallocate: data.diskOverallocate,
        vm_storage: data.vmStorage,
        backup_storage: data.backupStorage,
        iso_storage: data.isoStorage,
        network: data.network,
        ip_allocation_mode: data.ipAllocationMode ?? 'ipv4_only',
        primary_ip_version: data.primaryIpVersion ?? 'ipv4',
    })

    return rawDataToNode(responseData)
}

export default createNode
