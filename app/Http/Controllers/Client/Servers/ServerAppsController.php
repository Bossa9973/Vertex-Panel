<?php

namespace Convoy\Http\Controllers\Client\Servers;

use Convoy\Facades\Activity;
use Convoy\Http\Controllers\ApiController;
use Convoy\Models\Server;
use Convoy\Services\CloudflareTunnelService;
use Convoy\Services\Pterodactyl\PterodactylInstallService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class ServerAppsController extends ApiController
{
    public function showPterodactyl(
        Request $request,
        Server $server,
        PterodactylInstallService $service,
        CloudflareTunnelService $cf,
    ): JsonResponse {
        $deploy = $service->latestVisibleDeploy($server);

        return response()->json([
            'app_installation_enabled' => $service->isAppInstallEnabled(),
            'managed_domain'           => $cf->isConfigured() ? $cf->baseDomain() : null,
            'deploy'                   => $service->formatDeployResponse($deploy),
            'defaults'                 => $service->buildUserDefaults($request->user(), $server),
        ]);
    }

    public function preflightPterodactyl(
        Server $server,
        PterodactylInstallService $service,
    ): JsonResponse {
        return response()->json($service->preflight($server));
    }

    public function checkPterodactylSubdomain(
        Request $request,
        Server $server,
        CloudflareTunnelService $cf,
    ): JsonResponse {
        $slug = (string) $request->query('slug', '');

        return response()->json($cf->validateAndCheckAvailability($slug, $server->id));
    }

    public function installPterodactyl(
        Request $request,
        Server $server,
        PterodactylInstallService $service,
    ): JsonResponse {
        $rawToken = (string) $request->input('cf_tunnel_token', '');
        $cleanToken = $service->extractCloudflareTunnelToken($rawToken);

        $cleanPanelFqdn = rtrim(
            (string) preg_replace('#^https?://#i', '', trim((string) $request->input('panel_fqdn', ''))),
            '/',
        );
        $cleanWingsFqdn = rtrim(
            (string) preg_replace('#^https?://#i', '', trim((string) $request->input('wings_fqdn', ''))),
            '/',
        );

        $request->merge([
            'cf_tunnel_token' => $cleanToken !== '' ? $cleanToken : null,
            'panel_fqdn'      => $cleanPanelFqdn !== '' ? $cleanPanelFqdn : null,
            'wings_fqdn'      => $cleanWingsFqdn !== '' ? $cleanWingsFqdn : null,
        ]);

        $validated = $request->validate([
            'domain_mode'       => 'required|string|in:managed,custom',
            'subdomain'         => 'nullable|string|min:3|max:30',
            'cf_tunnel_token'   => 'nullable|string|min:100',
            'panel_fqdn'        => ['nullable', 'string', 'regex:/^[a-zA-Z0-9.\-]+$/'],
            'wings_fqdn'        => ['nullable', 'string', 'regex:/^[a-zA-Z0-9.\-]+$/'],
            'admin_email'       => 'nullable|email',
            'admin_username'    => 'nullable|string|alpha_num|max:32',
            'admin_firstname'   => 'nullable|string|max:64',
            'admin_lastname'    => 'nullable|string|max:64',
            'timezone'          => 'nullable|string|max:64',
            'force_overwrite'   => 'nullable|boolean',
            'confirm_reinstall' => 'nullable|boolean',
        ]);

        try {
            $deploy = $service->startInstallForExistingServer($server, $request->user(), $validated);
        } catch (HttpExceptionInterface $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to start Pterodactyl installation.',
            ], $e->getStatusCode());
        }

        try {
            Activity::event('server:app-install')
                ->subject($server)
                ->property([
                    'app'         => 'pterodactyl',
                    'deploy_id'   => $deploy->id,
                    'domain_mode' => $validated['domain_mode'],
                    'panel_fqdn'  => $deploy->panel_fqdn,
                    'wings_fqdn'  => $deploy->wings_fqdn,
                ])
                ->log("Started Pterodactyl Panel + Wings installation on server {$server->name}");
        } catch (\Throwable $e) {
            Log::warning("Failed to log server:app-install activity for server #{$server->id}: {$e->getMessage()}");
        }

        return response()->json([
            'success'   => true,
            'deploy_id' => $deploy->id,
            'deploy'    => $service->formatDeployResponse($deploy),
        ]);
    }
}
