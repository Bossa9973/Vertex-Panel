import http from '@/api/http'
import type { TemplateSchema } from '@site-renderer/templates/shared/types'

export const GUEST_SITE_DRAFT_KEY = 'vertex_guest_site_draft_v1'

export interface GuestSiteDraft {
    template_id: string
    preset_id?: string | null
    draft_config: Record<string, any>
    saved_at: string
}

export function saveGuestSiteDraft(draft: GuestSiteDraft): void {
    try {
        localStorage.setItem(GUEST_SITE_DRAFT_KEY, JSON.stringify(draft))
    } catch {
        // ignore storage quota errors
    }
}

export function loadGuestSiteDraft(): GuestSiteDraft | null {
    try {
        const raw = localStorage.getItem(GUEST_SITE_DRAFT_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed.template_id !== 'string') return null
        return parsed as GuestSiteDraft
    } catch {
        return null
    }
}

export function clearGuestSiteDraft(): void {
    try {
        localStorage.removeItem(GUEST_SITE_DRAFT_KEY)
    } catch {
        // ignore
    }
}

export interface SiteTemplatePreset {
    id: string
    name: string
    description?: string
    thumbnail?: string | null
    config: Record<string, any>
}

export interface SiteTemplateDefinition {
    id: string
    name: string
    category: string
    description: string
    badge?: string | null
    schema: TemplateSchema
    defaults: Record<string, any>
    presets: SiteTemplatePreset[]
}

export interface UserSiteRecord {
    uuid: string
    template_id: string
    preset_id?: string | null
    slug: string | null
    default_hostname: string | null
    default_url: string | null
    custom_domain?: string | null
    custom_domain_url?: string | null
    custom_domain_status: 'none' | 'pending_dns' | 'verifying' | 'active' | 'error'
    custom_domain_error?: string | null
    custom_domain_requested_at?: string | null
    custom_domain_verified_at?: string | null
    status: 'draft' | 'published' | 'suspended'
    draft_config: Record<string, any>
    published_config?: Record<string, any> | null
    published_at?: string | null
    updated_at?: string | null
    submissions_count: number
}

export interface SiteAdUnlockStatus {
    required: boolean
    unlocked: boolean
    completed: number
    links_required: number
    remaining: number
    display: string
    reason: string
    active_session?: {
        session_id: number
        status: string
        step_number: number
        is_claimed: boolean
        is_expired: boolean
    } | null
}

export interface SiteLimits {
    tier: 'free' | 'paid' | 'reseller' | 'admin'
    max_sites: number | null
    used_sites: number
    claimed_subdomains: number
    max_custom_domains: number | null
    used_custom_domains: number
    extra_site_unlocked: boolean
    can_unlock_extra_with_invites: boolean
    unclaimed_invites: number
    invites_required_for_extra: number
    discord_linked: boolean
}

export interface SitesOverviewResponse {
    success: boolean
    sites: UserSiteRecord[]
    templates: SiteTemplateDefinition[]
    ad_unlock: SiteAdUnlockStatus
    limits: SiteLimits
    config: {
        base_domain: string
        cname_target: string
        kv_configured: boolean
        saas_configured: boolean
        b2_configured: boolean
        media_configured?: boolean
    }
}

export interface SlugCheckResult {
    available: boolean
    slug: string
    hostname: string | null
    reason: string | null
    suggestions: string[]
}

export interface SiteSubmissionItem {
    id: number
    form_type: string
    sender_name: string
    sender_email: string
    message: string
    payload?: Record<string, any>
    created_at?: string
}

export async function getPublicTemplates(): Promise<{
    templates: SiteTemplateDefinition[]
    config: { base_domain: string; cname_target: string }
}> {
    const { data } = await http.get('/api/client/public/site-templates')
    return data
}

export async function getSitesOverview(): Promise<SitesOverviewResponse> {
    const { data } = await http.get('/api/client/sites')
    return data
}

export async function checkSiteSlug(slug: string, excludeUuid?: string): Promise<SlugCheckResult> {
    const { data } = await http.get('/api/client/sites/check-slug', {
        params: {
            slug,
            ...(excludeUuid ? { exclude_uuid: excludeUuid } : {}),
        },
    })
    return data
}

export async function unlockExtraSiteSlot(): Promise<{
    success: boolean
    message: string
    limits: SiteLimits
}> {
    const { data } = await http.post('/api/client/sites/unlock-slot')
    return data
}

export async function getSiteUnlockStatus(): Promise<SiteAdUnlockStatus> {
    const { data } = await http.get('/api/client/sites/unlock-status')
    return data.ad_unlock
}

export async function startSiteUnlockSession(clientNonce?: string): Promise<{
    session_id: number
    token: string
    step_number: number
    links_required: number
    shrinkme_url: string
    expires_in_seconds: number
}> {
    const { data } = await http.post('/api/client/sites/unlock/start', {
        client_nonce: clientNonce,
    })
    return data.data
}

export async function createSite(payload: {
    template_id: string
    preset_id?: string | null
    slug?: string | null
    draft_config?: Record<string, any>
}): Promise<{ site: UserSiteRecord; limits?: SiteLimits }> {
    const { data } = await http.post('/api/client/sites', payload)
    return { site: data.site, limits: data.limits }
}

export async function saveSiteDraft(
    uuid: string,
    payload: { draft_config?: Record<string, any>; slug?: string }
): Promise<UserSiteRecord> {
    const { data } = await http.put(`/api/client/sites/${uuid}`, payload)
    return data.site
}

export async function publishSite(
    uuid: string,
    slug?: string | null
): Promise<{ site: UserSiteRecord; limits?: SiteLimits }> {
    const { data } = await http.post(`/api/client/sites/${uuid}/publish`, slug ? { slug } : {})
    return { site: data.site, limits: data.limits }
}

export async function unpublishSite(uuid: string): Promise<UserSiteRecord> {
    const { data } = await http.post(`/api/client/sites/${uuid}/unpublish`)
    return data.site
}

export async function deleteSite(uuid: string): Promise<{ limits?: SiteLimits }> {
    const { data } = await http.delete(`/api/client/sites/${uuid}`)
    return { limits: data?.limits }
}

export async function attachCustomDomain(
    uuid: string,
    domain: string
): Promise<{ site: UserSiteRecord; dns_check: { matched: boolean; observed: string[]; expected: string } }> {
    const { data } = await http.post(`/api/client/sites/${uuid}/domain`, { domain })
    return data
}

export async function verifyCustomDomain(
    uuid: string
): Promise<{ site: UserSiteRecord; dns_check: { matched: boolean; observed: string[]; expected: string } }> {
    const { data } = await http.post(`/api/client/sites/${uuid}/domain/verify`)
    return data
}

export async function unlinkCustomDomain(uuid: string): Promise<UserSiteRecord> {
    const { data } = await http.delete(`/api/client/sites/${uuid}/domain`)
    return data.site
}

export async function getSiteSubmissions(uuid: string): Promise<SiteSubmissionItem[]> {
    const { data } = await http.get(`/api/client/sites/${uuid}/submissions`)
    return data.submissions
}

export async function uploadImageToB2(siteUuid: string, file: File): Promise<string> {
    const { data } = await http.post(`/api/client/sites/${siteUuid}/media/presign`, {
        content_type: file.type,
    })
    const upload = data.upload as {
        provider?: string
        upload_url: string
        public_key?: string
        token?: string
        expire?: number
        signature?: string
        folder?: string
        file_name?: string
        public_url?: string
        content_type: string
    }

    if (upload.provider === 'imagekit') {
        const form = new FormData()
        form.append('file', file)
        form.append('fileName', upload.file_name || file.name)
        form.append('publicKey', upload.public_key || '')
        form.append('token', upload.token || '')
        form.append('expire', String(upload.expire || ''))
        form.append('signature', upload.signature || '')
        form.append('folder', upload.folder || '/sites')
        form.append('useUniqueFileName', 'true')

        const ikRes = await fetch(upload.upload_url, {
            method: 'POST',
            body: form,
        })
        const ikJson = await ikRes.json().catch(() => ({}))
        if (!ikRes.ok || !ikJson?.url) {
            throw new Error(ikJson?.message || `ImageKit upload failed (${ikRes.status})`)
        }
        return ikJson.url as string
    }

    const putRes = await fetch(upload.upload_url, {
        method: 'PUT',
        headers: {
            'Content-Type': upload.content_type,
        },
        body: file,
    })

    if (!putRes.ok) {
        throw new Error(`Image upload failed (${putRes.status})`)
    }

    return upload.public_url || ''
}
