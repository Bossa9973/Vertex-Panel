<?php

namespace Convoy\Services\Servers;

use Convoy\Models\Address;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ServerRegiveService
{
    public function __construct(
        private ServerCreationService $creationService,
    ) {
    }

    /**
     * Re-deploy and provision a previously deleted/purged VPS with original specs and expiry.
     */
    public function handle(
        array $archiveData,
        Node $targetNode,
        string $adminDiscordId,
        ?string $templateUuid = null
    ): array {
        @set_time_limit(240);

        // 1. Resolve user
        $user = null;
        if (!empty($archiveData['user_id'])) {
            $user = User::find($archiveData['user_id']);
        }
        if (!$user && !empty($archiveData['discord_id'])) {
            $user = User::where('discord_id', $archiveData['discord_id'])->first();
        }

        if (!$user) {
            throw new \RuntimeException("No valid panel user found for archive record (User ID: " . ($archiveData['user_id'] ?? 'N/A') . ").");
        }

        $targetNode = $targetNode->loadMissing('location');

        // 2. Resolve specifications
        $srvName     = trim($archiveData['name'] ?? 'VPS Instance');
        $hostname    = !empty($archiveData['hostname']) ? $archiveData['hostname'] : ('vps-' . Str::lower(Str::random(6)) . '.vertexnodes.net');
        $planTier    = $archiveData['plan_tier'] ?? 'free';
        $cpuCores    = max(1, (float) ($archiveData['cpu'] ?? 1));
        $memoryBytes = (int) ($archiveData['memory_bytes'] ?? 1073741824);
        if ($memoryBytes < 100000 && $memoryBytes > 0) {
            $memoryBytes = $memoryBytes * 1024 * 1024;
        }
        $diskBytes   = (int) ($archiveData['disk_bytes'] ?? 21474836480);
        if ($diskBytes < 100000 && $diskBytes > 0) {
            $diskBytes = $diskBytes * 1024 * 1024;
        }

        $description = $archiveData['description'] ?? ("Plan: " . ($archiveData['plan_name'] ?? 'VPS') . " | Re-given by <@{$adminDiscordId}>");

        // 3. Resolve expiration dates
        // If the preserved expiry is still in the future, strictly keep it.
        // If it already expired in the past or was null, grant a fresh cycle so it is not immediately purged by cron.
        $expiresAt = null;
        if (!empty($archiveData['expires_at'])) {
            $parsed = Carbon::parse($archiveData['expires_at']);
            if ($parsed->isFuture()) {
                $expiresAt = $parsed;
            } else {
                $expiresAt = Carbon::now()->addDays(30);
            }
        } else {
            $expiresAt = Carbon::now()->addDays(30);
        }

        // Reset the 72-hour activity timer for free tier so user isn't immediately suspended
        $activityExpiresAt = Carbon::now()->addHours(72);

        // 4. Resolve OS template
        $resolvedTemplateUuid = $templateUuid ?: $this->resolveTemplateUuid($archiveData, $targetNode);

        // 5. Select free IP address on target node
        $freeAddress = Address::whereNull('server_id')
            ->whereIn('address_pool_id', function ($q) use ($targetNode) {
                $q->select('address_pool_id')
                  ->from('address_pool_to_node')
                  ->where('node_id', $targetNode->id);
            })
            ->first();

        $assignedAddressIds = $freeAddress ? [$freeAddress->id] : [];

        // 6. Assemble server creation data
        $newPassword = Str::random(16);

        $serverData = [
            'node_id'              => $targetNode->id,
            'user_id'              => $user->id,
            'name'                 => $srvName,
            'hostname'             => $hostname,
            'vmid'                 => null,
            'limits'               => [
                'cpu'         => (int) $cpuCores,
                'memory'      => $memoryBytes,
                'disk'        => $diskBytes,
                'snapshots'   => 0,
                'backups'     => null,
                'bandwidth'   => null,
                'address_ids' => $assignedAddressIds,
            ],
            'account_password'     => $newPassword,
            'should_create_server' => true,
            'template_uuid'        => $resolvedTemplateUuid,
            'start_on_completion'  => true,
            'plan_tier'            => 'paid', // Temporarily bypass quota collision during provisioning
        ];

        /** @var Server $newServer */
        $newServer = $this->creationService->handle($serverData);

        // 7. Apply actual tier and preserved expiry dates
        $newServer->expires_at  = $expiresAt;
        $newServer->plan_tier   = $planTier;
        $newServer->description = $description;

        if ($planTier === 'free') {
            $newServer->activity_expires_at          = $activityExpiresAt;
            $newServer->suspended_at                 = null;
            $newServer->deletion_deadline_at         = null;
            $newServer->reactivation_codes_completed = 0;
        }

        $newServer->save();

        // 8. Build VM on hypervisor
        try {
            $buildService = app(\Convoy\Services\Servers\ServerBuildService::class);
            $targetTemplate = Template::where('uuid', $resolvedTemplateUuid)->first();

            $created = false;
            $start = time();
            while ((time() - $start) < 30) {
                if ($buildService->isVmCreated($newServer)) {
                    $created = true;
                    break;
                }
                sleep(2);
            }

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
                } catch (\Throwable $e) {
                    Log::warning("Direct build attempt note in regive: " . $e->getMessage());
                }
            }

            if ($created) {
                try {
                    app(\Convoy\Services\Servers\SyncBuildService::class)->handle($newServer);
                } catch (\Throwable $e) {
                    Log::warning("SyncBuildService warning for regiven server #{$newServer->id}: " . $e->getMessage());
                }
            }
        } catch (\Throwable $e) {
            Log::error("VM build error for regiven server #{$newServer->id}: " . $e->getMessage());
        }

        $newIp = $newServer->addresses()->first()?->address ?? ($targetNode->fqdn ?? 'N/A');

        // 9. Activity Log
        try {
            if (class_exists('\Convoy\Facades\Activity')) {
                \Convoy\Facades\Activity::event('server:regive')
                    ->actor($user)
                    ->subject($newServer)
                    ->description("Re-given VPS '{$newServer->name}' (VMID: #{$newServer->vmid}) on {$targetNode->name} by Staff <@{$adminDiscordId}>")
                    ->property([
                        'server_id'        => $newServer->id,
                        'vmid'             => $newServer->vmid,
                        'node_name'        => $targetNode->name,
                        'ip'               => $newIp,
                        'admin_discord_id' => $adminDiscordId,
                        'expires_at'       => $newServer->expires_at?->toIso8601String(),
                        'activity_expires' => $newServer->activity_expires_at?->toIso8601String(),
                    ])
                    ->withRequestMetadata()
                    ->log();
            }
        } catch (\Throwable $e) {}

        return [
            'ok'               => true,
            'server_id'        => $newServer->id,
            'vmid'             => $newServer->vmid,
            'server_name'      => $newServer->name,
            'node_id'          => $targetNode->id,
            'node_name'        => $targetNode->name,
            'target_location'  => $targetNode->location?->name ?? $targetNode->name,
            'ip'               => $newIp,
            'new_password'     => $newPassword,
            'expires_at'       => $newServer->expires_at?->toIso8601String(),
            'activity_expires' => $newServer->activity_expires_at?->toIso8601String(),
            'plan_tier'        => $planTier,
            'template_name'    => $targetTemplate?->name ?? 'Default OS',
        ];
    }

    /**
     * Resolves an equivalent OS template UUID on the target node.
     */
    private function resolveTemplateUuid(array $archiveData, Node $targetNode): string
    {
        $targetTemplates = Template::whereHas('group', function ($q) use ($targetNode) {
            $q->where('node_id', $targetNode->id);
        })->get();

        if ($targetTemplates->isEmpty()) {
            throw new \RuntimeException("No OS templates configured on destination node '{$targetNode->name}'.");
        }

        // Try exact template UUID match first
        if (!empty($archiveData['template_uuid'])) {
            $matchedByUuid = $targetTemplates->firstWhere('uuid', $archiveData['template_uuid']);
            if ($matchedByUuid) {
                return $matchedByUuid->uuid;
            }
        }

        // Try template name keyword match
        $searchString = strtolower(
            ($archiveData['template_name'] ?? '') . ' ' .
            ($archiveData['name'] ?? '') . ' ' .
            ($archiveData['description'] ?? '')
        );

        $keywords = ['ubuntu', 'debian', 'almalinux', 'rocky', 'centos', 'alpine', 'windows', 'arch'];
        foreach ($keywords as $keyword) {
            if (str_contains($searchString, $keyword)) {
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

