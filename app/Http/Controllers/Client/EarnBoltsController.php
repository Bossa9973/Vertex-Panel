<?php

namespace Convoy\Http\Controllers\Client;

use Convoy\Http\Controllers\ApiController;
use Convoy\Models\CreditTransaction;
use Convoy\Models\DiscordClaim;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EarnBoltsController extends ApiController
{
    /**
     * List of available Discord tasks and rewards.
     */
    protected array $tasks = [
        'invites_15' => [
            'key' => 'invites_15',
            'title' => '15 Discord Invites',
            'category' => 'invites',
            'requirement_text' => 'Invite 15 members to our Discord server',
            'target_count' => 15,
            'reward_bolts' => 3000.00,
        ],
        'invites_25' => [
            'key' => 'invites_25',
            'title' => '25 Discord Invites',
            'category' => 'invites',
            'requirement_text' => 'Invite 25 members to our Discord server',
            'target_count' => 25,
            'reward_bolts' => 5000.00,
        ],
        'boost_1' => [
            'key' => 'boost_1',
            'title' => '1 Server Boost',
            'category' => 'boosts',
            'requirement_text' => 'Boost our Discord server 1 time',
            'target_count' => 1,
            'reward_bolts' => 3000.00,
        ],
        'boost_2' => [
            'key' => 'boost_2',
            'title' => '2 Server Boosts',
            'category' => 'boosts',
            'requirement_text' => 'Boost our Discord server 2 times',
            'target_count' => 2,
            'reward_bolts' => 5000.00,
        ],
        'messages_200' => [
            'key' => 'messages_200',
            'title' => '200 Messages Sent',
            'category' => 'messages',
            'requirement_text' => 'Send 200 messages in Discord chat channels',
            'target_count' => 200,
            'reward_bolts' => 3000.00,
        ],
        'messages_300' => [
            'key' => 'messages_300',
            'title' => '300 Messages Sent',
            'category' => 'messages',
            'requirement_text' => 'Send 300 messages in Discord chat channels',
            'target_count' => 300,
            'reward_bolts' => 3000.00,
        ],
    ];

    /**
     * Retrieve admin configuration for enabled/disabled earn awards.
     */
    protected function getAwardsSettings(): array
    {
        $setting = \Illuminate\Support\Facades\DB::table('settings')->where('key', 'earn_awards_settings')->first();
        $defaults = [
            'invites_enabled' => true,
            'boosts_enabled' => true,
            'messages_enabled' => true,
            'disabled_tasks' => [],
        ];

        if (!$setting || empty($setting->value)) {
            return $defaults;
        }

        $data = json_decode($setting->value, true);
        return is_array($data) ? array_merge($defaults, $data) : $defaults;
    }

    /**
     * Check whether a specific task is enabled by category and task key.
     */
    protected function isTaskEnabled(string $taskKey, array $task, array $settings): bool
    {
        $category = $task['category'] ?? '';
        if ($category === 'invites' && empty($settings['invites_enabled'])) {
            return false;
        }
        if ($category === 'boosts' && empty($settings['boosts_enabled'])) {
            return false;
        }
        if ($category === 'messages' && empty($settings['messages_enabled'])) {
            return false;
        }

        $disabledTasks = is_array($settings['disabled_tasks'] ?? null) ? $settings['disabled_tasks'] : [];
        if (in_array($taskKey, $disabledTasks, true)) {
            return false;
        }

        return true;
    }

    /**
     * Get earn status and list of claimed/unclaimed tasks with live requirements count.
     */
    public function status(Request $request): JsonResponse
    {
        $user = $request->user();
        $claims = DiscordClaim::where('user_id', $user->id)->get()->keyBy('task_key');
        $settings = $this->getAwardsSettings();

        $discordId = $user->discord_id;
        $stats = $this->getUserDiscordStats($discordId);

        $formattedTasks = [];
        foreach ($this->tasks as $key => $task) {
            if (!$this->isTaskEnabled($key, $task, $settings)) {
                continue;
            }

            $claim = $claims->get($key);
            $currentCount = $this->getTaskCurrentCount($task['category'], $stats);
            $isEligible = $currentCount >= $task['target_count'];

            $formattedTasks[] = array_merge($task, [
                'is_claimed'    => !is_null($claim),
                'claimed_at'    => $claim ? $claim->claimed_at->toIso8601String() : null,
                'discord_id'    => $claim ? $claim->discord_id : $discordId,
                'current_count' => $currentCount,
                'is_eligible'   => $isEligible,
            ]);
        }

        $activeEvent = null;
        if (\Illuminate\Support\Facades\Schema::hasTable('discord_events_2x')) {
            $rawEvent = \Illuminate\Support\Facades\DB::table('discord_events_2x')
                ->where('status', 'active')
                ->orderBy('id', 'desc')
                ->first();

            if ($rawEvent) {
                if ($rawEvent->ends_at && \Illuminate\Support\Carbon::now()->greaterThanOrEqualTo($rawEvent->ends_at)) {
                    \Illuminate\Support\Facades\DB::table('discord_events_2x')
                        ->where('id', $rawEvent->id)
                        ->update(['status' => 'completed', 'end_reason' => 'time_expired', 'updated_at' => now()]);
                } else {
                    $userBonus = null;
                    if ($discordId && \Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
                        $userBonus = \Illuminate\Support\Facades\DB::table('discord_bonus_rewards')
                            ->where('discord_id', $discordId)
                            ->where('event_id', $rawEvent->id)
                            ->first();
                    }

                    $usedInvites = (int) ($userBonus?->bonus_invites ?? 0);
                    $usedBoosts = (int) ($userBonus?->bonus_boosts ?? 0);
                    $cap = (int) $rawEvent->bonus_cap_per_user;

                    $activeEvent = [
                        'id'                     => $rawEvent->id,
                        'title'                  => $rawEvent->title,
                        'description'            => $rawEvent->description,
                        'reward_type'            => $rawEvent->reward_type,
                        'bonus_cap_per_user'     => $cap,
                        'goal_members'           => $rawEvent->goal_members ? (int) $rawEvent->goal_members : null,
                        'goal_boosts'            => $rawEvent->goal_boosts ? (int) $rawEvent->goal_boosts : null,
                        'starts_at'              => $rawEvent->starts_at,
                        'ends_at'                => $rawEvent->ends_at,
                        'current_member_count'   => (int) $rawEvent->current_member_count,
                        'current_boost_count'    => (int) $rawEvent->current_boost_count,
                        'initial_member_count'   => (int) $rawEvent->initial_member_count,
                        'initial_boost_count'    => (int) $rawEvent->initial_boost_count,
                        'user_bonus_invites'     => $usedInvites,
                        'user_bonus_boosts'      => $usedBoosts,
                        'bonus_invites_left'     => max(0, $cap - $usedInvites),
                        'bonus_boosts_left'      => max(0, $cap - $usedBoosts),
                    ];
                }
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'user_credits'     => (float) $user->credits,
                'discord_id'       => $discordId,
                'discord_username' => $user->discord_username,
                'stats'            => $stats,
                'tasks'            => $formattedTasks,
                'active_2x_event'  => $activeEvent,
            ],
        ]);
    }

    /**
     * Link / connect user's Discord account.
     * Manual ID entry is disabled to prevent account spoofing and reward theft.
     * Official linking is performed exclusively via Discord OAuth (/auth/login/discord).
     */
    public function connectDiscord(Request $request): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Manual Discord ID entry is disabled to prevent reward theft. Please authorize using the official Discord OAuth button to link your account securely.',
        ], 403);
    }

    /**
     * Verify Discord requirements and claim task reward.
     */
    public function claimReward(Request $request): JsonResponse
    {
        $request->validate([
            'task_key' => 'required|string',
        ]);

        $taskKey = $request->input('task_key');
        $user = $request->user();

        if ($user && $user->suspended_until && \Carbon\Carbon::parse($user->suspended_until)->isFuture()) {
            $until = \Carbon\Carbon::parse($user->suspended_until)->format('Y-m-d H:i');
            return response()->json([
                'success' => false,
                'message' => "Your account is currently suspended from claiming rewards until {$until} due to policy violations.",
            ], 403);
        }

        // Security: enforce authenticated user's own linked Discord ID only (prevent spoofing via request body)
        $discordId = $user->discord_id;

        if (empty($discordId)) {
            return response()->json([
                'success' => false,
                'message' => 'Please link your Discord account before claiming task rewards.',
            ], 400);
        }

        if (!isset($this->tasks[$taskKey])) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid task selected.',
            ], 422);
        }

        $settings = $this->getAwardsSettings();
        $task = $this->tasks[$taskKey];
        if (!$this->isTaskEnabled($taskKey, $task, $settings)) {
            return response()->json([
                'success' => false,
                'message' => 'This award challenge is currently disabled by administrator.',
            ], 403);
        }

        // Check if either this user OR this discord_id has already claimed this task
        $existingClaim = DiscordClaim::where('task_key', $taskKey)
            ->where(function ($q) use ($user, $discordId) {
                $q->where('user_id', $user->id)->orWhere('discord_id', $discordId);
            })
            ->first();

        if ($existingClaim) {
            return response()->json([
                'success' => false,
                'message' => 'You have already claimed the reward for this task.',
            ], 400);
        }

        $stats = $this->getUserDiscordStats($discordId);
        $currentCount = $this->getTaskCurrentCount($task['category'], $stats);

        // REQUIREMENT CHECK: verify the user has actually reached the target count in Discord!
        if ($currentCount < $task['target_count']) {
            $unit = $task['category'];
            return response()->json([
                'success' => false,
                'message' => "Requirement not met: You have {$currentCount} of {$task['target_count']} required {$unit}. Keep participating in Discord to unlock this reward!",
                'data' => [
                    'current_count' => $currentCount,
                    'target_count' => $task['target_count'],
                ],
            ], 400);
        }

        $rewardBolts = (float) $task['reward_bolts'];

        \Illuminate\Support\Facades\DB::transaction(function () use ($user, $task, $taskKey, $discordId, $rewardBolts) {
            // Lock user row for update to prevent concurrent double-claim race condition
            $lockedUser = \Convoy\Models\User::lockForUpdate()->find($user->id);

            // Re-check hard cap with locked fresh balance
            if (($lockedUser->credits + $rewardBolts) > 8000) {
                throw new \Symfony\Component\HttpKernel\Exception\HttpException(
                    400,
                    "Cannot claim reward: Your balance cannot exceed the 8,000 BOLTs limit (Current: " . number_format($lockedUser->credits, 2) . ", Reward: " . number_format($rewardBolts, 2) . ")."
                );
            }

            // Re-check existing claim within transaction
            $alreadyClaimed = DiscordClaim::where('task_key', $taskKey)
                ->where(function ($q) use ($lockedUser, $discordId) {
                    $q->where('user_id', $lockedUser->id)->orWhere('discord_id', $discordId);
                })
                ->exists();

            if ($alreadyClaimed) {
                throw new \Symfony\Component\HttpKernel\Exception\HttpException(400, 'You have already claimed the reward for this task.');
            }

            $lockedUser->credits += $rewardBolts;
            $lockedUser->save();
            $user->credits = $lockedUser->credits;

            // RESET REQUIREMENTS ON CLAIM (Anti-Abuse: never delete rows so re-joins are permanently blocked)
            if ($task['category'] === 'invites') {
                $unclaimedQuery = \Illuminate\Support\Facades\DB::table('discord_invited_users')
                    ->where('inviter_discord_id', $discordId)
                    ->where('status', 'joined')
                    ->where('is_fake', false)
                    ->where(function ($q) {
                        $q->where('is_rejoin', false)->orWhereNull('is_rejoin');
                    })
                    ->whereNull('claimed_at');

                $unclaimedIds = (clone $unclaimedQuery)
                    ->limit((int) $task['target_count'])
                    ->pluck('discord_id');

                $realUsedCount = $unclaimedIds->count();
                if ($realUsedCount > 0) {
                    \Illuminate\Support\Facades\DB::table('discord_invited_users')
                        ->whereIn('discord_id', $unclaimedIds)
                        ->update(['claimed_at' => now(), 'updated_at' => now()]);
                }

                // If real claimed is less than required, deduct remaining from bonus invites
                $diff = max(0, (int) $task['target_count'] - (int) $realUsedCount);
                if ($diff > 0 && \Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
                    $bonusRecs = \Illuminate\Support\Facades\DB::table('discord_bonus_rewards')
                        ->where('discord_id', $discordId)
                        ->whereRaw('bonus_invites > claimed_bonus_invites')
                        ->orderBy('id', 'asc')
                        ->get();
                    foreach ($bonusRecs as $bRec) {
                        $avail = $bRec->bonus_invites - $bRec->claimed_bonus_invites;
                        $take = min($diff, $avail);
                        \Illuminate\Support\Facades\DB::table('discord_bonus_rewards')
                            ->where('id', $bRec->id)
                            ->increment('claimed_bonus_invites', $take);
                        $diff -= $take;
                        if ($diff <= 0) break;
                    }
                }
            } elseif ($task['category'] === 'boosts') {
                $baseBoosts = (int) (\Illuminate\Support\Facades\DB::table('discord_stats')->where('discord_id', $discordId)->value('boosts') ?? 0);
                \Illuminate\Support\Facades\DB::table('discord_stats')
                    ->where('discord_id', $discordId)
                    ->update(['boosts' => 0, 'updated_at' => now()]);

                $diff = max(0, (int) $task['target_count'] - $baseBoosts);
                if ($diff > 0 && \Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
                    $bonusRecs = \Illuminate\Support\Facades\DB::table('discord_bonus_rewards')
                        ->where('discord_id', $discordId)
                        ->whereRaw('bonus_boosts > claimed_bonus_boosts')
                        ->orderBy('id', 'asc')
                        ->get();
                    foreach ($bonusRecs as $bRec) {
                        $avail = $bRec->bonus_boosts - $bRec->claimed_bonus_boosts;
                        $take = min($diff, $avail);
                        \Illuminate\Support\Facades\DB::table('discord_bonus_rewards')
                            ->where('id', $bRec->id)
                            ->increment('claimed_bonus_boosts', $take);
                        $diff -= $take;
                        if ($diff <= 0) break;
                    }
                }
            } elseif ($task['category'] === 'messages') {
                \Illuminate\Support\Facades\DB::table('discord_stats')
                    ->where('discord_id', $discordId)
                    ->update(['messages' => 0, 'updated_at' => now()]);
            }

            DiscordClaim::create([
                'user_id' => $user->id,
                'task_key' => $taskKey,
                'discord_id' => $discordId,
                'reward_bolts' => $rewardBolts,
                'claimed_at' => now(),
            ]);

            CreditTransaction::create([
                'user_id' => $user->id,
                'amount' => $rewardBolts,
                'type' => 'discord_reward',
                'description' => "Earned {$rewardBolts} BOLTs for completing Discord Task: {$task['title']} ({$discordId})",
                'reference_id' => $taskKey,
            ]);
        });

        try {
            \Convoy\Facades\Activity::event('bolts:earn-claim')
                ->actor($user)
                ->description("Claimed earn reward (+{$rewardBolts} BOLTs) for Discord Task: {$task['title']}")
                ->property(['task_key' => $taskKey, 'reward' => $rewardBolts, 'discord_id' => $discordId])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => "Congratulations! Successfully verified and claimed " . number_format($rewardBolts, 2) . " BOLTs for {$task['title']}!",
            'data' => [
                'task_key' => $taskKey,
                'reward_bolts' => $rewardBolts,
                'new_balance' => (float) $user->credits,
            ],
        ]);
    }

    /**
     * Helper to retrieve live Discord stats from MySQL tracking tables including 2X bonuses.
     */
    protected function getUserDiscordStats(?string $discordId): array
    {
        if (empty($discordId)) {
            return [
                'messages'      => 0,
                'boosts'        => 0,
                'invites'       => 0,
                'real_invites'  => 0,
                'bonus_invites' => 0,
                'real_boosts'   => 0,
                'bonus_boosts'  => 0,
            ];
        }

        $stats = \Illuminate\Support\Facades\DB::table('discord_stats')
            ->where('discord_id', $discordId)
            ->first();

        $validInvites = \Illuminate\Support\Facades\DB::table('discord_invited_users')
            ->where('inviter_discord_id', $discordId)
            ->where('status', 'joined')
            ->where('is_fake', false)
            ->where(function ($q) {
                $q->where('is_rejoin', false)->orWhereNull('is_rejoin');
            })
            ->whereNull('claimed_at')
            ->count();

        $bonusInvites = 0;
        $bonusBoosts = 0;
        if (\Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards')) {
            $bonusInvites = (int) (\Illuminate\Support\Facades\DB::table('discord_bonus_rewards')
                ->where('discord_id', $discordId)
                ->sum(\Illuminate\Support\Facades\DB::raw('GREATEST(0, CAST(bonus_invites AS SIGNED) - CAST(claimed_bonus_invites AS SIGNED))')) ?? 0);
            $bonusBoosts = (int) (\Illuminate\Support\Facades\DB::table('discord_bonus_rewards')
                ->where('discord_id', $discordId)
                ->sum(\Illuminate\Support\Facades\DB::raw('GREATEST(0, CAST(bonus_boosts AS SIGNED) - CAST(claimed_bonus_boosts AS SIGNED))')) ?? 0);
        }

        $baseBoosts = (int) ($stats?->boosts ?? 0);

        return [
            'messages'      => (int) ($stats?->messages ?? 0),
            'boosts'        => $baseBoosts + $bonusBoosts,
            'invites'       => $validInvites + $bonusInvites,
            'real_invites'  => $validInvites,
            'bonus_invites' => $bonusInvites,
            'real_boosts'   => $baseBoosts,
            'bonus_boosts'  => $bonusBoosts,
        ];
    }

    /**
     * Helper to get current count based on task category.
     */
    protected function getTaskCurrentCount(string $category, array $stats): int
    {
        return match ($category) {
            'invites'  => $stats['invites'] ?? 0,
            'boosts'   => $stats['boosts'] ?? 0,
            'messages' => $stats['messages'] ?? 0,
            default    => 0,
        };
    }
}
