<?php

namespace Convoy\Http\Controllers\Client;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\Server;
use Convoy\Models\User;
use Convoy\Models\VpsPlan;
use Convoy\Services\Servers\SyncBuildService;
use Convoy\Services\Servers\ServerSuspensionService;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Enums\Server\PowerAction;
use Convoy\Enums\Server\SuspensionAction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ServerUpgradeController extends Controller
{
    /**
     * Resolve a server instance safely by numeric ID, short UUID, or full UUID.
     */
    protected function resolveServer(Request $request, $id = null): Server
    {
        $identifier = $id ?? $request->route('id') ?? $request->route('server');
        if (is_object($identifier) && $identifier instanceof Server) {
            return $identifier;
        }

        if (empty($identifier)) {
            abort(404, 'Server identifier not provided.');
        }

        /** @var User $user */
        $user = $request->user();
        if (!$user) {
            abort(401, 'Unauthenticated.');
        }

        $query = Server::with(['node', 'addresses'])
            ->where(function ($q) use ($identifier) {
                $q->where('uuid_short', (string) $identifier)
                  ->orWhere('uuid', (string) $identifier);
                if (is_numeric($identifier)) {
                    $q->orWhere('id', (int) $identifier);
                }
            });

        // Non-admin users are strictly scoped to their own servers
        if (!$user->root_admin) {
            $query->where('user_id', $user->id);
        }

        $server = $query->first();
        if (!$server) {
            abort(404, 'Server not found or access denied.');
        }

        return $server;
    }

    /**
     * Get available upgrade options and spec diffs for a specific server.
     */
    public function getUpgradeOptions(Request $request, $id = null): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $server = $this->resolveServer($request, $id);

        // Calculate current specs
        $currentCpu = max(1, (int) $server->cpu);
        $currentRamMb = $server->memory > 100000
            ? (int) round($server->memory / (1024 * 1024))
            : (int) $server->memory;
        $currentRamMb = max(1024, $currentRamMb);

        $currentDiskGb = $server->disk > 100000
            ? (int) round($server->disk / (1024 * 1024 * 1024))
            : (int) $server->disk;
        $currentDiskGb = max(10, $currentDiskGb);

        // Detect current plan name and price
        $currentPlan = null;
        $currentPrice = 0.0;

        if (!empty($server->description) && preg_match('/Plan:\s*([^|]+)/i', $server->description, $matches)) {
            $planName = trim($matches[1]);
            $currentPlan = VpsPlan::whereRaw('LOWER(name) = ?', [strtolower($planName)])->first();
        }

        if (!$currentPlan && $currentRamMb > 0) {
            $currentPlan = VpsPlan::where('ram', '<=', $currentRamMb)
                ->orderBy('ram', 'desc')
                ->first();
        }

        if ($currentPlan) {
            $currentPrice = (float) $currentPlan->price;
        } elseif ($server->plan_tier === 'paid') {
            $currentPrice = 10.00;
        } else {
            $currentPrice = 0.0;
        }

        // Fetch all plans ordered by price, ensuring defaults exist
        $allPlans = VpsPlan::forPlatform()->orderBy('price', 'asc')->get();
        if ($allPlans->isEmpty()) {
            $defaultPlans = [
                ['name' => 'VPS Nano',       'ram' => 13312, 'cpu' => 3,  'disk' => 100, 'price' => 1000.00, 'plan_type' => 'platform', 'description' => '5 Invites | 1k BOLTs • 100GB Storage • 13 GB RAM DDR4 • 3 Cores'],
                ['name' => 'VPS Micro',      'ram' => 21504, 'cpu' => 4,  'disk' => 160, 'price' => 1600.00, 'plan_type' => 'platform', 'description' => '8 Invites | 1.6k BOLTs • 160GB Storage • 21 GB RAM DDR4 • 4 Cores'],
                ['name' => 'VPS Mini',       'ram' => 25600, 'cpu' => 6,  'disk' => 200, 'price' => 2000.00, 'plan_type' => 'platform', 'description' => '10 Invites | 2k BOLTs • 25 GB RAM DDR4 • 6 Cores • 200GB Storage'],
                ['name' => 'VPS Small',      'ram' => 30720, 'cpu' => 6,  'disk' => 240, 'price' => 2400.00, 'plan_type' => 'platform', 'description' => '12 Invites | 2.4k BOLTs • 240GB Storage • 30 GB RAM DDR4 • 6 Cores'],
                ['name' => 'VPS Medium',     'ram' => 32768, 'cpu' => 8,  'disk' => 300, 'price' => 3000.00, 'plan_type' => 'platform', 'description' => '15 Invites | 3k BOLTs • 300GB Storage • 32 GB RAM DDR4 • 8 Cores'],
                ['name' => 'VPS Large',      'ram' => 40960, 'cpu' => 8,  'disk' => 320, 'price' => 3200.00, 'plan_type' => 'platform', 'description' => '16 Invites | 3.2k BOLTs • 320GB Storage • 40 GB RAM DDR4 • 8 Cores'],
                ['name' => 'VPS XL',         'ram' => 51200, 'cpu' => 10, 'disk' => 400, 'price' => 4000.00, 'plan_type' => 'platform', 'description' => '20 Invites | 4k BOLTs • 400GB Storage • 50 GB RAM DDR4 • 10 Cores'],
                ['name' => 'VPS XXL',        'ram' => 65536, 'cpu' => 10, 'disk' => 500, 'price' => 5000.00, 'plan_type' => 'platform', 'description' => '25 Invites | 5k BOLTs • 500GB Storage • 64 GB RAM DDR4 • 10 Cores'],
                ['name' => 'VPS Jumbo',      'ram' => 81920, 'cpu' => 12, 'disk' => 650, 'price' => 6000.00, 'plan_type' => 'platform', 'description' => '30 Invites | 6k BOLTs • 650GB Storage • 80 GB RAM DDR4 • 12 Cores'],
                ['name' => 'VPS Enterprise', 'ram' => 98304, 'cpu' => 16, 'disk' => 800, 'price' => 8000.00, 'plan_type' => 'platform', 'description' => '40 Invites | 8k BOLTs • 800GB Storage • 96 GB RAM DDR4 • 16 Cores'],
            ];
            foreach ($defaultPlans as $dp) {
                VpsPlan::create($dp);
            }
            $allPlans = VpsPlan::forPlatform()->orderBy('price', 'asc')->get();
        }

        // Filter eligible upgrade plans:
        // 1. Equal or greater disk space (prevent disk shrinking which corrupts filesystems)
        // 2. Higher or equal RAM and CPU
        // 3. Must not be the identical current plan
        $eligiblePlans = $allPlans->filter(function (VpsPlan $plan) use ($server, $currentPlan, $currentCpu, $currentRamMb, $currentDiskGb, $currentPrice) {
            // Cannot shrink disk under any circumstances
            if ((int) $plan->disk < $currentDiskGb) {
                return false;
            }

            // Must have at least equal or better RAM and CPU
            if ((int) $plan->ram < $currentRamMb || (int) $plan->cpu < $currentCpu) {
                return false;
            }

            // If same specs and name, it's the current plan
            if ($currentPlan && $plan->id === $currentPlan->id) {
                return false;
            }

            // Must offer some spec improvement
            $hasSpecImprovement = ($plan->cpu > $currentCpu) || ($plan->ram > $currentRamMb) || ($plan->disk > $currentDiskGb);

            if ($currentPrice > 0) {
                return ((float) $plan->price > $currentPrice) || $hasSpecImprovement;
            }

            return $hasSpecImprovement;
        })->values();

        // Format upgrade plans with delta calculations
        $formattedUpgradePlans = $eligiblePlans->map(function (VpsPlan $plan) use ($currentPrice, $currentCpu, $currentRamMb, $currentDiskGb) {
            $cost = max(0.0, (float) $plan->price - $currentPrice);

            return [
                'id'           => $plan->id,
                'name'         => $plan->name,
                'cpu'          => (int) $plan->cpu,
                'ram'          => (int) $plan->ram,
                'disk'         => (int) $plan->disk,
                'price'        => (float) $plan->price,
                'upgrade_cost' => (float) $cost,
                'description'  => $plan->description ?? 'High-performance cloud compute resource.',
                'diff'         => [
                    'cpu'  => (int) $plan->cpu - $currentCpu,
                    'ram'  => (int) $plan->ram - $currentRamMb,
                    'disk' => (int) $plan->disk - $currentDiskGb,
                ],
            ];
        });

        return response()->json([
            'server' => [
                'id'            => $server->uuid_short ?? $server->id,
                'internal_id'   => $server->id,
                'uuid'          => $server->uuid,
                'uuid_short'    => $server->uuid_short,
                'name'          => $server->name,
                'hostname'      => $server->hostname,
                'plan_tier'     => $server->plan_tier ?? 'free',
                'current_price' => $currentPrice,
                'current_specs' => [
                    'cpu'  => $currentCpu,
                    'ram'  => $currentRamMb,
                    'disk' => $currentDiskGb,
                ],
                'current_plan'  => $currentPlan ? [
                    'id'    => $currentPlan->id,
                    'name'  => $currentPlan->name,
                    'price' => (float) $currentPlan->price,
                    'cpu'   => (int) $currentPlan->cpu,
                    'ram'   => (int) $currentPlan->ram,
                    'disk'  => (int) $currentPlan->disk,
                ] : null,
            ],
            'user_credits'  => (float) $user->credits,
            'upgrade_plans' => $formattedUpgradePlans,
        ]);
    }

    /**
     * Process the upgrade for a server.
     */
    public function upgrade(Request $request, $id = null): JsonResponse
    {
        $validated = $request->validate([
            'plan_id' => 'required|integer|exists:vps_plans,id',
        ]);

        /** @var User $user */
        $user = $request->user();
        $server = $this->resolveServer($request, $id);

        /** @var VpsPlan $targetPlan */
        $targetPlan = VpsPlan::findOrFail($validated['plan_id']);

        // Current specs
        $currentCpu = max(1, (int) $server->cpu);
        $currentRamMb = $server->memory > 100000
            ? (int) round($server->memory / (1024 * 1024))
            : (int) $server->memory;
        $currentRamMb = max(1024, $currentRamMb);

        $currentDiskGb = $server->disk > 100000
            ? (int) round($server->disk / (1024 * 1024 * 1024))
            : (int) $server->disk;
        $currentDiskGb = max(10, $currentDiskGb);

        // Current price
        $currentPlan = null;
        if (!empty($server->description) && preg_match('/Plan:\s*([^|]+)/i', $server->description, $matches)) {
            $planName = trim($matches[1]);
            $currentPlan = VpsPlan::whereRaw('LOWER(name) = ?', [strtolower($planName)])->first();
        }

        if (!$currentPlan && $currentRamMb > 0) {
            $currentPlan = VpsPlan::where('ram', '<=', $currentRamMb)
                ->orderBy('ram', 'desc')
                ->first();
        }

        if ($currentPlan) {
            $currentPrice = (float) $currentPlan->price;
        } elseif ($server->plan_tier === 'paid') {
            $currentPrice = 10.00;
        } else {
            $currentPrice = 0.0;
        }

        // Check disk shrinking constraint
        if ((int) $targetPlan->disk < $currentDiskGb) {
            return response()->json([
                'message' => 'Disk downsizing is not permitted as it leads to filesystem corruption and data loss.',
            ], 422);
        }

        // Calculate upgrade cost
        $upgradeCost = max(0.0, (float) $targetPlan->price - $currentPrice);

        // Check user balance upfront
        if ((float) $user->credits < $upgradeCost) {
            return response()->json([
                'message'   => 'Insufficient BOLTs balance for this upgrade. Required: ' . number_format($upgradeCost, 2) . ' BOLTs, Available: ' . number_format($user->credits, 2) . ' BOLTs.',
                'required'  => $upgradeCost,
                'available' => (float) $user->credits,
            ], 400);
        }

        try {
            $result = DB::transaction(function () use ($user, $server, $targetPlan, $upgradeCost) {
                /** @var User $freshUser */
                $freshUser = User::lockForUpdate()->findOrFail($user->id);

                if ((float) $freshUser->credits < $upgradeCost) {
                    throw new \RuntimeException(
                        'Insufficient BOLTs balance for this upgrade. Required: ' . number_format($upgradeCost, 2) . ' BOLTs, Available: ' . number_format($freshUser->credits, 2) . ' BOLTs.'
                    );
                }

                // Deduct credits
                if ($upgradeCost > 0) {
                    $freshUser->credits = (float) $freshUser->credits - $upgradeCost;
                    $freshUser->save();

                    $freshUser->creditTransactions()->create([
                        'amount'       => -$upgradeCost,
                        'type'         => 'deduction',
                        'description'  => "Upgraded VPS '{$server->name}' to plan {$targetPlan->name}",
                        'reference_id' => 'UPGRADE-' . Str::upper(Str::random(8)),
                    ]);
                }

                // Update server hardware specifications (cpu/memory/disk are direct columns)
                $memoryBytes = (int) $targetPlan->ram * 1024 * 1024;
                $diskBytes   = (int) $targetPlan->disk * 1024 * 1024 * 1024;

                $server->cpu    = (int) $targetPlan->cpu;
                $server->memory = $memoryBytes;
                $server->disk   = $diskBytes;

                // Update description metadata with new plan name
                if (!empty($server->description) && preg_match('/Plan:\s*[^|]+/i', $server->description)) {
                    $server->description = preg_replace('/Plan:\s*[^|]+/i', "Plan: {$targetPlan->name} ", $server->description);
                } else {
                    $server->description = "Plan: {$targetPlan->name} | " . ($server->description ?? '');
                }

                $wasSuspended = ($server->status === 'suspended');

                // Upgrading with BOLTs does NOT switch servers to paid tier.
                // Servers strictly retain their existing plan_tier (free tier remains free).
                if ($server->plan_tier === 'paid') {
                    // Retain paid tier: exempt from 72-hour activity timer
                    $server->activity_expires_at = null;
                    $server->reactivation_codes_completed = 0;

                    if (!$server->expires_at || Carbon::parse($server->expires_at)->isPast() || Carbon::parse($server->expires_at)->diffInDays(Carbon::now()) < 30) {
                        $server->expires_at = Carbon::now()->addDays(30);
                    }

                    if ($wasSuspended) {
                        $server->status       = null;
                        $server->suspended_at = null;
                    }
                } else {
                    // Free tier servers: preserve free tier status and activity requirements
                    $server->plan_tier = 'free';

                    // Ensure activity expiration timer remains active
                    if (!$server->activity_expires_at) {
                        $server->activity_expires_at = Carbon::now()->addHours(72);
                    }
                    if (!$server->expires_at) {
                        $server->expires_at = $server->activity_expires_at;
                    }
                }

                $server->save();

                // Activity logs
                try {
                    \Convoy\Facades\Activity::event('server:upgrade')
                        ->actor($freshUser)
                        ->subject($server)
                        ->description("Upgraded VPS '{$server->name}' to plan {$targetPlan->name} for {$upgradeCost} BOLTs")
                        ->property([
                            'server_id'    => $server->id,
                            'server_name'  => $server->name,
                            'target_plan'  => $targetPlan->name,
                            'upgrade_cost' => $upgradeCost,
                            'new_specs'    => [
                                'cpu'     => (int) $targetPlan->cpu,
                                'ram_mb'  => (int) $targetPlan->ram,
                                'disk_gb' => (int) $targetPlan->disk,
                            ],
                        ])
                        ->withRequestMetadata()
                        ->log();

                    if ($upgradeCost > 0) {
                        \Convoy\Facades\Activity::event('bolts:spend-upgrade')
                            ->actor($freshUser)
                            ->subject($server)
                            ->description("Spent {$upgradeCost} BOLTs upgrading VPS '{$server->name}' to {$targetPlan->name}")
                            ->property(['amount' => $upgradeCost, 'server_name' => $server->name])
                            ->withRequestMetadata()
                            ->log();
                    }
                } catch (\Throwable $ae) {
                    Log::warning('Failed logging upgrade activity: ' . $ae->getMessage());
                }

                return [
                    'server'        => $server,
                    'fresh_user'    => $freshUser,
                    'was_suspended' => $wasSuspended,
                ];
            });

            /** @var Server $updatedServer */
            $updatedServer = $result['server'];
            /** @var User $updatedUser */
            $updatedUser   = $result['fresh_user'];
            $wasSuspended  = $result['was_suspended'];

            // Unsuspend in Proxmox if it was previously suspended AND is on paid tier
            if ($wasSuspended && $updatedServer->plan_tier === 'paid') {
                try {
                    app(ServerSuspensionService::class)
                        ->toggle($updatedServer, SuspensionAction::UNSUSPEND);
                } catch (\Throwable $se) {
                    Log::warning("Could not automatically unsuspend server #{$updatedServer->id} in Proxmox: " . $se->getMessage());
                }
            }

            // Sync hardware changes to Proxmox
            try {
                $service = app(SyncBuildService::class);
                $service->handle($updatedServer);
            } catch (\Throwable $pe) {
                Log::error("Failed syncing build modification in Proxmox for server #{$updatedServer->id}: " . $pe->getMessage());
            }

            // Always automatically restart VM so new CPU, RAM, and expanded disk take effect immediately (only if not suspended)
            $rebootInitiated = false;
            if (!$updatedServer->isSuspended()) {
                try {
                    $power = app(ProxmoxPowerRepository::class);
                    $power->setServer($updatedServer)->send(PowerAction::RESTART);
                    $rebootInitiated = true;
                } catch (\Throwable $pwe) {
                    Log::warning("Could not automatically reboot server #{$updatedServer->id} after upgrade: " . $pwe->getMessage());
                }
            }

            return response()->json([
                'success'          => true,
                'message'          => "Server '{$updatedServer->name}' was successfully upgraded to {$targetPlan->name}!",
                'reboot_initiated' => $rebootInitiated,
                'remaining_bolts'  => (float) $updatedUser->credits,
                'server'           => [
                    'id'          => $updatedServer->uuid_short ?? $updatedServer->id,
                    'internal_id' => $updatedServer->id,
                    'name'        => $updatedServer->name,
                    'plan_tier'   => $updatedServer->plan_tier,
                    'cpu'         => (int) $updatedServer->cpu,
                    'ram'         => (int) $targetPlan->ram,
                    'disk'        => (int) $targetPlan->disk,
                    'description' => $updatedServer->description,
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('Server upgrade failed: ' . $e->getMessage(), ['trace' => $e->getTraceAsString()]);

            return response()->json([
                'message' => 'Upgrade failed: ' . $e->getMessage(),
            ], 500);
        }
    }
}
