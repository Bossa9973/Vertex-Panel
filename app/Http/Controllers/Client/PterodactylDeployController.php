<?php

namespace Convoy\Http\Controllers\Client;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Convoy\Http\Controllers\Controller;
use Convoy\Models\PterodactylDeploy;
use Convoy\Services\CloudflareTunnelService;

class PterodactylDeployController extends Controller
{
    /**
     * Check whether a managed Cloudflare subdomain slug is valid & available.
     */
    public function checkSubdomain(Request $request, CloudflareTunnelService $cf): JsonResponse
    {
        $slug = (string) $request->query('slug', '');
        $isAdmin = (bool) ($request->user()?->root_admin ?? false);
        return response()->json($cf->validateAndCheckAvailability($slug, null, $isAdmin));
    }

    /**
     * Legacy standalone Pterodactyl deploy endpoint — disabled because deploys
     * must be linked to a provisioned VPS instance via ServerDeployController.
     */
    public function store(): JsonResponse
    {
        return response()->json([
            'message' => 'Standalone Pterodactyl deploys require a VPS. Please deploy from the Dashboard VPS Deploy modal and select Pterodactyl Panel + Wings.',
        ], 422);
    }

    /**
     * Return deploy status (and credentials only once complete).
     * Called by the React poller every 10 seconds.
     */
    public function show(PterodactylDeploy $deploy): JsonResponse
    {
        // Ownership check — clients can only read their own deploys
        abort_unless($deploy->user_id === auth()->id(), 403);

        if (
            in_array($deploy->status, ['pending', 'provisioning', 'installing'], true)
            && $deploy->updated_at
            && $deploy->updated_at->lt(now()->subMinutes(35))
        ) {
            $timeoutMsg = 'Installation timed out after 35 minutes without receiving a completion webhook from the VM. Check /var/log/ptero-install.log on your VPS for details.';
            $updated = PterodactylDeploy::where('id', $deploy->id)
                ->whereIn('status', ['pending', 'provisioning', 'installing'])
                ->update([
                    'status' => 'failed',
                    'error'  => $timeoutMsg,
                ]);
            if ($updated > 0) {
                $deploy->refresh();
            }
        }

        $deploy->loadMissing('server');

        $data = [
            'status'      => $deploy->status,
            'panel_fqdn'  => $deploy->panel_fqdn,
            'wings_fqdn'  => $deploy->wings_fqdn,
            'is_managed'  => !empty($deploy->cf_tunnel_id),
            'error'       => $deploy->error,
            'server_uuid' => $deploy->server?->uuid_short,
        ];

        // Reveal credentials only when complete — never during install
        if ($deploy->status === 'complete') {
            $creds = $deploy->credentials;
            $data['credentials'] = [
                'panel_url'      => $creds['panel_url'],
                'admin_email'    => $creds['admin_email'],
                'admin_password' => $creds['admin_password'],
                'node_id'        => $creds['node_id'],
                'node_status'    => $creds['node_status'],
            ];
        }

        return response()->json($data);
    }
}
