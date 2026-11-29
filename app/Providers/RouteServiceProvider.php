<?php

namespace Convoy\Providers;

use Convoy\Http\Middleware\AdminAuthenticate;
use Convoy\Http\Middleware\Coterm\CotermAuthenticate;
use Convoy\Models\Server;
use Illuminate\Foundation\Support\Providers\RouteServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Route;

class RouteServiceProvider extends ServiceProvider
{
    /**
     * The path to the "home" route for your application.
     *
     * Typically, users are redirected here after authentication.
     *
     * @var string
     */
    public const HOME = '/';

    /**
     * Define your route model bindings, pattern filters, and other route configuration.
     */
    public function boot(): void
    {
        Route::bind('server', function ($value) {
            return Server::query()
                ->where('uuid_short', $value)
                ->orWhere('uuid', $value)
                ->when(is_numeric($value), function ($query) use ($value) {
                    return $query->orWhere('id', (int) $value);
                })
                ->firstOrFail();
        });

        $this->routes(function () {
            Route::middleware('web')->group(function () {
                Route::get('/locales/locale.json', \Convoy\Http\Controllers\Base\LocaleController::class)->where('namespace', '.*');
                Route::get('/api/announcement-status', [\Convoy\Http\Controllers\Client\IndexController::class, 'announcementStatus']);
                Route::get('/api/terminal-mode', [\Convoy\Http\Controllers\Client\IndexController::class, 'terminalMode']);
                Route::get('/api/maintenance-status', [\Convoy\Http\Controllers\Client\IndexController::class, 'maintenanceStatus']);

                // Social Auth Routes (Accessible to all users for linking / OAuth login)
                Route::get('/auth/login/{provider}', [\Convoy\Http\Controllers\Auth\SocialLoginController::class, 'redirect']);
                Route::get('/auth/login/{provider}/callback', [\Convoy\Http\Controllers\Auth\SocialLoginController::class, 'callback']);
                Route::get('/auth/social/{provider}/redirect', [\Convoy\Http\Controllers\Auth\SocialLoginController::class, 'redirect']);
                Route::get('/auth/social/{provider}/callback', [\Convoy\Http\Controllers\Auth\SocialLoginController::class, 'callback']);

                // Email Verification signed route
                Route::get('/email/verify/{id}/{hash}', [\Convoy\Http\Controllers\Auth\EmailVerificationController::class, 'verify'])
                    ->name('verification.verify');

                Route::middleware('guest')->group(base_path('routes/auth.php'));

                // EON Device Authorization Web UI (must be registered BEFORE routes/base.php catch-all)
                Route::get('/device', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'verifyDeviceView'])->name('eon.device.verify');
                Route::post('/device/approve', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'approveDeviceCode'])
                    ->middleware(['throttle:15,1'])
                    ->name('eon.device.approve');

                Route::middleware(['auth.session'])
                    ->group(base_path('routes/base.php'));

                Route::middleware(['auth'])->prefix('/api/client')
                    ->as('client.')
                    ->scopeBindings()
                    ->group(base_path('routes/api-client.php'));

                // Pterodactyl auto-deploy — authenticated client routes
                Route::middleware(['auth'])->prefix('/api/client/deploy')->group(function () {
                    Route::get('/pterodactyl/check-subdomain',
                        [\Convoy\Http\Controllers\Client\PterodactylDeployController::class, 'checkSubdomain']
                    )->name('client.deploy.pterodactyl.check-subdomain');

                    Route::post('/pterodactyl',
                        [\Convoy\Http\Controllers\Client\PterodactylDeployController::class, 'store']
                    )->name('client.deploy.pterodactyl.store');

                    Route::get('/pterodactyl/{deploy}',
                        [\Convoy\Http\Controllers\Client\PterodactylDeployController::class, 'show']
                    )->name('client.deploy.pterodactyl.show');
                });

                Route::middleware(['auth', AdminAuthenticate::class])
                    ->prefix('/api/admin')
                    ->as('admin.')
                    ->scopeBindings()
                    ->group(base_path('routes/api-admin.php'));

                // Discord Bot API — secured by BotApiAuthenticate (shared secret)
                Route::middleware([\Convoy\Http\Middleware\BotApiAuthenticate::class])
                    ->prefix('/api/bot')
                    ->as('bot.')
                    ->group(base_path('routes/api-bot.php'));
            });

            Route::prefix('api/public')
                ->middleware(['api', 'throttle:60,1'])
                ->as('public.')
                ->group(base_path('routes/api-public.php'));

            Route::middleware(['api'])->group(function () {
                Route::prefix('/api/eon')->group(function () {
                    Route::post('/login', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'login'])
                        ->middleware(['throttle:10,1']);
                    Route::post('/device/code', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'requestDeviceCode'])
                        ->middleware(['throttle:20,1']);
                    Route::post('/device/token', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'pollDeviceToken'])
                        ->middleware(['throttle:60,1']);

                    Route::middleware(['auth:sanctum'])->group(function () {
                        Route::get('/me', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'me']);
                        Route::post('/chat/completions', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'chatCompletions']);
                    });
                });

                // RFC 8628 /api/cli/device/* compatibility routes
                Route::prefix('/api/cli/device')->group(function () {
                    Route::post('/code', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'requestDeviceCode'])
                        ->middleware(['throttle:20,1']);
                    Route::post('/token', [\Convoy\Http\Controllers\Api\EonIntegrationController::class, 'pollDeviceToken'])
                        ->middleware(['throttle:60,1']);
                });
                Route::middleware(['auth:sanctum', AdminAuthenticate::class])
                    ->prefix('/api/application')
                    ->as('application.')
                    ->scopeBindings()
                    ->group(base_path('routes/api-application.php'));

                Route::middleware([CotermAuthenticate::class])
                    ->prefix('/api/coterm')
                    ->as('coterm.')
                    ->scopeBindings()
                    ->group(base_path('routes/api-coterm.php'));

                // Pterodactyl deploy webhook — called by the VM after install.
                // Placed under 'api' middleware (no CSRF, no session) because the VM
                // has neither. Auth is via deploy_secret body field + hash_equals().
                Route::post('/api/deploy/pterodactyl/webhook',
                    [\Convoy\Http\Controllers\PterodactylWebhookController::class, 'handle']
                )->middleware('throttle:10,1')->name('deploy.pterodactyl.webhook');

                // Encrypted Incus Bot + VMGuard bundle download & completion webhook
                Route::get('/api/deploy/incus-bot/bundle',
                    [\Convoy\Http\Controllers\IncusBotWebhookController::class, 'bundle']
                )->middleware('throttle:20,1')->name('deploy.incus-bot.bundle');

                Route::post('/api/deploy/incus-bot/webhook',
                    [\Convoy\Http\Controllers\IncusBotWebhookController::class, 'handle']
                )->middleware('throttle:10,1')->name('deploy.incus-bot.webhook');
            });
        });
    }
}
