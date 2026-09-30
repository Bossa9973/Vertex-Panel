<?php

namespace Convoy\Http\Controllers\Client;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\Server;
use Convoy\Models\User;
use Convoy\Models\VpsPlan;
use Convoy\Services\Servers\SyncBuildService;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Enums\Server\PowerAction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ServerUpgradeController extends Controller
{
    /**
     * Get available upgrade options and spec diffs for a specific server.
     */
    public function getUpgradeOptions(Request $request, $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        /** @var Server $server */
        $server = Server::with(['node', 'addresses'])
            ->where('user_id', $user->id)
            ->where(function ($q) use ($id) {
                if (is_numeric($id)) {
                    $q->where('id', (int) $id)->orWhere('uuid', $id);
                } else {
                    $q->where('uuid', $id);
                }
            })
            ->firstOrFail();

        // Calculate current specs
        $currentCpu = (int) $server->cpu;
        $currentRamMb = $server->memory > 100000
            ? (int) round($server->memory / (1024 * 1024))
            : (int) $server->memory;
        $currentDiskGb = $server->disk > 100000
            ? (int) round($server->disk / (1024 * 1024 * 1024))
            : (int) $server->disk;

        // Detect current plan name and price
        $currentPlan = null;
        $currentPrice = 0.0;

        if (!empty($server->description) && preg_match('/Plan:\s*([^|]+)/i', $server->description, $matches)) {
            $planName = trim($matches[1]);
            $currentPlan = VpsPlan::where('name', $planName)->first();
        }

        if (!$currentPlan && $currentRamMb > 0) {
            $currentPlan = VpsPlan::where('ram', '<=', $currentRamMb)
                ->orderBy('ram', 'desc')
                ->first();
        }

        if ($server->plan_tier === 'paid') {
            $currentPrice = $currentPlan ? (float) $currentPlan->price : 10.00;
        } else {
            $currentPrice = 0.0; // Free tier
        }

        // Fetch all plans ordered by price
        $allPlans = VpsPlan::orderBy('price', 'asc')->get();

        // Filter eligible upgrade plans:
        // 1. Equal or greater disk space (prevent disk shrinking which corrupts filesystems)
        // 2. Higher or equal RAM and CPU
        // 3. For paid servers: strictly higher price or strictly higher specs
        // 4. Must not be the identical current plan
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

            if ($server->plan_tier === 'paid') {
                return (float) $plan->price > $currentPrice || $hasSpecImprovement;
            }

            // For free servers, any paid plan is an eligible upgrade
            return true;
        })->values();

        // Format upgrade plans with delta calculations
        $formattedUpgradePlans = $eligiblePlans->map(function (VpsPlan $plan) use ($server, $currentPrice, $currentCpu, $currentRamMb, $currentDiskGb) {
            if ($server->plan_tier === 'paid') {
                $cost = max(0.0, (float) $plan->price - $currentPrice);
            } else {
                // Free server upgrading to paid tier: pays target plan price
                $cost = (float) $plan->price;
            }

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
                'id'            => $server->id,
                'uuid'          => $server->uuid,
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
    public function upgrade(
        Request $request,
        $id,
        SyncBuildService $buildModificationService,
        ProxmoxPowerRepository $powerRepository
    ): JsonResponse {
        $validated = $request->validate([
            'plan_id' => 'required|integer|exists:vps_plans,id',
        ]);

        /** @var User $user */
        $user = $request->user();

        /** @var Server $server */
        $server = Server::with(['node', 'addresses'])
            ->where('user_id', $user->id)
            ->where(function ($q) use ($id) {
                if (is_numeric($id)) {
                    $q->where('id', (int) $id)->orWhere('uuid', $id);
                } else {
                    $q->where('uuid', $id);
                }
            })
            ->firstOrFail();

        /** @var VpsPlan $targetPlan */
        $targetPlan = VpsPlan::findOrFail($validated['plan_id']);

        // Current specs
        $currentCpu = (int) $server->cpu;
        $currentRamMb = $server->memory > 100000
            ? (int) round($server->memory / (1024 * 1024))
            : (int) $server->memory;
        $currentDiskGb = $server->disk > 100000
            ? (int) round($server->disk / (1024 * 1024 * 1024))
            : (int) $server->disk;

        // Current price
        $currentPrice = 0.0;
        if ($server->plan_tier === 'paid') {
            if (!empty($server->description) && preg_match('/Plan:\s*([^|]+)/i', $server->description, $matches)) {
                $p = VpsPlan::where('name', trim($matches[1]))->first();
                if ($p) {
                    $currentPrice = (float) $p->price;
                }
            }
            if ($currentPrice <= 0.0) {
                $currentPrice = 10.00;
            }
        }

        // Check disk shrinking constraint
        if ((int) $targetPlan->disk < $currentDiskGb) {
            return response()->json([
                'message' => 'Disk downsizing is not permitted as it leads to filesystem corruption and data loss.',
            ], 422);
        }

        // Calculate upgrade cost
        $upgradeCost = ($server->plan_tier !== 'paid')
            ? (float) $targetPlan->price
            : max(0.0, (float) $targetPlan->price - $currentPrice);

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

                // Update server limits & specifications
                $memoryBytes = (int) $targetPlan->ram * 1024 * 1024;
                $diskBytes   = (int) $targetPlan->disk * 1024 * 1024 * 1024;

                $limits = is_array($server->limits) ? $server->limits : (json_decode($server->limits, true) ?? []);
                $limits['cpu']    = (int) $targetPlan->cpu;
                $limits['memory'] = $memoryBytes;
                $limits['disk']   = $diskBytes;

                $server->cpu    = (int) $targetPlan->cpu;
                $server->memory = $memoryBytes;
                $server->disk   = $diskBytes;
                $server->limits = $limits;

                // Update description metadata with new plan
                if (!empty($server->description) && preg_match('/Plan:\s*[^|]+/i', $server->description)) {
                    $server->description = preg_replace('/Plan:\s*[^|]+/i', "Plan: {$targetPlan->name} ", $server->description);
                } else {
                    $server->description = "Plan: {$targetPlan->name} | " . ($server->description ?? '');
                }

                // If upgrading free tier to paid, convert to 30-day paid cycle and clear 72h activity check
                if ($server->plan_tier !== 'paid') {
                    $server->plan_tier           = 'paid';
                    $server->activity_expires_at = null;
                    $server->expires_at          = Carbon::now()->addDays(30);
                }

                $server->save();

                // Activity logs
                try {
                    \Convoy\Facades\Activity::event('server:upgrade')
                        ->actor($freshUser)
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
                        ]);

                    if ($upgradeCost > 0) {
                        \Convoy\Facades\Activity::event('bolts:spend-upgrade')
                            ->actor($freshUser)
                            ->description("Spent {$upgradeCost} BOLTs upgrading VPS '{$server->name}' to {$targetPlan->name}")
                            ->property(['amount' => $upgradeCost, 'server_name' => $server->name]);
                    }
                } catch (\Throwable $ae) {
                    Log::warning('Failed logging upgrade activity: ' . $ae->getMessage());
                }

                return [
                    'server'     => $server,
                    'fresh_user' => $freshUser,
                ];
            });

            /** @var Server $updatedServer */
            $updatedServer = $result['server'];
            /** @var User $updatedUser */
            $updatedUser   = $result['fresh_user'];

            // Sync hardware changes to Proxmox
            try {
                $buildModificationService->handle($updatedServer);
            } catch (\Throwable $pe) {
                Log::error("Failed syncing build modification in Proxmox for server #{$updatedServer->id}: " . $pe->getMessage());
            }

            // Always automatically restart VM so new CPU, RAM, and expanded disk take effect immediately
            $rebootInitiated = false;
            try {
                $powerRepository->setServer($updatedServer)->send(PowerAction::RESTART);
                $rebootInitiated = true;
            } catch (\Throwable $pwe) {
                Log::warning("Could not automatically reboot server #{$updatedServer->id} after upgrade: " . $pwe->getMessage());
            }

            return response()->json([
                'success'          => true,
                'message'          => "Server '{$updatedServer->name}' was successfully upgraded to {$targetPlan->name}!",
                'reboot_initiated' => $rebootInitiated,
                'remaining_bolts'  => (float) $updatedUser->credits,
                'server'           => [
                    'id'          => $updatedServer->id,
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
