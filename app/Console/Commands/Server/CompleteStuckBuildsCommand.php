<?php

namespace Convoy\Console\Commands\Server;

use Convoy\Enums\Server\PowerAction;
use Convoy\Exceptions\Repository\Proxmox\ProxmoxConnectionException;
use Convoy\Models\Server;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Services\Servers\SyncBuildService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class CompleteStuckBuildsCommand extends Command
{
    /**
     * @var string
     */
    protected $signature = 'c:server:complete-stuck 
                            {id? : Specific server ID to complete} 
                            {--node= : Filter by node ID or name (e.g. --node=india)}
                            {--force : Force sync and start even if status is already ready}';

    /**
     * @var string
     */
    protected $description = 'Complete post-clone configuration (cloud-init, hostname, network, disk resize, power on) for stuck VM installs.';

    public function handle(
        SyncBuildService $syncService,
        ProxmoxConfigRepository $configRepo,
        ProxmoxPowerRepository $powerRepo
    ): int {
        $serverId = $this->argument('id');
        $force = $this->option('force');
        $nodeFilter = $this->option('node');

        $query = Server::query();

        if ($nodeFilter) {
            $node = \Convoy\Models\Node::where('id', $nodeFilter)
                ->orWhere('name', 'like', "%{$nodeFilter}%")
                ->first();

            if (! $node) {
                $this->error("Node '{$nodeFilter}' not found.");
                return 1;
            }

            $query->where('node_id', $node->id);
            $this->info("Targeting Node #{$node->id} [{$node->name}] (FQDN: {$node->fqdn}:{$node->port})");

            // Health check the target node
            $this->line(" * Checking node connectivity to {$node->fqdn}...");
            try {
                $response = \Illuminate\Support\Facades\Http::withOptions([
                    'verify' => $node->verify_tls,
                    'base_uri' => "https://{$node->fqdn}:{$node->port}/",
                    'timeout' => 8,
                    'connect_timeout' => 5,
                    'headers' => [
                        'Authorization' => "PVEAPIToken={$node->token_id}={$node->secret}",
                        'Accept' => 'application/json',
                    ],
                ])->get("/api2/json/nodes/{$node->cluster}/status");

                if ($response->successful()) {
                    $this->info("   Node connection: HEALTHY (HTTP {$response->status()})");
                } else {
                    $this->warn("   Node responded with HTTP {$response->status()}: {$response->body()}");
                }
            } catch (\Throwable $ne) {
                $this->error("   Node connection FAILED: {$ne->getMessage()}");
            }
        }

        if ($serverId) {
            $query->where('id', $serverId);
        } elseif (! $force) {
            $query->whereIn('status', ['installing', 'install_failed']);
        }

        $servers = $query->get();

        if ($servers->isEmpty()) {
            $this->info('No stuck servers found.');
            return 0;
        }

        $this->info("Found {$servers->count()} server(s) to process.");

        foreach ($servers as $server) {
            $this->line("--------------------------------------------------");
            $this->info("Processing Server #{$server->id} (VMID: {$server->vmid}, Name: {$server->name}, Current Status: {$server->status})");

            try {
                // 1. Check if VM exists on Proxmox
                $this->line(" * Checking Proxmox VM config for VMID {$server->vmid}...");
                try {
                    $config = collect($configRepo->setServer($server)->getConfig());
                } catch (ProxmoxConnectionException $e) {
                    $this->error("   Cannot reach Proxmox or VM {$server->vmid} does not exist: {$e->getMessage()}");
                    continue;
                }

                // 2. Check if VM is still being cloned (lock is active)
                $lock = $config->where('key', 'lock')->first();
                if ($lock && ! empty($lock['value'])) {
                    $this->warn("   VM {$server->vmid} currently has active lock '{$lock['value']}' on Proxmox. Waiting 10s...");
                    sleep(10);
                }

                // 3. Run SyncBuildService:
                //    - Updates hostname from clone-of-ubuntu to server hostname
                //    - Applies network configuration (IP, subnet, gateway)
                //    - Injects cloud-init snippet (root credentials, qemu-guest-agent, tunnel)
                //    - Resizes disk to match server plan
                $this->line(" * Running SyncBuild (hostname, cloud-init, network, disk resize)...");
                $syncService->handle($server);
                $this->info("   Sync completed successfully.");

                // 4. Send Power On command
                $this->line(" * Powering on VM {$server->vmid}...");
                try {
                    $powerRepo->setServer($server)->send(PowerAction::START);
                    $this->info("   Power ON command sent.");
                } catch (\Throwable $pe) {
                    $this->warn("   Power command notice: {$pe->getMessage()}");
                }

                // 5. Update status to ready (null)
                $server->update(['status' => null]);
                $this->info(" * Server #{$server->id} marked as READY!");

            } catch (\Throwable $e) {
                $this->error(" * Failed completing Server #{$server->id}: {$e->getMessage()}");
                Log::error("CompleteStuckBuildsCommand failed for server #{$server->id}: {$e->getMessage()}", [
                    'exception' => get_class($e),
                    'trace' => $e->getTraceAsString(),
                ]);
            }
        }

        $this->line("--------------------------------------------------");
        $this->info("Completed processing stuck builds.");

        return 0;
    }
}
