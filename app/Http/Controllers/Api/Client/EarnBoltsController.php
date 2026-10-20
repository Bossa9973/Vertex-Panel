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
        'invites_5' => [
            'key' => 'invites_5',
            'title' => 'VPS Nano (5 Invites)',
            'category' => 'invites',
            'requirement_text' => '5 invites | 1k BOLTs • 100GB Storage • 13 GB RAM DDR4 • 3 Cores',
            'target_count' => 5,
            'reward_bolts' => 1000.00,
            'specs' => [
                'plan_name' => 'VPS Nano',
                'invites'   => 5,
                'bolts'     => 1000,
                'storage'   => '100GB',
                'ram'       => '13 GB DDR4',
                'cpu'       => '3 Cores',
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
                'invites'   => 8,
                'bolts'     => 1600,
                'storage'   => '160GB',
                'ram'       => '21 GB DDR4',
                'cpu'       => '4 Cores',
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
                'invites'   => 10,
                'bolts'     => 2000,
                'storage'   => '200GB',
                'ram'       => '25 GB DDR4',
                'cpu'       => '6 Cores',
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
                'invites'   => 12,
                'bolts'     => 2400,
                'storage'   => '240GB',
                'ram'       => '30 GB DDR4',
                'cpu'       => '6 Cores',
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
                'invites'   => 15,
                'bolts'     => 3000,
                'storage'   => '300GB',
                'ram'       => '32 GB DDR4',
                'cpu'       => '8 Cores',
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
                'invites'   => 16,
                'bolts'     => 3200,
                'storage'   => '320GB',
                'ram'       => '40 GB DDR4',
                'cpu'       => '8 Cores',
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
                'invites'   => 20,
                'bolts'     => 4000,
                'storage'   => '400GB',
                'ram'       => '50 GB DDR4',
                'cpu'       => '10 Cores',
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
                'invites'   => 25,
                'bolts'     => 5000,
                'storage'   => '500GB',
                'ram'       => '64 GB DDR4',
                'cpu'       => '10 Cores',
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
                'invites'   => 30,
                'bolts'     => 6000,
                'storage'   => '650GB',
                'ram'       => '80 GB DDR4',
                'cpu'       => '12 Cores',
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
                'invites'   => 40,
                'bolts'     => 8000,
                'storage'   => '800GB',
                'ram'       => '96 GB DDR4',
                'cpu'       => '16 Cores',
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
