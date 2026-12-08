<?php

namespace Convoy\Http\Controllers\Client\Servers;

use Convoy\Facades\Activity;
use Convoy\Http\Controllers\ApiController;
use Convoy\Models\AppAdUnlock;
use Convoy\Models\Server;
use Convoy\Services\Apps\AppAdUnlockService;
use Convoy\Services\CloudflareTunnelService;
use Convoy\Services\IncusBot\IncusBotInstallService;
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
        $isAdmin = (bool) ($request->user()?->root_admin ?? false);

        return response()->json($cf->validateAndCheckAvailability($slug, $server->id, $isAdmin));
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

    public function resumePterodactyl(
        Request $request,
        Server $server,
        PterodactylInstallService $service,
    ): JsonResponse {
        $validated = $request->validate([
            'timezone' => 'nullable|string|max:64',
        ]);

        try {
            $deploy = $service->resumeFailedInstall(
                $server,
                $request->user(),
                $validated['timezone'] ?? null,
            );
        } catch (HttpExceptionInterface $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to resume Pterodactyl installation.',
            ], $e->getStatusCode());
        }

        try {
            Activity::event('server:app-install-resume')
                ->subject($server)
                ->property([
                    'app'        => 'pterodactyl',
                    'deploy_id'  => $deploy->id,
                    'panel_fqdn' => $deploy->panel_fqdn,
                    'wings_fqdn' => $deploy->wings_fqdn,
                ])
                ->log("Resumed failed Pterodactyl Panel + Wings installation on server {$server->name}");
        } catch (\Throwable $e) {
            Log::warning("Failed to log server:app-install-resume activity for server #{$server->id}: {$e->getMessage()}");
        }

        return response()->json([
            'success'   => true,
            'deploy_id' => $deploy->id,
            'deploy'    => $service->formatDeployResponse($deploy),
        ]);
    }

    // ── Incus Discord VPS Bot + VMGuard ───────────────────────────────────────

    public function showIncusBot(
        Request $request,
        Server $server,
        IncusBotInstallService $service,
        AppAdUnlockService $adUnlock,
    ): JsonResponse {
        $deploy = $service->latestVisibleDeploy($server);

        return response()->json([
            'app_installation_enabled' => $service->isAppInstallEnabled(),
            'deploy'                   => $service->formatDeployResponse($deploy),
            'ad_unlock'                => $adUnlock->getUnlockStatus($request->user(), $server, AppAdUnlock::APP_INCUS_BOT),
            'defaults'                 => [
                'main_admin_id'           => (string) ($request->user()->discord_id ?? ''),
                'free_uptime_seconds'     => 3600,
                'prefix_commands_enabled' => true,
                'command_prefix'          => '!',
                'install_vmguard'         => true,
                'vmguard_mode'            => 'ALERT_ONLY',
            ],
        ]);
    }

    public function preflightIncusBot(
        Server $server,
        IncusBotInstallService $service,
    ): JsonResponse {
        return response()->json($service->preflight($server));
    }

    public function startIncusBotUnlock(
        Request $request,
        Server $server,
        AppAdUnlockService $adUnlock,
    ): JsonResponse {
        $request->validate([
            'client_nonce' => 'nullable|string|max:128',
        ]);

        try {
            $data = $adUnlock->startSession(
                $request->user(),
                $server,
                AppAdUnlock::APP_INCUS_BOT,
                $request,
                $request->input('client_nonce'),
            );

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    public function getPreDeployIncusBotUnlock(
        Request $request,
        AppAdUnlockService $adUnlock,
    ): JsonResponse {
        return response()->json([
            'success'   => true,
            'ad_unlock' => $adUnlock->getUnlockStatus($request->user(), null, AppAdUnlock::APP_INCUS_BOT),
        ]);
    }

    public function startPreDeployIncusBotUnlock(
        Request $request,
        AppAdUnlockService $adUnlock,
    ): JsonResponse {
        $request->validate([
            'client_nonce' => 'nullable|string|max:128',
        ]);

        try {
            $data = $adUnlock->startSession(
                $request->user(),
                null,
                AppAdUnlock::APP_INCUS_BOT,
                $request,
                $request->input('client_nonce'),
            );

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    public function installIncusBot(
        Request $request,
        Server $server,
        IncusBotInstallService $service,
    ): JsonResponse {
        $validated = $request->validate([
            'discord_token'           => ['required', 'string', 'min:40', 'max:200'],
            'guild_id'                => ['required', 'string', 'regex:/^\d{15,21}$/'],
            'main_admin_id'           => ['required', 'string', 'regex:/^\d{15,21}$/'],
            'admin_role_id'           => ['required', 'string', 'regex:/^\d{15,21}$/'],
            'log_channel_id'          => ['nullable', 'string', 'regex:/^\d{15,21}$/'],
            'free_uptime_seconds'     => ['nullable', 'integer', 'min:0', 'max:604800'],
            'prefix_commands_enabled' => ['nullable', 'boolean'],
            'command_prefix'          => ['nullable', 'string', 'min:1', 'max:3'],
            'install_vmguard'         => ['nullable', 'boolean'],
            'vmguard_webhook_url'     => ['nullable', 'url', 'max:512'],
            'vmguard_mode'            => ['nullable', 'string', 'in:ALERT_ONLY,TERMINATE_CONFIRMED'],
            'confirm_reinstall'       => ['nullable', 'boolean'],
        ]);

        try {
            $deploy = $service->startInstallForExistingServer($server, $request->user(), $validated);
        } catch (HttpExceptionInterface $e) {
            return response()->json([
                'message' => $e->getMessage() ?: 'Unable to start Incus Bot installation.',
            ], $e->getStatusCode());
        }

        try {
            Activity::event('server:app-install')
                ->subject($server)
                ->property([
                    'app'             => 'incus_bot',
                    'deploy_id'       => $deploy->id,
                    'guild_id'        => $deploy->guild_id,
                    'install_vmguard' => $deploy->install_vmguard,
                    'vmguard_mode'    => $deploy->vmguard_mode,
                ])
                ->log("Started Incus Discord Bot installation on server {$server->name}");
        } catch (\Throwable $e) {
            Log::warning("Failed to log incus_bot server:app-install activity for server #{$server->id}: {$e->getMessage()}");
        }

        return response()->json([
            'success'   => true,
            'deploy_id' => $deploy->id,
            'deploy'    => $service->formatDeployResponse($deploy),
        ]);
    }
}
