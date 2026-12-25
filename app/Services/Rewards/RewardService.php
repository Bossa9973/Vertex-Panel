<?php

namespace Convoy\Services\Rewards;

use Carbon\Carbon;
use Convoy\Models\AdventClaim;
use Convoy\Models\CreditTransaction;
use Convoy\Models\Server;
use Convoy\Models\User;
use Convoy\Models\UserBadge;
use Convoy\Models\UserRewardInventory;
use Convoy\Models\WheelSpin;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpException;

class RewardService
{
    /**
     * Resolve a user's live Discord boost tier while respecting the
     * booster_abuse_trackers blacklist and ignoring claimed-out discord_stats.boosts.
     */
    public function getBoosterContext(User $user): array
    {
        $discordId = $user->discord_id;
        $activeBoosts = 0;
        $isBlacklisted = false;
        $syncedAt = null;

        if ($discordId) {
            try {
                if (Schema::hasTable('discord_stats') && Schema::hasColumn('discord_stats', 'active_boosts')) {
                    $row = DB::table('discord_stats')
                        ->where('discord_id', $discordId)
                        ->first(['active_boosts', 'active_boosts_synced_at']);
                    if ($row) {
                        $activeBoosts = max(0, (int) ($row->active_boosts ?? 0));
                        $syncedAt = $row->active_boosts_synced_at;
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('[rewards] discord_stats lookup failed: ' . $e->getMessage());
            }

            try {
                if (Schema::hasTable('booster_abuse_trackers')) {
                    $isBlacklisted = (bool) DB::table('booster_abuse_trackers')
                        ->where('discord_id', $discordId)
                        ->where('is_booster_blacklisted', true)
                        ->exists();
                }
            } catch (\Throwable $e) {
                Log::warning('[rewards] booster_abuse_trackers lookup failed: ' . $e->getMessage());
            }
        }

        $effectiveBoosts = $isBlacklisted ? 0 : min(2, $activeBoosts);
        $tiers = config('rewards.booster_tiers');
        if (!is_array($tiers) || empty($tiers)) {
            $tiers = [
                0 => ['key' => 'standard', 'label' => 'STANDARD TIER', 'cooldown_hours' => 24, 'advent_multiplier' => 1.0],
                1 => ['key' => 'overdrive', 'label' => 'OVERDRIVE ENABLED', 'cooldown_hours' => 20, 'advent_multiplier' => 1.25],
                2 => ['key' => 'hypercharge', 'label' => 'HYPERCHARGE ENABLED', 'cooldown_hours' => 12, 'advent_multiplier' => 1.5],
            ];
        }
        $tier = $tiers[$effectiveBoosts] ?? $tiers[0];

        return [
            'discord_linked' => !empty($discordId),
            'active_boosts' => $activeBoosts,
            'effective_boosts' => $effectiveBoosts,
            'is_blacklisted' => $isBlacklisted,
            'synced_at' => $syncedAt,
            'tier_key' => $tier['key'],
            'tier_label' => $tier['label'],
            'cooldown_hours' => (int) $tier['cooldown_hours'],
            'advent_multiplier' => (float) $tier['advent_multiplier'],
        ];
    }

    /**
     * Pure CSPRNG weighted selection.
     * Accepts associative map [key => integerWeight] and returns winning key.
     */
    public function pickWeightedKey(array $weights): string
    {
        $total = 0;
        foreach ($weights as $w) {
            $total += max(0, (int) $w);
        }
        if ($total <= 0) {
            throw new \RuntimeException('Weighted table has zero total weight.');
        }

        $roll = random_int(1, $total);
        $cursor = 0;
        foreach ($weights as $key => $w) {
            $w = max(0, (int) $w);
            if ($w === 0) {
                continue;
            }
            $cursor += $w;
            if ($roll <= $cursor) {
                return (string) $key;
            }
        }

        return (string) array_key_last($weights);
    }

    /**
     * Pick a weighted entry from an array of item definitions using $weightField.
     */
    protected function pickWeightedEntry(array $entries, string $weightField = 'weight'): array
    {
        $map = [];
        foreach ($entries as $idx => $entry) {
            $map[(string) $idx] = (int) ($entry[$weightField] ?? 1);
        }
        $winnerIdx = (int) $this->pickWeightedKey($map);
        return $entries[$winnerIdx];
    }

    /**
     * Count available (unexpired, unredeemed) 2x Next Spin tokens.
     */
    public function getAvailableTwoXTokenCount(int $userId): int
    {
        if (!Schema::hasTable('user_reward_inventory')) {
            return 0;
        }
        return UserRewardInventory::query()
            ->where('user_id', $userId)
            ->where('item_type', 'two_x_token')
            ->where('status', 'available')
            ->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', Carbon::now('UTC'));
            })
            ->count();
    }

    /**
     * Compute when a user (and their linked Discord ID) can next spin the wheel.
     */
    public function getWheelCooldownState(User $user, array $boosterCtx): array
    {
        $now = Carbon::now('UTC');
        $cooldownHours = max(1, (int) ($boosterCtx['cooldown_hours'] ?? 24));

        $lastSpin = null;
        try {
            if (Schema::hasTable('wheel_spins')) {
                $lastSpin = WheelSpin::query()
                    ->where(function ($q) use ($user) {
                        $q->where('user_id', $user->id);
                        if (!empty($user->discord_id)) {
                            $q->orWhere('discord_id', $user->discord_id);
                        }
                    })
                    ->orderByDesc('spun_at')
                    ->first();
            }
        } catch (\Throwable $e) {
            Log::warning('[rewards] wheel_spins cooldown lookup failed: ' . $e->getMessage());
        }

        $spunAt = null;
        if ($lastSpin && $lastSpin->spun_at) {
            try {
                $spunAt = $lastSpin->spun_at instanceof \DateTimeInterface
                    ? Carbon::instance($lastSpin->spun_at)->utc()
                    : Carbon::parse((string) $lastSpin->spun_at)->utc();
            } catch (\Throwable $e) {
                $spunAt = null;
            }
        }

        if (!$lastSpin || !$spunAt) {
            return [
                'can_spin' => !empty($user->discord_id),
                'last_spin_at' => null,
                'next_spin_at' => $now->toIso8601String(),
                'seconds_remaining' => 0,
                'recharged' => false,
            ];
        }

        // If user redeemed a wheel_recharge AFTER their latest spin, cooldown is immediately cleared.
        $rechargedAfterSpin = false;
        try {
            if (Schema::hasTable('user_reward_inventory')) {
                $rechargedAfterSpin = UserRewardInventory::query()
                    ->where('user_id', $user->id)
                    ->where('item_type', 'wheel_recharge')
                    ->where('status', 'redeemed')
                    ->where('redeemed_at', '>', $spunAt)
                    ->exists();
            }
        } catch (\Throwable $e) {
            Log::warning('[rewards] wheel_recharge check failed: ' . $e->getMessage());
        }

        if ($rechargedAfterSpin) {
            return [
                'can_spin' => !empty($user->discord_id),
                'last_spin_at' => $spunAt->toIso8601String(),
                'next_spin_at' => $now->toIso8601String(),
                'seconds_remaining' => 0,
                'recharged' => true,
            ];
        }

        $nextSpinAt = $spunAt->copy()->addHours($cooldownHours);
        $secondsRemaining = (int) max(0, ceil($now->diffInSeconds($nextSpinAt, false)));

        return [
            'can_spin' => !empty($user->discord_id) && $secondsRemaining === 0,
            'last_spin_at' => $spunAt->toIso8601String(),
            'next_spin_at' => $secondsRemaining > 0 ? $nextSpinAt->toIso8601String() : $now->toIso8601String(),
            'seconds_remaining' => $secondsRemaining,
            'recharged' => false,
        ];
    }

    /**
     * Canonical 16-wedge fallback slice metadata if config/rewards.php is unavailable.
     */
    protected function defaultWheelSlices(): array
    {
        return [
            ['index' => 0, 'key' => 'bolts_8000', 'label' => '8,000', 'short_label' => '8K', 'type' => 'bolts', 'rarity' => 'mythic'],
            ['index' => 1, 'key' => 'bolts_25', 'label' => '25 BOLTs', 'short_label' => '25', 'type' => 'bolts', 'rarity' => 'common'],
            ['index' => 2, 'key' => 'two_x_token', 'label' => '2× Spin', 'short_label' => '2×', 'type' => 'two_x_token', 'rarity' => 'rare'],
            ['index' => 3, 'key' => 'bolts_150', 'label' => '150 BOLTs', 'short_label' => '150', 'type' => 'bolts', 'rarity' => 'uncommon'],
            ['index' => 4, 'key' => 'vps_voucher_15', 'label' => '-15% VPS', 'short_label' => '-15%', 'type' => 'vps_voucher', 'rarity' => 'epic'],
            ['index' => 5, 'key' => 'bolts_50', 'label' => '50 BOLTs', 'short_label' => '50', 'type' => 'bolts', 'rarity' => 'common'],
            ['index' => 6, 'key' => 'vps_nano_pass', 'label' => 'Free VPS Nano Pass', 'short_label' => 'NANO', 'type' => 'vps_nano_pass', 'rarity' => 'legendary'],
            ['index' => 7, 'key' => 'wheel_recharge', 'label' => 'Recharge', 'short_label' => 'RESET', 'type' => 'wheel_recharge', 'rarity' => 'rare'],
            ['index' => 8, 'key' => 'lucky_crate_small', 'label' => 'Crate', 'short_label' => '50-300', 'type' => 'lucky_crate', 'rarity' => 'uncommon'],
            ['index' => 9, 'key' => 'bolts_75', 'label' => '75 BOLTs', 'short_label' => '75', 'type' => 'bolts', 'rarity' => 'common'],
            ['index' => 10, 'key' => 'site_slot_1', 'label' => '+1 Extra Site Slot', 'short_label' => '+1 SLOT', 'type' => 'site_slot', 'rarity' => 'epic'],
            ['index' => 11, 'key' => 'bolts_250', 'label' => '250 BOLTs', 'short_label' => '250', 'type' => 'bolts', 'rarity' => 'uncommon'],
            ['index' => 12, 'key' => 'bolts_1000', 'label' => '1,000 BOLTs', 'short_label' => '1K', 'type' => 'bolts', 'rarity' => 'legendary'],
            ['index' => 13, 'key' => 'bolts_100', 'label' => '100 BOLTs', 'short_label' => '100', 'type' => 'bolts', 'rarity' => 'common'],
            ['index' => 14, 'key' => 'vps_voucher_20', 'label' => '-20% VPS Voucher', 'short_label' => '-20%', 'type' => 'vps_voucher', 'rarity' => 'epic'],
            ['index' => 15, 'key' => 'vps_days_3', 'label' => '+3 Days', 'short_label' => '+3D', 'type' => 'vps_days', 'rarity' => 'rare'],
        ];
    }

    /**
     * Load rewards wheel config resiliently even if config:cache is stale.
     */
    protected function resolveWheelConfig(): array
    {
        $wheel = config('rewards.wheel');
        if (is_array($wheel) && !empty($wheel['slices']) && is_array($wheel['slices'])) {
            return $wheel;
        }

        try {
            $cfgFile = config_path('rewards.php');
            if (is_file($cfgFile)) {
                $loaded = require $cfgFile;
                if (is_array($loaded) && isset($loaded['wheel']) && is_array($loaded['wheel'])) {
                    return $loaded['wheel'];
                }
            }
        } catch (\Throwable $e) {
            Log::warning('[rewards] fallback config/rewards.php load failed: ' . $e->getMessage());
        }

        return [
            'tier_weights_bps' => [
                'common' => 6500,
                'uncommon' => 2150,
                'rare' => 920,
                'epic' => 325,
                'legendary' => 100,
                'mythic' => 5,
            ],
            'slices' => $this->defaultWheelSlices(),
        ];
    }

    /**
     * Load advent_2027 config resiliently even if config:cache is stale.
     */
    protected function resolveAdventConfig(): array
    {
        $cfg = config('rewards.advent_2027');
        if (is_array($cfg) && !empty($cfg['event_key'])) {
            return $cfg;
        }

        try {
            $cfgFile = config_path('rewards.php');
            if (is_file($cfgFile)) {
                $loaded = require $cfgFile;
                if (is_array($loaded) && isset($loaded['advent_2027']) && is_array($loaded['advent_2027'])) {
                    return $loaded['advent_2027'];
                }
            }
        } catch (\Throwable $e) {
            Log::warning('[rewards] fallback config/rewards.php advent load failed: ' . $e->getMessage());
        }

        throw new HttpException(503, 'Event configuration is unavailable.');
    }

    /**
     * Guaranteed-valid wheel status payload used if an unexpected exception occurs
     * inside getWheelStatus(), ensuring the wheel UI stays online in production.
     */
    public function buildSafeFallbackWheelStatus(?User $user, ?string $debugError = null): array
    {
        $now = Carbon::now('UTC');
        $wheelCfg = $this->resolveWheelConfig();
        $rawSlices = is_array($wheelCfg['slices'] ?? null) && !empty($wheelCfg['slices'])
            ? $wheelCfg['slices']
            : $this->defaultWheelSlices();

        $slices = array_values(array_map(function ($s, $idx) {
            return [
                'index' => isset($s['index']) ? (int) $s['index'] : (int) $idx,
                'key' => (string) ($s['key'] ?? 'slice_' . $idx),
                'label' => (string) ($s['label'] ?? 'Prize'),
                'short_label' => (string) ($s['short_label'] ?? $s['label'] ?? '?'),
                'type' => (string) ($s['type'] ?? 'bolts'),
                'rarity' => (string) ($s['rarity'] ?? 'common'),
            ];
        }, $rawSlices, array_keys($rawSlices)));

        $discordLinked = $user ? !empty($user->discord_id) : false;
        $isAdmin = $user ? (bool) ($user->root_admin ?? false) : false;

        $payload = [
            'booster' => [
                'discord_linked' => $discordLinked,
                'active_boosts' => 0,
                'effective_boosts' => 0,
                'is_blacklisted' => false,
                'synced_at' => null,
                'tier_key' => 'standard',
                'tier_label' => 'STANDARD TIER',
                'cooldown_hours' => 24,
                'advent_multiplier' => 1.0,
            ],
            'cooldown' => [
                'can_spin' => $discordLinked,
                'last_spin_at' => null,
                'next_spin_at' => $now->toIso8601String(),
                'seconds_remaining' => 0,
                'recharged' => false,
            ],
            'two_x_tokens' => 0,
            'credits' => $user ? (float) ($user->credits ?? 0) : 0.0,
            'slices' => $slices,
            'odds_bps' => $wheelCfg['tier_weights_bps'] ?? [
                'common' => 6500,
                'uncommon' => 2150,
                'rare' => 920,
                'epic' => 325,
                'legendary' => 100,
                'mythic' => 5,
            ],
            'max_doublable_bolts' => (int) (config('rewards.max_doublable_bolts') ?: 1000),
            'mythic_bolts_cap' => (int) (config('rewards.mythic_bolts_cap') ?: 8000),
            'recent_wins' => [],
            'wheel_total_bolts_won' => 0.0,
            'wheel_items_won' => 0,
            'wheel_spins_count' => 0,
            'is_admin' => $isAdmin,
            'degraded' => true,
        ];

        if ($isAdmin && $debugError !== null) {
            $payload['debug_error'] = $debugError;
        }

        return $payload;
    }

    /**
     * Public status payload for the Daily Wheel tab.
     */
    public function getWheelStatus(User $user): array
    {
        try {
            $booster = $this->getBoosterContext($user);
        } catch (\Throwable $e) {
            Log::warning('[rewards] getBoosterContext failed in getWheelStatus: ' . $e->getMessage());
            $booster = [
                'discord_linked' => !empty($user->discord_id),
                'active_boosts' => 0,
                'effective_boosts' => 0,
                'is_blacklisted' => false,
                'synced_at' => null,
                'tier_key' => 'standard',
                'tier_label' => 'STANDARD TIER',
                'cooldown_hours' => 24,
                'advent_multiplier' => 1.0,
            ];
        }

        try {
            $cooldown = $this->getWheelCooldownState($user, $booster);
        } catch (\Throwable $e) {
            Log::warning('[rewards] getWheelCooldownState failed in getWheelStatus: ' . $e->getMessage());
            $now = Carbon::now('UTC');
            $cooldown = [
                'can_spin' => !empty($user->discord_id),
                'last_spin_at' => null,
                'next_spin_at' => $now->toIso8601String(),
                'seconds_remaining' => 0,
                'recharged' => false,
            ];
        }

        $wheelCfg = $this->resolveWheelConfig();
        $rawSlices = is_array($wheelCfg['slices'] ?? null) && !empty($wheelCfg['slices'])
            ? $wheelCfg['slices']
            : $this->defaultWheelSlices();

        $slices = array_values(array_map(function ($s, $idx) {
            return [
                'index' => isset($s['index']) ? (int) $s['index'] : (int) $idx,
                'key' => (string) ($s['key'] ?? 'slice_' . $idx),
                'label' => (string) ($s['label'] ?? 'Prize'),
                'short_label' => (string) ($s['short_label'] ?? $s['label'] ?? '?'),
                'type' => (string) ($s['type'] ?? 'bolts'),
                'rarity' => (string) ($s['rarity'] ?? 'common'),
            ];
        }, $rawSlices, array_keys($rawSlices)));

        $recentWins = [];
        try {
            if (Schema::hasTable('wheel_spins')) {
                $recentWins = WheelSpin::query()
                    ->with('user:id,name')
                    ->orderByDesc('spun_at')
                    ->limit(12)
                    ->get()
                    ->map(function (WheelSpin $spin) {
                        $name = $spin->user?->name ?? 'Vertex User';
                        $spunAtIso = null;
                        if ($spin->spun_at) {
                            try {
                                $spunAtIso = $spin->spun_at instanceof \DateTimeInterface
                                    ? Carbon::instance($spin->spun_at)->utc()->toIso8601String()
                                    : Carbon::parse((string) $spin->spun_at)->utc()->toIso8601String();
                            } catch (\Throwable $e) {
                                $spunAtIso = null;
                            }
                        }

                        return [
                            'id' => $spin->id,
                            'username' => $this->maskName($name),
                            'prize_label' => (string) ($spin->prize_label ?? 'Reward'),
                            'rarity' => (string) ($spin->rarity ?? 'common'),
                            'final_bolts' => (float) ($spin->final_bolts ?? 0),
                            'doubled' => (bool) ($spin->doubled_token_used ?? false),
                            'spun_at' => $spunAtIso,
                        ];
                    })
                    ->values()
                    ->all();
            }
        } catch (\Throwable $e) {
            Log::warning('[rewards] recent_wins query failed: ' . $e->getMessage());
            $recentWins = [];
        }

        $twoXTokens = 0;
        try {
            $twoXTokens = $this->getAvailableTwoXTokenCount($user->id);
        } catch (\Throwable $e) {
            Log::warning('[rewards] two_x_tokens lookup failed: ' . $e->getMessage());
        }

        $wheelTotals = $this->getUserWheelTotals($user->id);

        return [
            'booster' => $booster,
            'cooldown' => $cooldown,
            'two_x_tokens' => $twoXTokens,
            'credits' => (float) ($user->credits ?? 0),
            'slices' => $slices,
            'odds_bps' => $wheelCfg['tier_weights_bps'] ?? [],
            'max_doublable_bolts' => (int) (config('rewards.max_doublable_bolts') ?: 1000),
            'mythic_bolts_cap' => (int) (config('rewards.mythic_bolts_cap') ?: 8000),
            'recent_wins' => $recentWins,
            'wheel_total_bolts_won' => $wheelTotals['wheel_total_bolts_won'],
            'wheel_items_won' => $wheelTotals['wheel_items_won'],
            'wheel_spins_count' => $wheelTotals['wheel_spins_count'],
            'is_admin' => (bool) ($user->root_admin ?? false),
        ];
    }

    /**
     * Roll a wheel prize from config('rewards.wheel') without mutating state.
     */
    public function rollWheelPrize(?string $forcedRarity = null): array
    {
        $wheelCfg = $this->resolveWheelConfig();
        $rarity = $forcedRarity && isset($wheelCfg['tier_weights_bps'][$forcedRarity])
            ? $forcedRarity
            : $this->pickWeightedKey($wheelCfg['tier_weights_bps']);

        $candidates = [];
        foreach ($wheelCfg['slices'] as $slice) {
            if ($slice['rarity'] === $rarity && (int) ($slice['weight_in_tier'] ?? 0) > 0) {
                $candidates[] = array_merge($slice, ['slice_index' => $slice['index']]);
            }
        }
        foreach (($wheelCfg['tier_extras'][$rarity] ?? []) as $extra) {
            if ((int) ($extra['weight_in_tier'] ?? 0) > 0) {
                $candidates[] = $extra;
            }
        }

        $chosen = $this->pickWeightedEntry($candidates, 'weight_in_tier');
        $baseBolts = 0.0;
        $label = $chosen['label'];

        if ($chosen['type'] === 'bolts') {
            $baseBolts = (float) ($chosen['amount'] ?? 0);
        } elseif ($chosen['type'] === 'lucky_crate') {
            $baseBolts = (float) random_int((int) $chosen['min_bolts'], (int) $chosen['max_bolts']);
            $label = 'Lucky Crate (' . number_format($baseBolts) . ' BOLTs)';
        }

        return [
            'key' => $chosen['key'],
            'label' => $label,
            'type' => $chosen['type'],
            'rarity' => $rarity,
            'slice_index' => (int) ($chosen['slice_index'] ?? $chosen['index'] ?? 0),
            'base_bolts' => $baseBolts,
            'doublable' => (bool) ($chosen['doublable'] ?? false),
            'raw' => $chosen,
        ];
    }

    /**
     * Execute an atomic Daily Wheel spin.
     */
    public function spinWheel(User $user, ?string $ipHash = null): array
    {
        if (empty($user->discord_id)) {
            throw new HttpException(403, 'You must link your Discord account before spinning the Daily Wheel.');
        }

        $result = DB::transaction(function () use ($user, $ipHash) {
            /** @var User $lockedUser */
            $lockedUser = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $booster = $this->getBoosterContext($lockedUser);
            $cooldown = $this->getWheelCooldownState($lockedUser, $booster);

            if (!$cooldown['can_spin']) {
                throw new HttpException(429, 'Your Daily Wheel is still on cooldown. Come back when the timer reaches 00:00:00.');
            }

            $prize = $this->rollWheelPrize();
            $now = Carbon::now('UTC');
            $maxDoublable = (int) config('rewards.max_doublable_bolts', 1000);
            $mythicCap = (int) config('rewards.mythic_bolts_cap', 8000);

            // Check for an available 2x Next Spin token
            $token = UserRewardInventory::query()
                ->where('user_id', $lockedUser->id)
                ->where('item_type', 'two_x_token')
                ->where('status', 'available')
                ->where(function ($q) use ($now) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', $now);
                })
                ->orderBy('created_at', 'asc')
                ->lockForUpdate()
                ->first();

            $doubledUsed = false;
            $doubledSaved = false;
            $multiplier = 1.0;
            $finalBolts = $prize['base_bolts'];
            $tokenNotice = null;

            if ($token) {
                $isEligibleForDouble = $prize['doublable']
                    && in_array($prize['type'], ['bolts', 'lucky_crate'], true)
                    && $prize['base_bolts'] > 0
                    && $prize['base_bolts'] <= $maxDoublable
                    && ($prize['base_bolts'] * 2) < $mythicCap;

                if ($isEligibleForDouble) {
                    $doubledUsed = true;
                    $multiplier = 2.0;
                    $finalBolts = $prize['base_bolts'] * 2.0;
                    $token->status = 'redeemed';
                    $token->redeemed_at = $now;
                    $token->metadata = array_merge($token->metadata ?? [], [
                        'applied_to_prize' => $prize['key'],
                        'base_bolts' => $prize['base_bolts'],
                        'final_bolts' => $finalBolts,
                    ]);
                    $token->save();
                } else {
                    // Anti-overflow: preserve token for next eligible BOLT reward!
                    $doubledSaved = true;
                    $tokenNotice = $prize['rarity'] === 'mythic' || $prize['base_bolts'] >= $mythicCap
                        ? '2× Token Saved! Capped Mythic Jackpot cannot be doubled — your 2× boost stays active for your next eligible BOLT win.'
                        : '2× Token Saved! Item drops are not doubled — your 2× boost stays active for your next eligible BOLT win.';
                }
            }

            $delivery = $this->applyPrizeDelivery($lockedUser, $prize, $finalBolts, 'wheel', $now);
            $displayLabel = $doubledUsed
                ? $prize['label'] . ' (2× → ' . number_format($finalBolts) . ' BOLTs)'
                : $prize['label'];

            $spin = WheelSpin::create([
                'user_id' => $lockedUser->id,
                'discord_id' => $lockedUser->discord_id,
                'ip_hash' => $ipHash,
                'prize_key' => $prize['key'],
                'prize_label' => $displayLabel,
                'prize_type' => $prize['type'],
                'rarity' => $prize['rarity'],
                'slice_index' => $prize['slice_index'],
                'base_bolts' => $prize['base_bolts'],
                'multiplier_applied' => $multiplier,
                'final_bolts' => $finalBolts,
                'doubled_token_used' => $doubledUsed,
                'doubled_token_saved' => $doubledSaved,
                'metadata' => [
                    'delivery' => $delivery,
                    'token_notice' => $tokenNotice,
                ],
                'spun_at' => $now,
            ]);

            $lockedUser->refresh();
            $nextCooldown = $this->getWheelCooldownState($lockedUser, $booster);

            return [
                'spin_id' => $spin->id,
                'slice_index' => $prize['slice_index'],
                'prize_key' => $prize['key'],
                'prize_label' => $prize['label'],
                'display_label' => $displayLabel,
                'prize_type' => $prize['type'],
                'rarity' => $prize['rarity'],
                'base_bolts' => (float) $prize['base_bolts'],
                'multiplier_applied' => $multiplier,
                'final_bolts' => (float) $finalBolts,
                'doubled_token_used' => $doubledUsed,
                'doubled_token_saved' => $doubledSaved,
                'token_notice' => $tokenNotice,
                'delivery' => $delivery,
                'new_balance' => (float) $lockedUser->credits,
                'two_x_tokens_remaining' => $this->getAvailableTwoXTokenCount($lockedUser->id),
                'cooldown' => $nextCooldown,
                'booster' => $booster,
            ];
        });

        if (in_array($result['rarity'], ['legendary', 'mythic'], true)) {
            $this->sendDiscordJackpotAlert(
                'Daily Wheel',
                $user,
                $result['display_label'],
                $result['rarity'],
                $result['final_bolts']
            );
        }

        return $result;
    }

    /**
     * Expose configured total_days and peak_day for request validation.
     *
     * @return array{total_days: int, peak_day: int}
     */
    public function getAdventBounds(): array
    {
        $cfg = $this->resolveAdventConfig();
        $totalDays = max(1, (int) ($cfg['total_days'] ?? 7));
        $peakDay = min($totalDays, max(1, (int) ($cfg['peak_day'] ?? $totalDays)));

        return [
            'total_days' => $totalDays,
            'peak_day' => $peakDay,
        ];
    }

    /**
     * Determine which odds profile applies to a given advent day.
     */
    public function getAdventProfileForDay(int $dayNumber): array
    {
        $cfg = $this->resolveAdventConfig();
        if ($dayNumber === (int) $cfg['peak_day']) {
            $key = 'peak';
        } elseif (in_array($dayNumber, $cfg['surge_days'], true)) {
            $key = 'surge';
        } else {
            $key = 'standard';
        }

        return array_merge(['profile_key' => $key], $cfg['odds_profiles'][$key]);
    }

    /**
     * Full public state for the Countdown to 2027 event page.
     */
    public function getAdventStatus(User $user): array
    {
        $cfg = $this->resolveAdventConfig();
        $eventKey = $cfg['event_key'];
        $startAt = Carbon::parse($cfg['start_at'])->utc();
        $endAt = Carbon::parse($cfg['end_at'])->utc();
        $recoveryEndAt = Carbon::parse($cfg['recovery_end_at'])->utc();
        $now = Carbon::now('UTC');
        $totalDays = (int) $cfg['total_days'];

        $booster = $this->getBoosterContext($user);

        $claims = AdventClaim::query()
            ->where('event_key', $eventKey)
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id);
                if (!empty($user->discord_id)) {
                    $q->orWhere('discord_id', $user->discord_id);
                }
            })
            ->get()
            ->keyBy('day_number');

        $recoveriesUsed = $claims->where('is_recovery', true)->count();
        $maxRecoveries = (int) $cfg['max_recoveries_2_boosts'];
        $canUseRecovery = $booster['effective_boosts'] >= 2
            && $recoveriesUsed < $maxRecoveries
            && $now->lessThanOrEqualTo($recoveryEndAt);

        $days = [];
        $totalBoltsWon = 0.0;
        $itemsWon = 0;
        $nextUnlockAt = null;

        for ($day = 1; $day <= $totalDays; $day++) {
            $unlockAt = $startAt->copy()->addDays($day - 1);
            $dayCloseAt = $unlockAt->copy()->endOfDay();
            $profile = $this->getAdventProfileForDay($day);
            /** @var AdventClaim|null $claim */
            $claim = $claims->get($day);

            if ($claim) {
                $state = 'opened';
                $totalBoltsWon += (float) $claim->final_bolts;
                if (!in_array((string) $claim->prize_type, ['bolts', 'lucky_crate'], true)) {
                    $itemsWon++;
                }
            } elseif ($now->lessThan($unlockAt)) {
                $state = 'locked';
                if ($nextUnlockAt === null) {
                    $nextUnlockAt = $unlockAt->toIso8601String();
                }
            } elseif ($now->betweenIncluded($unlockAt, $dayCloseAt)) {
                $state = !empty($user->discord_id) ? 'available' : 'requires_discord';
            } else {
                // Past day unopened
                $state = $canUseRecovery ? 'recoverable' : 'missed';
            }

            $days[] = [
                'day' => $day,
                'date_utc' => $unlockAt->toDateString(),
                'unlock_at' => $unlockAt->toIso8601String(),
                'state' => $state,
                'odds_profile' => $profile['profile_key'],
                'odds_label' => $profile['label'],
                'is_surge' => in_array($day, $cfg['surge_days'], true),
                'is_peak' => $day === (int) $cfg['peak_day'],
                'has_badge_bonus' => $day === (int) $cfg['peak_day'] && !empty($cfg['peak_day_badge_guaranteed']),
                'claim' => $claim ? [
                    'prize_label' => $claim->prize_label,
                    'prize_type' => $claim->prize_type,
                    'rarity' => $claim->rarity,
                    'base_bolts' => (float) $claim->base_bolts,
                    'booster_multiplier' => (float) $claim->booster_multiplier,
                    'final_bolts' => (float) $claim->final_bolts,
                    'is_recovery' => (bool) $claim->is_recovery,
                    'claimed_at' => $claim->claimed_at?->toIso8601String(),
                ] : null,
            ];
        }

        return [
            'event_key' => $eventKey,
            'title' => $cfg['title'],
            'server_time_utc' => $now->toIso8601String(),
            'start_at' => $startAt->toIso8601String(),
            'end_at' => $endAt->toIso8601String(),
            'recovery_end_at' => $recoveryEndAt->toIso8601String(),
            'countdown_target' => '2027-01-01T00:00:00Z',
            'next_unlock_at' => $nextUnlockAt,
            'opened_count' => $claims->count(),
            'total_days' => $totalDays,
            'total_bolts_won' => (float) $totalBoltsWon,
            'items_won' => (int) $itemsWon,
            'recoveries_used' => $recoveriesUsed,
            'max_recoveries' => $maxRecoveries,
            'can_use_recovery' => $canUseRecovery,
            'surge_days' => array_values(array_map('intval', $cfg['surge_days'] ?? [])),
            'peak_day' => (int) ($cfg['peak_day'] ?? $totalDays),
            'peak_day_badge_guaranteed' => (bool) ($cfg['peak_day_badge_guaranteed'] ?? false),
            'booster' => $booster,
            'odds_profiles' => $cfg['odds_profiles'],
            'loot_pool' => $cfg['loot_pool'],
            'days' => $days,
            'is_admin' => (bool) ($user->root_admin ?? false),
        ];
    }

    /**
     * Roll an Advent Calendar prize (pure weighted math, no guaranteed floor).
     */
    public function rollAdventPrize(int $dayNumber, ?string $forcedRarity = null): array
    {
        $cfg = $this->resolveAdventConfig();
        $profile = $this->getAdventProfileForDay($dayNumber);
        $rarity = $forcedRarity && isset($profile['weights_bps'][$forcedRarity])
            ? $forcedRarity
            : $this->pickWeightedKey($profile['weights_bps']);

        $pool = $cfg['loot_pool'][$rarity] ?? $cfg['loot_pool']['common'];
        $chosen = $this->pickWeightedEntry($pool, 'weight');

        $baseBolts = 0.0;
        $label = $chosen['label'];
        if ($chosen['type'] === 'bolts') {
            $baseBolts = (float) $chosen['amount'];
        } elseif ($chosen['type'] === 'lucky_crate') {
            $baseBolts = (float) random_int((int) $chosen['min_bolts'], (int) $chosen['max_bolts']);
            $label = 'Lucky Crate (' . number_format($baseBolts) . ' BOLTs)';
        }

        return [
            'key' => $chosen['key'],
            'label' => $label,
            'type' => $chosen['type'],
            'rarity' => $rarity,
            'base_bolts' => $baseBolts,
            'multipliable' => (bool) ($chosen['multipliable'] ?? false),
            'raw' => $chosen,
            'profile' => $profile['profile_key'],
        ];
    }

    /**
     * Open a day's vault in the Countdown to 2027 calendar (or use 2-boost single recovery).
     */
    public function openAdventDay(User $user, int $dayNumber, ?string $ipHash = null): array
    {
        $cfg = $this->resolveAdventConfig();
        $totalDays = (int) $cfg['total_days'];
        if ($dayNumber < 1 || $dayNumber > $totalDays) {
            throw new HttpException(422, 'Invalid event day.');
        }

        if (empty($user->discord_id)) {
            throw new HttpException(403, 'You must link your Discord account before opening event vaults.');
        }

        $result = DB::transaction(function () use ($user, $dayNumber, $ipHash, $cfg) {
            /** @var User $lockedUser */
            $lockedUser = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $eventKey = $cfg['event_key'];
            $now = Carbon::now('UTC');
            $startAt = Carbon::parse($cfg['start_at'])->utc();
            $recoveryEndAt = Carbon::parse($cfg['recovery_end_at'])->utc();
            $unlockAt = $startAt->copy()->addDays($dayNumber - 1);
            $dayCloseAt = $unlockAt->copy()->endOfDay();

            $existing = AdventClaim::query()
                ->where('event_key', $eventKey)
                ->where('day_number', $dayNumber)
                ->where(function ($q) use ($lockedUser) {
                    $q->where('user_id', $lockedUser->id)->orWhere('discord_id', $lockedUser->discord_id);
                })
                ->lockForUpdate()
                ->first();

            if ($existing) {
                throw new HttpException(409, 'This vault has already been opened.');
            }

            if ($now->lessThan($unlockAt)) {
                throw new HttpException(403, "Day {$dayNumber} is still locked until {$unlockAt->toDayDateTimeString()} UTC.");
            }

            $booster = $this->getBoosterContext($lockedUser);
            $isRecovery = false;

            if ($now->greaterThan($dayCloseAt)) {
                // Past day — only 2+ active boosts can recover 1 missed day before recovery_end_at
                if ($now->greaterThan($recoveryEndAt)) {
                    throw new HttpException(403, 'The recovery window for this event has closed.');
                }
                if ($booster['effective_boosts'] < 2) {
                    throw new HttpException(403, 'This day was missed. You need 2 active Discord boosts (HYPERCHARGE) to recover 1 missed day.');
                }
                $recoveriesUsed = AdventClaim::query()
                    ->where('event_key', $eventKey)
                    ->where('is_recovery', true)
                    ->where(function ($q) use ($lockedUser) {
                        $q->where('user_id', $lockedUser->id)->orWhere('discord_id', $lockedUser->discord_id);
                    })
                    ->count();
                if ($recoveriesUsed >= (int) $cfg['max_recoveries_2_boosts']) {
                    throw new HttpException(403, 'You have already used your 1 missed-day recovery for this event.');
                }
                $isRecovery = true;
            }

            $prize = $this->rollAdventPrize($dayNumber);
            $mythicCap = (int) config('rewards.mythic_bolts_cap', 8000);
            $multiplier = 1.0;
            $finalBolts = $prize['base_bolts'];
            $capNotice = null;

            if ($prize['multipliable'] && $prize['base_bolts'] > 0 && $booster['advent_multiplier'] > 1.0) {
                $boosted = round($prize['base_bolts'] * $booster['advent_multiplier'], 2);
                if ($boosted > $mythicCap) {
                    $finalBolts = (float) $mythicCap;
                    $capNotice = 'Booster multiplier capped at 8,000 BOLTs maximum.';
                } else {
                    $multiplier = $booster['advent_multiplier'];
                    $finalBolts = $boosted;
                }
            } elseif ($prize['rarity'] === 'mythic' && $booster['advent_multiplier'] > 1.0) {
                $capNotice = 'Mythic 8,000 BOLTs jackpot is already at maximum economy cap (no extra multiplier applied).';
            }

            $delivery = $this->applyPrizeDelivery($lockedUser, $prize, $finalBolts, 'advent_2027', $now);

            // Peak day commemorative badge bonus (toggleable via config/rewards.php)
            $badgeAwarded = null;
            if ($dayNumber === (int) $cfg['peak_day'] && !empty($cfg['peak_day_badge_guaranteed'])) {
                $badge = UserBadge::firstOrCreate(
                    ['user_id' => $lockedUser->id, 'badge_key' => '2027_pioneer'],
                    [
                        'label' => '2027 Pioneer',
                        'rarity' => 'legendary',
                        'source' => 'advent_2027',
                        'awarded_at' => $now,
                    ]
                );
                $badgeAwarded = [
                    'badge_key' => $badge->badge_key,
                    'label' => $badge->label,
                    'rarity' => $badge->rarity,
                ];
            }

            $bonusBolts = max(0.0, $finalBolts - $prize['base_bolts']);
            $claim = AdventClaim::create([
                'user_id' => $lockedUser->id,
                'discord_id' => $lockedUser->discord_id,
                'event_key' => $eventKey,
                'day_number' => $dayNumber,
                'is_recovery' => $isRecovery,
                'prize_key' => $prize['key'],
                'prize_label' => $prize['label'],
                'prize_type' => $prize['type'],
                'rarity' => $prize['rarity'],
                'base_bolts' => $prize['base_bolts'],
                'booster_multiplier' => $multiplier,
                'final_bolts' => $finalBolts,
                'ip_hash' => $ipHash,
                'metadata' => [
                    'delivery' => $delivery,
                    'bonus_bolts' => $bonusBolts,
                    'cap_notice' => $capNotice,
                    'badge_awarded' => $badgeAwarded,
                    'profile' => $prize['profile'],
                ],
                'claimed_at' => $now,
            ]);

            $lockedUser->refresh();

            return [
                'claim_id' => $claim->id,
                'day_number' => $dayNumber,
                'is_recovery' => $isRecovery,
                'prize_key' => $prize['key'],
                'prize_label' => $prize['label'],
                'prize_type' => $prize['type'],
                'rarity' => $prize['rarity'],
                'base_bolts' => (float) $prize['base_bolts'],
                'bonus_bolts' => (float) $bonusBolts,
                'booster_multiplier' => $multiplier,
                'final_bolts' => (float) $finalBolts,
                'cap_notice' => $capNotice,
                'badge_awarded' => $badgeAwarded,
                'delivery' => $delivery,
                'new_balance' => (float) $lockedUser->credits,
                'booster' => $booster,
            ];
        });

        if (in_array($result['rarity'], ['legendary', 'mythic'], true)) {
            $eventTitle = (string) ($cfg['title'] ?? 'Countdown to 2027');
            $this->sendDiscordJackpotAlert(
                "{$eventTitle} (Day {$dayNumber})",
                $user,
                $result['prize_label'],
                $result['rarity'],
                $result['final_bolts']
            );
        }

        return $result;
    }

    /**
     * Persist prize outcome (instant wallet credit, site slot, or Loot Bag item).
     */
    protected function applyPrizeDelivery(
        User $user,
        array $prize,
        float $finalBolts,
        string $source,
        Carbon $now
    ): array {
        $type = $prize['type'];
        $raw = $prize['raw'] ?? [];

        if (in_array($type, ['bolts', 'lucky_crate'], true) && $finalBolts > 0) {
            $user->increment('credits', $finalBolts);
            $sourceTitle = $source === 'wheel'
                ? 'Daily Wheel'
                : (string) ($this->resolveAdventConfig()['title'] ?? 'Countdown to 2027');
            CreditTransaction::create([
                'user_id' => $user->id,
                'amount' => $finalBolts,
                'type' => 'reward_' . $source,
                'description' => $sourceTitle . ': ' . $prize['label'],
                'reference_id' => strtoupper($source) . '-' . Str::random(8),
            ]);
            return ['mode' => 'instant_bolts', 'amount' => $finalBolts];
        }

        if ($type === 'site_slot') {
            $slots = max(1, (int) ($raw['slots'] ?? 1));
            $user->increment('extra_site_slots', $slots);
            return ['mode' => 'instant_site_slot', 'slots' => $slots];
        }

        // Consumables & vouchers go into Loot Bag (user_reward_inventory)
        $expiresDays = isset($raw['expires_days']) ? (int) $raw['expires_days'] : 30;
        $value = [];
        if ($type === 'vps_days') {
            $value = ['days' => (int) ($raw['days'] ?? 3)];
        } elseif ($type === 'vps_voucher') {
            $value = [
                'percent' => (int) ($raw['percent'] ?? 15),
                'code' => 'VTX-' . strtoupper(Str::random(6)),
            ];
        } elseif ($type === 'vps_nano_pass') {
            $value = ['bolt_value' => (float) ($raw['bolt_value'] ?? 1000)];
        }

        $item = UserRewardInventory::create([
            'user_id' => $user->id,
            'source' => $source,
            'item_type' => $type,
            'label' => $prize['label'],
            'rarity' => $prize['rarity'],
            'value' => $value,
            'status' => 'available',
            'expires_at' => $now->copy()->addDays($expiresDays),
            'metadata' => ['prize_key' => $prize['key']],
        ]);

        return [
            'mode' => 'inventory',
            'inventory_id' => $item->id,
            'voucher_code' => $value['code'] ?? null,
            'discount_percent' => $value['percent'] ?? null,
            'days' => $value['days'] ?? null,
            'bolt_value' => $value['bolt_value'] ?? null,
            'expires_days' => $expiresDays,
        ];
    }

    /**
     * Fetch user's Loot Bag items, earned badges, and owned servers for +VPS Days redemption.
     */
    public function getInventory(User $user): array
    {
        $now = Carbon::now('UTC');
        // Mark expired available items lazily
        UserRewardInventory::query()
            ->where('user_id', $user->id)
            ->where('status', 'available')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', $now)
            ->update(['status' => 'expired']);

        $items = UserRewardInventory::query()
            ->where('user_id', $user->id)
            ->orderByRaw("CASE status WHEN 'available' THEN 0 WHEN 'redeemed' THEN 1 ELSE 2 END")
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (UserRewardInventory $i) => [
                'id' => $i->id,
                'source' => $i->source,
                'item_type' => $i->item_type,
                'label' => $i->label,
                'rarity' => $i->rarity,
                'value' => $i->value ?? [],
                'status' => $i->status,
                'expires_at' => $i->expires_at?->toIso8601String(),
                'redeemed_at' => $i->redeemed_at?->toIso8601String(),
                'created_at' => $i->created_at?->toIso8601String(),
            ]);

        $badges = UserBadge::query()
            ->where('user_id', $user->id)
            ->orderByDesc('awarded_at')
            ->get()
            ->map(fn (UserBadge $b) => [
                'badge_key' => $b->badge_key,
                'label' => $b->label,
                'rarity' => $b->rarity,
                'source' => $b->source,
                'awarded_at' => $b->awarded_at?->toIso8601String(),
            ]);

        $servers = Server::query()
            ->where('user_id', $user->id)
            ->get(['id', 'name', 'uuid', 'expires_at', 'status'])
            ->map(fn (Server $s) => [
                'id' => $s->id,
                'name' => $s->name,
                'uuid' => $s->uuid,
                'status' => $s->status,
                'expires_at' => $s->expires_at ? Carbon::parse($s->expires_at)->toIso8601String() : null,
            ]);

        return [
            'items' => $items,
            'badges' => $badges,
            'servers' => $servers,
            'two_x_tokens' => $this->getAvailableTwoXTokenCount($user->id),
        ];
    }

    /**
     * Redeem an inventory item atomically.
     */
    public function redeemInventoryItem(User $user, int $inventoryId, ?int $serverId = null): array
    {
        return DB::transaction(function () use ($user, $inventoryId, $serverId) {
            /** @var UserRewardInventory $item */
            $item = UserRewardInventory::query()
                ->where('id', $inventoryId)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (!$item) {
                throw new HttpException(404, 'Reward item not found.');
            }
            if ($item->status !== 'available') {
                throw new HttpException(409, 'This item has already been redeemed or expired.');
            }
            $now = Carbon::now('UTC');
            if ($item->expires_at && $item->expires_at->lessThanOrEqualTo($now)) {
                $item->update(['status' => 'expired']);
                throw new HttpException(410, 'This item has expired.');
            }

            /** @var User $lockedUser */
            $lockedUser = User::query()->whereKey($user->id)->lockForUpdate()->firstOrFail();
            $message = 'Item activated!';

            if ($item->item_type === 'wheel_recharge') {
                $item->status = 'redeemed';
                $item->redeemed_at = $now;
                $item->save();
                $message = 'Wheel Recharge activated! Your Daily Wheel cooldown has been reset — spin now!';
            } elseif ($item->item_type === 'vps_days') {
                if (!$serverId) {
                    throw new HttpException(422, 'Please select a server to apply your free VPS days.');
                }
                /** @var Server|null $server */
                $server = Server::query()
                    ->where('id', $serverId)
                    ->where('user_id', $lockedUser->id)
                    ->lockForUpdate()
                    ->first();
                if (!$server) {
                    throw new HttpException(404, 'Selected server was not found on your account.');
                }
                $days = max(1, (int) ($item->value['days'] ?? 3));
                $base = $server->expires_at && Carbon::parse($server->expires_at)->isFuture()
                    ? Carbon::parse($server->expires_at)
                    : $now->copy();
                $server->expires_at = $base->addDays($days);
                if ($server->activity_expires_at) {
                    $actBase = Carbon::parse($server->activity_expires_at)->isFuture()
                        ? Carbon::parse($server->activity_expires_at)
                        : $now->copy();
                    $server->activity_expires_at = $actBase->addDays($days);
                }
                $server->save();

                $item->status = 'redeemed';
                $item->redeemed_at = $now;
                $item->metadata = array_merge($item->metadata ?? [], ['server_id' => $server->id, 'server_name' => $server->name]);
                $item->save();
                $message = "Added +{$days} days to '{$server->name}'!";
            } elseif ($item->item_type === 'vps_nano_pass') {
                throw new HttpException(
                    422,
                    'Free VPS Nano Passes cannot be converted to BOLTs. Tear your pass ticket to launch a free VPS Nano server directly.'
                );
            } elseif ($item->item_type === 'two_x_token') {
                $message = 'Your 2× Next Spin Token automatically triggers on your next eligible BOLT spin (and stays saved on capped/item drops!).';
            } elseif ($item->item_type === 'vps_voucher') {
                $code = $item->value['code'] ?? 'VTX-VOUCHER';
                $message = "Voucher ready! Use code {$code} at checkout or share it with support when deploying/upgrading.";
            } else {
                $item->status = 'redeemed';
                $item->redeemed_at = $now;
                $item->save();
            }

            $lockedUser->refresh();

            return [
                'message' => $message,
                'item_id' => $item->id,
                'status' => $item->status,
                'new_balance' => (float) $lockedUser->credits,
            ];
        });
    }

    /**
     * Read-only Admin Preview simulator — NEVER touches DB, credits, or cooldowns.
     */
    public function buildPreviewResult(string $mode, string $rarity, ?int $dayNumber = null, ?string $prizeType = null): array
    {
        $adventCfg = $mode === 'advent' ? $this->resolveAdventConfig() : null;
        $peakDay = $adventCfg ? (int) ($adventCfg['peak_day'] ?? $adventCfg['total_days'] ?? 7) : 7;
        $resolvedDay = $dayNumber ?? $peakDay;
        $awardPreviewBadge = $adventCfg
            && $resolvedDay === $peakDay
            && !empty($adventCfg['peak_day_badge_guaranteed']);
        $rarity = strtolower($rarity);
        $validRarities = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
        $forcedRarity = in_array($rarity, $validRarities, true) ? $rarity : null;

        // Optional explicit component-type preview override for Admin Test Mode
        if ($prizeType && in_array($prizeType, ['bolts', 'vps_voucher', 'wheel_recharge', 'vps_nano_pass', 'vps_days'], true)) {
            $wheelCfg = $this->resolveWheelConfig();
            $findSliceIndex = function (string $key, int $fallback = 0) use ($wheelCfg): int {
                foreach (($wheelCfg['slices'] ?? []) as $s) {
                    if (($s['key'] ?? '') === $key) {
                        return (int) ($s['index'] ?? $fallback);
                    }
                }
                return $fallback;
            };

            $mockDelivery = ['kind' => 'inventory', 'inventory_id' => null];
            $mockLabel = '250 BOLTs';
            $mockRarity = $forcedRarity ?: 'epic';
            $mockBolts = 0.0;
            $mockSlice = 0;
            $mockKey = 'preview_' . $prizeType;

            if ($prizeType === 'bolts') {
                $mockRarity = $forcedRarity ?: 'mythic';
                $mockBolts = $mockRarity === 'mythic' ? 8000.0 : ($mockRarity === 'legendary' ? 1000.0 : 250.0);
                $mockLabel = number_format($mockBolts) . ' BOLTs';
                $mockDelivery = ['kind' => 'bolts', 'amount' => $mockBolts];
                $mockKey = $mockRarity === 'mythic' ? 'bolts_8000' : ($mockRarity === 'legendary' ? 'bolts_1000' : 'bolts_250');
                $mockSlice = $findSliceIndex($mockKey, 0);
            } elseif ($prizeType === 'vps_voucher') {
                $pct = $mode === 'wheel'
                    ? 15
                    : ($mockRarity === 'legendary' || $mockRarity === 'mythic' ? 25 : ($mockRarity === 'epic' ? 20 : 15));
                $mockLabel = "-{$pct}% VPS Discount Voucher";
                $mockDelivery = [
                    'kind' => 'inventory',
                    'inventory_id' => null,
                    'voucher_code' => 'VTX-PREVIEW-' . strtoupper(Str::random(4)),
                    'discount_percent' => $pct,
                    'expires_days' => $pct >= 25 ? 21 : 14,
                ];
                $mockKey = $pct === 20 ? 'vps_voucher_20' : 'vps_voucher_15';
                $mockSlice = $findSliceIndex($mockKey, 4);
            } elseif ($prizeType === 'wheel_recharge') {
                $mockRarity = $forcedRarity ?: 'rare';
                $mockLabel = 'Wheel Recharge Token';
                $mockDelivery = ['kind' => 'inventory', 'inventory_id' => null, 'expires_days' => 14];
                $mockKey = 'wheel_recharge';
                $mockSlice = $findSliceIndex($mockKey, 7);
            } elseif ($prizeType === 'vps_nano_pass') {
                $mockRarity = $forcedRarity ?: 'legendary';
                $mockLabel = 'Free VPS Nano Pass (1 Month)';
                $mockDelivery = ['kind' => 'inventory', 'inventory_id' => null, 'bolt_value' => 1000, 'expires_days' => 30];
                $mockKey = 'vps_nano_pass';
                $mockSlice = $findSliceIndex($mockKey, 6);
            } elseif ($prizeType === 'vps_days') {
                $mockRarity = $forcedRarity ?: 'epic';
                $days = in_array($mockRarity, ['epic', 'legendary', 'mythic'], true) ? 7 : 3;
                $mockLabel = "+{$days} Free VPS Days";
                $mockDelivery = ['kind' => 'inventory', 'inventory_id' => null, 'days' => $days, 'expires_days' => 30];
                $mockKey = 'vps_days_3';
                $mockSlice = $findSliceIndex($mockKey, 15);
            }

            if ($mode === 'advent') {
                return [
                    'preview' => true,
                    'mode' => 'advent',
                    'day_number' => $resolvedDay,
                    'is_recovery' => false,
                    'prize_key' => $mockKey,
                    'prize_label' => $mockLabel,
                    'prize_type' => $prizeType,
                    'rarity' => $mockRarity,
                    'base_bolts' => $mockBolts,
                    'bonus_bolts' => 0.0,
                    'booster_multiplier' => 1.0,
                    'final_bolts' => $mockBolts,
                    'delivery' => $mockDelivery,
                    'cap_notice' => $mockRarity === 'mythic' ? 'PREVIEW: Mythic 8,000 BOLTs jackpot is cap-protected (no multiplier overflow).' : null,
                    'badge_awarded' => $awardPreviewBadge ? ['badge_key' => '2027_pioneer', 'label' => '2027 Pioneer', 'rarity' => 'legendary'] : null,
                ];
            }

            return [
                'preview' => true,
                'mode' => 'wheel',
                'slice_index' => $mockSlice,
                'prize_key' => $mockKey,
                'prize_label' => $mockLabel,
                'display_label' => $mockLabel,
                'prize_type' => $prizeType,
                'rarity' => $mockRarity,
                'base_bolts' => $mockBolts,
                'multiplier_applied' => 1.0,
                'final_bolts' => $mockBolts,
                'doubled_token_used' => false,
                'doubled_token_saved' => $prizeType !== 'bolts' || $mockRarity === 'mythic',
                'token_notice' => ($prizeType !== 'bolts' || $mockRarity === 'mythic')
                    ? 'PREVIEW: 2× Token Saved! Item drops & capped jackpots keep your 2× boost safe.'
                    : null,
                'delivery' => $mockDelivery,
            ];
        }

        if ($mode === 'advent') {
            $mappedRarity = $forcedRarity === 'uncommon' ? 'rare' : $forcedRarity;
            $prize = $this->rollAdventPrize($resolvedDay, $mappedRarity);
            $isMythic = $prize['rarity'] === 'mythic';
            $bonus = ($prize['multipliable'] && !$isMythic) ? round($prize['base_bolts'] * 0.5, 2) : 0.0;
            $raw = $prize['raw'] ?? [];
            $mockDelivery = $prize['type'] === 'vps_voucher'
                ? [
                    'kind' => 'inventory',
                    'inventory_id' => null,
                    'voucher_code' => 'VTX-PREVIEW-' . strtoupper(Str::random(4)),
                    'discount_percent' => (int) ($raw['discount_percent'] ?? 20),
                    'expires_days' => (int) ($raw['expires_days'] ?? 14),
                ]
                : ($prize['type'] === 'vps_days'
                    ? ['kind' => 'inventory', 'inventory_id' => null, 'days' => (int) ($raw['days'] ?? 3)]
                    : ['kind' => in_array($prize['type'], ['bolts', 'lucky_crate'], true) ? 'bolts' : 'inventory', 'inventory_id' => null]);

            return [
                'preview' => true,
                'mode' => 'advent',
                'day_number' => $resolvedDay,
                'is_recovery' => false,
                'prize_key' => $prize['key'],
                'prize_label' => $prize['label'],
                'prize_type' => $prize['type'],
                'rarity' => $prize['rarity'],
                'base_bolts' => (float) $prize['base_bolts'],
                'bonus_bolts' => (float) $bonus,
                'booster_multiplier' => $bonus > 0 ? 1.5 : 1.0,
                'final_bolts' => (float) ($prize['base_bolts'] + $bonus),
                'delivery' => $mockDelivery,
                'cap_notice' => $isMythic ? 'PREVIEW: Mythic 8,000 BOLTs jackpot is cap-protected (no multiplier overflow).' : null,
                'badge_awarded' => $awardPreviewBadge ? ['badge_key' => '2027_pioneer', 'label' => '2027 Pioneer', 'rarity' => 'legendary'] : null,
            ];
        }

        $prize = $this->rollWheelPrize($forcedRarity);
        $isMythic = $prize['rarity'] === 'mythic';
        $doubledSaved = $isMythic || !$prize['doublable'];
        $doubledUsed = !$doubledSaved && $prize['base_bolts'] > 0 && $prize['base_bolts'] <= 1000;
        $finalBolts = $doubledUsed ? $prize['base_bolts'] * 2 : $prize['base_bolts'];
        $raw = $prize['raw'] ?? [];
        $mockDelivery = $prize['type'] === 'vps_voucher'
            ? [
                'kind' => 'inventory',
                'inventory_id' => null,
                'voucher_code' => 'VTX-PREVIEW-' . strtoupper(Str::random(4)),
                'discount_percent' => (int) ($raw['discount_percent'] ?? 20),
                'expires_days' => (int) ($raw['expires_days'] ?? 14),
            ]
            : ($prize['type'] === 'vps_days'
                ? ['kind' => 'inventory', 'inventory_id' => null, 'days' => (int) ($raw['days'] ?? 3)]
                : ['kind' => in_array($prize['type'], ['bolts', 'lucky_crate'], true) ? 'bolts' : 'inventory', 'inventory_id' => null]);

        return [
            'preview' => true,
            'mode' => 'wheel',
            'slice_index' => $prize['slice_index'],
            'prize_key' => $prize['key'],
            'prize_label' => $prize['label'],
            'display_label' => $doubledUsed ? $prize['label'] . ' (2× Preview)' : $prize['label'],
            'prize_type' => $prize['type'],
            'rarity' => $prize['rarity'],
            'base_bolts' => (float) $prize['base_bolts'],
            'multiplier_applied' => $doubledUsed ? 2.0 : 1.0,
            'final_bolts' => (float) $finalBolts,
            'doubled_token_used' => $doubledUsed,
            'doubled_token_saved' => $doubledSaved,
            'token_notice' => $doubledSaved
                ? 'PREVIEW: 2× Token Saved! Capped or item drop cannot be doubled — token stays active for your next eligible BOLT win.'
                : null,
            'delivery' => $mockDelivery,
        ];
    }

    /**
     * Best-effort Discord webhook broadcast for Legendary & Mythic hits.
     */
    protected function sendDiscordJackpotAlert(
        string $source,
        User $user,
        string $prizeLabel,
        string $rarity,
        float $bolts
    ): void {
        $webhook = config('rewards.discord_jackpot_webhook');
        if (!$webhook) {
            return;
        }

        try {
            $isMythic = $rarity === 'mythic';
            $color = $isMythic ? 0xF43F5E : 0xF59E0B;
            $title = $isMythic
                ? '🚨 MYTHIC JACKPOT HIT!!'
                : '🌟 LEGENDARY DROP!';

            Http::timeout(4)->post($webhook, [
                'embeds' => [[
                    'title' => $title,
                    'description' => sprintf(
                        "**%s** just pulled **%s** from **%s**!%s",
                        $this->maskName($user->name),
                        $prizeLabel,
                        $source,
                        $bolts > 0 ? "\n💰 Wallet Credit: **+" . number_format($bolts) . " BOLTs**" : ''
                    ),
                    'color' => $color,
                    'footer' => ['text' => 'Vertex Panel • Rewards & Events'],
                    'timestamp' => Carbon::now('UTC')->toIso8601String(),
                ]],
            ]);
        } catch (\Throwable $e) {
            Log::warning('[rewards] Discord jackpot webhook failed: ' . $e->getMessage());
        }
    }

    /**
     * Read-only per-user Daily Wheel aggregates (no fake monetary value for items).
     */
    protected function getUserWheelTotals(int $userId): array
    {
        try {
            if (!Schema::hasTable('wheel_spins')) {
                return [
                    'wheel_total_bolts_won' => 0.0,
                    'wheel_items_won' => 0,
                    'wheel_spins_count' => 0,
                ];
            }

            $base = WheelSpin::query()->where('user_id', $userId);
            $spinsCount = (int) (clone $base)->count();
            $boltsWon = $spinsCount > 0 ? (float) (clone $base)->sum('final_bolts') : 0.0;
            $itemsWon = $spinsCount > 0
                ? (int) (clone $base)->whereNotIn('prize_type', ['bolts', 'lucky_crate'])->count()
                : 0;

            return [
                'wheel_total_bolts_won' => $boltsWon,
                'wheel_items_won' => $itemsWon,
                'wheel_spins_count' => $spinsCount,
            ];
        } catch (\Throwable $e) {
            Log::warning('[rewards] getUserWheelTotals failed: ' . $e->getMessage());
            return [
                'wheel_total_bolts_won' => 0.0,
                'wheel_items_won' => 0,
                'wheel_spins_count' => 0,
            ];
        }
    }

    /**
     * Read-only global live drops feed across wheel_spins and advent_claims.
     * Cached for 10s; strictly omits IPs, hashes, emails, Discord IDs, and metadata.
     */
    public function getLiveDropsFeed(int $limit = 20): array
    {
        $safeLimit = max(1, min(20, $limit));

        return Cache::remember("rewards:live_feed:v1:{$safeLimit}", 10, function () use ($safeLimit) {
            $items = [];

            $formatIso = static function ($ts): string {
                if ($ts instanceof \DateTimeInterface) {
                    return Carbon::instance($ts)->utc()->toIso8601String();
                }
                if ($ts) {
                    try {
                        return Carbon::parse((string) $ts)->utc()->toIso8601String();
                    } catch (\Throwable $e) {
                        // fall through
                    }
                }
                return Carbon::now('UTC')->toIso8601String();
            };

            try {
                if (Schema::hasTable('wheel_spins')) {
                    $spins = WheelSpin::query()
                        ->select(['id', 'user_id', 'prize_label', 'prize_type', 'rarity', 'final_bolts', 'spun_at'])
                        ->with('user:id,name')
                        ->orderByDesc('spun_at')
                        ->limit($safeLimit)
                        ->get();

                    foreach ($spins as $spin) {
                        $isBoltPrize = in_array((string) $spin->prize_type, ['bolts', 'lucky_crate'], true)
                            && (float) ($spin->final_bolts ?? 0) > 0;
                        $at = $formatIso($spin->spun_at);

                        $items[] = [
                            'id' => 'wheel-' . $spin->id,
                            'source' => 'wheel',
                            'user' => $this->maskFeedName($spin->user?->name),
                            'prize_label' => (string) ($spin->prize_label ?? 'Reward'),
                            'rarity' => (string) ($spin->rarity ?? 'common'),
                            'bolts' => $isBoltPrize ? (float) $spin->final_bolts : null,
                            'at' => $at,
                            '_sort' => Carbon::parse($at)->getTimestampMs(),
                        ];
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('[rewards] live feed wheel_spins query failed: ' . $e->getMessage());
            }

            try {
                if (Schema::hasTable('advent_claims')) {
                    $claims = AdventClaim::query()
                        ->select(['id', 'user_id', 'prize_label', 'prize_type', 'rarity', 'final_bolts', 'claimed_at'])
                        ->with('user:id,name')
                        ->orderByDesc('claimed_at')
                        ->limit($safeLimit)
                        ->get();

                    foreach ($claims as $claim) {
                        $isBoltPrize = in_array((string) $claim->prize_type, ['bolts', 'lucky_crate'], true)
                            && (float) ($claim->final_bolts ?? 0) > 0;
                        $at = $formatIso($claim->claimed_at);

                        $items[] = [
                            'id' => 'advent-' . $claim->id,
                            'source' => 'advent',
                            'user' => $this->maskFeedName($claim->user?->name),
                            'prize_label' => (string) ($claim->prize_label ?? 'Reward'),
                            'rarity' => (string) ($claim->rarity ?? 'common'),
                            'bolts' => $isBoltPrize ? (float) $claim->final_bolts : null,
                            'at' => $at,
                            '_sort' => Carbon::parse($at)->getTimestampMs(),
                        ];
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('[rewards] live feed advent_claims query failed: ' . $e->getMessage());
            }

            usort($items, static fn (array $a, array $b) => $b['_sort'] <=> $a['_sort']);
            $sliced = array_slice($items, 0, $safeLimit);

            return array_values(array_map(static function (array $row) {
                unset($row['_sort']);
                return $row;
            }, $sliced));
        });
    }

    /**
     * Feed privacy mask: first 2 characters + "•••". Never uses email or Discord ID.
     */
    protected function maskFeedName(?string $name): string
    {
        $clean = trim((string) ($name ?? ''));
        if ($clean === '') {
            return 'Us•••';
        }
        return mb_substr($clean, 0, 2, 'UTF-8') . '•••';
    }

    protected function maskName(?string $name): string
    {
        $clean = trim((string) ($name ?? ''));
        if ($clean === '') {
            return 'Ver***';
        }
        if (strlen($clean) <= 3) {
            return $clean . '***';
        }
        return substr($clean, 0, 3) . str_repeat('*', min(5, max(2, strlen($clean) - 3)));
    }
}
