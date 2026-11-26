<?php

namespace Convoy\Services\Servers;

use Convoy\Data\Server\Deployments\ServerDeploymentData;
use Convoy\Enums\Server\PowerAction;
use Convoy\Enums\Server\State;
use Convoy\Enums\Server\Status;
use Convoy\Jobs\Server\BootstrapVmViaAgentJob;
use Convoy\Jobs\Server\BuildServerJob;
use Convoy\Jobs\Server\DeleteServerJob;
use Convoy\Jobs\Server\MarkServerReadyJob;
use Convoy\Jobs\Server\MonitorStateJob;
use Convoy\Jobs\Server\SendPowerCommandJob;
use Convoy\Jobs\Server\SyncBuildJob;
use Convoy\Jobs\Server\UpdatePasswordJob;
use Convoy\Jobs\Server\WaitUntilVmIsCreatedJob;
use Convoy\Jobs\Server\WaitUntilVmIsDeletedJob;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Convoy\Services\CloudflareTunnelService;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ServerBuildDispatchService
{
    public function build(ServerDeploymentData $deployment): void
    {
        $jobs = $this->getChainedBuildJobs($deployment);
        $serverId = $deployment->server->id;
        $serverVmid = $deployment->server->vmid;

        DB::afterCommit(function () use ($jobs, $serverId, $serverVmid) {
            Bus::chain($jobs)
                ->catch(function (\Throwable $e) use ($serverId, $serverVmid) {
                    Log::error("BuildServerJob chain failed for Server ID {$serverId} (VMID: {$serverVmid}): {$e->getMessage()}", [
                        'exception' => get_class($e),
                        'file' => $e->getFile(),
                        'line' => $e->getLine(),
                        'trace' => $e->getTraceAsString(),
                    ]);
                    Server::where('id', $serverId)->update(['status' => Status::INSTALL_FAILED->value]);
                    $activeDeploys = PterodactylDeploy::where('server_id', $serverId)
                        ->whereIn('status', ['pending', 'provisioning', 'installing'])
                        ->get();
                    foreach ($activeDeploys as $deploy) {
                        $deploy->update([
                            'status' => 'failed',
                            'error'  => "VM provisioning failed: {$e->getMessage()}",
                        ]);
                        try {
                            app(CloudflareTunnelService::class)->cleanup($deploy);
                        } catch (\Throwable $cfEx) {
                            Log::warning("Cloudflare cleanup after failed build for deploy #{$deploy->id} failed: {$cfEx->getMessage()}");
                        }
                    }
                })
                ->dispatch();
        });

        $deployment->server->update(['status' => Status::INSTALLING->value]);
    }

    /* the delete virtual machine method is typically not used by itself and is accompanied by other logic like server reinstallations, server deletions */
    public function delete(Server $server): void
    {
        $jobs = $this->getChainedDeleteJobs($server);

        Bus::chain($jobs)
            ->dispatch();
    }

    public function rebuild(ServerDeploymentData $deployment): void
    {
        $jobs = [
            ...$this->getChainedDeleteJobs($deployment->server),
            ...$this->getChainedBuildJobs($deployment),
        ];
        $serverId = $deployment->server->id;
        $serverVmid = $deployment->server->vmid;

        Bus::chain($jobs)
            ->catch(function (\Throwable $e) use ($serverId, $serverVmid) {
                Log::error("Rebuild chain failed for Server ID {$serverId} (VMID: {$serverVmid}): {$e->getMessage()}", [
                    'exception' => get_class($e),
                    'file' => $e->getFile(),
                    'line' => $e->getLine(),
                ]);
                Server::where('id', $serverId)->update(['status' => Status::INSTALL_FAILED->value]);
            })
            ->dispatch();

        $deployment->server->update(['status' => Status::INSTALLING->value]);
    }

    private function getChainedBuildJobs(ServerDeploymentData $deployment): array
    {
        $accountPassword = $deployment->account_password;

        if (Str::contains(Str::lower($deployment->template->name), 'windows')) {
            $jobs = $deployment->should_create_server
                ? [
                    new BuildServerJob($deployment->server->id, $deployment->template->id),
                    new WaitUntilVmIsCreatedJob($deployment->server->id),
                    new SyncBuildJob($deployment->server->id, $accountPassword),
                ]
                : [
                    new SyncBuildJob($deployment->server->id, $accountPassword),
                ];

            $jobs = [
                ...$jobs,
                new SendPowerCommandJob($deployment->server->id, PowerAction::START),
                new MonitorStateJob($deployment->server->id, State::RUNNING),
            ];

            if (! empty($accountPassword)) {
                $jobs[] = new UpdatePasswordJob($deployment->server->id, $accountPassword);
            }
        } else {
            // For non-Windows, set ciuser/cipassword BEFORE SyncBuildJob uploads the
            // merged cloud-init snippet and regenerates the cloud-init drive.
            $jobs = $deployment->should_create_server
                ? [
                    new BuildServerJob($deployment->server->id, $deployment->template->id),
                    new WaitUntilVmIsCreatedJob($deployment->server->id),
                ]
                : [];

            if (! empty($accountPassword)) {
                $jobs[] = new UpdatePasswordJob($deployment->server->id, $accountPassword);
            }

            $jobs[] = new SyncBuildJob($deployment->server->id, $accountPassword);

            // Then power on once if user wants to start on completion, and bootstrap
            // Vertex tunnel + any linked Pterodactyl installer via QEMU Guest Agent API
            if ($deployment->start_on_completion) {
                $jobs[] = new SendPowerCommandJob($deployment->server->id, PowerAction::START);
                $jobs[] = new MonitorStateJob($deployment->server->id, State::RUNNING);
                $jobs[] = new BootstrapVmViaAgentJob($deployment->server->id);
            }
        }

        // Dedicated job to clear installing status to ready (null)
        $jobs[] = new MarkServerReadyJob($deployment->server->id);

        return $jobs;
    }

    public function getChainedDeleteJobs(Server $server): array
    {
        return [
            new SendPowerCommandJob($server->id, PowerAction::KILL),
            new MonitorStateJob($server->id, State::STOPPED),
            new DeleteServerJob($server->id),
            new WaitUntilVmIsDeletedJob($server->id),
        ];
    }
}
