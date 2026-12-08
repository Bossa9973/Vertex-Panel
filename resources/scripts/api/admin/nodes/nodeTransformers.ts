export type IpAllocationMode = 'dual_stack' | 'ipv4_only' | 'ipv6_only'
export type PrimaryIpVersion = 'ipv4' | 'ipv6'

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
    ipAllocationMode: IpAllocationMode
    primaryIpVersion: PrimaryIpVersion
    freeIpv4Count?: number
    freeIpv6Count?: number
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

export const rawDataToNode = (data: any): Node => {
    if (!data) {
        return {} as Node
    }

    return {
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
        ipAllocationMode: (data.ip_allocation_mode ?? 'ipv4_only') as IpAllocationMode,
        primaryIpVersion: (data.primary_ip_version ?? 'ipv4') as PrimaryIpVersion,
        freeIpv4Count: data.free_ipv4_count !== undefined ? Number(data.free_ipv4_count) : undefined,
        freeIpv6Count: data.free_ipv6_count !== undefined ? Number(data.free_ipv6_count) : undefined,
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
    }
}
