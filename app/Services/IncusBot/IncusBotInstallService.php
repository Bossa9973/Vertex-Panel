<?php

namespace Convoy\Services\IncusBot;

use Convoy\Enums\Server\State;
use Convoy\Jobs\IncusBot\InstallIncusBotOnServerJob;
use Convoy\Models\AppAdUnlock;
use Convoy\Models\IncusBotDeploy;
use Convoy\Models\Server;
use Convoy\Models\User;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Services\Apps\AppAdUnlockService;
use Convoy\Services\CloudInitTemplateService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpKernel\Exception\HttpException;

class IncusBotInstallService
{
    public const STALE_TIMEOUT_MINUTES = 35;

    private const EOL_CODENAMES = [
        'focal', 'bionic', 'xenial', 'trusty', 'buster', 'stretch', 'jessie',
    ];

    public function __construct(
        private ProxmoxServerRepository     $serverRepository,
        private ProxmoxConfigRepository     $configRepository,
        private ProxmoxGuestAgentRepository $guestAgentRepository,
        private CloudInitTemplateService    $templateService,
        private AppAdUnlockService          $adUnlockService,
    ) {
    }

    public function isAppInstallEnabled(): bool
    {
        $setting = DB::table('settings')->where('key', 'app_installation_enabled')->first();
        return $setting ? ($setting->value === 'true' || $setting->value === '1') : true;
    }

    public function expireStaleDeploys(?int $serverId = null, ?IncusBotDeploy $deploy = null): void
    {
        $timeoutMsg = 'Installation timed out after 35 minutes without receiving a completion webhook from the VM. Check /var/log/incus-bot-install.log on your VPS for details.';
        $cutoff = now()->subMinutes(self::STALE_TIMEOUT_MINUTES);

        if ($deploy !== null) {
            if (
                in_array($deploy->status, ['pending', 'provisioning', 'installing'], true)
                && $deploy->updated_at
                && $deploy->updated_at->lt($cutoff)
            ) {
                $updated = IncusBotDeploy::where('id', $deploy->id)
                    ->whereIn('status', ['pending', 'provisioning', 'installing'])
                    ->update([
                        'status' => 'failed',
                        'error'  => $timeoutMsg,
                    ]);
                if ($updated > 0) {
                    $deploy->refresh();
                }
            }
            return;
        }

        $query = IncusBotDeploy::whereIn('status', ['pending', 'provisioning', 'installing'])
            ->where('updated_at', '<', $cutoff);

        if ($serverId !== null) {
            $query->where('server_id', $serverId);
        }

        $query->update([
            'status' => 'failed',
            'error'  => $timeoutMsg,
        ]);
    }

    public function latestVisibleDeploy(Server $server): ?IncusBotDeploy
    {
        $this->expireStaleDeploys($server->id);

        return IncusBotDeploy::where('server_id', $server->id)
            ->where('status', '!=', 'removed')
            ->latest('id')
            ->first();
    }

    public function formatDeployResponse(?IncusBotDeploy $deploy): ?array
    {
        if ($deploy === null) {
            return null;
        }

        $data = [
            'id'              => $deploy->id,
            'status'          => $deploy->status,
            'guild_id'        => $deploy->guild_id,
            'install_vmguard' => (bool) $deploy->install_vmguard,
            'vmguard_mode'    => $deploy->vmguard_mode,
            'error'           => $deploy->error,
            'created_at'      => $deploy->created_at?->toIso8601String(),
            'updated_at'      => $deploy->updated_at?->toIso8601String(),
        ];

        if ($deploy->status === 'complete' && is_array($deploy->summary)) {
            $data['summary'] = $deploy->summary;
        }

        return $data;
    }

    public function preflight(Server $server): array
    {
        $vmState = 'unknown';
        $proxmoxAgentEnabled = false;
        $qgaResponsive = false;
        $osSupported = null;
        $osId = null;
        $osCodename = null;
        $osPrettyName = null;
        $incusInstalled = false;
        $kvmAvailable = null;
        $botAlreadyInstalled = false;
        $blockingReason = null;

        try {
            $stateData = $this->serverRepository->setServer($server)->getState();
            $vmState = match ($stateData->state) {
                State::RUNNING => 'running',
                State::STOPPED => 'stopped',
                default        => 'unknown',
            };
        } catch (\Throwable $e) {
            Log::warning("IncusBotInstallService::preflight getState failed for Server #{$server->id}: {$e->getMessage()}");
            return [
                'vm_state'              => 'unknown',
                'proxmox_agent_enabled' => false,
                'qga_responsive'        => false,
                'os_supported'          => null,
                'os_id'                 => null,
                'os_codename'           => null,
                'os_pretty_name'        => null,
                'incus_installed'       => false,
                'kvm_available'         => null,
                'bot_already_installed' => false,
                'can_install'           => false,
                'will_auto_start'       => false,
                'blocking_reason'       => 'Unable to query VM status from Proxmox hypervisor. Please try again shortly.',
            ];
        }

        try {
            $configRows = $this->configRepository->setServer($server)->getConfig();
            foreach ($configRows as $row) {
                if (($row['key'] ?? null) === 'agent') {
                    $val = strtolower(trim((string) ($row['value'] ?? '')));
                    $proxmoxAgentEnabled = $val === '1' || $val === 'true' || str_contains($val, 'enabled=1');
                    break;
                }
            }
        } catch (\Throwable) {
            // Non-fatal
        }

        if ($vmState === 'stopped') {
            return [
                'vm_state'              => 'stopped',
                'proxmox_agent_enabled' => $proxmoxAgentEnabled,
                'qga_responsive'        => false,
                'os_supported'          => null,
                'os_id'                 => null,
                'os_codename'           => null,
                'os_pretty_name'        => null,
                'incus_installed'       => false,
                'kvm_available'         => null,
                'bot_already_installed' => false,
                'can_install'           => true,
                'will_auto_start'       => true,
                'blocking_reason'       => null,
            ];
        }

        if ($vmState !== 'running') {
            return [
                'vm_state'              => $vmState,
                'proxmox_agent_enabled' => $proxmoxAgentEnabled,
                'qga_responsive'        => false,
                'os_supported'          => null,
                'os_id'                 => null,
                'os_codename'           => null,
                'os_pretty_name'        => null,
                'incus_installed'       => false,
                'kvm_available'         => null,
                'bot_already_installed' => false,
                'can_install'           => false,
                'will_auto_start'       => false,
                'blocking_reason'       => "VPS is currently in '{$vmState}' state. Please ensure it is running or stopped before installing.",
            ];
        }

        $qga = $this->guestAgentRepository->setServer($server);
        $qgaResponsive = $qga->ping();

        if (!$qgaResponsive) {
            $blockingReason = !$proxmoxAgentEnabled
                ? 'QEMU Guest Agent is disabled in Proxmox for this VPS. Stop and start the VPS (cold reboot), or stop it and let the installer auto-enable and start it.'
                : 'QEMU Guest Agent is not responding inside the guest OS. Run: apt update && apt install -y qemu-guest-agent && systemctl enable --now qemu-guest-agent';

            return [
                'vm_state'              => 'running',
                'proxmox_agent_enabled' => $proxmoxAgentEnabled,
                'qga_responsive'        => false,
                'os_supported'          => null,
                'os_id'                 => null,
                'os_codename'           => null,
                'os_pretty_name'        => null,
                'incus_installed'       => false,
                'kvm_available'         => null,
                'bot_already_installed' => false,
                'can_install'           => false,
                'will_auto_start'       => false,
                'blocking_reason'       => $blockingReason,
            ];
        }

        $probeCmd = implode(' ', [
            'if [ -f /etc/os-release ]; then . /etc/os-release;',
            'printf "OS_ID=%s\nOS_CODENAME=%s\nOS_PRETTY=%s\n" "${ID:-}" "${VERSION_CODENAME:-}" "${PRETTY_NAME:-}"; fi;',
            'command -v incus >/dev/null 2>&1 && echo "INCUS=1" || echo "INCUS=0";',
            '[ -e /dev/kvm ] && echo "KVM=1" || echo "KVM=0";',
            '[ -x /opt/vertex-incus-bot/vertex-incus-runner ] && echo "BOT=1" || echo "BOT=0"',
        ]);

        try {
            $res = $qga->execAndWait($probeCmd, 12);
            $stdout = (string) ($res['out-data'] ?? '');
            foreach (preg_split('/\r?\n/', $stdout) ?: [] as $line) {
                if (str_starts_with($line, 'OS_ID=')) {
                    $osId = strtolower(trim(substr($line, 6)));
                } elseif (str_starts_with($line, 'OS_CODENAME=')) {
                    $osCodename = strtolower(trim(substr($line, 12)));
                } elseif (str_starts_with($line, 'OS_PRETTY=')) {
                    $osPrettyName = trim(substr($line, 10));
                } elseif ($line === 'INCUS=1') {
                    $incusInstalled = true;
                } elseif ($line === 'KVM=1') {
                    $kvmAvailable = true;
                } elseif ($line === 'KVM=0') {
                    $kvmAvailable = false;
                } elseif ($line === 'BOT=1') {
                    $botAlreadyInstalled = true;
                }
            }
        } catch (\Throwable $e) {
            Log::warning("IncusBotInstallService::preflight probe failed for Server #{$server->id}: {$e->getMessage()}");
            return [
                'vm_state'              => 'running',
                'proxmox_agent_enabled' => $proxmoxAgentEnabled,
                'qga_responsive'        => true,
                'os_supported'          => null,
                'os_id'                 => null,
                'os_codename'           => null,
                'os_pretty_name'        => null,
                'incus_installed'       => false,
                'kvm_available'         => null,
                'bot_already_installed' => false,
                'can_install'           => false,
                'will_auto_start'       => false,
                'blocking_reason'       => 'QEMU Guest Agent responded to ping but failed to run OS probe. Please retry.',
            ];
        }

        $osSupported = $this->isSupportedOs($osId, $osCodename);
        if (!$osSupported) {
            $label = $osPrettyName ?: trim(($osId ?: 'unknown') . ($osCodename ? " ({$osCodename})" : ''));
            $blockingReason = "Unsupported OS '{$label}'. Incus Discord Bot requires Ubuntu 22.04+/24.04+ or Debian 12+.";
        }

        return [
            'vm_state'              => 'running',
            'proxmox_agent_enabled' => $proxmoxAgentEnabled,
            'qga_responsive'        => true,
            'os_supported'          => $osSupported,
            'os_id'                 => $osId,
            'os_codename'           => $osCodename,
            'os_pretty_name'        => $osPrettyName,
            'incus_installed'       => $incusInstalled,
            'kvm_available'         => $kvmAvailable,
            'bot_already_installed' => $botAlreadyInstalled,
            'can_install'           => $osSupported,
            'will_auto_start'       => false,
            'blocking_reason'       => $blockingReason,
        ];
    }

    public function isSupportedOs(?string $osId, ?string $osCodename): bool
    {
        $id = strtolower(trim((string) $osId));
        $codename = strtolower(trim((string) $osCodename));

        if (!in_array($id, ['ubuntu', 'debian'], true)) {
            return false;
        }

        if ($codename !== '' && in_array($codename, self::EOL_CODENAMES, true)) {
            return false;
        }

        return true;
    }

    public function generateFernetKey(): string
    {
        return strtr(base64_encode(random_bytes(32)), '+/', '-_');
    }

    public function buildInstallConfig(array $validated): array
    {
        $installVmguard = array_key_exists('install_vmguard', $validated)
            ? (bool) $validated['install_vmguard']
            : true;

        $vmguardMode = in_array($validated['vmguard_mode'] ?? '', ['ALERT_ONLY', 'TERMINATE_CONFIRMED'], true)
            ? (string) $validated['vmguard_mode']
            : 'ALERT_ONLY';

        return [
            'discord_token'           => trim((string) $validated['discord_token']),
            'guild_id'                => trim((string) $validated['guild_id']),
            'main_admin_id'           => trim((string) $validated['main_admin_id']),
            'admin_role_id'           => trim((string) $validated['admin_role_id']),
            'log_channel_id'          => trim((string) ($validated['log_channel_id'] ?? '')),
            'bot_secret_key'          => $this->generateFernetKey(),
            'free_uptime_seconds'     => (int) ($validated['free_uptime_seconds'] ?? 3600),
            'prefix_commands_enabled' => array_key_exists('prefix_commands_enabled', $validated)
                ? (bool) $validated['prefix_commands_enabled']
                : true,
            'command_prefix'          => trim((string) ($validated['command_prefix'] ?? '!')) ?: '!',
            'install_vmguard'         => $installVmguard,
            'vmguard_webhook_url'     => trim((string) ($validated['vmguard_webhook_url'] ?? '')),
            'vmguard_mode'            => $vmguardMode,
            // Hard security lock: never allocate host ports on main node
            'port_forwarding'         => false,
            'auto_forward_ssh'        => false,
            'tmate_enabled'           => true,
        ];
    }

    public function renderInstallScript(IncusBotDeploy $deploy): string
    {
        $config = $deploy->config ?? [];
        $baseUrl = rtrim((string) config('app.url'), '/');

        return $this->templateService->render('incus-bot-install.sh', [
            'DISCORD_TOKEN'           => (string) ($config['discord_token'] ?? ''),
            'GUILD_ID'                => (string) ($config['guild_id'] ?? $deploy->guild_id ?? ''),
            'MAIN_ADMIN_ID'           => (string) ($config['main_admin_id'] ?? ''),
            'ADMIN_ROLE_ID'           => (string) ($config['admin_role_id'] ?? ''),
            'LOG_CHANNEL_ID'          => (string) ($config['log_channel_id'] ?? ''),
            'BOT_SECRET_KEY'          => (string) ($config['bot_secret_key'] ?? $this->generateFernetKey()),
            'FREE_UPTIME_SECONDS'     => (string) ($config['free_uptime_seconds'] ?? 3600),
            'PREFIX_COMMANDS_ENABLED' => !empty($config['prefix_commands_enabled']) ? 'true' : 'false',
            'COMMAND_PREFIX'          => (string) ($config['command_prefix'] ?? '!'),
            'INSTALL_VMGUARD'         => !empty($config['install_vmguard']) ? '1' : '0',
            'VMGUARD_WEBHOOK_URL'     => (string) ($config['vmguard_webhook_url'] ?? ''),
            'VMGUARD_MODE'            => (string) ($config['vmguard_mode'] ?? 'ALERT_ONLY'),
            'DEPLOY_ID'               => (string) $deploy->id,
            'DEPLOY_SECRET'           => (string) $deploy->deploy_secret,
            'BUNDLE_URL'              => $baseUrl . '/api/deploy/incus-bot/bundle',
            'WEBHOOK_URL'             => $baseUrl . '/api/deploy/incus-bot/webhook',
        ]);
    }

    public function prevalidateTemplate(array $config, string $deploySecret): void
    {
        $bundlePath = resource_path('bundles/vertex-incus-bot.tar.gz');
        if (!file_exists($bundlePath)) {
            throw new HttpException(500, 'Encrypted Incus Bot bundle is missing on the panel server.');
        }

        $baseUrl = rtrim((string) config('app.url'), '/');
        $this->templateService->render('incus-bot-install.sh', [
            'DISCORD_TOKEN'           => (string) ($config['discord_token'] ?? ''),
            'GUILD_ID'                => (string) ($config['guild_id'] ?? ''),
            'MAIN_ADMIN_ID'           => (string) ($config['main_admin_id'] ?? ''),
            'ADMIN_ROLE_ID'           => (string) ($config['admin_role_id'] ?? ''),
            'LOG_CHANNEL_ID'          => (string) ($config['log_channel_id'] ?? ''),
            'BOT_SECRET_KEY'          => (string) ($config['bot_secret_key'] ?? ''),
            'FREE_UPTIME_SECONDS'     => (string) ($config['free_uptime_seconds'] ?? 3600),
            'PREFIX_COMMANDS_ENABLED' => !empty($config['prefix_commands_enabled']) ? 'true' : 'false',
            'COMMAND_PREFIX'          => (string) ($config['command_prefix'] ?? '!'),
            'INSTALL_VMGUARD'         => !empty($config['install_vmguard']) ? '1' : '0',
            'VMGUARD_WEBHOOK_URL'     => (string) ($config['vmguard_webhook_url'] ?? ''),
            'VMGUARD_MODE'            => (string) ($config['vmguard_mode'] ?? 'ALERT_ONLY'),
            'DEPLOY_ID'               => '0',
            'DEPLOY_SECRET'           => $deploySecret,
            'BUNDLE_URL'              => $baseUrl . '/api/deploy/incus-bot/bundle',
            'WEBHOOK_URL'             => $baseUrl . '/api/deploy/incus-bot/webhook',
        ]);
    }

    public function cleanupServerDeploys(
        Server $server,
        string $newStatus = 'removed',
        ?string $reason = null,
        ?int $exceptDeployId = null,
    ): void {
        $query = IncusBotDeploy::where('server_id', $server->id)
            ->where('status', '!=', 'removed');

        if ($exceptDeployId !== null) {
            $query->where('id', '!=', $exceptDeployId);
        }

        $updates = ['status' => $newStatus];
        if ($reason !== null) {
            $updates['error'] = $reason;
        }

        $query->update($updates);
    }

    public function startInstallForExistingServer(Server $server, User $user, array $validated): IncusBotDeploy
    {
        if (!$this->isAppInstallEnabled()) {
            throw new HttpException(403, 'Application auto-installation is currently disabled by the administrator.');
        }

        // Enforce 3-link Shrinkme ad unlock for free-tier non-admin servers
        $unlockStatus = $this->adUnlockService->getUnlockStatus($user, $server, AppAdUnlock::APP_INCUS_BOT);
        if (!$unlockStatus['unlocked']) {
            throw new HttpException(
                402,
                "Complete all {$unlockStatus['links_required']} sponsored links ({$unlockStatus['display']} completed) to unlock the Incus Discord Bot installer on this Free VPS."
            );
        }

        $lock = Cache::lock("incus_bot_server_install_{$server->id}", 20);
        if (!$lock->get()) {
            throw new HttpException(429, 'An Incus Bot installation request is already being processed for this VPS.');
        }

        try {
            $this->expireStaleDeploys($server->id);

            $activeDeploy = IncusBotDeploy::where('server_id', $server->id)
                ->whereIn('status', ['pending', 'provisioning', 'installing'])
                ->latest('id')
                ->first();

            if ($activeDeploy) {
                throw new HttpException(409, 'An Incus Bot installation is already in progress on this VPS.');
            }

            $existingComplete = IncusBotDeploy::where('server_id', $server->id)
                ->where('status', 'complete')
                ->latest('id')
                ->first();

            if ($existingComplete && empty($validated['confirm_reinstall'])) {
                throw new HttpException(422, 'Incus Bot is already installed on this VPS. Confirm reconfiguration/re-install to proceed.');
            }

            $preflight = $this->preflight($server);
            if (!$preflight['can_install']) {
                throw new HttpException(422, $preflight['blocking_reason'] ?: 'VPS pre-flight check failed.');
            }

            $deploySecret = bin2hex(random_bytes(32));
            $config = $this->buildInstallConfig($validated);

            try {
                $this->prevalidateTemplate($config, $deploySecret);
            } catch (HttpException $e) {
                throw $e;
            } catch (\Throwable $e) {
                throw new HttpException(422, 'Incus Bot install template validation failed: ' . $e->getMessage());
            }

            $deploy = IncusBotDeploy::create([
                'user_id'         => $user->id,
                'server_id'       => $server->id,
                'vmid'            => $server->vmid,
                'status'          => 'pending',
                'deploy_secret'   => $deploySecret,
                'config'          => $config,
                'guild_id'        => $config['guild_id'],
                'install_vmguard' => $config['install_vmguard'],
                'vmguard_mode'    => $config['vmguard_mode'],
            ]);

            $this->cleanupServerDeploys($server, 'removed', null, $deploy->id);

            // Immediately sever any running Coterm, noVNC, xTerm.js, tmate, or guest TTY sessions
            app(\Convoy\Services\Apps\AppInstallTerminalLockService::class)->terminateActiveSessions($server);

            InstallIncusBotOnServerJob::dispatch(
                $server->id,
                $deploy->id,
                (bool) $preflight['will_auto_start']
            );

            return $deploy;
        } finally {
            $lock->release();
        }
    }
}
