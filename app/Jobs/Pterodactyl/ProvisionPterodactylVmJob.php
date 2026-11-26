<?php

namespace Convoy\Jobs\Pterodactyl;

use Throwable;
use Convoy\Jobs\Server\BootstrapVmViaAgentJob;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

/**
 * Legacy compatibility wrapper — Pterodactyl provisioning now runs inside the main
 * build chain via BootstrapVmViaAgentJob using Proxmox QEMU Guest Agent REST API
 * (zero SSH, zero cloud-init snippets).
 */
class ProvisionPterodactylVmJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 60;

    public function __construct(protected int $deployId)
    {
    }

    public function handle(): void
    {
        $deploy = PterodactylDeploy::findOrFail($this->deployId);

        if (in_array($deploy->status, ['installing', 'complete', 'failed'], true)) {
            Log::info("ProvisionPterodactylVmJob: deploy #{$deploy->id} already in '{$deploy->status}' state, skipping.");
            return;
        }

        if (is_null($deploy->server_id)) {
            $deploy->update(['status' => 'failed', 'error' => 'No server record linked to this deploy.']);
            Log::error("ProvisionPterodactylVmJob: deploy #{$deploy->id} has no server_id");
            return;
        }

        $server = Server::findOrFail($deploy->server_id);
        BootstrapVmViaAgentJob::dispatch($server->id);

        Log::info("ProvisionPterodactylVmJob: Delegated deploy #{$deploy->id} (Server #{$server->id}) to BootstrapVmViaAgentJob.");
    }

    public function failed(Throwable $exception): void
    {
        Log::error("ProvisionPterodactylVmJob failed for deploy #{$this->deployId}: {$exception->getMessage()}", [
            'exception' => $exception,
        ]);

        $deploy = PterodactylDeploy::find($this->deployId);
        if ($deploy) {
            $deploy->update([
                'status' => 'failed',
                'error'  => $exception->getMessage(),
            ]);
        }
    }
}
