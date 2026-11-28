<?php

namespace Convoy\Jobs\IncusBot;

use Convoy\Enums\Server\PowerAction;
use Convoy\Enums\Server\State;
use Convoy\Models\IncusBotDeploy;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Services\IncusBot\IncusBotInstallService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Installs the encrypted Vertex Incus Discord Bot + optional VMGuard in-place on an
 * existing VPS via Proxmox QEMU Guest Agent. Never touches VertexTunnelService or /etc/vertex/vm_key.
 */
class InstallIncusBotOnServerJob implements ShouldQueue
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
        protected int  $serverId,
        protected int  $deployId,
        protected bool $autoStart = false,
    ) {
    }

    public function middleware(): array
    {
        return [
            (new WithoutOverlapping("server.incus-bot-install#{$this->serverId}"))
                ->expireAfter(120)
                ->releaseAfter(10),
        ];
    }

    public function handle(
        ProxmoxServerRepository     $serverRepo,
        ProxmoxConfigRepository     $configRepo,
        ProxmoxPowerRepository      $powerRepo,
        ProxmoxGuestAgentRepository $guestAgentRepo,
        IncusBotInstallService      $installService,
    ): void {
        $deploy = IncusBotDeploy::find($this->deployId);
        if (!$deploy || !in_array($deploy->status, ['pending', 'provisioning'], true)) {
            return;
        }

        $server = Server::find($this->serverId);
        if (!$server) {
            $deploy->update([
                'status' => 'failed',
                'error'  => 'Target VPS record no longer exists.',
            ]);
            return;
        }

        // 1. Auto-start stopped VM if requested
        try {
            $stateData = $serverRepo->setServer($server)->getState();
        } catch (Throwable $e) {
            $this->failDeploy($deploy, "Unable to check VM power state on Proxmox: {$e->getMessage()}");
            return;
        }

        if ($stateData->state === State::STOPPED) {
            if (!$this->autoStart) {
                $this->failDeploy($deploy, 'VPS is powered off. Power it on and retry installation.');
                return;
            }

            if ($this->attempts() >= self::MAX_POLL_ATTEMPTS) {
                $this->failDeploy($deploy, 'Timed out waiting for VPS to power on.');
                return;
            }

            try {
                // Enable Proxmox Guest Agent before boot if disabled
                $agentEnabled = false;
                foreach ($configRepo->setServer($server)->getConfig() as $row) {
                    if (($row['key'] ?? null) === 'agent') {
                        $val = strtolower(trim((string) ($row['value'] ?? '')));
                        $agentEnabled = $val === '1' || $val === 'true' || str_contains($val, 'enabled=1');
                        break;
                    }
                }
                if (!$agentEnabled) {
                    $configRepo->setServer($server)->update(['agent' => 1]);
                }

                $powerRepo->setServer($server)->send(PowerAction::START);
                $deploy->update(['status' => 'provisioning', 'vmid' => $server->vmid]);
            } catch (Throwable $e) {
                $this->failDeploy($deploy, "Failed to power on VPS before installation: {$e->getMessage()}");
                return;
            }

            $this->release(self::POLL_INTERVAL_SECONDS);
            return;
        }

        // 2. Poll QEMU Guest Agent
        $guestAgentRepo->setServer($server);
        if (!$guestAgentRepo->ping()) {
            if ($this->attempts() >= self::MAX_POLL_ATTEMPTS) {
                $this->failDeploy(
                    $deploy,
                    'QEMU Guest Agent did not respond within 5 minutes. Ensure qemu-guest-agent is installed and enabled on this VPS.'
                );
                return;
            }

            if ($deploy->status === 'pending') {
                $deploy->update(['status' => 'provisioning', 'vmid' => $server->vmid]);
            }

            $this->release(self::POLL_INTERVAL_SECONDS);
            return;
        }

        // 3. Verify OS compatibility inside guest (protects auto-started stopped VMs)
        try {
            $osProbe = $guestAgentRepo->execAndWait(
                'if [ -f /etc/os-release ]; then . /etc/os-release; printf "OS_ID=%s\nOS_CODENAME=%s\nOS_PRETTY=%s\n" "${ID:-}" "${VERSION_CODENAME:-}" "${PRETTY_NAME:-}"; fi',
                12
            );
            $osId = null;
            $osCodename = null;
            $osPretty = null;
            foreach (preg_split('/\r?\n/', (string) ($osProbe['out-data'] ?? '')) ?: [] as $line) {
                if (str_starts_with($line, 'OS_ID=')) {
                    $osId = strtolower(trim(substr($line, 6)));
                } elseif (str_starts_with($line, 'OS_CODENAME=')) {
                    $osCodename = strtolower(trim(substr($line, 12)));
                } elseif (str_starts_with($line, 'OS_PRETTY=')) {
                    $osPretty = trim(substr($line, 10));
                }
            }
            if (!$installService->isSupportedOs($osId, $osCodename)) {
                $label = $osPretty ?: ($osId ?: 'unknown');
                $this->failDeploy($deploy, "Unsupported OS '{$label}'. Incus Discord Bot requires Ubuntu 22.04+/24.04+ or Debian 12+.");
                return;
            }
        } catch (Throwable $e) {
            $this->failDeploy($deploy, "Failed OS compatibility probe via Guest Agent: {$e->getMessage()}");
            return;
        }

        // 4. Terminate any lingering console/shell sessions, then push & launch installer detached via systemd-run + flock
        try {
            app(\Convoy\Services\Apps\AppInstallTerminalLockService::class)->terminateActiveSessions($server);
            $script = $installService->renderInstallScript($deploy);
            $guestAgentRepo->fileWrite('/root/incus-bot-install.sh', $script);

            $deploy->update([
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

            Log::info("InstallIncusBotOnServerJob: Launched Incus Bot installer on VM {$server->vmid} (deploy #{$deploy->id}).");
        } catch (Throwable $e) {
            $this->failDeploy($deploy, "Guest Agent provisioning failed: {$e->getMessage()}");
        }
    }

    protected function failDeploy(IncusBotDeploy $deploy, string $reason): void
    {
        Log::warning("InstallIncusBotOnServerJob: deploy #{$deploy->id} failed: {$reason}");
        $deploy->update([
            'status' => 'failed',
            'error'  => $reason,
        ]);
    }

    public function failed(Throwable $exception): void
    {
        Log::error("InstallIncusBotOnServerJob failed for deploy #{$this->deployId}: {$exception->getMessage()}");
        $deploy = IncusBotDeploy::find($this->deployId);
        if ($deploy && in_array($deploy->status, ['pending', 'provisioning'], true)) {
            $deploy->update([
                'status' => 'failed',
                'error'  => $exception->getMessage(),
            ]);
        }
    }
}
