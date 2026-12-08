<?php

namespace Convoy\Services\Servers;

use Convoy\Data\Server\Deployments\ServerDeploymentData;
use Convoy\Enums\Server\Status;
use Convoy\Exceptions\Service\Deployment\InvalidTemplateException;
use Convoy\Exceptions\Service\Server\Allocation\NoUniqueUuidComboException;
use Convoy\Exceptions\Service\Server\Allocation\NoUniqueVmidException;
use Convoy\Models\Node;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Repositories\Eloquent\ServerRepository;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\ServiceUnavailableHttpException;

/**
 * Class ServerCreationService
 */
class ServerCreationService
{
    public function __construct(
        private NetworkService $networkService,
        private ServerRepository $repository,
        private ServerBuildDispatchService $buildDispatchService,
        private NodeIpAllocationService    $ipAllocationService,
    ) {
    }

    public function handle(array $data)
    {
        $uuid = $this->generateUniqueUuidCombo();

        $shouldCreateServer = Arr::get($data, 'should_create_server');
        $template = $shouldCreateServer ? Template::where(
            'uuid',
            '=',
            Arr::get($data, 'template_uuid'),
        )->firstOrFail() : null;

        if ($template) {
            if ($template->group && $template->group->node_id !== intval(Arr::get($data, 'node_id'))) {
                throw new InvalidTemplateException(
                    "The template '{$template->name}' is inaccessible to the selected hypervisor node.",
                );
            }
        }

        $nodeId = Arr::get($data, 'node_id');

        // Free tier resource quota check (16 cores, 96 GB RAM, 800 GB SSD)
        $userId = Arr::get($data, 'user_id');
        $user = $userId ? \Convoy\Models\User::find($userId) : null;
        $planTier = Arr::get($data, 'plan_tier', 'free');

        if ($user && !$user->root_admin) {
            if ($user->suspended_until && \Carbon\Carbon::parse($user->suspended_until)->isFuture()) {
                $until = \Carbon\Carbon::parse($user->suspended_until)->format('Y-m-d H:i');
                throw new \Exception("User account is suspended from deploying VPS servers until {$until}.");
            }
        }

        if ($user && !$user->root_admin && $planTier !== 'paid') {
            $freeServers = Server::where('user_id', $user->id)
                ->where(function ($q) {
                    $q->where('plan_tier', '!=', 'paid')->orWhereNull('plan_tier');
                })
                ->get();

            $currentCores = $freeServers->sum(fn($s) => (float) $s->cpu);
            $currentRamBytes = $freeServers->sum(fn($s) => $s->memory > 100000 ? (int) $s->memory : (int) $s->memory * 1024 * 1024);
            $currentDiskBytes = $freeServers->sum(fn($s) => $s->disk > 100000 ? (int) $s->disk : (int) $s->disk * 1024 * 1024 * 1024);

            $newCores = (float) Arr::get($data, 'limits.cpu', 0);
            $newRamBytes = (int) Arr::get($data, 'limits.memory', 0);
            $newDiskBytes = (int) Arr::get($data, 'limits.disk', 0);

            if (($currentCores + $newCores) > 16.0) {
                throw new \Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException(
                    "Free resource quota exceeded: Maximum CPU core limit is 16 cores (Currently used: {$currentCores}, Requested: {$newCores})."
                );
            }

            if (($currentRamBytes + $newRamBytes) > (96 * 1024 * 1024 * 1024)) {
                $usedGb = round($currentRamBytes / (1024 * 1024 * 1024), 1);
                $reqGb = round($newRamBytes / (1024 * 1024 * 1024), 1);
                throw new \Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException(
                    "Free resource quota exceeded: Maximum RAM limit is 96 GB (Currently used: {$usedGb} GB, Requested: {$reqGb} GB)."
                );
            }

            if (($currentDiskBytes + $newDiskBytes) > (800 * 1024 * 1024 * 1024)) {
                $usedGb = round($currentDiskBytes / (1024 * 1024 * 1024), 1);
                $reqGb = round($newDiskBytes / (1024 * 1024 * 1024), 1);
                throw new \Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException(
                    "Free resource quota exceeded: Maximum SSD storage limit is 800 GB (Currently used: {$usedGb} GB, Requested: {$reqGb} GB)."
                );
            }
        }

        // Pre-flight: verify the target Proxmox node is reachable before creating
        // the server record. This prevents servers from being stuck in install_failed
        // due to node downtime that could have been caught at request time.
        if ($shouldCreateServer) {
            $node = Node::findOrFail($nodeId);
            try {
                \Illuminate\Support\Facades\Http::withOptions([
                    'verify' => $node->verify_tls,
                    'timeout' => config('convoy.guzzle.connect_timeout', 5),
                    'connect_timeout' => config('convoy.guzzle.connect_timeout', 5),
                ])->withHeaders([
                            'Authorization' => "PVEAPIToken={$node->token_id}={$node->secret}",
                            'Accept' => 'application/json',
                        ])->get("https://{$node->fqdn}:{$node->port}/api2/json/nodes/{$node->cluster}/status")
                    ->throw();
            } catch (\Throwable $e) {
                $raw = $e->getMessage();
                $detail = "Hypervisor node '{$node->name}' is currently unreachable";
                if (str_contains($raw, 'cURL error 60') || str_contains(strtolower($raw), 'ssl certificate')) {
                    $detail .= " due to an SSL certificate verification failure. If using a self-signed certificate, disable TLS verification for this node in Admin Settings.";
                } elseif (str_contains($raw, '401') || str_contains(strtolower($raw), 'authentication failed')) {
                    $detail .= " due to invalid Proxmox API token credentials. Please verify the node's API Token ID and Secret in Admin Settings.";
                } elseif (str_contains($raw, '403') || str_contains(strtolower($raw), 'permission denied')) {
                    $detail .= " due to insufficient API token permissions on Proxmox VE. Ensure the token has Administrator permissions.";
                } elseif (str_contains($raw, '500') || str_contains(strtolower($raw), 'does not exist') || str_contains(strtolower($raw), 'not found') || str_contains($raw, '404')) {
                    $detail .= " because the Proxmox cluster/node name '{$node->cluster}' was not found. Please verify the PVE Name in Node Settings.";
                } elseif (str_contains($raw, 'cURL error 28') || str_contains(strtolower($raw), 'timed out') || str_contains(strtolower($raw), 'connection refused') || str_contains($raw, 'cURL error 7')) {
                    $detail .= " (connection timed out or refused on {$node->fqdn}:{$node->port}). Please check that the server is online and port {$node->port} is open.";
                } else {
                    $detail .= ": {$raw}";
                }

                \Illuminate\Support\Facades\Log::error("Node reachability check failed for node ID {$node->id} ({$node->name}): {$raw}", ['exception' => $e]);

                throw new ServiceUnavailableHttpException(
                    message: $detail,
                    previous: $e
                );
            }
        }

        $explicitAddressIds = array_values(array_filter(
            array_map('intval', (array) Arr::get($data, 'limits.address_ids', [])),
            fn (int $id) => $id > 0
        ));

        $primaryIpPreference = Arr::get($data, 'primary_ip_preference');
        if (!in_array($primaryIpPreference, ['ipv4', 'ipv6'], true)) {
            $primaryIpPreference = null;
        }

        $server = DB::transaction(function () use ($uuid, $shouldCreateServer, $data, $nodeId, $explicitAddressIds, $primaryIpPreference, $user) {
            $node = Node::findOrFail($nodeId);

            // Validate & lock required IP addresses BEFORE creating the Server row so out-of-stock
            // nodes fail fast with HTTP 422 without leaking partial server records.
            $resolvedAddressIds = !empty($explicitAddressIds)
                ? $explicitAddressIds
                : $this->ipAllocationService->selectAddressIdsForNode($node);

            $server = Server::create([
                'uuid' => $uuid,
                'uuid_short' => substr($uuid, 0, 8),
                'status' => $shouldCreateServer ? Status::INSTALLING->value : null,
                'name' => Arr::get($data, 'name'),
                'user_id' => Arr::get($data, 'user_id'),
                'node_id' => $nodeId,
                'vmid' => Arr::get($data, 'vmid') ?? $this->generateUniqueVmId($nodeId),
                'hostname' => Arr::get($data, 'hostname'),
                'primary_ip_preference' => $primaryIpPreference,
                'cpu' => Arr::get($data, 'limits.cpu'),
                'memory' => Arr::get($data, 'limits.memory'),
                'disk' => Arr::get($data, 'limits.disk'),
                'snapshot_limit' => Arr::get($data, 'limits.snapshots'),
                'backup_limit' => Arr::get($data, 'limits.backups'),
                'bandwidth_limit' => Arr::get($data, 'limits.bandwidth'),
            ]);

            $server->refresh();
            $server->setRelation('node', $node);

            if (!empty($resolvedAddressIds)) {
                $this->ipAllocationService->allocateAndAttach($server, $resolvedAddressIds);
            }

            $pteroPayload = Arr::get($data, 'pterodactyl_deploy');
            if (is_array($pteroPayload) && !empty($pteroPayload)) {
                $pteroConfig = $pteroPayload['config'] ?? [];
                $pteroConfig['node_name'] = 'vertex-node-' . $server->id;

                PterodactylDeploy::create([
                    'user_id'            => $server->user_id,
                    'server_id'          => $server->id,
                    'vmid'               => $server->vmid,
                    'status'             => 'pending',
                    'deploy_secret'      => $pteroPayload['deploy_secret'] ?? bin2hex(random_bytes(32)),
                    'config'             => $pteroConfig,
                    'panel_fqdn'         => $pteroPayload['panel_fqdn'] ?? ($pteroConfig['panel_fqdn'] ?? null),
                    'wings_fqdn'         => $pteroPayload['wings_fqdn'] ?? ($pteroConfig['wings_fqdn'] ?? null),
                    'subdomain_slug'     => $pteroPayload['subdomain_slug'] ?? null,
                    'cf_tunnel_id'       => $pteroPayload['cf_tunnel_id'] ?? null,
                    'cf_panel_record_id' => $pteroPayload['cf_panel_record_id'] ?? null,
                    'cf_wings_record_id' => $pteroPayload['cf_wings_record_id'] ?? null,
                ]);
            }

            $incusPayload = Arr::get($data, 'incus_bot_deploy');
            if (is_array($incusPayload) && !empty($incusPayload)) {
                $incusConfig = $incusPayload['config'] ?? [];
                IncusBotDeploy::create([
                    'user_id'         => $server->user_id,
                    'server_id'       => $server->id,
                    'vmid'            => $server->vmid,
                    'status'          => 'pending',
                    'deploy_secret'   => $incusPayload['deploy_secret'] ?? bin2hex(random_bytes(32)),
                    'config'          => $incusConfig,
                    'guild_id'        => $incusConfig['guild_id'] ?? null,
                    'install_vmguard' => (bool) ($incusConfig['install_vmguard'] ?? true),
                    'vmguard_mode'    => $incusConfig['vmguard_mode'] ?? 'ALERT_ONLY',
                ]);

                if ($user) {
                    app(\Convoy\Services\Apps\AppAdUnlockService::class)->bindPreDeployUnlockToServer($user, $server);
                }
            }

            return $server;
        });

        $deployment = ServerDeploymentData::from([
            'server' => $server,
            'template' => $template,
            'account_password' => Arr::get($data, 'account_password'),
            'should_create_server' => $shouldCreateServer,
            'start_on_completion' => Arr::get($data, 'start_on_completion'),
        ]);

        $this->buildDispatchService->build($deployment);

        return $server;
    }

    public function generateUniqueVmId(int $nodeId): int
    {
        $vmid = random_int(100, 999999999);
        $attempts = 0;

        while (!$this->repository->isUniqueVmId($nodeId, $vmid)) {
            $vmid = random_int(100, 999999999);

            if ($attempts++ > 10) {
                throw new NoUniqueVmidException();
            }
        }

        return $vmid;
    }

    public function generateUniqueUuidCombo(): string
    {
        $uuid = Str::uuid()->toString();
        $short = substr($uuid, 0, 8);
        $attempts = 0;

        while (!$this->repository->isUniqueUuidCombo($uuid, $short)) {
            $uuid = Str::uuid()->toString();
            $short = substr($uuid, 0, 8);

            if ($attempts++ > 10) {
                throw new NoUniqueUuidComboException();
            }
        }

        return $uuid;
    }
}
