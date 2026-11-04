<?php

namespace Convoy\Services\Servers;

use Convoy\Models\Address;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Models\User;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ServerDirectRedeployService
{
    public function __construct(
        private ServerCreationService $creationService,
    ) {
    }

    /**
     * Directly redeploy a VM from an inaccessible/dead source node to a healthy target node.
     * Deletes the old database record immediately without attempting Proxmox API deletion on the dead node,
     * then provisions a fresh VM on the target node preserving or extending expiration dates.
     */
    public function handle(
        Server $oldServer,
        Node $targetNode,
        string $adminDiscordId,
        string $userDiscordId,
        string $mode = 'standard',
        int $extraDays = 0
    ): array {
        @set_time_limit(240);

        $user = $oldServer->user;
        if (!$user) {
            throw new \RuntimeException("Server #{$oldServer->id} has no valid owner.");
        }

        $sourceNode = $oldServer->node?->loadMissing('location');
        $targetNode = $targetNode->loadMissing('location');

        // 1. Capture original server specifications and metadata
        $oldId        = $oldServer->id;
        $oldVmid      = $oldServer->vmid;
        $oldName      = $oldServer->name;
        $oldHostname  = $oldServer->hostname;
        $oldDesc      = $oldServer->description;
        $planTier     = $oldServer->plan_tier ?? 'free';
        $cpuCores     = (float) $oldServer->cpu;
        $memoryBytes  = (int) $oldServer->memory;
        $diskBytes    = (int) $oldServer->disk;
        $snapshotLim  = (int) ($oldServer->snapshot_limit ?? 0);
        $backupLim    = $oldServer->backup_limit;
        $bandwidthLim = $oldServer->bandwidth_limit;

        $oldIpRecord = $oldServer->addresses()->first();
        $oldIp       = $oldIpRecord ? $oldIpRecord->address : ($sourceNode?->fqdn ?? 'N/A');

        // Calculate new expiration dates
        $originalExpiresAt = $oldServer->expires_at
            ? ($oldServer->expires_at instanceof Carbon ? $oldServer->expires_at : Carbon::parse($oldServer->expires_at))
            : Carbon::now()->addDays(30);

        if ($mode === 'extended' && $extraDays > 0) {
            if ($originalExpiresAt->isPast()) {
                $newExpiresAt = Carbon::now()->addDays($extraDays);
            } else {
                $newExpiresAt = $originalExpiresAt->copy()->addDays($extraDays);
            }
        } else {
            $newExpiresAt = $originalExpiresAt->copy();
        }

        // Calculate Shrinkme activity expiration
        $newActivityExpiresAt = null;
        if ($planTier === 'free') {
            if ($mode === 'extended') {
                $newActivityExpiresAt = Carbon::now()->addHours(72)->addDays(max(0, $extraDays));
            } else {
                if ($oldServer->activity_expires_at) {
                    $oldAct = $oldServer->activity_expires_at instanceof Carbon
                        ? $oldServer->activity_expires_at
                        : Carbon::parse($oldServer->activity_expires_at);
                    $newActivityExpiresAt = $oldAct->isPast() ? Carbon::now()->addHours(72) : $oldAct;
                } else {
                    $newActivityExpiresAt = Carbon::now()->addHours(72);
                }
            }
        }

        // Resolve OS template UUID on the target node before deleting the old server
        $templateUuid = $this->resolveTemplateUuid($oldServer, $targetNode);

        // 2. Select IP address on target node
        $freeAddress = Address::whereNull('server_id')
            ->whereIn('address_pool_id', function ($q) use ($targetNode) {
                $q->select('address_pool_id')
                  ->from('address_pool_to_node')
                  ->where('node_id', $targetNode->id);
            })
            ->first();

        $assignedAddressIds = $freeAddress ? [$freeAddress->id] : [];

        // 3. Immediately create a safety archive snapshot before provisioning
        try {
            if (class_exists(\Convoy\Models\ServerDeletionArchive::class)) {
                \Convoy\Models\ServerDeletionArchive::archiveServer($oldServer, $adminDiscordId, 'redeploy_snapshot');
            }
        } catch (\Throwable $archEx) {
            Log::warning("Direct redeploy archive snapshot warning for server #{$oldId}: " . $archEx->getMessage());
        }

        // 4. Provision fresh VM on target node
        $newPassword = Str::random(16);

        $serverData = [
            'node_id'              => $targetNode->id,
            'user_id'              => $user->id,
            'name'                 => $oldName,
            'hostname'             => $oldHostname ?: 'vps-' . Str::lower(Str::random(6)),
            'vmid'                 => null,
            'limits'               => [
                'cpu'         => (int) $cpuCores,
                'memory'      => $memoryBytes,
                'disk'        => $diskBytes,
                'snapshots'   => $snapshotLim,
                'backups'     => $backupLim,
                'bandwidth'   => $bandwidthLim,
                'address_ids' => $assignedAddressIds,
            ],
            'account_password'     => $newPassword,
            'should_create_server' => true,
            'template_uuid'        => $templateUuid,
            'start_on_completion'  => true,
            'plan_tier'            => 'paid', // Bypasses initial quota collision during build
        ];

        try {
            /** @var Server $newServer */
            $newServer = $this->creationService->handle($serverData);

            // Detach old allocations and remove old server only AFTER new server is confirmed created
            try {
                $oldServer->addresses()->update(['server_id' => null]);
                $oldServer->delete();
            } catch (\Throwable $delEx) {
                Log::warning("Direct redeploy old server DB delete warning for server #{$oldId}: " . $delEx->getMessage());
            }

            // Apply calculated expiry and tier
            $newServer->expires_at  = $newExpiresAt;
            $newServer->plan_tier   = $planTier;
            $newServer->description = $oldDesc ?: "Redeployed VPS to {$targetNode->name}";

            if ($planTier === 'free') {
                $newServer->activity_expires_at          = $newActivityExpiresAt;
                $newServer->suspended_at                 = null;
                $newServer->deletion_deadline_at         = null;
                $newServer->reactivation_codes_completed = 0;
            }

            $newServer->save();

            // Verify and build the VM on the target hypervisor
            try {
                $buildService = app(\Convoy\Services\Servers\ServerBuildService::class);
                $targetTemplate = Template::where('uuid', $templateUuid)->first();

                // Wait up to 30s to see if queue worker started or finished creation
                $created = false;
                $start = time();
                while ((time() - $start) < 30) {
                    if ($buildService->isVmCreated($newServer)) {
                        $created = true;
                        break;
                    }
                    sleep(2);
                }

                // If not created yet via background queue, trigger clone directly
                if (!$created && $targetTemplate) {
                    try {
                        $buildService->build($newServer, $targetTemplate);
                        $start2 = time();
                        while ((time() - $start2) < 45) {
                            if ($buildService->isVmCreated($newServer)) {
                                $created = true;
                                break;
                            }
                            sleep(2);
                        }
                    } catch (\Throwable $directBuildEx) {
                        Log::warning("Direct build attempt note: " . $directBuildEx->getMessage());
                    }
                }

                if ($created) {
                    // Sync network, memory, and disks
                    try {
                        app(\Convoy\Services\Servers\SyncBuildService::class)->handle($newServer);
                    } catch (\Throwable $syncEx) {
                        Log::warning("SyncBuildService warning for redeployed server #{$newServer->id}: " . $syncEx->getMessage());
                    }

                    // Apply root password
                    try {
                        app(\Convoy\Services\Servers\ServerAuthService::class)->updatePassword($newServer, $newPassword);
                    } catch (\Throwable $pwEx) {
                        Log::warning("ServerAuthService warning for redeployed server #{$newServer->id}: " . $pwEx->getMessage());
                    }

                    // Start the new VM on Proxmox
                    try {
                        app(ProxmoxPowerRepository::class)
                            ->setServer($newServer)
                            ->send(\Convoy\Enums\Server\PowerAction::START);
                    } catch (\Throwable $pwrEx) {
                        Log::warning("Power start warning for redeployed server #{$newServer->id}: " . $pwrEx->getMessage());
                    }

                    $newServer->update(['status' => null]);
                }
            } catch (\Throwable $buildPipelineEx) {
                Log::warning("Proxmox build pipeline completed with warning: " . $buildPipelineEx->getMessage());
            }
        } catch (\Throwable $createEx) {
            Log::error("Direct redeploy VM creation failed on target node {$targetNode->name}: " . $createEx->getMessage());
            throw new \RuntimeException("Failed to provision new VM on target node: " . $createEx->getMessage(), 0, $createEx);
        }

        $newIpRecord = $newServer->addresses()->first();
        $newIp       = $newIpRecord ? $newIpRecord->address : $targetNode->fqdn;

        // Log audit event
        try {
            \Convoy\Facades\Activity::event('server:direct-redeploy')
                ->actor($user)
                ->subject($newServer)
                ->description("Directly redeployed VPS '{$newServer->name}' from {$sourceNode?->name} to {$targetNode->name} ({$newIp}) with mode '{$mode}'")
                ->property([
                    'old_server_id'     => $oldId,
                    'old_vmid'          => $oldVmid,
                    'new_server_id'     => $newServer->id,
                    'new_vmid'          => $newServer->vmid,
                    'source_node'       => $sourceNode?->name ?? 'Unknown Node',
                    'target_node'       => $targetNode->name,
                    'old_ip'            => $oldIp,
                    'new_ip'            => $newIp,
                    'mode'              => $mode,
                    'extra_days'        => $extraDays,
                    'new_expires_at'    => $newServer->expires_at?->toIso8601String(),
                    'admin_discord_id'  => $adminDiscordId,
                    'user_discord_id'   => $userDiscordId,
                ])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return [
            'ok'               => true,
            'old_server_id'    => $oldId,
            'old_vmid'         => $oldVmid,
            'new_server_id'    => $newServer->id,
            'new_vmid'         => $newServer->vmid,
            'server_name'      => $newServer->name,
            'source_node_name' => $sourceNode?->name ?? 'Previous Node',
            'source_location'  => $sourceNode?->location?->name ?? ($sourceNode?->name ?? 'Previous Location'),
            'target_node_name' => $targetNode->name,
            'target_location'  => $targetNode->location?->name ?? $targetNode->name,
            'old_ip'           => $oldIp,
            'new_ip'           => $newIp,
            'new_password'     => $newPassword,
            'expires_at'       => $newServer->expires_at?->toIso8601String() ?? 'No Expiry',
            'activity_expires' => $newServer->activity_expires_at?->toIso8601String(),
            'plan_tier'        => $planTier,
            'mode'             => $mode,
            'extra_days'       => $extraDays,
        ];
    }

    /**
     * Resolves an equivalent OS template UUID on the target node.
     */
    private function resolveTemplateUuid(Server $oldServer, Node $targetNode): string
    {
        $targetTemplates = Template::whereHas('group', function ($q) use ($targetNode) {
            $q->where('node_id', $targetNode->id);
        })->get();

        if ($targetTemplates->isEmpty()) {
            throw new \RuntimeException("No VM OS templates configured on destination node '{$targetNode->name}'. Please configure a template on this node before redeploying.");
        }

        $keywords = ['ubuntu', 'debian', 'almalinux', 'rocky', 'centos', 'alpine', 'windows', 'arch'];
        $oldSearchString = strtolower($oldServer->name . ' ' . $oldServer->hostname . ' ' . $oldServer->description);

        foreach ($keywords as $keyword) {
            if (str_contains($oldSearchString, $keyword)) {
                $matched = $targetTemplates->first(function ($tmpl) use ($keyword) {
                    return str_contains(strtolower($tmpl->name), $keyword);
                });
                if ($matched) {
                    return $matched->uuid;
                }
            }
        }

        return $targetTemplates->first()->uuid;
    }
}
