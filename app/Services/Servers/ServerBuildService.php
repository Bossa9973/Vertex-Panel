<?php

namespace Convoy\Services\Servers;

use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Exceptions\Repository\Proxmox\ProxmoxConnectionException;

/**
 * Class SnapshotService
 */
class ServerBuildService
{
    public function __construct(
        private ProxmoxConfigRepository $configRepository,
        private ProxmoxServerRepository $serverRepository,
    ) {
    }

    public function delete(Server $server)
    {
        $this->serverRepository->setServer($server)->delete();
    }

    public function build(Server $server, Template $template)
    {
        $this->serverRepository->setServer($server)->create($template);
    }

    public function isVmCreated(Server $server): bool
    {
        try {
            $config = collect($this->configRepository->setServer($server)->getConfig());

            $lock = $config->where('key', '=', 'lock')->first();

            if ($lock && !empty($lock['value'])) {
                return false; // VM is still being cloned on Proxmox (lock is set)
            }

            return true;
        } catch (ProxmoxConnectionException $e) {
            // Proxmox node may be temporarily busy during disk cloning or the config
            // is not yet ready on disk. Return false so WaitUntilVmIsCreatedJob retries.
            \Illuminate\Support\Facades\Log::debug("isVmCreated: checking VM {$server->vmid} (Server #{$server->id}) caught ProxmoxConnectionException, still waiting: " . $e->getMessage());
            return false;
        }
    }

    public function isVmDeleted(Server $server): bool
    {
        try {
            $this->configRepository->setServer($server)->getConfig();
            return false; // Config still exists, VM is not yet deleted
        } catch (ProxmoxConnectionException $e) {
            $msg = strtolower($e->getMessage());

            // Only consider deleted if Proxmox explicitly confirms the VM/config no longer exists.
            // A network connection failure (cURL error 7, timeout, 502/503) does NOT mean deleted.
            if (
                str_contains($msg, 'does not exist') ||
                str_contains($msg, 'not found') ||
                str_contains($msg, '404') ||
                str_contains($msg, 'no such')
            ) {
                return true;
            }

            // Connection or transient node error: Old VM might still be present.
            // Return false so WaitUntilVmIsDeletedJob continues waiting rather than
            // prematurely attempting to clone over an existing VM.
            \Illuminate\Support\Facades\Log::warning("isVmDeleted: Proxmox connection glitch while waiting for VM {$server->vmid} deletion: {$e->getMessage()}");
            return false;
        }
    }
}
