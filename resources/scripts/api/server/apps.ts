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
    failed_step?: string | null
    can_resume?: boolean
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

export const resumeServerPterodactyl = (
    serverUuid: string,
    payload?: { timezone?: string }
): Promise<InstallServerPterodactylResponse> => {
    return http
        .post(`/api/client/servers/${serverUuid}/apps/pterodactyl/resume`, payload ?? {})
        .then(res => res.data)
}

// ── Incus Discord VPS Bot + VMGuard ──────────────────────────────────────────

export interface AppAdUnlockStatus {
    required: boolean
    unlocked: boolean
    completed: number
    links_required: number
    remaining: number
    display: string
    unlocked_at?: string | null
    reason: 'free_tier' | 'paid_tier' | 'admin'
    active_session?: {
        session_id: number
        status: string
        step_number: number
        is_claimed: boolean
        is_expired: boolean
    } | null
}

export interface AppAdUnlockSession {
    session_id: number
    token: string
    session_type: 'app_unlock'
    step_number: number
    links_required: number
    shrinkme_url: string
    expires_in_seconds: number
    started_at: string
}

export interface ServerIncusBotSummary {
    guild_id?: string
    incus_version?: string
    kvm_available?: boolean
    vmguard_installed?: boolean
    vmguard_active?: boolean
    vmguard_mode?: string
    port_forwarding?: boolean
    tmate_enabled?: boolean
    service_status?: string
}

export interface ServerIncusBotDeploy {
    id: number
    status: 'pending' | 'provisioning' | 'installing' | 'complete' | 'failed'
    guild_id: string | null
    install_vmguard: boolean
    vmguard_mode: 'ALERT_ONLY' | 'TERMINATE_CONFIRMED' | string
    error: string | null
    created_at: string | null
    updated_at: string | null
    summary?: ServerIncusBotSummary
}

export interface ServerIncusBotDefaults {
    main_admin_id: string
    free_uptime_seconds: number
    prefix_commands_enabled: boolean
    command_prefix: string
    install_vmguard: boolean
    vmguard_mode: 'ALERT_ONLY' | 'TERMINATE_CONFIRMED'
}

export interface ServerIncusBotResponse {
    app_installation_enabled: boolean
    deploy: ServerIncusBotDeploy | null
    ad_unlock: AppAdUnlockStatus
    defaults: ServerIncusBotDefaults
}

export interface IncusBotPreflightResult {
    vm_state: 'running' | 'stopped' | 'unknown'
    proxmox_agent_enabled: boolean
    qga_responsive: boolean
    os_supported: boolean | null
    os_id: string | null
    os_codename: string | null
    os_pretty_name: string | null
    incus_installed: boolean
    kvm_available: boolean | null
    bot_already_installed: boolean
    can_install: boolean
    will_auto_start: boolean
    blocking_reason: string | null
}

export interface InstallServerIncusBotPayload {
    discord_token: string
    guild_id: string
    main_admin_id: string
    admin_role_id: string
    log_channel_id?: string
    free_uptime_seconds?: number
    prefix_commands_enabled?: boolean
    command_prefix?: string
    install_vmguard?: boolean
    vmguard_webhook_url?: string
    vmguard_mode?: 'ALERT_ONLY' | 'TERMINATE_CONFIRMED'
    confirm_reinstall?: boolean
}

export interface InstallServerIncusBotResponse {
    success: boolean
    deploy_id: number
    deploy: ServerIncusBotDeploy
}

export const getServerIncusBot = (
    serverUuid: string
): Promise<ServerIncusBotResponse> => {
    return http
        .get(`/api/client/servers/${serverUuid}/apps/incus-bot`)
        .then(res => res.data)
}

export const preflightServerIncusBot = (
    serverUuid: string
): Promise<IncusBotPreflightResult> => {
    return http
        .get(`/api/client/servers/${serverUuid}/apps/incus-bot/preflight`)
        .then(res => res.data)
}

export const startServerIncusBotUnlock = (
    serverUuid: string,
    clientNonce?: string
): Promise<AppAdUnlockSession> => {
    return http
        .post(`/api/client/servers/${serverUuid}/apps/incus-bot/unlock/start`, {
            client_nonce: clientNonce,
        })
        .then(res => res.data.data)
}

export const installServerIncusBot = (
    serverUuid: string,
    payload: InstallServerIncusBotPayload
): Promise<InstallServerIncusBotResponse> => {
    return http
        .post(`/api/client/servers/${serverUuid}/apps/incus-bot`, payload)
        .then(res => res.data)
}

export const getPreDeployIncusBotUnlock = (): Promise<{
    success: boolean
    ad_unlock: AppAdUnlockStatus
}> => {
    return http
        .get('/api/client/deploy/incus-bot/unlock-status')
        .then(res => res.data)
}

export const startPreDeployIncusBotUnlock = (
    clientNonce?: string
): Promise<AppAdUnlockSession> => {
    return http
        .post('/api/client/deploy/incus-bot/unlock/start', {
            client_nonce: clientNonce,
        })
        .then(res => res.data.data)
}
