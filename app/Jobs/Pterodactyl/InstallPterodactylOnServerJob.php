<?php

namespace Convoy\Jobs\Pterodactyl;

use Convoy\Enums\Server\PowerAction;
use Convoy\Enums\Server\State;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Services\CloudflareTunnelService;
use Convoy\Services\CloudInitTemplateService;
use Convoy\Services\Pterodactyl\PterodactylInstallService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

/**
 * Installs or reconfigures Pterodactyl Panel + Wings on an already-installed VPS
 * via Proxmox QEMU Guest Agent without touching /etc/vertex/vm_key.
 */
class InstallPterodactylOnServerJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public const MAX_POLL_ATTEMPTS = 30;

    public const POLL_INTERVAL_SECONDS = 10;

    public int $timeout = 90;

    public function retryUntil(): Carbon
    {
        return now()->addMinutes(12);
    }

    public function __construct(
        protected int $serverId,
        protected int $deployId,
        protected bool $autoStart = false,
    ) {
    }

    public function middleware(): array
    {
        return [
            (new WithoutOverlapping("server.ptero-install#{$this->serverId}"))
                ->expireAfter(120)
                ->releaseAfter(10),
        ];
    }

    public function handle(
        ProxmoxServerRepository $serverRepo,
        ProxmoxConfigRepository $configRepo,
        ProxmoxPowerRepository $powerRepo,
        ProxmoxGuestAgentRepository $guestAgentRepo,
        CloudInitTemplateService $templateService,
        CloudflareTunnelService $cloudflareService,
        PterodactylInstallService $installService,
    ): void {
        $deploy = PterodactylDeploy::find($this->deployId);

        if (!$deploy || !in_array($deploy->status, ['pending', 'provisioning'], true)) {
            return;
        }

        $server = Server::find($this->serverId);
        if (!$server) {
            $this->failDeploy($deploy, $cloudflareService, 'Target VPS server no longer exists.');

            return;
        }

        try {
            $stateData = $serverRepo->setServer($server)->getState();

            // 1. Auto-start stopped VM (enabling Proxmox guest agent before boot if needed)
            if ($stateData->state === State::STOPPED) {
                if (!$this->autoStart) {
                    $this->failDeploy($deploy, $cloudflareService, 'Target VPS is stopped and auto-start was not enabled.');

                    return;
                }

                if ($this->attempts() >= self::MAX_POLL_ATTEMPTS) {
                    $this->failDeploy($deploy, $cloudflareService, 'VPS failed to start within 5 minutes.');

                    return;
                }

                $vmConfig = $configRepo->setServer($server)->getConfig();
                if (!$installService->isProxmoxAgentEnabled($vmConfig)) {
                    $configRepo->setServer($server)->update(['agent' => 1]);
                    Log::info("InstallPterodactylOnServerJob: Enabled Proxmox agent=1 before boot for Server #{$server->id} (VM {$server->vmid}).");
                }

                $powerRepo->setServer($server)->send(PowerAction::START);

                if ($deploy->status !== 'provisioning') {
                    $deploy->update(['status' => 'provisioning']);
                }

                Log::info("InstallPterodactylOnServerJob: Started stopped Server #{$server->id} (VM {$server->vmid}) for deploy #{$deploy->id}; waiting for QGA.");
                $this->release(self::POLL_INTERVAL_SECONDS);

                return;
            }

            // 2. Non-blocking poll until QEMU Guest Agent responds
            $guestAgentRepo->setServer($server);

            if (!$guestAgentRepo->ping()) {
                if ($this->attempts() >= self::MAX_POLL_ATTEMPTS) {
                    $this->failDeploy(
                        $deploy,
                        $cloudflareService,
                        'QEMU Guest Agent did not respond within 5 minutes. Ensure qemu-guest-agent is installed and running inside your VPS.'
                    );

                    return;
                }

                if ($deploy->status === 'pending') {
                    $deploy->update(['status' => 'provisioning']);
                }

                Log::debug(
                    "InstallPterodactylOnServerJob: QGA not yet ready for Server #{$server->id} (VM {$server->vmid}), " .
                    "attempt {$this->attempts()}/" . self::MAX_POLL_ATTEMPTS . '. Releasing for ' . self::POLL_INTERVAL_SECONDS . 's.'
                );
                $this->release(self::POLL_INTERVAL_SECONDS);

                return;
            }

            // 3. Verify guest OS compatibility via /etc/os-release (protects stopped-VM auto-start path)
            $osProbe = $guestAgentRepo->execAndWait('cat /etc/os-release 2>/dev/null || true', 10);
            $osInfo = $installService->evaluateOsSupport((string) ($osProbe['out-data'] ?? ''));

            if (!$osInfo['supported']) {
                $label = $osInfo['os_pretty_name'] ?: ($osInfo['os_id'] ?: 'Unknown OS');
                $this->failDeploy(
                    $deploy,
                    $cloudflareService,
                    "Unsupported OS ({$label}). Pterodactyl auto-installer requires Ubuntu 22.04+ or Debian 11+."
                );

                return;
            }

            // 4. Render pterodactyl-install.sh and write to /root/ptero-install.sh
            $config = $deploy->config ?? [];
            $installScript = $templateService->render('pterodactyl-install.sh', [
                'PANEL_FQDN'       => $config['panel_fqdn'] ?? $deploy->panel_fqdn,
                'WINGS_FQDN'       => $config['wings_fqdn'] ?? $deploy->wings_fqdn,
                'CF_TUNNEL_TOKEN'  => $config['cf_tunnel_token'] ?? '',
                'ADMIN_EMAIL'      => $config['admin_email'] ?? '',
                'ADMIN_USERNAME'   => $config['admin_username'] ?? '',
                'ADMIN_FIRSTNAME'  => $config['admin_firstname'] ?? '',
                'ADMIN_LASTNAME'   => $config['admin_lastname'] ?? '',
                'ADMIN_PASSWORD'   => $config['admin_password'] ?? '',
                'DB_PASSWORD'      => $config['db_password'] ?? '',
                'DB_ROOT_PASSWORD' => $config['db_root_password'] ?? '',
                'TIMEZONE'         => $config['timezone'] ?? 'UTC',
                'NODE_NAME'        => $config['node_name'] ?? ('vertex-node-' . $server->id),
                'NODE_MEMORY'      => (string) ($config['node_memory'] ?? 4096),
                'NODE_DISK'        => (string) ($config['node_disk'] ?? 51200),
                'LOCATION_SHORT'   => $config['location_short'] ?? 'AUTO',
                'DEPLOY_ID'        => (string) $deploy->id,
                'DEPLOY_SECRET'    => $deploy->deploy_secret,
                'WEBHOOK_URL'      => rtrim((string) config('app.url'), '/') . '/api/deploy/pterodactyl/webhook',
                'FORCE_OVERWRITE'  => !empty($config['force_overwrite']) ? '1' : '0',
            ]);

            $guestAgentRepo->fileWrite('/root/ptero-install.sh', $installScript);

            // Flip to 'installing' before exec so any unexpected retry cannot double-launch
            $deploy->update([
                'status' => 'installing',
                'vmid'   => $server->vmid,
            ]);

            // 5. Launch detached inside an independent transient systemd unit (with nohup fallback)
            $guestAgentRepo->exec(
                'chmod 700 /root/ptero-install.sh && ' .
                'if command -v systemd-run >/dev/null 2>&1; then ' .
                '  systemctl reset-failed vertex-ptero-install.service >/dev/null 2>&1 || true; ' .
                '  systemd-run --unit=vertex-ptero-install --no-block --description="Vertex Pterodactyl Auto-Installer" ' .
                '    /bin/bash -c "flock -n /var/lock/ptero-install.lock bash /root/ptero-install.sh >> /var/log/ptero-install.log 2>&1"; ' .
                'else ' .
                '  nohup flock -n /var/lock/ptero-install.lock bash /root/ptero-install.sh >> /var/log/ptero-install.log 2>&1 </dev/null & ' .
                'fi'
            );

            Log::info("InstallPterodactylOnServerJob: Launched Pterodactyl installer via QGA for Server #{$server->id} (VM {$server->vmid}, deploy #{$deploy->id}).");
        } catch (\Throwable $e) {
            Log::error("InstallPterodactylOnServerJob: Failed for Server #{$server->id} (deploy #{$deploy->id}): {$e->getMessage()}");
            $this->failDeploy($deploy, $cloudflareService, "Guest agent provisioning failed: {$e->getMessage()}");
        }
    }

    protected function failDeploy(PterodactylDeploy $deploy, CloudflareTunnelService $cloudflareService, string $reason): void
    {
        $deploy->update([
            'status' => 'failed',
            'error'  => $reason,
        ]);

        try {
            $cloudflareService->cleanup($deploy);
        } catch (\Throwable $cfEx) {
            Log::warning("InstallPterodactylOnServerJob: Cloudflare cleanup failed for deploy #{$deploy->id}: {$cfEx->getMessage()}");
        }
    }

    public function failed(\Throwable $exception): void
    {
        Log::error("InstallPterodactylOnServerJob failed for Server ID {$this->serverId} (deploy #{$this->deployId}): {$exception->getMessage()}", [
            'exception' => $exception,
        ]);

        $deploy = PterodactylDeploy::find($this->deployId);
        if ($deploy && in_array($deploy->status, ['pending', 'provisioning'], true)) {
            $this->failDeploy($deploy, app(CloudflareTunnelService::class), "Installation job failed: {$exception->getMessage()}");
        }
    }
}
