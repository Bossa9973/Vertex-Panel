<?php

namespace Convoy\Services\Servers;

use Convoy\Data\Server\Proxmox\ServerStateData;
use Convoy\Models\Address;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\ServerDeletionArchive;
use Convoy\Models\User;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Services\OwnerAlertService;
use Illuminate\Support\Arr;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ServerAdoptionService
{
    public function __construct(
        private ServerCreationService   $creationService,
        private ProxmoxServerRepository $serverRepo,
        private ProxmoxConfigRepository $configRepo,
        private NodeIpAllocationService $ipAllocationService,
    ) {
    }

    /**
     * Search deletion archives by name, slug, hostname, vmid, or user info.
     */
    public function searchArchives(string $query, int $limit = 25): array
    {
        $query = trim($query);
        if ($query === '') {
            $archives = ServerDeletionArchive::with(['user', 'node'])
                ->orderBy('id', 'desc')
                ->take($limit)
                ->get();
        } else {
            $userIds = User::where('name', 'like', "%{$query}%")
                ->orWhere('email', 'like', "%{$query}%")
                ->orWhere('discord_id', $query)
                ->pluck('id')
                ->toArray();

            $archives = ServerDeletionArchive::with(['user', 'node'])
                ->where(function ($q) use ($query, $userIds) {
                    $q->where('name', 'like', "%{$query}%")
                        ->orWhere('hostname', 'like', "%{$query}%")
                        ->orWhere('discord_id', $query)
                        ->orWhere('deletion_method', 'like', "%{$query}%");

                    if (is_numeric($query)) {
                        $q->orWhere('vmid', (int) $query)
                          ->orWhere('server_id', (int) $query)
                          ->orWhere('user_id', (int) $query);
                    }

                    if (!empty($userIds)) {
                        $q->orWhereIn('user_id', $userIds);
                    }
                })
                ->orderBy('id', 'desc')
                ->take($limit)
                ->get();
        }

        return $archives->map(function (ServerDeletionArchive $arch) {
            $memMb = $arch->memory_bytes > 100000 ? (int) round($arch->memory_bytes / (1024 * 1024)) : (int) $arch->memory_bytes;
            $diskGb = $arch->disk_bytes > 100000 ? (int) round($arch->disk_bytes / (1024 * 1024 * 1024)) : (int) $arch->disk_bytes;

            $isActiveInPanel = false;
            if ($arch->node_id && $arch->vmid) {
                $isActiveInPanel = Server::where('node_id', $arch->node_id)->where('vmid', $arch->vmid)->exists();
            }

            return [
                'id'                 => $arch->id,
                'server_id'          => $arch->server_id,
                'name'               => $arch->name,
                'hostname'           => $arch->hostname,
                'vmid'               => $arch->vmid,
                'node_id'            => $arch->node_id,
                'node_name'          => $arch->node?->name ?? $arch->node_name ?? ("Node #" . $arch->node_id),
                'user_id'            => $arch->user_id,
                'user_name'          => $arch->user?->name,
                'user_email'         => $arch->user?->email,
                'discord_id'         => $arch->discord_id ?? $arch->user?->discord_id,
                'plan_name'          => $arch->plan_name ?? 'VPS',
                'plan_tier'          => $arch->plan_tier ?? 'free',
                'cpu'                => (float) $arch->cpu,
                'memory_mb'          => $memMb,
                'disk_gb'            => $diskGb,
                'deleted_at'         => $arch->deleted_at?->toIso8601String(),
                'expires_at'         => $arch->expires_at?->toIso8601String(),
                'deletion_method'    => $arch->deletion_method ?? 'deleted',
                'is_active_in_panel' => $isActiveInPanel,
            ];
        })->values()->all();
    }

    /**
     * Inspect an existing Proxmox VM live, check for conflicts, and evaluate target user quota.
     */
    public function inspectVm(
        int $nodeId,
        int $vmid,
        ?int $targetUserId = null,
        ?string $targetDiscordId = null
    ): array {
        $node = Node::findOrFail($nodeId);

        // 1. Check if VM is already active in panel database
        $existingServer = Server::where('node_id', $node->id)->where('vmid', $vmid)->first();
        if ($existingServer) {
            return [
                'ok'                => false,
                'error'             => "VM #{$vmid} is already actively registered in the panel as Server #{$existingServer->id} ('{$existingServer->name}').",
                'already_active'    => true,
                'active_server_id'  => $existingServer->id,
                'active_server_name'=> $existingServer->name,
            ];
        }

        // 2. Query Proxmox VE for live state and configuration
        $tempServer = new Server(['vmid' => $vmid, 'node_id' => $node->id]);
        $tempServer->setRelation('node', $node);

        $this->serverRepo->setServer($tempServer);
        $this->configRepo->setServer($tempServer);

        try {
            /** @var ServerStateData $state */
            $state = $this->serverRepo->getState();
            $powerStatus = $state->status ?? 'unknown';
        } catch (\Throwable $e) {
            return [
                'ok'    => false,
                'error' => "Could not reach Proxmox or VM #{$vmid} does not exist on hypervisor '{$node->name}': " . $e->getMessage(),
                'pve_not_found' => true,
            ];
        }

        try {
            $configItems = $this->configRepo->getConfig();
            $configMap = [];
            foreach ($configItems as $item) {
                if (isset($item['key'])) {
                    $configMap[$item['key']] = $item['value'] ?? null;
                }
            }
        } catch (\Throwable $e) {
            $configMap = [];
        }

        // 3. Extract hardware specifications
        $cores = (int) ($configMap['cores'] ?? 1);
        $sockets = (int) ($configMap['sockets'] ?? 1);
        $totalCores = max(1, $cores * $sockets);

        $memoryMb = (int) ($configMap['memory'] ?? 1024);
        $memoryBytes = $memoryMb * 1024 * 1024;

        // Parse disk size from drives (scsi0, virtio0, sata0, ide0)
        $diskBytes = 21474836480; // 20 GB default
        $diskGb = 20;
        foreach (['scsi0', 'virtio0', 'sata0', 'ide0'] as $driveKey) {
            if (!empty($configMap[$driveKey])) {
                $val = (string) $configMap[$driveKey];
                if (preg_match('/size=([0-9.]+)([KMGT]?)/i', $val, $matches)) {
                    $num = (float) $matches[1];
                    $unit = strtoupper($matches[2] ?? 'G');
                    $multiplier = match ($unit) {
                        'K' => 1024,
                        'M' => 1024 * 1024,
                        'G' => 1024 * 1024 * 1024,
                        'T' => 1024 * 1024 * 1024 * 1024,
                        default => 1024 * 1024 * 1024,
                    };
                    $diskBytes = (int) round($num * $multiplier);
                    $diskGb = (int) round($diskBytes / (1024 * 1024 * 1024));
                    break;
                }
            }
        }

        $proxmoxVmName = $configMap['name'] ?? ("vm-" . $vmid);

        // 4. Check for archive match
        $archive = ServerDeletionArchive::where('node_id', $node->id)
            ->where('vmid', $vmid)
            ->orderBy('id', 'desc')
            ->first();

        if (!$archive && !empty($configMap['name'])) {
            $archive = ServerDeletionArchive::where('node_id', $node->id)
                ->where('name', $configMap['name'])
                ->orderBy('id', 'desc')
                ->first();
        }

        // 5. Target User Resolution
        $user = null;
        if ($targetUserId) {
            $user = User::find($targetUserId);
        } elseif ($targetDiscordId) {
            $user = User::where('discord_id', trim($targetDiscordId))->first();
        } elseif ($archive) {
            if ($archive->user_id) {
                $user = User::find($archive->user_id);
            }
            if (!$user && $archive->discord_id) {
                $user = User::where('discord_id', $archive->discord_id)->first();
            }
        }

        // 6. Quota evaluation for Target User
        $quotaExceeded = false;
        $quotaWarning = null;
        $planTier = $archive?->plan_tier ?? 'free';

        if ($user && !$user->root_admin && $planTier !== 'paid') {
            $currentFreeServers = Server::where('user_id', $user->id)
                ->where(function ($q) {
                    $q->where('plan_tier', '!=', 'paid')->orWhereNull('plan_tier');
                })
                ->get();

            $currentCores = (float) $currentFreeServers->sum(fn($s) => (float) $s->cpu);
            $currentRamBytes = (int) $currentFreeServers->sum(fn($s) => $s->memory > 100000 ? (int) $s->memory : (int) $s->memory * 1024 * 1024);
            $currentDiskBytes = (int) $currentFreeServers->sum(fn($s) => $s->disk > 100000 ? (int) $s->disk : (int) $s->disk * 1024 * 1024 * 1024);

            $maxCores = 16.0;
            $maxRamBytes = 96 * 1024 * 1024 * 1024;
            $maxDiskBytes = 800 * 1024 * 1024 * 1024;

            $projectedCores = $currentCores + $totalCores;
            $projectedRam = $currentRamBytes + $memoryBytes;
            $projectedDisk = $currentDiskBytes + $diskBytes;

            $warnings = [];
            if ($projectedCores > $maxCores) {
                $warnings[] = "CPU: {$projectedCores}/{$maxCores} cores";
            }
            if ($projectedRam > $maxRamBytes) {
                $projGb = round($projectedRam / (1024 * 1024 * 1024), 1);
                $warnings[] = "RAM: {$projGb}/96 GB";
            }
            if ($projectedDisk > $maxDiskBytes) {
                $projGb = round($projectedDisk / (1024 * 1024 * 1024), 1);
                $warnings[] = "Storage: {$projGb}/800 GB";
            }

            if (!empty($warnings)) {
                $quotaExceeded = true;
                $quotaWarning = "Target user exceeds free resource limits (" . implode(', ', $warnings) . "). CEO override required.";
            }
        }

        // 7. Check IP availability (supports dual-stack)
        $previousIp = null;
        $previousIpAvailable = false;
        $previousAddressIds = [];
        if ($archive) {
            $rawProps = $archive->raw_properties ?? [];
            if (!empty($rawProps['limits']['address_ids'])) {
                $prevAddrs = Address::whereIn('id', (array) $rawProps['limits']['address_ids'])->get();
                foreach ($prevAddrs as $prevAddr) {
                    if ($previousIp === null) {
                        $previousIp = $prevAddr->address;
                        $previousIpAvailable = is_null($prevAddr->server_id);
                    }
                    if (is_null($prevAddr->server_id)) {
                        $previousAddressIds[] = (int) $prevAddr->id;
                    }
                }
            }
        }

        // Available free IPs on the node by family
        $freeCounts = $node->getFreeIpCounts();
        $nodeFreeIpCount = $freeCounts['ipv4'] + $freeCounts['ipv6'];

        // 8. Expiry calculation recommendation
        $recommendedExpiresAt = null;
        if ($archive && $archive->expires_at) {
            $parsed = Carbon::parse($archive->expires_at);
            if ($parsed->isFuture()) {
                $recommendedExpiresAt = $parsed->toIso8601String();
            } else {
                $recommendedExpiresAt = Carbon::now()->addDays(30)->toIso8601String();
            }
        } else {
            $recommendedExpiresAt = Carbon::now()->addDays(30)->toIso8601String();
        }

        return [
            'ok'                     => true,
            'node'                   => [
                'id'       => $node->id,
                'name'     => $node->name,
                'cluster'  => $node->cluster,
                'fqdn'     => $node->fqdn,
            ],
            'vmid'                   => $vmid,
            'proxmox_name'           => $proxmoxVmName,
            'power_status'           => $powerStatus,
            'specs'                  => [
                'cpu'          => $totalCores,
                'memory_mb'    => $memoryMb,
                'memory_bytes' => $memoryBytes,
                'disk_gb'      => $diskGb,
                'disk_bytes'   => $diskBytes,
            ],
            'archive'                => $archive ? [
                'id'         => $archive->id,
                'name'       => $archive->name,
                'hostname'   => $archive->hostname,
                'plan_name'  => $archive->plan_name,
                'plan_tier'  => $archive->plan_tier,
                'deleted_at' => $archive->deleted_at?->toIso8601String(),
                'expires_at' => $archive->expires_at?->toIso8601String(),
            ] : null,
            'target_user'            => $user ? [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'discord_id' => $user->discord_id,
            ] : null,
            'quota'                  => [
                'exceeded' => $quotaExceeded,
                'warning'  => $quotaWarning,
            ],
            'ipam'                   => [
                'previous_ip'              => $previousIp,
                'previous_ip_available'    => $previousIpAvailable,
                'previous_address_ids'     => $previousAddressIds,
                'node_free_ips_count'      => $nodeFreeIpCount,
                'node_free_ipv4_count'     => $freeCounts['ipv4'],
                'node_free_ipv6_count'     => $freeCounts['ipv6'],
                'node_ip_allocation_mode'  => $node->getEffectiveIpAllocationMode()->value,
                'node_primary_ip_version'  => $node->getEffectivePrimaryIpVersion(),
            ],
            'recommended_expires_at' => $recommendedExpiresAt,
        ];
    }

    /**
     * Adopt the existing Proxmox VM into the target user's panel account.
     */
    public function adoptVm(array $params, User $ceoUser): array
    {
        $nodeId = (int) ($params['node_id'] ?? 0);
        $vmid = (int) ($params['vmid'] ?? 0);

        if ($nodeId <= 0 || $vmid < 100) {
            throw new \InvalidArgumentException("Invalid Node ID or VMID provided.");
        }

        $node = Node::findOrFail($nodeId);

        // Pre-flight inspection
        $targetUserId = !empty($params['target_user_id']) ? (int) $params['target_user_id'] : null;
        $targetDiscordId = !empty($params['target_discord_id']) ? trim((string) $params['target_discord_id']) : null;

        $inspection = $this->inspectVm($nodeId, $vmid, $targetUserId, $targetDiscordId);
        if (empty($inspection['ok'])) {
            throw new \RuntimeException($inspection['error'] ?? "VM inspection failed on hypervisor.");
        }

        // Resolve Target User
        $user = null;
        if ($targetUserId) {
            $user = User::find($targetUserId);
        } elseif ($targetDiscordId) {
            $user = User::where('discord_id', $targetDiscordId)->first();
        } elseif (!empty($inspection['target_user']['id'])) {
            $user = User::find($inspection['target_user']['id']);
        }

        if (!$user) {
            throw new \InvalidArgumentException("No valid recipient panel user could be resolved for this VM adoption.");
        }

        // Quota check enforcement
        $overrideQuota = (bool) ($params['override_quota'] ?? false);
        if (!empty($inspection['quota']['exceeded']) && !$overrideQuota) {
            throw new \InvalidArgumentException("Target user exceeds free resource limits: {$inspection['quota']['warning']}. Please confirm CEO override to proceed.");
        }

        // Resolve specifications
        $cpuCores = max(1, (float) ($params['cpu'] ?? $inspection['specs']['cpu']));
        $memoryBytes = (int) ($params['memory_bytes'] ?? $inspection['specs']['memory_bytes']);
        $diskBytes = (int) ($params['disk_bytes'] ?? $inspection['specs']['disk_bytes']);

        $name = trim((string) ($params['name'] ?? ''));
        if ($name === '') {
            $name = $inspection['archive']['name'] ?? $inspection['proxmox_name'] ?? ("VPS #" . $vmid);
        }

        $hostname = trim((string) ($params['hostname'] ?? ''));
        if ($hostname === '') {
            $hostname = $inspection['archive']['hostname'] ?? ('vps-' . Str::lower(Str::random(6)) . '.vertexnodes.net');
        }

        $planTier = $params['plan_tier'] ?? ($inspection['archive']['plan_tier'] ?? 'free');
        if (!in_array($planTier, ['free', 'paid'], true)) {
            $planTier = 'free';
        }

        // Resolve Expiry
        $expiresAt = null;
        if (!empty($params['custom_expires_at'])) {
            $expiresAt = Carbon::parse($params['custom_expires_at']);
        } elseif (!empty($params['custom_expiry_days']) && is_numeric($params['custom_expiry_days'])) {
            $expiresAt = Carbon::now()->addDays((int) $params['custom_expiry_days']);
        } elseif (!empty($inspection['recommended_expires_at'])) {
            $expiresAt = Carbon::parse($inspection['recommended_expires_at']);
        } else {
            $expiresAt = Carbon::now()->addDays(30);
        }

        // Reset free tier activity expiration
        $activityExpiresAt = Carbon::now()->addHours(72);

        // Resolve IP allocation (supports dual-stack + explicit admin override)
        $explicitIds = [];
        if (!empty($params['address_ids']) && is_array($params['address_ids'])) {
            $explicitIds = array_values(array_filter(array_map('intval', $params['address_ids']), fn ($id) => $id > 0));
        } elseif (!empty($params['ip_address_id'])) {
            $explicitIds = [(int) $params['ip_address_id']];
        }

        $reusablePrevIds = [];
        if (empty($explicitIds) && !empty($inspection['ipam']['previous_address_ids'])) {
            $nodePoolIds = DB::table('address_pool_to_node')
                ->where('node_id', $node->id)
                ->pluck('address_pool_id')
                ->all();
            $reusablePrevIds = Address::whereIn('id', $inspection['ipam']['previous_address_ids'])
                ->whereNull('server_id')
                ->whereIn('address_pool_id', $nodePoolIds)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();
        }

        // Generate unique UUID and short slug
        $uuid = $this->creationService->generateUniqueUuidCombo();
        $uuidShort = substr($uuid, 0, 8);

        $description = trim((string) ($params['description'] ?? ''));
        if ($description === '') {
            $description = "Adopted Proxmox VM #{$vmid} | Bound by CEO {$ceoUser->name}";
        }

        /** @var Server $newServer */
        $newServer = DB::transaction(function () use (
            $uuid,
            $uuidShort,
            $user,
            $node,
            $vmid,
            $name,
            $hostname,
            $description,
            $cpuCores,
            $memoryBytes,
            $diskBytes,
            $planTier,
            $expiresAt,
            $activityExpiresAt,
            $explicitIds,
            $reusablePrevIds
        ) {
            $addressIdsToBind = !empty($explicitIds)
                ? $explicitIds
                : $this->ipAllocationService->selectAddressIdsForNode($node, $reusablePrevIds);

            $server = Server::create([
                'uuid'                         => $uuid,
                'uuid_short'                   => $uuidShort,
                'status'                       => null, // ACTIVE & READY!
                'name'                         => $name,
                'user_id'                      => $user->id,
                'node_id'                      => $node->id,
                'vmid'                         => $vmid,
                'hostname'                     => $hostname,
                'cpu'                          => $cpuCores,
                'memory'                       => $memoryBytes,
                'disk'                         => $diskBytes,
                'snapshot_limit'               => 1,
                'backup_limit'                 => 1,
                'bandwidth_limit'              => null,
                'plan_tier'                    => $planTier,
                'expires_at'                   => $expiresAt,
                'activity_expires_at'          => $planTier === 'free' ? $activityExpiresAt : null,
                'suspended_at'                 => null,
                'deletion_deadline_at'         => null,
                'reactivation_codes_completed' => 0,
                'description'                  => $description,
            ]);

            $server->setRelation('node', $node);
            $this->ipAllocationService->allocateAndAttach($server, $addressIdsToBind);

            return $server;
        });

        $newServer->loadMissing(['addresses', 'node']);
        $assignedIp = $newServer->getPrimaryAddress()?->address ?? ($node->fqdn ?? 'N/A');

        // Immutable Activity Log
        try {
            if (class_exists('\Convoy\Facades\Activity')) {
                \Convoy\Facades\Activity::event('server:adopt')
                    ->actor($ceoUser)
                    ->subject($newServer)
                    ->description("Adopted Proxmox VM #{$vmid} on {$node->name} to user '{$user->name}' (#{$user->id}) by CEO {$ceoUser->name}")
                    ->property([
                        'server_id'       => $newServer->id,
                        'uuid_short'      => $newServer->uuid_short,
                        'vmid'            => $newServer->vmid,
                        'node_id'         => $node->id,
                        'node_name'       => $node->name,
                        'user_id'         => $user->id,
                        'user_email'      => $user->email,
                        'user_discord_id' => $user->discord_id,
                        'ip'              => $assignedIp,
                        'plan_tier'       => $newServer->plan_tier,
                        'expires_at'      => $newServer->expires_at?->toIso8601String(),
                        'ceo_id'          => $ceoUser->id,
                        'ceo_name'        => $ceoUser->name,
                    ])
                    ->withRequestMetadata()
                    ->log();
            }
        } catch (\Throwable $e) {
            Log::warning("[ServerAdoptionService] Activity log recording warning: " . $e->getMessage());
        }

        // Discord Executive Alert
        try {
            OwnerAlertService::queueAlert([
                'title'             => '⚡ CEO Executive Action: Proxmox VM Adopted',
                'description'       => "CEO {$ceoUser->name} adopted Proxmox VM #{$vmid} on {$node->name} into account '{$user->name}' (Server #{$newServer->id}).",
                'admin_discord_id'  => $ceoUser->discord_id,
                'admin_name'        => $ceoUser->name,
                'target_discord_id' => $user->discord_id,
                'target_name'       => $user->name,
                'violation_type'    => 'ceo_vm_adoption',
                'details'           => [
                    'server_id'  => $newServer->id,
                    'slug'       => $newServer->uuid_short,
                    'vmid'       => $vmid,
                    'node'       => $node->name,
                    'ip'         => $assignedIp,
                    'tier'       => $newServer->plan_tier,
                    'expires_at' => $newServer->expires_at?->toIso8601String(),
                ],
            ]);
        } catch (\Throwable $e) {
            Log::warning("[ServerAdoptionService] OwnerAlertService queue warning: " . $e->getMessage());
        }

        return [
            'ok'      => true,
            'message' => "Proxmox VM #{$vmid} has been successfully adopted and bound to {$user->name}.",
            'server'  => [
                'id'                  => $newServer->id,
                'uuid'                => $newServer->uuid,
                'uuid_short'          => $newServer->uuid_short,
                'name'                => $newServer->name,
                'hostname'            => $newServer->hostname,
                'vmid'                => $newServer->vmid,
                'node_id'             => $node->id,
                'node_name'           => $node->name,
                'user_id'             => $user->id,
                'user_name'           => $user->name,
                'user_email'          => $user->email,
                'user_discord_id'     => $user->discord_id,
                'ip'                  => $assignedIp,
                'plan_tier'           => $newServer->plan_tier,
                'expires_at'          => $newServer->expires_at?->toIso8601String(),
                'activity_expires_at' => $newServer->activity_expires_at?->toIso8601String(),
            ],
        ];
    }
}

