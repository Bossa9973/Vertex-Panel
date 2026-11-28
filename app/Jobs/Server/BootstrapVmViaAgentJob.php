<?php

namespace Convoy\Jobs\Server;

use Convoy\Models\IncusBotDeploy;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Services\CloudflareTunnelService;
use Convoy\Services\CloudInitTemplateService;
use Convoy\Services\IncusBot\IncusBotInstallService;
use Convoy\Services\VertexTunnelService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Middleware\SkipIfBatchCancelled;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

/**
 * Post-boot VM bootstrapper using Proxmox QEMU Guest Agent REST API.
 *
 * Completely eliminates SSH/SFTP and Proxmox cloud-init snippet dependencies:
 *   1. Non-blocking polls /agent/ping every 10s (up to 5 minutes) until QGA responds.
 *   2. Injects /etc/vertex/vm_key (0600) and starts vertex-tunnel.service.
 *   3. If a PterodactylDeploy is linked, writes /root/ptero-install.sh via
 *      /agent/file-write and launches it detached via /agent/exec.
 */
class BootstrapVmViaAgentJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Maximum number of non-blocking poll attempts (30 × 10s = ~5 minutes).
     */
    public const MAX_POLL_ATTEMPTS = 30;

    /**
     * Delay in seconds between non-blocking poll releases.
     */
    public const POLL_INTERVAL_SECONDS = 10;

    public int $timeout = 90;

    public function retryUntil(): Carbon
    {
        return now()->addMinutes(10);
    }

    public function __construct(protected int $serverId)
    {
    }

    public function middleware(): array
    {
        return [
            new SkipIfBatchCancelled(),
            (new WithoutOverlapping("server.bootstrap-agent#{$this->serverId}"))
                ->expireAfter(120)
                ->releaseAfter(10),
        ];
    }

    public function handle(
        ProxmoxGuestAgentRepository $guestAgentRepo,
        VertexTunnelService $tunnelService,
        CloudInitTemplateService $templateService,
        CloudflareTunnelService $cloudflareService,
    ): void {
        $server = Server::findOrFail($this->serverId);
        $guestAgentRepo->setServer($server);

        // 1. Non-blocking poll until QEMU Guest Agent responds
        if (!$guestAgentRepo->ping()) {
            if ($this->attempts() >= self::MAX_POLL_ATTEMPTS) {
                $this->handleAgentTimeout($server, $cloudflareService);
                return;
            }

            Log::debug(
                "BootstrapVmViaAgentJob: QGA not yet ready for Server #{$server->id} (VM {$server->vmid}), " .
                "attempt {$this->attempts()}/" . self::MAX_POLL_ATTEMPTS . ". Releasing for " . self::POLL_INTERVAL_SECONDS . "s."
            );
            $this->release(self::POLL_INTERVAL_SECONDS);
            return;
        }

        Log::info("BootstrapVmViaAgentJob: QGA responded for Server #{$server->id} (VM {$server->vmid}) on attempt {$this->attempts()}.");

        // 2. Ensure qemu-guest-agent stays enabled across reboots (best-effort)
        try {
            $guestAgentRepo->exec('systemctl enable qemu-guest-agent >/dev/null 2>&1 || true');
        } catch (\Throwable) {
            // Non-fatal
        }

        // 3. Provision & inject Vertex reverse-tunnel key via Guest Agent (non-fatal if sish unavailable)
        $this->bootstrapVertexTunnel($server, $guestAgentRepo, $tunnelService);

        // 4. If this VM has a pending/provisioning Pterodactyl deploy, push & start the installer
        $this->bootstrapPterodactyl($server, $guestAgentRepo, $templateService, $cloudflareService);

        // 5. If this VM has a pending/provisioning Incus Bot deploy, push & start its installer
        $this->bootstrapIncusBot($server, $guestAgentRepo);
    }

    protected function bootstrapVertexTunnel(
        Server $server,
        ProxmoxGuestAgentRepository $guestAgentRepo,
        VertexTunnelService $tunnelService,
    ): void {
        try {
            $privateKey = $tunnelService->provision($server);
            $tmpKeyPath = '/tmp/.vertex_vm_key';

            // Write to /tmp first (always exists), then install atomically with strict 0600 permissions
            // so OpenSSH accepts the private key without complaining about 0644 permissions.
            $guestAgentRepo->fileWrite($tmpKeyPath, trim($privateKey) . "\n");

            $result = $guestAgentRepo->execAndWait(
                'mkdir -p /etc/vertex && ' .
                "install -m 600 -o root -g root {$tmpKeyPath} /etc/vertex/vm_key && " .
                "rm -f {$tmpKeyPath} && " .
                '(systemctl daemon-reload || true) && ' .
                '(systemctl enable vertex-tunnel.service || true) && ' .
                '(systemctl restart vertex-tunnel.service || true)',
                20
            );

            Log::info("BootstrapVmViaAgentJob: Injected Vertex tunnel key for VM {$server->vmid} (exitcode: " . ($result['exitcode'] ?? 'n/a') . ').');
        } catch (\Throwable $e) {
            Log::warning("BootstrapVmViaAgentJob: Vertex tunnel bootstrap warning for VM {$server->vmid}: {$e->getMessage()}");
        }
    }

    protected function bootstrapPterodactyl(
        Server $server,
        ProxmoxGuestAgentRepository $guestAgentRepo,
        CloudInitTemplateService $templateService,
        CloudflareTunnelService $cloudflareService,
    ): void {
        $pteroDeploy = PterodactylDeploy::where('server_id', $server->id)
            ->whereIn('status', ['pending', 'provisioning'])
            ->latest('id')
            ->first();

        if (!$pteroDeploy) {
            return;
        }

        try {
            app(\Convoy\Services\Apps\AppInstallTerminalLockService::class)->terminateActiveSessions($server);
            $config = $pteroDeploy->config ?? [];
            $installScript = $templateService->render('pterodactyl-install.sh', [
                'PANEL_FQDN' => $config['panel_fqdn'] ?? $pteroDeploy->panel_fqdn,
                'WINGS_FQDN' => $config['wings_fqdn'] ?? $pteroDeploy->wings_fqdn,
                'CF_TUNNEL_TOKEN' => $config['cf_tunnel_token'] ?? '',
                'ADMIN_EMAIL' => $config['admin_email'] ?? '',
                'ADMIN_USERNAME' => $config['admin_username'] ?? '',
                'ADMIN_FIRSTNAME' => $config['admin_firstname'] ?? '',
                'ADMIN_LASTNAME' => $config['admin_lastname'] ?? '',
                'ADMIN_PASSWORD' => $config['admin_password'] ?? '',
                'DB_PASSWORD' => $config['db_password'] ?? '',
                'DB_ROOT_PASSWORD' => $config['db_root_password'] ?? '',
                'TIMEZONE' => \Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone($config['timezone'] ?? 'UTC'),
                'NODE_NAME' => $config['node_name'] ?? ('vertex-node-' . $server->id),
                'NODE_MEMORY' => (string) ($config['node_memory'] ?? 4096),
                'NODE_DISK' => (string) ($config['node_disk'] ?? 51200),
                'LOCATION_SHORT' => $config['location_short'] ?? 'AUTO',
                'DEPLOY_ID' => (string) $pteroDeploy->id,
                'DEPLOY_SECRET' => $pteroDeploy->deploy_secret,
                'WEBHOOK_URL' => rtrim((string) config('app.url'), '/') . '/api/deploy/pterodactyl/webhook',
                'FORCE_OVERWRITE' => '0',
                'RESUME_MODE' => '0',
            ]);

            $guestAgentRepo->fileWrite('/root/ptero-install.sh', $installScript);

            // Flip to 'installing' before exec so any unexpected retry cannot double-launch
            $pteroDeploy->update([
                'status' => 'installing',
                'vmid' => $server->vmid,
            ]);

            // Launch in an independent transient systemd unit via systemd-run so that if
            // Ubuntu cloud-init/apt restarts qemu-guest-agent.service on first boot, systemd's
            // KillMode=control-group does NOT kill our installer process.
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

            Log::info("BootstrapVmViaAgentJob: Launched Pterodactyl installer via QGA for VM {$server->vmid} (deploy #{$pteroDeploy->id}).");
        } catch (\Throwable $e) {
            Log::error("BootstrapVmViaAgentJob: Pterodactyl bootstrap failed for VM {$server->vmid} (deploy #{$pteroDeploy->id}): {$e->getMessage()}");

            $pteroDeploy->update([
                'status' => 'failed',
                'error' => "Guest agent provisioning failed: {$e->getMessage()}",
            ]);

            try {
                $cloudflareService->cleanup($pteroDeploy);
            } catch (\Throwable $cfEx) {
                Log::warning("BootstrapVmViaAgentJob: Cloudflare cleanup failed for deploy #{$pteroDeploy->id}: {$cfEx->getMessage()}");
            }
        }
    }

    protected function bootstrapIncusBot(
        Server $server,
        ProxmoxGuestAgentRepository $guestAgentRepo,
    ): void {
        $incusDeploy = IncusBotDeploy::where('server_id', $server->id)
            ->whereIn('status', ['pending', 'provisioning'])
            ->latest('id')
            ->first();

        if (!$incusDeploy) {
            return;
        }

        try {
            app(\Convoy\Services\Apps\AppInstallTerminalLockService::class)->terminateActiveSessions($server);
            $installScript = app(IncusBotInstallService::class)->renderInstallScript($incusDeploy);
            $guestAgentRepo->fileWrite('/root/incus-bot-install.sh', $installScript);

            $incusDeploy->update([
                'status' => 'installing',
                'vmid'   => $server->vmid,
            ]);

            $guestAgentRepo->exec(
                'chmod 700 /root/incus-bot-install.sh && ' .
                'if command -v systemd-run >/dev/null 2>&1; then ' .
                '  systemctl reset-failed vertex-incus-bot-install.service >/dev/null 2>&1 || true; ' .
                '  systemd-run --unit=vertex-incus-bot-install --no-block --description="Vertex Incus Bot Auto-Installer" ' .
                '    /bin/bash -c "flock -n /var/lock/incus-bot-install.lock bash /root/incus-bot-install.sh >> /var/log/incus-bot-install.log 2>&1"; ' .
                'else ' .
                '  nohup flock -n /var/lock/incus-bot-install.lock bash /root/incus-bot-install.sh >> /var/log/incus-bot-install.log 2>&1 </dev/null & ' .
                'fi'
            );

            Log::info("BootstrapVmViaAgentJob: Launched Incus Bot installer via QGA for VM {$server->vmid} (deploy #{$incusDeploy->id}).");
        } catch (\Throwable $e) {
            Log::error("BootstrapVmViaAgentJob: Incus Bot bootstrap failed for VM {$server->vmid} (deploy #{$incusDeploy->id}): {$e->getMessage()}");

            $incusDeploy->update([
                'status' => 'failed',
                'error'  => "Guest agent provisioning failed: {$e->getMessage()}",
            ]);
        }
    }

    protected function handleAgentTimeout(Server $server, CloudflareTunnelService $cloudflareService): void
    {
        Log::warning(
            "BootstrapVmViaAgentJob: QEMU Guest Agent did not respond within 5 minutes for Server #{$server->id} (VM {$server->vmid}). " .
            'Proceeding so standard VPS can still be marked Ready.'
        );

        IncusBotDeploy::where('server_id', $server->id)
            ->whereIn('status', ['pending', 'provisioning'])
            ->update([
                'status' => 'failed',
                'error'  => 'QEMU Guest Agent did not respond within 5 minutes after VM boot. Ensure the OS template has qemu-guest-agent installed and enabled.',
            ]);

        $pteroDeploy = PterodactylDeploy::where('server_id', $server->id)
            ->whereIn('status', ['pending', 'provisioning'])
            ->latest('id')
            ->first();

        if (!$pteroDeploy) {
            return;
        }

        $pteroDeploy->update([
            'status' => 'failed',
            'error' => 'QEMU Guest Agent did not respond within 5 minutes after VM boot. Ensure the OS template has qemu-guest-agent installed and enabled.',
        ]);

        try {
            $cloudflareService->cleanup($pteroDeploy);
        } catch (\Throwable $cfEx) {
            Log::warning("BootstrapVmViaAgentJob: Cloudflare cleanup after QGA timeout failed for deploy #{$pteroDeploy->id}: {$cfEx->getMessage()}");
        }
    }

    public function failed(\Throwable $exception): void
    {
        Log::error("BootstrapVmViaAgentJob failed for Server ID {$this->serverId}: {$exception->getMessage()}", [
            'exception' => $exception,
        ]);
    }
}
