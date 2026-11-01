<?php

namespace Convoy\Http\Controllers\Admin;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\ActivityLog;
use Convoy\Models\CreditTransaction;
use Convoy\Models\PersonalAccessToken;
use Convoy\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AdminEonController extends Controller
{
    /**
     * Get system-wide EON AI usage telemetry, token tallies, and recent events.
     * GET /api/admin/eon/overview
     */
    public function overview(Request $request): JsonResponse
    {
        if (! $this->authorizeAdmin($request, 'view_eon_overview')) {
            abort(403, 'You do not have permission to view EON AI administration.');
        }

        $activeTokens = PersonalAccessToken::where('name', 'eon-cli')->count();
        $activeUsers = PersonalAccessToken::where('name', 'eon-cli')
            ->distinct('tokenable_id')
            ->count('tokenable_id');

        $totalInferences = CreditTransaction::where('reference_id', 'like', 'EON-%')->count();
        $totalBoltsSpent = abs((float) CreditTransaction::where('reference_id', 'like', 'EON-%')->sum('amount'));

        $since24h = Carbon::now()->subDay();
        $inferences24h = CreditTransaction::where('reference_id', 'like', 'EON-%')
            ->where('created_at', '>=', $since24h)
            ->count();
        $boltsSpent24h = abs((float) CreditTransaction::where('reference_id', 'like', 'EON-%')
            ->where('created_at', '>=', $since24h)
            ->sum('amount'));

        // Recent EON activity
        $recentLogs = ActivityLog::with('actor')
            ->where('event', 'like', 'eon:%')
            ->orderBy('id', 'desc')
            ->take(15)
            ->get()
            ->map(function (ActivityLog $l) {
                return [
                    'id'          => $l->id,
                    'event'       => $l->event,
                    'description' => $l->description,
                    'actor'       => $l->actor ? [
                        'id'    => $l->actor->id,
                        'name'  => $l->actor->name,
                        'email' => $l->actor->email,
                    ] : null,
                    'ip'          => $l->ip,
                    'properties'  => $l->properties ? $l->properties->toArray() : [],
                    'created_at'  => $l->created_at ? $l->created_at->toIso8601String() : null,
                ];
            });

        return response()->json([
            'ok' => true,
            'data' => [
                'active_tokens'        => $activeTokens,
                'active_users'         => $activeUsers,
                'total_inferences'     => $totalInferences,
                'total_bolts_spent'    => round($totalBoltsSpent, 4),
                'inferences_last_24h'  => $inferences24h,
                'bolts_spent_last_24h' => round($boltsSpent24h, 4),
                'recent_activity'      => $recentLogs,
            ],
        ]);
    }

    /**
     * List users who have EON CLI tokens or EON AI inference activity.
     * GET /api/admin/eon/users
     */
    public function users(Request $request): JsonResponse
    {
        if (! $this->authorizeAdmin($request, 'view_eon_overview')) {
            abort(403, 'You do not have permission to view EON AI administration.');
        }

        $search = trim((string) $request->query('search', ''));
        $perPage = min(max((int) $request->query('per_page', 25), 5), 100);

        // Find user IDs with active tokens or EON credit transactions
        $tokenUserIds = PersonalAccessToken::where('name', 'eon-cli')
            ->pluck('tokenable_id')
            ->all();

        $txUserIds = CreditTransaction::where('reference_id', 'like', 'EON-%')
            ->distinct()
            ->pluck('user_id')
            ->all();

        $relevantUserIds = array_values(array_unique(array_merge($tokenUserIds, $txUserIds)));

        $query = User::whereIn('id', $relevantUserIds);

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('discord_username', 'like', "%{$search}%");
            });
        }

        $users = $query->orderBy('id', 'desc')->paginate($perPage);

        $items = collect($users->items())->map(function (User $u) {
            $activeTokenCount = $u->tokens()->where('name', 'eon-cli')->count();
            $lastToken = $u->tokens()->where('name', 'eon-cli')->orderBy('last_used_at', 'desc')->first();

            $inferencesCount = CreditTransaction::where('user_id', $u->id)
                ->where('reference_id', 'like', 'EON-%')
                ->count();

            $totalSpent = abs((float) CreditTransaction::where('user_id', $u->id)
                ->where('reference_id', 'like', 'EON-%')
                ->sum('amount'));

            $activePaidServers = $u->servers()
                ->where('plan_tier', 'paid')
                ->whereNotIn('status', ['suspended', 'install_failed', 'deleting', 'deletion_failed'])
                ->where(function ($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->count();

            $isPro = (bool) $u->root_admin || $activePaidServers > 0;

            return [
                'id'                 => $u->id,
                'name'               => $u->name,
                'email'              => $u->email,
                'credits'            => (float) $u->credits,
                'root_admin'         => (bool) $u->root_admin,
                'is_pro'             => $isPro,
                'is_email_verified'  => $u->hasVerifiedEmail(),
                'active_tokens'      => $activeTokenCount,
                'last_token_used_at' => $lastToken?->last_used_at ? Carbon::parse($lastToken->last_used_at)->toIso8601String() : null,
                'total_inferences'   => $inferencesCount,
                'total_bolts_spent'  => round($totalSpent, 4),
                'created_at'         => $u->created_at ? $u->created_at->toIso8601String() : null,
            ];
        });

        return response()->json([
            'ok'           => true,
            'data'         => $items,
            'total'        => $users->total(),
            'current_page' => $users->currentPage(),
            'last_page'    => $users->lastPage(),
            'per_page'     => $users->perPage(),
        ]);
    }

    /**
     * Revoke all EON CLI/IDE tokens for a specific user.
     * POST /api/admin/eon/users/{id}/revoke
     */
    public function revokeUser(Request $request, int $id): JsonResponse
    {
        if (! $this->authorizeAdmin($request, 'manage_eon_tokens')) {
            abort(403, 'You do not have permission to revoke EON AI tokens.');
        }

        $targetUser = User::findOrFail($id);
        $revokedCount = $targetUser->tokens()->where('name', 'eon-cli')->delete();

        ActivityLog::create([
            'actor_type'  => User::class,
            'actor_id'    => $request->user()->id,
            'event'       => 'admin:eon-token-revoke',
            'description' => "Admin revoked {$revokedCount} EON token(s) for user {$targetUser->email} (ID: {$targetUser->id})",
            'ip'          => $request->ip(),
            'properties'  => [
                'target_user_id' => $targetUser->id,
                'target_email'   => $targetUser->email,
                'revoked_count'  => $revokedCount,
            ],
        ]);

        return response()->json([
            'ok'            => true,
            'revoked_count' => $revokedCount,
            'message'       => "Successfully revoked {$revokedCount} EON CLI token(s) for {$targetUser->email}.",
        ]);
    }

    /**
     * Emergency killswitch: Revoke ALL active EON CLI tokens across the entire panel.
     * POST /api/admin/eon/emergency-revoke-all
     */
    public function emergencyRevokeAll(Request $request): JsonResponse
    {
        /** @var User|null $admin */
        $admin = $request->user();
        if (! $admin || ! $admin->root_admin) {
            abort(403, 'Root administrator privileges required for emergency revocation.');
        }

        $revokedCount = PersonalAccessToken::where('name', 'eon-cli')->delete();

        ActivityLog::create([
            'actor_type'  => User::class,
            'actor_id'    => $admin->id,
            'event'       => 'admin:eon-emergency-revoke-all',
            'description' => "Emergency killswitch: Admin {$admin->email} revoked all {$revokedCount} EON CLI tokens across the system",
            'ip'          => $request->ip(),
            'properties'  => [
                'revoked_count' => $revokedCount,
            ],
        ]);

        return response()->json([
            'ok'            => true,
            'revoked_count' => $revokedCount,
            'message'       => "Emergency killswitch executed: {$revokedCount} active EON tokens revoked system-wide.",
        ]);
    }

    /**
     * Helper to verify admin permission or fallback to root_admin check.
     */
    private function authorizeAdmin(Request $request, string $permission): bool
    {
        $user = $request->user();
        if (! $user) {
            return false;
        }

        if ($user->root_admin) {
            return true;
        }

        return $user->hasAdminPermission($permission);
    }
}
