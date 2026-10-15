<?php



namespace Convoy\Console;

use Convoy\Models\ActivityLog;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Database\Console\PruneCommand;
use Convoy\Console\Commands\Server\ResetUsagesCommand;
use Convoy\Console\Commands\Server\UpdateUsagesCommand;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;
use Convoy\Console\Commands\Maintenance\PruneUsersCommand;
use Convoy\Console\Commands\Server\UpdateRateLimitsCommand;
use Convoy\Console\Commands\Maintenance\PruneOrphanedBackupsCommand;
use Convoy\Console\Commands\Server\RunScheduledBackupsCommand;
use Convoy\Console\Commands\Server\UploadPendingBackupsCommand;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     */
    protected function schedule(Schedule $schedule): void
    {
        $schedule->command('queue:prune-batches')
            ->daily()
            ->withoutOverlapping()
            ->runInBackground();

        if (config('backups.prune_age')) {
            // Every 30 minutes, run the backup pruning command so that any abandoned backups can be deleted.
            $schedule->command(PruneOrphanedBackupsCommand::class)
                ->everyThirtyMinutes()
                ->withoutOverlapping()
                ->runInBackground();
        }

        if (config('activity.prune_days')) {
            $schedule->command(PruneCommand::class, ['--model' => [ActivityLog::class]])
                ->daily()
                ->withoutOverlapping()
                ->runInBackground();
        }

        $schedule->command('horizon:snapshot')
            ->everyFiveMinutes()
            ->withoutOverlapping()
            ->runInBackground();

        $schedule->command(ResetUsagesCommand::class)
            ->daily()
            ->withoutOverlapping()
            ->runInBackground();

        $schedule->command(PruneUsersCommand::class)
            ->daily()
            ->withoutOverlapping()
            ->runInBackground();

        $schedule->command(UpdateUsagesCommand::class)
            ->everyFiveMinutes()
            ->withoutOverlapping()
            ->runInBackground();

        $schedule->command(UpdateRateLimitsCommand::class)
            ->everyTenMinutes()
            ->withoutOverlapping()
            ->runInBackground();

        // Automated cloud backups for PAID servers: runs every round hour (:00).
        // --tier=paid    → only backs up servers marked as paid tier
        // --force        → bypasses the 24h dedup guard so every hourly tick runs
        // --prune-oldest → auto-rotates oldest unlocked backup to prevent disk space stacking
        $schedule->command(RunScheduledBackupsCommand::class, ['--tier=paid', '--force', '--prune-oldest'])
            ->cron('0 * * * *')
            ->withoutOverlapping()
            ->runInBackground();

        // Cloud upload sweep: staggered to :30 so it doesn't collide with ZSTD CPU compression during backup creation at :00.
        // Limit to 5 per hourly run to prevent queue congestion.
        $schedule->command(UploadPendingBackupsCommand::class, ['--limit=5'])
            ->cron('30 * * * *')
            ->withoutOverlapping()
            ->runInBackground();

        // Poll sish admin API in background to update tunnel_port for any server whose tunnel came up
        $schedule->call(function () {
            app(\Convoy\Services\VertexTunnelService::class)->pollAllPendingServers();
        })->everyFiveMinutes()->name('poll-tunnel-ports')->withoutOverlapping()->runInBackground();

        // Automated Free VPS Activity & Recovery Lifecycle check:
        // Runs every 5 minutes to enforce 72h+30m auto-suspension and 48h permanent auto-deletion without churning CPU every minute.
        $schedule->command(\Convoy\Console\Commands\Server\CheckFreeServerActivityCommand::class)
            ->everyFiveMinutes()
            ->withoutOverlapping()
            ->runInBackground();

        // Booster Abuse 24h grace expiration sweep:
        // Automatically freezes (suspends) VMs for users who claimed boost rewards, removed their boost,
        // and exceeded the 24-hour grace window without re-boosting.
        $schedule->call(function () {
            app(\Convoy\Http\Controllers\Bot\BotApiController::class)->freezeExpiredBoosters();
        })->everyFifteenMinutes()->name('freeze-expired-boosters')->withoutOverlapping()->runInBackground();
    }

    /**
     * Register the commands for the application.
     */
    protected function commands(): void
    {
        $this->load(__DIR__.'/Commands');

        //require base_path('routes/console.php');
    }
}

