<?php

namespace Convoy\Services\Servers;

use Convoy\Data\Server\Proxmox\Config\DiskData;
use Convoy\Enums\Server\DiskInterface;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\ProxmoxNodeRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxDiskRepository;
use Convoy\Services\CloudInitTemplateService;
use Convoy\Services\VertexTunnelService;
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
        private VertexTunnelService      $tunnelService,
        private CloudInitTemplateService $templateService,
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

        /* Inject cloud-init user-data snippet so qemu-guest-agent, vertex-tunnel,
           and any linked Pterodactyl auto-installer run on first boot. */
        $this->applyCloudInitSnippet($server, $accountPassword);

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
     * Uploads a cloud-init user-data YAML snippet to Proxmox local storage and
     * sets `cicustom` on the VM config to reference it.
     *
     * On first boot cloud-init will:
     *   1. Install qemu-guest-agent and tmate
     *   2. Enable and start qemu-guest-agent via systemd
     *
     * The snippet is named vertex-cloudinit-{vmid}.yaml so it's unique per VM
     * and EnsureGuestAgentJob can clean it up after the agent is confirmed running.
     */
    private function applyCloudInitSnippet(Server $server, ?string $accountPassword = null): void
    {
        $userFile = "vertex-cloudinit-{$server->vmid}.yaml";
        $metaFile = "vertex-meta-{$server->vmid}.yaml";

        $pteroDeploy = PterodactylDeploy::where('server_id', $server->id)
            ->whereIn('status', ['pending', 'provisioning'])
            ->latest('id')
            ->first();

        try {
            $this->nodeRepository->setNode($server->node);

            // 1. Provision the sish reverse-tunnel keypair and register the pubkey.
            //    Returns the PEM private key string. Also sets tunnel_token on the server.
            $privateKey = $this->tunnelService->provision($server);

            // 2. Get base cloud-init data as a PHP array (installs qemu-guest-agent
            //    and preserves root password without using Proxmox's masked value).
            $userArray = $this->cloudinitService->generateCloudInitUserDataArray($server, $accountPassword);

            $userArray['write_files'] = array_merge(
                $userArray['write_files'] ?? [],
                [
                    [
                        'path'        => '/etc/vertex/vm_key',
                        'permissions' => '0600',
                        'owner'       => 'root:root',
                        'encoding'    => 'text',
                        'content'     => trim($privateKey) . "\n",
                    ],
                ]
            );
            $userArray['runcmd'] = array_merge(
                $userArray['runcmd'] ?? [],
                [
                    'mkdir -p /etc/vertex',
                    'chmod 600 /etc/vertex/vm_key || true',
                    'systemctl daemon-reload || true',
                    'systemctl enable vertex-tunnel.service || true',
                    'systemctl restart vertex-tunnel.service || true',
                ]
            );

            // 3. If this VM has a linked Pterodactyl deploy, merge its install script
            //    into the SAME cloud-init snippet so there is zero cicustom race.
            if ($pteroDeploy) {
                $config = $pteroDeploy->config ?? [];
                $installScript = $this->templateService->render('pterodactyl-install.sh', [
                    'PANEL_FQDN'       => $config['panel_fqdn'] ?? $pteroDeploy->panel_fqdn,
                    'WINGS_FQDN'       => $config['wings_fqdn'] ?? $pteroDeploy->wings_fqdn,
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
                    'DEPLOY_ID'        => (string) $pteroDeploy->id,
                    'DEPLOY_SECRET'    => $pteroDeploy->deploy_secret,
                    'WEBHOOK_URL'      => rtrim((string) config('app.url'), '/') . '/api/deploy/pterodactyl/webhook',
                ]);

                $userArray['write_files'][] = [
                    'path'        => '/root/ptero-install.sh',
                    'permissions' => '0700',
                    'owner'       => 'root:root',
                    'content'     => $installScript,
                ];
                $userArray['runcmd'][] = 'bash /root/ptero-install.sh >> /var/log/ptero-install.log 2>&1';
            }

            $userYaml = $this->cloudinitService->dumpCloudInitArray($userArray);

            // 4. Upload the merged user-data snippet and capture actual storage
            $userStorage = $this->nodeRepository->uploadSnippet($userFile, $userYaml);

            // 5. Upload meta-data snippet with unique instance-id
            $metaYaml    = $this->cloudinitService->generateCloudInitMetaDataConfig($server);
            $metaStorage = $this->nodeRepository->uploadSnippet($metaFile, $metaYaml);

            // 6. Point the VM's cloud-init at the snippets and enable the guest agent
            $this->allocationRepository->setServer($server)->update([
                'agent'    => 1,
                'cicustom' => "meta={$metaStorage}:snippets/{$metaFile},user={$userStorage}:snippets/{$userFile}",
            ]);

            // 7. Regenerate the Proxmox cloud-init drive so cloned VMs pick up cicustom
            try {
                $this->nodeRepository->regenerateCloudInit($server->node->cluster, $server->vmid);
            } catch (\Throwable $regenEx) {
                if ($pteroDeploy) {
                    Log::error("regenerateCloudInit failed for Pterodactyl VM {$server->vmid} (deploy #{$pteroDeploy->id}): {$regenEx->getMessage()}");
                } else {
                    Log::warning("regenerateCloudInit warning for VM {$server->vmid}: {$regenEx->getMessage()}");
                }
            }

            if ($pteroDeploy) {
                $pteroDeploy->update([
                    'status' => 'installing',
                    'vmid'   => $server->vmid,
                ]);
            }

            Log::info("Cloud-init snippets (with tunnel key" . ($pteroDeploy ? " + Pterodactyl deploy #{$pteroDeploy->id}" : '') . ") uploaded for VM {$server->vmid}");
        } catch (\Throwable $e) {
            if ($pteroDeploy) {
                $pteroDeploy->update([
                    'status' => 'failed',
                    'error'  => "Cloud-init provisioning failed: {$e->getMessage()}",
                ]);
            }

            // Non-fatal for standard VMs: log and continue. EnsureGuestAgentJob will still wait for
            // the agent; the tunnel will simply not be available until the next rebuild.
            Log::warning(
                "Failed to upload cloud-init snippet for VM {$server->vmid}: {$e->getMessage()}. " .
                "Ensure Proxmox 'local' storage has snippets content type enabled and the API token has Datastore.AllocateTemplate permission.",
            );
        }
    }
}
