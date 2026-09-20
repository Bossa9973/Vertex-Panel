import http from '@/api/http'

export interface CoinBalance {
    coin: 'USDT' | 'SOL' | 'BTC' | 'LTC' | 'ETH'
    balance: number
    locked_balance: number
    available_balance: number
}

export interface ResellerOverviewResponse {
    is_reseller: boolean
    balances: CoinBalance[]
    stats: {
        total_links: number
        paid_links: number
        total_withdrawals: number
        min_withdrawal_usd: number
    }
}

export interface ResellerPlanConfig {
    vps_plan_id: number
    name: string
    base_price: number
    cpu: number
    ram: number
    disk: number
    model_type: 'own_inventory' | 'zero_cost'
    markup_percent: number
    custom_price: number
    max_zero_cost_markup: number
    active: boolean
}

export interface PaymentLink {
    id: number
    uuid: string
    server_name: string
    model_type: 'own_inventory' | 'zero_cost'
    base_price: number
    selling_price: number
    markup_amount: number
    coin: string
    status: 'pending' | 'paid' | 'expired'
    paid_at?: string
    client?: {
        name: string
        email: string
    }
    server?: {
        id: number
        name: string
        uuid: string
    }
    created_at: string
}

export interface ResellerWithdrawal {
    id: number
    uuid: string
    coin: string
    amount: number
    wallet_address: string
    status: 'pending' | 'approved' | 'rejected'
    tx_hash?: string
    admin_notes?: string
    created_at: string
}

export const getResellerOverview = (): Promise<ResellerOverviewResponse> => {
    return http.get('/api/client/reseller/overview').then(res => res.data)
}

export const getResellerPlans = (): Promise<{ plans: ResellerPlanConfig[] }> => {
    return http.get('/api/client/reseller/plans').then(res => res.data)
}

export const saveResellerPlanMarkup = (data: {
    vps_plan_id: number
    model_type: 'own_inventory' | 'zero_cost'
    markup_percent: number
    custom_price: number
}): Promise<{ message: string }> => {
    return http.post('/api/client/reseller/plans', data).then(res => res.data)
}

export const getResellerPaymentLinks = (): Promise<{ links: { data: PaymentLink[] } }> => {
    return http.get('/api/client/reseller/links').then(res => res.data)
}

export const createResellerPaymentLink = (data: {
    vps_plan_id: number
    node_id: number
    template_uuid: string
    server_name: string
    coin: string
}): Promise<{ message: string; payment_link: PaymentLink; checkout_url: string }> => {
    return http.post('/api/client/reseller/links', data).then(res => res.data)
}

export const submitResellerWithdrawal = (data: {
    coin: string
    amount: number
    wallet_address: string
}): Promise<{ message: string; withdrawal: ResellerWithdrawal }> => {
    return http.post('/api/client/reseller/withdraw', data).then(res => res.data)
}

export const getResellerWithdrawals = (): Promise<{ withdrawals: { data: ResellerWithdrawal[] } }> => {
    return http.get('/api/client/reseller/withdrawals').then(res => res.data)
}

export const getPublicPaymentLinkDetails = (uuid: string): Promise<any> => {
    return http.get(`/api/client/pay/${uuid}`).then(res => res.data)
}

export const processPublicPaymentLink = (uuid: string, data: { account_password: string }): Promise<any> => {
    return http.post(`/api/client/pay/${uuid}`, data).then(res => res.data)
}

export interface ResellerStorefrontConfig {
    id: number
    uuid: string
    slug: string
    name: string
    tagline: string
    primary_color: string
    accent_color: string
    theme_mode: 'dark' | 'black' | 'navy'
    custom_css: string | null
    enabled_plans: number[] | null
    enabled_coins: string[] | null
    support_link: string | null
    is_active: boolean
    created_at: string
    updated_at: string
}

export interface StorefrontDataResponse {
    storefront: ResellerStorefrontConfig
    embed_script_tag: string
    iframe_code: string
    hosted_url: string
}

export const getResellerStorefront = (): Promise<StorefrontDataResponse> => {
    return http.get('/api/client/reseller/storefront').then(res => res.data)
}

export const saveResellerStorefront = (data: Partial<ResellerStorefrontConfig>): Promise<{ message: string; storefront: ResellerStorefrontConfig }> => {
    return http.post('/api/client/reseller/storefront', data).then(res => res.data)
}

export const rotateResellerStorefrontToken = (): Promise<{ message: string; uuid: string }> => {
    return http.post('/api/client/reseller/storefront/rotate-token').then(res => res.data)
}

// ─── Mini Panel Customer Tokens ───────────────────────────────────────────────

export interface CustomerPanelToken {
    token: string
    label: string | null
    revoked: boolean
    expires_at: string | null
    is_valid: boolean
    server: {
        id: number
        name: string
        status: string | null
    } | null
    created_at: string
}

export const getMiniPanelTokens = (): Promise<{ tokens: CustomerPanelToken[] }> => {
    return http.get('/api/client/reseller/mini-panel-tokens').then(res => res.data)
}

export const generateMiniPanelToken = (data: {
    server_id: number
    customer_label?: string
    expires_days?: number
}): Promise<{ token: string; expires_at: string; label: string | null; server_id: number }> => {
    return http.post('/api/client/reseller/mini-panel-token', data).then(res => res.data)
}

export const revokeMiniPanelToken = (token: string): Promise<{ success: boolean; message: string }> => {
    return http.delete(`/api/client/reseller/mini-panel-token/${token}`).then(res => res.data)
}
