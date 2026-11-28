<?php

namespace Convoy\Http\Controllers\Client;

use Convoy\Http\Controllers\ApiController;
use Convoy\Models\Server;
use Convoy\Services\Servers\FreeServerActivityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class ServerActivityController extends ApiController
{
    /**
     * Resolve a server instance safely by numeric ID, short UUID, or full UUID.
     * Non-admin users are strictly scoped to their own servers.
     */
    protected function resolveServer(Request $request, $id): Server
    {
        $user = $request->user();
        if (!$user) {
            abort(401, 'Unauthenticated.');
        }

        $query = Server::where(function ($q) use ($id) {
            $q->where('uuid_short', (string) $id)
              ->orWhere('uuid', (string) $id);
            if (is_numeric($id)) {
                $q->orWhere('id', (int) $id);
            }
        });

        if (!$user->root_admin) {
            $query->where('user_id', $user->id);
        }

        /** @var Server|null $server */
        $server = $query->first();

        if (!$server) {
            abort(404, 'Server not found or access denied.');
        }

        return $server;
    }

    /**
     * Start a new link verification session for a server.
     */
    public function startSession(Request $request, $id, FreeServerActivityService $activityService): JsonResponse
    {
        $request->validate([
            'client_nonce' => 'nullable|string|max:128',
        ]);

        try {
            $server = $this->resolveServer($request, $id);

            $data = $activityService->startRenewalSession(
                $server,
                $request->user(),
                $request,
                $request->input('client_nonce')
            );

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (\Symfony\Component\HttpKernel\Exception\HttpException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage() ?: 'Server not found or access denied.',
            ], $e->getStatusCode());
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server not found or access denied.',
            ], 404);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Landing ping — called by ActivityClaimPage on mount to stamp shrinkme_landed_at.
     * Checks the browser's Referer at page-load time (when it is still shrinkme.io)
     * and burns the session immediately if it did not arrive via Shrinkme.
     * verifyCallback (Pillar 6) then requires the stamp rather than the POST Referer.
     */
    public function recordLanding(
        Request $request,
        FreeServerActivityService $activityService,
        \Convoy\Services\Apps\AppAdUnlockService $appUnlockService,
    ): JsonResponse {
        $request->validate([
            'session' => 'required|string|size:48',
            'sig'     => 'required|string|size:64',
        ]);

        try {
            $token = (string) $request->input('session');
            $sig   = (string) $request->input('sig');

            $data = $appUnlockService->hasToken($token)
                ? $appUnlockService->recordLanding($token, $sig, $request->user(), $request)
                : $activityService->recordLanding($token, $sig, $request->user(), $request);

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Anti-Bypass callback verification endpoint (called when user lands on /activity/claim).
     */
    public function verifyCallback(
        Request $request,
        FreeServerActivityService $activityService,
        \Convoy\Services\Apps\AppAdUnlockService $appUnlockService,
    ): JsonResponse {
        $request->validate([
            'session'          => 'required|string|size:48',
            'sig'              => 'required|string|size:64',
            'client_nonce'     => 'nullable|string|max:128',
            'gesture'          => 'nullable|array',
            'client_integrity' => 'nullable|string',
            'turnstile_token'  => 'nullable|string',
        ]);

        try {
            $token = (string) $request->input('session');
            $sig   = (string) $request->input('sig');

            $data = $appUnlockService->hasToken($token)
                ? $appUnlockService->verifyCallback($token, $sig, $request->user(), $request)
                : $activityService->verifyCallback($token, $sig, $request->user(), $request);

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * @deprecated Claim codes have been removed. Returns 410 Gone.
     * Renewals are now auto-granted server-side when the user lands on the claim page.
     */
    public function claimCode(Request $request, int $id, FreeServerActivityService $activityService): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Claim codes have been removed. Your server is renewed automatically when you complete the sponsored link.',
        ], 410);
    }

    /**
     * Get real-time activity and recovery status for a server.
     */
    public function getStatus(Request $request, $id, FreeServerActivityService $activityService): JsonResponse
    {
        try {
            $server = $this->resolveServer($request, $id);

            $data = $activityService->getStatus($server);

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (\Symfony\Component\HttpKernel\Exception\HttpException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage() ?: 'Server not found or access denied.',
            ], $e->getStatusCode());
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server not found or access denied.',
            ], 404);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Lightweight poll endpoint: returns whether the active renewal session for this server
     * has been claimed (granted). The dashboard uses this to detect when landing verification completes.
     */
    public function sessionStatus(Request $request, $id, FreeServerActivityService $activityService): JsonResponse
    {
        try {
            $server = $this->resolveServer($request, $id);

            $data = $activityService->getActiveSessionStatus($server, $request->user());

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (\Symfony\Component\HttpKernel\Exception\HttpException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage() ?: 'Server not found or access denied.',
            ], $e->getStatusCode());
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Server not found or access denied.',
            ], 404);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }
}
