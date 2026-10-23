<?php



namespace Convoy\Providers;

use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;
use Convoy\Models\PersonalAccessToken;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);

        if (!class_exists('App\Models\Server', false)) {
            class_alias(\Convoy\Models\Server::class, 'App\Models\Server');
        }
        if (!class_exists('App\Services\VertexTunnelService', false)) {
            class_alias(\Convoy\Services\VertexTunnelService::class, 'App\Services\VertexTunnelService');
        }

        // Fix Horizon 5.28+ mismatch with Laravel 11.28+:
        // Horizon's work command extends Illuminate\Queue\Console\WorkCommand, which attempts
        // to read $this->option('stop-when-empty-for'). If undefined on the command definition,
        // Symfony Console throws an unhandled InvalidArgumentException and kills all Horizon workers.
        \Illuminate\Console\Application::starting(function ($artisan) {
            try {
                if ($artisan->has('horizon:work')) {
                    $cmd = $artisan->find('horizon:work');
                    if (!$cmd->getDefinition()->hasOption('stop-when-empty-for')) {
                        $cmd->addOption(
                            'stop-when-empty-for',
                            null,
                            \Symfony\Component\Console\Input\InputOption::VALUE_OPTIONAL,
                            'The number of seconds to wait before stopping after the queue is empty',
                            0
                        );
                    }
                }
            } catch (\Throwable) {}
        });

        // Register the Google Drive Flysystem adapter.
        // Supports both:
        // 1. Service Account JSON (GDRIVE_SERVICE_ACCOUNT_PATH)
        // 2. Personal OAuth 2.0 (GDRIVE_CLIENT_ID, GDRIVE_CLIENT_SECRET, GDRIVE_REFRESH_TOKEN)
        Storage::extend('google', function ($app, $config) {
            $options = [];

            if (!empty($config['teamDriveId'] ?? null)) {
                $options['teamDriveId'] = $config['teamDriveId'];
            }

            // Service account credentials take priority if explicitly provided and exists on disk.
            if (!empty($config['serviceAccountCredentials'] ?? null)
                && file_exists($config['serviceAccountCredentials'])
            ) {
                $client = new \Google\Client();
                $client->setAuthConfig($config['serviceAccountCredentials']);
                $client->addScope(\Google\Service\Drive::DRIVE);
                $client->setApplicationName('Convoy Panel');
            } elseif (!empty($config['clientId'] ?? null) && !empty($config['refreshToken'] ?? null)) {
                $client = new \Google\Client();
                $client->setClientId($config['clientId']);
                $client->setClientSecret($config['clientSecret'] ?? '');
                $client->refreshToken($config['refreshToken']);
                $client->addScope(\Google\Service\Drive::DRIVE);
                $client->setApplicationName('Convoy Panel');
            } else {
                $client = new \Google\Client();
                $client->setClientId($config['clientId'] ?? '');
                $client->setClientSecret($config['clientSecret'] ?? '');
                $client->refreshToken($config['refreshToken'] ?? '');
            }

            $service = new \Google\Service\Drive($client);
            $adapter = new \Masbug\Flysystem\GoogleDriveAdapter(
                $service,
                $config['folderId'] ?? 'convoy-backups',
                $options
            );
            $driver = new \League\Flysystem\Filesystem($adapter);

            return new FilesystemAdapter($driver, $adapter);
        });
    }
}
