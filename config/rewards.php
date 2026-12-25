<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Global Economy & Anti-Overflow Rules
    |--------------------------------------------------------------------------
    | All probabilities are stored in basis points (10000 = 100.00%) so there
    | is zero floating-point drift during weighted CSPRNG selection.
    */
    'currency_label' => 'BOLTs',
    'max_doublable_bolts' => 1000,
    'mythic_bolts_cap' => 8000,
    'discord_jackpot_webhook' => env('DISCORD_JACKPOT_WEBHOOK_URL'),

    /*
    |--------------------------------------------------------------------------
    | Booster Tiers (Live active Nitro boosts synced by Discord bot)
    |--------------------------------------------------------------------------
    */
    'booster_tiers' => [
        0 => [
            'key' => 'standard',
            'label' => 'STANDARD TIER',
            'cooldown_hours' => 24,
            'advent_multiplier' => 1.0,
        ],
        1 => [
            'key' => 'overdrive',
            'label' => 'OVERDRIVE ENABLED',
            'cooldown_hours' => 20,
            'advent_multiplier' => 1.25,
        ],
        2 => [
            'key' => 'hypercharge',
            'label' => 'HYPERCHARGE ENABLED',
            'cooldown_hours' => 12,
            'advent_multiplier' => 1.5,
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Daily Wheel (16 Slices — Tight Economy, Basis Points Total = 10,000)
    |--------------------------------------------------------------------------
    | Combined tier odds:
    |   Common:     65.00% (6500)
    |   Uncommon:   21.50% (2150)
    |   Rare:        9.20% ( 920)
    |   Epic:        3.25% ( 325)
    |   Legendary:   1.00% ( 100)
    |   Mythic:      0.05% (   5)  -> 1 in 2,000 spins
    |   TOTAL:     100.00% (10000)
    */
    'wheel' => [
        'tier_weights_bps' => [
            'common' => 6500,
            'uncommon' => 2150,
            'rare' => 920,
            'epic' => 325,
            'legendary' => 100,
            'mythic' => 5,
        ],
        // Visual slice order clockwise starting at 12 o'clock (index 0).
        // Spaced across 16 wedges so no two adjacent wedges share a rarity
        // and the Mythic Jackpot stands alone at index 0.
        // The 4 wedges whose weights live in `tier_extras` have weight_in_tier => 0
        // here so rollWheelPrize() never double-counts them and odds stay identical.
        'slices' => [
            [
                'index' => 0,
                'key' => 'bolts_8000',
                'label' => '8,000',
                'short_label' => '8K',
                'type' => 'bolts',
                'rarity' => 'mythic',
                'amount' => 8000,
                'doublable' => false,
                'weight_in_tier' => 100,
            ],
            [
                'index' => 1,
                'key' => 'bolts_25',
                'label' => '25 BOLTs',
                'short_label' => '25',
                'type' => 'bolts',
                'rarity' => 'common',
                'amount' => 25,
                'doublable' => true,
                'weight_in_tier' => 35,
            ],
            [
                'index' => 2,
                'key' => 'two_x_token',
                'label' => '2× Spin',
                'short_label' => '2×',
                'type' => 'two_x_token',
                'rarity' => 'rare',
                'doublable' => false,
                'weight_in_tier' => 35,
            ],
            [
                'index' => 3,
                'key' => 'bolts_150',
                'label' => '150 BOLTs',
                'short_label' => '150',
                'type' => 'bolts',
                'rarity' => 'uncommon',
                'amount' => 150,
                'doublable' => true,
                'weight_in_tier' => 45,
            ],
            [
                'index' => 4,
                'key' => 'vps_voucher_15',
                'label' => '-15% VPS',
                'short_label' => '-15%',
                'type' => 'vps_voucher',
                'rarity' => 'epic',
                'percent' => 15,
                'expires_days' => 14,
                'doublable' => false,
                'weight_in_tier' => 40,
            ],
            [
                'index' => 5,
                'key' => 'bolts_50',
                'label' => '50 BOLTs',
                'short_label' => '50',
                'type' => 'bolts',
                'rarity' => 'common',
                'amount' => 50,
                'doublable' => true,
                'weight_in_tier' => 30,
            ],
            [
                'index' => 6,
                'key' => 'vps_nano_pass',
                'label' => 'Free VPS Nano Pass',
                'short_label' => 'NANO',
                'type' => 'vps_nano_pass',
                'rarity' => 'legendary',
                'bolt_value' => 1000,
                'expires_days' => 30,
                'doublable' => false,
                'weight_in_tier' => 0,
            ],
            [
                'index' => 7,
                'key' => 'wheel_recharge',
                'label' => 'Recharge',
                'short_label' => 'RESET',
                'type' => 'wheel_recharge',
                'rarity' => 'rare',
                'expires_days' => 14,
                'doublable' => false,
                'weight_in_tier' => 35,
            ],
            [
                'index' => 8,
                'key' => 'lucky_crate_small',
                'label' => 'Crate',
                'short_label' => '50-300',
                'type' => 'lucky_crate',
                'rarity' => 'uncommon',
                'min_bolts' => 50,
                'max_bolts' => 300,
                'doublable' => true,
                'weight_in_tier' => 25,
            ],
            [
                'index' => 9,
                'key' => 'bolts_75',
                'label' => '75 BOLTs',
                'short_label' => '75',
                'type' => 'bolts',
                'rarity' => 'common',
                'amount' => 75,
                'doublable' => true,
                'weight_in_tier' => 20,
            ],
            [
                'index' => 10,
                'key' => 'site_slot_1',
                'label' => '+1 Extra Site Slot',
                'short_label' => '+1 SLOT',
                'type' => 'site_slot',
                'rarity' => 'epic',
                'slots' => 1,
                'doublable' => false,
                'weight_in_tier' => 0,
            ],
            [
                'index' => 11,
                'key' => 'bolts_250',
                'label' => '250 BOLTs',
                'short_label' => '250',
                'type' => 'bolts',
                'rarity' => 'uncommon',
                'amount' => 250,
                'doublable' => true,
                'weight_in_tier' => 30,
            ],
            [
                'index' => 12,
                'key' => 'bolts_1000',
                'label' => '1,000 BOLTs',
                'short_label' => '1K',
                'type' => 'bolts',
                'rarity' => 'legendary',
                'amount' => 1000,
                'doublable' => true,
                'weight_in_tier' => 65,
            ],
            [
                'index' => 13,
                'key' => 'bolts_100',
                'label' => '100 BOLTs',
                'short_label' => '100',
                'type' => 'bolts',
                'rarity' => 'common',
                'amount' => 100,
                'doublable' => true,
                'weight_in_tier' => 0,
            ],
            [
                'index' => 14,
                'key' => 'vps_voucher_20',
                'label' => '-20% VPS Voucher',
                'short_label' => '-20%',
                'type' => 'vps_voucher',
                'rarity' => 'epic',
                'percent' => 20,
                'expires_days' => 14,
                'doublable' => false,
                'weight_in_tier' => 0,
            ],
            [
                'index' => 15,
                'key' => 'vps_days_3',
                'label' => '+3 Days',
                'short_label' => '+3D',
                'type' => 'vps_days',
                'rarity' => 'rare',
                'days' => 3,
                'expires_days' => 30,
                'doublable' => false,
                'weight_in_tier' => 30,
            ],
        ],
        // Extra weighted drops merged inside Epic/Legendary/Common tiers,
        // each mapped to its own dedicated wedge above (1:1 prize <-> wedge).
        'tier_extras' => [
            'common' => [
                [
                    'key' => 'bolts_100',
                    'label' => '100 BOLTs',
                    'type' => 'bolts',
                    'rarity' => 'common',
                    'amount' => 100,
                    'doublable' => true,
                    'slice_index' => 13,
                    'weight_in_tier' => 15,
                ],
            ],
            'epic' => [
                [
                    'key' => 'vps_voucher_20',
                    'label' => '-20% VPS Voucher',
                    'type' => 'vps_voucher',
                    'rarity' => 'epic',
                    'percent' => 20,
                    'expires_days' => 14,
                    'doublable' => false,
                    'slice_index' => 14,
                    'weight_in_tier' => 30,
                ],
                [
                    'key' => 'site_slot_1',
                    'label' => '+1 Extra Site Slot',
                    'type' => 'site_slot',
                    'rarity' => 'epic',
                    'slots' => 1,
                    'doublable' => false,
                    'slice_index' => 10,
                    'weight_in_tier' => 30,
                ],
            ],
            'legendary' => [
                [
                    'key' => 'vps_nano_pass',
                    'label' => 'Free VPS Nano Pass',
                    'type' => 'vps_nano_pass',
                    'rarity' => 'legendary',
                    'bolt_value' => 1000,
                    'expires_days' => 30,
                    'doublable' => false,
                    'slice_index' => 6,
                    'weight_in_tier' => 35,
                ],
            ],
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Countdown to 2027 Event (Dec 25 – Dec 31, 2026 UTC)
    |--------------------------------------------------------------------------
    | No guaranteed rarity floors — pure RNG math with elevated chance bumps
    | on Days 1 & 4 (Mini Surge) and Day 7 (NYE Peak Surge).
    */
    'advent_2027' => [
        'event_key' => 'nye_2027',
        'title' => 'Countdown to 2027',
        'start_at' => '2026-12-25T00:00:00Z',
        'end_at' => '2026-12-31T23:59:59Z',
        'recovery_end_at' => '2027-01-03T23:59:59Z',
        'total_days' => 7,
        'max_recoveries_2_boosts' => 1,
        'peak_day_badge_guaranteed' => true,
        'surge_days' => [1, 4],
        'peak_day' => 7,

        // All rows sum to EXACTLY 10,000 bps (100.00%)
        'odds_profiles' => [
            'standard' => [
                'label' => 'Standard Vault Odds',
                'weights_bps' => [
                    'common' => 5800,
                    'rare' => 2900,
                    'epic' => 1000,
                    'legendary' => 280,
                    'mythic' => 20,
                ],
            ],
            'surge' => [
                'label' => 'Surge Odds (Days 1 & 4)',
                'weights_bps' => [
                    'common' => 4800,
                    'rare' => 3300,
                    'epic' => 1450,
                    'legendary' => 410,
                    'mythic' => 40,
                ],
            ],
            'peak' => [
                'label' => 'NYE Peak Surge (Day 7)',
                'weights_bps' => [
                    'common' => 3500,
                    'rare' => 3600,
                    'epic' => 2000,
                    'legendary' => 800,
                    'mythic' => 100,
                ],
            ],
        ],

        'loot_pool' => [
            'common' => [
                ['key' => 'adv_bolts_50', 'label' => '50 BOLTs', 'type' => 'bolts', 'amount' => 50, 'weight' => 35, 'multipliable' => true],
                ['key' => 'adv_bolts_75', 'label' => '75 BOLTs', 'type' => 'bolts', 'amount' => 75, 'weight' => 30, 'multipliable' => true],
                ['key' => 'adv_bolts_100', 'label' => '100 BOLTs', 'type' => 'bolts', 'amount' => 100, 'weight' => 20, 'multipliable' => true],
                ['key' => 'adv_bolts_150', 'label' => '150 BOLTs', 'type' => 'bolts', 'amount' => 150, 'weight' => 15, 'multipliable' => true],
            ],
            'rare' => [
                ['key' => 'adv_lucky_crate', 'label' => 'Lucky Crate (100–400 BOLTs)', 'type' => 'lucky_crate', 'min_bolts' => 100, 'max_bolts' => 400, 'weight' => 30, 'multipliable' => true],
                ['key' => 'adv_wheel_recharge', 'label' => 'Wheel Recharge', 'type' => 'wheel_recharge', 'expires_days' => 14, 'weight' => 25, 'multipliable' => false],
                ['key' => 'adv_vps_days_3', 'label' => '+3 Free VPS Days', 'type' => 'vps_days', 'days' => 3, 'expires_days' => 30, 'weight' => 25, 'multipliable' => false],
                ['key' => 'adv_two_x_token', 'label' => '2× Next Spin Token', 'type' => 'two_x_token', 'expires_days' => 30, 'weight' => 20, 'multipliable' => false],
            ],
            'epic' => [
                ['key' => 'adv_voucher_15', 'label' => '-15% VPS Voucher', 'type' => 'vps_voucher', 'percent' => 15, 'expires_days' => 21, 'weight' => 25, 'multipliable' => false],
                ['key' => 'adv_voucher_20', 'label' => '-20% VPS Voucher', 'type' => 'vps_voucher', 'percent' => 20, 'expires_days' => 21, 'weight' => 20, 'multipliable' => false],
                ['key' => 'adv_voucher_25', 'label' => '-25% VPS Voucher', 'type' => 'vps_voucher', 'percent' => 25, 'expires_days' => 21, 'weight' => 15, 'multipliable' => false],
                ['key' => 'adv_site_slot', 'label' => '+1 Extra Site Slot', 'type' => 'site_slot', 'slots' => 1, 'weight' => 20, 'multipliable' => false],
                ['key' => 'adv_vps_days_7', 'label' => '+7 Free VPS Days', 'type' => 'vps_days', 'days' => 7, 'expires_days' => 30, 'weight' => 20, 'multipliable' => false],
            ],
            'legendary' => [
                ['key' => 'adv_bolts_1000', 'label' => '1,000 BOLTs', 'type' => 'bolts', 'amount' => 1000, 'weight' => 45, 'multipliable' => true],
                ['key' => 'adv_bolts_2500', 'label' => '2,500 BOLTs', 'type' => 'bolts', 'amount' => 2500, 'weight' => 25, 'multipliable' => true],
                ['key' => 'adv_vps_nano_pass', 'label' => 'Free VPS Nano Pass', 'type' => 'vps_nano_pass', 'bolt_value' => 1000, 'expires_days' => 45, 'weight' => 30, 'multipliable' => false],
            ],
            'mythic' => [
                ['key' => 'adv_bolts_8000', 'label' => '8,000 BOLTs JACKPOT', 'type' => 'bolts', 'amount' => 8000, 'weight' => 100, 'multipliable' => false],
            ],
        ],
    ],
];
