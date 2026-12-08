<?php

namespace Convoy\Services\Servers;

use Convoy\Models\Server;
use Illuminate\Support\Arr;
use Convoy\Data\Server\Proxmox\ServerProxmoxData;
use Convoy\Data\Server\Eloquent\ServerEloquentData;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;

class ServerDetailService
{
    public function __construct(private NetworkService $networkService, private ProxmoxConfigRepository $allocationRepository, private AllocationService $allocationService,)
    {
    }

    public function getByEloquent(Server $server): ServerEloquentData
    {
        $server->loadMissing(['addresses', 'node']);
        $addresses = $this->networkService->getAddresses($server);
        $primaryAddress = $server->getPrimaryAddress();

        return ServerEloquentData::from([
            'id' => $server->id,
            'uuid_short' => $server->uuid_short,
            'uuid' => $server->uuid,
            'node_id' => $server->node_id,
            'hostname' => $server->hostname,
            'name' => $server->name,
            'description' => $server->description,
            'status' => $server->status,
            'plan_tier' => $server->plan_tier ?? 'free',
            'created_at' => $server->created_at instanceof \DateTimeInterface ? $server->created_at->toIso8601String() : $server->created_at,
            'expires_at' => $server->expires_at instanceof \DateTimeInterface ? $server->expires_at->toIso8601String() : $server->expires_at,
            'activity_expires_at' => $server->activity_expires_at instanceof \DateTimeInterface ? $server->activity_expires_at->toIso8601String() : $server->activity_expires_at,
            'deletion_deadline_at' => $server->deletion_deadline_at instanceof \DateTimeInterface ? $server->deletion_deadline_at->toIso8601String() : $server->deletion_deadline_at,
            'reactivation_codes_completed' => (int) ($server->reactivation_codes_completed ?? 0),
            'reactivation_codes_required' => (int) ($server->reactivation_codes_required ?? 3),
            'lifecycle_phase' => $server->getActivityLifecyclePhase(),
            'primary_ip' => $primaryAddress?->address,
            'primary_ip_type' => $primaryAddress?->type,
            'primary_ip_preference' => $server->primary_ip_preference,
            'effective_primary_ip_version' => $server->getEffectivePrimaryIpVersion(),
            'usages' => [
                'bandwidth' => $server->bandwidth_usage,
            ],
            'limits' => [
                'cpu' => $server->cpu,
                'memory' => $server->memory,
                'disk' => $server->disk,
                'snapshots' => $server->snapshot_limit,
                'backups' => $server->backup_limit,
                'bandwidth' => $server->bandwidth_limit,
                'addresses' => $addresses,
                'mac_address' => $this->networkService->getMacAddresses($server)->eloquent,
            ],
        ]);
    }

    public function getByProxmox(Server $server): ServerProxmoxData
    {
        $server = $server->loadMissing(['addresses', 'node']);

        $resources = $this->allocationRepository->setServer($server)->getResources();

        return ServerProxmoxData::from([
            'id' => $server->id,
            'uuid_short' => $server->uuid_short,
            'uuid' => $server->uuid,
            'node_id' => $server->node_id,
            'state' => Arr::get($resources, 'status'),
            'locked' => Arr::get($resources, 'lock', false),
            'config' => [
                'mac_address' => $this->networkService->getMacAddresses($server, false, true)->proxmox,
                'boot_order' => $this->allocationService->getBootOrder($server),
                'disks' => $this->allocationService->getDisks($server),
                /* 'addresses' => $this->cloudinitService->getIpConfig($server), */
            ],
        ]);
    }
}
