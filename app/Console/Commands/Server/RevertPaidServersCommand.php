<?php

namespace Convoy\Console\Commands\Server;

use Convoy\Models\Server;
use Illuminate\Console\Command;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class RevertPaidServersCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'server:revert-paid-tier
                            {--dry-run : Preview actions without modifying database}
                            {--exclude-resellers : Exclude legitimate paid reseller instances from being reverted}
                            {--server= : Revert a specific server ID only}
                            {--all : Revert all paid servers unconditionally}
                            {--hours=72 : Hours of activity renewal time to grant reverted free servers}';

    /**
     * The console command description.
     */
    protected $description = 'Revert paid tier servers to free tier and initialize the 72-hour activity countdown timer.';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $dryRun           = (bool) $this->option('dry-run');
        $excludeResellers = (bool) $this->option('exclude-resellers');
        $serverId         = $this->option('server');
        $forceAll         = (bool) $this->option('all');
        $hours            = max(1, (int) $this->option('hours'));

        $this->info('─────────────────────────────────────────────────────────────────');
        $this->info('  Vertex Panel: Revert Paid Tier to Free Tier Tool' . ($dryRun ? ' (DRY RUN)' : ''));
        $this->info('─────────────────────────────────────────────────────────────────');

        $query = Server::where('plan_tier', 'paid');

        if ($serverId) {
            $query->where('id', (int) $serverId);
        }

        if ($excludeResellers) {
            $query->where(function ($q) {
                $q->whereNull('description')
                  ->orWhere(function ($sub) {
                      $sub->where('description', 'not like', '%(Reseller VPS)%')
                          ->where('description', 'not like', '%(Reseller Partner VPS)%');
                  });
            });
        }

        $paidServers = $query->get();

        if ($paidServers->isEmpty()) {
            $this->info('No paid servers found matching the specified criteria.');
        } else {
            $this->warn("Found {$paidServers->count()} server(s) currently marked as 'paid' tier.");

            if (!$forceAll && !$dryRun && !$serverId) {
                if (!$this->confirm("Are you sure you want to revert these {$paidServers->count()} server(s) to 'free' tier?", true)) {
                    $this->line('Operation aborted by user.');
                    return 0;
                }
            }

            $revertedCount = 0;
            $now = Carbon::now();
            $newActivityExpiry = $now->copy()->addHours($hours);

            foreach ($paidServers as $server) {
                $this->line("-> Processing Server #{$server->id} ('{$server->name}', Hostname: {$server->hostname}, User ID: {$server->user_id})...");

                if ($dryRun) {
                    $this->line("   [DRY RUN] Would change plan_tier: paid -> free, activity_expires_at: NULL -> {$newActivityExpiry->toDateTimeString()}");
                    $revertedCount++;
                    continue;
                }

                try {
                    DB::transaction(function () use ($server, $newActivityExpiry) {
                        $server->plan_tier = 'free';
                        $server->activity_expires_at = $newActivityExpiry;
                        $server->expires_at = $newActivityExpiry;
                        $server->reactivation_codes_completed = 0;
                        $server->save();
                    });

                    $revertedCount++;
                    $this->info("   [OK] Server #{$server->id} successfully reverted to free tier (+{$hours}h activity window).");
                } catch (Throwable $e) {
                    $this->error("   [ERROR] Failed reverting server #{$server->id}: " . $e->getMessage());
                    Log::error("Failed reverting server #{$server->id} to free tier: " . $e->getMessage());
                }
            }

            $this->info("Completed: {$revertedCount} server(s) processed.");
        }

        // Also check if any existing free-tier servers have NULL activity_expires_at
        $nullActivityQuery = Server::where(function ($q) {
            $q->where('plan_tier', 'free')->orWhereNull('plan_tier');
        })->whereNull('activity_expires_at');

        $nullCount = $nullActivityQuery->count();
        if ($nullCount > 0) {
            $this->line('');
            $this->warn("Found {$nullCount} free-tier server(s) with NULL activity expiration timer.");

            if ($dryRun) {
                $this->line("   [DRY RUN] Would initialize activity_expires_at to +{$hours} hours for {$nullCount} server(s).");
            } else {
                $affected = $nullActivityQuery->update([
                    'activity_expires_at' => Carbon::now()->addHours($hours),
                    'expires_at'          => Carbon::now()->addHours($hours),
                ]);
                $this->info("   [OK] Initialized activity expiration for {$affected} free server(s).");
            }
        }

        $this->info('─────────────────────────────────────────────────────────────────');
        $this->info('Done.');

        return 0;
    }
}

