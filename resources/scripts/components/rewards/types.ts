export type RewardRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic'

export interface BoosterContext {
    discord_linked: boolean
    active_boosts: number
    effective_boosts: number
    is_blacklisted: boolean
    synced_at: string | null
    tier_key: 'standard' | 'overdrive' | 'hypercharge'
    tier_label: string
    cooldown_hours: number
    advent_multiplier: number
}

export interface WheelSlice {
    index: number
    key: string
    label: string
    short_label: string
    type: string
    rarity: RewardRarity
}

export interface CooldownState {
    can_spin: boolean
    last_spin_at: string | null
    next_spin_at: string
    seconds_remaining: number
    recharged: boolean
}

export interface RecentWin {
    id: number
    username: string
    prize_label: string
    rarity: RewardRarity
    final_bolts: number
    doubled: boolean
    spun_at: string
}

export interface FeedDrop {
    id: string
    source: 'wheel' | 'advent'
    user: string
    prize_label: string
    rarity: RewardRarity
    bolts: number | null
    at: string
}

export interface WheelStatusResponse {
    booster: BoosterContext
    cooldown: CooldownState
    two_x_tokens: number
    credits: number
    slices: WheelSlice[]
    odds_bps: Record<string, number>
    max_doublable_bolts: number
    mythic_bolts_cap: number
    recent_wins: RecentWin[]
    wheel_total_bolts_won?: number
    wheel_items_won?: number
    wheel_spins_count?: number
    is_admin: boolean
}

export interface PrizeDeliveryInfo {
    mode?: string
    kind?: string
    amount?: number
    slots?: number
    inventory_id?: number | null
    voucher_code?: string | null
    discount_percent?: number | null
    days?: number | null
    bolt_value?: number | null
    expires_days?: number | null
}

export interface WheelSpinResult {
    preview?: boolean
    spin_id?: number
    slice_index: number
    prize_key: string
    prize_label: string
    display_label: string
    prize_type: string
    rarity: RewardRarity
    base_bolts: number
    multiplier_applied: number
    final_bolts: number
    doubled_token_used: boolean
    doubled_token_saved: boolean
    token_notice: string | null
    delivery?: PrizeDeliveryInfo
    new_balance?: number
    two_x_tokens_remaining?: number
    cooldown?: CooldownState
    booster?: BoosterContext
}

export interface InventoryItem {
    id: number
    source: string
    item_type: string
    label: string
    rarity: RewardRarity
    value: Record<string, any>
    status: 'available' | 'redeemed' | 'expired'
    expires_at: string | null
    redeemed_at: string | null
    created_at: string | null
}

export interface UserBadge {
    badge_key: string
    label: string
    rarity: RewardRarity
    source: string
    awarded_at: string | null
}

export interface OwnedServer {
    id: number
    name: string
    uuid: string
    status: string | null
    expires_at: string | null
}

export interface InventoryResponse {
    items: InventoryItem[]
    badges: UserBadge[]
    servers: OwnedServer[]
    two_x_tokens: number
}

export interface AdventDay {
    day: number
    date_utc: string
    unlock_at: string
    state: 'locked' | 'available' | 'opened' | 'missed' | 'recoverable' | 'requires_discord'
    odds_profile: 'standard' | 'surge' | 'peak'
    odds_label: string
    is_surge: boolean
    is_peak: boolean
    has_badge_bonus: boolean
    claim: {
        prize_label: string
        prize_type: string
        rarity: RewardRarity
        base_bolts: number
        booster_multiplier: number
        final_bolts: number
        is_recovery: boolean
        claimed_at: string | null
    } | null
}

export interface AdventOddsProfile {
    label: string
    weights_bps: Record<string, number>
}

export interface AdventStatusResponse {
    event_key: string
    title: string
    server_time_utc: string
    start_at: string
    end_at: string
    recovery_end_at: string
    countdown_target: string
    next_unlock_at: string | null
    opened_count: number
    total_days: number
    total_bolts_won: number
    items_won?: number
    recoveries_used: number
    max_recoveries: number
    can_use_recovery: boolean
    surge_days?: number[]
    peak_day?: number
    peak_day_badge_guaranteed: boolean
    booster: BoosterContext
    odds_profiles: Record<string, AdventOddsProfile>
    loot_pool: Record<string, Array<{ key: string; label: string; type: string; amount?: number; min_bolts?: number; max_bolts?: number; days?: number; percent?: number; slots?: number }>>
    days: AdventDay[]
    is_admin: boolean
}

export interface AdventOpenResult {
    preview?: boolean
    claim_id?: number
    day_number: number
    is_recovery: boolean
    prize_key: string
    prize_label: string
    prize_type: string
    rarity: RewardRarity
    base_bolts: number
    bonus_bolts: number
    booster_multiplier: number
    final_bolts: number
    cap_notice: string | null
    badge_awarded: { badge_key: string; label: string; rarity: RewardRarity } | null
    delivery?: PrizeDeliveryInfo
    new_balance?: number
}

export const RARITY_META: Record<
    RewardRarity,
    {
        label: string
        color: string
        glow: string
        bg: string
        border: string
        sliceFill: string
        sliceStroke: string
        text: string
        intensity: number
    }
> = {
    common: {
        label: 'Common',
        color: '#94A3B8',
        glow: 'rgba(148, 163, 184, 0.35)',
        bg: 'rgba(30, 41, 59, 0.85)',
        border: 'rgba(148, 163, 184, 0.38)',
        sliceFill: '#1e2436',
        sliceStroke: '#334155',
        text: '#CBD5E1',
        intensity: 1,
    },
    uncommon: {
        label: 'Uncommon',
        color: '#10B981',
        glow: 'rgba(16, 185, 129, 0.48)',
        bg: 'rgba(6, 78, 59, 0.5)',
        border: 'rgba(16, 185, 129, 0.5)',
        sliceFill: '#12312e',
        sliceStroke: '#10B981',
        text: '#6EE7B7',
        intensity: 2,
    },
    rare: {
        label: 'Rare',
        color: '#22D3EE',
        glow: 'rgba(34, 211, 238, 0.58)',
        bg: 'rgba(8, 51, 68, 0.65)',
        border: 'rgba(34, 211, 238, 0.6)',
        sliceFill: '#112c3f',
        sliceStroke: '#22D3EE',
        text: '#67E8F9',
        intensity: 3,
    },
    epic: {
        label: 'Epic',
        color: '#A855F7',
        glow: 'rgba(168, 85, 247, 0.68)',
        bg: 'rgba(59, 7, 100, 0.6)',
        border: 'rgba(168, 85, 247, 0.72)',
        sliceFill: '#291746',
        sliceStroke: '#A855F7',
        text: '#D8B4FE',
        intensity: 4,
    },
    legendary: {
        label: 'Legendary',
        color: '#F59E0B',
        glow: 'rgba(245, 158, 11, 0.78)',
        bg: 'rgba(69, 26, 3, 0.7)',
        border: 'rgba(251, 191, 36, 0.85)',
        sliceFill: '#3b260b',
        sliceStroke: '#F59E0B',
        text: '#FDE68A',
        intensity: 5,
    },
    mythic: {
        label: 'Mythic Jackpot',
        color: '#F43F5E',
        glow: 'rgba(244, 63, 94, 0.92)',
        bg: 'rgba(76, 5, 25, 0.75)',
        border: 'rgba(251, 191, 36, 0.95)',
        sliceFill: '#4f1225',
        sliceStroke: '#FBBF24',
        text: '#FEF08A',
        intensity: 6,
    },
}

export const formatBolts = (n: number): string => n.toLocaleString('en-US')

/**
 * Ensures any 4+ digit BOLT integer inside a server-provided label string
 * renders with US thousands separators (e.g. "8000 BOLTs" -> "8,000 BOLTs").
 */
export const formatBoltsInText = (text: string): string =>
    text.replace(/\b(\d{4,})(\s*BOLTs?)\b/gi, (_, num: string, suffix: string) => `${formatBolts(Number(num))}${suffix}`)

export function formatCountdown(totalSeconds: number): string {
    const s = Math.max(0, Math.floor(totalSeconds))
    const hrs = Math.floor(s / 3600)
    const mins = Math.floor((s % 3600) / 60)
    const secs = s % 60
    const pad = (n: number) => String(n).padStart(2, '0')
    if (hrs >= 24) {
        const days = Math.floor(hrs / 24)
        return `${days}d ${pad(hrs % 24)}:${pad(mins)}:${pad(secs)}`
    }
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
}
