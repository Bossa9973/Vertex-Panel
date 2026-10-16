<?php

namespace Convoy\Http\Controllers\Api\Client;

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
     * Get earn status and list of claimed/unclaimed tasks for authenticated user.
     */
    public function status(Request $request): JsonResponse
    {
        $user = $request->user();
        $claims = DiscordClaim::where('user_id', $user->id)->get()->keyBy('task_key');
        $settings = $this->getAwardsSettings();

        $formattedTasks = [];
        foreach ($this->tasks as $key => $task) {
            if (!$this->isTaskEnabled($key, $task, $settings)) {
                continue;
            }

            $claim = $claims->get($key);
            $formattedTasks[] = array_merge($task, [
                'is_claimed' => !is_null($claim),
                'claimed_at' => $claim ? $claim->claimed_at->toIso8601String() : null,
                'discord_id' => $claim ? $claim->discord_id : $user->discord_id,
            ]);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'user_credits' => (float) $user->credits,
                'discord_id' => $user->discord_id,
                'discord_username' => $user->discord_username,
                'tasks' => $formattedTasks,
            ],
        ]);
    }

    /**
     * Link / connect user's Discord account.
     */
    public function connectDiscord(Request $request): JsonResponse
    {
        $request->validate([
            'discord_id' => 'required|string|min:3',
        ]);

        $user = $request->user();
        $discordId = trim($request->input('discord_id'));
        $discordUsername = trim($request->input('discord_username', $discordId));

        $user->discord_id = $discordId;
        $user->discord_username = $discordUsername;
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Discord account successfully linked to your profile!',
            'data' => [
                'discord_id' => $user->discord_id,
                'discord_username' => $user->discord_username,
            ],
        ]);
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
        $discordId = trim($request->input('discord_id', $user->discord_id ?? ''));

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

        $existingClaim = DiscordClaim::where('user_id', $user->id)
            ->where('task_key', $taskKey)
            ->first();

        if ($existingClaim) {
            return response()->json([
                'success' => false,
                'message' => 'You have already claimed the reward for this task.',
            ], 400);
        }

        $task = $this->tasks[$taskKey];
        $rewardBolts = (float) $task['reward_bolts'];

        // Hard cap: User balance cannot exceed 8,000 BOLTs
        if (($user->credits + $rewardBolts) > 8000) {
            return response()->json([
                'success' => false,
                'message' => "Cannot claim reward: Your balance cannot exceed the 8,000 BOLTs limit (Current: " . number_format($user->credits, 2) . ", Reward: " . number_format($rewardBolts, 2) . ").",
            ], 400);
        }

        // Save linked discord_id on user if not set
        if (!$user->discord_id) {
            $user->discord_id = $discordId;
        }

        $user->credits += $rewardBolts;
        $user->save();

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

        return response()->json([
            'success' => true,
            'message' => "Congratulations! Successfully claimed " . number_format($rewardBolts, 2) . " BOLTs for {$task['title']}!",
            'data' => [
                'task_key' => $taskKey,
                'reward_bolts' => $rewardBolts,
                'new_balance' => (float) $user->credits,
            ],
        ]);
    }
}
