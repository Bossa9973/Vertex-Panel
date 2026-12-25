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
        'invites_5' => [
            'key' => 'invites_5',
            'title' => 'VPS Nano (5 Invites)',
            'category' => 'invites',
            'requirement_text' => '5 invites | 1k BOLTs • 100GB Storage • 13 GB RAM DDR4 • 3 Cores',
            'target_count' => 5,
            'reward_bolts' => 1000.00,
            'specs' => [
                'plan_name' => 'VPS Nano',
                'invites' => 5,
                'bolts' => 1000,
                'storage' => '100GB',
                'ram' => '13 GB DDR4',
                'cpu' => '3 Cores',
            ],
        ],
        'invites_8' => [
            'key' => 'invites_8',
            'title' => 'VPS Micro (8 Invites)',
            'category' => 'invites',
            'requirement_text' => '8 invites | 1.6k BOLTs • 160GB Storage • 21 GB RAM DDR4 • 4 Cores',
            'target_count' => 8,
            'reward_bolts' => 1600.00,
            'specs' => [
                'plan_name' => 'VPS Micro',
                'invites' => 8,
                'bolts' => 1600,
                'storage' => '160GB',
                'ram' => '21 GB DDR4',
                'cpu' => '4 Cores',
            ],
        ],
        'invites_10' => [
            'key' => 'invites_10',
            'title' => 'VPS Mini (10 Invites)',
            'category' => 'invites',
            'requirement_text' => '10 invites | 2k BOLTs • 200GB Storage • 25 GB RAM DDR4 • 6 Cores',
            'target_count' => 10,
            'reward_bolts' => 2000.00,
            'specs' => [
                'plan_name' => 'VPS Mini',
                'invites' => 10,
                'bolts' => 2000,
                'storage' => '200GB',
                'ram' => '25 GB DDR4',
                'cpu' => '6 Cores',
            ],
        ],
        'invites_12' => [
            'key' => 'invites_12',
            'title' => 'VPS Small (12 Invites)',
            'category' => 'invites',
            'requirement_text' => '12 invites | 2.4k BOLTs • 240GB Storage • 30 GB RAM DDR4 • 6 Cores',
            'target_count' => 12,
            'reward_bolts' => 2400.00,
            'specs' => [
                'plan_name' => 'VPS Small',
                'invites' => 12,
                'bolts' => 2400,
                'storage' => '240GB',
                'ram' => '30 GB DDR4',
                'cpu' => '6 Cores',
            ],
        ],
        'invites_15' => [
            'key' => 'invites_15',
            'title' => 'VPS Medium (15 Invites)',
            'category' => 'invites',
            'requirement_text' => '15 invites | 3k BOLTs • 300GB Storage • 32 GB RAM DDR4 • 8 Cores',
            'target_count' => 15,
            'reward_bolts' => 3000.00,
            'specs' => [
                'plan_name' => 'VPS Medium',
                'invites' => 15,
                'bolts' => 3000,
                'storage' => '300GB',
                'ram' => '32 GB DDR4',
                'cpu' => '8 Cores',
            ],
        ],
        'invites_16' => [
            'key' => 'invites_16',
            'title' => 'VPS Large (16 Invites)',
            'category' => 'invites',
            'requirement_text' => '16 invites | 3.2k BOLTs • 320GB Storage • 40 GB RAM DDR4 • 8 Cores',
            'target_count' => 16,
            'reward_bolts' => 3200.00,
            'specs' => [
                'plan_name' => 'VPS Large',
                'invites' => 16,
                'bolts' => 3200,
                'storage' => '320GB',
                'ram' => '40 GB DDR4',
                'cpu' => '8 Cores',
            ],
        ],
        'invites_20' => [
            'key' => 'invites_20',
            'title' => 'VPS XL (20 Invites)',
            'category' => 'invites',
            'requirement_text' => '20 invites | 4k BOLTs • 400GB Storage • 50 GB RAM DDR4 • 10 Cores',
            'target_count' => 20,
            'reward_bolts' => 4000.00,
            'specs' => [
                'plan_name' => 'VPS XL',
                'invites' => 20,
                'bolts' => 4000,
                'storage' => '400GB',
                'ram' => '50 GB DDR4',
                'cpu' => '10 Cores',
            ],
        ],
        'invites_25' => [
            'key' => 'invites_25',
            'title' => 'VPS XXL (25 Invites)',
            'category' => 'invites',
            'requirement_text' => '25 invites | 5k BOLTs • 500GB Storage • 64 GB RAM DDR4 • 10 Cores',
            'target_count' => 25,
            'reward_bolts' => 5000.00,
            'specs' => [
                'plan_name' => 'VPS XXL',
                'invites' => 25,
                'bolts' => 5000,
                'storage' => '500GB',
                'ram' => '64 GB DDR4',
                'cpu' => '10 Cores',
            ],
        ],
        'invites_30' => [
            'key' => 'invites_30',
            'title' => 'VPS Jumbo (30 Invites)',
            'category' => 'invites',
            'requirement_text' => '30 invites | 6k BOLTs • 650GB Storage • 80 GB RAM DDR4 • 12 Cores',
            'target_count' => 30,
            'reward_bolts' => 6000.00,
            'specs' => [
                'plan_name' => 'VPS Jumbo',
                'invites' => 30,
                'bolts' => 6000,
                'storage' => '650GB',
                'ram' => '80 GB DDR4',
                'cpu' => '12 Cores',
            ],
        ],
        'invites_40' => [
            'key' => 'invites_40',
            'title' => 'VPS Enterprise (40 Invites)',
            'category' => 'invites',
            'requirement_text' => '40 invites | 8k BOLTs • 800GB Storage • 96 GB RAM DDR4 • 16 Cores',
            'target_count' => 40,
            'reward_bolts' => 8000.00,
            'specs' => [
                'plan_name' => 'VPS Enterprise',
                'invites' => 40,
                'bolts' => 8000,
                'storage' => '800GB',
                'ram' => '96 GB DDR4',
                'cpu' => '16 Cores',
            ],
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
     * Lifetime cap for combined boost rewards (boost_1 = 3k, boost_2 = 5k total).
     */
    protected const BOOST_LIFETIME_CAP_BOLTS = 5000.00;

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

        $hasEverBoosted = $this->hasEverBoosted($user->id, $discordId, $stats);
        $lifetimeNonInviteBolts = $this->getLifetimeNonInviteBolts($user->id);
        $isBoostCapReached = $hasEverBoosted && $lifetimeNonInviteBolts >= self::BOOST_LIFETIME_CAP_BOLTS;
        $priorBoostAndAdminBolts = $this->getPriorBoostAndAdminBolts($user->id, $discordId);

        $formattedTasks = [];
        foreach ($this->tasks as $key => $task) {
            if (!$this->isTaskEnabled($key, $task, $settings)) {
                continue;
            }

            $claim = $claims->get($key);
            $currentCount = $this->getTaskCurrentCount($task['category'], $stats);
            $isEligible = $currentCount >= $task['target_count'];
            $isClaimed = !is_null($claim);
            $displayReward = (float) $task['reward_bolts'];

            if ($task['category'] === 'boosts') {
                if (!$isClaimed && $isBoostCapReached) {
                    $isClaimed = true;
                } elseif (!$isClaimed) {
                    $remaining = max(0.0, self::BOOST_LIFETIME_CAP_BOLTS - $priorBoostAndAdminBolts);
                    $displayReward = min($displayReward, $remaining);
                    if ($displayReward <= 0.0) {
                        $isClaimed = true;
                    }
                }
            }

            $formattedTasks[] = array_merge($task, [
                'reward_bolts' => $displayReward,
                'is_claimed' => $isClaimed,
                'claimed_at' => $claim ? $claim->claimed_at->toIso8601String() : null,
                'discord_id' => $claim ? $claim->discord_id : $discordId,
                'current_count' => $currentCount,
                'is_eligible' => $isEligible,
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
                        'id' => $rawEvent->id,
                        'title' => $rawEvent->title,
                        'description' => $rawEvent->description,
                        'reward_type' => $rawEvent->reward_type,
                        'bonus_cap_per_user' => $cap,
                        'goal_members' => $rawEvent->goal_members ? (int) $rawEvent->goal_members : null,
                        'goal_boosts' => $rawEvent->goal_boosts ? (int) $rawEvent->goal_boosts : null,
                        'starts_at' => $rawEvent->starts_at,
                        'ends_at' => $rawEvent->ends_at,
                        'current_member_count' => (int) $rawEvent->current_member_count,
                        'current_boost_count' => (int) $rawEvent->current_boost_count,
                        'initial_member_count' => (int) $rawEvent->initial_member_count,
                        'initial_boost_count' => (int) $rawEvent->initial_boost_count,
                        'user_bonus_invites' => $usedInvites,
                        'user_bonus_boosts' => $usedBoosts,
                        'bonus_invites_left' => max(0, $cap - $usedInvites),
                        'bonus_boosts_left' => max(0, $cap - $usedBoosts),
                    ];
                }
            }
        }

        return response()->json([
            'success' => true,
            'data' => [
                'user_credits' => (float) $user->credits,
                'discord_id' => $discordId,
                'discord_username' => $user->discord_username,
                'stats' => $stats,
                'tasks' => $formattedTasks,
                'active_2x_event' => $activeEvent,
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

        // Booster Abuse Defense: Prevent users blacklisted for unboosting or departing from claiming boost tasks
        if (($task['category'] ?? '') === 'boosts') {
            $isBoosterBlacklisted = \Illuminate\Support\Facades\DB::table('booster_abuse_trackers')
                ->where(function ($q) use ($user, $discordId) {
                    $q->where('user_id', $user->id)->orWhere('discord_id', $discordId);
                })
                ->where('is_booster_blacklisted', true)
                ->exists();

            if ($isBoosterBlacklisted) {
                return response()->json([
                    'success' => false,
                    'message' => 'Booster Blacklist: Your account is permanently restricted from claiming server boost rewards due to previous booster abuse or server departure.',
                ], 403);
            }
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
        $actualAwardedBolts = $rewardBolts;

        \Illuminate\Support\Facades\DB::transaction(function () use ($user, $task, $taskKey, $discordId, $rewardBolts, $stats, &$actualAwardedBolts) {
            // Lock user row for update to prevent concurrent double-claim race condition
            $lockedUser = \Convoy\Models\User::lockForUpdate()->find($user->id);

            // Re-check existing claim within transaction
            $alreadyClaimed = DiscordClaim::where('task_key', $taskKey)
                ->where(function ($q) use ($lockedUser, $discordId) {
                    $q->where('user_id', $lockedUser->id)->orWhere('discord_id', $discordId);
                })
                ->exists();

            if ($alreadyClaimed) {
                throw new \Symfony\Component\HttpKernel\Exception\HttpException(400, 'You have already claimed the reward for this task.');
            }

            // Enforce 5,000 BOLTs lifetime cap for boost rewards (non-invite sources) and delta payouts
            $isBoostTask = ($task['category'] ?? '') === 'boosts';
            $priorBoostAndAdmin = 0.0;
            if ($isBoostTask) {
                $hasEverBoosted = $this->hasEverBoosted($lockedUser->id, $discordId, $stats);
                $lifetimeNonInviteBolts = $this->getLifetimeNonInviteBolts($lockedUser->id);
                if ($hasEverBoosted && $lifetimeNonInviteBolts >= self::BOOST_LIFETIME_CAP_BOLTS) {
                    throw new \Symfony\Component\HttpKernel\Exception\HttpException(
                        400,
                        'Boost reward already satisfied: You have already received 5,000+ non-invite BOLTs with a server boost, so no additional boost BOLTs can be claimed.'
                    );
                }

                $priorBoostAndAdmin = $this->getPriorBoostAndAdminBolts($lockedUser->id, $discordId);
                $remainingCap = max(0.0, self::BOOST_LIFETIME_CAP_BOLTS - $priorBoostAndAdmin);
                $actualAwardedBolts = round(min($rewardBolts, $remainingCap), 2);
                if ($actualAwardedBolts <= 0.0) {
                    throw new \Symfony\Component\HttpKernel\Exception\HttpException(
                        400,
                        'Boost reward already satisfied: You have already reached the 5,000 BOLTs boost cap.'
                    );
                }
            }

            // Re-check hard cap with locked fresh balance
            if (($lockedUser->credits + $actualAwardedBolts) > 8000) {
                throw new \Symfony\Component\HttpKernel\Exception\HttpException(
                    400,
                    "Cannot claim reward: Your balance cannot exceed the 8,000 BOLTs limit (Current: " . number_format($lockedUser->credits, 2) . ", Reward: " . number_format($actualAwardedBolts, 2) . ")."
                );
            }

            $lockedUser->credits += $actualAwardedBolts;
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
                        if ($diff <= 0)
                            break;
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
                        if ($diff <= 0)
                            break;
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
                'reward_bolts' => $actualAwardedBolts,
                'claimed_at' => now(),
            ]);

            // Claiming boost_2 satisfies boost_1 as well (5k total, never 3k + 5k = 8k)
            if ($taskKey === 'boost_2') {
                $boost1Exists = DiscordClaim::where('task_key', 'boost_1')
                    ->where(function ($q) use ($lockedUser, $discordId) {
                        $q->where('user_id', $lockedUser->id)->orWhere('discord_id', $discordId);
                    })
                    ->exists();
                if (!$boost1Exists) {
                    DiscordClaim::create([
                        'user_id' => $user->id,
                        'task_key' => 'boost_1',
                        'discord_id' => $discordId,
                        'reward_bolts' => 0.00,
                        'claimed_at' => now(),
                    ]);
                }
            }

            $txDescription = "Earned {$actualAwardedBolts} BOLTs for completing Discord Task: {$task['title']} ({$discordId})";
            if ($isBoostTask && $actualAwardedBolts < $rewardBolts) {
                $txDescription .= " (capped to 5,000 boost total; prior " . number_format($priorBoostAndAdmin, 0) . " subtracted)";
            }

            CreditTransaction::create([
                'user_id' => $user->id,
                'amount' => $actualAwardedBolts,
                'type' => 'discord_reward',
                'description' => $txDescription,
                'reference_id' => $taskKey,
            ]);
        });

        try {
            \Convoy\Facades\Activity::event('bolts:earn-claim')
                ->actor($user)
                ->description("Claimed earn reward (+{$actualAwardedBolts} BOLTs) for Discord Task: {$task['title']}")
                ->property(['task_key' => $taskKey, 'reward' => $actualAwardedBolts, 'discord_id' => $discordId])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {
        }

        return response()->json([
            'success' => true,
            'message' => "Congratulations! Successfully verified and claimed " . number_format($actualAwardedBolts, 2) . " BOLTs for {$task['title']}!",
            'data' => [
                'task_key' => $taskKey,
                'reward_bolts' => $actualAwardedBolts,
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
                'messages' => 0,
                'boosts' => 0,
                'invites' => 0,
                'real_invites' => 0,
                'bonus_invites' => 0,
                'real_boosts' => 0,
                'bonus_boosts' => 0,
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
            'messages' => (int) ($stats?->messages ?? 0),
            'boosts' => $baseBoosts + $bonusBoosts,
            'invites' => $validInvites + $bonusInvites,
            'real_invites' => $validInvites,
            'bonus_invites' => $bonusInvites,
            'real_boosts' => $baseBoosts,
            'bonus_boosts' => $bonusBoosts,
        ];
    }

    /**
     * True if the user has ever claimed a boost task, has active_boosts >= 1, or has claimable boosts >= 1.
     */
    protected function hasEverBoosted(int $userId, ?string $discordId, array $stats): bool
    {
        if (($stats['boosts'] ?? 0) >= 1) {
            return true;
        }

        if (!empty($discordId) && \Illuminate\Support\Facades\Schema::hasTable('discord_stats')) {
            if (\Illuminate\Support\Facades\Schema::hasColumn('discord_stats', 'active_boosts')) {
                $activeBoosts = (int) (\Illuminate\Support\Facades\DB::table('discord_stats')
                    ->where('discord_id', $discordId)
                    ->value('active_boosts') ?? 0);
                if ($activeBoosts >= 1) {
                    return true;
                }
            }
        }

        return DiscordClaim::whereIn('task_key', ['boost_1', 'boost_2'])
            ->where(function ($q) use ($userId, $discordId) {
                $q->where('user_id', $userId);
                if (!empty($discordId)) {
                    $q->orWhere('discord_id', $discordId);
                }
            })
            ->exists();
    }

    /**
     * Lifetime cumulative non-invite earned/free/admin BOLTs (excludes invites_* and paid top-ups).
     */
    protected function getLifetimeNonInviteBolts(int $userId): float
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('credit_transactions')) {
            return 0.0;
        }

        return (float) \Illuminate\Support\Facades\DB::table('credit_transactions')
            ->where('user_id', $userId)
            ->where('amount', '>', 0)
            ->whereIn('type', [
                'discord_reward',
                'admin_deposit',
                'admin_hard_set',
                'bonus',
                'reward_wheel',
                'reward_advent_2027',
            ])
            ->where(function ($q) {
                $q->where('type', '!=', 'discord_reward')
                    ->orWhereNull('reference_id')
                    ->orWhere('reference_id', 'NOT LIKE', 'invites_%');
            })
            ->sum('amount');
    }

    /**
     * Total prior boost rewards and manual/admin BOLT grants used to calculate remaining
     * delta toward the 5,000 BOLTs boost cap.
     */
    protected function getPriorBoostAndAdminBolts(int $userId, ?string $discordId): float
    {
        $txBoost = 0.0;
        $txAdmin = 0.0;
        if (\Illuminate\Support\Facades\Schema::hasTable('credit_transactions')) {
            $txBoost = (float) \Illuminate\Support\Facades\DB::table('credit_transactions')
                ->where('user_id', $userId)
                ->where('amount', '>', 0)
                ->where('type', 'discord_reward')
                ->whereIn('reference_id', ['boost_1', 'boost_2'])
                ->sum('amount');

            $txAdmin = (float) \Illuminate\Support\Facades\DB::table('credit_transactions')
                ->where('user_id', $userId)
                ->where('amount', '>', 0)
                ->whereIn('type', ['admin_deposit', 'admin_hard_set'])
                ->sum('amount');
        }

        $claimedBoostSum = (float) DiscordClaim::whereIn('task_key', ['boost_1', 'boost_2'])
            ->where(function ($q) use ($userId, $discordId) {
                $q->where('user_id', $userId);
                if (!empty($discordId)) {
                    $q->orWhere('discord_id', $discordId);
                }
            })
            ->sum('reward_bolts');

        return max($txBoost, $claimedBoostSum) + $txAdmin;
    }

    /**
     * Helper to get current count based on task category.
     */
    protected function getTaskCurrentCount(string $category, array $stats): int
    {
        return match ($category) {
            'invites' => $stats['invites'] ?? 0,
            'boosts' => $stats['boosts'] ?? 0,
            'messages' => $stats['messages'] ?? 0,
            default => 0,
        };
    }
}
