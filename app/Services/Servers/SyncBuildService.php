<?php

namespace Convoy\Services\Servers;

use Convoy\Data\Server\Proxmox\Config\DiskData;
use Convoy\Enums\Server\DiskInterface;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\ProxmoxNodeRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxDiskRepository;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Log;

readonly class SyncBuildService
{
    public function __construct(
        private AllocationService        $allocationService,
        private CloudinitService         $cloudinitService,
        private NetworkService           $networkService,
        private ServerDetailService      $detailService,
        private ProxmoxConfigRepository  $allocationRepository,
        private ProxmoxDiskRepository    $diskRepository,
        private ProxmoxNodeRepository    $nodeRepository,
    )
    {
    }

    public function handle(Server $server, ?string $accountPassword = null): void
    {
        $this->allocationRepository->setServer($server);

        $eloquentDetails = $this->detailService->getByEloquent($server);
        $disks = $this->allocationService->getDisks($server);
        $bootOrder = $this->allocationService->getBootOrder($server);

        $this->allocationService->syncSettings($server);

        /* Sync metadata */
        $this->cloudinitService->updateHostname($server, $eloquentDetails->hostname);

        /* Sync network configuration */
        $this->networkService->syncSettings($server);

        /* Enable QEMU Guest Agent and regenerate the native cloud-init drive via
           Proxmox REST API (zero SSH / zero storage snippets). Post-boot tunnel key
           injection and Pterodactyl installation are executed via BootstrapVmViaAgentJob. */
        $this->prepareGuestAgentAndCloudInit($server);

        // find a disk that has a corresponding disk in the deployment
        $disksArray = collect($disks->toArray())->pluck('interface')->all();
        $bootOrder = array_filter(
            collect($bootOrder->filter(fn (DiskData $disk) => !$disk->is_media)->toArray())->pluck(
                'interface',
            )->toArray(), fn ($disk) => in_array($disk, $disksArray),
        );

        if (count($bootOrder) > 0) {
            $firstInterface = Arr::first($bootOrder);
            $diskInterface = $firstInterface instanceof DiskInterface
                ? $firstInterface
                : DiskInterface::tryFrom(is_string($firstInterface) ? $firstInterface : '');

            /** @var DiskData|null $disk */
            $disk = $diskInterface ? $disks->where('interface', '=', $diskInterface)->first() : null;

            if ($disk) {
                $diff = $server->disk - $disk->size;

                if ($diff > 0) {
                    $this->diskRepository->setServer($server)->resizeDisk(
                        $disk->interface, $server->disk,
                    );
                }
            }
        }
    }

    /**
     * Ensures QEMU Guest Agent is enabled on the VM config and regenerates Proxmox's
     * built-in cloud-init ISO so cloned VMs pick up ciuser/cipassword, hostname, and
     * ipconfig0 cleanly on first boot — 100% via Proxmox REST API without SSH or snippets.
     */
    private function prepareGuestAgentAndCloudInit(Server $server): void
    {
        try {
            $this->allocationRepository->setServer($server)->update([
                'agent' => 1,
            ]);

            $this->nodeRepository
                ->setNode($server->node)
                ->regenerateCloudInit($server->node->cluster, $server->vmid);

            Log::info("SyncBuildService: Enabled QEMU Guest Agent and regenerated native cloud-init drive for VM {$server->vmid}.");
        } catch (\Throwable $e) {
            Log::warning("SyncBuildService: Non-fatal warning preparing guest agent / cloud-init for VM {$server->vmid}: {$e->getMessage()}");
        }
    }
}
