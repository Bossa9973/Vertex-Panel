<?php

namespace Convoy\Jobs\Server;

use Convoy\Exceptions\Repository\Proxmox\ProxmoxConnectionException;
use Convoy\Models\Server;
use Convoy\Services\Servers\ServerBuildService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Middleware\SkipIfBatchCancelled;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Carbon;

class WaitUntilVmIsCreatedJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function retryUntil(): Carbon
    {
        // Proxmox VM cloning can take a long time under heavy node load (high CPU/disk IO).
        // 30 minutes was too short — clones were timing out even though Proxmox finished
        // the operation eventually. 2 hours gives enough headroom for busy nodes.
        return now()->addHours(2);
    }

    public function middleware(): array
    {
        return [new SkipIfBatchCancelled()];
    }

    public function __construct(protected int $serverId)
    {
        //
    }

    public function handle(ServerBuildService $service): void
    {
        $server = Server::findOrFail($this->serverId);

        try {
            $isCreated = $service->isVmCreated($server);
        } catch (\Throwable $e) {
            // Proxmox node may experience transient connection timeouts or drops during
            // heavy disk cloning I/O. Do NOT fail the entire build chain immediately.
            // Release the job back to the queue to retry in 5 seconds until retryUntil() expires (2 hours).
            \Illuminate\Support\Facades\Log::warning(
                "WaitUntilVmIsCreatedJob: Transient connection issue checking VM {$server->vmid} on Proxmox: {$e->getMessage()}. Retrying in 5 seconds..."
            );
            $this->release(5);
            return;
        }

        if (!$isCreated) {
            // VM is still being cloned on Proxmox (lock key is set) — check again in 5s
            $this->release(5);
        }
    }

    public function failed(\Throwable $exception): void
    {
        \Illuminate\Support\Facades\Log::error("WaitUntilVmIsCreatedJob failed for Server ID {$this->serverId}: {$exception->getMessage()}", [
            'exception' => $exception,
        ]);
    }
}
