<?php

namespace Convoy\Http\Controllers\Admin;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminUserBalanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min((int) $request->query('per_page', 50), 200);

        $users = User::withCount('servers')
            ->orderBy('id', 'desc')
            ->paginate($perPage)
            ->through(function (User $user) {
                return [
                    'id'           => $user->id,
                    'name'         => $user->name,
                    'email'        => $user->email,
                    'credits'      => (float) $user->credits,
                    'root_admin'   => (bool) $user->root_admin,
                    'servers_count'=> $user->servers_count,
                    'created_at'   => $user->created_at->toIso8601String(),
                ];
            });

        return response()->json([
            'users' => $users,
        ]);
    }

    public function updateCredits(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'action' => 'required|string|in:add,remove,set',
            'amount' => 'required|numeric|min:0.01',
            'description' => 'nullable|string|max:191',
        ]);

        /** @var User $user */
        $user = User::findOrFail($id);
        /** @var User $adminUser */
        $adminUser = $request->user();

        // Check if caller is CEO / Server Owner
        $isCeo = ($adminUser && $adminUser->id === 1);
        $ceoDiscordId = trim((string) env('CEO_DISCORD_ID', ''));
        if ($adminUser && $ceoDiscordId !== '' && $adminUser->discord_id === $ceoDiscordId) {
            $isCeo = true;
        }

        // 1. Block admin granting credits to themselves
        if ($adminUser && $user->id === $adminUser->id && !$isCeo) {
            \Convoy\Services\OwnerAlertService::queueAlert([
                'title'             => '🚨 SECURITY ALERT: Admin Attempted Credit Self-Grant',
                'description'       => "Administrator {$adminUser->name} (#{$adminUser->id}) attempted to alter credits for themselves on the admin panel ({$request->action} {$request->amount} BOLTs).",
                'admin_discord_id'  => $adminUser->discord_id,
                'admin_name'        => $adminUser->name,
                'target_discord_id' => $user->discord_id,
                'target_name'       => $user->name,
                'violation_type'    => 'bolts_self_grant',
                'details'           => [
                    'action' => $request->action,
                    'amount' => $request->amount,
                    'description' => $request->description,
                ],
            ]);

            return response()->json([
                'message' => 'Staff members are strictly prohibited from altering credits on their own account. The Server Owner has been alerted.',
            ], 403);
        }

        // 2. Block admin granting credits to another admin
        if ((bool) $user->root_admin && !$isCeo) {
            \Convoy\Services\OwnerAlertService::queueAlert([
                'title'             => '🚨 SECURITY ALERT: Admin-to-Admin Credit Grant Attempt',
                'description'       => "Administrator " . ($adminUser?->name ?? 'Staff') . " attempted to alter credits for fellow administrator {$user->name} (#{$user->id}) on the admin panel ({$request->action} {$request->amount} BOLTs).",
                'admin_discord_id'  => $adminUser?->discord_id,
                'admin_name'        => $adminUser?->name,
                'target_discord_id' => $user->discord_id,
                'target_name'       => $user->name,
                'violation_type'    => 'bolts_admin_to_admin',
                'details'           => [
                    'action' => $request->action,
                    'amount' => $request->amount,
                    'description' => $request->description,
                ],
            ]);

            return response()->json([
                'message' => 'Policy Violation: Administrators are strictly prohibited from granting or altering credits for other administrators. The Server Owner has been alerted.',
            ], 403);
        }

        $action = $request->action;
        $amount = (float) $request->amount;
        $description = $request->description ?: 'Admin Credit Adjustment';

        try {
            DB::transaction(function () use ($user, $action, $amount, $description) {
                /** @var User $lockedUser */
                $lockedUser = User::where('id', $user->id)->lockForUpdate()->firstOrFail();

                if ($action === 'add') {
                    if (($lockedUser->credits + $amount) > 8000) {
                        throw new \InvalidArgumentException(
                            "Cannot add balance: Resulting balance would exceed the 8,000 BOLTs hard cap (Current: {$lockedUser->credits}, Adding: {$amount})."
                        );
                    }
                    $lockedUser->increment('credits', $amount);
                    $lockedUser->creditTransactions()->create([
                        'amount'       => $amount,
                        'type'         => 'topup',
                        'description'  => "[Admin Deposit] {$description}",
                        'reference_id' => 'ADMIN-ADD-' . Str::upper(Str::random(6)),
                    ]);
                    $user->credits = $lockedUser->credits;
                } elseif ($action === 'remove') {
                    $actualDeduction = min((float) $lockedUser->credits, $amount);
                    $lockedUser->decrement('credits', $actualDeduction);
                    $lockedUser->creditTransactions()->create([
                        'amount'       => -$actualDeduction,
                        'type'         => 'deduction',
                        'description'  => "[Admin Deduction] {$description}",
                        'reference_id' => 'ADMIN-SUB-' . Str::upper(Str::random(6)),
                    ]);
                    $user->credits = $lockedUser->credits;
                } elseif ($action === 'set') {
                    if ($amount > 8000) {
                        throw new \InvalidArgumentException(
                            "Cannot set balance: Amount ({$amount} BOLTs) exceeds the 8,000 BOLTs hard cap."
                        );
                    }
                    $diff = $amount - (float) $lockedUser->credits;
                    $lockedUser->update(['credits' => $amount]);
                    $lockedUser->creditTransactions()->create([
                        'amount'       => $diff,
                        'type'         => $diff >= 0 ? 'topup' : 'deduction',
                        'description'  => "[Admin Balance Override] Set balance to $" . number_format($amount, 2),
                        'reference_id' => 'ADMIN-SET-' . Str::upper(Str::random(6)),
                    ]);
                    $user->credits = $amount;
                }
            });
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Failed to commit balance update: ' . $e->getMessage(),
            ], 500);
        }

        /** @var User $adminUser */
        $adminUser = $request->user();

        try {
            \Convoy\Facades\Activity::event('bolts:admin-update')
                ->actor($adminUser)
                ->description("Admin '{$adminUser->name}' {$action} {$amount} BOLTs for user '{$user->name}' ({$user->email}) - New Balance: {$user->credits}")
                ->property([
                    'target_user_id'    => $user->id,
                    'target_user_email' => $user->email,
                    'action'            => $action,
                    'amount'            => $amount,
                    'new_balance'       => (float) $user->credits,
                    'reason'            => $description,
                ])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'credits' => (float) $user->credits,
            'message' => "User balance updated successfully.",
        ]);
    }
}
