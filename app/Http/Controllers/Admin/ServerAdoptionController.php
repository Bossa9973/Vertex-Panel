<?php

namespace Convoy\Http\Controllers\Admin;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\User;
use Convoy\Services\Servers\ServerAdoptionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServerAdoptionController extends Controller
{
    public function __construct(
        private ServerAdoptionService $adoptionService
    ) {
    }

    /**
     * Ensure the requesting admin user is the CEO / Super Admin.
     */
    private function assertCeo(Request $request): User
    {
        /** @var User|null $user */
        $user = $request->user();
        if (!$user || !$user->isCeo()) {
            abort(403, 'Unauthorized: This executive action is strictly restricted to the CEO.');
        }

        return $user;
    }

    /**
     * Search deletion archives by name, slug, hostname, vmid, or user.
     * GET /api/admin/servers/adopt/search
     */
    public function searchArchives(Request $request): JsonResponse
    {
        $this->assertCeo($request);

        $query = (string) ($request->query('query') ?? $request->query('q') ?? '');
        $limit = min(50, max(5, (int) $request->query('limit', 25)));

        $results = $this->adoptionService->searchArchives($query, $limit);

        return response()->json([
            'ok'      => true,
            'results' => $results,
        ]);
    }

    /**
     * Inspect an existing Proxmox VM live on the hypervisor.
     * POST /api/admin/servers/adopt/inspect
     */
    public function inspectVm(Request $request): JsonResponse
    {
        $this->assertCeo($request);

        $validated = $request->validate([
            'node_id'           => 'required|integer|exists:nodes,id',
            'vmid'              => 'required|integer|min:100|max:999999999',
            'target_user_id'    => 'nullable|integer|exists:users,id',
            'target_discord_id' => 'nullable|string|max:32',
        ]);

        $result = $this->adoptionService->inspectVm(
            (int) $validated['node_id'],
            (int) $validated['vmid'],
            isset($validated['target_user_id']) ? (int) $validated['target_user_id'] : null,
            $validated['target_discord_id'] ?? null
        );

        $status = empty($result['ok']) ? 400 : 200;

        return response()->json($result, $status);
    }

    /**
     * Adopt and bind the existing Proxmox VM into the panel account.
     * POST /api/admin/servers/adopt/execute
     */
    public function adoptVm(Request $request): JsonResponse
    {
        $ceoUser = $this->assertCeo($request);

        $validated = $request->validate([
            'node_id'            => 'required|integer|exists:nodes,id',
            'vmid'               => 'required|integer|min:100|max:999999999',
            'target_user_id'     => 'nullable|integer|exists:users,id',
            'target_discord_id'  => 'nullable|string|max:32',
            'name'               => 'nullable|string|max:191',
            'hostname'           => 'nullable|string|max:191',
            'plan_tier'          => 'nullable|string|in:free,paid',
            'custom_expires_at'  => 'nullable|date',
            'custom_expiry_days' => 'nullable|integer|min:1|max:3650',
            'ip_address_id'      => 'nullable|integer|exists:ip_addresses,id',
            'override_quota'     => 'nullable|boolean',
            'description'        => 'nullable|string|max:255',
        ]);

        try {
            $result = $this->adoptionService->adoptVm($validated, $ceoUser);
            return response()->json($result);
        } catch (\InvalidArgumentException $e) {
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'ok'    => false,
                'error' => $e->getMessage(),
            ], 500);
        }
    }
}

