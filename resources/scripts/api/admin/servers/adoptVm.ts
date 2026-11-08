import http from '@/api/http'

export interface AdoptArchiveItem {
    id: number
    server_id: number | null
    name: string
    hostname: string | null
    vmid: number | null
    node_id: number | null
    node_name: string
    user_id: number | null
    user_name?: string
    user_email?: string
    discord_id: string | null
    plan_name: string
    plan_tier: string
    cpu: number
    memory_mb: number
    disk_gb: number
    deleted_at: string | null
    expires_at: string | null
    deletion_method: string
    is_active_in_panel: boolean
}

export interface AdoptInspectionResult {
    ok: boolean
    error?: string
    already_active?: boolean
    pve_not_found?: boolean
    node?: {
        id: number
        name: string
        cluster: string
        fqdn: string
    }
    vmid?: number
    proxmox_name?: string
    power_status?: string
    specs?: {
        cpu: number
        memory_mb: number
        memory_bytes: number
        disk_gb: number
        disk_bytes: number
    }
    archive?: {
        id: number
        name: string
        hostname: string | null
        plan_name: string | null
        plan_tier: string
        deleted_at: string | null
        expires_at: string | null
    } | null
    target_user?: {
        id: number
        name: string
        email: string
        discord_id: string | null
    } | null
    quota?: {
        exceeded: boolean
        warning: string | null
    }
    ipam?: {
        previous_ip: string | null
        previous_ip_available: boolean
        node_free_ips_count: number
    }
    recommended_expires_at?: string | null
}

export const searchAdoptArchives = async (query: string): Promise<AdoptArchiveItem[]> => {
    const { data } = await http.get('/api/admin/servers/adopt/search', {
        params: { query },
    })
    return data.results || []
}

export const inspectAdoptVm = async (params: {
    nodeId: number
    vmid: number
    targetUserId?: number
    targetDiscordId?: string
}): Promise<AdoptInspectionResult> => {
    const { data } = await http.post('/api/admin/servers/adopt/inspect', {
        node_id: params.nodeId,
        vmid: params.vmid,
        target_user_id: params.targetUserId,
        target_discord_id: params.targetDiscordId,
    })
    return data
}

export const executeAdoptVm = async (params: {
    nodeId: number
    vmid: number
    targetUserId?: number
    targetDiscordId?: string
    name?: string
    hostname?: string
    planTier?: string
    customExpiresAt?: string
    customExpiryDays?: number
    ipAddressId?: number
    overrideQuota?: boolean
    description?: string
}): Promise<{ ok: boolean; message: string; server: any }> => {
    const { data } = await http.post('/api/admin/servers/adopt/execute', {
        node_id: params.nodeId,
        vmid: params.vmid,
        target_user_id: params.targetUserId,
        target_discord_id: params.targetDiscordId,
        name: params.name,
        hostname: params.hostname,
        plan_tier: params.planTier,
        custom_expires_at: params.customExpiresAt,
        custom_expiry_days: params.customExpiryDays,
        ip_address_id: params.ipAddressId,
        override_quota: params.overrideQuota,
        description: params.description,
    })
    return data
}

