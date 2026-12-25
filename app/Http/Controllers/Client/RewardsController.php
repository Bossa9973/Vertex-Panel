<?php

namespace Convoy\Http\Controllers\Client;

use Convoy\Http\Controllers\ApiController;
use Convoy\Services\Rewards\RewardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class RewardsController extends ApiController
{
    public function __construct(protected RewardService $rewards)
    {
    }

    public function wheelStatus(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication required.',
            ], 401);
        }

        try {
            return response()->json([
                'success' => true,
                'data' => $this->rewards->getWheelStatus($user),
            ]);
        } catch (\Throwable $e) {
            Log::error('[rewards] wheelStatus failed (serving safe fallback): ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);

            return response()->json([
                'success' => true,
                'data' => $this->rewards->buildSafeFallbackWheelStatus($user, $e->getMessage()),
            ]);
        }
    }

    public function spinWheel(Request $request): JsonResponse
    {
        $ipHash = hash('sha256', (string) $request->ip() . '|' . config('app.key'));
        $result = $this->rewards->spinWheel($request->user(), $ipHash);

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    public function feed(Request $request): JsonResponse
    {
        try {
            return response()->json([
                'success' => true,
                'data' => $this->rewards->getLiveDropsFeed(20),
            ]);
        } catch (\Throwable $e) {
            Log::warning('[rewards] feed failed: ' . $e->getMessage());

            return response()->json([
                'success' => true,
                'data' => [],
            ]);
        }
    }

    public function inventory(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->rewards->getInventory($request->user()),
        ]);
    }

    public function redeemItem(Request $request, int $id): JsonResponse
    {
        $serverId = $request->input('server_id') ? (int) $request->input('server_id') : null;
        $result = $this->rewards->redeemInventoryItem($request->user(), $id, $serverId);

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    public function adventStatus(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'data' => $this->rewards->getAdventStatus($request->user()),
        ]);
    }

    public function openAdventDay(Request $request, int $day): JsonResponse
    {
        $ipHash = hash('sha256', (string) $request->ip() . '|' . config('app.key'));
        $result = $this->rewards->openAdventDay($request->user(), $day, $ipHash);

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    /**
     * Read-only simulation for root admins to preview every rarity animation
     * without mutating credits, inventory, or cooldowns.
     */
    public function adminPreview(Request $request): JsonResponse
    {
        $user = $request->user();
        if (!$user || !$user->root_admin) {
            return response()->json(['success' => false, 'message' => 'Admin access required.'], 403);
        }

        $bounds = $this->rewards->getAdventBounds();

        $validated = $request->validate([
            'mode' => 'required|in:wheel,advent',
            'rarity' => 'required|in:random,common,uncommon,rare,epic,legendary,mythic',
            'day' => 'nullable|integer|min:1|max:' . $bounds['total_days'],
            'prize_type' => 'nullable|in:bolts,vps_voucher,wheel_recharge,vps_nano_pass,vps_days',
        ]);

        return response()->json([
            'success' => true,
            'data' => $this->rewards->buildPreviewResult(
                $validated['mode'],
                $validated['rarity'],
                isset($validated['day']) ? (int) $validated['day'] : $bounds['peak_day'],
                $validated['prize_type'] ?? null
            ),
        ]);
    }
}
