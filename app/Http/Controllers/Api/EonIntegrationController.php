<?php

namespace Convoy\Http\Controllers\Api;

use Carbon\Carbon;
use Convoy\Enums\Api\ApiKeyType;
use Convoy\Http\Controllers\Controller;
use Convoy\Models\ActivityLog;
use Convoy\Models\CreditTransaction;
use Convoy\Models\User;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EonIntegrationController extends Controller
{
    /**
     * Authenticate a user via email and password, issuing a Sanctum token
     * and computing live "Pro" qualification based on active paid VPS servers.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email'    => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', strtolower(trim($validated['email'])))->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'error'   => 'Invalid email or password.',
            ], 401);
        }

        $activePaidServers = $this->getActivePaidServersCount($user);
        $isPro = $this->calculateProStatus($user, $activePaidServers);

        // Prune any existing eon-cli tokens to prevent zombie token accumulation
        $user->tokens()->where('name', 'eon-cli')->delete();

        // Generate a durable API token for EON CLI
        $newAccessToken = $user->createToken('eon-cli', ApiKeyType::APPLICATION);

        $isVerified = $user->hasVerifiedEmail();

        return response()->json([
            'success'             => true,
            'token'               => $newAccessToken->plainTextToken,
            'user'                => [
                'id'                    => (string) $user->id,
                'uuid'                  => $user->uuid,
                'name'                  => $user->name,
                'email'                 => $user->email,
                'credits'               => (float) $user->credits,
                'is_pro'                => $isPro,
                'active_paid_vps_count' => $activePaidServers,
                'root_admin'            => (bool) $user->root_admin,
                'is_email_verified'     => $isVerified,
                'email_verified_at'     => $user->email_verified_at ? $user->email_verified_at->toIso8601String() : null,
            ],
            'verification_notice' => $isVerified ? null : "Please verify your email address ({$user->email}) to unlock your 10.00 BOLTs welcome bonus for EON sessions.",
        ]);
    }

    /**
     * Get the authenticated user's profile and live Pro status.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $activePaidServers = $this->getActivePaidServersCount($user);
        $isPro = $this->calculateProStatus($user, $activePaidServers);

        $isVerified = $user->hasVerifiedEmail();

        return response()->json([
            'success'             => true,
            'user'                => [
                'id'                    => (string) $user->id,
                'uuid'                  => $user->uuid,
                'name'                  => $user->name,
                'email'                 => $user->email,
                'credits'               => (float) $user->credits,
                'is_pro'                => $isPro,
                'active_paid_vps_count' => $activePaidServers,
                'root_admin'            => (bool) $user->root_admin,
                'is_email_verified'     => $isVerified,
                'email_verified_at'     => $user->email_verified_at ? $user->email_verified_at->toIso8601String() : null,
            ],
            'verification_notice' => $isVerified ? null : "Please verify your email address ({$user->email}) to unlock your 10.00 BOLTs welcome bonus for EON sessions.",
            'models'              => [
                'free' => [
                    'free/gemini-3.8-flash',
                    'free/qwen-3.8-max',
                    'free/kimi-k3',
                    'free/deepseek-v4.1-flash',
                    'free/glm-5.3-flash',
                    'free/minimax-m3.1-flash',
                    'free/glm-5.3',
                    'free/gpt-6-luna',
                    'free/glm-5.3-flashx',
                    'free/jev-1.13',
                ],
                'pro'  => [
                    'free/deepseek-v4-pro-0813',
                    'free/muse-spark-1.3',
                ],
            ],
        ]);
    }

    /**
     * Securely proxy AI completions to APInex upstream, enforcing Pro status for
     * advanced models while keeping the master API key secret on the server.
     */
    public function chatCompletions(Request $request)
    {
        /** @var User $user */
        $user = $request->user();

        $activePaidServers = $this->getActivePaidServersCount($user);
        $isPro = $this->calculateProStatus($user, $activePaidServers);

        $rawModel = (string) $request->input('model', '');

        // Translate wire model slugs for upstream APInex: preserve canonical free/* slugs
        $slugMap = [
            'free-gemini-3-8-flash'      => 'free/gemini-3.8-flash',
            'free-gemini-3.8-flash'      => 'free/gemini-3.8-flash',
            'free-qwen-3-8-max'          => 'free/qwen-3.8-max',
            'free-qwen-3.8-max'          => 'free/qwen-3.8-max',
            'free-kimi-k3'               => 'free/kimi-k3',
            'free-deepseek-v4-1-flash'   => 'free/deepseek-v4.1-flash',
            'free-deepseek-v4.1-flash'   => 'free/deepseek-v4.1-flash',
            'free-glm-5-3-flash'         => 'free/glm-5.3-flash',
            'free-glm-5.3-flash'         => 'free/glm-5.3-flash',
            'free-muse-spark-1-3'        => 'free/muse-spark-1.3',
            'free-muse-spark-1.3'        => 'free/muse-spark-1.3',
            'free-minimax-m3-1-flash'    => 'free/minimax-m3.1-flash',
            'free-minimax-m3.1-flash'    => 'free/minimax-m3.1-flash',
            'free-glm-5-3'               => 'free/glm-5.3',
            'free-glm-5.3'               => 'free/glm-5.3',
            'free-deepseek-v4-pro-0813'  => 'free/deepseek-v4-pro-0813',
            'free-gpt-6-luna'            => 'free/gpt-6-luna',
            'free-glm-5-3-flashx'        => 'free/glm-5.3-flashx',
            'free-glm-5.3-flashx'        => 'free/glm-5.3-flashx',
            'free-jev-1-13'              => 'free/jev-1.13',
            'free-jev-1.13'              => 'free/jev-1.13',
            'openai/gpt-6-luna'          => 'free/gpt-6-luna',
            'deepseek/deepseek-v4-flash' => 'free/deepseek-v4.1-flash',
            'deepseek/deepseek-v4-pro'   => 'free/deepseek-v4-pro-0813',
            'z-ai/glm-5.3-flash'         => 'free/glm-5.3-flash',
            'z-ai/glm-5.3'               => 'free/glm-5.3',
            'google/gemini-3.8-flash'    => 'free/gemini-3.8-flash',
            'qwen/qwen-3.8-max'          => 'free/qwen-3.8-max',
            'moonshot/kimi-k3'           => 'free/kimi-k3',
            'minimax/minimax-m3.1-flash' => 'free/minimax-m3.1-flash',
        ];

        $normalizedModel = $slugMap[$rawModel] ?? $rawModel;
        $payload = $request->all();
        $payload['model'] = $normalizedModel;

        // List of models strictly requiring Pro status (active paid VPS)
        $proModels = [
            'free-deepseek-v4-pro-0813',
            'free/deepseek-v4-pro-0813',
            'deepseek/deepseek-v4-pro',
            'free-muse-spark-1-3',
            'free/muse-spark-1.3',
        ];

        if (in_array($normalizedModel, $proModels, true) && ! $isPro) {
            return response()->json([
                'success' => false,
                'error'   => 'The model ' . $normalizedModel . ' requires an active paid VPS subscription on Vertex-Panel.',
                'code'    => 'pro_vps_subscription_required',
            ], 403);
        }

        // Strict balance check: Users with zero or negative credits cannot run completions unless Pro
        if ($user->credits <= 0 && ! $isPro) {
            return response()->json([
                'success' => false,
                'error'   => 'Insufficient credit balance. Please top up your Vertex Panel account.',
                'code'    => 'insufficient_credits',
            ], 402);
        }

        // Optional concurrency/idempotency lock per user run
        $runId = $request->header('X-Run-Id') ?: (string) $request->input('run_id');
        $runLock = null;
        if ($runId) {
            $runLock = Cache::lock("eon:run_lock:{$user->id}:{$runId}", 120);
            if (! $runLock->get()) {
                return response()->json([
                    'success' => false,
                    'error'   => 'A run with this ID is already in progress.',
                    'code'    => 'concurrent_run_conflict',
                ], 409);
            }
        }

        $apiKey = config('services.apinex.key') ?: env('APINEX_API_KEY');
        if (empty($apiKey)) {
            return response()->json([
                'success' => false,
                'error'   => 'Vertex-Panel APINEX_API_KEY is not configured on the server.',
                'code'    => 'server_misconfiguration',
            ], 500);
        }

        $baseUrl = config('services.apinex.url') ?: env('APINEX_BASE_URL', 'https://api.apinex.bond/v1');
        $upstreamUrl = rtrim($baseUrl, '/') . '/chat/completions';

        $client = new Client([
            'connect_timeout' => 10,
            'read_timeout'    => 15,
            'timeout'         => 180,
        ]);

        try {
            $upstreamResponse = $client->request('POST', $upstreamUrl, [
                'headers' => [
                    'Authorization' => 'Bearer ' . $apiKey,
                    'Content-Type'  => 'application/json',
                    'User-Agent'    => 'eon-vertex-proxy/1.0',
                ],
                'json'    => $payload,
                'stream'  => true,
            ]);
        } catch (RequestException $e) {
            $statusCode = $e->hasResponse() ? $e->getResponse()->getStatusCode() : 502;
            $body = $e->hasResponse() ? (string) $e->getResponse()->getBody() : $e->getMessage();

            return response($body, $statusCode, [
                'Content-Type' => 'application/json',
            ]);
        }

        $contentType = $upstreamResponse->getHeaderLine('Content-Type') ?: 'text/event-stream';
        $userId = $user->id;

        // Disconnect database connection during streaming to prevent pool starvation
        DB::disconnect();

        return new StreamedResponse(function () use ($upstreamResponse, $userId, $runLock, $runId) {
            $body = $upstreamResponse->getBody();
            $buffer = '';
            $totalTokens = 0;

            try {
                while (! $body->eof()) {
                    if (connection_aborted()) {
                        Log::info("EON Client disconnected mid-flight for user {$userId}; closing upstream stream.");
                        $body->close();
                        break;
                    }

                    $chunk = $body->read(1024);
                    echo $chunk;
                    if (ob_get_level() > 0) {
                        ob_flush();
                    }
                    flush();

                    // Parse SSE line-by-line to monitor usage tokens
                    $buffer .= $chunk;
                    while (($newlinePos = strpos($buffer, "\n")) !== false) {
                        $line = trim(substr($buffer, 0, $newlinePos));
                        $buffer = substr($buffer, $newlinePos + 1);

                        if (str_starts_with($line, 'data: ') && $line !== 'data: [DONE]') {
                            $jsonStr = substr($line, 6);
                            $data = json_decode($jsonStr, true);
                            if (isset($data['usage']['total_tokens'])) {
                                $totalTokens = (int) $data['usage']['total_tokens'];
                            }
                        }
                    }
                }

                // Server-authoritative basic usage deduction with transactional ledger
                if ($totalTokens > 0) {
                    $calculatedCost = ($totalTokens / 1000.0) * 0.01;
                    $creditCost = max(0.01, round($calculatedCost, 2));

                    try {
                        DB::reconnect();
                        DB::transaction(function () use ($userId, $creditCost, $totalTokens, $runId) {
                            $affected = User::where('id', $userId)
                                ->where('credits', '>=', $creditCost)
                                ->decrement('credits', $creditCost);

                            if ($affected > 0) {
                                CreditTransaction::create([
                                    'user_id'      => $userId,
                                    'amount'       => -$creditCost,
                                    'type'         => 'deduction',
                                    'description'  => "AI Inference ({$totalTokens} tokens)",
                                    'reference_id' => 'EON-' . ($runId ? substr($runId, 0, 8) : Str::upper(Str::random(8))),
                                ]);
                            } else {
                                User::where('id', $userId)->update(['credits' => 0.0]);
                            }
                        });
                    } catch (\Throwable $e) {
                        Log::error("Failed to commit credit transaction for user {$userId}: " . $e->getMessage());
                    }
                }
            } catch (\Throwable $e) {
                Log::error("Error while streaming EON completions for user {$userId}: " . $e->getMessage());
            } finally {
                $body->close();
                if ($runLock) {
                    optional($runLock)->release();
                }
            }
        }, $upstreamResponse->getStatusCode(), [
            'Content-Type'      => $contentType,
            'Cache-Control'     => 'no-cache',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    /**
     * Determine Pro status: root admins or users with at least one active paid VPS.
     */
    private function calculateProStatus(User $user, int $activePaidServers): bool
    {
        if ($user->root_admin) {
            return true;
        }

        return $activePaidServers > 0;
    }

    /**
     * Count non-suspended, non-failed paid VPS servers owned by the user.
     */
    private function getActivePaidServersCount(User $user): int
    {
        return $user->servers()
            ->where('plan_tier', 'paid')
            ->whereNotIn('status', ['suspended', 'install_failed', 'deleting', 'deletion_failed'])
            ->where(function ($query) {
                $query->whereNull('expires_at')
                      ->orWhere('expires_at', '>', now());
            })
            ->count();
    }

    /**
     * Step 1 (RFC 8628): Generate device_code and user_code for CLI / Studio login.
     */
    public function requestDeviceCode(Request $request): JsonResponse
    {
        $clientName = (string) $request->input('client_name', 'EON CLI');

        // Generate 40-character device_code
        $deviceCode = Str::random(40);

        // Generate user-friendly 8-character code formatted as XXXX-XXXX (avoiding 0, O, 1, I)
        $charset = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
        $userCodePart1 = '';
        $userCodePart2 = '';
        for ($i = 0; $i < 4; $i++) {
            $userCodePart1 .= $charset[random_int(0, strlen($charset) - 1)];
            $userCodePart2 .= $charset[random_int(0, strlen($charset) - 1)];
        }
        $userCode = $userCodePart1 . '-' . $userCodePart2;

        $expiresIn = 900; // 15 minutes

        // Cache device authorization state
        Cache::put('eon:device_code:' . $deviceCode, [
            'client_name' => $clientName,
            'user_code'   => $userCode,
            'status'      => 'pending',
            'user_id'     => null,
            'token'       => null,
            'user_data'   => null,
            'created_at'  => now()->toISOString(),
        ], now()->addSeconds($expiresIn));

        // Cache reverse lookup from user_code to device_code
        Cache::put('eon:user_code:' . $userCode, $deviceCode, now()->addSeconds($expiresIn));

        $verificationUri = url('/device');

        return response()->json([
            'device_code'               => $deviceCode,
            'user_code'                 => $userCode,
            'verification_uri'          => $verificationUri,
            'verification_uri_complete' => $verificationUri . '?user_code=' . $userCode,
            'expires_in'                => $expiresIn,
            'interval'                  => 5,
        ]);
    }

    /**
     * Step 2 (RFC 8628): Poll for Sanctum Token until user approves or code expires.
     */
    public function pollDeviceToken(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'device_code' => 'required|string',
        ]);

        $deviceCode = $validated['device_code'];
        $cacheKey = 'eon:device_code:' . $deviceCode;
        $session = Cache::get($cacheKey);

        if (! $session) {
            return response()->json([
                'error'             => 'expired_token',
                'error_description' => 'The device code has expired or is invalid.',
            ], 400);
        }

        // RFC 8628 slow_down rate check
        $now = microtime(true);
        $lastPollKey = 'eon:poll_ts:' . $deviceCode;
        $lastPoll = Cache::get($lastPollKey);
        Cache::put($lastPollKey, $now, now()->addSeconds(60));

        if ($lastPoll && ($now - (float) $lastPoll) < 3.5) {
            return response()->json([
                'error'             => 'slow_down',
                'error_description' => 'Polling too frequently. Respect the 5-second interval.',
                'interval'          => 5,
            ], 400);
        }

        if ($session['status'] === 'pending') {
            return response()->json([
                'error'             => 'authorization_pending',
                'error_description' => 'Waiting for user authorization.',
            ], 400);
        }

        if ($session['status'] === 'denied') {
            Cache::forget($cacheKey);
            Cache::forget('eon:user_code:' . $session['user_code']);

            return response()->json([
                'error'             => 'access_denied',
                'error_description' => 'The user denied the authorization request.',
            ], 400);
        }

        if ($session['status'] === 'approved' && ! empty($session['token'])) {
            $token = $session['token'];
            $userData = $session['user_data'];

            Cache::forget($cacheKey);
            Cache::forget('eon:user_code:' . $session['user_code']);

            return response()->json([
                'access_token' => $token,
                'token_type'   => 'Bearer',
                'expires_in'   => 2592000, // 30 days
                'user'         => $userData,
            ]);
        }

        return response()->json([
            'error'             => 'unknown_error',
            'error_description' => 'Unexpected device authorization state.',
        ], 400);
    }

    /**
     * View or form handler for /device authorization page.
     */
    public function verifyDeviceView(Request $request)
    {
        $user = $request->user();
        if (! $user) {
            $userCode = $request->query('user_code', '');
            $redirectUrl = '/login?return_to=' . urlencode('/device' . ($userCode ? '?user_code=' . $userCode : ''));
            return redirect($redirectUrl);
        }

        $userCode = strtoupper(trim((string) $request->query('user_code', '')));
        $clientName = 'EON CLI / Studio';

        if (! empty($userCode)) {
            $deviceCode = Cache::get('eon:user_code:' . $userCode);
            if ($deviceCode) {
                $session = Cache::get('eon:device_code:' . $deviceCode);
                if ($session && ! empty($session['client_name'])) {
                    $clientName = $session['client_name'];
                }
            }
        }

        return view('eon.device-verify', [
            'user'       => $user,
            'userCode'   => $userCode,
            'clientName' => $clientName,
        ]);
    }

    /**
     * Process approval or denial of the user_code by authenticated user.
     */
    public function approveDeviceCode(Request $request)
    {
        /** @var User $user */
        $user = $request->user();
        if (! $user) {
            return redirect('/login?return_to=' . urlencode('/device'));
        }

        $validated = $request->validate([
            'user_code' => 'required|string',
            'action'    => 'required|in:approve,deny',
        ]);

        $throttleKey = 'eon:approve_device:' . $request->ip();
        if (RateLimiter::tooManyAttempts($throttleKey, 10)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return back()->withErrors(['user_code' => "Too many attempts. Please try again in {$seconds} seconds."])->withInput();
        }

        $userCode = strtoupper(trim($validated['user_code']));
        $deviceCode = Cache::get('eon:user_code:' . $userCode);

        if (! $deviceCode) {
            RateLimiter::hit($throttleKey, 300);
            return back()->withErrors(['user_code' => 'This authorization code is invalid or has expired. Please check your CLI terminal or start a new login session.'])->withInput();
        }

        RateLimiter::clear($throttleKey);

        $cacheKey = 'eon:device_code:' . $deviceCode;
        $session = Cache::get($cacheKey);

        if (! $session) {
            return back()->withErrors(['user_code' => 'This device session has expired. Please run eon login again.'])->withInput();
        }

        if ($validated['action'] === 'deny') {
            $session['status'] = 'denied';
            Cache::put($cacheKey, $session, now()->addSeconds(60));
            Cache::forget('eon:user_code:' . $userCode);

            return view('eon.device-verify-result', [
                'status'  => 'denied',
                'message' => 'Authorization request was declined.',
            ]);
        }

        // Action: Approve
        $activePaidServers = $this->getActivePaidServersCount($user);
        $isPro = $this->calculateProStatus($user, $activePaidServers);

        // Prune any existing eon-cli tokens before generating a new one
        $user->tokens()->where('name', 'eon-cli')->delete();

        // Generate Sanctum token for EON
        $newAccessToken = $user->createToken('eon-cli', ApiKeyType::APPLICATION);
        $plainToken = $newAccessToken->plainTextToken;

        // Mask token for DB logging
        $tokenLen = strlen($plainToken);
        $tokenMask = $tokenLen > 8
            ? substr($plainToken, 0, 4) . '...' . substr($plainToken, -4)
            : '****';

        // Log to ActivityLog
        try {
            $log = new ActivityLog();
            $log->event = 'eon:device_authorized';
            $log->ip = $request->ip() ?: '127.0.0.1';
            $log->description = "EON CLI/Studio authorized on account {$user->email}";
            $log->actor_type = $user->getMorphClass();
            $log->actor_id = $user->id;
            $log->timestamp = Carbon::now();
            $log->properties = collect([
                'client_name' => $session['client_name'] ?? 'EON CLI',
                'token_mask'  => $tokenMask,
                'user_code'   => $userCode,
            ]);
            $log->save();
        } catch (\Throwable $e) {
            Log::warning("Could not write ActivityLog for EON authorization: " . $e->getMessage());
        }

        // Update session in cache for the CLI poll loop to pick up
        $session['status'] = 'approved';
        $session['token'] = $plainToken;
        $session['user_id'] = $user->id;
        $session['user_data'] = [
            'id'                    => (string) $user->id,
            'uuid'                  => $user->uuid,
            'name'                  => $user->name,
            'email'                 => $user->email,
            'credits'               => (float) $user->credits,
            'is_pro'                => $isPro,
            'active_paid_vps_count' => $activePaidServers,
            'root_admin'            => (bool) $user->root_admin,
            'panel_url'             => config('app.url', 'https://dash.vertexnodes.top'),
        ];

        Cache::put($cacheKey, $session, now()->addSeconds(180));

        return view('eon.device-verify-result', [
            'status'            => 'approved',
            'message'           => 'Device successfully authorized! You may now return to your terminal or EON Studio window.',
            'unverifiedWarning' => ! $user->hasVerifiedEmail()
                ? "Your email ({$user->email}) is not yet verified. Please verify your email to unlock your 10.00 BOLTs welcome credits for autonomous EON sessions."
                : null,
        ]);
    }
}
