<?php

namespace Convoy\Http\Controllers;

use Convoy\Models\IncusBotDeploy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Authenticated endpoints used exclusively by the installing VM:
 *   - GET  /api/deploy/incus-bot/bundle   (serves the encrypted ELF bundle tarball)
 *   - POST /api/deploy/incus-bot/webhook  (reports completion or failure)
 *
 * Auth: deploy_id + deploy_secret verified with hash_equals().
 */
class IncusBotWebhookController extends Controller
{
    public function bundle(Request $request): BinaryFileResponse|JsonResponse
    {
        $deployId = $request->header('X-Deploy-Id') ?: $request->query('deploy_id');
        $secret   = (string) ($request->header('X-Deploy-Secret') ?: $request->query('deploy_secret', ''));

        if (!$deployId || $secret === '') {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $deploy = IncusBotDeploy::find($deployId);
        if (!$deploy || !hash_equals((string) $deploy->deploy_secret, $secret)) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        if (!in_array($deploy->status, ['pending', 'provisioning', 'installing'], true)) {
            return response()->json(['error' => 'Bundle download window closed'], 403);
        }

        $bundlePath = resource_path('bundles/vertex-incus-bot.tar.gz');
        if (!file_exists($bundlePath)) {
            return response()->json(['error' => 'Bundle not found'], 500);
        }

        return response()->file($bundlePath, [
            'Content-Type'        => 'application/gzip',
            'Content-Disposition' => 'attachment; filename="vertex-incus-bot.tar.gz"',
            'Cache-Control'       => 'no-store',
        ]);
    }

    public function handle(Request $request): JsonResponse
    {
        $request->validate([
            'deploy_id'     => ['required'],
            'deploy_secret' => ['required', 'string'],
        ]);

        $deploy = IncusBotDeploy::find($request->input('deploy_id'));
        if (!$deploy || !hash_equals((string) $deploy->deploy_secret, (string) $request->input('deploy_secret'))) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        if ($deploy->status === 'complete') {
            return response()->json(['ok' => true, 'note' => 'already processed']);
        }

        if ($request->filled('error')) {
            $deploy->update([
                'status' => 'failed',
                'error'  => (string) $request->input('error'),
            ]);

            return response()->json(['ok' => true]);
        }

        $summary = is_array($request->input('summary')) ? $request->input('summary') : [];
        $deploy->update([
            'status'  => 'complete',
            'summary' => $summary,
            'error'   => null,
        ]);

        return response()->json(['ok' => true]);
    }
}
