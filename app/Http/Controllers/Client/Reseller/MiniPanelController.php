<?php

namespace Convoy\Http\Controllers\Client\Reseller;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\CustomerServerToken;
use Convoy\Models\ResellerPaymentLink;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Services\Servers\ServerConsoleService;
use Convoy\Enums\Server\PowerAction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class MiniPanelController extends Controller
{
    public function __construct(
        private ServerConsoleService    $consoleService,
        private ProxmoxPowerRepository  $powerRepository,
    ) {}

    // ─── Public Token-Based Endpoints ────────────────────────────────────────

    /**
     * GET /api/mini-panel/{token}
     * Returns safe server metadata for the mini panel UI.
     */
    public function show(string $token): JsonResponse
    {
        $record = $this->resolveToken($token);
        if ($record instanceof JsonResponse) return $record;

        /** @var Server $server */
        $server = $record->server()->with('node')->first();

        return response()->json([
            'server' => [
                'id'         => $server->id,
                'name'       => $server->name,
                'status'     => $server->status,
                'expires_at' => $server->expires_at,
                'cpu'        => $server->cpu,
                'ram_mb'     => (int) round($server->memory / 1024 / 1024),
                'disk_gb'    => (int) round($server->disk / 1024 / 1024 / 1024),
            ],
            'token' => [
                'expires_at' => $record->expires_at,
                'label'      => $record->customer_label,
            ],
        ]);
    }

    /**
     * GET /api/mini-panel/{token}/state
     * Lightweight polling endpoint — returns current power state only.
     */
    public function state(string $token): JsonResponse
    {
        $record = $this->resolveToken($token);
        if ($record instanceof JsonResponse) return $record;

        $server = $record->server;

        try {
            $state = Cache::remember("server.{$server->id}.state", 3, function () use ($server) {
                return $this->powerRepository->setServer($server)->getState();
            });

            return response()->json([
                'state'      => $state->state,
                'cpu_used'   => $state->cpu_used,
                'uptime'     => $state->uptime,
                'mem_used'   => $state->memory_used,
                'mem_total'  => $state->memory_total,
            ]);
        } catch (\Throwable $e) {
            return response()->json(['state' => 'unknown', 'error' => 'Could not reach node'], 200);
        }
    }

    /**
     * POST /api/mini-panel/{token}/power
     * Send a power action. Rate-limited to 1 per 10 seconds per token.
     */
    public function power(Request $request, string $token): JsonResponse
    {
        $record = $this->resolveToken($token);
        if ($record instanceof JsonResponse) return $record;

        $validated = $request->validate([
            'action' => 'required|in:start,stop,restart,reset',
        ]);

        $rateLimitKey = "mini_panel_power_{$token}";
        if (RateLimiter::tooManyAttempts($rateLimitKey, 3)) {
            $seconds = RateLimiter::availableIn($rateLimitKey);
            return response()->json([
                'message' => "Too many power actions. Retry in {$seconds} seconds.",
            ], 429);
        }
        RateLimiter::hit($rateLimitKey, 10);

        $server = $record->server;
        $action = PowerAction::from($validated['action']);

        try {
            Cache::forget("server.{$server->id}.state");
            $this->powerRepository->setServer($server)->send($action);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Power action failed: ' . $e->getMessage()], 502);
        }

        return response()->json(['success' => true, 'action' => $validated['action']]);
    }

    /**
     * POST /api/mini-panel/{token}/console
     * Returns NoVNC credentials for browser console access.
     */
    public function console(string $token): JsonResponse
    {
        $record = $this->resolveToken($token);
        if ($record instanceof JsonResponse) return $record;

        $server = $record->server()->with('node.coterm')->first();

        if ($lock = app(\Convoy\Services\Apps\AppInstallTerminalLockService::class)->getActiveLock($server)) {
            return response()->json(['message' => $lock['message']], 423);
        }

        try {
            if ($coterm = $server->node->coterm ?? null) {
                // Coterm-based console (not available in token-only context without user — skip)
                return response()->json([
                    'type'           => 'coterm',
                    'is_tls_enabled' => $coterm->is_tls_enabled,
                    'fqdn'           => $coterm->fqdn,
                    'port'           => $coterm->port,
                    // Note: full JWT generation requires a User model — not available here.
                    // The reseller must use the standard Vertex panel for coterm nodes.
                    'message'        => 'Coterm console is only available via the main Vertex panel for this node.',
                ], 200);
            }

            // Standard Proxmox NoVNC console
            $data = $this->consoleService->createConsoleUserCredentials($server);

            return response()->json([
                'type'   => 'novnc',
                'ticket' => $data->ticket,
                'node'   => $server->node->cluster,
                'vmid'   => $server->vmid,
                'fqdn'   => $server->node->fqdn,
                'port'   => $server->node->port,
            ]);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Console session failed: ' . $e->getMessage()], 502);
        }
    }

    // ─── Authenticated Reseller Endpoints ─────────────────────────────────────

    /**
     * POST /api/client/reseller/mini-panel-token
     * Generate a customer access token for a specific server.
     * The server must belong to a completed reseller payment link.
     */
    public function generate(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'server_id'      => 'required|integer|exists:servers,id',
            'customer_label' => 'nullable|string|max:120',
            'expires_days'   => 'nullable|integer|min:1|max:365',
        ]);

        // Verify this server belongs to a paid link from this reseller
        $link = ResellerPaymentLink::where('reseller_id', $user->id)
            ->where('server_id', $validated['server_id'])
            ->where('status', 'paid')
            ->first();

        if (!$link) {
            return response()->json([
                'message' => 'Server not found in your completed orders.',
            ], 404);
        }

        // Limit: max 3 active tokens per server (prevent spam)
        $activeCount = CustomerServerToken::where('server_id', $validated['server_id'])
            ->active()
            ->count();

        if ($activeCount >= 3) {
            return response()->json([
                'message' => 'Maximum of 3 active tokens per server reached. Revoke an existing token first.',
            ], 422);
        }

        $expiresAt = isset($validated['expires_days'])
            ? now()->addDays($validated['expires_days'])
            : now()->addDays(90); // default: 90 days

        $tokenString = 'mp_' . Str::random(40);

        $token = CustomerServerToken::create([
            'token'                      => $tokenString,
            'server_id'                  => $validated['server_id'],
            'reseller_id'                => $user->id,
            'reseller_payment_link_id'   => $link->id,
            'customer_label'             => $validated['customer_label'] ?? null,
            'expires_at'                 => $expiresAt,
            'revoked'                    => false,
        ]);

        return response()->json([
            'token'      => $token->token,
            'expires_at' => $token->expires_at,
            'label'      => $token->customer_label,
            'server_id'  => $token->server_id,
        ], 201);
    }

    /**
     * GET /api/client/reseller/mini-panel-tokens
     * List all tokens for the authenticated reseller.
     */
    public function listTokens(Request $request): JsonResponse
    {
        $user = $request->user();

        $tokens = CustomerServerToken::where('reseller_id', $user->id)
            ->with(['server:id,name,status,expires_at,cpu,memory,disk'])
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($t) {
                return [
                    'token'       => $t->token,
                    'label'       => $t->customer_label,
                    'revoked'     => $t->revoked,
                    'expires_at'  => $t->expires_at,
                    'is_valid'    => $t->isValid(),
                    'server'      => $t->server ? [
                        'id'      => $t->server->id,
                        'name'    => $t->server->name,
                        'status'  => $t->server->status,
                    ] : null,
                    'created_at'  => $t->created_at,
                ];
            });

        return response()->json(['tokens' => $tokens]);
    }

    /**
     * DELETE /api/client/reseller/mini-panel-token/{token}
     * Revoke a customer access token.
     */
    public function revoke(Request $request, string $token): JsonResponse
    {
        $user = $request->user();

        $record = CustomerServerToken::where('token', $token)
            ->where('reseller_id', $user->id)
            ->first();

        if (!$record) {
            return response()->json(['message' => 'Token not found.'], 404);
        }

        $record->update(['revoked' => true]);

        return response()->json(['success' => true, 'message' => 'Token revoked.']);
    }

    // ─── Private Helpers ─────────────────────────────────────────────────────

    /**
     * Resolve and validate a token string, returning the model or an error response.
     */
    private function resolveToken(string $token): CustomerServerToken|JsonResponse
    {
        $record = CustomerServerToken::where('token', $token)
            ->with('server')
            ->first();

        if (!$record) {
            return response()->json(['message' => 'Invalid access token.'], 401);
        }

        if ($record->revoked) {
            return response()->json(['message' => 'This access token has been revoked.'], 401);
        }

        if ($record->isExpired()) {
            return response()->json(['message' => 'This access token has expired.'], 401);
        }

        if (!$record->server) {
            return response()->json(['message' => 'Server not found.'], 404);
        }

        return $record;
    }
}
