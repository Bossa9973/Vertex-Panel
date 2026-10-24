<?php

namespace Convoy\Http\Controllers\Api;

use Convoy\Enums\Api\ApiKeyType;
use Convoy\Http\Controllers\Controller;
use Convoy\Models\User;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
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

        // Generate a durable API token for EON CLI
        $newAccessToken = $user->createToken('eon-cli', ApiKeyType::APPLICATION);

        return response()->json([
            'success' => true,
            'token'   => $newAccessToken->plainTextToken,
            'user'    => [
                'id'                    => (string) $user->id,
                'uuid'                  => $user->uuid,
                'name'                  => $user->name,
                'email'                 => $user->email,
                'credits'               => (float) $user->credits,
                'is_pro'                => $isPro,
                'active_paid_vps_count' => $activePaidServers,
                'root_admin'            => (bool) $user->root_admin,
            ],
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

        return response()->json([
            'success' => true,
            'user'    => [
                'id'                    => (string) $user->id,
                'uuid'                  => $user->uuid,
                'name'                  => $user->name,
                'email'                 => $user->email,
                'credits'               => (float) $user->credits,
                'is_pro'                => $isPro,
                'active_paid_vps_count' => $activePaidServers,
                'root_admin'            => (bool) $user->root_admin,
            ],
            'models'  => [
                'free' => [
                    'free/gpt-6-luna',
                    'free/deepseek-v4.1-flash',
                    'free/glm-5.3-flash',
                    'free/glm-5.3',
                    'free/gemini-3.8-flash',
                ],
                'pro'  => [
                    'free/deepseek-v4-pro-0813',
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

        $requestedModel = (string) $request->input('model', '');

        // List of models strictly requiring Pro status (active paid VPS)
        $proModels = [
            'free-deepseek-v4-pro-0813',
            'free/deepseek-v4-pro-0813',
            'deepseek/deepseek-v4-pro',
        ];

        if (in_array($requestedModel, $proModels, true) && ! $isPro) {
            return response()->json([
                'error' => [
                    'message' => 'The model ' . $requestedModel . ' requires an active paid VPS subscription on Vertex-Panel.',
                    'code'    => 'pro_vps_subscription_required',
                ],
            ], 403);
        }

        $apiKey = config('services.apinex.key') ?: env('APINEX_API_KEY');
        if (empty($apiKey)) {
            return response()->json([
                'error' => [
                    'message' => 'Vertex-Panel APINEX_API_KEY is not configured on the server.',
                    'code'    => 'server_misconfiguration',
                ],
            ], 500);
        }

        $baseUrl = config('services.apinex.url') ?: env('APINEX_BASE_URL', 'https://api.apinex.bond/v1');
        $upstreamUrl = rtrim($baseUrl, '/') . '/chat/completions';

        $payload = $request->all();

        // Translate wire model slugs for upstream APInex
        $slugMap = [
            'free/gpt-6-luna'            => 'free-gpt-6-luna',
            'free/deepseek-v4.1-flash'   => 'free-deepseek-v4-1-flash',
            'free/glm-5.3-flash'         => 'free-glm-5-3-flash',
            'free/glm-5.3'               => 'free-glm-5-3',
            'free/gemini-3.8-flash'      => 'free-gemini-3-8-flash',
            'free/deepseek-v4-pro-0813'  => 'free-deepseek-v4-pro-0813',
            'openai/gpt-6-luna'          => 'free-gpt-6-luna',
            'deepseek/deepseek-v4-flash' => 'free-deepseek-v4-1-flash',
            'deepseek/deepseek-v4-pro'   => 'free-deepseek-v4-pro-0813',
        ];

        if (isset($payload['model']) && isset($slugMap[$payload['model']])) {
            $payload['model'] = $slugMap[$payload['model']];
        }

        $client = new Client(['timeout' => 120]);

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

        return new StreamedResponse(function () use ($upstreamResponse) {
            $body = $upstreamResponse->getBody();
            while (! $body->eof()) {
                echo $body->read(1024);
                if (ob_get_level() > 0) {
                    ob_flush();
                }
                flush();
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
}
