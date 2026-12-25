<?php

namespace Convoy\Http\Controllers\Bot;

use Convoy\Enums\Server\BackupCompressionType;
use Convoy\Enums\Server\BackupMode;
use Convoy\Enums\Server\PowerAction;
use Convoy\Enums\Server\Status;
use Convoy\Enums\Server\SuspensionAction;
use Convoy\Exceptions\Service\Backup\TooManyBackupsException;
use Convoy\Http\Controllers\Controller;
use Convoy\Models\ActivityLog;
use Convoy\Models\CreditTransaction;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\StaffPunishment;
use Convoy\Models\User;
use Convoy\Models\VpsPlan;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Services\Backups\BackupCreationService;
use Convoy\Services\Servers\ServerDeletionService;
use Convoy\Services\Servers\ServerSuspensionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Throwable;

class BotApiController extends Controller
{
    // =========================================================================
    // STATS — called on every Discord event
    // =========================================================================

    /**
     * Increment the message counter for a Discord user.
     * POST /api/bot/stats/message   { discord_id, amount? }
     */
    public function trackMessage(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id' => 'required|string|max:32',
            'amount'     => 'nullable|integer|min:1',
        ]);
        $amount = (int) $request->input('amount', 1);
        $this->incrementStat($request->input('discord_id'), 'messages', $amount);

        return response()->json(['ok' => true]);
    }

    /**
     * Increment the boost counter for a Discord user and apply active 2X multiplier.
     * Supports multi-boost system messages (`count`) and replay protection (`message_id`).
     * POST /api/bot/stats/boost   { discord_id, guild_boost_count?, count?, message_id? }
     */
    public function trackBoost(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id'        => 'required|string|max:32',
            'guild_boost_count' => 'nullable|integer|min:0',
            'count'             => 'nullable|integer|min:1|max:255',
            'message_id'        => 'nullable|string|max:32',
        ]);
        $discordId = $request->input('discord_id');
        $count = max(1, min(255, (int) $request->input('count', 1)));
        $messageId = trim((string) $request->input('message_id', ''));

        if ($messageId !== '') {
            $cacheKey = 'bot:boost_msg:' . $messageId;
            if (!\Illuminate\Support\Facades\Cache::add($cacheKey, 1, Carbon::now('UTC')->addHours(24))) {
                $totalBonusBoosts = 0;
                if (\Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
                    $totalBonusBoosts = (int) (DB::table('discord_bonus_rewards')
                        ->where('discord_id', $discordId)
                        ->sum(DB::raw('GREATEST(0, CAST(bonus_boosts AS SIGNED) - CAST(claimed_bonus_boosts AS SIGNED))')) ?? 0);
                }
                $realBoosts = (int) (DB::table('discord_stats')->where('discord_id', $discordId)->value('boosts') ?? 0);
                $activeBoosts = (int) (DB::table('discord_stats')->where('discord_id', $discordId)->value('active_boosts') ?? 0);

                return response()->json([
                    'ok'                     => true,
                    'deduped'                => true,
                    'count_applied'          => 0,
                    'bonus_awarded'          => false,
                    'bonus_boosts_for_event' => 0,
                    'bonus_cap'              => 0,
                    'bonus_boosts_left'      => 0,
                    'total_real_boosts'      => $realBoosts,
                    'total_bonus_boosts'     => $totalBonusBoosts,
                    'active_boosts'          => $activeBoosts,
                ]);
            }
        }

        $this->incrementStat($discordId, 'boosts', $count);
        if (
            \Illuminate\Support\Facades\Schema::hasTable('discord_stats')
            && \Illuminate\Support\Facades\Schema::hasColumn('discord_stats', 'active_boosts')
        ) {
            DB::table('discord_stats')
                ->where('discord_id', $discordId)
                ->update([
                    'active_boosts' => DB::raw('LEAST(255, COALESCE(active_boosts, 0) + ' . (int) $count . ')'),
                    'active_boosts_synced_at' => Carbon::now('UTC'),
                ]);
        }

        $this->ensure2xTables();
        $event = $this->getActive2xEventModel();
        $bonusAwarded = false;
        $bonusBoostsForUser = 0;
        $eventEnded = false;
        $endReason = null;

        if ($event) {
            $guildBoostCount = $request->input('guild_boost_count');
            if ($guildBoostCount !== null) {
                DB::table('discord_events_2x')->where('id', $event->id)->update([
                    'current_boost_count' => (int) $guildBoostCount,
                    'updated_at' => now(),
                ]);
                $event->current_boost_count = (int) $guildBoostCount;
            }

            if (in_array($event->reward_type, ['boosts', 'both'])) {
                $userBonus = DB::table('discord_bonus_rewards')
                    ->where('discord_id', $discordId)
                    ->where('event_id', $event->id)
                    ->first();
                $currentBonus = $userBonus ? (int) $userBonus->bonus_boosts : 0;
                $remainingCap = max(0, (int) $event->bonus_cap_per_user - $currentBonus);
                $bonusToAdd = min($count, $remainingCap);

                if ($bonusToAdd > 0) {
                    if ($userBonus) {
                        DB::table('discord_bonus_rewards')
                            ->where('id', $userBonus->id)
                            ->increment('bonus_boosts', $bonusToAdd);
                    } else {
                        DB::table('discord_bonus_rewards')->insert([
                            'discord_id'   => $discordId,
                            'event_id'     => $event->id,
                            'bonus_boosts' => $bonusToAdd,
                            'created_at'   => now(),
                            'updated_at'   => now(),
                        ]);
                    }
                    DB::table('discord_events_2x')
                        ->where('id', $event->id)
                        ->increment('total_bonus_boosts_awarded', $bonusToAdd);
                    $bonusAwarded = true;
                    $bonusBoostsForUser = $currentBonus + $bonusToAdd;
                } else {
                    $bonusBoostsForUser = $currentBonus;
                }
            }

            // Check goal condition (First goal reached ends event)
            if ($event->goal_boosts && $event->current_boost_count >= $event->goal_boosts) {
                DB::table('discord_events_2x')->where('id', $event->id)->update([
                    'status'     => 'completed',
                    'end_reason' => 'boost_goal_reached',
                    'ends_at'    => now(),
                    'updated_at' => now(),
                ]);
                $eventEnded = true;
                $endReason = 'boost_goal_reached';
            }
        }

        $totalBonusBoosts = 0;
        if (\Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
            $totalBonusBoosts = (int) (DB::table('discord_bonus_rewards')
                ->where('discord_id', $discordId)
                ->sum(DB::raw('GREATEST(0, CAST(bonus_boosts AS SIGNED) - CAST(claimed_bonus_boosts AS SIGNED))')) ?? 0);
        }

        $realBoosts = (int) (DB::table('discord_stats')->where('discord_id', $discordId)->value('boosts') ?? 0);

        return response()->json([
            'ok'                     => true,
            'bonus_awarded'          => $bonusAwarded,
            'bonus_boosts_for_event' => $bonusBoostsForUser,
            'bonus_cap'              => $event ? (int) $event->bonus_cap_per_user : 0,
            'bonus_boosts_left'      => $event ? max(0, (int) $event->bonus_cap_per_user - $bonusBoostsForUser) : 0,
            'total_real_boosts'      => $realBoosts,
            'total_bonus_boosts'     => $totalBonusBoosts,
            'total_valid_boosts'     => $realBoosts + $totalBonusBoosts,
            'event_active'           => (bool) ($event && !$eventEnded),
            'event_ended'            => $eventEnded,
            'end_reason'             => $endReason,
            'event_title'            => $event?->title,
            'goal_boosts'            => $event?->goal_boosts,
            'current_boosts'         => $event?->current_boost_count,
        ]);
    }

    /**
     * Store a new invite code.
     * POST /api/bot/invite/track   { code, inviter_discord_id }
     */
    public function trackInvite(Request $request): JsonResponse
    {
        $request->validate([
            'code'               => 'required|string|max:32',
            'inviter_discord_id' => 'required|string|max:32',
        ]);

        DB::table('discord_invites')->updateOrInsert(
            ['code' => $request->input('code')],
            ['inviter_discord_id' => $request->input('inviter_discord_id')]
        );

        return response()->json(['ok' => true]);
    }

    /**
     * Bulk store multiple invite codes in one database operation.
     * POST /api/bot/invite/track-bulk   { invites: [ { code, inviter_discord_id }, ... ] }
     */
    public function trackInvitesBulk(Request $request): JsonResponse
    {
        $invites = $request->input('invites', []);
        if (!is_array($invites) || empty($invites)) {
            return response()->json(['ok' => true, 'count' => 0]);
        }

        $records = [];
        foreach ($invites as $item) {
            $code = $item['code'] ?? null;
            $inviter = $item['inviter_discord_id'] ?? null;
            if ($code && $inviter) {
                $records[] = [
                    'code'               => substr((string) $code, 0, 32),
                    'inviter_discord_id' => substr((string) $inviter, 0, 32),
                ];
            }
        }

        if (!empty($records)) {
            foreach (array_chunk($records, 200) as $chunk) {
                DB::table('discord_invites')->upsert($chunk, ['code'], ['inviter_discord_id']);
            }
        }

        return response()->json(['ok' => true, 'count' => count($records)]);
    }

    /**
     * Record that a member joined via a specific inviter, apply 2X bonus if active, and evaluate goals.
     * Prevents self-invites and blocks re-joins from generating repeat reward points.
     * POST /api/bot/invite/join   { discord_id, inviter_discord_id, is_fake, guild_member_count? }
     */
    public function recordJoin(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id'         => 'required|string|max:32',
            'inviter_discord_id' => 'required|string|max:32',
            'is_fake'            => 'boolean',
            'guild_member_count' => 'nullable|integer|min:0',
        ]);

        $discordId = $request->input('discord_id');
        $inviterId = $request->input('inviter_discord_id');
        $isFake = $request->boolean('is_fake', false);

        // Anti-Abuse 1: Block self-invites
        if ($discordId === $inviterId) {
            return response()->json([
                'ok'            => false,
                'error'         => 'self_invite_disallowed',
                'bonus_awarded' => false,
            ]);
        }

        $this->ensure2xTables();

        // Anti-Abuse 2: Block Re-Join Churn. If discord_id has EVER joined before, flag as is_rejoin
        $existing = DB::table('discord_invited_users')
            ->where('discord_id', $discordId)
            ->first();

        $isRejoin = false;
        if ($existing) {
            $isRejoin = true;
            DB::table('discord_invited_users')
                ->where('discord_id', $discordId)
                ->update([
                    'status'     => 'joined',
                    'is_rejoin'  => true,
                    'updated_at' => now(),
                ]);
        } else {
            DB::table('discord_invited_users')->insert([
                'discord_id'         => $discordId,
                'inviter_discord_id' => $inviterId,
                'is_fake'            => $isFake,
                'is_rejoin'          => false,
                'status'             => 'joined',
                'created_at'         => now(),
                'updated_at'         => now(),
            ]);
        }

        $event = $this->getActive2xEventModel();
        $bonusAwarded = false;
        $bonusInvitesForUser = 0;
        $eventEnded = false;
        $endReason = null;

        if ($event) {
            $guildMemberCount = $request->input('guild_member_count');
            if ($guildMemberCount !== null) {
                DB::table('discord_events_2x')->where('id', $event->id)->update([
                    'current_member_count' => (int) $guildMemberCount,
                    'updated_at' => now(),
                ]);
                $event->current_member_count = (int) $guildMemberCount;
            }

            // Exclude fake/alt accounts (<90 days old) AND re-joins from receiving 2X bonus
            if (!$isFake && !$isRejoin && in_array($event->reward_type, ['invites', 'both'])) {
                $userBonus = DB::table('discord_bonus_rewards')
                    ->where('discord_id', $inviterId)
                    ->where('event_id', $event->id)
                    ->first();
                $currentBonus = $userBonus ? (int) $userBonus->bonus_invites : 0;

                if ($currentBonus < (int) $event->bonus_cap_per_user) {
                    if ($userBonus) {
                        DB::table('discord_bonus_rewards')
                            ->where('id', $userBonus->id)
                            ->increment('bonus_invites', 1);
                    } else {
                        DB::table('discord_bonus_rewards')->insert([
                            'discord_id'    => $inviterId,
                            'event_id'      => $event->id,
                            'bonus_invites' => 1,
                            'created_at'    => now(),
                            'updated_at'    => now(),
                        ]);
                    }
                    DB::table('discord_events_2x')
                        ->where('id', $event->id)
                        ->increment('total_bonus_invites_awarded', 1);
                    $bonusAwarded = true;
                    $bonusInvitesForUser = $currentBonus + 1;
                } else {
                    $bonusInvitesForUser = $currentBonus;
                }
            }

            // Anti-Abuse 3: Goal Protection against fake/alt raids
            // Deduct fake/alt joins to ensure only legitimate community growth triggers the member goal
            $sanitizedCount = (int) $event->current_member_count;
            if ($event->goal_members) {
                $fakeJoinsCount = DB::table('discord_invited_users')
                    ->where('is_fake', true)
                    ->where('created_at', '>=', $event->starts_at)
                    ->count();
                $sanitizedCount = max((int) $event->initial_member_count, (int) $event->current_member_count - $fakeJoinsCount);
            }

            if (!$isFake && !$isRejoin && $event->goal_members && $sanitizedCount >= $event->goal_members) {
                DB::table('discord_events_2x')->where('id', $event->id)->update([
                    'status'     => 'completed',
                    'end_reason' => 'member_goal_reached',
                    'ends_at'    => now(),
                    'updated_at' => now(),
                ]);
                $eventEnded = true;
                $endReason = 'member_goal_reached';
            }
        }

        // Get total valid unclaimed invites for inviter (excluding left, fake, rejoined, or claimed)
        $validInvites = DB::table('discord_invited_users')
            ->where('inviter_discord_id', $inviterId)
            ->where('status', 'joined')
            ->where('is_fake', false)
            ->where(function ($q) {
                $q->where('is_rejoin', false)->orWhereNull('is_rejoin');
            })
            ->whereNull('claimed_at')
            ->count();

        $totalBonusInvites = 0;
        if (\Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
            $totalBonusInvites = (int) (DB::table('discord_bonus_rewards')
                ->where('discord_id', $inviterId)
                ->sum(DB::raw('GREATEST(0, CAST(bonus_invites AS SIGNED) - CAST(claimed_bonus_invites AS SIGNED))')) ?? 0);
        }

        return response()->json([
            'ok'                      => true,
            'is_fake'                 => $isFake,
            'is_rejoin'               => $isRejoin,
            'bonus_awarded'           => $bonusAwarded,
            'bonus_invites_for_event' => $bonusInvitesForUser,
            'bonus_cap'               => $event ? (int) $event->bonus_cap_per_user : 0,
            'bonus_invites_left'      => $event ? max(0, (int) $event->bonus_cap_per_user - $bonusInvitesForUser) : 0,
            'total_real_invites'      => $validInvites,
            'total_bonus_invites'     => $totalBonusInvites,
            'total_valid_invites'     => $validInvites + $totalBonusInvites,
            'event_active'            => (bool) ($event && !$eventEnded),
            'event_ended'             => $eventEnded,
            'end_reason'              => $endReason,
            'event_title'             => $event?->title,
            'goal_members'            => $event?->goal_members,
            'current_members'         => $event?->current_member_count,
        ]);
    }

    /**
     * Mark a member as having left.
     * POST /api/bot/invite/leave   { discord_id }
     */
    public function recordLeave(Request $request): JsonResponse
    {
        $request->validate(['discord_id' => 'required|string|max:32']);

        DB::table('discord_invited_users')
            ->where('discord_id', $request->input('discord_id'))
            ->update([
                'status'     => 'left',
                'updated_at' => now(),
            ]);

        return response()->json(['ok' => true]);
    }

    /**
     * Get full aggregated stats for a Discord user including 2X bonus credits.
     * Excludes re-joined accounts and previously claimed invites.
     * GET /api/bot/stats/{discord_id}
     */
    public function getStats(Request $request, string $discordId): JsonResponse
    {
        $stats = DB::table('discord_stats')
            ->where('discord_id', $discordId)
            ->first();

        $invited = DB::table('discord_invited_users')
            ->where('inviter_discord_id', $discordId)
            ->get();

        $joined = $invited->count();
        $left   = $invited->where('status', 'left')->count();
        $fake   = $invited->where('is_fake', true)->count();
        $valid  = $invited
            ->where('status', 'joined')
            ->where('is_fake', false)
            ->filter(fn ($r) => empty($r->is_rejoin) && empty($r->claimed_at))
            ->count();

        $bonusInvites = 0;
        $bonusBoosts = 0;
        if (\Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
            $bonusInvites = (int) (DB::table('discord_bonus_rewards')
                ->where('discord_id', $discordId)
                ->sum(DB::raw('GREATEST(0, CAST(bonus_invites AS SIGNED) - CAST(claimed_bonus_invites AS SIGNED))')) ?? 0);
            $bonusBoosts = (int) (DB::table('discord_bonus_rewards')
                ->where('discord_id', $discordId)
                ->sum(DB::raw('GREATEST(0, CAST(bonus_boosts AS SIGNED) - CAST(claimed_bonus_boosts AS SIGNED))')) ?? 0);
        }

        $baseBoosts = (int) ($stats?->boosts ?? 0);

        return response()->json([
            'discord_id'          => $discordId,
            'messages'            => (int) ($stats?->messages ?? 0),
            'boosts'              => $baseBoosts,
            'bonus_boosts'        => $bonusBoosts,
            'total_valid_boosts'  => $baseBoosts + $bonusBoosts,
            'joined'              => $joined,
            'left'                => $left,
            'fake'                => $fake,
            'valid'               => $valid,
            'bonus_invites'       => $bonusInvites,
            'total_valid_invites' => $valid + $bonusInvites,
        ]);
    }

    // =========================================================================
    // ADMIN — protected by the same bot secret
    // =========================================================================

    /**
     * Admin: add N messages to a user.
     * POST /api/bot/admin/add-messages   { discord_id, amount }
     */
    public function adminAddMessages(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id'       => 'required|string|max:32',
            'amount'           => 'required|integer|min:1',
            'admin_discord_id' => 'nullable|string|max:32',
        ]);

        $discordId = (string) $request->input('discord_id');
        $adminDiscordId = (string) $request->input('admin_discord_id', '');

        if ($adminDiscordId !== '' && $discordId === $adminDiscordId && !$this->isCeo($adminDiscordId)) {
            return response()->json([
                'ok'    => false,
                'error' => 'Staff members cannot add messages to their own account.',
            ], 403);
        }

        $targetUser = User::where('discord_id', $discordId)->first();
        if ($targetUser && (int) $targetUser->root_admin === 1 && $adminDiscordId !== '' && !$this->isCeo($adminDiscordId)) {
            return response()->json([
                'ok'    => false,
                'error' => 'Policy Violation: Staff members cannot add stats for other administrators.',
            ], 403);
        }

        $this->incrementStat($discordId, 'messages', (int) $request->input('amount'));

        return response()->json(['ok' => true]);
    }

    /**
     * Admin: add N valid invites to a user.
     * POST /api/bot/admin/add-invites   { discord_id, amount, admin_discord_id? }
     */
    public function adminAddInvites(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id'       => 'required|string|max:32',
            'amount'           => 'required|integer|min:1',
            'admin_discord_id' => 'nullable|string|max:32',
        ]);

        $inviterId = (string) $request->input('discord_id');
        $adminDiscordId = (string) $request->input('admin_discord_id', '');
        $amount    = (int) $request->input('amount');

        if ($adminDiscordId !== '' && $inviterId === $adminDiscordId && !$this->isCeo($adminDiscordId)) {
            return response()->json([
                'ok'    => false,
                'error' => 'Staff members cannot add invites to their own account.',
            ], 403);
        }

        $targetUser = User::where('discord_id', $inviterId)->first();
        if ($targetUser && (int) $targetUser->root_admin === 1 && $adminDiscordId !== '' && !$this->isCeo($adminDiscordId)) {
            return response()->json([
                'ok'    => false,
                'error' => 'Policy Violation: Staff members cannot add stats for other administrators.',
            ], 403);
        }

        for ($i = 0; $i < $amount; $i++) {
            DB::table('discord_invited_users')->insert([
                'discord_id'         => 'ADMIN-' . Str::random(16),
                'inviter_discord_id' => $inviterId,
                'is_fake'            => false,
                'status'             => 'joined',
                'created_at'         => now(),
            ]);
        }

        return response()->json(['ok' => true, 'added' => $amount]);
    }

    /**
     * Admin: generate a promo code for a Discord user.
     * POST /api/bot/admin/generate-code   { discord_id, amount, admin_discord_id, reason }
     * Returns: { code }
     */
    public function generatePromoCode(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id'       => 'required|string|max:32',
            'amount'           => 'required|numeric|min:1',
            'admin_discord_id' => 'required|string|max:32',
            'reason'           => 'nullable|string|max:255',
        ]);

        $this->ensureTablesExist();

        $code = 'LMN-'
            . strtoupper(Str::random(4))
            . '-'
            . strtoupper(Str::random(4));

        $reason = $request->input('reason') ?: 'Admin Gift';
        $discordId = (string) $request->input('discord_id');
        $adminDiscordId = (string) $request->input('admin_discord_id');
        $amount = (float) $request->input('amount');

        if ($discordId === $adminDiscordId && !$this->isCeo($adminDiscordId)) {
            \Convoy\Services\OwnerAlertService::queueAlert([
                'title'             => '🚨 SECURITY ALERT: Admin Attempted Promo Code Self-Grant',
                'description'       => "Administrator <@{$adminDiscordId}> attempted to generate a {$amount} BOLT promo code for themselves (Reason: '{$reason}').",
                'admin_discord_id'  => $adminDiscordId,
                'target_discord_id' => $discordId,
                'violation_type'    => 'bolts_self_grant',
                'details'           => ['amount' => $amount, 'reason' => $reason],
            ]);

            return response()->json([
                'ok'    => false,
                'error' => 'Staff members are strictly prohibited from generating promo codes for themselves. The Server Owner has been notified.',
            ], 403);
        }

        // Block admin-to-admin promo code generation unless caller is CEO
        $targetUser = User::where('discord_id', $discordId)->first();
        if ($targetUser && (int) $targetUser->root_admin === 1 && !$this->isCeo($adminDiscordId)) {
            \Convoy\Services\OwnerAlertService::queueAlert([
                'title'             => '🚨 SECURITY ALERT: Admin-to-Admin Promo Code Generation Attempt',
                'description'       => "Administrator <@{$adminDiscordId}> attempted to generate a {$amount} BOLT promo code for fellow administrator {$targetUser->name} (<@{$discordId}>) (Reason: '{$reason}').",
                'admin_discord_id'  => $adminDiscordId,
                'target_discord_id' => $discordId,
                'target_name'       => $targetUser->name,
                'violation_type'    => 'bolts_admin_to_admin',
                'details'           => ['amount' => $amount, 'reason' => $reason],
            ]);

            return response()->json([
                'ok'    => false,
                'error' => 'Policy Violation: Staff members are strictly prohibited from generating promo codes for other administrators. The Server Owner has been notified.',
            ], 403);
        }

        if ($amount > 8000) {
            return response()->json([
                'ok'    => false,
                'error' => 'Cannot generate promo code for more than 8,000 BOLTs. Hard cap is 8,000 BOLTs.',
            ], 422);
        }

        try {
            DB::table('promo_codes')->insert([
                'code'                  => $code,
                'discord_id'            => $discordId,
                'user_id'               => null,
                'amount'                => $amount,
                'used'                  => false,
                'created_by_discord_id' => $adminDiscordId,
                'reason'                => $reason,
                'used_at'               => null,
                'created_at'            => now(),
            ]);

            try {
                \Convoy\Facades\Activity::event('admin:promo-code-generate')
                    ->description("Admin <@{$adminDiscordId}> generated {$amount} BOLT promo code ({$code}) for <@{$discordId}> with reason: '{$reason}'")
                    ->property([
                        'code'                   => $code,
                        'amount'                 => $amount,
                        'target_discord_id'      => $discordId,
                        'admin_discord_id'       => $adminDiscordId,
                        'reason'                 => $reason,
                    ])
                    ->withRequestMetadata()
                    ->log();
            } catch (\Throwable $t) {}

        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Failed to generate promo code: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok' => false,
                'error' => 'An error occurred while generating the promo code.',
            ], 500);
        }

        return response()->json([
            'ok'     => true,
            'code'   => $code,
            'amount' => $amount,
            'reason' => $reason,
        ]);
    }

    /**
     * Admin: reset all stats for one Discord user.
     * POST /api/bot/admin/reset-user   { discord_id }
     */
    public function adminResetUser(Request $request): JsonResponse
    {
        $request->validate(['discord_id' => 'required|string|max:32']);
        $id = $request->input('discord_id');

        $exists = DB::table('discord_stats')->where('discord_id', $id)->exists();
        if ($exists) {
            DB::table('discord_stats')
                ->where('discord_id', $id)
                ->update(['messages' => 0, 'boosts' => 0, 'updated_at' => now()]);
        } else {
            DB::table('discord_stats')->insert([
                'discord_id' => $id,
                'messages'   => 0,
                'boosts'     => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        DB::table('discord_invited_users')->where('inviter_discord_id', $id)->delete();

        return response()->json(['ok' => true]);
    }

    /**
     * Admin: reset all stats for every user.
     * POST /api/bot/admin/reset-all
     */
    public function adminResetAll(Request $request): JsonResponse
    {
        DB::table('discord_stats')->update(['messages' => 0, 'boosts' => 0, 'updated_at' => now()]);
        DB::table('discord_invited_users')->delete();

        return response()->json(['ok' => true]);
    }

    /**
     * Admin: add balance (BOLTs) to a user account.
     * POST /api/bot/admin/balance/add   { discord_id, amount, admin_discord_id, reason? }
     */
    public function adminAddBalance(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'discord_id'       => 'required|string|max:32',
            'amount'           => 'required|numeric|min:0.01',
            'admin_discord_id' => 'required|string|max:32',
            'reason'           => 'nullable|string|max:255',
        ]);

        $discordId = (string) $request->input('discord_id');
        $adminDiscordId = (string) $request->input('admin_discord_id');
        $amount = round((float) $request->input('amount'), 2);
        $reason = $request->input('reason') ?: 'Admin Credit Grant';

        if ($discordId === $adminDiscordId && !$this->isCeo($adminDiscordId)) {
            \Convoy\Services\OwnerAlertService::queueAlert([
                'title'             => '🚨 SECURITY ALERT: Admin Attempted Balance Self-Grant',
                'description'       => "Administrator <@{$adminDiscordId}> attempted to add {$amount} BOLTs to themselves (Reason: '{$reason}').",
                'admin_discord_id'  => $adminDiscordId,
                'target_discord_id' => $discordId,
                'violation_type'    => 'bolts_self_grant',
                'details'           => ['amount' => $amount, 'reason' => $reason],
            ]);

            return response()->json([
                'ok'    => false,
                'error' => 'Staff members are strictly prohibited from granting BOLTs to themselves. The Server Owner has been notified.',
            ], 403);
        }

        /** @var User|null $user */
        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json([
                'ok'    => false,
                'error' => "No linked Vertex panel account found for Discord user <@{$discordId}>. The user must sign in and link their Discord account in Account Settings first.",
            ], 404);
        }

        // Block admin-to-admin credit granting unless caller is CEO
        if ((int) $user->root_admin === 1 && !$this->isCeo($adminDiscordId)) {
            \Convoy\Services\OwnerAlertService::queueAlert([
                'title'             => '🚨 SECURITY ALERT: Admin-to-Admin Balance Grant Attempt',
                'description'       => "Administrator <@{$adminDiscordId}> attempted to add {$amount} BOLTs to fellow administrator {$user->name} (<@{$discordId}>) (Reason: '{$reason}').",
                'admin_discord_id'  => $adminDiscordId,
                'target_discord_id' => $discordId,
                'target_name'       => $user->name,
                'violation_type'    => 'bolts_admin_to_admin',
                'details'           => ['amount' => $amount, 'reason' => $reason],
            ]);

            return response()->json([
                'ok'    => false,
                'error' => 'Policy Violation: Staff members are strictly prohibited from granting BOLTs/credits to other administrators. The Server Owner has been notified.',
            ], 403);
        }

        $oldBalance = round((float) ($user->credits ?? 0), 2);
        $newBalance = round($oldBalance + $amount, 2);

        if ($newBalance > 8000) {
            return response()->json([
                'ok'    => false,
                'error' => "Cannot add balance: Resulting balance ({$newBalance} BOLTs) would exceed the 8,000 BOLTs hard cap.",
            ], 422);
        }

        try {
            DB::transaction(function () use ($user, $amount, $newBalance, $reason, $adminDiscordId, $discordId) {
                DB::table('users')->where('id', $user->id)->update(['credits' => $newBalance]);

                try {
                    $user->creditTransactions()->create([
                        'amount'       => $amount,
                        'type'         => 'admin_deposit',
                        'description'  => "Admin Balance Grant: {$reason}",
                        'reference_id' => 'ADMIN-ADD-' . strtoupper(Str::random(8)),
                    ]);
                } catch (\Throwable $t) {
                    \Illuminate\Support\Facades\Log::warning("Credit transaction record skipped: " . $t->getMessage());
                }

                try {
                    \Convoy\Facades\Activity::event('admin:balance-add')
                        ->actor($user)
                        ->description("Admin <@{$adminDiscordId}> added {$amount} BOLTs to {$user->name} (<@{$discordId}>). Reason: '{$reason}'")
                        ->property([
                            'admin_discord_id' => $adminDiscordId,
                            'target_user_id'   => $user->id,
                            'target_discord_id'=> $discordId,
                            'amount_added'     => $amount,
                            'old_balance'      => $user->credits,
                            'new_balance'      => $newBalance,
                            'reason'           => $reason,
                        ])
                        ->withRequestMetadata()
                        ->log();
                } catch (\Throwable $t) {}
            });
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Failed to add balance: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => 'Database error occurred while adding balance: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'ok'           => true,
            'user'         => [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'discord_id' => $user->discord_id,
            ],
            'amount_added' => $amount,
            'old_balance'  => $oldBalance,
            'new_balance'  => $newBalance,
            'reason'       => $reason,
        ]);
    }

    /**
     * Admin: deduct balance (BOLTs) from a user account.
     * POST /api/bot/admin/balance/deduct   { discord_id, amount, admin_discord_id, reason? }
     */
    public function adminDeductBalance(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'discord_id'       => 'required|string|max:32',
            'amount'           => 'required|numeric|min:0.01',
            'admin_discord_id' => 'required|string|max:32',
            'reason'           => 'nullable|string|max:255',
        ]);

        $discordId = (string) $request->input('discord_id');
        $adminDiscordId = (string) $request->input('admin_discord_id');
        $amount = round((float) $request->input('amount'), 2);
        $reason = $request->input('reason') ?: 'Admin Credit Deduction';

        /** @var User|null $user */
        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json([
                'ok'    => false,
                'error' => "No linked Vertex panel account found for Discord user <@{$discordId}>. The user must sign in and link their Discord account in Account Settings first.",
            ], 404);
        }

        $oldBalance = round((float) ($user->credits ?? 0), 2);
        if ($oldBalance <= 0) {
            return response()->json([
                'ok'    => false,
                'error' => "User {$user->name} already has 0.00 BOLTs balance. Cannot deduct balance further.",
            ], 422);
        }

        $newBalance = max(0.0, round($oldBalance - $amount, 2));
        $actualDeducted = round($oldBalance - $newBalance, 2);

        try {
            DB::transaction(function () use ($user, $actualDeducted, $oldBalance, $newBalance, $reason, $adminDiscordId, $discordId) {
                DB::table('users')->where('id', $user->id)->update(['credits' => $newBalance]);

                try {
                    $user->creditTransactions()->create([
                        'amount'       => -$actualDeducted,
                        'type'         => 'admin_deduction',
                        'description'  => "Admin Balance Deduction: {$reason}",
                        'reference_id' => 'ADMIN-DED-' . strtoupper(Str::random(8)),
                    ]);
                } catch (\Throwable $t) {
                    \Illuminate\Support\Facades\Log::warning("Credit transaction record skipped: " . $t->getMessage());
                }

                try {
                    \Convoy\Facades\Activity::event('admin:balance-deduct')
                        ->actor($user)
                        ->description("Admin <@{$adminDiscordId}> deducted {$actualDeducted} BOLTs from {$user->name} (<@{$discordId}>). Reason: '{$reason}'")
                        ->property([
                            'admin_discord_id' => $adminDiscordId,
                            'target_user_id'   => $user->id,
                            'target_discord_id'=> $discordId,
                            'amount_deducted'  => $actualDeducted,
                            'old_balance'      => $oldBalance,
                            'new_balance'      => $newBalance,
                            'reason'           => $reason,
                        ])
                        ->withRequestMetadata()
                        ->log();
                } catch (\Throwable $t) {}
            });
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Failed to deduct balance: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => 'Database error occurred while deducting balance: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'ok'              => true,
            'user'            => [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'discord_id' => $user->discord_id,
            ],
            'amount_deducted' => $actualDeducted,
            'old_balance'     => $oldBalance,
            'new_balance'     => $newBalance,
            'reason'          => $reason,
        ]);
    }

    /**
     * Admin: hard set a user's balance to an exact amount.
     * POST /api/bot/admin/balance/set   { discord_id, amount, admin_discord_id, reason? }
     */
    public function adminSetBalance(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'discord_id'       => 'required|string|max:32',
            'amount'           => 'required|numeric|min:0',
            'admin_discord_id' => 'required|string|max:32',
            'reason'           => 'nullable|string|max:255',
        ]);

        $discordId = (string) $request->input('discord_id');
        $adminDiscordId = (string) $request->input('admin_discord_id');
        $targetBalance = round((float) $request->input('amount'), 2);
        $reason = $request->input('reason') ?: 'Staff Hard Ledger Override';

        if ($targetBalance > 8000) {
            return response()->json([
                'ok'    => false,
                'error' => "Cannot set balance: Target amount ({$targetBalance} BOLTs) exceeds the 8,000 BOLTs hard cap.",
            ], 422);
        }

        /** @var User|null $user */
        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json([
                'ok'    => false,
                'error' => "No linked Vertex panel account found for Discord user <@{$discordId}>. The user must sign in and link their Discord account in Account Settings first.",
            ], 404);
        }

        $oldBalance = round((float) ($user->credits ?? 0), 2);
        $diff = round($targetBalance - $oldBalance, 2);

        try {
            DB::transaction(function () use ($user, $oldBalance, $targetBalance, $diff, $reason, $adminDiscordId, $discordId) {
                DB::table('users')->where('id', $user->id)->update(['credits' => $targetBalance]);

                try {
                    $user->creditTransactions()->create([
                        'amount'       => $diff,
                        'type'         => 'admin_hard_set',
                        'description'  => "Admin Hard Balance Set ({$oldBalance} -> {$targetBalance} BOLTs): {$reason}",
                        'reference_id' => 'ADMIN-SET-' . strtoupper(Str::random(8)),
                    ]);
                } catch (\Throwable $t) {
                    \Illuminate\Support\Facades\Log::warning("Credit transaction record skipped: " . $t->getMessage());
                }

                try {
                    \Convoy\Facades\Activity::event('admin:balance-hard-set')
                        ->actor($user)
                        ->description("Admin <@{$adminDiscordId}> forcefully set {$user->name} (<@{$discordId}>) balance from {$oldBalance} to {$targetBalance} BOLTs (diff: {$diff}). Reason: '{$reason}'")
                        ->property([
                            'admin_discord_id' => $adminDiscordId,
                            'target_user_id'   => $user->id,
                            'target_discord_id'=> $discordId,
                            'old_balance'      => $oldBalance,
                            'new_balance'      => $targetBalance,
                            'difference'       => $diff,
                            'reason'           => $reason,
                        ])
                        ->withRequestMetadata()
                        ->log();
                } catch (\Throwable $t) {}
            });
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Failed to hard set balance: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => 'Database error occurred while hard setting balance: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'ok'          => true,
            'user'        => [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'discord_id' => $user->discord_id,
            ],
            'old_balance' => $oldBalance,
            'new_balance' => $targetBalance,
            'difference'  => $diff,
            'reason'      => $reason,
        ]);
    }

    /**
     * Admin: revoke an unredeemed promo code.
     * POST /api/bot/admin/promo/revoke   { code, admin_discord_id, reason? }
     */
    public function revokePromoCode(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'code'             => 'required|string|max:32',
            'admin_discord_id' => 'required|string|max:32',
            'reason'           => 'nullable|string|max:255',
        ]);

        $code = strtoupper(trim($request->input('code')));
        $adminDiscordId = (string) $request->input('admin_discord_id');
        $reason = $request->input('reason') ?: 'Revoked by Administrator';

        $promo = DB::table('promo_codes')->where('code', $code)->first();

        if (!$promo) {
            return response()->json([
                'ok'    => false,
                'error' => "Promo code '{$code}' was not found in the database.",
            ], 404);
        }

        if ($promo->used) {
            $usedDate = $promo->used_at ? Carbon::parse($promo->used_at)->toFormattedDateString() : 'earlier';
            return response()->json([
                'ok'    => false,
                'error' => "Cannot revoke promo code '{$code}' because it has already been redeemed on {$usedDate}.",
            ], 409);
        }

        if (!empty($promo->revoked)) {
            return response()->json([
                'ok'    => false,
                'error' => "Promo code '{$code}' is already revoked.",
            ], 400);
        }

        try {
            DB::table('promo_codes')->where('code', $code)->update([
                'revoked'               => 1,
                'revoked_at'            => now(),
                'revoked_by_discord_id' => $adminDiscordId,
                'revoke_reason'         => $reason,
            ]);

            try {
                \Convoy\Facades\Activity::event('admin:promo-code-revoke')
                    ->description("Admin <@{$adminDiscordId}> revoked {$promo->amount} BOLT promo code ({$code}) for <@{$promo->discord_id}> with reason: '{$reason}'")
                    ->property([
                        'code'                   => $code,
                        'amount'                 => (float) $promo->amount,
                        'target_discord_id'      => $promo->discord_id,
                        'admin_discord_id'       => $adminDiscordId,
                        'reason'                 => $reason,
                    ])
                    ->withRequestMetadata()
                    ->log();
            } catch (\Throwable $t) {}

        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Failed to revoke promo code: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => 'Database error occurred while revoking promo code: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'ok'      => true,
            'message' => "Promo code '{$code}' has been successfully revoked.",
            'promo'   => [
                'code'                  => $code,
                'amount'                => (float) $promo->amount,
                'discord_id'            => $promo->discord_id,
                'original_reason'       => $promo->reason ?? 'Admin Gift',
                'created_at'            => $promo->created_at ? Carbon::parse($promo->created_at)->toIso8601String() : null,
                'revoked_at'            => now()->toIso8601String(),
                'revoked_by_discord_id' => $adminDiscordId,
                'revoke_reason'         => $reason,
            ],
        ]);
    }

    /**
     * Admin: get all promo codes for a Discord user.
     * GET /api/bot/admin/user-promos/{discordId}
     * POST /api/bot/admin/user-promos   { discord_id }
     */
    public function getUserPromoCodes(Request $request, ?string $discordId = null): JsonResponse
    {
        $this->ensureTablesExist();

        $id = $discordId ?: $request->input('discord_id') ?: $request->input('query');
        if (empty($id)) {
            return response()->json(['ok' => false, 'error' => 'No Discord ID provided.'], 400);
        }

        if (preg_match('/<@!?(\d+)>/', $id, $matches)) {
            $id = $matches[1];
        }

        $user = User::where('discord_id', $id)->first();

        $promoQuery = DB::table('promo_codes')->orderBy('created_at', 'desc');
        if ($user) {
            $promoQuery->where(function ($q) use ($id, $user) {
                $q->where('discord_id', $id)->orWhere('user_id', $user->id);
            });
        } else {
            $promoQuery->where('discord_id', $id);
        }

        $promos = $promoQuery->take(50)->get()->map(function ($p) {
            $status = 'unclaimed';
            if ($p->used) {
                $status = 'claimed';
            } elseif (!empty($p->revoked)) {
                $status = 'revoked';
            }

            return [
                'code'                  => $p->code,
                'amount'                => (float) $p->amount,
                'status'                => $status, // unclaimed, claimed, revoked
                'used'                  => (bool) $p->used,
                'used_at'               => $p->used_at ? Carbon::parse($p->used_at)->toIso8601String() : null,
                'revoked'               => (bool) ($p->revoked ?? false),
                'revoked_at'            => !empty($p->revoked_at) ? Carbon::parse($p->revoked_at)->toIso8601String() : null,
                'revoked_by_discord_id' => $p->revoked_by_discord_id ?? null,
                'revoke_reason'         => $p->revoke_reason ?? null,
                'created_by_discord_id' => $p->created_by_discord_id,
                'reason'                => $p->reason ?? 'Admin Gift',
                'created_at'            => $p->created_at ? Carbon::parse($p->created_at)->toIso8601String() : null,
                'timestamp'             => $p->created_at ? Carbon::parse($p->created_at)->timestamp : time(),
            ];
        });

        return response()->json([
            'ok'         => true,
            'discord_id' => $id,
            'user'       => $user ? [
                'id'      => $user->id,
                'name'    => $user->name,
                'email'   => $user->email,
                'credits' => (float) ($user->credits ?? 0),
            ] : null,
            'promos'     => $promos->values(),
        ]);
    }

    // =========================================================================
    // PROMO CODE REDEMPTION
    // =========================================================================

    /**
     * Redeem a promo code.
     * POST /api/bot/promo/redeem   { code, discord_id }
     */
    public function redeemPromoCode(Request $request): JsonResponse
    {
        $request->validate([
            'code'       => 'required|string|max:32',
            'discord_id' => 'required|string|max:32',
        ]);

        $this->ensureTablesExist();

        $code      = strtoupper(trim($request->input('code')));
        $discordId = $request->input('discord_id');
        $promoAmount = 0.0;
        $newBalance = 0.0;

        try {
            DB::transaction(function () use ($code, $discordId, &$promoAmount, &$newBalance) {
                // Lock promo row for update to prevent concurrent double-redemption
                $promo = DB::table('promo_codes')->where('code', $code)->lockForUpdate()->first();

                if (!$promo) {
                    throw new \Exception('Invalid code. Please check and try again.');
                }

                if ($promo->used) {
                    throw new \Exception('This code has already been redeemed.');
                }

                if (!empty($promo->revoked)) {
                    throw new \Exception('This promo code has been revoked by an administrator and can no longer be redeemed.');
                }

                if ((string) $promo->discord_id !== (string) $discordId) {
                    throw new \Exception('This code was not issued for your Discord account.');
                }

                if (!empty($promo->created_by_discord_id) && (string) $promo->created_by_discord_id === (string) $discordId && !$this->isCeo((string) $discordId)) {
                    throw new \Exception('Staff members are strictly prohibited from redeeming promo codes created by themselves. Staff must earn BOLTs legitimately by handling and resolving client support tickets.');
                }

                // Lock user row for update to prevent race conditions on balance updates
                $user = User::where('discord_id', $discordId)->lockForUpdate()->first();

                if (!$user) {
                    throw new \Exception('Your Discord account is not linked to a Vertex panel account. Please sign in at the panel and link your Discord first.');
                }

                $promoAmount = (float) $promo->amount;

                if (($user->credits + $promoAmount) > 8000) {
                    throw new \Exception('Cannot redeem promo code: Resulting balance would exceed the 8,000 BOLTs hard cap (Current: ' . number_format($user->credits, 2) . ', Code: ' . number_format($promoAmount, 2) . ').');
                }

                $user->credits += $promoAmount;
                $user->save();
                $newBalance = (float) $user->credits;

                try {
                    $user->creditTransactions()->create([
                        'amount'       => $promoAmount,
                        'type'         => 'bonus',
                        'description'  => 'Promo Code Redemption',
                        'reference_id' => $code,
                    ]);
                } catch (\Throwable $t) {
                    \Illuminate\Support\Facades\Log::warning("Credit transaction record skipped: " . $t->getMessage());
                }

                DB::table('promo_codes')->where('code', $code)->update([
                    'used'    => 1,
                    'user_id' => $user->id,
                    'used_at' => now(),
                ]);
            });
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Failed to redeem promo code: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 400);
        }

        return response()->json([
            'ok'          => true,
            'amount'      => $promoAmount,
            'new_balance' => round($newBalance, 2),
            'message'     => "✅ Code redeemed! **{$promoAmount} credits** added to your Vertex account.",
        ]);
    }

    // =========================================================================
    // USER HISTORY — for Discord Bot /userinfo and /add_bolts commands
    // =========================================================================

    /**
     * Get comprehensive user balance, spending history, promo history, owned servers,
     * server lifecycle history, and Discord tracking stats.
     * POST /api/bot/user-history   { identifier }
     * GET  /api/bot/user-history/{identifier}
     */
    public function getUserHistory(Request $request, ?string $identifier = null): JsonResponse
    {
        $this->ensureTablesExist();

        $rawQuery = $identifier ?? $request->input('identifier') ?? $request->input('discord_id') ?? $request->input('query') ?? '';
        $query = trim((string) $rawQuery);

        if (empty($query)) {
            return response()->json(['ok' => false, 'error' => 'No user identifier provided.'], 400);
        }

        // Clean Discord mention format <@!123456> or <@123456>
        if (preg_match('/<@!?(\d+)>/', $query, $matches)) {
            $query = $matches[1];
        }

        $user = null;
        $discordId = null;

        if (is_numeric($query) && strlen($query) >= 15) {
            // Discord snowflake ID
            $discordId = $query;
            $user = User::where('discord_id', $discordId)->first();
        } elseif (is_numeric($query)) {
            // Numeric Panel ID or Discord ID
            $user = User::find((int) $query);
            if (!$user) {
                $user = User::where('discord_id', $query)->first();
                $discordId = $query;
            } else {
                $discordId = $user->discord_id;
            }
        } elseif (str_contains($query, '@')) {
            // Email search
            $user = User::where('email', $query)->first();
            if ($user && $user->discord_id) {
                $discordId = $user->discord_id;
            }
        } else {
            // Username or Discord Username search
            $user = User::where('name', 'like', "%{$query}%")
                ->orWhere('discord_username', 'like', "%{$query}%")
                ->first();
            if ($user && $user->discord_id) {
                $discordId = $user->discord_id;
            }
        }

        // Check discord stats and promo codes even if no panel user is linked yet
        $discordStats = null;
        $joined = 0;
        $left = 0;
        $fake = 0;
        $valid = 0;

        if ($discordId) {
            $statsRow = DB::table('discord_stats')->where('discord_id', $discordId)->first();
            if ($statsRow) {
                $discordStats = [
                    'messages' => (int) ($statsRow->messages ?? 0),
                    'boosts'   => (int) ($statsRow->boosts ?? 0),
                ];
            }

            $invited = DB::table('discord_invited_users')->where('inviter_discord_id', $discordId)->get();
            $joined = $invited->count();
            $left   = $invited->where('status', 'left')->count();
            $fake   = $invited->where('is_fake', true)->count();
            $valid  = $invited->where('status', 'joined')->where('is_fake', false)->count();
        }

        // Fetch promo codes issued to this discord ID or redeemed by this user
        $promoQuery = DB::table('promo_codes')->orderBy('created_at', 'desc');
        if ($user && $discordId) {
            $promoQuery->where(function ($q) use ($discordId, $user) {
                $q->where('discord_id', $discordId)->orWhere('user_id', $user->id);
            });
        } elseif ($discordId) {
            $promoQuery->where('discord_id', $discordId);
        } elseif ($user) {
            $promoQuery->where('user_id', $user->id);
        } else {
            $promoQuery->whereRaw('0 = 1');
        }
        $promoCodes = $promoQuery->take(50)->get();

        if (!$user && !$discordStats && $promoCodes->isEmpty()) {
            return response()->json([
                'ok'    => false,
                'error' => "No account or activity found for '{$rawQuery}'. Make sure the Discord account is linked or enter a valid email/ID.",
            ], 404);
        }

        // Spending History & Transactions
        $transactions = collect();
        $totalSpent = 0.0;
        $totalDeposited = 0.0;
        $totalBonus = 0.0;
        $totalPromoClaimed = 0.0;

        if ($user) {
            $allTx = DB::table('credit_transactions')
                ->where('user_id', $user->id)
                ->orderBy('id', 'desc')
                ->get();

            foreach ($allTx as $tx) {
                $amt = (float) $tx->amount;
                if ($amt < 0) {
                    $totalSpent += abs($amt);
                } elseif (in_array($tx->type, ['topup', 'deposit', 'admin_deposit'])) {
                    $totalDeposited += $amt;
                } elseif (in_array($tx->type, ['bonus', 'promo'])) {
                    $totalBonus += $amt;
                    if (str_contains(strtolower($tx->description ?? ''), 'promo')) {
                        $totalPromoClaimed += $amt;
                    }
                } else {
                    $totalDeposited += $amt;
                }
            }

            $transactions = $allTx->take(30)->map(function ($tx) {
                return [
                    'id'           => $tx->id,
                    'amount'       => (float) $tx->amount,
                    'type'         => $tx->type,
                    'description'  => $tx->description,
                    'reference_id' => $tx->reference_id,
                    'created_at'   => $tx->created_at ? Carbon::parse($tx->created_at)->toIso8601String() : null,
                    'timestamp'    => $tx->created_at ? Carbon::parse($tx->created_at)->timestamp : time(),
                ];
            });
        }

        // Owned Active Servers
        $ownedServers = collect();
        if ($user) {
            $servers = \Convoy\Models\Server::with(['node.location', 'addresses'])
                ->where('user_id', $user->id)
                ->orderBy('id', 'desc')
                ->get();

            $ownedServers = $servers->map(function ($srv) {
                $status = $srv->status ?? 'in_use';
                if ($srv->expires_at && Carbon::parse($srv->expires_at)->isPast() && $status === 'suspended') {
                    $status = 'expired';
                }

                $ramMb = $srv->memory > 100000 ? (int) round($srv->memory / (1024 * 1024)) : (int) $srv->memory;
                $diskMb = $srv->disk > 100000 ? (int) round($srv->disk / (1024 * 1024)) : (int) $srv->disk;

                $node = $srv->node;
                $location = $node?->location;
                $locationName = $location ? ($location->description ?: $location->short_code) : ($node?->name ?? 'Default Location');
                $locationCode = $location ? strtoupper($location->short_code) : 'N/A';
                $primaryAddr = $srv->getPrimaryAddress();
                $realIp = $primaryAddr?->address ?? ($node?->fqdn ?? 'N/A');

                return [
                    'id'            => $srv->id,
                    'uuid_short'    => $srv->uuid_short,
                    'vmid'          => $srv->vmid,
                    'name'          => $srv->name,
                    'hostname'      => $srv->hostname,
                    'status'        => $status, // 'in_use', 'installing', 'suspended', 'expired', 'deleting'
                    'node_id'       => $srv->node_id,
                    'node_name'     => $node?->name ?? 'Primary Node',
                    'location'      => $locationName,
                    'location_name' => $locationName,
                    'location_code' => $locationCode,
                    'location_id'   => $node?->location_id,
                    'ip'            => $realIp,
                    'memory_mb'     => $ramMb,
                    'cpu_cores'     => (float) $srv->cpu,
                    'disk_mb'       => $diskMb,
                    'description'   => $srv->description,
                    'expires_at'    => $srv->expires_at ? Carbon::parse($srv->expires_at)->toIso8601String() : null,
                    'created_at'    => $srv->created_at ? Carbon::parse($srv->created_at)->toIso8601String() : null,
                ];
            });
        }

        // Server Lifecycle History from Activity Logs
        $serverHistory = collect();
        if ($user) {
            $logs = \Convoy\Models\ActivityLog::where('actor_id', $user->id)
                ->where('actor_type', User::class)
                ->where(function ($q) {
                    $q->where('event', 'like', 'server:%')
                      ->orWhere('event', 'like', 'vps:%')
                      ->orWhere('event', 'like', 'bolts:spend%');
                })
                ->orderBy('id', 'desc')
                ->take(40)
                ->get();

            $serverHistory = $logs->map(function ($log) {
                $props = $log->properties ? $log->properties->toArray() : [];
                $event = $log->event;

                $statusBadge = 'In Use';
                if (str_contains($event, 'delete')) {
                    $statusBadge = 'Deleted';
                } elseif (str_contains($event, 'suspend')) {
                    $statusBadge = 'Suspended';
                } elseif (str_contains($event, 'renew')) {
                    $statusBadge = 'Renewed';
                } elseif (str_contains($event, 'create') || str_contains($event, 'deploy')) {
                    $statusBadge = 'Deployed';
                } elseif (str_contains($event, 'power') || str_contains($event, 'reboot')) {
                    $statusBadge = 'Rebooted';
                }

                return [
                    'id'           => $log->id,
                    'event'        => $event,
                    'description'  => $log->description ?: $event,
                    'status_badge' => $statusBadge,
                    'server_name'  => $props['server_name'] ?? null,
                    'vmid'         => $props['vmid'] ?? null,
                    'plan_name'    => $props['plan_name'] ?? null,
                    'node_name'    => $props['node_name'] ?? null,
                    'cost'         => $props['cost'] ?? $props['price'] ?? $props['amount'] ?? null,
                    'properties'   => $props,
                    'created_at'   => $log->timestamp ? Carbon::parse($log->timestamp)->toIso8601String() : null,
                    'timestamp'    => $log->timestamp ? Carbon::parse($log->timestamp)->timestamp : time(),
                ];
            });
        }

        // Formatted Promo Codes list
        $promoList = $promoCodes->map(function ($p) {
            return [
                'code'                  => $p->code,
                'amount'                => (float) $p->amount,
                'used'                  => (bool) $p->used,
                'used_at'               => $p->used_at ? Carbon::parse($p->used_at)->toIso8601String() : null,
                'revoked'               => (bool) ($p->revoked ?? false),
                'revoked_at'            => !empty($p->revoked_at) ? Carbon::parse($p->revoked_at)->toIso8601String() : null,
                'revoked_by_discord_id' => $p->revoked_by_discord_id ?? null,
                'revoke_reason'         => $p->revoke_reason ?? null,
                'created_by_discord_id' => $p->created_by_discord_id,
                'reason'                => $p->reason ?? 'Admin Gift',
                'created_at'            => $p->created_at ? Carbon::parse($p->created_at)->toIso8601String() : null,
                'timestamp'             => $p->created_at ? Carbon::parse($p->created_at)->timestamp : time(),
            ];
        });

        $totalPromoGeneratedBolts = $promoCodes->sum('amount');
        $totalPromoClaimedBolts = $promoCodes->where('used', true)->sum('amount');

        return response()->json([
            'ok'      => true,
            'user'    => $user ? [
                'id'               => $user->id,
                'name'             => $user->name,
                'email'            => $user->email,
                'discord_id'       => $user->discord_id,
                'discord_username' => $user->discord_username,
                'google_email'     => $user->google_email,
                'credits'          => (float) ($user->credits ?? 0),
                'root_admin'       => (bool) ($user->root_admin ?? false),
                'created_at'       => $user->created_at ? $user->created_at->toIso8601String() : null,
                'timestamp'        => $user->created_at ? $user->created_at->timestamp : null,
            ] : null,
            'discord' => [
                'discord_id' => $discordId,
                'stats'      => $discordStats,
                'invites'    => [
                    'joined' => $joined,
                    'left'   => $left,
                    'fake'   => $fake,
                    'valid'  => $valid,
                ],
            ],
            'balance' => (float) ($user?->credits ?? 0),
            'summary' => [
                'current_balance'          => (float) ($user?->credits ?? 0),
                'total_spent'              => round($totalSpent, 2),
                'total_deposited'          => round($totalDeposited, 2),
                'total_bonus'              => round($totalBonus, 2),
                'total_promo_claimed'      => round($totalPromoClaimed > 0 ? $totalPromoClaimed : $totalPromoClaimedBolts, 2),
                'total_promo_generated'    => round($totalPromoGeneratedBolts, 2),
                'active_servers'           => $ownedServers->count(),
                'total_servers_lifetime'   => $ownedServers->count() + $serverHistory->where('status_badge', 'Deleted')->count(),
                'total_transactions'       => $transactions->count(),
                'total_promo_codes_issued' => $promoCodes->count(),
            ],
            'spending_history' => $transactions->values(),
            'promo_history'    => $promoList->values(),
            'owned_servers'    => $ownedServers->values(),
            'server_history'   => $serverHistory->values(),
        ]);
    }

    /**
     * Look up detailed info on a transaction / reference ID.
     * GET /api/bot/transaction/{identifier} or POST /api/bot/transaction
     */
    /**
     * Look up detailed info on a transaction / reference ID / promo code / server.
     * Universal Smart Lookup: supports TX#123, #123, 123, RENEW-XXXX, DEPLOY-XXXX,
     * PROMO-XXXX, VMID, UUID, server names, and activity logs.
     * GET /api/bot/transaction/{identifier} or POST /api/bot/transaction
     */
    public function getTransactionDetails(Request $request, ?string $identifier = null): JsonResponse
    {
        $this->ensureTablesExist();

        try {
            $rawQuery = trim($identifier ?? (string) $request->input('reference_id', $request->input('query', '')));
            if (empty($rawQuery)) {
                return response()->json([
                    'ok'    => false,
                    'error' => 'Please provide a transaction ID, reference ID, promo code, or server identifier.',
                ], 422);
            }

            // Clean prefixes for numeric queries: e.g. "TX#142", "#142", "tx-142", "TX: 142"
            $cleanNumeric = preg_replace('/^(?:tx[#\-_:\s]*|#)/i', '', $rawQuery);
            $cleanNumeric = trim($cleanNumeric);
            $numericId = is_numeric($cleanNumeric) ? (int) $cleanNumeric : null;

            // 1. Direct query in CreditTransaction (case-insensitive reference or numeric ID)
            $tx = CreditTransaction::where(function ($q) use ($rawQuery, $numericId) {
                $q->whereRaw('LOWER(reference_id) = ?', [strtolower($rawQuery)]);
                if ($numericId !== null) {
                    $q->orWhere('id', $numericId);
                }
            })->first();

            // 2. Check Promo Codes (both redeemed and unredeemed)
            $promo = null;
            if (!$tx) {
                $promo = DB::table('promo_codes')
                    ->whereRaw('LOWER(code) = ?', [strtolower($rawQuery)])
                    ->orWhereRaw('LOWER(code) = ?', [strtolower(str_replace('PROMO-', '', $rawQuery))])
                    ->first();

                if ($promo && $promo->user_id) {
                    $tx = CreditTransaction::where('user_id', $promo->user_id)
                        ->where(function ($q) use ($promo) {
                            $q->where('reference_id', $promo->code)
                              ->orWhere('description', 'like', "%{$promo->code}%");
                        })
                        ->first();
                }
            }

            // 3. Fallback: Search by Server (VMID, ID, UUID short, UUID, Name, Hostname)
            $serverMatch = null;
            if (!$tx && !$promo) {
                $serverMatch = Server::with(['node.location', 'addresses', 'user'])
                    ->where(function ($q) use ($rawQuery, $numericId) {
                        if ($numericId !== null) {
                            $q->where('vmid', $numericId)->orWhere('id', $numericId);
                        }
                        $q->orWhere('uuid_short', $rawQuery)
                          ->orWhere('uuid', $rawQuery)
                          ->orWhereRaw('LOWER(name) = ?', [strtolower($rawQuery)])
                          ->orWhereRaw('LOWER(hostname) = ?', [strtolower($rawQuery)]);
                    })
                    ->first();

                if ($serverMatch) {
                    // Find latest deployment or renewal transaction for this server
                    $tx = CreditTransaction::where('user_id', $serverMatch->user_id)
                        ->where(function ($q) use ($serverMatch) {
                            $q->where('description', 'like', "%{$serverMatch->name}%")
                              ->orWhere('description', 'like', "%{$serverMatch->uuid_short}%");
                        })
                        ->orderBy('id', 'desc')
                        ->first();
                }
            }

            // 4. Fallback: Activity Logs
            $activityLog = null;
            if (!$tx && !$promo && !$serverMatch) {
                try {
                    $activityLog = ActivityLog::where(function ($q) use ($rawQuery) {
                        $q->where('properties->reference_id', $rawQuery)
                          ->orWhere('properties->tx_id', $rawQuery)
                          ->orWhere('properties->server_name', $rawQuery)
                          ->orWhere('description', 'like', "%{$rawQuery}%");
                    })
                    ->orderBy('id', 'desc')
                    ->first();
                } catch (\Throwable $ae) {
                    Log::warning("ActivityLog query in getTransactionDetails fallback failed: " . $ae->getMessage());
                }
            }

            if (!$tx && !$promo && !$serverMatch && !$activityLog) {
                return response()->json([
                    'ok'    => false,
                    'error' => "Transaction, promo code, or server record matching '{$rawQuery}' was not found in the system.",
                ], 404);
            }

            // Resolve associated user
            /** @var User|null $user */
            $user = null;
            if ($tx && $tx->user_id) {
                $user = User::find($tx->user_id);
            } elseif ($serverMatch && $serverMatch->user) {
                $user = $serverMatch->user;
            } elseif ($promo) {
                if ($promo->user_id) {
                    $user = User::find($promo->user_id);
                } elseif (!empty($promo->discord_id)) {
                    $user = User::where('discord_id', $promo->discord_id)->first();
                }
            } elseif ($activityLog && $activityLog->actor_id) {
                $user = User::find($activityLog->actor_id);
            }

            // Extract server name from description, matched server, or activity logs
            $serverName = $serverMatch?->name;
            $desc = $tx->description ?? ($activityLog->description ?? '');
            if (!$serverName && preg_match('/(?:Deployed VPS:\s*|Renewed VPS Instance:\s*|VPS server \')([^\'|(]+)/i', $desc, $matches)) {
                $serverName = trim($matches[1]);
            }

            // Search for related activity logs
            $relatedLogs = collect();
            if ($user) {
                try {
                    $logQuery = ActivityLog::where('actor_id', $user->id)
                        ->where('actor_type', User::class);

                    if ($tx && $tx->created_at) {
                        $windowStart = Carbon::parse($tx->created_at)->subMinutes(30);
                        $windowEnd   = Carbon::parse($tx->created_at)->addMinutes(30);
                        $logQuery->whereBetween('timestamp', [$windowStart, $windowEnd]);
                    }

                    $relatedLogs = $logQuery->orderBy('id', 'desc')->take(10)->get();
                } catch (\Throwable $le) {
                    Log::warning("Related ActivityLog fetch failed: " . $le->getMessage());
                }
            }

            // Try resolving server from serverName or related logs if not already matched
            $server = $serverMatch;
            if (!$server && $serverName && $user) {
                $server = Server::with(['node.location', 'addresses'])
                    ->where('user_id', $user->id)
                    ->where(function ($q) use ($serverName) {
                        $q->where('name', $serverName)
                          ->orWhereRaw('LOWER(name) = ?', [strtolower($serverName)]);
                    })
                    ->first();
            }

            if (!$server && $user) {
                foreach ($relatedLogs as $l) {
                    $props = $l->properties ? $l->properties->toArray() : [];
                    if (!empty($props['server_name'])) {
                        $sName = $props['server_name'];
                        $server = Server::with(['node.location', 'addresses'])
                            ->where('user_id', $user->id)
                            ->where('name', $sName)
                            ->first();
                        if ($server) {
                            $serverName = $sName;
                            break;
                        }
                    }
                }
            }

            // Format Server Info
            $serverInfo = null;
            if ($server) {
                $status = $server->status ?? 'in_use';
                if ($server->expires_at && Carbon::parse($server->expires_at)->isPast() && $status === 'suspended') {
                    $status = 'expired';
                }

                $ramMb = $server->memory > 100000 ? (int) round($server->memory / (1024 * 1024)) : (int) $server->memory;
                $diskMb = $server->disk > 100000 ? (int) round($server->disk / (1024 * 1024)) : (int) $server->disk;

                $planName = 'Standard Cloud VPS';
                if (!empty($server->description) && preg_match('/Plan:\s*([^|]+)/i', $server->description, $pMatches)) {
                    $planName = trim($pMatches[1]);
                }

                $primaryAddr = $server->getPrimaryAddress();
                $realIp = $primaryAddr?->address ?? $server->node?->fqdn ?? 'N/A';
                $loc = $server->node?->location;
                $locName = $loc ? ($loc->description ?: $loc->short_code) : ($server->node?->name ?? 'Default Location');

                $serverInfo = [
                    'server_exists'       => true,
                    'id'                  => $server->id,
                    'uuid'                => $server->uuid,
                    'uuid_short'          => $server->uuid_short,
                    'vmid'                => $server->vmid,
                    'name'                => $server->name,
                    'hostname'            => $server->hostname,
                    'status'              => $status,
                    'node_name'           => $server->node?->name ?? 'Primary Node',
                    'node_ip'             => $server->node?->fqdn ?? 'N/A',
                    'location'            => $locName,
                    'ip_address'          => $realIp,
                    'ip'                  => $realIp,
                    'cpu_cores'           => (float) $server->cpu,
                    'memory_mb'           => $ramMb,
                    'disk_mb'             => $diskMb,
                    'plan_name'           => $planName,
                    'description'         => $server->description,
                    'server_created_at'   => $server->created_at ? $server->created_at->toIso8601String() : null,
                    'server_expires_at'   => $server->expires_at ? Carbon::parse($server->expires_at)->toIso8601String() : null,
                    'is_expired'          => $server->expires_at ? Carbon::parse($server->expires_at)->isPast() : false,
                    'price_when_bought'   => $tx ? abs((float) $tx->amount) : 0,
                ];
            } elseif ($serverName) {
                $createLog = null;
                $deleteLog = null;
                try {
                    $createLog = $user ? ActivityLog::where('actor_id', $user->id)
                        ->where('event', 'server:create')
                        ->where(function ($q) use ($serverName) {
                            $q->where('description', 'like', "%{$serverName}%")
                              ->orWhere('properties->server_name', $serverName);
                        })
                        ->first() : null;

                    $deleteLog = $user ? ActivityLog::where('actor_id', $user->id)
                        ->where('event', 'server:delete')
                        ->where(function ($q) use ($serverName) {
                            $q->where('description', 'like', "%{$serverName}%")
                              ->orWhere('properties->server_name', $serverName);
                        })
                        ->first() : null;
                } catch (\Throwable $e) {}

                $cProps = $createLog && $createLog->properties ? $createLog->properties->toArray() : [];
                $dProps = $deleteLog && $deleteLog->properties ? $deleteLog->properties->toArray() : [];

                $serverInfo = [
                    'server_exists'       => false,
                    'status'              => 'deleted',
                    'name'                => $serverName,
                    'vmid'                => $cProps['vmid'] ?? $dProps['vmid'] ?? null,
                    'node_name'           => $cProps['node_name'] ?? 'Primary Node',
                    'plan_name'           => $cProps['plan_name'] ?? 'VPS Plan',
                    'price_when_bought'   => (float) ($cProps['price'] ?? ($tx ? abs((float) $tx->amount) : 0)),
                    'server_created_at'   => $createLog && $createLog->timestamp ? Carbon::parse($createLog->timestamp)->toIso8601String() : null,
                    'server_deleted_at'   => $deleteLog && $deleteLog->timestamp ? Carbon::parse($deleteLog->timestamp)->toIso8601String() : null,
                    'server_expires_at'   => null,
                    'description'         => 'Deleted Cloud Server',
                ];
            }

            // Promo code information if applicable
            $promoInfo = null;
            if ($promo || ($tx && str_starts_with($tx->reference_id ?? '', 'PROMO-'))) {
                $pRecord = $promo ?: DB::table('promo_codes')->where('code', $tx->reference_id)->first();
                if ($pRecord) {
                    $promoInfo = [
                        'code'                  => $pRecord->code,
                        'amount'                => (float) $pRecord->amount,
                        'used'                  => (bool) $pRecord->used,
                        'used_at'               => $pRecord->used_at ? Carbon::parse($pRecord->used_at)->toIso8601String() : null,
                        'revoked'               => (bool) ($pRecord->revoked ?? false),
                        'revoked_at'            => !empty($pRecord->revoked_at) ? Carbon::parse($pRecord->revoked_at)->toIso8601String() : null,
                        'revoked_by_discord_id' => $pRecord->revoked_by_discord_id ?? null,
                        'revoke_reason'         => $pRecord->revoke_reason ?? null,
                        'created_by_discord_id' => $pRecord->created_by_discord_id,
                        'reason'                => $pRecord->reason ?? 'Admin Gift',
                        'created_at'            => $pRecord->created_at ? Carbon::parse($pRecord->created_at)->toIso8601String() : null,
                    ];
                }
            }

            // Collect lifecycle events
            $lifecycleLogs = $relatedLogs->map(function ($l) {
                return [
                    'event'       => $l->event,
                    'description' => $l->description,
                    'ip'          => $l->ip,
                    'properties'  => $l->properties ? $l->properties->toArray() : [],
                    'timestamp'   => $l->timestamp ? Carbon::parse($l->timestamp)->toIso8601String() : null,
                ];
            });

            $txResponse = null;
            if ($tx) {
                $txResponse = [
                    'id'           => $tx->id,
                    'reference_id' => $tx->reference_id ?: "TX#{$tx->id}",
                    'amount'       => (float) $tx->amount,
                    'type'         => $tx->type,
                    'description'  => $tx->description,
                    'created_at'   => $tx->created_at ? $tx->created_at->toIso8601String() : null,
                    'timestamp'    => $tx->created_at ? $tx->created_at->timestamp : time(),
                ];
            } elseif ($promo) {
                $txResponse = [
                    'id'           => 0,
                    'reference_id' => $promo->code,
                    'amount'       => (float) $promo->amount,
                    'type'         => 'promo',
                    'description'  => "Promo Code: " . ($promo->reason ?: 'Admin Gift'),
                    'created_at'   => $promo->created_at,
                    'timestamp'    => strtotime($promo->created_at ?: 'now'),
                ];
            } elseif ($activityLog) {
                $aProps = $activityLog->properties ? $activityLog->properties->toArray() : [];
                $txResponse = [
                    'id'           => $activityLog->id,
                    'reference_id' => $rawQuery,
                    'amount'       => (float) ($aProps['amount'] ?? $aProps['price'] ?? $aProps['cost'] ?? 0),
                    'type'         => $activityLog->event,
                    'description'  => $activityLog->description,
                    'created_at'   => $activityLog->timestamp ? Carbon::parse($activityLog->timestamp)->toIso8601String() : null,
                    'timestamp'    => $activityLog->timestamp ? Carbon::parse($activityLog->timestamp)->timestamp : time(),
                ];
            } elseif ($serverInfo) {
                $txResponse = [
                    'id'           => 0,
                    'reference_id' => $rawQuery,
                    'amount'       => -(float) ($serverInfo['price_when_bought'] ?? 0),
                    'type'         => 'server_record',
                    'description'  => "Server: {$serverInfo['name']} ({$serverInfo['plan_name']})",
                    'created_at'   => $serverInfo['server_created_at'],
                    'timestamp'    => strtotime($serverInfo['server_created_at'] ?: 'now'),
                ];
            }

            return response()->json([
                'ok'          => true,
                'transaction' => $txResponse,
                'user'        => $user ? [
                    'id'               => $user->id,
                    'name'             => $user->name,
                    'email'            => $user->email,
                    'discord_id'       => $user->discord_id,
                    'discord_username' => $user->discord_username,
                    'credits'          => (float) $user->credits,
                    'root_admin'       => (bool) $user->root_admin,
                    'created_at'       => $user->created_at ? $user->created_at->toIso8601String() : null,
                ] : null,
                'server'      => $serverInfo,
                'promo'       => $promoInfo,
                'lifecycle'   => $lifecycleLogs->values(),
            ]);
        } catch (\Throwable $e) {
            Log::error("getTransactionDetails fatal error: " . $e->getMessage() . "\n" . $e->getTraceAsString());
            return response()->json([
                'ok'    => false,
                'error' => "Internal error looking up transaction: " . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get available earn award tasks and VPS plans with prices in BOLTs.
     * GET/POST /api/bot/plans-and-rewards
     */
    public function getPlansAndRewards(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $plans = VpsPlan::orderBy('price', 'asc')->get()->map(function ($p) {
            return [
                'id'          => $p->id,
                'key'         => 'plan_' . $p->id,
                'name'        => $p->name,
                'price_bolts' => (float) $p->price,
                'amount'      => (float) $p->price,
                'cpu'         => (int) $p->cpu,
                'ram_mb'      => (int) $p->ram,
                'disk_gb'     => (int) $p->disk,
                'description' => $p->description ?? '',
                'plan_type'   => $p->plan_type ?? 'both',
                'specs_text'  => "{$p->cpu} vCPU • {$p->ram} MB RAM • {$p->disk} GB Disk",
                'type'        => 'plan',
            ];
        });

        $awardTasks = [
            [
                'key'            => 'invites_5',
                'category'       => 'invites',
                'title'          => 'VPS Nano (5 Invites)',
                'reward_bolts'   => 1000.0,
                'amount'         => 1000.0,
                'target_count'   => 5,
                'description'    => '5 invites | 1k BOLTs • 100GB Storage • 13 GB RAM DDR4 • 3 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_8',
                'category'       => 'invites',
                'title'          => 'VPS Micro (8 Invites)',
                'reward_bolts'   => 1600.0,
                'amount'         => 1600.0,
                'target_count'   => 8,
                'description'    => '8 invites | 1.6k BOLTs • 160GB Storage • 21 GB RAM DDR4 • 4 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_10',
                'category'       => 'invites',
                'title'          => 'VPS Mini (10 Invites)',
                'reward_bolts'   => 2000.0,
                'amount'         => 2000.0,
                'target_count'   => 10,
                'description'    => '10 invites | 2k BOLTs • 200GB Storage • 25 GB RAM DDR4 • 6 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_12',
                'category'       => 'invites',
                'title'          => 'VPS Small (12 Invites)',
                'reward_bolts'   => 2400.0,
                'amount'         => 2400.0,
                'target_count'   => 12,
                'description'    => '12 invites | 2.4k BOLTs • 240GB Storage • 30 GB RAM DDR4 • 6 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_15',
                'category'       => 'invites',
                'title'          => 'VPS Medium (15 Invites)',
                'reward_bolts'   => 3000.0,
                'amount'         => 3000.0,
                'target_count'   => 15,
                'description'    => '15 invites | 3k BOLTs • 300GB Storage • 32 GB RAM DDR4 • 8 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_16',
                'category'       => 'invites',
                'title'          => 'VPS Large (16 Invites)',
                'reward_bolts'   => 3200.0,
                'amount'         => 3200.0,
                'target_count'   => 16,
                'description'    => '16 invites | 3.2k BOLTs • 320GB Storage • 40 GB RAM DDR4 • 8 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_20',
                'category'       => 'invites',
                'title'          => 'VPS XL (20 Invites)',
                'reward_bolts'   => 4000.0,
                'amount'         => 4000.0,
                'target_count'   => 20,
                'description'    => '20 invites | 4k BOLTs • 400GB Storage • 50 GB RAM DDR4 • 10 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_25',
                'category'       => 'invites',
                'title'          => 'VPS XXL (25 Invites)',
                'reward_bolts'   => 5000.0,
                'amount'         => 5000.0,
                'target_count'   => 25,
                'description'    => '25 invites | 5k BOLTs • 500GB Storage • 64 GB RAM DDR4 • 10 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_30',
                'category'       => 'invites',
                'title'          => 'VPS Jumbo (30 Invites)',
                'reward_bolts'   => 6000.0,
                'amount'         => 6000.0,
                'target_count'   => 30,
                'description'    => '30 invites | 6k BOLTs • 650GB Storage • 80 GB RAM DDR4 • 12 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_40',
                'category'       => 'invites',
                'title'          => 'VPS Enterprise (40 Invites)',
                'reward_bolts'   => 8000.0,
                'amount'         => 8000.0,
                'target_count'   => 40,
                'description'    => '40 invites | 8k BOLTs • 800GB Storage • 96 GB RAM DDR4 • 16 Cores',
                'type'           => 'task',
            ],
            [
                'key'            => 'boost_1',
                'category'       => 'boosts',
                'title'          => '1× Server Boost',
                'reward_bolts'   => 3000.0,
                'amount'         => 3000.0,
                'target_count'   => 1,
                'description'    => 'Boost our Discord server 1 time',
                'type'           => 'task',
            ],
            [
                'key'            => 'boost_2',
                'category'       => 'boosts',
                'title'          => '2× Server Boosts',
                'reward_bolts'   => 5000.0,
                'amount'         => 5000.0,
                'target_count'   => 2,
                'description'    => 'Boost our Discord server 2 times',
                'type'           => 'task',
            ],
            [
                'key'            => 'messages_200',
                'category'       => 'messages',
                'title'          => '200 Messages Sent',
                'reward_bolts'   => 3000.0,
                'amount'         => 3000.0,
                'target_count'   => 200,
                'description'    => 'Send 200 messages in Discord chat channels',
                'type'           => 'task',
            ],
            [
                'key'            => 'messages_300',
                'category'       => 'messages',
                'title'          => '300 Messages Sent',
                'reward_bolts'   => 3000.0,
                'amount'         => 3000.0,
                'target_count'   => 300,
                'description'    => 'Send 300 messages in Discord chat channels',
                'type'           => 'task',
            ],
        ];

        return response()->json([
            'ok'          => true,
            'award_tasks' => $awardTasks,
            'vps_plans'   => $plans,
            'plans'       => $plans,
        ]);
    }

    /**
     * Compute dynamic verified reward eligibility for a target Discord user.
     * Checks real invite stats, boosts, message counts, and pulls all VPS plans from the dashboard.
     * POST /api/bot/user-eligibility   { discord_id }
     */
    public function getUserEligibility(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'discord_id' => 'required|string|max:32',
        ]);

        $discordId = (string) $request->input('discord_id');
        $user = User::where('discord_id', $discordId)->first();

        // 1. Live stats
        $stats = DB::table('discord_stats')->where('discord_id', $discordId)->first();
        $messageCount = $stats ? (int) $stats->messages : 0;
        $boostCount   = $stats ? (int) $stats->boosts : 0;

        // 2. Verified invites
        $validInvites = (int) DB::table('discord_invited_users')
            ->where('inviter_discord_id', $discordId)
            ->where('is_fake', false)
            ->count();

        // 3. Previous claims (from discord_claims and promo_codes)
        $claimedKeys = collect();
        if ($user) {
            $claims = DB::table('discord_claims')->where('user_id', $user->id)->pluck('task_key');
            $claimedKeys = $claimedKeys->merge($claims);
        }
        $claimedDiscord = DB::table('discord_claims')->where('discord_id', $discordId)->pluck('task_key');
        $claimedKeys = $claimedKeys->merge($claimedDiscord)->unique();

        $claimedPromos = DB::table('promo_codes')
            ->where('discord_id', $discordId)
            ->where('revoked', false)
            ->get();

        foreach ($claimedPromos as $p) {
            $r = strtolower($p->reason ?? '');
            if (str_contains($r, '5 invite') || str_contains($r, 'nano')) $claimedKeys->push('invites_5');
            if (str_contains($r, '8 invite') || str_contains($r, 'micro')) $claimedKeys->push('invites_8');
            if (str_contains($r, '10 invite') || str_contains($r, 'mini')) $claimedKeys->push('invites_10');
            if (str_contains($r, '12 invite') || str_contains($r, 'small')) $claimedKeys->push('invites_12');
            if (str_contains($r, '15 invite') || str_contains($r, 'medium')) $claimedKeys->push('invites_15');
            if (str_contains($r, '16 invite') || str_contains($r, 'large')) $claimedKeys->push('invites_16');
            if (str_contains($r, '20 invite') || (str_contains($r, 'xl') && !str_contains($r, 'xxl'))) $claimedKeys->push('invites_20');
            if (str_contains($r, '25 invite') || str_contains($r, 'xxl')) $claimedKeys->push('invites_25');
            if (str_contains($r, '30 invite') || str_contains($r, 'jumbo')) $claimedKeys->push('invites_30');
            if (str_contains($r, '40 invite') || str_contains($r, 'enterprise')) $claimedKeys->push('invites_40');
            if (str_contains($r, '1x boost') || str_contains($r, '1 boost')) $claimedKeys->push('boost_1');
            if (str_contains($r, '2x boost') || str_contains($r, '2 boost')) $claimedKeys->push('boost_2');
            if (str_contains($r, '200 message')) $claimedKeys->push('messages_200');
            if (str_contains($r, '300 message')) $claimedKeys->push('messages_300');
        }
        $claimedKeys = $claimedKeys->unique()->values();

        // 4. All VPS Plans from the dash
        $vpsPlans = VpsPlan::orderBy('price', 'asc')->get()->map(function ($p) {
            return [
                'id'          => $p->id,
                'key'         => 'plan_' . $p->id,
                'name'        => $p->name,
                'amount'      => (float) $p->price,
                'price_bolts' => (float) $p->price,
                'cpu'         => (int) $p->cpu,
                'ram_mb'      => (int) $p->ram,
                'disk_gb'     => (int) $p->disk,
                'description' => $p->description ?? '',
                'plan_type'   => $p->plan_type ?? 'both',
                'specs_text'  => "{$p->cpu} vCPU • {$p->ram} MB RAM • {$p->disk} GB Disk",
                'type'        => 'plan',
            ];
        });

        // 5. Build Tasks List
        $tasks = [
            [
                'key'            => 'invites_5',
                'category'       => 'invites',
                'title'          => 'VPS Nano (5 Invites)',
                'amount'         => 1000,
                'target_count'   => 5,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_5'),
                'eligible'       => ($validInvites >= 5 && !$claimedKeys->contains('invites_5')),
                'requirement'    => "Requires 5 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_8',
                'category'       => 'invites',
                'title'          => 'VPS Micro (8 Invites)',
                'amount'         => 1600,
                'target_count'   => 8,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_8'),
                'eligible'       => ($validInvites >= 8 && !$claimedKeys->contains('invites_8')),
                'requirement'    => "Requires 8 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_10',
                'category'       => 'invites',
                'title'          => 'VPS Mini (10 Invites)',
                'amount'         => 2000,
                'target_count'   => 10,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_10'),
                'eligible'       => ($validInvites >= 10 && !$claimedKeys->contains('invites_10')),
                'requirement'    => "Requires 10 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_12',
                'category'       => 'invites',
                'title'          => 'VPS Small (12 Invites)',
                'amount'         => 2400,
                'target_count'   => 12,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_12'),
                'eligible'       => ($validInvites >= 12 && !$claimedKeys->contains('invites_12')),
                'requirement'    => "Requires 12 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_15',
                'category'       => 'invites',
                'title'          => 'VPS Medium (15 Invites)',
                'amount'         => 3000,
                'target_count'   => 15,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_15'),
                'eligible'       => ($validInvites >= 15 && !$claimedKeys->contains('invites_15')),
                'requirement'    => "Requires 15 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_16',
                'category'       => 'invites',
                'title'          => 'VPS Large (16 Invites)',
                'amount'         => 3200,
                'target_count'   => 16,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_16'),
                'eligible'       => ($validInvites >= 16 && !$claimedKeys->contains('invites_16')),
                'requirement'    => "Requires 16 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_20',
                'category'       => 'invites',
                'title'          => 'VPS XL (20 Invites)',
                'amount'         => 4000,
                'target_count'   => 20,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_20'),
                'eligible'       => ($validInvites >= 20 && !$claimedKeys->contains('invites_20')),
                'requirement'    => "Requires 20 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_25',
                'category'       => 'invites',
                'title'          => 'VPS XXL (25 Invites)',
                'amount'         => 5000,
                'target_count'   => 25,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_25'),
                'eligible'       => ($validInvites >= 25 && !$claimedKeys->contains('invites_25')),
                'requirement'    => "Requires 25 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_30',
                'category'       => 'invites',
                'title'          => 'VPS Jumbo (30 Invites)',
                'amount'         => 6000,
                'target_count'   => 30,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_30'),
                'eligible'       => ($validInvites >= 30 && !$claimedKeys->contains('invites_30')),
                'requirement'    => "Requires 30 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'invites_40',
                'category'       => 'invites',
                'title'          => 'VPS Enterprise (40 Invites)',
                'amount'         => 8000,
                'target_count'   => 40,
                'current_count'  => $validInvites,
                'already_claimed'=> $claimedKeys->contains('invites_40'),
                'eligible'       => ($validInvites >= 40 && !$claimedKeys->contains('invites_40')),
                'requirement'    => "Requires 40 verified invites (User has {$validInvites})",
                'type'           => 'task',
            ],
            [
                'key'            => 'boost_1',
                'category'       => 'boosts',
                'title'          => '1× Server Boost',
                'amount'         => 3000,
                'target_count'   => 1,
                'current_count'  => $boostCount,
                'already_claimed'=> $claimedKeys->contains('boost_1'),
                'eligible'       => ($boostCount >= 1 && !$claimedKeys->contains('boost_1')),
                'requirement'    => "Requires 1 active server boost (User has {$boostCount})",
                'type'           => 'task',
            ],
            [
                'key'            => 'boost_2',
                'category'       => 'boosts',
                'title'          => '2× Server Boosts',
                'amount'         => 5000,
                'target_count'   => 2,
                'current_count'  => $boostCount,
                'already_claimed'=> $claimedKeys->contains('boost_2'),
                'eligible'       => ($boostCount >= 2 && !$claimedKeys->contains('boost_2')),
                'requirement'    => "Requires 2 active server boosts (User has {$boostCount})",
                'type'           => 'task',
            ],
            [
                'key'            => 'messages_200',
                'category'       => 'messages',
                'title'          => '200 Messages Sent',
                'amount'         => 3000,
                'target_count'   => 200,
                'current_count'  => $messageCount,
                'already_claimed'=> $claimedKeys->contains('messages_200'),
                'eligible'       => ($messageCount >= 200 && !$claimedKeys->contains('messages_200')),
                'requirement'    => "Requires 200 messages in chat (User has {$messageCount})",
                'type'           => 'task',
            ],
            [
                'key'            => 'messages_300',
                'category'       => 'messages',
                'title'          => '300 Messages Sent',
                'amount'         => 3000,
                'target_count'   => 300,
                'current_count'  => $messageCount,
                'already_claimed'=> $claimedKeys->contains('messages_300'),
                'eligible'       => ($messageCount >= 300 && !$claimedKeys->contains('messages_300')),
                'requirement'    => "Requires 300 messages in chat (User has {$messageCount})",
                'type'           => 'task',
            ],
        ];

        return response()->json([
            'ok'               => true,
            'user'             => $user ? [
                'id'      => $user->id,
                'name'    => $user->name,
                'email'   => $user->email,
                'credits' => (float) $user->credits,
            ] : null,
            'stats'            => [
                'valid_invites' => $validInvites,
                'server_boosts' => $boostCount,
                'messages'      => $messageCount,
            ],
            'claimed_keys'     => $claimedKeys,
            'milestones'       => $tasks,
            'tasks'            => $tasks,
            'plans'            => $vpsPlans,
            'has_any_eligible' => collect($tasks)->contains('eligible', true),
        ]);
    }

    /**
     * CEO Command: Issue staff disciplinary strike.
     * Strike 1: Formal Warning logged.
     * Strike 2: All staff VMs stopped and suspended for 4 days.
     * Strike 3: Staff demotion (root_admin = 0) and immediate VM wipe on Proxmox + DB.
     * POST /api/bot/admin/staff-strike
     */
    public function issueStaffStrike(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'staff_discord_id'    => 'required|string|max:32',
            'strike_level'        => 'required|integer|in:1,2,3',
            'reason'              => 'required|string|max:1000',
            'admin_discord_id'    => 'required|string|max:32',
        ]);

        $staffDiscordId = (string) $validated['staff_discord_id'];
        $strikeLevel    = (int) $validated['strike_level'];
        $reason         = (string) $validated['reason'];
        $adminDiscordId = (string) $validated['admin_discord_id'];

        $staffUser = User::where('discord_id', $staffDiscordId)->first();
        $actionTaken = '';
        $vmIdsAffected = [];
        $suspendedUntil = null;

        if ($strikeLevel === 1) {
            $actionTaken = 'Formal Warning issued and recorded in audit ledger';
            try {
                \Convoy\Facades\Activity::event('admin:staff-strike-1')
                    ->description("CEO <@{$adminDiscordId}> issued Strike 1 (Formal Warning) to staff <@{$staffDiscordId}>. Reason: {$reason}")
                    ->property([
                        'strike_level'     => 1,
                        'staff_discord_id' => $staffDiscordId,
                        'staff_user_id'    => $staffUser?->id,
                        'reason'           => $reason,
                        'issued_by'        => $adminDiscordId,
                    ])
                    ->log();
            } catch (\Throwable) {}
        } elseif ($strikeLevel === 2) {
            $suspendedUntil = Carbon::now()->addDays(4);
            $actionTaken = 'Strike 2: All owned VMs stopped & suspended for 4 days';

            if ($staffUser) {
                $staffUser->suspended_until = $suspendedUntil;
                $staffUser->save();

                $servers = Server::where('user_id', $staffUser->id)->get();
                $suspensionService = app(ServerSuspensionService::class);
                $powerRepo = app(ProxmoxPowerRepository::class);

                foreach ($servers as $srv) {
                    $vmIdsAffected[] = $srv->id;
                    try {
                        $powerRepo->setServer($srv)->send(PowerAction::KILL);
                    } catch (\Throwable $pe) {
                        Log::warning("[staff-strike-2] VM kill power failed for server {$srv->id}: " . $pe->getMessage());
                    }

                    try {
                        $suspensionService->toggle($srv, SuspensionAction::SUSPEND);
                    } catch (\Throwable $se) {
                        $srv->update(['status' => Status::SUSPENDED->value, 'suspended_at' => Carbon::now()]);
                    }
                }
            }

            try {
                \Convoy\Facades\Activity::event('admin:staff-strike-2')
                    ->description("CEO <@{$adminDiscordId}> issued Strike 2 to staff <@{$staffDiscordId}>: Stopped and suspended " . count($vmIdsAffected) . " VM(s) for 4 days. Reason: {$reason}")
                    ->property([
                        'strike_level'     => 2,
                        'staff_discord_id' => $staffDiscordId,
                        'staff_user_id'    => $staffUser?->id,
                        'vm_ids_affected'  => $vmIdsAffected,
                        'suspended_until'  => $suspendedUntil->toIso8601String(),
                        'reason'           => $reason,
                        'issued_by'        => $adminDiscordId,
                    ])
                    ->log();
            } catch (\Throwable) {}
        } elseif ($strikeLevel === 3) {
            $actionTaken = 'Strike 3: Staff privileges revoked and all owned VMs wiped permanently';

            if ($staffUser) {
                // Demote from admin
                $staffUser->root_admin = false;
                $staffUser->save();

                $servers = Server::where('user_id', $staffUser->id)->get();
                $deletionService = class_exists(ServerDeletionService::class) ? app(ServerDeletionService::class) : null;

                foreach ($servers as $srv) {
                    $vmIdsAffected[] = $srv->id;
                    try {
                        if ($deletionService) {
                            $deletionService->handle($srv);
                        } else {
                            $srv->addresses()->update(['server_id' => null]);
                            $srv->delete();
                        }
                    } catch (\Throwable $de) {
                        // Hypervisor uninstall failed -> force wipe database row
                        try {
                            $srv->addresses()->update(['server_id' => null]);
                            $srv->delete();
                        } catch (\Throwable) {}
                    }
                }
            }

            try {
                \Convoy\Facades\Activity::event('admin:staff-strike-3')
                    ->description("CEO <@{$adminDiscordId}> issued Strike 3 to staff <@{$staffDiscordId}>: Demoted staff role & wiped " . count($vmIdsAffected) . " VM(s) permanently. Reason: {$reason}")
                    ->property([
                        'strike_level'     => 3,
                        'staff_discord_id' => $staffDiscordId,
                        'staff_user_id'    => $staffUser?->id,
                        'vm_ids_wiped'     => $vmIdsAffected,
                        'reason'           => $reason,
                        'issued_by'        => $adminDiscordId,
                    ])
                    ->log();
            } catch (\Throwable) {}
        }

        $punishment = StaffPunishment::create([
            'staff_discord_id'    => $staffDiscordId,
            'staff_user_id'       => $staffUser?->id,
            'strike_level'        => $strikeLevel,
            'reason'              => $reason,
            'action_taken'        => $actionTaken,
            'vm_ids_affected'     => $vmIdsAffected,
            'suspended_until'     => $suspendedUntil,
            'issued_by_discord_id'=> $adminDiscordId,
        ]);

        return response()->json([
            'ok'               => true,
            'punishment_id'    => $punishment->id,
            'strike_level'     => $strikeLevel,
            'staff_discord_id' => $staffDiscordId,
            'staff_name'       => $staffUser?->name ?? 'Staff Member',
            'action_taken'     => $actionTaken,
            'vms_affected'     => count($vmIdsAffected),
            'suspended_until'  => $suspendedUntil ? $suspendedUntil->toIso8601String() : null,
            'reason'           => $reason,
        ]);
    }

    /**
     * Inspect staff strike records and recent actions.
     * GET /api/bot/admin/staff-audit/{discordId?} or POST /api/bot/admin/staff-audit
     */
    public function getStaffAudit(Request $request, ?string $discordId = null): JsonResponse
    {
        $this->ensureTablesExist();

        $targetDiscordId = trim((string) ($discordId ?: $request->input('discord_id', '')));

        $strikesQuery = StaffPunishment::orderBy('id', 'desc');
        if (!empty($targetDiscordId)) {
            $strikesQuery->where('staff_discord_id', $targetDiscordId);
        }
        $strikes = $strikesQuery->take(20)->get();

        $promosQuery = DB::table('promo_codes')->orderBy('id', 'desc');
        if (!empty($targetDiscordId)) {
            $promosQuery->where('created_by_discord_id', $targetDiscordId);
        }
        $promos = $promosQuery->take(20)->get();

        $actionsQuery = ActivityLog::where(function ($q) use ($targetDiscordId) {
            if (!empty($targetDiscordId)) {
                $q->where('properties->admin_discord_id', $targetDiscordId)
                  ->orWhere('properties->issued_by', $targetDiscordId)
                  ->orWhere('description', 'like', "%{$targetDiscordId}%");
            } else {
                $q->where('event', 'like', 'admin:%');
            }
        })->orderBy('id', 'desc')->take(25)->get();

        return response()->json([
            'ok'             => true,
            'target_discord' => $targetDiscordId ?: null,
            'total_strikes'  => $strikes->count(),
            'current_strike' => $strikes->max('strike_level') ?? 0,
            'strikes'        => $strikes->map(function ($s) {
                return [
                    'id'               => $s->id,
                    'strike_level'     => $s->strike_level,
                    'staff_discord_id' => $s->staff_discord_id,
                    'reason'           => $s->reason,
                    'action_taken'     => $s->action_taken,
                    'vms_affected'     => $s->vm_ids_affected ? count($s->vm_ids_affected) : 0,
                    'suspended_until'  => $s->suspended_until ? $s->suspended_until->toIso8601String() : null,
                    'unsuspended_at'   => $s->unsuspended_at ? $s->unsuspended_at->toIso8601String() : null,
                    'issued_by'        => $s->issued_by_discord_id,
                    'created_at'       => $s->created_at ? $s->created_at->toIso8601String() : null,
                ];
            }),
            'promos_issued'  => $promos->map(function ($p) {
                return [
                    'code'       => $p->code,
                    'amount'     => (float) $p->amount,
                    'used'       => (bool) $p->used,
                    'revoked'    => (bool) ($p->revoked ?? false),
                    'recipient'  => $p->discord_id,
                    'reason'     => $p->reason ?? 'Admin Gift',
                    'created_at' => $p->created_at,
                ];
            }),
            'recent_actions' => $actionsQuery->map(function ($a) {
                return [
                    'event'       => $a->event,
                    'description' => $a->description,
                    'timestamp'   => $a->timestamp ? Carbon::parse($a->timestamp)->toIso8601String() : null,
                ];
            }),
        ]);
    }

    /**
     * Sweep expired 4-day staff suspensions and automatically unsuspend their VMs.
     * POST /api/bot/admin/staff-unsuspend-sweep
     */
    public function sweepStaffSuspensions(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $expired = StaffPunishment::where('strike_level', 2)
            ->whereNull('unsuspended_at')
            ->where('suspended_until', '<=', Carbon::now())
            ->get();

        $unsuspendedCount = 0;
        $suspensionService = app(ServerSuspensionService::class);

        foreach ($expired as $punishment) {
            $user = User::where('discord_id', $punishment->staff_discord_id)->first();
            if ($user && $user->suspended_until && Carbon::parse($user->suspended_until)->isPast()) {
                $user->suspended_until = null;
                $user->save();
            }

            $vmIds = $punishment->vm_ids_affected ?? [];
            if (is_array($vmIds)) {
                $servers = Server::whereIn('id', $vmIds)->get();
                foreach ($servers as $srv) {
                    try {
                        $suspensionService->toggle($srv, SuspensionAction::UNSUSPEND);
                        $unsuspendedCount++;
                    } catch (\Throwable $e) {
                        $srv->update(['status' => null]);
                    }
                }
            }

            $punishment->unsuspended_at = Carbon::now();
            $punishment->save();
        }

        return response()->json([
            'ok'                  => true,
            'punishments_cleared' => $expired->count(),
            'vms_unsuspended'     => $unsuspendedCount,
        ]);
    }

    /**
     * Delete a VM/server by id/vmid/uuid with automatic wipe fallback if uninstall fails.
     * POST /api/bot/admin/delete-vm   { server_id, admin_discord_id, user_discord_id, force? }
     */
    public function deleteVm(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'server_id'        => 'required',
            'admin_discord_id' => 'required|string',
            'user_discord_id'  => 'required|string',
            'force'            => 'nullable|boolean',
        ]);

        $serverIdentifier = trim((string) $validated['server_id']);
        $adminDiscordId   = trim((string) $validated['admin_discord_id']);
        $userDiscordId    = trim((string) $validated['user_discord_id']);
        $forceWipeOnly    = (bool) ($validated['force'] ?? false);

        /** @var \Convoy\Models\Server|null $server */
        $server = \Convoy\Models\Server::with(['user', 'node'])
            ->where(function ($q) use ($serverIdentifier) {
                if (is_numeric($serverIdentifier)) {
                    $q->where('id', (int) $serverIdentifier)
                      ->orWhere('vmid', (int) $serverIdentifier);
                } else {
                    $q->where('uuid', $serverIdentifier)
                      ->orWhere('uuid_short', $serverIdentifier);
                }
            })
            ->first();

        if (!$server) {
            return response()->json([
                'ok'    => false,
                'error' => "Server '{$serverIdentifier}' was not found in the database.",
            ], 404);
        }

        // Capture snapshot of server metadata before deletion for certificate transcript
        $serverName = $server->name;
        $vmid       = $server->vmid;
        $serverId   = $server->id;
        $nodeName   = $server->node?->name ?? 'Primary Node';
        $nodeIp     = $server->node?->fqdn ?? 'N/A';
        $ramMb      = $server->memory > 100000 ? (int) round($server->memory / (1024 * 1024)) : (int) $server->memory;
        $diskMb     = $server->disk > 100000 ? (int) round($server->disk / (1024 * 1024)) : (int) $server->disk;
        $cpu        = (float) $server->cpu;
        $owner      = $server->user;
        $ownerName  = $owner?->name ?? 'Unknown';
        $ownerEmail = $owner?->email ?? 'Unknown';
        $ownerDisc  = $owner?->discord_id ?? $userDiscordId;

        $deletionMethod = 'standard';
        $deletionError  = null;

        // Archive server metadata before deletion for /re-give support
        try {
            if (class_exists(\Convoy\Models\ServerDeletionArchive::class)) {
                \Convoy\Models\ServerDeletionArchive::archiveServer($server, $adminDiscordId, 'vm-delete');
            }
        } catch (\Throwable $archEx) {
            \Illuminate\Support\Facades\Log::warning("ServerDeletionArchive creation warning in deleteVm for #{$serverId}: " . $archEx->getMessage());
        }

        if ($forceWipeOnly) {
            // Explicit force wipe requested
            try {
                $server->addresses()->update(['server_id' => null]);
                $server->delete();
                $deletionMethod = 'wiped';
            } catch (\Throwable $e) {
                return response()->json([
                    'ok'    => false,
                    'error' => 'Force wipe failed: ' . $e->getMessage(),
                ], 500);
            }
        } else {
            // Attempt standard uninstall via ServerDeletionService first
            try {
                $server->update(['status' => null]);
                if (class_exists('\Convoy\Services\Servers\ServerDeletionService')) {
                    $deletionService = app(\Convoy\Services\Servers\ServerDeletionService::class);
                    $deletionService->handle($server);
                    $deletionMethod = 'standard';
                } else {
                    $server->addresses()->update(['server_id' => null]);
                    $server->delete();
                    $deletionMethod = 'wiped';
                }
            } catch (\Throwable $e) {
                // If standard uninstall fails, automatically wipe it without double asking!
                $deletionError = $e->getMessage();
                \Illuminate\Support\Facades\Log::warning("Bot VM standard deletion failed for server #{$serverId} (VMID: {$vmid}): {$deletionError} — automatically falling back to wipe.");
                try {
                    $server->addresses()->update(['server_id' => null]);
                    $server->delete();
                    $deletionMethod = 'automatic_wipe_fallback';
                } catch (\Throwable $wipeEx) {
                    return response()->json([
                        'ok'    => false,
                        'error' => "Standard uninstall failed ({$deletionError}) and wipe fallback failed: " . $wipeEx->getMessage(),
                    ], 500);
                }
            }
        }

        // Log audit event to activity log
        try {
            if (class_exists('\Convoy\Facades\Activity')) {
                \Convoy\Facades\Activity::event('server:delete')
                    ->actor($owner ?? User::where('discord_id', $userDiscordId)->first() ?? User::first())
                    ->description("Deleted VPS server '{$serverName}' (VMID: {$vmid}) via Discord confirmation. Initiated by Admin <@{$adminDiscordId}>, confirmed by Owner <@{$userDiscordId}>. Method: {$deletionMethod}")
                    ->property([
                        'server_name'      => $serverName,
                        'vmid'             => $vmid,
                        'server_id'        => $serverId,
                        'node_name'        => $nodeName,
                        'admin_discord_id' => $adminDiscordId,
                        'user_discord_id'  => $userDiscordId,
                        'method'           => $deletionMethod,
                        'uninstall_error'  => $deletionError,
                    ])
                    ->withRequestMetadata()
                    ->log();
            }
        } catch (\Throwable $e) {}

        return response()->json([
            'ok'      => true,
            'message' => "Server '{$serverName}' (VMID: {$vmid}) has been successfully deleted.",
            'method'  => $deletionMethod,
            'error'   => $deletionError,
            'server'  => [
                'id'         => $serverId,
                'name'       => $serverName,
                'vmid'       => $vmid,
                'node_name'  => $nodeName,
                'ip'         => $nodeIp,
                'cpu_cores'  => $cpu,
                'memory_mb'  => $ramMb,
                'disk_mb'    => $diskMb,
                'owner_name' => $ownerName,
                'owner_email'=> $ownerEmail,
                'owner_discord_id' => $ownerDisc,
                'deleted_at' => now()->toIso8601String(),
                'timestamp'  => time(),
            ],
        ]);
    }


    // =========================================================================
    // HELPER METHODS
    // =========================================================================

    /**
     * Safely insert or increment a stats counter in discord_stats table using an atomic single query.
     */
    protected function incrementStat(string $discordId, string $column, int $amount = 1): void
    {
        if (!in_array($column, ['messages', 'boosts'], true)) {
            return;
        }

        DB::statement("
            INSERT INTO discord_stats (discord_id, messages, boosts, created_at, updated_at)
            VALUES (?, ?, ?, NOW(), NOW())
            ON DUPLICATE KEY UPDATE {$column} = {$column} + VALUES({$column}), updated_at = NOW()
        ", [
            $discordId,
            $column === 'messages' ? $amount : 0,
            $column === 'boosts' ? $amount : 0,
        ]);
    }

    /**
     * Ensure bot tables exist in the database.
     */
    protected function ensureTablesExist(): void
    {
        try {
            DB::statement("ALTER TABLE users MODIFY credits DECIMAL(16,2) NOT NULL DEFAULT 0.00");
        } catch (\Throwable $e) {}

        try {
            DB::statement("ALTER TABLE promo_codes MODIFY amount DECIMAL(16,2) NOT NULL");
        } catch (\Throwable $e) {}

        try {
            DB::statement("ALTER TABLE credit_transactions MODIFY amount DECIMAL(16,2) NOT NULL");
        } catch (\Throwable $e) {}

        if (!\Illuminate\Support\Facades\Schema::hasTable('promo_codes')) {
            try {
                \Illuminate\Support\Facades\Artisan::call('migrate', ['--force' => true]);
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('promo_codes')) {
            try {
                \Illuminate\Support\Facades\Schema::create('promo_codes', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->string('code', 32)->primary();
                    $table->string('discord_id', 32)->index();
                    $table->unsignedBigInteger('user_id')->nullable()->index();
                    $table->decimal('amount', 16, 2);
                    $table->boolean('used')->default(false)->index();
                    $table->boolean('revoked')->default(false)->index();
                    $table->string('created_by_discord_id', 32);
                    $table->string('revoked_by_discord_id', 32)->nullable();
                    $table->string('reason', 255)->nullable();
                    $table->string('revoke_reason', 255)->nullable();
                    $table->timestamp('used_at')->nullable();
                    $table->timestamp('revoked_at')->nullable();
                    $table->timestamp('created_at')->useCurrent();
                });
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::error("Failed creating promo_codes table: " . $e->getMessage());
            }
        } else {
            if (!\Illuminate\Support\Facades\Schema::hasColumn('promo_codes', 'reason')) {
                try {
                    \Illuminate\Support\Facades\Schema::table('promo_codes', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->string('reason', 255)->nullable()->after('created_by_discord_id');
                    });
                } catch (\Throwable $e) {}
            }
            if (!\Illuminate\Support\Facades\Schema::hasColumn('promo_codes', 'revoked')) {
                try {
                    \Illuminate\Support\Facades\Schema::table('promo_codes', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->boolean('revoked')->default(false)->index()->after('used');
                    });
                } catch (\Throwable $e) {}
            }
            if (!\Illuminate\Support\Facades\Schema::hasColumn('promo_codes', 'revoked_at')) {
                try {
                    \Illuminate\Support\Facades\Schema::table('promo_codes', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->timestamp('revoked_at')->nullable()->after('used_at');
                    });
                } catch (\Throwable $e) {}
            }
            if (!\Illuminate\Support\Facades\Schema::hasColumn('promo_codes', 'revoked_by_discord_id')) {
                try {
                    \Illuminate\Support\Facades\Schema::table('promo_codes', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->string('revoked_by_discord_id', 32)->nullable()->after('created_by_discord_id');
                    });
                } catch (\Throwable $e) {}
            }
            if (!\Illuminate\Support\Facades\Schema::hasColumn('promo_codes', 'revoke_reason')) {
                try {
                    \Illuminate\Support\Facades\Schema::table('promo_codes', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->string('revoke_reason', 255)->nullable()->after('reason');
                    });
                } catch (\Throwable $e) {}
            }
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_stats')) {
            try {
                \Illuminate\Support\Facades\Schema::create('discord_stats', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->string('discord_id', 32)->primary();
                    $table->unsignedBigInteger('messages')->default(0);
                    $table->unsignedBigInteger('boosts')->default(0);
                    $table->timestamps();
                });
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_invites')) {
            try {
                \Illuminate\Support\Facades\Schema::create('discord_invites', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->string('code', 32)->primary();
                    $table->string('inviter_discord_id', 32);
                    $table->timestamp('created_at')->useCurrent();
                });
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_invited_users')) {
            try {
                \Illuminate\Support\Facades\Schema::create('discord_invited_users', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->string('discord_id', 32)->primary();
                    $table->string('inviter_discord_id', 32)->index();
                    $table->boolean('is_fake')->default(false);
                    $table->string('status', 16)->default('joined');
                    $table->timestamp('created_at')->useCurrent();
                });
            } catch (\Throwable $e) {}
        }

        if (\Illuminate\Support\Facades\Schema::hasTable('users')) {
            if (!\Illuminate\Support\Facades\Schema::hasColumn('users', 'suspended_until')) {
                try {
                    \Illuminate\Support\Facades\Schema::table('users', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->timestamp('suspended_until')->nullable()->after('remember_token');
                        $table->string('suspension_reason', 255)->nullable()->after('suspended_until');
                    });
                } catch (\Throwable $e) {}
            }
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('abuser_records')) {
            try {
                \Illuminate\Support\Facades\Schema::create('abuser_records', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->unsignedBigInteger('user_id')->nullable()->index();
                    $table->string('discord_id', 64)->nullable()->index();
                    $table->string('username', 128)->nullable();
                    $table->string('email', 191)->nullable();
                    $table->text('reasons')->nullable();
                    $table->string('status', 32)->default('flagged');
                    $table->decimal('old_balance', 16, 2)->default(0.00);
                    $table->decimal('new_balance', 16, 2)->default(0.00);
                    $table->integer('servers_wiped')->default(0);
                    $table->boolean('is_suspended')->default(false);
                    $table->timestamp('suspended_until')->nullable();
                    $table->string('suspension_reason', 255)->nullable();
                    $table->string('action_by_admin', 64)->nullable();
                    $table->text('notes')->nullable();
                    $table->timestamps();
                });
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('booster_abuse_trackers')) {
            try {
                \Illuminate\Support\Facades\Schema::create('booster_abuse_trackers', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->unsignedBigInteger('user_id')->index();
                    $table->string('discord_id', 32)->index();
                    $table->boolean('is_actively_boosting')->default(false);
                    $table->timestamp('boost_removed_at')->nullable();
                    $table->timestamp('freeze_due_at')->nullable();
                    $table->timestamp('wipe_due_at')->nullable();
                    $table->timestamp('notice_sent_at')->nullable();
                    $table->timestamp('frozen_at')->nullable();
                    $table->timestamp('punished_at')->nullable();
                    $table->string('punished_by_discord_id', 32)->nullable();
                    $table->boolean('is_left_server')->default(false);
                    $table->boolean('is_booster_blacklisted')->default(false);
                    $table->string('status', 32)->default('active_booster');
                    $table->timestamps();

                    $table->index(['is_actively_boosting', 'status']);
                    $table->index(['freeze_due_at', 'status']);
                    $table->index(['wipe_due_at', 'status']);
                });
            } catch (\Throwable $e) {}
        } else {
            try {
                if (!\Illuminate\Support\Facades\Schema::hasColumn('booster_abuse_trackers', 'wipe_due_at')) {
                    \Illuminate\Support\Facades\Schema::table('booster_abuse_trackers', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->timestamp('wipe_due_at')->nullable()->after('freeze_due_at');
                        $table->index(['wipe_due_at', 'status']);
                    });
                }
                if (!\Illuminate\Support\Facades\Schema::hasColumn('booster_abuse_trackers', 'is_left_server')) {
                    \Illuminate\Support\Facades\Schema::table('booster_abuse_trackers', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->boolean('is_left_server')->default(false)->after('punished_by_discord_id');
                    });
                }
                if (!\Illuminate\Support\Facades\Schema::hasColumn('booster_abuse_trackers', 'is_booster_blacklisted')) {
                    \Illuminate\Support\Facades\Schema::table('booster_abuse_trackers', function (\Illuminate\Database\Schema\Blueprint $table) {
                        $table->boolean('is_booster_blacklisted')->default(false)->after('is_left_server');
                    });
                }
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('staff_punishments')) {
            try {
                \Illuminate\Support\Facades\Schema::create('staff_punishments', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->string('staff_discord_id', 32)->index();
                    $table->unsignedBigInteger('staff_user_id')->nullable()->index();
                    $table->tinyInteger('strike_level')->comment('1=Warning, 2=Suspension, 3=Demotion & Wipe');
                    $table->text('reason');
                    $table->string('action_taken', 255);
                    $table->json('vm_ids_affected')->nullable();
                    $table->timestamp('suspended_until')->nullable()->index();
                    $table->timestamp('unsuspended_at')->nullable()->index();
                    $table->string('issued_by_discord_id', 32)->index();
                    $table->timestamps();
                });
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('support_tickets')) {
            try {
                \Illuminate\Support\Facades\Schema::create('support_tickets', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->string('ticket_channel_id', 64)->unique();
                    $table->unsignedInteger('ticket_number')->nullable()->index();
                    $table->string('user_discord_id', 32)->index();
                    $table->string('user_username', 64)->nullable();
                    $table->string('category', 64)->default('general_support')->index();
                    $table->string('status', 32)->default('open')->index();
                    $table->string('claimed_by_discord_id', 32)->nullable()->index();
                    $table->timestamp('claimed_at')->nullable();
                    $table->timestamp('last_staff_reply_at')->nullable();
                    $table->timestamp('last_client_reply_at')->nullable();
                    $table->timestamp('closed_at')->nullable()->index();
                    $table->string('closed_by_discord_id', 32)->nullable();
                    $table->string('close_reason', 255)->nullable();
                    $table->string('ai_audit_verdict', 16)->nullable()->index();
                    $table->decimal('ai_audit_score', 5, 2)->nullable();
                    $table->text('ai_audit_reasoning')->nullable();
                    $table->tinyInteger('rating_stars')->nullable()->index();
                    $table->decimal('bolts_awarded', 8, 2)->default(0.00);
                    $table->unsignedInteger('inactivity_drop_count')->default(0);
                    $table->unsignedInteger('takeover_count')->default(0);
                    $table->string('dropped_by_staff_id', 32)->nullable()->index();
                    $table->text('initial_reason')->nullable();
                    $table->timestamps();

                    $table->index(['status', 'created_at']);
                    $table->index(['claimed_by_discord_id', 'status']);
                });
            } catch (\Throwable $e) {}
        }

        if (\Illuminate\Support\Facades\Schema::hasTable('support_tickets')) {
            try {
                \Illuminate\Support\Facades\Schema::table('support_tickets', function (\Illuminate\Database\Schema\Blueprint $table) {
                    if (!\Illuminate\Support\Facades\Schema::hasColumn('support_tickets', 'inactivity_drop_count')) {
                        $table->unsignedInteger('inactivity_drop_count')->default(0)->after('bolts_awarded');
                    }
                    if (!\Illuminate\Support\Facades\Schema::hasColumn('support_tickets', 'takeover_count')) {
                        $table->unsignedInteger('takeover_count')->default(0)->after('inactivity_drop_count');
                    }
                    if (!\Illuminate\Support\Facades\Schema::hasColumn('support_tickets', 'dropped_by_staff_id')) {
                        $table->string('dropped_by_staff_id', 32)->nullable()->after('takeover_count')->index();
                    }
                });
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('support_ticket_transcripts')) {
            try {
                \Illuminate\Support\Facades\Schema::create('support_ticket_transcripts', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->string('ticket_channel_id', 64)->unique();
                    $table->longText('html_content')->nullable();
                    $table->mediumText('plain_text')->nullable();
                    $table->unsignedInteger('message_count')->default(0);
                    $table->unsignedInteger('file_size_bytes')->default(0);
                    $table->timestamps();
                });
            } catch (\Throwable $e) {}
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('server_deletion_archives')) {
            try {
                \Illuminate\Support\Facades\Schema::create('server_deletion_archives', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->unsignedBigInteger('server_id')->nullable()->index();
                    $table->unsignedBigInteger('user_id')->nullable()->index();
                    $table->string('discord_id', 32)->nullable()->index();
                    $table->string('name', 191);
                    $table->string('hostname', 191)->nullable();
                    $table->unsignedBigInteger('vmid')->nullable();
                    $table->unsignedBigInteger('node_id')->nullable()->index();
                    $table->string('node_name', 191)->nullable();
                    $table->string('template_uuid', 64)->nullable();
                    $table->string('template_name', 191)->nullable();
                    $table->string('plan_name', 191)->nullable();
                    $table->string('plan_tier', 32)->default('free');
                    $table->decimal('cpu', 5, 2)->default(1.00);
                    $table->unsignedBigInteger('memory_bytes')->default(1073741824);
                    $table->unsignedBigInteger('disk_bytes')->default(21474836480);
                    $table->string('description', 255)->nullable();
                    $table->timestamp('original_created_at')->nullable();
                    $table->timestamp('expires_at')->nullable();
                    $table->timestamp('activity_expires_at')->nullable();
                    $table->timestamp('deleted_at')->useCurrent();
                    $table->string('deleted_by_discord_id', 32)->nullable();
                    $table->string('deletion_method', 64)->nullable();
                    $table->json('raw_properties')->nullable();
                    $table->timestamps();

                    $table->index(['user_id', 'deleted_at']);
                    $table->index(['discord_id', 'deleted_at']);
                });
            } catch (\Throwable $e) {}
        }

        if (\Illuminate\Support\Facades\Schema::hasTable('vps_plans')) {
            try {
                $vertexPlans = [
                    ['name' => 'VPS Nano',       'ram' => 13312, 'cpu' => 3,  'disk' => 100, 'price' => 1000.00, 'plan_type' => 'both', 'description' => '5 Invites | 1k BOLTs • 100GB Storage • 13 GB RAM DDR4 • 3 Cores'],
                    ['name' => 'VPS Micro',      'ram' => 21504, 'cpu' => 4,  'disk' => 160, 'price' => 1600.00, 'plan_type' => 'both', 'description' => '8 Invites | 1.6k BOLTs • 160GB Storage • 21 GB RAM DDR4 • 4 Cores'],
                    ['name' => 'VPS Mini',       'ram' => 25600, 'cpu' => 6,  'disk' => 200, 'price' => 2000.00, 'plan_type' => 'both', 'description' => '10 Invites | 2k BOLTs • 200GB Storage • 25 GB RAM DDR4 • 6 Cores'],
                    ['name' => 'VPS Small',      'ram' => 30720, 'cpu' => 6,  'disk' => 240, 'price' => 2400.00, 'plan_type' => 'both', 'description' => '12 Invites | 2.4k BOLTs • 240GB Storage • 30 GB RAM DDR4 • 6 Cores'],
                    ['name' => 'VPS Medium',     'ram' => 32768, 'cpu' => 8,  'disk' => 300, 'price' => 3000.00, 'plan_type' => 'both', 'description' => '15 Invites | 3k BOLTs • 300GB Storage • 32 GB RAM DDR4 • 8 Cores'],
                    ['name' => 'VPS Large',      'ram' => 40960, 'cpu' => 8,  'disk' => 320, 'price' => 3200.00, 'plan_type' => 'both', 'description' => '16 Invites | 3.2k BOLTs • 320GB Storage • 40 GB RAM DDR4 • 8 Cores'],
                    ['name' => 'VPS XL',         'ram' => 51200, 'cpu' => 10, 'disk' => 400, 'price' => 4000.00, 'plan_type' => 'both', 'description' => '20 Invites | 4k BOLTs • 400GB Storage • 50 GB RAM DDR4 • 10 Cores'],
                    ['name' => 'VPS XXL',        'ram' => 65536, 'cpu' => 10, 'disk' => 500, 'price' => 5000.00, 'plan_type' => 'both', 'description' => '25 Invites | 5k BOLTs • 500GB Storage • 64 GB RAM DDR4 • 10 Cores'],
                    ['name' => 'VPS Jumbo',      'ram' => 81920, 'cpu' => 12, 'disk' => 650, 'price' => 6000.00, 'plan_type' => 'both', 'description' => '30 Invites | 6k BOLTs • 650GB Storage • 80 GB RAM DDR4 • 12 Cores'],
                    ['name' => 'VPS Enterprise', 'ram' => 98304, 'cpu' => 16, 'disk' => 800, 'price' => 8000.00, 'plan_type' => 'both', 'description' => '40 Invites | 8k BOLTs • 800GB Storage • 96 GB RAM DDR4 • 16 Cores'],
                ];
                foreach ($vertexPlans as $vp) {
                    VpsPlan::updateOrCreate(
                        ['name' => $vp['name']],
                        $vp
                    );
                }
            } catch (\Throwable $e) {}
        }
    }

    // =========================================================================
    // PTERODACTYL DEPLOY COMPLETION — called by the panel after install
    // =========================================================================

    /**
     * Receive Pterodactyl deploy completion from the panel webhook controller.
     * Panel POSTs here → we queue a Discord DM so the bot sends credentials.
     *
     * POST /api/bot/ptero-complete
     * Body: { discord_id, deploy_id, status, panel_url, admin_email,
     *         admin_password, panel_fqdn, wings_fqdn, error? }
     */
    public function pterodactylComplete(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id' => 'required|string|max:32',
            'deploy_id'  => 'required|integer',
            'status'     => 'required|string|in:complete,failed',
        ]);

        $this->ensurePteroDmQueueTable();

        DB::table('pterodactyl_dm_queue')->insert([
            'discord_id'     => $request->input('discord_id'),
            'deploy_id'      => $request->input('deploy_id'),
            'status'         => $request->input('status'),
            'panel_url'      => $request->input('panel_url'),
            'admin_email'    => $request->input('admin_email'),
            'admin_password' => $request->input('admin_password'),
            'panel_fqdn'     => $request->input('panel_fqdn'),
            'wings_fqdn'     => $request->input('wings_fqdn'),
            'error'          => $request->input('error'),
            'sent'           => false,
            'created_at'     => now(),
        ]);

        return response()->json(['ok' => true, 'queued' => true]);
    }

    private function ensurePteroDmQueueTable(): void
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('pterodactyl_dm_queue')) {
            try {
                \Illuminate\Support\Facades\Schema::create('pterodactyl_dm_queue', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->string('discord_id', 32)->index();
                    $table->unsignedInteger('deploy_id');
                    $table->string('status', 16);
                    $table->string('panel_url', 255)->nullable();
                    $table->string('admin_email', 255)->nullable();
                    $table->string('admin_password', 255)->nullable();
                    $table->string('panel_fqdn', 255)->nullable();
                    $table->string('wings_fqdn', 255)->nullable();
                    $table->text('error')->nullable();
                    $table->boolean('sent')->default(false);
                    $table->timestamp('created_at')->useCurrent();
                });
            } catch (\Throwable $e) {}
        }
    }

    /**
     * Return pending (unsent) Pterodactyl DM queue entries.
     * The bot polls this endpoint to know who to DM.
     * GET /api/bot/ptero-dm-queue
     */
    public function pterodactylDmQueue(Request $request): JsonResponse
    {
        $this->ensurePteroDmQueueTable();

        $pending = DB::table('pterodactyl_dm_queue')
            ->where('sent', false)
            ->orderBy('created_at', 'asc')
            ->limit(50)
            ->get()
            ->toArray();

        return response()->json(['pending' => $pending]);
    }

    /**
     * Mark a DM queue entry as sent so it isn't re-delivered.
     * POST /api/bot/ptero-dm-queue/mark-sent   { id }
     */
    public function pterodactylDmMarkSent(Request $request): JsonResponse
    {
        $request->validate(['id' => 'required|integer']);

        DB::table('pterodactyl_dm_queue')
            ->where('id', $request->input('id'))
            ->update(['sent' => true]);

        return response()->json(['ok' => true]);
    }

    // =========================================================================
    // BOT-INITIATED SAFE SERVER ACTIONS — called from the Discord support bot
    // All endpoints validate server ownership by matching discord_id -> user -> server.user_id
    // Only safe, non-destructive actions (power cycle + rename) are exposed.
    // =========================================================================

    /**
     * Get the live power state of a specific server owned by a Discord user.
     * GET /api/bot/server-state/{discordId}/{serverId}
     */
    public function getServerState(Request $request, string $discordId, string $serverId): JsonResponse
    {
        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json(['ok' => false, 'error' => 'No panel account linked to this Discord ID.'], 404);
        }

        $server = \Convoy\Models\Server::where('id', (int) $serverId)
            ->where('user_id', $user->id)
            ->with('node')
            ->first();

        if (!$server) {
            return response()->json(['ok' => false, 'error' => 'Server not found or not owned by this user.'], 404);
        }

        // Attempt to get live power state from Proxmox via ProxmoxServerRepository
        $powerState = 'unknown';
        try {
            if ($server->node && $server->vmid) {
                $stateData = app(\Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository::class)
                    ->setServer($server)
                    ->getState();
                $powerState = $stateData->state ?? 'unknown';
            }
        } catch (\Throwable $e) {
            // Proxmox unreachable — return unknown gracefully
            \Illuminate\Support\Facades\Log::warning('[BotAPI] getServerState: Proxmox unreachable: ' . $e->getMessage());
            $powerState = 'proxmox_unreachable';
        }

        return response()->json([
            'ok'          => true,
            'id'          => $server->id,
            'vmid'        => $server->vmid,
            'name'        => $server->name,
            'status'      => $server->status ?? 'in_use',
            'power_state' => $powerState,
        ]);
    }

    /**
     * Perform a safe power action (start / shutdown / reboot / restart) on a user's server.
     * POST /api/bot/server-action   { discord_id, server_id, action }
     * action ∈ ['start', 'shutdown', 'reboot', 'restart']
     */
    public function performServerAction(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id' => 'required|string|max:32',
            'server_id'  => 'required|integer',
            'action'     => 'required|string|in:start,shutdown,reboot,restart',
        ]);

        $discordId = (string) $request->input('discord_id');
        $serverId  = (int) $request->input('server_id');
        $action    = (string) $request->input('action');

        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json(['ok' => false, 'error' => 'No panel account linked to this Discord ID.'], 404);
        }

        $server = \Convoy\Models\Server::where('id', $serverId)
            ->where('user_id', $user->id)
            ->with('node')
            ->first();

        if (!$server) {
            return response()->json(['ok' => false, 'error' => 'Server not found or not owned by this user.'], 404);
        }

        $powerActionMap = [
            'start'    => PowerAction::START,
            'shutdown' => PowerAction::SHUTDOWN,
            'reboot'   => PowerAction::RESTART,
            'restart'  => PowerAction::RESTART,
        ];

        try {
            if (!$server->node || !$server->vmid) {
                return response()->json(['ok' => false, 'error' => 'Server node or VMID is not configured.'], 503);
            }

            app(ProxmoxPowerRepository::class)
                ->setServer($server)
                ->send($powerActionMap[$action]);

            // Log the action
            try {
                \Convoy\Facades\Activity::event('bot:server-power-action')
                    ->actor($user)
                    ->description("Discord bot performed '{$action}' on server #{$server->id} ({$server->name}) for user {$user->name} (<@{$discordId}>)")
                    ->property([
                        'server_id'  => $server->id,
                        'server_name'=> $server->name,
                        'action'     => $action,
                        'discord_id' => $discordId,
                    ])
                    ->withRequestMetadata()
                    ->log();
            } catch (\Throwable $t) {}

            return response()->json([
                'ok'      => true,
                'message' => ucfirst($action) . ' command sent to ' . $server->name . ' successfully.',
                'action'  => $action,
                'server'  => $server->name,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[BotAPI] performServerAction error: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => 'Failed to send ' . $action . ' command: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Rename a server owned by a Discord user.
     * POST /api/bot/server-rename   { discord_id, server_id, name }
     */
    public function renameServer(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id' => 'required|string|max:32',
            'server_id'  => 'required|integer',
            'name'       => 'required|string|min:1|max:40',
        ]);

        $discordId = (string) $request->input('discord_id');
        $serverId  = (int) $request->input('server_id');
        $newName   = trim((string) $request->input('name'));

        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json(['ok' => false, 'error' => 'No panel account linked to this Discord ID.'], 404);
        }

        $server = \Convoy\Models\Server::where('id', $serverId)
            ->where('user_id', $user->id)
            ->first();

        if (!$server) {
            return response()->json(['ok' => false, 'error' => 'Server not found or not owned by this user.'], 404);
        }

        $oldName = $server->name;

        try {
            DB::table('servers')->where('id', $server->id)->update(['name' => $newName]);

            try {
                \Convoy\Facades\Activity::event('bot:server-rename')
                    ->actor($user)
                    ->description("Discord bot renamed server #{$server->id} from '{$oldName}' to '{$newName}' for user {$user->name} (<@{$discordId}>)")
                    ->property([
                        'server_id' => $server->id,
                        'old_name'  => $oldName,
                        'new_name'  => $newName,
                        'discord_id'=> $discordId,
                    ])
                    ->withRequestMetadata()
                    ->log();
            } catch (\Throwable $t) {}

            return response()->json([
                'ok'   => true,
                'name' => $newName,
                'id'   => $server->id,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[BotAPI] renameServer error: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => 'Failed to rename server: ' . $e->getMessage(),
            ], 500);
        }
    }

    // =========================================================================
    // BACKUP & NODE OPERATIONS — for /backup Discord slash commands
    // =========================================================================

    /**
     * List all Proxmox nodes.
     * GET /api/bot/nodes
     */
    public function getNodes(): JsonResponse
    {
        try {
            $nodes = Node::select('id', 'name')->get();

            return response()->json([
                'ok'   => true,
                'data' => $nodes->map(fn($n) => [
                    'id'   => $n->id,
                    'name' => $n->name,
                ]),
            ]);
        } catch (\Throwable $e) {
            Log::error('[BotAPI] getNodes error: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Trigger backups for servers and push to Google Drive.
     * POST /api/bot/backup/trigger
     */
    public function triggerBackups(Request $request, BackupCreationService $backupCreationService): JsonResponse
    {
        $validated = $request->validate([
            'server_ids'   => 'nullable|array',
            'server_ids.*' => 'integer|exists:servers,id',
            'node_id'      => 'nullable|integer|exists:nodes,id',
            'tier'         => 'nullable|string|in:all,paid,free',
            'all'          => 'nullable|boolean',
            'force'        => 'nullable|boolean',
        ]);

        $query = Server::query();

        // Filter by specific server IDs
        if (!empty($validated['server_ids'])) {
            $query->whereIn('id', $validated['server_ids']);
        } else {
            // Filter by node if specified
            if (!empty($validated['node_id'])) {
                $query->where('node_id', $validated['node_id']);
            }

            // Filter by plan tier if specified
            $tier = $validated['tier'] ?? 'all';
            if ($tier === 'paid') {
                $query->where('plan_tier', 'paid');
            } elseif ($tier === 'free') {
                $query->where('plan_tier', 'free');
            }
        }

        // Respect 24h backup window unless force=true
        if (!($validated['force'] ?? true)) {
            $query->whereDoesntHave('backups', function ($q) {
                $q->where('created_at', '>', now()->subDay());
            });
        }

        $servers = $query->get();
        $dispatched = 0;
        $skipped = 0;

        foreach ($servers as $server) {
            try {
                $backupCreationService->create(
                    server         : $server,
                    name           : 'Discord Bot backup (' . now()->format('Y-m-d H:i') . ')',
                    mode           : BackupMode::SNAPSHOT,
                    compressionType: BackupCompressionType::ZSTD,
                    isLocked       : false,
                );
                $dispatched++;
            } catch (TooManyBackupsException|TooManyRequestsHttpException $e) {
                $skipped++;
                Log::warning("[BotTriggerBackups] Skipped server #{$server->id}: " . $e->getMessage());
            } catch (\Throwable $e) {
                $skipped++;
                Log::error("[BotTriggerBackups] Error on server #{$server->id}: " . $e->getMessage());
            }
        }

        return response()->json([
            'ok'         => true,
            'message'    => "Dispatched backup for {$dispatched} server(s). Skipped {$skipped}.",
            'dispatched' => $dispatched,
            'skipped'    => $skipped,
        ]);
    }

    /**
     * Update plan tier for a server (free or paid).
     * POST /api/bot/backup/set-tier
     */
    public function setServerTier(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'server_id' => 'required|integer|exists:servers,id',
            'tier'      => 'required|string|in:free,paid',
        ]);

        try {
            $server = Server::findOrFail($validated['server_id']);
            $server->update(['plan_tier' => $validated['tier']]);

            return response()->json([
                'ok'        => true,
                'server_id' => $server->id,
                'name'      => $server->name,
                'plan_tier' => $server->plan_tier,
                'message'   => "Server #{$server->id} ({$server->name}) plan tier updated to {$server->plan_tier}.",
            ]);
        } catch (\Throwable $e) {
            Log::error('[BotAPI] setServerTier error: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Inspect users who abused multiple tier claims or duplicate staff promo + dashboard claims.
     * GET /api/bot/admin/abuse-list
     */
    /**
     * Inspect users who abused multiple tier claims or duplicate staff promo + dashboard claims.
     * GET /api/bot/admin/abuse-list
     */
    public function getAbuseList(): JsonResponse
    {
        $abusers = $this->collectAbuseList();

        return response()->json([
            'ok'      => true,
            'total'   => count($abusers),
            'abusers' => $abusers,
        ]);
    }

    /**
     * Internal scanner to collect all abusive users.
     */
    protected function collectAbuseList(): array
    {
        $this->ensureTablesExist();

        $taskDefinitions = [
            'invites_5'    => ['category' => 'invites', 'target' => 5,  'reward' => 1000.0, 'title' => 'VPS Nano (5 Invites)'],
            'invites_8'    => ['category' => 'invites', 'target' => 8,  'reward' => 1600.0, 'title' => 'VPS Micro (8 Invites)'],
            'invites_10'   => ['category' => 'invites', 'target' => 10, 'reward' => 2000.0, 'title' => 'VPS Mini (10 Invites)'],
            'invites_12'   => ['category' => 'invites', 'target' => 12, 'reward' => 2400.0, 'title' => 'VPS Small (12 Invites)'],
            'invites_15'   => ['category' => 'invites', 'target' => 15, 'reward' => 3000.0, 'title' => 'VPS Medium (15 Invites)'],
            'invites_16'   => ['category' => 'invites', 'target' => 16, 'reward' => 3200.0, 'title' => 'VPS Large (16 Invites)'],
            'invites_20'   => ['category' => 'invites', 'target' => 20, 'reward' => 4000.0, 'title' => 'VPS XL (20 Invites)'],
            'invites_25'   => ['category' => 'invites', 'target' => 25, 'reward' => 5000.0, 'title' => 'VPS XXL (25 Invites)'],
            'invites_30'   => ['category' => 'invites', 'target' => 30, 'reward' => 6000.0, 'title' => 'VPS Jumbo (30 Invites)'],
            'invites_40'   => ['category' => 'invites', 'target' => 40, 'reward' => 8000.0, 'title' => 'VPS Enterprise (40 Invites)'],
            'boost_1'      => ['category' => 'boosts',  'target' => 1,  'reward' => 3000.0, 'title' => '1 Server Boost'],
            'boost_2'      => ['category' => 'boosts',  'target' => 2,  'reward' => 5000.0, 'title' => '2 Server Boosts'],
            'messages_200' => ['category' => 'messages','target' => 200,'reward' => 3000.0, 'title' => '200 Messages Sent'],
            'messages_300' => ['category' => 'messages','target' => 300,'reward' => 3000.0, 'title' => '300 Messages Sent'],
        ];

        // 1. Gather candidate user IDs efficiently using targeted criteria
        $duplicateClaimUsers = DB::table('discord_claims')
            ->select('user_id')
            ->groupBy('user_id')
            ->havingRaw('COUNT(*) > 1')
            ->pluck('user_id')
            ->toArray();

        $promoUsers = DB::table('credit_transactions')
            ->select('user_id')
            ->where(function ($q) {
                $q->whereIn('type', ['bonus', 'admin_deposit', 'topup'])
                  ->orWhere('reference_id', 'LIKE', 'LMN-%')
                  ->orWhere('reference_id', 'LIKE', 'ADMIN-%')
                  ->orWhere('description', 'LIKE', '%promo%');
            })
            ->distinct()
            ->pluck('user_id')
            ->toArray();

        $rewardUsers = DB::table('credit_transactions')
            ->select('user_id')
            ->where('type', 'discord_reward')
            ->orWhere('description', 'LIKE', '%discord task%')
            ->distinct()
            ->pluck('user_id')
            ->toArray();

        $promoRewardCollisionUsers = array_values(array_intersect($promoUsers, $rewardUsers));

        $capViolationUsers = User::where('credits', '>', 8000)->pluck('id')->toArray();

        $candidateUserIds = array_unique(array_merge($duplicateClaimUsers, $promoRewardCollisionUsers, $capViolationUsers));

        if (empty($candidateUserIds)) {
            return [];
        }

        // Bulk pre-load all users, claims, and transactions for candidate IDs (3 fast queries total)
        $users = User::with(['servers.node'])->whereIn('id', $candidateUserIds)->get()->keyBy('id');
        $allClaims = DB::table('discord_claims')
            ->whereIn('user_id', $candidateUserIds)
            ->get()
            ->groupBy('user_id');
        $allTxs = DB::table('credit_transactions')
            ->whereIn('user_id', $candidateUserIds)
            ->where('amount', '>', 0)
            ->get()
            ->groupBy('user_id');

        $abusers = [];

        foreach ($candidateUserIds as $userId) {
            /** @var User|null $user */
            $user = $users->get($userId);
            if (!$user) {
                continue;
            }

            $claims = $allClaims->get($user->id, collect());
            $txs = $allTxs->get($user->id, collect());

            $reasons = [];

            // A) Check double claims within each category (e.g. invites_15 AND invites_25)
            $claimsByCategory = [
                'invites'  => [],
                'boosts'   => [],
                'messages' => [],
            ];

            foreach ($claims as $claim) {
                $task = $taskDefinitions[$claim->task_key] ?? null;
                $cat = $task['category'] ?? 'other';
                if (isset($claimsByCategory[$cat])) {
                    $claimsByCategory[$cat][] = [
                        'task_key'     => $claim->task_key,
                        'reward_bolts' => (float) $claim->reward_bolts,
                        'title'        => $task['title'] ?? $claim->task_key,
                    ];
                }
            }

            if (count($claimsByCategory['invites']) > 1) {
                $titles = implode(' & ', array_column($claimsByCategory['invites'], 'title'));
                $reasons[] = "Duplicate Invites Claim: Claimed both {$titles}";
            }
            if (count($claimsByCategory['messages']) > 1) {
                $titles = implode(' & ', array_column($claimsByCategory['messages'], 'title'));
                $reasons[] = "Duplicate Messages Claim: Claimed both {$titles}";
            }
            if (count($claimsByCategory['boosts']) > 1) {
                $titles = implode(' & ', array_column($claimsByCategory['boosts'], 'title'));
                $reasons[] = "Duplicate Boosts Claim: Claimed both {$titles}";
            }

            // B) Check staff promo + dashboard claim collision
            $promoTxs = $txs->filter(function ($t) {
                return in_array($t->type, ['bonus', 'admin_deposit', 'topup'])
                    || str_starts_with($t->reference_id ?? '', 'LMN-')
                    || str_starts_with($t->reference_id ?? '', 'ADMIN-')
                    || str_contains(strtolower($t->description ?? ''), 'promo');
            });

            $dashTxs = $txs->filter(function ($t) {
                return $t->type === 'discord_reward' || str_contains(strtolower($t->description ?? ''), 'discord task');
            });

            foreach ($promoTxs as $pTx) {
                $matchedDash = $dashTxs->first(fn($d) => abs((float)$d->amount - (float)$pTx->amount) < 0.01);
                if ($matchedDash) {
                    $reasons[] = "Promo & Dashboard Collision: Duplicate " . number_format($pTx->amount, 0) . " BOLTs claimed via staff promo and dashboard task ({$matchedDash->reference_id})";
                    break;
                }
            }

            // C) Check if user balance exceeds hard cap 8,000 BOLTs
            if ((float) $user->credits > 8000) {
                $reasons[] = "Balance Cap Violation: Current balance (" . number_format($user->credits, 2) . " BOLTs) exceeds 8,000 hard cap";
            }

            if (!empty($reasons)) {
                // Calculate legitimate highest balance:
                $legitInvites = !empty($claimsByCategory['invites']) ? max(array_column($claimsByCategory['invites'], 'reward_bolts')) : 0.0;
                $legitBoosts  = !empty($claimsByCategory['boosts'])  ? max(array_column($claimsByCategory['boosts'], 'reward_bolts'))  : 0.0;
                $legitMessages= !empty($claimsByCategory['messages'])? max(array_column($claimsByCategory['messages'], 'reward_bolts')): 0.0;

                $legitimateBalance = min(8000.0, round($legitInvites + $legitBoosts + $legitMessages, 2));

                $servers = $user->servers->map(fn($s) => [
                    'id'        => $s->id,
                    'vmid'      => $s->vmid,
                    'name'      => $s->name,
                    'hostname'  => $s->hostname,
                    'node_id'   => $s->node_id,
                    'node_name' => $s->node?->name ?? "Node #{$s->node_id}",
                    'plan_tier' => $s->plan_tier ?? 'free',
                    'status'    => $s->status,
                ]);

                $abusers[] = [
                    'user_id'                    => $user->id,
                    'name'                       => $user->name,
                    'email'                      => $user->email,
                    'discord_id'                 => $user->discord_id,
                    'discord_username'           => $user->discord_username,
                    'current_balance'            => (float) $user->credits,
                    'legitimate_balance'         => $legitimateBalance,
                    'excess_balance'             => max(0.0, round((float) $user->credits - $legitimateBalance, 2)),
                    'reasons'                    => $reasons,
                    'active_servers_count'       => $servers->count(),
                    'servers'                    => $servers->values(),
                    'claims_count'               => $claims->count(),
                ];
            }
        }

        return $abusers;
    }

    /**
     * Execute full remediation for a single user:
     * 1. Kills & deletes all VPS instances from Proxmox VE and deletes from database.
     * 2. Recalculates legitimate reward balance and prunes duplicate claims.
     * 3. Sets new balance, applies optional suspension, logs credit transaction & abuser_records.
     */
    protected function executeRemediationForUser(
        User $user,
        string $adminDiscordId,
        bool $wipeServers = true,
        int $suspendDays = 0,
        array $reasons = []
    ): array {
        $oldBalance = (float) $user->credits;
        $wipedServers = [];

        // 1. Wipe all VPS instances (both Proxmox hypervisor & Database)
        if ($wipeServers) {
            $servers = Server::with('node')->where('user_id', $user->id)->get();

            foreach ($servers as $server) {
                $srvInfo = [
                    'id'        => $server->id,
                    'vmid'      => $server->vmid,
                    'name'      => $server->name,
                    'hostname'  => $server->hostname,
                    'node_name' => $server->node?->name ?? "Node #{$server->node_id}",
                    'proxmox_deleted' => false,
                ];

                // Direct Proxmox hypervisor delete
                try {
                    if ($server->node && $server->vmid) {
                        try {
                            app(\Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository::class)
                                ->setServer($server)
                                ->send(\Convoy\Enums\Server\PowerAction::KILL);
                        } catch (\Throwable) {}

                        app(\Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository::class)
                            ->setServer($server)
                            ->delete();

                        $srvInfo['proxmox_deleted'] = true;
                    }
                } catch (\Throwable $pe) {
                    Log::warning("[AbuseRemediation] Proxmox direct delete warning for server #{$server->id}: " . $pe->getMessage());
                }

                // Disassociate IPs, purge backups, and forcefully wipe from database immediately
                try {
                    $server->addresses()->update(['server_id' => null]);
                    $server->backups()->delete();
                    $server->delete();
                } catch (\Throwable $de) {
                    Log::error("[AbuseRemediation] Database delete error for server #{$server->id}: " . $de->getMessage());
                }

                $wipedServers[] = $srvInfo;
            }
        }

        // 2. Calculate legitimate highest balance
        $claims = DB::table('discord_claims')->where('user_id', $user->id)->get();
        $taskDefinitions = [
            'invites_5'    => ['category' => 'invites', 'reward' => 1000.0],
            'invites_8'    => ['category' => 'invites', 'reward' => 1600.0],
            'invites_10'   => ['category' => 'invites', 'reward' => 2000.0],
            'invites_12'   => ['category' => 'invites', 'reward' => 2400.0],
            'invites_15'   => ['category' => 'invites', 'reward' => 3000.0],
            'invites_16'   => ['category' => 'invites', 'reward' => 3200.0],
            'invites_20'   => ['category' => 'invites', 'reward' => 4000.0],
            'invites_25'   => ['category' => 'invites', 'reward' => 5000.0],
            'invites_30'   => ['category' => 'invites', 'reward' => 6000.0],
            'invites_40'   => ['category' => 'invites', 'reward' => 8000.0],
            'boost_1'      => ['category' => 'boosts',  'reward' => 3000.0],
            'boost_2'      => ['category' => 'boosts',  'reward' => 5000.0],
            'messages_200' => ['category' => 'messages','reward' => 3000.0],
            'messages_300' => ['category' => 'messages','reward' => 3000.0],
        ];

        $maxPerCategory = [
            'invites'  => 0.0,
            'boosts'   => 0.0,
            'messages' => 0.0,
        ];

        $highestKeyPerCategory = [];

        foreach ($claims as $claim) {
            $def = $taskDefinitions[$claim->task_key] ?? null;
            $cat = $def['category'] ?? null;
            $rew = (float) ($def['reward'] ?? $claim->reward_bolts);

            if ($cat && isset($maxPerCategory[$cat])) {
                if ($rew >= $maxPerCategory[$cat]) {
                    $maxPerCategory[$cat] = $rew;
                    $highestKeyPerCategory[$cat] = $claim->task_key;
                }
            }
        }

        // Check credit transactions if no claims or for additional promo/milestone claims
        if (array_sum($maxPerCategory) <= 0) {
            $rewardTxs = DB::table('credit_transactions')
                ->where('user_id', $user->id)
                ->where('amount', '>', 0)
                ->where(function ($q) {
                    $q->where('type', 'discord_reward')
                      ->orWhere('description', 'LIKE', '%discord%')
                      ->orWhere('description', 'LIKE', '%promo%')
                      ->orWhereIn('type', ['bonus', 'admin_deposit', 'topup']);
                })
                ->get();

            $maxTx = (float) ($rewardTxs->max('amount') ?? 0.0);
            if ($maxTx > 0) {
                $maxPerCategory['invites'] = min(5000.0, $maxTx);
            }
        }

        // Clean duplicate claims: retain only the highest claim per category
        foreach ($highestKeyPerCategory as $cat => $keepKey) {
            $catKeys = array_keys(array_filter($taskDefinitions, fn($d) => $d['category'] === $cat));
            DB::table('discord_claims')
                ->where('user_id', $user->id)
                ->whereIn('task_key', $catKeys)
                ->where('task_key', '!=', $keepKey)
                ->delete();
        }

        // Calculate legitimate balance to restore: capped at 8,000 hard limit
        $legitEarned = array_sum($maxPerCategory);
        if ($legitEarned <= 0) {
            $legitEarned = min(5000.0, max(3000.0, $oldBalance));
        }

        $newBalance = min(8000.0, round($legitEarned, 2));

        // 3. Reset User Balance & apply suspension if specified
        $user->credits = $newBalance;

        if ($suspendDays > 0) {
            $user->suspended_until = now()->addDays($suspendDays);
            $user->suspension_reason = "Suspended for {$suspendDays} days following abuse remediation";
        }
        $user->save();

        $diff = round($newBalance - $oldBalance, 2);

        // 4. Record Audit Transaction
        try {
            $user->creditTransactions()->create([
                'amount'       => $diff,
                'type'         => 'admin_remediation',
                'description'  => "Anti-Abuse Remediation: Servers wiped and balance reset from {$oldBalance} to {$newBalance} BOLTs (Admin: <@{$adminDiscordId}>)",
                'reference_id' => 'ABUSE-FIX-' . strtoupper(Str::random(6)),
            ]);
        } catch (\Throwable $t) {
            Log::warning("Credit transaction skipped in remediation: " . $t->getMessage());
        }

        // 5. Persist to abuser_records database table
        $reasons = !empty($reasons) ? $reasons : ['Reward Claim Abuse / Policy Violation'];
        try {
            DB::table('abuser_records')->updateOrInsert(
                ['user_id' => $user->id],
                [
                    'discord_id'        => $user->discord_id,
                    'username'          => $user->name,
                    'email'             => $user->email,
                    'reasons'           => json_encode($reasons),
                    'status'            => $suspendDays > 0 ? 'suspended' : 'remediated',
                    'old_balance'       => $oldBalance,
                    'new_balance'       => $newBalance,
                    'servers_wiped'     => count($wipedServers),
                    'is_suspended'      => $user->suspended_until && \Carbon\Carbon::parse($user->suspended_until)->isFuture(),
                    'suspended_until'   => $user->suspended_until,
                    'suspension_reason' => $user->suspension_reason,
                    'action_by_admin'   => $adminDiscordId,
                    'notes'             => "Remediated by <@{$adminDiscordId}> on " . now()->toDateTimeString(),
                    'updated_at'        => now(),
                    'created_at'        => now(),
                ]
            );
        } catch (\Throwable $t) {
            Log::warning("Could not persist to abuser_records: " . $t->getMessage());
        }

        try {
            \Convoy\Facades\Activity::event('admin:abuse-remediate')
                ->actor($user)
                ->description("Admin <@{$adminDiscordId}> remediated user {$user->name} (<@{$user->discord_id}>). Wiped " . count($wipedServers) . " servers and reset balance to {$newBalance} BOLTs.")
                ->property([
                    'admin_discord_id' => $adminDiscordId,
                    'user_id'          => $user->id,
                    'discord_id'       => $user->discord_id,
                    'old_balance'      => $oldBalance,
                    'new_balance'      => $newBalance,
                    'servers_wiped'    => count($wipedServers),
                    'suspended_until'  => $user->suspended_until,
                ])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $t) {}

        return [
            'user'            => [
                'id'              => $user->id,
                'name'            => $user->name,
                'email'           => $user->email,
                'discord_id'      => $user->discord_id,
                'is_suspended'    => $user->suspended_until && \Carbon\Carbon::parse($user->suspended_until)->isFuture(),
                'suspended_until' => $user->suspended_until,
            ],
            'old_balance'     => $oldBalance,
            'new_balance'     => $newBalance,
            'diff'            => $diff,
            'servers_wiped'   => count($wipedServers),
            'wiped_servers'   => $wipedServers,
        ];
    }

    /**
     * Remediate abusive user: wipe all VPS instances (Proxmox + DB) and reset balance to legitimate reward.
     * POST /api/bot/admin/abuse-remediate
     */
    public function remediateAbuse(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'user_id'          => 'nullable',
            'discord_id'       => 'nullable|string',
            'admin_discord_id' => 'required|string',
            'wipe_servers'     => 'nullable|boolean',
            'suspend_days'     => 'nullable|integer|min:0|max:365',
            'reasons'          => 'nullable|array',
        ]);

        $userId = $validated['user_id'] ?? null;
        $discordId = $validated['discord_id'] ?? null;
        $adminDiscordId = $validated['admin_discord_id'];
        $wipeServers = (bool) ($validated['wipe_servers'] ?? true);
        $suspendDays = (int) ($validated['suspend_days'] ?? 0);
        $reasons = $validated['reasons'] ?? [];

        /** @var User|null $user */
        $user = User::query()
            ->when($userId, fn($q) => $q->where('id', $userId))
            ->when($discordId, fn($q) => $q->orWhere('discord_id', $discordId))
            ->first();

        if (!$user) {
            return response()->json([
                'ok'    => false,
                'error' => "User not found for ID: '{$userId}' / Discord: '{$discordId}'.",
            ], 404);
        }

        $res = $this->executeRemediationForUser($user, $adminDiscordId, $wipeServers, $suspendDays, $reasons);

        return response()->json([
            'ok'              => true,
            'message'         => "Abuse remediation complete for {$user->name}. Wiped {$res['servers_wiped']} server(s) and set balance to {$res['new_balance']} BOLTs.",
            'user'            => $res['user'],
            'old_balance'     => $res['old_balance'],
            'new_balance'     => $res['new_balance'],
            'servers_wiped'   => $res['servers_wiped'],
            'wiped_servers'   => $res['wiped_servers'],
        ]);
    }

    /**
     * Remediate ALL abusive users at once: wipes all their VPS instances, resets balances,
     * prunes duplicate claims, and logs to abuser_records.
     * POST /api/bot/admin/abuse-remediate-all
     */
    public function remediateAllAbusers(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'admin_discord_id' => 'required|string',
            'wipe_servers'     => 'nullable|boolean',
            'suspend_days'     => 'nullable|integer|min:0|max:365',
        ]);

        $adminDiscordId = $validated['admin_discord_id'];
        $wipeServers = (bool) ($validated['wipe_servers'] ?? true);
        $suspendDays = (int) ($validated['suspend_days'] ?? 0);

        $abusers = $this->collectAbuseList();

        if (empty($abusers)) {
            return response()->json([
                'ok'                   => true,
                'message'              => 'No abusive accounts found to remediate.',
                'total_abusers'        => 0,
                'servers_wiped'        => 0,
                'total_excess_revoked' => 0.0,
                'accounts_suspended'   => 0,
                'remediated_users'     => [],
            ]);
        }

        $userIds = array_column($abusers, 'user_id');
        $users = User::with(['servers.node'])->whereIn('id', $userIds)->get()->keyBy('id');
        $reasonsMap = [];
        foreach ($abusers as $a) {
            $reasonsMap[$a['user_id']] = $a['reasons'] ?? ['Reward Claim Abuse / Policy Violation'];
        }

        $results = [];
        $totalServersWiped = 0;
        $totalExcessRevoked = 0.0;
        $totalSuspended = 0;

        foreach ($userIds as $uid) {
            /** @var User|null $user */
            $user = $users->get($uid);
            if (!$user) {
                continue;
            }

            $reasons = $reasonsMap[$uid] ?? ['Reward Claim Abuse / Policy Violation'];
            $res = $this->executeRemediationForUser($user, $adminDiscordId, $wipeServers, $suspendDays, $reasons);

            $results[] = $res;
            $totalServersWiped += $res['servers_wiped'];
            if ($res['diff'] < 0) {
                $totalExcessRevoked += abs($res['diff']);
            }
            if ($suspendDays > 0) {
                $totalSuspended++;
            }
        }

        return response()->json([
            'ok'                   => true,
            'message'              => "Batch abuse remediation complete: remediated " . count($results) . " accounts, wiped {$totalServersWiped} VPS instances, and revoked " . number_format($totalExcessRevoked, 2) . " BOLTs.",
            'total_abusers'        => count($results),
            'servers_wiped'        => $totalServersWiped,
            'total_excess_revoked' => round($totalExcessRevoked, 2),
            'accounts_suspended'   => $totalSuspended,
            'remediated_users'     => $results,
        ]);
    }

    /**
     * Get all detected and recorded abusers, their history, and suspension status.
     * GET /api/bot/admin/abusers
     */
    public function getAbusers(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $discordId = $request->query('discord_id');
        $userId = $request->query('user_id');

        $query = DB::table('abuser_records');
        if ($discordId) {
            $query->where('discord_id', $discordId);
        }
        if ($userId) {
            $query->where('user_id', $userId);
        }

        $records = $query->orderByDesc('updated_at')->get();

        $userMap = User::whereIn('id', $records->pluck('user_id')->filter())->get()->keyBy('id');

        $formatted = $records->map(function ($rec) use ($userMap) {
            $user = $userMap->get($rec->user_id);
            $suspendedUntil = $user ? $user->suspended_until : $rec->suspended_until;
            $isSuspended = $suspendedUntil && \Carbon\Carbon::parse($suspendedUntil)->isFuture();

            return [
                'id'                => $rec->id,
                'user_id'           => $rec->user_id,
                'discord_id'        => $rec->discord_id ?? ($user?->discord_id),
                'username'          => $rec->username ?? ($user?->name),
                'email'             => $rec->email ?? ($user?->email),
                'status'            => $isSuspended ? 'suspended' : $rec->status,
                'reasons'           => json_decode($rec->reasons, true) ?: [$rec->reasons],
                'old_balance'       => (float) $rec->old_balance,
                'new_balance'       => (float) $rec->new_balance,
                'servers_wiped'     => (int) $rec->servers_wiped,
                'is_suspended'      => (bool) $isSuspended,
                'suspended_until'   => $suspendedUntil,
                'suspension_reason' => $user?->suspension_reason ?? $rec->suspension_reason,
                'action_by_admin'   => $rec->action_by_admin,
                'notes'             => $rec->notes,
                'created_at'        => $rec->created_at,
                'updated_at'        => $rec->updated_at,
            ];
        });

        return response()->json([
            'ok'      => true,
            'count'   => $formatted->count(),
            'abusers' => $formatted,
        ]);
    }

    /**
     * Resolve a user safely for moderation endpoints without ever matching an unrelated row.
     */
    protected function resolveUserForModeration(mixed $userId, ?string $discordId): ?User
    {
        $hasUserId = $userId !== null && trim((string) $userId) !== '';
        $cleanDiscordId = $discordId !== null ? trim($discordId) : '';
        $hasDiscordId = $cleanDiscordId !== '';

        if (!$hasUserId && !$hasDiscordId) {
            return null;
        }

        $query = User::query();
        if ($hasUserId) {
            $query->where('id', (int) $userId);
        }
        if ($hasDiscordId) {
            $query->where('discord_id', $cleanDiscordId);
        }

        return $query->first();
    }

    /**
     * Suspend a user account from earning rewards and deploying VPS servers.
     * POST /api/bot/admin/user-suspend
     */
    public function suspendUser(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'user_id'          => 'nullable',
            'discord_id'       => 'nullable|string',
            'admin_discord_id' => 'required|string',
            'days'             => 'nullable|integer|min:1|max:365',
            'reason'           => 'nullable|string|max:255',
        ]);

        $userId = $validated['user_id'] ?? null;
        $discordId = $validated['discord_id'] ?? null;
        if (($userId === null || trim((string) $userId) === '') && trim((string) $discordId) === '') {
            return response()->json(['ok' => false, 'error' => 'Either user_id or discord_id is required.'], 422);
        }

        $days = (int) ($validated['days'] ?? 14);
        $reason = $validated['reason'] ?? "Suspended for {$days} days for policy violations";

        /** @var User|null $user */
        $user = $this->resolveUserForModeration($userId, $discordId);

        if (!$user) {
            return response()->json(['ok' => false, 'error' => 'User not found.'], 404);
        }

        $suspendedUntil = now()->addDays($days);
        $user->suspended_until = $suspendedUntil;
        $user->suspension_reason = $reason;
        $user->save();

        $abuserPayload = [
            'discord_id'        => $user->discord_id,
            'username'          => $user->name,
            'email'             => $user->email,
            'reasons'           => json_encode([$reason]),
            'status'            => 'suspended',
            'is_suspended'      => true,
            'suspended_until'   => $suspendedUntil,
            'suspension_reason' => $reason,
            'action_by_admin'   => $validated['admin_discord_id'],
            'notes'             => "Suspended for {$days} days by <@{$validated['admin_discord_id']}>",
            'updated_at'        => now(),
        ];

        $existingAbuser = DB::table('abuser_records')->where('user_id', $user->id)->first();
        if ($existingAbuser) {
            DB::table('abuser_records')->where('user_id', $user->id)->update($abuserPayload);
        } else {
            $abuserPayload['user_id'] = $user->id;
            $abuserPayload['created_at'] = now();
            DB::table('abuser_records')->insert($abuserPayload);
        }

        return response()->json([
            'ok'              => true,
            'message'         => "User {$user->name} has been suspended until " . $suspendedUntil->toDateTimeString(),
            'user_id'         => $user->id,
            'discord_id'      => $user->discord_id,
            'suspended_until' => $suspendedUntil->toDateTimeString(),
            'reason'          => $reason,
        ]);
    }

    /**
     * Unsuspend a previously suspended user account.
     * POST /api/bot/admin/user-unsuspend
     */
    public function unsuspendUser(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'user_id'          => 'nullable',
            'discord_id'       => 'nullable|string',
            'admin_discord_id' => 'required|string',
        ]);

        $userId = $validated['user_id'] ?? null;
        $discordId = $validated['discord_id'] ?? null;
        if (($userId === null || trim((string) $userId) === '') && trim((string) $discordId) === '') {
            return response()->json(['ok' => false, 'error' => 'Either user_id or discord_id is required.'], 422);
        }

        /** @var User|null $user */
        $user = $this->resolveUserForModeration($userId, $discordId);

        if (!$user) {
            return response()->json(['ok' => false, 'error' => 'User not found.'], 404);
        }

        $user->suspended_until = null;
        $user->suspension_reason = null;
        $user->save();

        DB::table('abuser_records')->where('user_id', $user->id)->update([
            'status'            => 'cleared',
            'is_suspended'      => false,
            'suspended_until'   => null,
            'suspension_reason' => null,
            'notes'             => "Unsuspended by <@{$validated['admin_discord_id']}> on " . now()->toDateTimeString(),
            'updated_at'        => now(),
        ]);

        return response()->json([
            'ok'         => true,
            'message'    => "User {$user->name} has been unsuspended.",
            'user_id'    => $user->id,
            'discord_id' => $user->discord_id,
        ]);
    }

    // =========================================================================
    // VM RELOCATION & NODE RELOCATION CONTROLS
    // =========================================================================

    /**
     * List eligible nodes for VM relocation.
     * GET /api/bot/relocation-nodes
     */
    public function getRelocationNodes(Request $request): JsonResponse
    {
        $includeAll = $request->boolean('include_all', false);

        $nodes = \Convoy\Models\Node::query()
            ->with(['location'])
            ->when(!$includeAll, function ($q) {
                $q->where(function ($sub) {
                    $sub->where('allow_relocation', true)
                        ->orWhereNull('allow_relocation');
                });
            })
            ->withCount(['servers'])
            ->get()
            ->map(function (\Convoy\Models\Node $node) {
                $freeCounts = $node->getFreeIpCounts();
                $freeIps = $freeCounts['ipv4'] + $freeCounts['ipv6'];

                $loc = $node->location;
                $locationDesc = $loc ? ($loc->description ?: $loc->short_code) : ($node->name ?? 'Default Location');
                $locationCode = $loc ? strtoupper($loc->short_code) : 'N/A';

                return [
                    'id'                    => $node->id,
                    'name'                  => $node->name,
                    'fqdn'                  => $node->fqdn,
                    'cluster'               => $node->cluster,
                    'allow_relocation'      => (bool) ($node->allow_relocation ?? true),
                    'ip_allocation_mode'    => $node->getEffectiveIpAllocationMode()->value,
                    'primary_ip_version'    => $node->getEffectivePrimaryIpVersion(),
                    'free_ips_count'        => $freeIps,
                    'free_ipv4_count'       => $freeCounts['ipv4'],
                    'free_ipv6_count'       => $freeCounts['ipv6'],
                    'servers_count'         => (int) $node->servers_count,
                    'location'              => $locationDesc,
                    'location_name'         => $locationDesc,
                    'location_code'         => $locationCode,
                    'location_id'           => $node->location_id,
                ];
            });

        return response()->json([
            'ok'    => true,
            'nodes' => $nodes,
        ]);
    }

    /**
     * Admin tool: Relocate a user's VM from one node to another.
     * POST /api/bot/admin/relocate-vm   { server_id, target_node_id, admin_discord_id, user_discord_id }
     */
    public function relocateVm(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'server_id'        => 'required',
            'target_node_id'   => 'required|integer|exists:nodes,id',
            'admin_discord_id' => 'required|string|max:32',
            'user_discord_id'  => 'required|string|max:32',
        ]);

        $serverIdentifier = trim((string) $validated['server_id']);
        $targetNodeId     = (int) $validated['target_node_id'];
        $adminDiscordId   = trim((string) $validated['admin_discord_id']);
        $userDiscordId    = trim((string) $validated['user_discord_id']);

        /** @var \Convoy\Models\Server|null $server */
        $server = \Convoy\Models\Server::with(['user', 'node.location', 'addresses'])
            ->where(function ($q) use ($serverIdentifier) {
                if (is_numeric($serverIdentifier)) {
                    $q->where('id', (int) $serverIdentifier)
                      ->orWhere('vmid', (int) $serverIdentifier);
                } else {
                    $q->where('uuid', $serverIdentifier)
                      ->orWhere('uuid_short', $serverIdentifier);
                }
            })
            ->first();

        if (!$server) {
            return response()->json([
                'ok'    => false,
                'error' => "Server '{$serverIdentifier}' was not found in the database.",
            ], 404);
        }

        /** @var \Convoy\Models\Node $targetNode */
        $targetNode = \Convoy\Models\Node::findOrFail($targetNodeId);

        try {
            /** @var \Convoy\Services\Servers\ServerRelocationService $relocationService */
            $relocationService = app(\Convoy\Services\Servers\ServerRelocationService::class);
            $result = $relocationService->handle($server, $targetNode, $adminDiscordId, $userDiscordId);

            return response()->json($result);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Relocation failed for server #{$server->id}: " . $e->getMessage(), ['exception' => $e]);

            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Admin tool: Toggle whether inbound relocations are allowed for a node.
     * POST /api/bot/admin/toggle-node-relocation   { node_identifier, enabled, admin_discord_id }
     */
    public function toggleNodeRelocation(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'node_identifier'  => 'required',
            'enabled'          => 'required|boolean',
            'admin_discord_id' => 'required|string|max:32',
        ]);

        $identifier = trim((string) $validated['node_identifier']);
        $enabled    = (bool) $validated['enabled'];

        /** @var \Convoy\Models\Node|null $node */
        $node = \Convoy\Models\Node::query()
            ->when(is_numeric($identifier), fn($q) => $q->where('id', (int) $identifier))
            ->when(!is_numeric($identifier), function ($q) use ($identifier) {
                $q->where('name', $identifier)
                  ->orWhere('fqdn', $identifier)
                  ->orWhere('name', 'LIKE', "%{$identifier}%");
            })
            ->first();

        if (!$node) {
            return response()->json([
                'ok'    => false,
                'error' => "Node '{$identifier}' was not found.",
            ], 404);
        }

        $node->update(['allow_relocation' => $enabled]);

        \Convoy\Facades\Activity::event('node:toggle-relocation')
            ->subject($node)
            ->property(['node_id' => $node->id, 'node_name' => $node->name, 'allow_relocation' => $enabled, 'admin_discord_id' => $validated['admin_discord_id']])
            ->log(($enabled ? 'Enabled' : 'Disabled') . " inbound relocations for node {$node->name} via Discord Bot");

        return response()->json([
            'ok'               => true,
            'node_id'          => $node->id,
            'node_name'        => $node->name,
            'allow_relocation' => (bool) $node->allow_relocation,
            'message'          => "Inbound relocations to **{$node->name}** are now " . ($enabled ? '✅ ENABLED' : '❌ DISABLED') . '.',
        ]);
    }

    /**
     * Get free-tier servers on a given node eligible for inactivity purge.
     * GET /api/bot/purge/servers?node_id=X
     */
    public function getServersForPurge(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'node_id' => 'required|integer|exists:nodes,id',
        ]);

        try {
            $nodeId = (int) $validated['node_id'];
            /** @var \Convoy\Models\Node $node */
            $node = \Convoy\Models\Node::findOrFail($nodeId);

            $servers = \Convoy\Models\Server::with(['user', 'node'])
                ->where('node_id', $nodeId)
                ->where(function ($query) {
                    $query->whereNull('plan_tier')
                          ->orWhere('plan_tier', '!=', 'paid');
                })
                ->get();

            $data = $servers->map(function ($server) {
                $ramMb  = (int) ($server->getRawOriginal('memory') ?? round($server->memory / 1048576));
                $diskMb = (int) ($server->getRawOriginal('disk') ?? round($server->disk / 1048576));
                $owner  = $server->user;

                return [
                    'id'                  => $server->id,
                    'name'                => $server->name,
                    'vmid'                => $server->vmid,
                    'uuid'                => $server->uuid,
                    'node_id'             => $server->node_id,
                    'node_name'           => $server->node?->name ?? 'Unknown',
                    'owner_id'            => $owner?->id,
                    'owner_name'          => $owner?->name ?? 'Unknown',
                    'owner_discord_id'    => $owner?->discord_id,
                    'cpu'                 => (float) $server->cpu,
                    'memory_mb'           => $ramMb,
                    'disk_mb'             => $diskMb,
                    'status'              => $server->status,
                    'activity_expires_at' => $server->activity_expires_at ? $server->activity_expires_at->toIso8601String() : null,
                    'created_at'          => $server->created_at ? $server->created_at->toIso8601String() : null,
                ];
            });

            return response()->json([
                'ok'        => true,
                'node_id'   => $node->id,
                'node_name' => $node->name,
                'servers'   => $data,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[BotAPI] getServersForPurge error: ' . $e->getMessage(), ['exception' => $e]);
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 500);
        }
    }

    // =========================================================================
    // GLOBAL VM REDEPLOYMENT & RESTORATION PROGRAM
    // =========================================================================

    /**
     * Get the active global redeployment rule status.
     * GET /api/bot/admin/redeploy-rule/status
     */
    public function getRedeployRuleStatus(): JsonResponse
    {
        $raw = DB::table('settings')->where('key', 'global_redeploy_rule')->value('value');
        if (!$raw) {
            return response()->json([
                'ok'     => true,
                'active' => false,
                'rule'   => null,
            ]);
        }

        $rule = json_decode($raw, true);
        if (!is_array($rule) || empty($rule['active'])) {
            return response()->json([
                'ok'     => true,
                'active' => false,
                'rule'   => null,
            ]);
        }

        $validUntil = !empty($rule['valid_until']) ? Carbon::parse($rule['valid_until']) : null;
        if ($validUntil && $validUntil->isPast()) {
            // Expired
            $rule['active'] = false;
            DB::table('settings')->where('key', 'global_redeploy_rule')->update([
                'value'      => json_encode($rule),
                'updated_at' => now(),
            ]);

            return response()->json([
                'ok'      => true,
                'active'  => false,
                'expired' => true,
                'rule'    => $rule,
            ]);
        }

        $remainingSeconds = $validUntil ? max(0, $validUntil->diffInSeconds(now())) : 0;
        $rule['remaining_seconds'] = $remainingSeconds;

        return response()->json([
            'ok'     => true,
            'active' => true,
            'rule'   => $rule,
        ]);
    }

    /**
     * Save/Activate a global redeployment rule.
     * POST /api/bot/admin/redeploy-rule/save
     */
    public function saveRedeployRule(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'source_node_ids'      => 'required|array|min:1',
            'source_node_ids.*'    => 'integer|exists:nodes,id',
            'target_node_id'       => 'required|integer|exists:nodes,id',
            'mode'                 => 'required|string|in:extended,standard',
            'extra_days'           => 'required|integer|min:0|max:365',
            'valid_duration_hours' => 'required|integer|min:1|max:720',
            'admin_discord_id'     => 'required|string|max:32',
        ]);

        $sourceNodeIds = array_map('intval', $validated['source_node_ids']);
        $targetNodeId  = (int) $validated['target_node_id'];
        $mode          = $validated['mode'];
        $extraDays     = (int) $validated['extra_days'];
        $durationHours = (int) $validated['valid_duration_hours'];
        $adminDiscId   = trim((string) $validated['admin_discord_id']);

        $sourceNodes = Node::whereIn('id', $sourceNodeIds)->pluck('name', 'id')->toArray();
        $targetNode  = Node::find($targetNodeId);

        $validUntil = Carbon::now()->addHours($durationHours);

        $ruleData = [
            'active'               => true,
            'source_node_ids'      => $sourceNodeIds,
            'source_node_names'    => array_values($sourceNodes),
            'target_node_id'       => $targetNodeId,
            'target_node_name'     => $targetNode?->name ?? "Node #{$targetNodeId}",
            'mode'                 => $mode,
            'extra_days'           => $extraDays,
            'valid_duration_hours' => $durationHours,
            'valid_until'          => $validUntil->toIso8601String(),
            'created_by_discord_id'=> $adminDiscId,
            'created_at'           => now()->toIso8601String(),
        ];

        DB::table('settings')->updateOrInsert(
            ['key' => 'global_redeploy_rule'],
            [
                'value'      => json_encode($ruleData),
                'updated_at' => now(),
            ]
        );

        return response()->json([
            'ok'      => true,
            'message' => 'Global redeployment rule activated successfully.',
            'rule'    => $ruleData,
        ]);
    }

    /**
     * Cancel/deactivate the active global redeployment rule.
     * POST /api/bot/admin/redeploy-rule/cancel
     */
    public function cancelRedeployRule(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'admin_discord_id' => 'required|string|max:32',
        ]);

        $raw = DB::table('settings')->where('key', 'global_redeploy_rule')->value('value');
        if ($raw) {
            $rule = json_decode($raw, true);
            if (is_array($rule)) {
                $rule['active'] = false;
                $rule['cancelled_by_discord_id'] = trim((string) $validated['admin_discord_id']);
                $rule['cancelled_at'] = now()->toIso8601String();

                DB::table('settings')->where('key', 'global_redeploy_rule')->update([
                    'value'      => json_encode($rule),
                    'updated_at' => now(),
                ]);
            }
        }

        return response()->json([
            'ok'      => true,
            'message' => 'Global redeployment rule has been deactivated.',
        ]);
    }

    /**
     * Directly redeploy a user\'s VM under the active global redeployment rule.
     * POST /api/bot/admin/redeploy-vm-direct   { server_id, admin_discord_id, user_discord_id }
     */
    public function redeployVmDirect(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'server_id'        => 'required',
            'admin_discord_id' => 'required|string|max:32',
            'user_discord_id'  => 'required|string|max:32',
        ]);

        // 1. Verify that an active redeployment rule is in effect
        $raw = DB::table('settings')->where('key', 'global_redeploy_rule')->value('value');
        if (!$raw) {
            return response()->json([
                'ok'    => false,
                'error' => 'No active redeployment program is currently running.',
            ], 400);
        }

        $rule = json_decode($raw, true);
        if (!is_array($rule) || empty($rule['active'])) {
            return response()->json([
                'ok'    => false,
                'error' => 'No active redeployment program is currently running.',
            ], 400);
        }

        $validUntil = !empty($rule['valid_until']) ? Carbon::parse($rule['valid_until']) : null;
        if ($validUntil && $validUntil->isPast()) {
            return response()->json([
                'ok'    => false,
                'error' => 'The global redeployment program window has expired.',
            ], 400);
        }

        $serverIdentifier = trim((string) $validated['server_id']);
        $adminDiscordId   = trim((string) $validated['admin_discord_id']);
        $userDiscordId    = trim((string) $validated['user_discord_id']);

        // 2. Fetch server
        /** @var \Convoy\Models\Server|null $server */
        $server = \Convoy\Models\Server::with(['user', 'node.location', 'addresses'])
            ->where(function ($q) use ($serverIdentifier) {
                if (is_numeric($serverIdentifier)) {
                    $q->where('id', (int) $serverIdentifier)
                      ->orWhere('vmid', (int) $serverIdentifier);
                } else {
                    $q->where('uuid', $serverIdentifier)
                      ->orWhere('uuid_short', $serverIdentifier);
                }
            })
            ->first();

        if (!$server) {
            return response()->json([
                'ok'    => false,
                'error' => "Server '{$serverIdentifier}' was not found in the database.",
            ], 404);
        }

        // 3. Verify that the server\'s node is an eligible source node
        $sourceNodeIds = array_map('intval', (array) ($rule['source_node_ids'] ?? []));
        if (!in_array((int) $server->node_id, $sourceNodeIds, true)) {
            $nodeName = $server->node?->name ?? "Node #{$server->node_id}";
            return response()->json([
                'ok'    => false,
                'error' => "Server is currently hosted on '{$nodeName}', which is not eligible for this redeployment program.",
            ], 400);
        }

        // 4. Resolve target node
        $targetNodeId = (int) ($rule['target_node_id'] ?? 0);
        /** @var \Convoy\Models\Node|null $targetNode */
        $targetNode = Node::find($targetNodeId);
        if (!$targetNode) {
            return response()->json([
                'ok'    => false,
                'error' => "Target destination node #{$targetNodeId} not found.",
            ], 500);
        }

        // 5. Execute redeployment
        try {
            /** @var \Convoy\Services\Servers\ServerDirectRedeployService $service */
            $service = app(\Convoy\Services\Servers\ServerDirectRedeployService::class);
            $mode = $rule['mode'] ?? 'standard';
            $extraDays = (int) ($rule['extra_days'] ?? 0);

            $result = $service->handle(
                $server,
                $targetNode,
                $adminDiscordId,
                $userDiscordId,
                $mode,
                $extraDays
            );

            return response()->json($result);
        } catch (\Throwable $e) {
            Log::error("Direct redeployment failed for server #{$server->id}: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    // =========================================================================
    // RE-GIVE PROGRAM (CEO TOGGLE & STAFF /re-give RESTORATION)
    // =========================================================================

    /**
     * Get the active /re-give toggle state set by the CEO.
     * GET /api/bot/admin/regive-rule/status
     */
    public function getRegiveRuleStatus(): JsonResponse
    {
        $this->ensureTablesExist();

        $raw = DB::table('settings')->where('key', 'regive_program_status')->value('value');
        if (!$raw) {
            return response()->json(['ok' => true, 'active' => false]);
        }

        $rule = json_decode($raw, true);
        if (!is_array($rule) || empty($rule['active'])) {
            return response()->json(['ok' => true, 'active' => false]);
        }

        $validUntil = !empty($rule['valid_until']) ? Carbon::parse($rule['valid_until']) : null;
        if ($validUntil && $validUntil->isPast()) {
            return response()->json([
                'ok'      => true,
                'active'  => false,
                'expired' => true,
                'rule'    => $rule,
            ]);
        }

        $rem = $validUntil ? max(0, $validUntil->diffInSeconds(Carbon::now())) : null;
        $rule['remaining_seconds'] = $rem;

        return response()->json([
            'ok'     => true,
            'active' => true,
            'rule'   => $rule,
        ]);
    }

    /**
     * Save the /re-give toggle state (CEO only).
     * POST /api/bot/admin/regive-rule/save
     */
    public function saveRegiveRule(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'active'               => 'required|boolean',
            'valid_duration_hours' => 'nullable|integer|min:0|max:720',
            'admin_discord_id'     => 'required|string|max:32',
        ]);

        $active        = (bool) $validated['active'];
        $adminDiscId   = trim((string) $validated['admin_discord_id']);
        $durationHours = (int) ($validated['valid_duration_hours'] ?? 0);

        $validUntil = ($active && $durationHours > 0)
            ? Carbon::now()->addHours($durationHours)->toIso8601String()
            : null;

        $ruleData = [
            'active'               => $active,
            'valid_duration_hours' => $durationHours,
            'valid_until'          => $validUntil,
            'enabled_by'           => $adminDiscId,
            'updated_at'           => now()->toIso8601String(),
        ];

        DB::table('settings')->updateOrInsert(
            ['key' => 'regive_program_status'],
            [
                'value'      => json_encode($ruleData),
                'updated_at' => now(),
            ]
        );

        return response()->json([
            'ok'      => true,
            'active'  => $active,
            'message' => $active ? 'Re-give program enabled successfully.' : 'Re-give program disabled.',
            'rule'    => $ruleData,
        ]);
    }

    /**
     * Fetch user's deleted VPS history (from archive table + fallback historical reconstruction).
     * GET /api/bot/admin/regive-history/{discordId}
     */
    public function getUserRegiveHistory(Request $request, ?string $discordId = null): JsonResponse
    {
        $this->ensureTablesExist();

        $queryId = $discordId ?? $request->input('discord_id') ?? $request->input('query') ?? '';
        $queryId = trim((string) $queryId);

        if (preg_match('/<@!?(\d+)>/', $queryId, $matches)) {
            $queryId = $matches[1];
        }

        if (empty($queryId)) {
            return response()->json(['ok' => false, 'error' => 'No Discord ID or user identifier provided.'], 400);
        }

        // Locate user in panel
        $user = User::where('discord_id', $queryId)->first();
        if (!$user && is_numeric($queryId)) {
            $user = User::find((int) $queryId);
            if ($user && $user->discord_id) {
                $queryId = $user->discord_id;
            }
        }

        $archives = collect();

        // 1. Fetch from server_deletion_archives table
        if (class_exists(\Convoy\Models\ServerDeletionArchive::class)) {
            $dbArchives = \Convoy\Models\ServerDeletionArchive::where(function ($q) use ($queryId, $user) {
                $q->where('discord_id', $queryId);
                if ($user) {
                    $q->orWhere('user_id', $user->id);
                }
            })
            ->orderBy('id', 'desc')
            ->take(20)
            ->get();

            foreach ($dbArchives as $arch) {
                $ramMb = $arch->memory_bytes > 100000 ? (int) round($arch->memory_bytes / (1024 * 1024)) : (int) $arch->memory_bytes;
                $diskMb = $arch->disk_bytes > 100000 ? (int) round($arch->disk_bytes / (1024 * 1024)) : (int) $arch->disk_bytes;

                $method = $arch->deletion_method ?? 'standard';
                $badge = 'deleted';
                if ($method === 'redeploy_snapshot') {
                    $badge = 'redeploy_interrupted';
                }

                $archives->push([
                    'id'                          => $arch->id,
                    'is_historical_reconstructed' => false,
                    'status_badge'                => $badge,
                    'name'                        => $arch->name,
                    'hostname'                    => $arch->hostname,
                    'vmid'                        => $arch->vmid,
                    'node_id'                     => $arch->node_id,
                    'node_name'                   => $arch->node_name ?? 'Default Node',
                    'template_uuid'               => $arch->template_uuid,
                    'template_name'               => $arch->template_name,
                    'plan_name'                   => $arch->plan_name ?? 'Standard VPS',
                    'plan_tier'                   => $arch->plan_tier ?? 'free',
                    'cpu'                         => (float) $arch->cpu,
                    'memory_mb'                   => $ramMb,
                    'disk_mb'                     => $diskMb,
                    'description'                 => $arch->description,
                    'deployed_at'                 => $arch->original_created_at ? Carbon::parse($arch->original_created_at)->toIso8601String() : ($arch->created_at ? Carbon::parse($arch->created_at)->toIso8601String() : null),
                    'deleted_at'                  => $arch->deleted_at ? Carbon::parse($arch->deleted_at)->toIso8601String() : null,
                    'last_renewed_at'             => null,
                    'renewal_count'               => 0,
                    'expires_at'                  => $arch->expires_at ? Carbon::parse($arch->expires_at)->toIso8601String() : null,
                    'activity_expires_at'         => $arch->activity_expires_at ? Carbon::parse($arch->activity_expires_at)->toIso8601String() : null,
                    'deletion_method'             => $method,
                ]);
            }
        }

        // 2. Comprehensive Reconciliation & Diff Engine: Capture all missing/unlinked, deleted, or redeploy-interrupted servers
        if ($user) {
            $activeServerNames = \Convoy\Models\Server::where('user_id', $user->id)
                ->pluck('name')
                ->map('strtolower')
                ->toArray();
            $archivedNames = $archives->pluck('name')->map('strtolower')->toArray();

            // Pull all credit transactions
            $allUserTx = DB::table('credit_transactions')
                ->where('user_id', $user->id)
                ->orderBy('id', 'desc')
                ->get();

            // Track renewals by lowercase server name
            $renewalInfoByServer = [];
            foreach ($allUserTx as $tx) {
                $desc = $tx->description ?? '';
                if (preg_match('/(?:Renewed VPS (?:Instance|server)|renewing VPS server)\s*[\'"]?([^\'"\s+]+)/i', $desc, $rm)) {
                    $rname = strtolower(trim($rm[1]));
                    if (!isset($renewalInfoByServer[$rname])) {
                        $renewalInfoByServer[$rname] = [
                            'count'        => 0,
                            'last_renewed' => Carbon::parse($tx->created_at),
                        ];
                    }
                    $renewalInfoByServer[$rname]['count']++;
                }
            }

            // Pull activity logs for server lifecycle events
            $userLogs = DB::table('activity_logs')
                ->where('actor_id', $user->id)
                ->where(function ($q) {
                    $q->where('event', 'like', 'server:%')
                      ->orWhere('event', 'like', 'bolts:spend%');
                })
                ->orderBy('id', 'desc')
                ->take(100)
                ->get();

            foreach ($userLogs as $log) {
                if ($log->event === 'server:renew' || $log->event === 'bolts:spend-renew') {
                    $props = is_string($log->properties) ? json_decode($log->properties, true) : (array) $log->properties;
                    $sName = $props['server_name'] ?? null;
                    if (!$sName && preg_match('/(?:Renewed VPS server|renewing VPS server)\s*[\'"]?([^\'",]+)/i', $log->description ?? '', $rm)) {
                        $sName = trim($rm[1]);
                    }
                    if ($sName) {
                        $rname = strtolower($sName);
                        if (!isset($renewalInfoByServer[$rname])) {
                            $renewalInfoByServer[$rname] = [
                                'count'        => 0,
                                'last_renewed' => Carbon::parse($log->timestamp ?? now()),
                            ];
                        }
                        $renewalInfoByServer[$rname]['count']++;
                    }
                }
            }

            // Update any formal archives with renewal information
            $archives->transform(function ($item) use ($renewalInfoByServer) {
                $srvLower = strtolower($item['name']);
                if (isset($renewalInfoByServer[$srvLower])) {
                    $item['renewal_count'] = $renewalInfoByServer[$srvLower]['count'];
                    $item['last_renewed_at'] = $renewalInfoByServer[$srvLower]['last_renewed']->toIso8601String();
                }
                return $item;
            });

            // Gather candidate profiles
            $candidates = [];

            // A. Inspect credit_transactions for deployments
            foreach ($allUserTx as $tx) {
                $desc = $tx->description ?? '';
                if (preg_match('/Deployed VPS:\s*([^(]+)\s*\(([^)]+)\s+on\s+([^)]+)\)/i', $desc, $matches)) {
                    $srvName  = trim($matches[1]);
                    $planName = trim($matches[2]);
                    $nodeName = trim($matches[3]);
                    $srvLower = strtolower($srvName);

                    if (in_array($srvLower, $activeServerNames, true) || in_array($srvLower, $archivedNames, true)) {
                        continue;
                    }

                    if (!isset($candidates[$srvLower])) {
                        $candidates[$srvLower] = [
                            'name'          => $srvName,
                            'plan_name'     => $planName,
                            'node_name'     => $nodeName,
                            'deployed_at'   => Carbon::parse($tx->created_at),
                            'template_name' => null,
                            'vmid'          => null,
                            'deleted_at'    => null,
                            'status_badge'  => 'missing_unlinked',
                            'tx_id'         => $tx->id,
                        ];
                    }
                }
            }

            // B. Inspect activity_logs for create/delete/purge/redeploy
            foreach ($userLogs as $log) {
                $props = is_string($log->properties) ? json_decode($log->properties, true) : (array) $log->properties;
                $logTs = Carbon::parse($log->timestamp ?? now());

                if ($log->event === 'server:create' || str_contains($log->description ?? '', 'Deployed VPS server')) {
                    $srvName = $props['server_name'] ?? null;
                    $planName = $props['plan_name'] ?? null;
                    $nodeName = $props['node_name'] ?? null;
                    $osTemplate = $props['os_template'] ?? null;
                    $vmid = $props['vmid'] ?? null;

                    if (!$srvName && preg_match('/Deployed VPS server [\'"]?([^\'",]+)[\'"]?\s*\((?:Plan:\s*([^,]+),\s*Cost:\s*[^,]+,\s*Node:\s*([^)]+))\)/i', $log->description ?? '', $cm)) {
                        $srvName  = trim($cm[1]);
                        $planName = $planName ?: trim($cm[2]);
                        $nodeName = $nodeName ?: trim($cm[3]);
                    }

                    if ($srvName) {
                        $srvLower = strtolower($srvName);
                        if (in_array($srvLower, $activeServerNames, true) || in_array($srvLower, $archivedNames, true)) {
                            continue;
                        }

                        if (!isset($candidates[$srvLower])) {
                            $candidates[$srvLower] = [
                                'name'          => $srvName,
                                'plan_name'     => $planName,
                                'node_name'     => $nodeName,
                                'deployed_at'   => $logTs,
                                'template_name' => $osTemplate,
                                'vmid'          => $vmid,
                                'deleted_at'    => null,
                                'status_badge'  => 'missing_unlinked',
                                'log_id'        => $log->id,
                            ];
                        } else {
                            if (empty($candidates[$srvLower]['template_name']) && $osTemplate) {
                                $candidates[$srvLower]['template_name'] = $osTemplate;
                            }
                            if (empty($candidates[$srvLower]['vmid']) && $vmid) {
                                $candidates[$srvLower]['vmid'] = $vmid;
                            }
                        }
                    }
                }

                if ($log->event === 'server:delete' || $log->event === 'server:activity-purged') {
                    $srvName = $props['server_name'] ?? null;
                    if (!$srvName && preg_match('/(?:Deleted|purged) VPS (?:server )?[\'"]?([^\'",]+)/i', $log->description ?? '', $dm)) {
                        $srvName = trim($dm[1]);
                    }
                    if ($srvName) {
                        $srvLower = strtolower($srvName);
                        if (isset($candidates[$srvLower])) {
                            $candidates[$srvLower]['deleted_at'] = $logTs;
                            $candidates[$srvLower]['status_badge'] = 'deleted';
                            if (!empty($props['vmid'])) {
                                $candidates[$srvLower]['vmid'] = $props['vmid'];
                            }
                        }
                    }
                }

                if ($log->event === 'server:direct-redeploy') {
                    if (preg_match('/Directly redeployed VPS [\'"]?([^\'",]+)/i', $log->description ?? '', $dm)) {
                        $srvName = trim($dm[1]);
                        $srvLower = strtolower($srvName);
                        if (isset($candidates[$srvLower])) {
                            $candidates[$srvLower]['status_badge'] = 'redeploy_interrupted';
                            if (empty($candidates[$srvLower]['deleted_at'])) {
                                $candidates[$srvLower]['deleted_at'] = $logTs;
                            }
                        }
                    }
                }
            }

            // C. Inspect server_relocations for failed or interrupted moves
            if (Schema::hasTable('server_relocations')) {
                $relocations = DB::table('server_relocations')
                    ->where('user_id', $user->id)
                    ->orderBy('id', 'desc')
                    ->get();

                foreach ($relocations as $rel) {
                    if (!empty($rel->server_name)) {
                        $srvLower = strtolower(trim($rel->server_name));
                        if (isset($candidates[$srvLower])) {
                            if ($rel->status !== 'completed' || $rel->error) {
                                $candidates[$srvLower]['status_badge'] = 'redeploy_interrupted';
                            }
                            if (!empty($rel->old_expires_at)) {
                                $candidates[$srvLower]['preserved_expires_at'] = Carbon::parse($rel->old_expires_at);
                            }
                        }
                    }
                }
            }

            // D. Push reconciled candidate records into archives collection
            foreach ($candidates as $srvLower => $cand) {
                $planName = $cand['plan_name'] ?? 'Standard VPS';
                $plan = DB::table('vps_plans')->where('name', $planName)->first();
                $cpu = $plan ? (float) $plan->cpu : 2.0;
                $ramMb = $plan ? (int) $plan->ram : 2048;
                $diskMb = $plan ? ((int) $plan->disk * 1024) : 20480;
                $tier = ($plan && $plan->price > 0) ? 'paid' : 'free';

                $nodeName = $cand['node_name'] ?? 'Default Node';
                $node = Node::where('name', 'like', "%{$nodeName}%")->first();

                $deployedAt = $cand['deployed_at'] ?? Carbon::now()->subDays(1);
                $renewals = $renewalInfoByServer[$srvLower]['count'] ?? 0;
                $lastRenewedAt = isset($renewalInfoByServer[$srvLower]) ? $renewalInfoByServer[$srvLower]['last_renewed'] : null;

                if (!empty($cand['preserved_expires_at'])) {
                    $expiresAt = $cand['preserved_expires_at'];
                } else {
                    $expiresAt = ($tier === 'paid')
                        ? $deployedAt->copy()->addDays(30 * (1 + $renewals))
                        : $deployedAt->copy()->addHours(72);
                }

                $badge = $cand['status_badge'] ?? 'missing_unlinked';
                $descBadge = match ($badge) {
                    'missing_unlinked'    => 'Missing from Dashboard',
                    'redeploy_interrupted' => 'Redeploy Interrupted',
                    default               => 'Historical Deletion'
                };

                $archives->push([
                    'id'                          => 'missing_' . ($cand['tx_id'] ?? ($cand['log_id'] ?? Str::random(8))),
                    'is_historical_reconstructed' => true,
                    'status_badge'                => $badge,
                    'name'                        => $cand['name'],
                    'hostname'                    => 'vps-' . Str::lower(Str::random(6)) . '.vertexnodes.net',
                    'vmid'                        => $cand['vmid'],
                    'node_id'                     => $node?->id,
                    'node_name'                   => $node?->name ?? $nodeName,
                    'template_uuid'               => null,
                    'template_name'               => $cand['template_name'],
                    'plan_name'                   => $planName,
                    'plan_tier'                   => $tier,
                    'cpu'                         => $cpu,
                    'memory_mb'                   => $ramMb,
                    'disk_mb'                     => $diskMb,
                    'description'                 => "Plan: {$planName} | {$descBadge}",
                    'deployed_at'                 => $deployedAt->toIso8601String(),
                    'deleted_at'                  => $cand['deleted_at'] ? $cand['deleted_at']->toIso8601String() : null,
                    'last_renewed_at'             => $lastRenewedAt ? $lastRenewedAt->toIso8601String() : null,
                    'renewal_count'               => $renewals,
                    'expires_at'                  => $expiresAt->toIso8601String(),
                    'activity_expires_at'         => Carbon::now()->addHours(72)->toIso8601String(),
                    'deletion_method'             => $badge,
                ]);

                $archivedNames[] = $srvLower;
            }
        }

        // Sort so missing/unlinked and redeploy-interrupted are surfaced at top
        $sortedArchives = $archives->sortBy(function ($item) {
            $badge = $item['status_badge'] ?? 'deleted';
            if ($badge === 'missing_unlinked') return 0;
            if ($badge === 'redeploy_interrupted') return 1;
            return 2;
        })->values();

        return response()->json([
            'ok'       => true,
            'user'     => $user ? [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'discord_id' => $user->discord_id,
            ] : null,
            'discord_id' => $queryId,
            'archives'   => $sortedArchives->all(),
        ]);
    }

    /**
     * Deploy the re-given VPS instance.
     * POST /api/bot/admin/regive-deploy
     */
    public function regiveDeployVm(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'archive_id'             => 'nullable',
            'admin_discord_id'       => 'required|string|max:32',
            'target_user_discord_id' => 'required|string|max:32',
            'target_node_id'         => 'nullable|integer|exists:nodes,id',
            'template_uuid'          => 'nullable|string',
            'archive_payload'        => 'nullable|array',
        ]);

        // 1. Verify that CEO toggle is active
        $raw = DB::table('settings')->where('key', 'regive_program_status')->value('value');
        if (!$raw) {
            return response()->json([
                'ok'    => false,
                'error' => 'This operation is currently disabled.',
            ], 400);
        }
        $rule = json_decode($raw, true);
        if (!is_array($rule) || empty($rule['active'])) {
            return response()->json([
                'ok'    => false,
                'error' => 'This operation is currently disabled.',
            ], 400);
        }
        $validUntil = !empty($rule['valid_until']) ? Carbon::parse($rule['valid_until']) : null;
        if ($validUntil && $validUntil->isPast()) {
            return response()->json([
                'ok'    => false,
                'error' => 'This operation is currently disabled.',
            ], 400);
        }

        // 2. Fetch archive data
        $archiveData = null;
        $archiveId = $validated['archive_id'] ?? null;
        if (!empty($archiveId) && is_numeric($archiveId)) {
            $arch = \Convoy\Models\ServerDeletionArchive::find((int) $archiveId);
            if ($arch) {
                $archiveData = $arch->toArray();
            }
        }
        if (!$archiveData && !empty($validated['archive_payload'])) {
            $archiveData = $validated['archive_payload'];
            if (!empty($archiveData['memory_mb']) && empty($archiveData['memory_bytes'])) {
                $archiveData['memory_bytes'] = (int) $archiveData['memory_mb'] * 1024 * 1024;
            }
            if (!empty($archiveData['disk_mb']) && empty($archiveData['disk_bytes'])) {
                $archiveData['disk_bytes'] = (int) $archiveData['disk_mb'] * 1024 * 1024;
            }
        }

        if (!$archiveData) {
            return response()->json([
                'ok'    => false,
                'error' => 'No VPS archive record found to restore.',
            ], 404);
        }

        // Target user
        $targetDiscId = trim((string) $validated['target_user_discord_id']);
        $adminDiscId  = trim((string) $validated['admin_discord_id']);
        $archiveData['discord_id'] = $targetDiscId;

        // Resolve target node
        $targetNodeId = $validated['target_node_id'] ?? ($archiveData['node_id'] ?? null);
        $targetNode = null;
        if ($targetNodeId) {
            $targetNode = Node::find($targetNodeId);
        }
        if (!$targetNode) {
            $targetNode = Node::first();
        }
        if (!$targetNode) {
            return response()->json([
                'ok'    => false,
                'error' => 'No available destination node found on the panel.',
            ], 500);
        }

        try {
            /** @var \Convoy\Services\Servers\ServerRegiveService $regiveService */
            $regiveService = app(\Convoy\Services\Servers\ServerRegiveService::class);
            $result = $regiveService->handle(
                $archiveData,
                $targetNode,
                $adminDiscId,
                $validated['template_uuid'] ?? null
            );

            return response()->json($result);
        } catch (\Throwable $e) {
            Log::error("ServerRegiveService failed: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    // =========================================================================
    // CEO PROXMOX VM ADOPTION & ACCOUNT BINDING (vdb adopt-vm & /adopt-vm)
    // =========================================================================

    /**
     * Search deletion archives for adoption candidates (CEO only).
     * GET /api/bot/admin/adopt-search
     */
    public function adoptSearchArchives(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $adminDiscordId = trim((string) ($request->query('admin_discord_id') ?? $request->input('admin_discord_id') ?? ''));
        if (!$this->isCeo($adminDiscordId)) {
            return response()->json([
                'ok'    => false,
                'error' => 'Unauthorized: This operation is strictly restricted to the CEO.',
            ], 403);
        }

        $query = (string) ($request->query('query') ?? $request->query('q') ?? '');
        $limit = min(50, max(5, (int) $request->query('limit', 25)));

        /** @var \Convoy\Services\Servers\ServerAdoptionService $adoptionService */
        $adoptionService = app(\Convoy\Services\Servers\ServerAdoptionService::class);
        $results = $adoptionService->searchArchives($query, $limit);

        return response()->json([
            'ok'      => true,
            'results' => $results,
        ]);
    }

    /**
     * Inspect a Proxmox VM live on a hypervisor node (CEO only).
     * POST /api/bot/admin/adopt-inspect
     */
    public function adoptInspectVm(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $adminDiscordId = trim((string) ($request->input('admin_discord_id') ?? ''));
        if (!$this->isCeo($adminDiscordId)) {
            return response()->json([
                'ok'    => false,
                'error' => 'Unauthorized: This operation is strictly restricted to the CEO.',
            ], 403);
        }

        $validated = $request->validate([
            'admin_discord_id'  => 'required|string|max:32',
            'node_id'           => 'required|integer|exists:nodes,id',
            'vmid'              => 'required|integer|min:100|max:999999999',
            'target_user_id'    => 'nullable|integer|exists:users,id',
            'target_discord_id' => 'nullable|string|max:32',
            'target_email'      => 'nullable|email|max:191',
        ]);

        if (empty($validated['target_user_id']) && !empty($validated['target_email'])) {
            $emailUser = User::where('email', trim((string) $validated['target_email']))->first();
            if (!$emailUser) {
                return response()->json([
                    'ok'    => false,
                    'error' => "No panel user found matching email: {$validated['target_email']}",
                ], 404);
            }
            $validated['target_user_id'] = $emailUser->id;
        }
        unset($validated['target_email']);

        /** @var \Convoy\Services\Servers\ServerAdoptionService $adoptionService */
        $adoptionService = app(\Convoy\Services\Servers\ServerAdoptionService::class);
        $result = $adoptionService->inspectVm(
            (int) $validated['node_id'],
            (int) $validated['vmid'],
            isset($validated['target_user_id']) ? (int) $validated['target_user_id'] : null,
            $validated['target_discord_id'] ?? null
        );

        $status = empty($result['ok']) ? 400 : 200;

        return response()->json($result, $status);
    }

    /**
     * Adopt and bind an existing Proxmox VM into a panel account (CEO only).
     * POST /api/bot/admin/adopt-execute
     */
    public function adoptExecuteVm(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $adminDiscordId = trim((string) ($request->input('admin_discord_id') ?? ''));
        if (!$this->isCeo($adminDiscordId)) {
            return response()->json([
                'ok'    => false,
                'error' => 'Unauthorized: This operation is strictly restricted to the CEO.',
            ], 403);
        }

        $validated = $request->validate([
            'admin_discord_id'   => 'required|string|max:32',
            'node_id'            => 'required|integer|exists:nodes,id',
            'vmid'               => 'required|integer|min:100|max:999999999',
            'target_user_id'     => 'nullable|integer|exists:users,id',
            'target_discord_id'  => 'nullable|string|max:32',
            'target_email'       => 'nullable|email|max:191',
            'name'               => 'nullable|string|max:191',
            'hostname'           => 'nullable|string|max:191',
            'plan_tier'          => 'nullable|string|in:free,paid',
            'custom_expires_at'  => 'nullable|date',
            'custom_expiry_days' => 'nullable|integer|min:1|max:3650',
            'ip_address_id'      => 'nullable|integer|exists:ip_addresses,id',
            'override_quota'     => 'nullable|boolean',
            'description'        => 'nullable|string|max:255',
        ]);

        if (empty($validated['target_user_id']) && !empty($validated['target_email'])) {
            $emailUser = User::where('email', trim((string) $validated['target_email']))->first();
            if (!$emailUser) {
                return response()->json([
                    'ok'    => false,
                    'error' => "No panel user found matching email: {$validated['target_email']}",
                ], 404);
            }
            $validated['target_user_id'] = $emailUser->id;
        }
        unset($validated['target_email']);

        $ceoUser = User::where('discord_id', $adminDiscordId)->first() ?? User::find(1);
        if (!$ceoUser) {
            return response()->json([
                'ok'    => false,
                'error' => 'No panel user record found for CEO administrator.',
            ], 400);
        }

        try {
            /** @var \Convoy\Services\Servers\ServerAdoptionService $adoptionService */
            $adoptionService = app(\Convoy\Services\Servers\ServerAdoptionService::class);
            $result = $adoptionService->adoptVm($validated, $ceoUser);

            return response()->json($result);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 422);
        } catch (\Throwable $e) {
            Log::error("[BotApiController] adoptExecuteVm failed: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    // =========================================================================
    // BOOSTER ABUSE & 24-HOUR FREEZE LIFECYCLE (!list-ba & !punish-ba)
    // =========================================================================

    /**
     * Update booster state for a discord user.
     * POST /api/bot/booster/status
     * Body: { discord_id: string, is_boosting: bool }
     */
    public function updateBoosterStatus(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'discord_id'  => 'required|string|max:32',
            'is_boosting' => 'required|boolean',
            'left_server' => 'nullable|boolean',
        ]);

        $discordId = $validated['discord_id'];
        $isBoosting = (bool) $validated['is_boosting'];
        $isLeftServer = (bool) ($validated['left_server'] ?? false);

        // Immediately zero out live active_boosts on full unboost or server departure
        if (
            !$isBoosting
            && \Illuminate\Support\Facades\Schema::hasTable('discord_stats')
            && \Illuminate\Support\Facades\Schema::hasColumn('discord_stats', 'active_boosts')
        ) {
            DB::table('discord_stats')
                ->where('discord_id', $discordId)
                ->update([
                    'active_boosts' => 0,
                    'active_boosts_synced_at' => Carbon::now('UTC'),
                    'updated_at' => Carbon::now('UTC'),
                ]);
        }

        /** @var User|null $user */
        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json([
                'ok'       => true,
                'action'   => 'ignored_no_user',
                'message'  => 'User not registered with this Discord ID.',
            ]);
        }

        // Check if user has claimed boost rewards (boost_1 or boost_2)
        $hasBoostClaim = DB::table('discord_claims')
            ->where(function ($q) use ($user, $discordId) {
                $q->where('user_id', $user->id)->orWhere('discord_id', $discordId);
            })
            ->whereIn('task_key', ['boost_1', 'boost_2'])
            ->exists();

        // Check if user owns any active cloud servers
        $hasActiveServers = Server::where('user_id', $user->id)->exists();

        $tracker = DB::table('booster_abuse_trackers')
            ->where('user_id', $user->id)
            ->first();

        $now = Carbon::now();

        if ($isBoosting) {
            // Member is actively boosting
            if ($tracker) {
                $wasFrozen = ($tracker->status === 'frozen');
                $newStatus = in_array($tracker->status, ['notice_sent', 'frozen']) ? 'resolved_reboosted' : ($tracker->status === 'resolved_reboosted' ? 'resolved_reboosted' : 'active_booster');
                DB::table('booster_abuse_trackers')
                    ->where('id', $tracker->id)
                    ->update([
                        'is_actively_boosting' => true,
                        'is_left_server'       => false,
                        'status'               => $newStatus,
                        'updated_at'           => $now,
                    ]);

                // If user was frozen due to boost removal, unsuspend their servers
                if ($wasFrozen) {
                    $servers = Server::where('user_id', $user->id)->where('status', 'suspended')->get();
                    /** @var \Convoy\Services\Servers\ServerSuspensionService $suspensionService */
                    $suspensionService = app(\Convoy\Services\Servers\ServerSuspensionService::class);
                    foreach ($servers as $s) {
                        try {
                            $suspensionService->toggle($s, \Convoy\Enums\Server\SuspensionAction::UNSUSPEND);
                        } catch (\Throwable $e) {
                            Log::warning("[BoosterAbuse] Failed to unsuspend server #{$s->id} on reboost: " . $e->getMessage());
                        }
                    }
                }
            } else {
                DB::table('booster_abuse_trackers')->insert([
                    'user_id'              => $user->id,
                    'discord_id'           => $discordId,
                    'is_actively_boosting' => true,
                    'is_left_server'       => false,
                    'status'               => 'active_booster',
                    'created_at'           => $now,
                    'updated_at'           => $now,
                ]);
            }

            return response()->json([
                'ok'          => true,
                'action'      => 'boost_restored',
                'user_id'     => $user->id,
                'has_claim'   => $hasBoostClaim,
                'has_servers' => $hasActiveServers,
            ]);
        }

        // isBoosting === false: Boost has been removed / stopped
        if (!$hasBoostClaim || !$hasActiveServers) {
            if ($tracker) {
                DB::table('booster_abuse_trackers')
                    ->where('id', $tracker->id)
                    ->update([
                        'is_actively_boosting' => false,
                        'is_left_server'       => $isLeftServer,
                        'updated_at'           => $now,
                    ]);
            }
            return response()->json([
                'ok'          => true,
                'action'      => 'unboost_no_abuse',
                'user_id'     => $user->id,
                'has_claim'   => $hasBoostClaim,
                'has_servers' => $hasActiveServers,
            ]);
        }

        // Server departure: Instant freeze + 24h grace before automatic wipe
        if ($isLeftServer) {
            $servers = Server::where('user_id', $user->id)->where('status', '!=', 'suspended')->get();
            /** @var \Convoy\Services\Servers\ServerSuspensionService $suspensionService */
            $suspensionService = app(\Convoy\Services\Servers\ServerSuspensionService::class);
            $suspendedCount = 0;
            foreach ($servers as $s) {
                try {
                    $suspensionService->toggle($s, \Convoy\Enums\Server\SuspensionAction::SUSPEND);
                    $suspendedCount++;
                } catch (\Throwable $e) {
                    Log::error("[BoosterAbuse] Failed to suspend server #{$s->id} for departing user #{$user->id}: " . $e->getMessage());
                }
            }

            $wipeDueAt = $now->copy()->addHours(24);
            if ($tracker) {
                DB::table('booster_abuse_trackers')->where('id', $tracker->id)->update([
                    'is_actively_boosting' => false,
                    'is_left_server'       => true,
                    'boost_removed_at'     => $tracker->boost_removed_at ?: $now,
                    'frozen_at'            => $now,
                    'wipe_due_at'          => $wipeDueAt,
                    'status'               => 'frozen',
                    'updated_at'           => $now,
                ]);
            } else {
                DB::table('booster_abuse_trackers')->insert([
                    'user_id'              => $user->id,
                    'discord_id'           => $discordId,
                    'is_actively_boosting' => false,
                    'is_left_server'       => true,
                    'boost_removed_at'     => $now,
                    'frozen_at'            => $now,
                    'wipe_due_at'          => $wipeDueAt,
                    'status'               => 'frozen',
                    'created_at'           => $now,
                    'updated_at'           => $now,
                ]);
            }

            return response()->json([
                'ok'                => true,
                'action'            => 'server_leave_frozen',
                'user_id'           => $user->id,
                'discord_id'        => $discordId,
                'servers_suspended' => $suspendedCount,
                'wipe_due_at'       => $wipeDueAt->toIso8601String(),
                'hours_left'        => 24,
            ]);
        }

        // Boost removed on user who claimed boost reward and owns active VM!
        $freezeDueAt = $now->copy()->addHours(24);
        $needsNotice = false;

        if (!$tracker) {
            DB::table('booster_abuse_trackers')->insert([
                'user_id'              => $user->id,
                'discord_id'           => $discordId,
                'is_actively_boosting' => false,
                'boost_removed_at'     => $now,
                'freeze_due_at'        => $freezeDueAt,
                'notice_sent_at'       => $now,
                'status'               => 'notice_sent',
                'created_at'           => $now,
                'updated_at'           => $now,
            ]);
            $needsNotice = true;
        } else {
            if (in_array($tracker->status, ['active_booster', 'resolved_reboosted'])) {
                DB::table('booster_abuse_trackers')
                    ->where('id', $tracker->id)
                    ->update([
                        'is_actively_boosting' => false,
                        'boost_removed_at'     => $now,
                        'freeze_due_at'        => $freezeDueAt,
                        'notice_sent_at'       => $now,
                        'status'               => 'notice_sent',
                        'updated_at'           => $now,
                    ]);
                $needsNotice = true;
            } else {
                DB::table('booster_abuse_trackers')
                    ->where('id', $tracker->id)
                    ->update([
                        'is_actively_boosting' => false,
                        'updated_at'           => $now,
                    ]);
            }
        }

        return response()->json([
            'ok'            => true,
            'action'        => 'unboost_flagged',
            'user_id'       => $user->id,
            'discord_id'    => $discordId,
            'needs_notice'  => $needsNotice,
            'freeze_due_at' => $freezeDueAt->toIso8601String(),
            'hours_left'    => 24,
        ]);
    }

    /**
     * Retrieve all users who claimed boost rewards (boost_1 or boost_2) and own active VMs.
     * Used by the Discord bot to verify live booster status against Discord API.
     * GET /api/bot/booster/claimants
     */
    public function getBoosterClaimants(): JsonResponse
    {
        $this->ensureTablesExist();

        $claimUserIds = DB::table('discord_claims')
            ->whereIn('task_key', ['boost_1', 'boost_2'])
            ->distinct()
            ->pluck('user_id')
            ->toArray();

        if (empty($claimUserIds)) {
            return response()->json([
                'ok'        => true,
                'count'     => 0,
                'claimants' => [],
            ]);
        }

        $users = User::with('servers')->whereIn('id', $claimUserIds)->get();
        $trackers = DB::table('booster_abuse_trackers')
            ->whereIn('user_id', $claimUserIds)
            ->get()
            ->keyBy('user_id');

        $claimants = [];
        foreach ($users as $user) {
            if ($user->servers->isEmpty()) {
                continue;
            }

            $tracker = $trackers->get($user->id);
            $claimants[] = [
                'user_id'              => $user->id,
                'name'                 => $user->name,
                'email'                => $user->email,
                'discord_id'           => $user->discord_id,
                'discord_username'     => $user->discord_username,
                'servers_count'        => $user->servers->count(),
                'is_actively_boosting' => $tracker ? (bool) $tracker->is_actively_boosting : null,
                'status'               => $tracker?->status ?? 'unverified',
                'freeze_due_at'        => $tracker?->freeze_due_at,
            ];
        }

        return response()->json([
            'ok'        => true,
            'count'     => count($claimants),
            'claimants' => $claimants,
        ]);
    }

    /**
     * Inspect booster abuse cases: users who claimed boost reward + VM and removed boost.
     * GET /api/bot/booster/abuse-list
     */
    public function getBoosterAbuseList(): JsonResponse
    {
        $this->ensureTablesExist();

        // Find all users who claimed boost_1 or boost_2
        $claimUserIds = DB::table('discord_claims')
            ->whereIn('task_key', ['boost_1', 'boost_2'])
            ->distinct()
            ->pluck('user_id')
            ->toArray();

        if (empty($claimUserIds)) {
            return response()->json([
                'ok'      => true,
                'count'   => 0,
                'abusers' => [],
            ]);
        }

        $users = User::with(['servers.node'])
            ->whereIn('id', $claimUserIds)
            ->get();

        $trackers = DB::table('booster_abuse_trackers')
            ->whereIn('user_id', $claimUserIds)
            ->get()
            ->keyBy('user_id');

        $allClaims = DB::table('discord_claims')
            ->whereIn('user_id', $claimUserIds)
            ->whereIn('task_key', ['boost_1', 'boost_2'])
            ->get()
            ->groupBy('user_id');

        $abusers = [];
        $now = Carbon::now();

        foreach ($users as $user) {
            // Must have active servers to be considered abusing a claimed VM
            if ($user->servers->isEmpty()) {
                continue;
            }

            $tracker = $trackers->get($user->id);

            // If tracker says they are actively boosting or resolved, they are compliant
            if ($tracker && $tracker->is_actively_boosting && in_array($tracker->status, ['active_booster', 'resolved_reboosted'])) {
                continue;
            }

            if ($tracker && $tracker->status === 'punished_wiped') {
                continue;
            }

            // Only users with an active notice countdown or frozen status are considered abusers
            if (!$tracker || !in_array($tracker->status, ['notice_sent', 'frozen'])) {
                continue;
            }


            $boostRemovedAt = $tracker?->boost_removed_at ? Carbon::parse($tracker->boost_removed_at) : null;
            $freezeDueAt = $tracker?->freeze_due_at ? Carbon::parse($tracker->freeze_due_at) : null;
            $isFrozen = ($tracker?->status === 'frozen') || $user->servers->every(fn($s) => $s->status === 'suspended');

            $remainingSeconds = 0;
            $hoursLeft = 0;
            if ($freezeDueAt && $freezeDueAt->isFuture()) {
                $remainingSeconds = $freezeDueAt->diffInSeconds($now);
                $hoursLeft = round($remainingSeconds / 3600, 1);
            }

            $servers = $user->servers->map(fn($s) => [
                'id'           => $s->id,
                'vmid'         => $s->vmid,
                'name'         => $s->name,
                'hostname'     => $s->hostname,
                'node_name'    => $s->node?->name ?? "Node #{$s->node_id}",
                'ip'           => $s->ip ?? 'N/A',
                'status'       => $s->status,
                'is_suspended' => ($s->status === 'suspended'),
            ]);

            $userClaims = $allClaims->get($user->id, collect())->map(fn($c) => [
                'task_key'     => $c->task_key,
                'reward_bolts' => (float) $c->reward_bolts,
                'claimed_at'   => $c->claimed_at,
            ]);

            $statusText = 'notice_sent';
            if ($isFrozen) {
                $statusText = 'frozen';
            } elseif ($freezeDueAt && $freezeDueAt->isPast()) {
                $statusText = 'expired_pending_freeze';
            } elseif ($freezeDueAt) {
                $statusText = 'grace_period';
            }

            $abusers[] = [
                'user_id'           => $user->id,
                'name'              => $user->name,
                'email'             => $user->email,
                'discord_id'        => $user->discord_id,
                'discord_username'  => $user->discord_username,
                'credits'           => (float) $user->credits,
                'boost_removed_at'  => $boostRemovedAt?->toIso8601String(),
                'freeze_due_at'     => $freezeDueAt?->toIso8601String(),
                'seconds_remaining' => $remainingSeconds,
                'hours_remaining'   => $hoursLeft,
                'is_frozen'         => $isFrozen,
                'status'            => $statusText,
                'servers'           => $servers->values(),
                'servers_count'     => $servers->count(),
                'claims'            => $userClaims->values(),
            ];
        }

        return response()->json([
            'ok'      => true,
            'count'   => count($abusers),
            'abusers' => $abusers,
        ]);
    }

    /**
     * Freeze (suspend) VMs of boosters whose 24-hour grace period expired without re-boosting.
     * POST /api/bot/booster/freeze-expired
     */
    public function freezeExpiredBoosters(): JsonResponse
    {
        $this->ensureTablesExist();

        $now = Carbon::now();

        $expiredTrackers = DB::table('booster_abuse_trackers')
            ->where('is_actively_boosting', false)
            ->whereIn('status', ['notice_sent'])
            ->where('freeze_due_at', '<=', $now)
            ->get();

        $frozenUsers = [];

        /** @var \Convoy\Services\Servers\ServerSuspensionService $suspensionService */
        $suspensionService = app(\Convoy\Services\Servers\ServerSuspensionService::class);

        foreach ($expiredTrackers as $tracker) {
            $user = User::with('servers')->find($tracker->user_id);
            if (!$user) {
                continue;
            }

            $frozenServerIds = [];
            foreach ($user->servers as $server) {
                if ($server->status !== 'suspended') {
                    try {
                        $suspensionService->toggle($server, \Convoy\Enums\Server\SuspensionAction::SUSPEND);
                        $frozenServerIds[] = $server->id;
                    } catch (\Throwable $e) {
                        Log::error("[BoosterAbuse] Failed to suspend server #{$server->id} for user #{$user->id}: " . $e->getMessage());
                    }
                }
            }

            DB::table('booster_abuse_trackers')
                ->where('id', $tracker->id)
                ->update([
                    'status'      => 'frozen',
                    'frozen_at'   => $now,
                    'wipe_due_at' => $now->copy()->addHours(24),
                    'updated_at'  => $now,
                ]);

            $frozenUsers[] = [
                'user_id'        => $user->id,
                'discord_id'     => $user->discord_id,
                'name'           => $user->name,
                'servers_frozen' => count($frozenServerIds),
                'server_ids'     => $frozenServerIds,
                'frozen_at'      => $now->toIso8601String(),
                'wipe_due_at'    => $now->copy()->addHours(24)->toIso8601String(),
            ];
        }

        return response()->json([
            'ok'           => true,
            'frozen_count' => count($frozenUsers),
            'frozen_users' => $frozenUsers,
        ]);
    }

    /**
     * Autonomously wipe (Proxmox VE + DB purge) and revoke rewards for boosters whose
     * frozen period (24 hours after grace expiry, or 24 hours after leaving server) has elapsed.
     * POST /api/bot/booster/wipe-expired
     */
    public function wipeExpiredFrozenBoosters(): JsonResponse
    {
        $this->ensureTablesExist();

        $now = Carbon::now();

        // Expired trackers: status == 'frozen', is_actively_boosting == false, wipe_due_at <= now
        $expiredTrackers = DB::table('booster_abuse_trackers')
            ->where('is_actively_boosting', false)
            ->where('status', 'frozen')
            ->where(function ($q) use ($now) {
                $q->whereNotNull('wipe_due_at')->where('wipe_due_at', '<=', $now);
            })
            ->get();

        $wipedUsers = [];
        $totalServersWiped = 0;
        $totalBoltsRevoked = 0.0;

        foreach ($expiredTrackers as $tracker) {
            $user = User::with(['servers.node'])->find($tracker->user_id);
            if (!$user) {
                // If user doesn't exist anymore, mark tracker as wiped
                DB::table('booster_abuse_trackers')->where('id', $tracker->id)->update([
                    'status'      => 'punished_wiped',
                    'punished_at' => $now,
                    'updated_at'  => $now,
                ]);
                continue;
            }

            // Ultimate fail-safe: active boosters are immune
            if ($tracker->is_actively_boosting) {
                continue;
            }

            try {
                $res = $this->executeBoosterUserWipe($user, 'AUTONOMOUS_BOT');
                $wipedUsers[] = array_merge($res, [
                    'user_id'    => $user->id,
                    'discord_id' => $user->discord_id,
                    'name'       => $user->name,
                ]);
                $totalServersWiped += $res['servers_wiped'];
                $totalBoltsRevoked += $res['revoked_bolts'];
            } catch (\Throwable $e) {
                Log::error("[BoosterAbuse] Autonomous wipe error for user #{$user->id}: " . $e->getMessage());
            }
        }

        return response()->json([
            'ok'                   => true,
            'total_users_wiped'    => count($wipedUsers),
            'total_servers_wiped'  => $totalServersWiped,
            'total_bolts_revoked'  => $totalBoltsRevoked,
            'wiped_users'          => $wipedUsers,
        ]);
    }

    /**
     * Wipes the VM (Proxmox VE + DB) and revokes claimed boost reward for a booster abuser.
     * Supports both single user target and 'all' to remediate all abusers at once.
     * POST /api/bot/booster/punish
     */
    public function punishBoosterAbuse(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'user_id'          => 'nullable',
            'discord_id'       => 'nullable|string',
            'admin_discord_id' => 'required|string',
            'all'              => 'nullable|boolean',
        ]);

        $userId = $validated['user_id'] ?? null;
        $discordId = $validated['discord_id'] ?? null;
        $adminDiscordId = $validated['admin_discord_id'];
        $punishAll = (bool) ($validated['all'] ?? false) || $userId === 'all' || $discordId === 'all';

        if ($punishAll) {
            // Only punish users who are CONFIRMED unboosted, have a tracker, and whose 24h grace window expired (status = 'frozen')
            $trackers = DB::table('booster_abuse_trackers')
                ->where('is_actively_boosting', false)
                ->where('status', 'frozen')
                ->get();

            if ($trackers->isEmpty()) {
                return response()->json([
                    'ok'                   => true,
                    'all'                  => true,
                    'total_users_punished' => 0,
                    'total_servers_wiped'  => 0,
                    'total_bolts_revoked'  => 0,
                    'users'                => [],
                    'message'              => 'No frozen booster abuse cases found to punish. Active boosters and grace period users are strictly protected.',
                ]);
            }

            $userIds = $trackers->pluck('user_id')->toArray();
            $users = User::with(['servers.node'])->whereIn('id', $userIds)->get()->keyBy('id');

            $punishedUsers = [];
            $totalServersWiped = 0;
            $totalBoltsRevoked = 0.0;

            foreach ($trackers as $tracker) {
                $user = $users->get($tracker->user_id);
                if (!$user || $user->servers->isEmpty()) {
                    continue;
                }

                // Strict sanity checks:
                // 1. Never wipe active boosters under any circumstances
                if ($tracker->is_actively_boosting || in_array($tracker->status, ['active_booster', 'resolved_reboosted'])) {
                    continue;
                }
                // 2. Never wipe users still in their 24h grace period
                if ($tracker->status === 'notice_sent') {
                    continue;
                }
                // 3. Skip already wiped users
                if ($tracker->status === 'punished_wiped') {
                    continue;
                }

                $res = $this->executeBoosterUserWipe($user, $adminDiscordId);
                $punishedUsers[] = $res;
                $totalServersWiped += $res['servers_wiped'];
                $totalBoltsRevoked += $res['revoked_bolts'];
            }

            return response()->json([
                'ok'                   => true,
                'all'                  => true,
                'total_users_punished' => count($punishedUsers),
                'total_servers_wiped'  => $totalServersWiped,
                'total_bolts_revoked'  => $totalBoltsRevoked,
                'users'                => $punishedUsers,
            ]);
        }

        /** @var User|null $user */
        $user = User::query()
            ->when($userId, fn($q) => $q->where('id', $userId))
            ->when($discordId, fn($q) => $q->orWhere('discord_id', $discordId))
            ->first();

        if (!$user) {
            return response()->json([
                'ok'    => false,
                'error' => "User not found for ID '{$userId}' / Discord '{$discordId}'.",
            ], 404);
        }

        $tracker = DB::table('booster_abuse_trackers')
            ->where('user_id', $user->id)
            ->first();

        // Safety check 1: Active boosters are immune
        if ($tracker && ($tracker->is_actively_boosting || in_array($tracker->status, ['active_booster', 'resolved_reboosted']))) {
            return response()->json([
                'ok'    => false,
                'error' => "Safety Lock: User #{$user->id} ({$user->name}) is currently an ACTIVE Discord Server Booster! Active boosters cannot be punished or wiped.",
            ], 422);
        }

        // Safety check 2: Already punished and wiped
        if ($tracker && $tracker->status === 'punished_wiped') {
            return response()->json([
                'ok'    => false,
                'error' => "User #{$user->id} ({$user->name}) has already been wiped and punished.",
            ], 422);
        }

        // Safety check 3: User still within 24h grace period
        if ($tracker && $tracker->status === 'notice_sent') {
            $freezeDueAt = $tracker->freeze_due_at ? Carbon::parse($tracker->freeze_due_at) : null;
            if ($freezeDueAt && $freezeDueAt->isFuture()) {
                $hoursLeft = round($freezeDueAt->diffInSeconds(Carbon::now()) / 3600, 1);
                return response()->json([
                    'ok'    => false,
                    'error' => "Grace Period Active: User #{$user->id} still has {$hoursLeft}h remaining in their 24-hour grace window. You can only wipe them after grace expires and their servers are frozen.",
                ], 422);
            }
        }

        $res = $this->executeBoosterUserWipe($user, $adminDiscordId);
        return response()->json(array_merge(['ok' => true], $res));
    }

    /**
     * Helper to forcefully wipe an abusive user's VMs and revoke boost rewards.
     */
    public function executeBoosterUserWipe(User $user, string $adminDiscordId): array
    {
        // Ultimate Fail-Safe: Absolute immunity for active boosters
        $tracker = DB::table('booster_abuse_trackers')->where('user_id', $user->id)->first();
        if ($tracker && ($tracker->is_actively_boosting || in_array($tracker->status, ['active_booster', 'resolved_reboosted']))) {
            throw new \Exception("Safety Lock Abort: Refusing to wipe user #{$user->id} ({$user->name}) because they are an active Discord Server Booster!");
        }

        $wipedServers = [];
        $servers = Server::with('node')->where('user_id', $user->id)->get();

        foreach ($servers as $server) {
            $srvInfo = [
                'id'              => $server->id,
                'vmid'            => $server->vmid,
                'name'            => $server->name,
                'hostname'        => $server->hostname,
                'node_name'       => $server->node?->name ?? "Node #{$server->node_id}",
                'proxmox_deleted' => false,
            ];

            // Direct Proxmox hypervisor delete
            try {
                if ($server->node && $server->vmid) {
                    try {
                        app(\Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository::class)
                            ->setServer($server)
                            ->send(\Convoy\Enums\Server\PowerAction::KILL);
                    } catch (\Throwable) {}

                    app(\Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository::class)
                        ->setServer($server)
                        ->delete();

                    $srvInfo['proxmox_deleted'] = true;
                }
            } catch (\Throwable $pe) {
                Log::warning("[BoosterPunish] Proxmox direct delete warning for server #{$server->id}: " . $pe->getMessage());
            }

            // Disassociate IPs, purge backups, and forcefully wipe from database immediately
            try {
                $server->addresses()->update(['server_id' => null]);
                $server->backups()->delete();
                $server->delete();
            } catch (\Throwable $de) {
                Log::error("[BoosterPunish] Database delete error for server #{$server->id}: " . $de->getMessage());
            }

            $wipedServers[] = $srvInfo;
        }

        // Revoke claimed boost rewards in discord_claims
        $revokedClaims = DB::table('discord_claims')
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id);
                if ($user->discord_id) {
                    $q->orWhere('discord_id', $user->discord_id);
                }
            })
            ->whereIn('task_key', ['boost_1', 'boost_2'])
            ->get();

        $revokedAmount = (float) $revokedClaims->sum('reward_bolts');

        DB::table('discord_claims')
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id);
                if ($user->discord_id) {
                    $q->orWhere('discord_id', $user->discord_id);
                }
            })
            ->whereIn('task_key', ['boost_1', 'boost_2'])
            ->delete();

        // Deduct the unearned boost credits if remaining balance has it
        $oldBalance = (float) $user->credits;
        $newBalance = max(0.00, round($oldBalance - $revokedAmount, 2));
        $user->credits = $newBalance;
        $user->save();

        if ($revokedAmount > 0) {
            CreditTransaction::create([
                'user_id'     => $user->id,
                'amount'      => -$revokedAmount,
                'type'        => 'deduction',
                'description' => "Booster Abuse Remediation (!punish-ba by {$adminDiscordId}): Revoked boost reward claims and wiped VMs.",
            ]);
        }

        $now = Carbon::now();
        DB::table('booster_abuse_trackers')
            ->where('user_id', $user->id)
            ->update([
                'status'                 => 'punished_wiped',
                'punished_at'            => $now,
                'punished_by_discord_id' => $adminDiscordId,
                'is_booster_blacklisted' => true,
                'updated_at'             => $now,
            ]);

        try {
            \Convoy\Facades\Activity::event('admin:booster-punish')
                ->description("CEO {$adminDiscordId} executed !punish-ba on user #{$user->id} ({$user->name}). Wiped " . count($wipedServers) . " VM(s) and revoked {$revokedAmount} BOLTs.")
                ->property([
                    'user_id'          => $user->id,
                    'discord_id'       => $user->discord_id,
                    'admin_discord_id' => $adminDiscordId,
                    'servers_wiped'    => count($wipedServers),
                    'revoked_bolts'    => $revokedAmount,
                    'old_balance'      => $oldBalance,
                    'new_balance'      => $newBalance,
                ])
                ->log();
        } catch (\Throwable) {}

        return [
            'user_id'        => $user->id,
            'name'           => $user->name,
            'discord_id'     => $user->discord_id,
            'servers_wiped'  => count($wipedServers),
            'servers'        => $wipedServers,
            'revoked_bolts'  => $revokedAmount,
            'old_balance'    => $oldBalance,
            'new_balance'    => $newBalance,
        ];
    }

    /**
     * Confirms & secures active booster status for a user, or a batch of users.
     * Supports:
     * - list_only: true -> returns verification state (is_secured, status, name, servers) for given discord_ids
     * - specific user (discord_id or user_id)
     * - batch of users (discord_ids array)
     * - all_pending: true -> confirms and secures all currently unboosted/flagged/frozen users
     *
     * POST /api/bot/booster/secure
     */
    public function secureBooster(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $validated = $request->validate([
            'admin_discord_id' => 'required|string',
            'discord_id'       => 'nullable|string',
            'user_id'          => 'nullable',
            'discord_ids'      => 'nullable|array',
            'all_pending'      => 'nullable|boolean',
            'list_only'        => 'nullable|boolean',
        ]);

        $now = Carbon::now();
        $adminDiscordId = $validated['admin_discord_id'];
        $isListOnly = (bool) ($validated['list_only'] ?? false);
        $allPending = (bool) ($validated['all_pending'] ?? false);

        $discordIds = $validated['discord_ids'] ?? [];
        if (!empty($validated['discord_id'])) {
            $discordIds[] = $validated['discord_id'];
        }

        if (!empty($validated['user_id']) && is_numeric($validated['user_id'])) {
            $u = User::find($validated['user_id']);
            if ($u && $u->discord_id) {
                $discordIds[] = $u->discord_id;
            }
        }

        $discordIds = array_values(array_unique(array_filter($discordIds)));

        // Branch A: list_only check (used by the Discord bot UI to render page statuses)
        if ($isListOnly) {
            $users = User::with(['servers'])->whereIn('discord_id', $discordIds)->get()->keyBy('discord_id');
            $claimUserIds = DB::table('discord_claims')
                ->whereIn('task_key', ['boost_1', 'boost_2'])
                ->pluck('user_id')
                ->toArray();
            $claimUserIdsMap = array_flip($claimUserIds);

            $trackers = DB::table('booster_abuse_trackers')
                ->whereIn('discord_id', $discordIds)
                ->get()
                ->keyBy('discord_id');

            $results = [];
            foreach ($discordIds as $did) {
                $user = $users->get($did);
                $tracker = $trackers->get($did);
                $hasClaim = $user ? isset($claimUserIdsMap[$user->id]) : false;
                $serversCount = $user ? $user->servers->count() : 0;
                $isSecured = $tracker ? ($tracker->is_actively_boosting && in_array($tracker->status, ['active_booster', 'resolved_reboosted'])) : false;
                $isFrozen = $tracker ? ($tracker->status === 'frozen') : false;

                $statusText = 'untracked';
                if ($isSecured) {
                    $statusText = 'confirmed';
                } elseif ($tracker) {
                    $statusText = $tracker->status;
                }

                $results[] = [
                    'discord_id'    => $did,
                    'user_id'       => $user?->id,
                    'name'          => $user?->name,
                    'is_linked'     => $user !== null,
                    'has_claim'     => $hasClaim,
                    'servers_count' => $serversCount,
                    'is_secured'    => $isSecured,
                    'is_frozen'     => $isFrozen,
                    'status'        => $statusText,
                ];
            }

            return response()->json([
                'ok'      => true,
                'count'   => count($results),
                'results' => $results,
            ]);
        }

        // Branch B: Mutate and secure users
        if (!$this->isCeo($adminDiscordId)) {
            $isSelf = in_array($adminDiscordId, $discordIds);
            $usersTarget = User::whereIn('discord_id', $discordIds)->get();
            $targetAdmin = $usersTarget->first(fn($u) => (int) $u->root_admin === 1);

            if ($isSelf) {
                \Convoy\Services\OwnerAlertService::queueAlert([
                    'title'             => '🚨 SECURITY ALERT: Admin Attempted Self-VM Boost Protection',
                    'description'       => "Administrator <@{$adminDiscordId}> attempted to boost-protect / whitelist their own VM from freeze and wipes via panel booster API.",
                    'admin_discord_id'  => $adminDiscordId,
                    'target_discord_id' => $adminDiscordId,
                    'violation_type'    => 'boost_protect_self',
                    'details'           => ['discord_ids' => $discordIds, 'all_pending' => $allPending],
                ]);
            } elseif ($targetAdmin) {
                \Convoy\Services\OwnerAlertService::queueAlert([
                    'title'             => '🚨 SECURITY ALERT: Admin Attempted Admin-to-Admin VM Boost Protection',
                    'description'       => "Administrator <@{$adminDiscordId}> attempted to boost-protect fellow administrator {$targetAdmin->name} (<@{$targetAdmin->discord_id}>) from freeze and wipes via panel booster API.",
                    'admin_discord_id'  => $adminDiscordId,
                    'target_discord_id' => $targetAdmin->discord_id,
                    'target_name'       => $targetAdmin->name,
                    'violation_type'    => 'boost_protect_admin',
                    'details'           => ['discord_ids' => $discordIds, 'all_pending' => $allPending],
                ]);
            } else {
                \Convoy\Services\OwnerAlertService::queueAlert([
                    'title'             => '🚨 SECURITY ALERT: Unauthorized Booster Protection Attempt',
                    'description'       => "Non-CEO administrator <@{$adminDiscordId}> attempted to execute booster protection / unfreeze via panel booster API.",
                    'admin_discord_id'  => $adminDiscordId,
                    'violation_type'    => 'boost_protect_unauthorized',
                    'details'           => ['discord_ids' => $discordIds, 'all_pending' => $allPending],
                ]);
            }

            return response()->json([
                'ok'    => false,
                'error' => 'Policy Violation: Booster status confirmation and VM protection is strictly restricted to the CEO / Server Owner. The Server Owner has been notified.',
            ], 403);
        }

        /** @var \Convoy\Services\Servers\ServerSuspensionService $suspensionService */
        $suspensionService = app(\Convoy\Services\Servers\ServerSuspensionService::class);
        $securedUsers = [];
        $totalServersUnsuspended = 0;

        // If all_pending requested, collect all discord_ids with notice_sent or frozen status
        if ($allPending) {
            $pendingTrackers = DB::table('booster_abuse_trackers')
                ->whereIn('status', ['notice_sent', 'frozen'])
                ->get();

            foreach ($pendingTrackers as $pt) {
                if ($pt->discord_id && !in_array($pt->discord_id, $discordIds)) {
                    $discordIds[] = $pt->discord_id;
                }
            }
        }

        if (empty($discordIds) && !empty($validated['user_id'])) {
            $singleUser = User::find($validated['user_id']);
            if ($singleUser && $singleUser->discord_id) {
                $discordIds[] = $singleUser->discord_id;
            }
        }

        $users = User::with(['servers'])->whereIn('discord_id', $discordIds)->get()->keyBy('discord_id');

        foreach ($discordIds as $did) {
            $user = $users->get($did);
            $userId = $user?->id;

            $tracker = DB::table('booster_abuse_trackers')
                ->where('discord_id', $did)
                ->when($userId, fn($q) => $q->orWhere('user_id', $userId))
                ->first();

            $wasFrozen = $tracker && ($tracker->status === 'frozen');

            if ($tracker) {
                DB::table('booster_abuse_trackers')
                    ->where('id', $tracker->id)
                    ->update([
                        'is_actively_boosting' => true,
                        'boost_removed_at'     => null,
                        'freeze_due_at'        => null,
                        'status'               => 'active_booster',
                        'updated_at'           => $now,
                    ]);
            } elseif ($userId) {
                DB::table('booster_abuse_trackers')->insert([
                    'user_id'              => $userId,
                    'discord_id'           => $did,
                    'is_actively_boosting' => true,
                    'status'               => 'active_booster',
                    'created_at'           => $now,
                    'updated_at'           => $now,
                ]);
            }

            // Unsuspend servers if any exist
            $unsuspendedCount = 0;
            if ($user) {
                $servers = Server::where('user_id', $user->id)->where('status', 'suspended')->get();
                foreach ($servers as $s) {
                    try {
                        $suspensionService->toggle($s, \Convoy\Enums\Server\SuspensionAction::UNSUSPEND);
                        $unsuspendedCount++;
                    } catch (\Throwable $e) {
                        Log::warning("[BoosterAbuse] Failed to unsuspend server #{$s->id} in secureBooster: " . $e->getMessage());
                    }
                }
            }

            $totalServersUnsuspended += $unsuspendedCount;
            $securedUsers[] = [
                'discord_id'          => $did,
                'user_id'             => $userId,
                'name'                => $user?->name ?? "Discord User",
                'servers_unsuspended' => $unsuspendedCount,
                'was_frozen'          => $wasFrozen,
            ];

            // Log activity
            try {
                activity('booster_secured')
                    ->causedByAnonymous()
                    ->withProperties([
                        'secured_by_admin' => $adminDiscordId,
                        'target_discord'   => $did,
                        'target_user_id'   => $userId,
                        'servers_restored' => $unsuspendedCount,
                    ])
                    ->log("CEO secured booster status for Discord ID {$did}");
            } catch (\Throwable) {}
        }

        return response()->json([
            'ok'                     => true,
            'total_secured'          => count($securedUsers),
            'total_servers_restored' => $totalServersUnsuspended,
            'users'                  => $securedUsers,
        ]);
    }

    // =========================================================================
    // 2X MULTIPLIER EVENT SYSTEM (CEO Managed via /2x & Admin Overview)
    // =========================================================================

    /**
     * Start a new 2X Multiplier Event.
     * POST /api/bot/2x/start
     */
    public function start2xEvent(Request $request): JsonResponse
    {
        $request->validate([
            'title'                   => 'required|string|max:255',
            'description'             => 'nullable|string',
            'reward_type'             => 'required|in:invites,boosts,both',
            'bonus_cap_per_user'      => 'required|integer|min:1|max:1000',
            'goal_members'            => 'nullable|integer|min:1',
            'goal_boosts'             => 'nullable|integer|min:1',
            'duration_hours'          => 'nullable|integer|min:1|max:8760',
            'initial_member_count'    => 'nullable|integer|min:0',
            'initial_boost_count'     => 'nullable|integer|min:0',
            'discord_event_id'        => 'nullable|string|max:64',
            'announcement_channel_id' => 'nullable|string|max:64',
            'created_by_discord_id'   => 'nullable|string|max:32',
        ]);

        $this->ensure2xTables();

        // End any active event
        DB::table('discord_events_2x')
            ->where('status', 'active')
            ->update([
                'status'     => 'completed',
                'end_reason' => 'superseded_by_new_event',
                'ends_at'    => now(),
                'updated_at' => now(),
            ]);

        $durationHours = $request->input('duration_hours');
        $endsAt = $durationHours ? Carbon::now()->addHours((int) $durationHours) : null;
        $initialMembers = (int) $request->input('initial_member_count', 0);
        $initialBoosts = (int) $request->input('initial_boost_count', 0);

        $eventId = DB::table('discord_events_2x')->insertGetId([
            'title'                   => $request->input('title'),
            'description'             => $request->input('description'),
            'reward_type'             => $request->input('reward_type'),
            'bonus_cap_per_user'      => (int) $request->input('bonus_cap_per_user'),
            'goal_members'            => $request->input('goal_members'),
            'goal_boosts'             => $request->input('goal_boosts'),
            'duration_hours'          => $durationHours,
            'starts_at'               => now(),
            'ends_at'                 => $endsAt,
            'initial_member_count'    => $initialMembers,
            'initial_boost_count'     => $initialBoosts,
            'current_member_count'    => $initialMembers,
            'current_boost_count'     => $initialBoosts,
            'status'                  => 'active',
            'discord_event_id'        => $request->input('discord_event_id'),
            'announcement_channel_id' => $request->input('announcement_channel_id'),
            'created_by_discord_id'   => $request->input('created_by_discord_id'),
            'created_at'              => now(),
            'updated_at'              => now(),
        ]);

        $event = DB::table('discord_events_2x')->where('id', $eventId)->first();

        return response()->json([
            'ok'    => true,
            'event' => $event,
        ]);
    }

    /**
     * Get the active 2X Multiplier Event.
     * GET /api/bot/2x/active
     */
    public function getActive2xEvent(Request $request): JsonResponse
    {
        $this->ensure2xTables();
        $event = $this->getActive2xEventModel();

        return response()->json([
            'ok'        => true,
            'is_active' => (bool) $event,
            'event'     => $event,
        ]);
    }

    /**
     * End/complete or cancel an active 2X event.
     * POST /api/bot/2x/end
     */
    public function end2xEvent(Request $request): JsonResponse
    {
        $this->ensure2xTables();
        $reason = (string) $request->input('reason', 'manual_stop');

        $event = DB::table('discord_events_2x')
            ->where('status', 'active')
            ->first();

        if ($event) {
            DB::table('discord_events_2x')
                ->where('id', $event->id)
                ->update([
                    'status'     => 'completed',
                    'end_reason' => $reason,
                    'ends_at'    => now(),
                    'updated_at' => now(),
                ]);
        }

        return response()->json([
            'ok'    => true,
            'ended' => (bool) $event,
        ]);
    }

    /**
     * Sync latest guild member and boost counts and verify goals.
     * POST /api/bot/2x/sync-counts
     */
    public function sync2xCounts(Request $request): JsonResponse
    {
        $this->ensure2xTables();
        $event = $this->getActive2xEventModel();
        if (!$event) {
            return response()->json(['ok' => true, 'is_active' => false]);
        }

        $memberCount = $request->input('current_member_count');
        $boostCount = $request->input('current_boost_count');

        $updates = ['updated_at' => now()];
        if ($memberCount !== null) {
            $updates['current_member_count'] = (int) $memberCount;
            $event->current_member_count = (int) $memberCount;
        }
        if ($boostCount !== null) {
            $updates['current_boost_count'] = (int) $boostCount;
            $event->current_boost_count = (int) $boostCount;
        }

        DB::table('discord_events_2x')->where('id', $event->id)->update($updates);

        $eventEnded = false;
        $endReason = null;

        // First goal reached ends event (OR condition)
        // Anti-Abuse: Deduct alt/fake accounts from raw member count to prevent fake-raid griefing
        $sanitizedMemberCount = (int) $event->current_member_count;
        if ($event->goal_members) {
            $fakeJoinsCount = DB::table('discord_invited_users')
                ->where('is_fake', true)
                ->where('created_at', '>=', $event->starts_at)
                ->count();
            $sanitizedMemberCount = max((int) $event->initial_member_count, (int) $event->current_member_count - $fakeJoinsCount);
        }

        if ($event->goal_members && $sanitizedMemberCount >= $event->goal_members) {
            $eventEnded = true;
            $endReason = 'member_goal_reached';
        } elseif ($event->goal_boosts && $event->current_boost_count >= $event->goal_boosts) {
            $eventEnded = true;
            $endReason = 'boost_goal_reached';
        }

        if ($eventEnded) {
            DB::table('discord_events_2x')->where('id', $event->id)->update([
                'status'     => 'completed',
                'end_reason' => $endReason,
                'ends_at'    => now(),
                'updated_at' => now(),
            ]);
            $event->status = 'completed';
            $event->end_reason = $endReason;
        }

        return response()->json([
            'ok'          => true,
            'is_active'   => !$eventEnded,
            'event_ended' => $eventEnded,
            'end_reason'  => $endReason,
            'event'       => $event,
        ]);
    }

    /**
     * Ensure database tables for 2X event and bonus tracking exist.
     */
    protected function ensure2xTables(): void
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_events_2x')) {
            \Illuminate\Support\Facades\Schema::create('discord_events_2x', function (\Illuminate\Database\Schema\Blueprint $table) {
                $table->id();
                $table->string('title', 255)->default('2X Community Multiplier Event');
                $table->text('description')->nullable();
                $table->enum('reward_type', ['invites', 'boosts', 'both'])->default('both');
                $table->unsignedInteger('bonus_cap_per_user')->default(10);
                $table->unsignedInteger('goal_members')->nullable();
                $table->unsignedInteger('goal_boosts')->nullable();
                $table->unsignedInteger('duration_hours')->nullable();
                $table->timestamp('starts_at')->useCurrent();
                $table->timestamp('ends_at')->nullable();
                $table->unsignedInteger('initial_member_count')->default(0);
                $table->unsignedInteger('initial_boost_count')->default(0);
                $table->unsignedInteger('current_member_count')->default(0);
                $table->unsignedInteger('current_boost_count')->default(0);
                $table->enum('status', ['active', 'completed', 'cancelled'])->default('active');
                $table->string('end_reason', 255)->nullable();
                $table->string('discord_event_id', 64)->nullable();
                $table->string('announcement_channel_id', 64)->nullable();
                $table->string('created_by_discord_id', 32)->nullable();
                $table->unsignedBigInteger('total_bonus_invites_awarded')->default(0);
                $table->unsignedBigInteger('total_bonus_boosts_awarded')->default(0);
                $table->timestamps();
            });
        }

        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
            \Illuminate\Support\Facades\Schema::create('discord_bonus_rewards', function (\Illuminate\Database\Schema\Blueprint $table) {
                $table->id();
                $table->string('discord_id', 32)->index();
                $table->unsignedBigInteger('event_id')->nullable()->index();
                $table->unsignedInteger('bonus_invites')->default(0);
                $table->unsignedInteger('bonus_boosts')->default(0);
                $table->unsignedInteger('claimed_bonus_invites')->default(0);
                $table->unsignedInteger('claimed_bonus_boosts')->default(0);
                $table->timestamps();
            });
        }

        if (\Illuminate\Support\Facades\Schema::hasTable('discord_invited_users')) {
            if (!\Illuminate\Support\Facades\Schema::hasColumn('discord_invited_users', 'is_rejoin')) {
                \Illuminate\Support\Facades\Schema::table('discord_invited_users', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->boolean('is_rejoin')->default(false);
                    $table->timestamp('claimed_at')->nullable()->index();
                    $table->timestamp('updated_at')->nullable();
                });
            }
        }
    }

    /**
     * Retrieve the current active 2X event model, checking if time expired.
     */
    protected function getActive2xEventModel(): ?object
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_events_2x')) {
            return null;
        }

        $event = DB::table('discord_events_2x')
            ->where('status', 'active')
            ->orderBy('id', 'desc')
            ->first();

        if ($event && $event->ends_at && Carbon::now()->greaterThanOrEqualTo($event->ends_at)) {
            DB::table('discord_events_2x')
                ->where('id', $event->id)
                ->update([
                    'status'     => 'completed',
                    'end_reason' => 'time_expired',
                    'updated_at' => now(),
                ]);
            return null;
        }

        return $event;
    }

    /**
     * Determine if a Discord ID belongs to the CEO / Server Owner.
     */
    private function isCeo(string $discordId): bool
    {
        $discordId = trim($discordId);
        if ($discordId === '') {
            return false;
        }

        // 1. Primary hardcoded CEO Discord IDs
        if (in_array($discordId, ['1276619530310778891'], true)) {
            return true;
        }

        // 2. CEO Discord ID from config / env
        $ceoId = trim((string) (config('app.ceo_discord_id') ?: env('CEO_DISCORD_ID', '')));
        if ($ceoId !== '' && $discordId === $ceoId) {
            return true;
        }

        // 3. CEO User IDs list from config / env
        $ceoUserIds = trim((string) (config('app.ceo_user_ids') ?: env('CEO_USER_IDS', '')));
        if ($ceoUserIds !== '') {
            $pieces = array_map('trim', explode(',', $ceoUserIds));
            if (in_array($discordId, $pieces, true)) {
                return true;
            }
        }

        // 4. Panel user record resolution
        $user = User::where('discord_id', $discordId)->first();
        if ($user) {
            if ($user->isCeo() || (int) $user->id === 1) {
                return true;
            }
            if ($user->root_admin && is_null($user->admin_role_id)) {
                return true;
            }
        }

        return false;
    }

    /**
     * POST /api/bot/staff/ticket-reward
     * Issues anti-abuse verified BOLTs reward for staff resolving a ticket.
     * Quality Gates & Limits:
     * - Baseline 25 BOLTs (or 50% = 12.50 BOLTs on staff_closed, topped up on rating_topup).
     * - Star curve: 1★=22 (-3), 2★=23 (-2), 3★=25 (0), 4★=27 (+2), 5★=30 (+5).
     * - Daily cap: Max 300 BOLTs (clamped on remainder) / 12 tickets per day per staff member.
     * - Cannot reward staff on their own ticket (staff_discord_id !== ticket_creator_id).
     * - Cannot reward tickets created by fellow root admins / staff members (anti-collusion).
     * - Cannot double-reward the same ticket channel ID.
     * - Cannot reward tickets from the same client user more than once every 24 hours.
     */
    public function claimStaffTicketReward(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'staff_discord_id'       => 'required|string|max:32',
            'ticket_channel_id'      => 'required|string|max:64',
            'ticket_creator_id'      => 'required|string|max:32',
            'resolution_type'        => 'nullable|string|in:client_confirmed,grace_inactivity,staff_closed,rating_topup',
            'claimed_by_discord_id'  => 'nullable|string|max:32',
            'audit_summary'          => 'nullable|string|max:255',
            'ai_audit_verdict'       => 'nullable|string|in:PASS,FAIL',
            'ai_audit_score'         => 'nullable|numeric',
            'rating_stars'           => 'nullable|integer|min:1|max:5',
            'ai_reasoning'           => 'nullable|string|max:1000',
        ]);

        $staffDiscordId      = trim((string) $request->input('staff_discord_id'));
        $ticketChannelId     = trim((string) $request->input('ticket_channel_id'));
        $ticketCreatorId     = trim((string) $request->input('ticket_creator_id'));
        $resolutionType      = (string) ($request->input('resolution_type') ?: 'client_confirmed');
        $claimedByDiscordId  = trim((string) $request->input('claimed_by_discord_id'));
        $auditSummary        = trim((string) $request->input('audit_summary'));
        $aiAuditVerdict      = $request->input('ai_audit_verdict');
        $aiAuditScore        = $request->input('ai_audit_score') !== null ? (float) $request->input('ai_audit_score') : null;
        $ratingStars         = $request->input('rating_stars') !== null ? (int) $request->input('rating_stars') : null;
        $aiReasoning         = $request->input('ai_reasoning') ? trim((string) $request->input('ai_reasoning')) : null;

        // 0. AI Support Quality Audit Gate: Reject fake/brainwashed/unhelpful staff responses
        if ($aiAuditVerdict === 'FAIL') {
            return response()->json([
                'ok'            => false,
                'error'         => 'AI Support Quality Audit REJECTED: Staff member did not provide genuine or substantive technical support to the client.' . ($aiReasoning ? " ({$aiReasoning})" : ''),
                'audit_verdict' => 'FAIL',
            ], 422);
        }

        // Base reward: 25 BOLTs (or 50% = 12.50 on staff_closed)
        // Star Rating Scale: 1★ = 22 (-3), 2★ = 23 (-2), 3★ = 25 (0), 4★ = 27 (+2), 5★ = 30 (+5)
        $starTargets = [
            1 => 22.00,
            2 => 23.00,
            3 => 25.00,
            4 => 27.00,
            5 => 30.00,
        ];

        $isTopUp = $resolutionType === 'rating_topup';
        if ($isTopUp && $ratingStars === null) {
            return response()->json([
                'ok'    => false,
                'error' => 'Rating top-up requires rating_stars (1 to 5).',
            ], 422);
        }

        $targetAmount = 25.00;
        if ($resolutionType === 'staff_closed') {
            $targetAmount = 12.50;
        } elseif ($ratingStars !== null) {
            $targetAmount = $starTargets[$ratingStars] ?? 25.00;
        }

        $maxDailyBolts   = 300.00;
        $maxDailyTickets = 12;

        // 1. Staff cannot reward themselves on their own ticket
        if ($staffDiscordId === $ticketCreatorId) {
            return response()->json([
                'ok'    => false,
                'error' => 'Staff members cannot earn ticket resolution rewards on their own tickets.',
            ], 403);
        }

        // 2. Lookup staff user account
        /** @var User|null $staffUser */
        $staffUser = User::where('discord_id', $staffDiscordId)->first();
        if (!$staffUser) {
            return response()->json([
                'ok'    => false,
                'error' => "No linked Vertex Panel account found for staff member <@{$staffDiscordId}>. Please link your Discord account in Account Settings first.",
            ], 404);
        }

        // 3. Anti-collusion: Ticket creator cannot be a fellow staff member (root_admin = 1)
        $creatorUser = User::where('discord_id', $ticketCreatorId)->first();
        if ($creatorUser && (int) $creatorUser->root_admin === 1) {
            return response()->json([
                'ok'    => false,
                'error' => 'Anti-collusion policy: Staff members cannot earn ticket resolution rewards from tickets opened by fellow staff members.',
            ], 403);
        }

        $baseReferenceId = 'TICKET-' . $ticketChannelId;
        $referenceId     = $isTopUp ? ($baseReferenceId . '-RATING') : $baseReferenceId;

        // 4. Double-claim / Stage verification
        $baseTx = DB::table('credit_transactions')
            ->where('reference_id', $baseReferenceId)
            ->first();

        if ($isTopUp) {
            if (!$baseTx || (int) $baseTx->user_id !== (int) $staffUser->id) {
                return response()->json([
                    'ok'    => false,
                    'error' => "No initial staff_closed payout found for Ticket #{$ticketChannelId} to top up.",
                ], 404);
            }
            if (!str_contains((string) ($baseTx->description ?? ''), 'staff_closed')) {
                return response()->json([
                    'ok'    => false,
                    'error' => "Ticket #{$ticketChannelId} already received a full single-stage reward.",
                ], 409);
            }
            $ratingAlreadyPaid = DB::table('credit_transactions')
                ->where('reference_id', $referenceId)
                ->exists();
            if ($ratingAlreadyPaid) {
                return response()->json([
                    'ok'    => false,
                    'error' => "Ticket #{$ticketChannelId} rating top-up has already been awarded.",
                ], 409);
            }
            $rewardAmount = round(max(0.0, $targetAmount - (float) $baseTx->amount), 2);
        } else {
            if ($baseTx) {
                return response()->json([
                    'ok'    => false,
                    'error' => "Ticket #{$ticketChannelId} has already been awarded.",
                ], 409);
            }
            $rewardAmount = $targetAmount;
        }

        // 5. Daily cap check (start of day UTC / local server time)
        $todayStart = Carbon::now()->startOfDay();
        $dailyTransactions = DB::table('credit_transactions')
            ->where('user_id', $staffUser->id)
            ->where('type', 'staff_ticket_reward')
            ->where('created_at', '>=', $todayStart)
            ->get();

        $dailyCount = $dailyTransactions
            ->filter(fn ($tx) => !str_ends_with((string) ($tx->reference_id ?? ''), '-RATING'))
            ->count();
        $dailyEarned = round((float) $dailyTransactions->sum('amount'), 2);

        if (!$isTopUp && $dailyCount >= $maxDailyTickets) {
            return response()->json([
                'ok'           => false,
                'error'        => "Daily staff ticket reward cap reached ({$dailyEarned}/{$maxDailyBolts} BOLTs, {$dailyCount}/{$maxDailyTickets} tickets today). Great work! Rewards will reset tomorrow.",
                'daily_earned' => $dailyEarned,
                'daily_count'  => $dailyCount,
                'daily_cap'    => $maxDailyBolts,
            ], 429);
        }

        $dailyRemaining = round(max(0.0, $maxDailyBolts - $dailyEarned), 2);
        if ($dailyRemaining <= 0) {
            return response()->json([
                'ok'           => false,
                'error'        => "Daily staff ticket reward cap reached ({$dailyEarned}/{$maxDailyBolts} BOLTs, {$dailyCount}/{$maxDailyTickets} tickets today). Great work! Rewards will reset tomorrow.",
                'daily_earned' => $dailyEarned,
                'daily_count'  => $dailyCount,
                'daily_cap'    => $maxDailyBolts,
            ], 429);
        }

        // Clamp payout cleanly to the remaining daily allowance (e.g. 275 + 30 -> 25)
        $rewardAmount = round(min($rewardAmount, $dailyRemaining), 2);

        // 6. Anti-collusion cooldown: Only 1 reward from the same ticket creator per 24 hours (skip on Stage 2 rating_topup)
        if (!$isTopUp) {
            $twentyFourHoursAgo = Carbon::now()->subHours(24);
            $recentWithSameUser = DB::table('activity_log')
                ->where('description', 'like', "%Staff <@{$staffDiscordId}> earned %")
                ->where('created_at', '>=', $twentyFourHoursAgo)
                ->get()
                ->filter(function ($act) use ($ticketCreatorId, $staffDiscordId) {
                    $props = is_string($act->properties) ? json_decode($act->properties, true) : (array) $act->properties;
                    return isset($props['ticket_creator_id'])
                        && (string) $props['ticket_creator_id'] === (string) $ticketCreatorId
                        && (!isset($props['staff_discord_id']) || (string) $props['staff_discord_id'] === (string) $staffDiscordId);
                });

            if ($recentWithSameUser->isNotEmpty()) {
                return response()->json([
                    'ok'    => false,
                    'error' => "Anti-collusion cooldown: You have already earned a ticket resolution reward from this client within the last 24 hours.",
                ], 429);
            }
        }

        // 7. Calculate new balance & hard cap check (8000 BOLTs max)
        $oldBalance = round((float) ($staffUser->credits ?? 0), 2);
        $balanceRoom = round(max(0.0, 8000.00 - $oldBalance), 2);
        if ($balanceRoom <= 0) {
            return response()->json([
                'ok'    => false,
                'error' => "Cannot award ticket reward: Current balance ({$oldBalance} BOLTs) has reached the 8,000 BOLTs hard cap.",
            ], 422);
        }
        $rewardAmount = round(min($rewardAmount, $balanceRoom), 2);
        $newBalance   = round($oldBalance + $rewardAmount, 2);

        $resultingDailyCount  = $isTopUp ? $dailyCount : ($dailyCount + 1);
        $resultingDailyEarned = round($dailyEarned + $rewardAmount, 2);
        $totalTicketAwarded   = $isTopUp ? round((float) $baseTx->amount + $rewardAmount, 2) : $rewardAmount;

        // 8. Execute transactional credit with row lock to eliminate concurrent double-credit races
        try {
            DB::transaction(function () use (
                $staffUser,
                $rewardAmount,
                $referenceId,
                $staffDiscordId,
                $ticketChannelId,
                $ticketCreatorId,
                $resolutionType,
                $claimedByDiscordId,
                $auditSummary,
                $resultingDailyEarned,
                $resultingDailyCount,
                $ratingStars,
                $aiAuditScore,
                $aiAuditVerdict,
                $aiReasoning,
                $isTopUp,
                $totalTicketAwarded,
                &$newBalance
            ) {
                $lockedUser = DB::table('users')->where('id', $staffUser->id)->lockForUpdate()->first();
                $existsInsideTx = DB::table('credit_transactions')->where('reference_id', $referenceId)->exists();
                if ($existsInsideTx) {
                    throw new \RuntimeException('DUPLICATE_REFERENCE');
                }

                $lockedBalance = round((float) ($lockedUser->credits ?? 0), 2);
                $newBalance    = round(min(8000.00, $lockedBalance + $rewardAmount), 2);

                DB::table('users')->where('id', $staffUser->id)->update(['credits' => $newBalance]);

                $ratingText = $ratingStars ? " ({$ratingStars}★)" : "";
                $txDesc = "Staff Ticket Resolution Reward (#{$ticketChannelId} - {$resolutionType}{$ratingText})";
                if ($auditSummary) {
                    $txDesc .= " [{$auditSummary}]";
                }

                DB::table('credit_transactions')->insert([
                    'user_id'      => $staffUser->id,
                    'amount'       => $rewardAmount,
                    'type'         => 'staff_ticket_reward',
                    'description'  => $txDesc,
                    'reference_id' => $referenceId,
                    'created_at'   => now(),
                    'updated_at'   => now(),
                ]);

                // Sync bolts_awarded, rating_stars, ai_audit_verdict into support_tickets table
                try {
                    if ($isTopUp) {
                        DB::table('support_tickets')->where('ticket_channel_id', $ticketChannelId)->update([
                            'bolts_awarded' => $totalTicketAwarded,
                            'rating_stars'  => $ratingStars,
                            'updated_at'    => now(),
                        ]);
                    } else {
                        DB::table('support_tickets')->where('ticket_channel_id', $ticketChannelId)->update([
                            'bolts_awarded'        => $rewardAmount,
                            'rating_stars'         => $ratingStars,
                            'ai_audit_verdict'     => $aiAuditVerdict ?: 'PASS',
                            'ai_audit_score'       => $aiAuditScore,
                            'ai_audit_reasoning'   => $aiReasoning,
                            'status'               => 'closed',
                            'closed_at'            => now(),
                            'closed_by_discord_id' => $staffDiscordId,
                            'updated_at'           => now(),
                        ]);
                    }
                } catch (\Throwable) {}

                try {
                    \Convoy\Facades\Activity::event('staff:ticket-reward')
                        ->actor($staffUser)
                        ->description("Staff <@{$staffDiscordId}> earned {$rewardAmount} BOLTs for resolving ticket {$ticketChannelId} ({$resolutionType}{$ratingText})")
                        ->property([
                            'staff_discord_id'      => $staffDiscordId,
                            'ticket_channel_id'     => $ticketChannelId,
                            'ticket_creator_id'     => $ticketCreatorId,
                            'resolution_type'       => $resolutionType,
                            'claimed_by_discord_id' => $claimedByDiscordId ?: null,
                            'audit_summary'         => $auditSummary ?: null,
                            'reward_amount'         => $rewardAmount,
                            'total_ticket_awarded'  => $totalTicketAwarded,
                            'rating_stars'          => $ratingStars,
                            'ai_audit_score'        => $aiAuditScore,
                            'ai_audit_verdict'      => $aiAuditVerdict ?: 'PASS',
                            'new_balance'           => $newBalance,
                            'daily_earned'          => $resultingDailyEarned,
                            'daily_count'           => $resultingDailyCount,
                        ])
                        ->withRequestMetadata()
                        ->log();
                } catch (\Throwable $t) {}
            });
        } catch (\RuntimeException $re) {
            if ($re->getMessage() === 'DUPLICATE_REFERENCE') {
                return response()->json([
                    'ok'    => false,
                    'error' => "Ticket #{$ticketChannelId} has already been awarded.",
                ], 409);
            }
            return response()->json([
                'ok'    => false,
                'error' => $re->getMessage(),
            ], 500);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error("Failed to credit staff ticket reward: " . $e->getMessage(), ['exception' => $e]);
            return response()->json([
                'ok'    => false,
                'error' => 'Database error occurred while crediting ticket reward: ' . $e->getMessage(),
            ], 500);
        }

        return response()->json([
            'ok'                   => true,
            'awarded'              => $rewardAmount,
            'total_ticket_awarded' => $totalTicketAwarded,
            'rating_stars'         => $ratingStars,
            'ai_audit_verdict'     => $aiAuditVerdict ?: 'PASS',
            'ai_audit_score'       => $aiAuditScore,
            'new_balance'          => $newBalance,
            'daily_earned'         => $resultingDailyEarned,
            'daily_count'          => $resultingDailyCount,
            'daily_cap'            => $maxDailyBolts,
            'max_tickets'          => $maxDailyTickets,
            'reference_id'         => $referenceId,
        ]);
    }

    /**
     * GET /api/bot/staff/ticket-reward/stats/{discordId}
     * Returns a staff member's ticket resolution reward statistics.
     */
    public function getStaffTicketStats(string $discordId): JsonResponse
    {
        $this->ensureTablesExist();

        $staffUser = User::where('discord_id', $discordId)->first();
        if (!$staffUser) {
            return response()->json([
                'ok'    => false,
                'error' => "No linked Vertex Panel account found for Discord user <@{$discordId}>.",
            ], 404);
        }

        $todayStart = Carbon::now()->startOfDay();
        $dailyTransactions = DB::table('credit_transactions')
            ->where('user_id', $staffUser->id)
            ->where('type', 'staff_ticket_reward')
            ->where('created_at', '>=', $todayStart)
            ->get();

        $allTransactions = DB::table('credit_transactions')
            ->where('user_id', $staffUser->id)
            ->where('type', 'staff_ticket_reward')
            ->get();

        $dailyEarned = (float) $dailyTransactions->sum('amount');
        $dailyCount  = $dailyTransactions->filter(fn ($tx) => !str_ends_with((string) ($tx->reference_id ?? ''), '-RATING'))->count();
        $totalEarned = (float) $allTransactions->sum('amount');
        $totalCount  = $allTransactions->filter(fn ($tx) => !str_ends_with((string) ($tx->reference_id ?? ''), '-RATING'))->count();

        return response()->json([
            'ok'              => true,
            'discord_id'      => $discordId,
            'daily_earned'    => round($dailyEarned, 2),
            'daily_count'     => $dailyCount,
            'daily_cap'       => 300.00,
            'max_tickets'     => 12,
            'lifetime_earned' => round($totalEarned, 2),
            'lifetime_count'  => $totalCount,
            'current_balance' => round((float) ($staffUser->credits ?? 0), 2),
        ]);
    }

    /**
     * Synchronize ticket state from EON AI Support Bot.
     * POST /api/bot/tickets/sync
     */
    public function syncTicketState(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'ticket_channel_id' => 'required|string|max:64',
            'user_discord_id'   => 'required|string|max:32',
            'status'            => 'required|string|in:open,needs_staff,claimed,closed',
        ]);

        $channelId = trim((string) $request->input('ticket_channel_id'));
        $updates = [
            'ticket_channel_id' => $channelId,
            'user_discord_id'   => trim((string) $request->input('user_discord_id')),
            'status'            => $request->input('status'),
            'updated_at'        => now(),
        ];

        if ($request->has('ticket_number')) {
            $updates['ticket_number'] = (int) $request->input('ticket_number');
        }
        if ($request->has('user_username')) {
            $updates['user_username'] = trim((string) $request->input('user_username'));
        }
        if ($request->has('category')) {
            $updates['category'] = trim((string) $request->input('category'));
        }
        if ($request->has('claimed_by_discord_id')) {
            $updates['claimed_by_discord_id'] = $request->input('claimed_by_discord_id') ? trim((string) $request->input('claimed_by_discord_id')) : null;
        }
        if ($request->has('claimed_at')) {
            $updates['claimed_at'] = $request->input('claimed_at');
        }
        if ($request->has('last_staff_reply_at')) {
            $updates['last_staff_reply_at'] = $request->input('last_staff_reply_at');
        }
        if ($request->has('last_client_reply_at')) {
            $updates['last_client_reply_at'] = $request->input('last_client_reply_at');
        }
        if ($request->has('closed_at')) {
            $updates['closed_at'] = $request->input('closed_at');
        }
        if ($request->has('closed_by_discord_id')) {
            $updates['closed_by_discord_id'] = $request->input('closed_by_discord_id') ? trim((string) $request->input('closed_by_discord_id')) : null;
        }
        if ($request->has('close_reason')) {
            $updates['close_reason'] = trim((string) $request->input('close_reason'));
        }
        if ($request->has('ai_audit_verdict')) {
            $updates['ai_audit_verdict'] = $request->input('ai_audit_verdict');
        }
        if ($request->has('ai_audit_score')) {
            $updates['ai_audit_score'] = $request->input('ai_audit_score') !== null ? (float) $request->input('ai_audit_score') : null;
        }
        if ($request->has('ai_audit_reasoning')) {
            $updates['ai_audit_reasoning'] = trim((string) $request->input('ai_audit_reasoning'));
        }
        if ($request->has('rating_stars')) {
            $updates['rating_stars'] = $request->input('rating_stars') !== null ? (int) $request->input('rating_stars') : null;
        }
        if ($request->has('bolts_awarded')) {
            $updates['bolts_awarded'] = (float) $request->input('bolts_awarded');
        }
        if ($request->has('initial_reason')) {
            $updates['initial_reason'] = trim((string) $request->input('initial_reason'));
        }
        if ($request->has('inactivity_drop_staff_id')) {
            $updates['dropped_by_staff_id'] = trim((string) $request->input('inactivity_drop_staff_id'));
            $updates['inactivity_drop_count'] = DB::raw('inactivity_drop_count + 1');
        } elseif ($request->has('dropped_by_staff_id')) {
            $updates['dropped_by_staff_id'] = trim((string) $request->input('dropped_by_staff_id'));
        }
        if ($request->has('takeover_staff_id')) {
            $updates['takeover_count'] = DB::raw('takeover_count + 1');
        }
        if ($request->has('inactivity_drop_count')) {
            $updates['inactivity_drop_count'] = (int) $request->input('inactivity_drop_count');
        }
        if ($request->has('takeover_count')) {
            $updates['takeover_count'] = (int) $request->input('takeover_count');
        }

        $existing = DB::table('support_tickets')->where('ticket_channel_id', $channelId)->first();
        if ($existing) {
            DB::table('support_tickets')->where('ticket_channel_id', $channelId)->update($updates);
        } else {
            $updates['created_at'] = now();
            DB::table('support_tickets')->insert($updates);
        }

        return response()->json(['ok' => true, 'ticket_channel_id' => $channelId]);
    }

    /**
     * Upload full HTML / text transcript for closed ticket.
     * POST /api/bot/tickets/transcript
     */
    public function uploadTranscript(Request $request): JsonResponse
    {
        $this->ensureTablesExist();

        $request->validate([
            'ticket_channel_id' => 'required|string|max:64',
        ]);

        $channelId = trim((string) $request->input('ticket_channel_id'));
        $htmlContent = $request->input('html_content');
        $plainText = $request->input('plain_text');
        $messageCount = (int) $request->input('message_count', 0);
        $fileSize = strlen((string) $htmlContent);

        $transcriptPayload = [
            'html_content'    => $htmlContent,
            'plain_text'      => $plainText,
            'message_count'   => $messageCount,
            'file_size_bytes' => $fileSize,
            'updated_at'      => now(),
        ];

        $existingTranscript = DB::table('support_ticket_transcripts')->where('ticket_channel_id', $channelId)->first();
        if ($existingTranscript) {
            DB::table('support_ticket_transcripts')->where('ticket_channel_id', $channelId)->update($transcriptPayload);
        } else {
            $transcriptPayload['ticket_channel_id'] = $channelId;
            $transcriptPayload['created_at'] = now();
            DB::table('support_ticket_transcripts')->insert($transcriptPayload);
        }

        return response()->json(['ok' => true, 'ticket_channel_id' => $channelId]);
    }

    /**
     * GET /api/bot/owner-alerts/pending
     * Retrieve pending owner security alerts for the bot to DM the owner.
     */
    public function getPendingOwnerAlerts(Request $request): JsonResponse
    {
        \Convoy\Services\OwnerAlertService::ensureTable();

        $alerts = DB::table('owner_security_alerts_queue')
            ->where('sent', false)
            ->orderBy('created_at', 'asc')
            ->limit(20)
            ->get();

        return response()->json([
            'ok'     => true,
            'alerts' => $alerts,
        ]);
    }

    /**
     * POST /api/bot/owner-alerts/mark-sent
     * Mark an owner security alert as sent.
     */
    public function markOwnerAlertSent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id' => 'required|integer|min:1',
        ]);
        $id = (int) $validated['id'];

        $exists = DB::table('owner_security_alerts_queue')->where('id', $id)->exists();
        if (!$exists) {
            return response()->json([
                'ok'    => false,
                'error' => 'Alert not found.',
            ], 404);
        }

        DB::table('owner_security_alerts_queue')
            ->where('id', $id)
            ->update([
                'sent'       => true,
                'updated_at' => Carbon::now(),
            ]);

        return response()->json(['ok' => true]);
    }

    /**
     * GET /api/bot/admin/failed-install-servers/{discordId}
     * Returns all servers with status = 'install_failed' for a given Discord user.
     */
    public function getFailedInstallServers(string $discordId): JsonResponse
    {
        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json([
                'ok'      => false,
                'error'   => 'Discord account is not linked to any Vertex Panel user.',
                'servers' => [],
            ], 404);
        }

        $failedServers = Server::with(['node.location'])
            ->where('user_id', $user->id)
            ->where('status', Status::INSTALL_FAILED->value)
            ->orderBy('id', 'desc')
            ->get();

        $servers = $failedServers->map(function (Server $srv) {
            $ramMb = $srv->memory > 100000 ? (int) round($srv->memory / (1024 * 1024)) : (int) $srv->memory;
            $diskMb = $srv->disk > 100000 ? (int) round($srv->disk / (1024 * 1024)) : (int) $srv->disk;
            $node = $srv->node;

            return [
                'id'         => $srv->id,
                'uuid_short' => $srv->uuid_short,
                'vmid'       => $srv->vmid,
                'name'       => $srv->name,
                'hostname'   => $srv->hostname,
                'status'     => $srv->status,
                'node_id'    => $srv->node_id,
                'node_name'  => $node?->name ?? 'Primary Node',
                'memory_mb'  => $ramMb,
                'cpu_cores'  => (float) $srv->cpu,
                'disk_mb'    => $diskMb,
                'created_at' => $srv->created_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'ok'      => true,
            'user'    => [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'discord_id' => $user->discord_id,
            ],
            'servers' => $servers->values(),
        ]);
    }

    /**
     * POST /api/bot/admin/reset-failed-status
     * Resets status from 'install_failed' to null (ready/working) for specified servers.
     */
    public function resetFailedServerStatus(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id'   => 'required|string',
            'server_ids'   => 'nullable|array',
            'server_ids.*' => 'integer',
            'reset_all'    => 'nullable|boolean',
        ]);

        $discordId = $request->input('discord_id');
        $serverIds = $request->input('server_ids', []);
        $resetAll  = (bool) $request->input('reset_all', false);

        $user = User::where('discord_id', $discordId)->first();
        if (!$user) {
            return response()->json([
                'ok'    => false,
                'error' => 'Discord account is not linked to any Vertex Panel user.',
            ], 404);
        }

        $query = Server::where('user_id', $user->id)
            ->where('status', Status::INSTALL_FAILED->value);

        if (!$resetAll && !empty($serverIds)) {
            $query->whereIn('id', $serverIds);
        }

        $servers = $query->get();

        if ($servers->isEmpty()) {
            return response()->json([
                'ok'      => false,
                'error'   => 'No servers with install_failed status were found to reset.',
                'fixed'   => [],
            ], 404);
        }

        $fixedServers = [];
        foreach ($servers as $server) {
            $server->update(['status' => null]);
            $fixedServers[] = [
                'id'      => $server->id,
                'vmid'    => $server->vmid,
                'name'    => $server->name,
                'node_id' => $server->node_id,
            ];
        }

        Log::info("Admin via Discord Bot reset install_failed status to ready for " . count($fixedServers) . " server(s) owned by User #{$user->id} ({$user->name}).", [
            'fixed_servers' => $fixedServers,
            'discord_id'    => $discordId,
        ]);

        return response()->json([
            'ok'            => true,
            'message'       => 'Successfully reset status to ready for ' . count($fixedServers) . ' server(s).',
            'fixed_count'   => count($fixedServers),
            'fixed_servers' => $fixedServers,
        ]);
    }

    /**
     * Format a server record for activity grace DM reminders.
     */
    private function formatGraceTargetServer(Server $server, string $category, int $deadlineTs): array
    {
        $ramMb  = (int) ($server->getRawOriginal('memory') ?? round(($server->memory ?? 0) / 1048576));
        $diskMb = (int) ($server->getRawOriginal('disk') ?? round(($server->disk ?? 0) / 1048576));
        $owner  = $server->user;

        return [
            'server_id'              => $server->id,
            'vmid'                   => $server->vmid,
            'name'                   => $server->name,
            'node_name'              => $server->node?->name ?? 'Unknown',
            'cpu'                    => (float) $server->cpu,
            'memory_mb'              => $ramMb,
            'disk_mb'                => $diskMb,
            'category'               => $category,
            'is_suspended'           => $server->isSuspended(),
            'reactivation_completed' => (int) ($server->reactivation_codes_completed ?? 0),
            'reactivation_required'  => (int) ($server->reactivation_codes_required ?? 3),
            'deadline_ts'            => $deadlineTs,
            'owner_id'               => $owner?->id,
            'owner_name'             => $owner?->name ?? 'Unknown',
            'owner_discord_id'       => $owner?->discord_id ? (string) $owner->discord_id : null,
        ];
    }

    /**
     * POST /api/bot/admin/activity-grace
     * Extends free-tier server activity/deletion timers by N hours (default 5h),
     * backfills NULL activity_expires_at on free servers, and returns the urgent
     * owner/server targets (overdue, backfilled NULL, and deletion-pending suspended).
     */
    public function grantActivityGrace(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'hours'   => 'nullable|integer|min:1|max:72',
            'dry_run' => 'nullable|boolean',
        ]);

        $hours  = (int) ($validated['hours'] ?? 5);
        $dryRun = (bool) ($validated['dry_run'] ?? false);

        $now           = Carbon::now();
        $graceDeadline = $now->copy()->addHours($hours);

        $servers = Server::with(['user', 'node'])
            ->where(function ($q) {
                $q->where('plan_tier', '!=', 'paid')
                  ->orWhereNull('plan_tier');
            })
            ->get();

        $counts = [
            'overdue_active'     => 0,
            'backfilled_null'    => 0,
            'active_extended'    => 0,
            'overdue_suspended'  => 0,
            'suspended_extended' => 0,
        ];

        $dmTargets = [];
        $mutations = [];

        foreach ($servers as $server) {
            if ($server->status === null) {
                if ($server->activity_expires_at === null) {
                    $counts['backfilled_null']++;
                    $dmTargets[] = $this->formatGraceTargetServer($server, 'backfilled_null', $graceDeadline->timestamp);
                    $mutations[] = [
                        'server'  => $server,
                        'updates' => [
                            'activity_expires_at' => $graceDeadline,
                            'expires_at'          => (!$server->expires_at || Carbon::parse($server->expires_at)->lessThan($graceDeadline))
                                ? $graceDeadline
                                : $server->expires_at,
                        ],
                    ];
                } else {
                    $exp = Carbon::parse($server->activity_expires_at);
                    if ($exp->lessThanOrEqualTo($now)) {
                        $counts['overdue_active']++;
                        $dmTargets[] = $this->formatGraceTargetServer($server, 'overdue_active', $graceDeadline->timestamp);
                        $mutations[] = [
                            'server'  => $server,
                            'updates' => [
                                'activity_expires_at' => $graceDeadline,
                                'expires_at'          => $graceDeadline,
                            ],
                        ];
                    } else {
                        $counts['active_extended']++;
                        $newExp = $exp->copy()->addHours($hours);
                        $mutations[] = [
                            'server'  => $server,
                            'updates' => [
                                'activity_expires_at' => $newExp,
                                'expires_at'          => (!$server->expires_at || Carbon::parse($server->expires_at)->lessThan($newExp))
                                    ? $newExp
                                    : $server->expires_at,
                            ],
                        ];
                    }
                }
            } elseif ($server->status === Status::SUSPENDED->value && $server->deletion_deadline_at !== null) {
                $del = Carbon::parse($server->deletion_deadline_at);
                if ($del->lessThanOrEqualTo($now)) {
                    $counts['overdue_suspended']++;
                    $dmTargets[] = $this->formatGraceTargetServer($server, 'overdue_suspended', $graceDeadline->timestamp);
                    $mutations[] = [
                        'server'  => $server,
                        'updates' => [
                            'deletion_deadline_at' => $graceDeadline,
                        ],
                    ];
                } else {
                    $counts['suspended_extended']++;
                    $mutations[] = [
                        'server'  => $server,
                        'updates' => [
                            'deletion_deadline_at' => $del->copy()->addHours($hours),
                        ],
                    ];
                }
            }
        }

        if (!$dryRun && !empty($mutations)) {
            DB::transaction(function () use ($mutations) {
                foreach ($mutations as $item) {
                    $item['server']->update($item['updates']);
                }
            });

            try {
                \Convoy\Facades\Activity::event('admin:activity-grace')
                    ->description("Granted +{$hours}h grace extension across " . count($mutations) . " free server(s) via Discord bot")
                    ->property($counts)
                    ->log();
            } catch (Throwable $e) {
            }
        }

        $linkedUserIds   = [];
        $unlinkedServers = 0;
        foreach ($dmTargets as $target) {
            if (!empty($target['owner_discord_id'])) {
                $linkedUserIds[$target['owner_discord_id']] = true;
            } else {
                $unlinkedServers++;
            }
        }

        $appUrl = rtrim((string) config('app.url', ''), '/');
        $dashboardUrl = $appUrl !== '' ? "{$appUrl}/dashboard" : '';

        return response()->json([
            'ok'                => true,
            'dry_run'           => $dryRun,
            'hours'             => $hours,
            'grace_deadline_at' => $graceDeadline->toIso8601String(),
            'grace_deadline_ts' => $graceDeadline->timestamp,
            'dashboard_url'     => $dashboardUrl,
            'counts'            => array_merge($counts, [
                'total_extended'    => count($mutations),
                'dm_target_servers' => count($dmTargets),
                'dm_target_users'   => count($linkedUserIds),
                'unlinked_servers'  => $unlinkedServers,
            ]),
            'dm_targets'        => $dmTargets,
        ]);
    }

    /**
     * POST /api/bot/admin/activity-grace/check
     * Re-checks a set of server IDs against the grace deadline so the bot can
     * skip sending follow-up reminders to users who already renewed/reactivated.
     */
    public function checkActivityGraceStatus(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'server_ids'        => 'required|array|min:1|max:1000',
            'server_ids.*'      => 'integer',
            'grace_deadline_ts' => 'required|integer',
        ]);

        $serverIds       = array_values(array_unique(array_map('intval', $validated['server_ids'])));
        $graceDeadlineTs = (int) $validated['grace_deadline_ts'];
        // 15-minute tolerance past the grace deadline: a +72h renewal pushes expiry far beyond this.
        $renewedThreshold = $graceDeadlineTs + 900;

        $servers = Server::with(['user', 'node'])
            ->whereIn('id', $serverIds)
            ->get();

        $stillPending = [];

        foreach ($servers as $server) {
            if ($server->plan_tier === 'paid') {
                continue;
            }

            if ($server->status === null) {
                if (!$server->activity_expires_at) {
                    continue;
                }
                $expTs = Carbon::parse($server->activity_expires_at)->timestamp;
                if ($expTs > $renewedThreshold) {
                    continue;
                }
                $stillPending[] = $this->formatGraceTargetServer($server, 'overdue_active', $expTs);
            } elseif ($server->status === Status::SUSPENDED->value) {
                if (!$server->deletion_deadline_at) {
                    continue;
                }
                $delTs = Carbon::parse($server->deletion_deadline_at)->timestamp;
                if ($delTs > $renewedThreshold) {
                    continue;
                }
                $stillPending[] = $this->formatGraceTargetServer($server, 'overdue_suspended', $delTs);
            }
        }

        return response()->json([
            'ok'                    => true,
            'checked_count'         => count($serverIds),
            'still_pending_count'   => count($stillPending),
            'resolved_count'        => max(0, count($serverIds) - count($stillPending)),
            'still_pending_servers' => $stillPending,
        ]);
    }

    /**
     * Bulk-sync live active Discord Nitro boost counts for Daily Wheel & Advent Event.
     * Kept strictly separate from discord_stats.boosts (which EarnBoltsController resets on claim).
     * POST /api/bot/sync-active-boosts   { boosters: { "<discord_id>": <count>, ... } }
     */
    public function syncActiveBoosts(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'boosters' => 'required|array',
        ]);

        if (
            !\Illuminate\Support\Facades\Schema::hasTable('discord_stats')
            || !\Illuminate\Support\Facades\Schema::hasColumn('discord_stats', 'active_boosts')
        ) {
            return response()->json(['ok' => false, 'message' => 'active_boosts column missing; run migrations.'], 503);
        }

        $boosters = $validated['boosters'];
        $now = Carbon::now('UTC');
        $activeIds = [];

        DB::transaction(function () use ($boosters, $now, &$activeIds) {
            foreach ($boosters as $discordId => $count) {
                $id = trim((string) $discordId);
                $cnt = max(0, min(255, (int) $count));
                if ($id === '' || $cnt === 0) {
                    continue;
                }
                $activeIds[] = $id;
                $existing = DB::table('discord_stats')->where('discord_id', $id)->first(['active_boosts']);
                if ($existing) {
                    // Preserve higher tracked multi-boost count (Discord API only exposes boolean premium_since)
                    $newCount = max($cnt, (int) ($existing->active_boosts ?? 0));
                    DB::table('discord_stats')->where('discord_id', $id)->update([
                        'active_boosts' => $newCount,
                        'active_boosts_synced_at' => $now,
                        'updated_at' => $now,
                    ]);
                } else {
                    DB::table('discord_stats')->insert([
                        'discord_id' => $id,
                        'messages' => 0,
                        'boosts' => 0,
                        'active_boosts' => $cnt,
                        'active_boosts_synced_at' => $now,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ]);
                }
            }

            // Reset members who are no longer actively boosting the server
            $resetQuery = DB::table('discord_stats')->where('active_boosts', '>', 0);
            if (!empty($activeIds)) {
                $resetQuery->whereNotIn('discord_id', $activeIds);
            }
            $resetQuery->update([
                'active_boosts' => 0,
                'active_boosts_synced_at' => $now,
                'updated_at' => $now,
            ]);
        });

        return response()->json([
            'ok' => true,
            'synced_boosters' => count($activeIds),
            'synced_at' => $now->toIso8601String(),
        ]);
    }

    /**
     * CEO manual override to set a user's exact active_boosts (including downgrades like 2 -> 1)
     * and optionally adjust claimable boosts.
     * POST /api/bot/admin/set-boosts { discord_id, active_boosts, claimable_boosts?, admin_discord_id? }
     */
    public function adminSetBoosts(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'discord_id'       => 'required|string|max:32',
            'active_boosts'    => 'required|integer|min:0|max:255',
            'claimable_boosts' => 'nullable|integer|min:0|max:100000',
            'admin_discord_id' => 'nullable|string|max:32',
        ]);

        if (
            !\Illuminate\Support\Facades\Schema::hasTable('discord_stats')
            || !\Illuminate\Support\Facades\Schema::hasColumn('discord_stats', 'active_boosts')
        ) {
            return response()->json(['ok' => false, 'message' => 'active_boosts column missing; run migrations.'], 503);
        }

        $discordId = trim((string) $validated['discord_id']);
        $activeBoosts = (int) $validated['active_boosts'];
        $hasClaimable = array_key_exists('claimable_boosts', $validated) && $validated['claimable_boosts'] !== null;
        $claimableBoosts = $hasClaimable ? (int) $validated['claimable_boosts'] : null;
        $now = Carbon::now('UTC');

        $existing = DB::table('discord_stats')->where('discord_id', $discordId)->first();
        if ($existing) {
            $update = [
                'active_boosts' => $activeBoosts,
                'active_boosts_synced_at' => $now,
                'updated_at' => $now,
            ];
            if ($claimableBoosts !== null) {
                $update['boosts'] = $claimableBoosts;
            }
            DB::table('discord_stats')->where('discord_id', $discordId)->update($update);
        } else {
            DB::table('discord_stats')->insert([
                'discord_id' => $discordId,
                'messages' => 0,
                'boosts' => $claimableBoosts ?? 0,
                'active_boosts' => $activeBoosts,
                'active_boosts_synced_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        Log::info('[bot_api] adminSetBoosts override', [
            'discord_id' => $discordId,
            'active_boosts' => $activeBoosts,
            'claimable_boosts' => $claimableBoosts,
            'admin_discord_id' => $validated['admin_discord_id'] ?? null,
        ]);

        return response()->json([
            'ok' => true,
            'discord_id' => $discordId,
            'active_boosts' => $activeBoosts,
            'claimable_boosts' => $claimableBoosts !== null ? $claimableBoosts : (int) ($existing->boosts ?? 0),
            'synced_at' => $now->toIso8601String(),
        ]);
    }
}



