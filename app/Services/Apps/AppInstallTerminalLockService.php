<?php

namespace Convoy\Services\Apps;

use Convoy\Models\IncusBotDeploy;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\Server\ProxmoxConsoleRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Services\IncusBot\IncusBotInstallService;
use Convoy\Services\Pterodactyl\PterodactylInstallService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Enforces a strict terminal & console lock on any VPS that has an active 1-click app
 * installation (Pterodactyl or Incus Discord Bot) and kills all running Coterm, noVNC,
 * xTerm.js, tmate, and interactive guest TTY/SSH sessions on the spot.
 *
 * Applies to ALL users (including Root Admins) until the install completes or fails.
 */
class AppInstallTerminalLockService
{
    public const ACTIVE_STATUSES = ['pending', 'provisioning', 'installing'];

    public function __construct(
        private ProxmoxConsoleRepository    $consoleRepository,
        private ProxmoxGuestAgentRepository $guestAgentRepository,
    ) {
    }

    /**
     * Return active install lock metadata for a server, or null when terminal is unlocked.
     * Automatically expires stale (>15 min) deploys first so a hung install never deadlocks terminal.
     */
    public function getActiveLock(Server $server): ?array
    {
        try {
            if (Schema::hasTable('pterodactyl_deploys')) {
                app(PterodactylInstallService::class)->expireStaleDeploys(serverId: $server->id);

                $ptero = PterodactylDeploy::where('server_id', $server->id)
                    ->whereIn('status', self::ACTIVE_STATUSES)
                    ->latest('id')
                    ->first();

                if ($ptero) {
                    return [
                        'locked'    => true,
                        'app'       => 'pterodactyl',
                        'app_label' => 'Pterodactyl Panel + Wings',
                        'deploy_id' => (int) $ptero->id,
                        'status'    => (string) $ptero->status,
                        'message'   => 'Terminal access is locked while Pterodactyl Panel + Wings is installing. Access will unlock automatically once installation finishes and the setup script is removed.',
                    ];
                }
            }
        } catch (\Throwable $e) {
            Log::warning("AppInstallTerminalLockService: Pterodactyl lock check error for Server #{$server->id}: {$e->getMessage()}");
        }

        try {
            if (Schema::hasTable('incus_bot_deploys')) {
                app(IncusBotInstallService::class)->expireStaleDeploys(serverId: $server->id);

                $incus = IncusBotDeploy::where('server_id', $server->id)
                    ->whereIn('status', self::ACTIVE_STATUSES)
                    ->latest('id')
                    ->first();

                if ($incus) {
                    return [
                        'locked'    => true,
                        'app'       => 'incus_bot',
                        'app_label' => 'Incus Discord VPS Bot',
                        'deploy_id' => (int) $incus->id,
                        'status'    => (string) $incus->status,
                        'message'   => 'Terminal access is locked while Incus Discord VPS Bot is installing. Access will unlock automatically once installation finishes and the setup script is removed.',
                    ];
                }
            }
        } catch (\Throwable $e) {
            Log::warning("AppInstallTerminalLockService: Incus Bot lock check error for Server #{$server->id}: {$e->getMessage()}");
        }

        return null;
    }

    public function isLocked(Server $server): bool
    {
        return $this->getActiveLock($server) !== null;
    }

    /**
     * Abort with HTTP 423 Locked if the server currently has an active app installation.
     *
     * @throws HttpException
     */
    public function assertNotLocked(Server $server): void
    {
        $lock = $this->getActiveLock($server);
        if ($lock !== null) {
            throw new HttpException(423, $lock['message']);
        }
    }

    /**
     * Immediately terminate all running console and shell sessions for this VM:
     *   1. Flush panel tmate/sshx caches.
     *   2. Kill active Proxmox vncproxy & termproxy tasks (severs live Coterm/noVNC/xTerm.js).
     *   3. Via QEMU Guest Agent (when responsive), kill tmate and active guest PTY/TTY/SSH shells.
     *
     * Best-effort and non-fatal so a powered-off VM or temporarily unavailable QGA never blocks install start.
     */
    public function terminateActiveSessions(Server $server, bool $includeGuestKill = true): array
    {
        $result = [
            'proxmox_tasks_killed' => [],
            'guest_sessions_killed' => false,
        ];

        // 1. Clear panel tmate / sshx session caches
        Cache::forget("server_tmate_inprogress_{$server->vmid}");
        Cache::forget("server_tmate_ssh_{$server->vmid}");
        Cache::forget("server_sshx_url_{$server->vmid}");

        // 2. Kill running Proxmox vncproxy / termproxy tasks (instantly severs live Coterm sessions)
        try {
            $server->loadMissing('node');
            if ($server->node) {
                $killed = $this->consoleRepository->setServer($server)->terminateActiveConsoleTasks();
                $result['proxmox_tasks_killed'] = $killed;
                if (count($killed) > 0) {
                    Log::info("AppInstallTerminalLockService: Terminated " . count($killed) . " active Proxmox console task(s) for Server #{$server->id} (VM {$server->vmid}).");
                }
            }
        } catch (\Throwable $e) {
            Log::warning("AppInstallTerminalLockService: Failed terminating Proxmox console tasks for Server #{$server->id}: {$e->getMessage()}");
        }

        // 3. Kill running tmate & interactive guest TTY/PTY/SSH shells via QGA (does not affect systemd-run)
        if ($includeGuestKill) {
            try {
                $this->guestAgentRepository->setServer($server);
                if ($this->guestAgentRepository->ping()) {
                    $killCmd = "pkill -9 tmate >/dev/null 2>&1 || true; "
                        . "rm -f /tmp/tmate.sock /tmp/tmate.log; "
                        . "pkill -HUP -f 'sshd: .*@pts' >/dev/null 2>&1 || true; "
                        . "pkill -9 -f 'sshd: .*@pts' >/dev/null 2>&1 || true; "
                        . "for tty in /dev/pts/[0-9]* /dev/tty[1-6] /dev/ttyS0; do "
                        . "  [ -e \"\$tty\" ] && command -v fuser >/dev/null 2>&1 && fuser -k -KILL \"\$tty\" >/dev/null 2>&1 || true; "
                        . "done; "
                        . "pkill -HUP agetty >/dev/null 2>&1 || true; "
                        . "true";

                    $this->guestAgentRepository->exec($killCmd);
                    $result['guest_sessions_killed'] = true;
                }
            } catch (\Throwable $e) {
                Log::debug("AppInstallTerminalLockService: Guest session kill skipped for Server #{$server->id}: {$e->getMessage()}");
            }
        }

        return $result;
    }
}
