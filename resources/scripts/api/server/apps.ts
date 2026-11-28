import http from '@/api/http'
import type { SubdomainAvailability } from '@/api/pterodactylDeploy'

export type { SubdomainAvailability }

export interface ServerPterodactylCredentials {
    panel_url: string
    admin_email: string
    admin_password: string
    node_id: number
    node_status: string
}

export interface ServerPterodactylDeploy {
    id: number
    status: 'pending' | 'provisioning' | 'installing' | 'complete' | 'failed'
    panel_fqdn: string | null
    wings_fqdn: string | null
    subdomain_slug: string | null
    is_managed: boolean
    error: string | null
    created_at: string | null
    updated_at: string | null
    credentials?: ServerPterodactylCredentials
}

export interface ServerPterodactylDefaults {
    admin_email: string
    admin_username: string
    admin_firstname: string
    admin_lastname: string
    subdomain_slug: string
}

export interface ServerPterodactylResponse {
    app_installation_enabled: boolean
    managed_domain: string | null
    deploy: ServerPterodactylDeploy | null
    defaults: ServerPterodactylDefaults
}

export interface PterodactylConflict {
    code: string
    severity: 'warning' | 'error'
    title: string
    detail: string
}

export interface PterodactylPreflightResult {
    vm_state: 'running' | 'stopped' | 'unknown'
    proxmox_agent_enabled: boolean
    qga_responsive: boolean
    os_supported: boolean | null
    os_id: string | null
    os_codename: string | null
    os_pretty_name: string | null
    can_install: boolean
    will_auto_start: boolean
    blocking_reason: string | null
    has_conflicts: boolean
    conflicts: PterodactylConflict[]
}

export interface InstallServerPterodactylPayload {
    domain_mode: 'managed' | 'custom'
    subdomain?: string
    cf_tunnel_token?: string
    panel_fqdn?: string
    wings_fqdn?: string
    admin_email?: string
    admin_username?: string
    admin_firstname?: string
    admin_lastname?: string
    timezone?: string
    force_overwrite?: boolean
    confirm_reinstall?: boolean
}

export interface InstallServerPterodactylResponse {
    success: boolean
    deploy_id: number
    deploy: ServerPterodactylDeploy
}

export const getServerPterodactyl = (
    serverUuid: string
): Promise<ServerPterodactylResponse> => {
    return http
        .get(`/api/client/servers/${serverUuid}/apps/pterodactyl`)
        .then(res => res.data)
}

export const preflightServerPterodactyl = (
    serverUuid: string
): Promise<PterodactylPreflightResult> => {
    return http
        .get(`/api/client/servers/${serverUuid}/apps/pterodactyl/preflight`)
        .then(res => res.data)
}

export const checkServerPterodactylSubdomain = (
    serverUuid: string,
    slug: string
): Promise<SubdomainAvailability> => {
    return http
        .get(`/api/client/servers/${serverUuid}/apps/pterodactyl/check-subdomain`, {
            params: { slug },
        })
        .then(res => res.data)
}

export const installServerPterodactyl = (
    serverUuid: string,
    payload: InstallServerPterodactylPayload
): Promise<InstallServerPterodactylResponse> => {
    return http
        .post(`/api/client/servers/${serverUuid}/apps/pterodactyl`, payload)
        .then(res => res.data)
}
