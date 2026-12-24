<?php

use Convoy\Http\Controllers\Client;
use Convoy\Http\Middleware\Activity\ServerSubject;
use Convoy\Http\Middleware\Client\Server\AuthenticateServerAccess;
use Illuminate\Support\Facades\Route;

Route::get('/servers', [Client\IndexController::class, 'index']);
Route::get('/announcement-status', [Client\IndexController::class, 'announcementStatus']);
Route::get('/maintenance-status', [Client\IndexController::class, 'maintenanceStatus']);
Route::get('/page-visibility', [Client\IndexController::class, 'pageVisibilityStatus']);
Route::get('/terminal-mode', [Client\IndexController::class, 'terminalMode']);
Route::get('/app-install-status', [Client\IndexController::class, 'appInstallStatus']);


Route::prefix('/credits')->middleware('page.visible:billing')->group(function () {
    Route::get('/', [Client\CreditsController::class, 'index']);
    Route::post('/topup', [Client\CreditsController::class, 'topup']);
});

Route::prefix('/earn')->middleware('page.visible:earn')->group(function () {
    Route::get('/status', [Client\EarnBoltsController::class, 'status']);
    Route::post('/claim', [Client\EarnBoltsController::class, 'claimReward']);
    Route::post('/connect-discord', [Client\EarnBoltsController::class, 'connectDiscord']);
});

/*
|--------------------------------------------------------------------------
| Daily Wheel, Reward Inventory (Loot Bag) & 11 Days to 2027 Event
|--------------------------------------------------------------------------
*/
Route::prefix('/rewards')->group(function () {
    Route::get('/wheel/status', [Client\RewardsController::class, 'wheelStatus'])->middleware('page.visible:rewards');
    Route::post('/wheel/spin', [Client\RewardsController::class, 'spinWheel'])->middleware(['page.visible:rewards', 'throttle:12,1']);
    Route::get('/feed', [Client\RewardsController::class, 'feed'])->middleware(['page.visible:rewards,event_2027', 'throttle:30,1']);
    Route::get('/inventory', [Client\RewardsController::class, 'inventory'])->middleware('page.visible:rewards,event_2027');
    Route::post('/inventory/{id}/redeem', [Client\RewardsController::class, 'redeemItem'])->middleware(['page.visible:rewards,event_2027', 'throttle:20,1']);
    Route::post('/admin/preview', [Client\RewardsController::class, 'adminPreview'])->middleware('page.visible:rewards,event_2027');
});

Route::prefix('/events/2027')->middleware('page.visible:event_2027')->group(function () {
    Route::get('/status', [Client\RewardsController::class, 'adventStatus']);
    Route::post('/open/{day}', [Client\RewardsController::class, 'openAdventDay'])->middleware('throttle:15,1');
});

/*
|--------------------------------------------------------------------------
| Vertex Sites Addon (JSON-Editable Websites Hosted on Cloudflare)
|--------------------------------------------------------------------------
*/
Route::prefix('/sites')->middleware('page.visible:sites')->group(function () {
    Route::get('/', [Client\SiteBuilderController::class, 'index']);
    Route::get('/check-slug', [Client\SiteBuilderController::class, 'checkSlug']);
    Route::post('/unlock-slot', [Client\SiteBuilderController::class, 'unlockSlot']);
    Route::get('/unlock-status', [Client\SiteBuilderController::class, 'getUnlockStatus']);
    Route::post('/unlock/start', [Client\SiteBuilderController::class, 'startUnlock']);
    Route::post('/', [Client\SiteBuilderController::class, 'store']);
    Route::put('/{uuid}', [Client\SiteBuilderController::class, 'update']);
    Route::post('/{uuid}/publish', [Client\SiteBuilderController::class, 'publish']);
    Route::post('/{uuid}/unpublish', [Client\SiteBuilderController::class, 'unpublish']);
    Route::delete('/{uuid}', [Client\SiteBuilderController::class, 'destroy']);
    Route::post('/{uuid}/domain', [Client\SiteBuilderController::class, 'attachDomain']);
    Route::post('/{uuid}/domain/verify', [Client\SiteBuilderController::class, 'verifyDomain']);
    Route::delete('/{uuid}/domain', [Client\SiteBuilderController::class, 'unlinkDomain']);
    Route::post('/{uuid}/media/presign', [Client\SiteBuilderController::class, 'presignMediaUpload']);
    Route::get('/{uuid}/submissions', [Client\SiteBuilderController::class, 'submissions']);
});

Route::prefix('/account')->group(function () {
    Route::get('/', [Client\AccountController::class, 'index']);
    Route::post('/profile', [Client\AccountController::class, 'updateProfile']);
    Route::post('/unlink', [Client\AccountController::class, 'unlinkProvider']);
    Route::post('/redeem', [Client\AccountController::class, 'redeemPromoCode']);
    Route::post('/resend-verification', [\Convoy\Http\Controllers\Auth\EmailVerificationController::class, 'resend']);
});

Route::post('/email/resend-verification', [\Convoy\Http\Controllers\Auth\EmailVerificationController::class, 'resend']);

Route::get('/plans', [Client\ServerDeployController::class, 'getOptions']);
Route::post('/deploy', [Client\ServerDeployController::class, 'deploy']);
Route::get('/deploy/incus-bot/unlock-status', [Client\Servers\ServerAppsController::class, 'getPreDeployIncusBotUnlock']);
Route::post('/deploy/incus-bot/unlock/start', [Client\Servers\ServerAppsController::class, 'startPreDeployIncusBotUnlock']);
Route::delete('/servers/{uuid}', [Client\ServerDeployController::class, 'destroy']);
Route::post('/servers/{id}/renew', [Client\ServerDeployController::class, 'renew']);
Route::get('/servers/{id}/upgrade-options', [Client\ServerUpgradeController::class, 'getUpgradeOptions']);
Route::post('/servers/{id}/upgrade', [Client\ServerUpgradeController::class, 'upgrade']);
Route::post('/servers/{id}/activity/start', [Client\ServerActivityController::class, 'startSession']);
Route::post('/servers/{id}/activity/claim-code', [Client\ServerActivityController::class, 'claimCode']); // deprecated — returns 410
Route::get('/servers/{id}/activity/status', [Client\ServerActivityController::class, 'getStatus']);
Route::get('/servers/{id}/activity/session-status', [Client\ServerActivityController::class, 'sessionStatus']);
Route::post('/activity/verify', [Client\ServerActivityController::class, 'verifyCallback']);
Route::post('/activity/landing-ping', [Client\ServerActivityController::class, 'recordLanding']);

Route::prefix('/servers/{server}')->middleware(
    [ServerSubject::class, AuthenticateServerAccess::class],
)->group(function () {
    Route::get('/', [Client\Servers\ServerController::class, 'index'])->name('servers.show');
    Route::get('/details', [Client\Servers\ServerController::class, 'details']);
    Route::get('/upgrade-options', [Client\ServerUpgradeController::class, 'getUpgradeOptions']);
    Route::post('/upgrade', [Client\ServerUpgradeController::class, 'upgrade']);

    Route::get('/state', [Client\Servers\ServerController::class, 'getState'])->name('servers.state');
    Route::patch('/state', [Client\Servers\ServerController::class, 'updateState']);

    Route::post(
        '/create-console-session', [Client\Servers\ServerController::class, 'createConsoleSession'],
    );
    Route::post(
        '/create-sshx-session', [Client\Servers\ServerController::class, 'createSshxSession'],
    );
    Route::post(
        '/sshx-webhook', [Client\Servers\ServerController::class, 'sshxWebhook'],
    );

    Route::prefix('/backups')->group(function () {
        Route::get('/', [Client\Servers\BackupController::class, 'index']);
        Route::post('/', [Client\Servers\BackupController::class, 'store']);
        Route::get('/{backup}/download', [Client\Servers\BackupController::class, 'download']);
        Route::post('/{backup}/restore', [Client\Servers\BackupController::class, 'restore']);
        Route::delete('/{backup}', [Client\Servers\BackupController::class, 'destroy']);
    });

    Route::prefix('/apps/pterodactyl')->group(function () {
        Route::get('/', [Client\Servers\ServerAppsController::class, 'showPterodactyl']);
        Route::get('/preflight', [Client\Servers\ServerAppsController::class, 'preflightPterodactyl']);
        Route::get('/check-subdomain', [Client\Servers\ServerAppsController::class, 'checkPterodactylSubdomain']);
        Route::post('/', [Client\Servers\ServerAppsController::class, 'installPterodactyl']);
        Route::post('/resume', [Client\Servers\ServerAppsController::class, 'resumePterodactyl']);
    });

    Route::prefix('/apps/incus-bot')->group(function () {
        Route::get('/', [Client\Servers\ServerAppsController::class, 'showIncusBot']);
        Route::get('/preflight', [Client\Servers\ServerAppsController::class, 'preflightIncusBot']);
        Route::post('/unlock/start', [Client\Servers\ServerAppsController::class, 'startIncusBotUnlock']);
        Route::post('/', [Client\Servers\ServerAppsController::class, 'installIncusBot']);
    });

    Route::prefix('/settings')->group(function () {
        Route::post('/rename', [Client\Servers\SettingsController::class, 'rename']);
        Route::get(
            '/template-groups', [Client\Servers\SettingsController::class, 'getTemplateGroups'],
        );
        Route::post('/reinstall', [Client\Servers\SettingsController::class, 'reinstall']);

        Route::get(
            '/hardware/boot-order', [Client\Servers\SettingsController::class, 'getBootOrder'],
        );
        Route::put(
            '/hardware/boot-order', [Client\Servers\SettingsController::class, 'updateBootOrder'],
        );

        Route::get('/hardware/isos', [Client\Servers\SettingsController::class, 'getMedia']);
        Route::post(
            '/hardware/isos/{iso}/mount', [Client\Servers\SettingsController::class, 'mountMedia'],
        )->withoutScopedBindings();
        Route::post(
            '/hardware/isos/{iso}/unmount',
            [Client\Servers\SettingsController::class, 'unmountMedia'],
        )->withoutScopedBindings();

        Route::get('/network', [Client\Servers\SettingsController::class, 'getNetworkSettings']);
        Route::put('/network', [Client\Servers\SettingsController::class, 'updateNetworkSettings']);

        Route::get('/auth', [Client\Servers\SettingsController::class, 'getAuthSettings']);
        Route::put('/auth', [Client\Servers\SettingsController::class, 'updateAuthSettings']);
    });
});

/*
|--------------------------------------------------------------------------
| Reseller Portal & Payment Links Routes
|--------------------------------------------------------------------------
*/
Route::prefix('/reseller')->middleware(['page.visible:reseller', \Convoy\Http\Middleware\AuthenticateReseller::class])->group(function () {
    Route::get('/overview', [Client\Reseller\ResellerController::class, 'overview']);
    Route::get('/plans', [Client\Reseller\ResellerController::class, 'getPlans']);
    Route::post('/plans', [Client\Reseller\ResellerController::class, 'savePlanMarkup']);
    Route::get('/links', [Client\Reseller\ResellerController::class, 'getPaymentLinks']);
    Route::post('/links', [Client\Reseller\ResellerController::class, 'createPaymentLink']);
    Route::post('/withdraw', [Client\Reseller\ResellerController::class, 'withdraw']);
    Route::get('/withdrawals', [Client\Reseller\ResellerController::class, 'getWithdrawals']);
    Route::get('/storefront', [Client\Reseller\ResellerController::class, 'getStorefront']);
    Route::post('/storefront', [Client\Reseller\ResellerController::class, 'saveStorefront']);
    Route::post('/storefront/rotate-token', [Client\Reseller\ResellerController::class, 'rotateStorefrontToken']);
    Route::get('/nodes', [Client\Reseller\ResellerController::class, 'getNodes']);

    // ─── Mini Panel Customer Token Management ─────────────────────────────────
    Route::get('/mini-panel-tokens', [Client\Reseller\MiniPanelController::class, 'listTokens']);
    Route::post('/mini-panel-token', [Client\Reseller\MiniPanelController::class, 'generate']);
    Route::delete('/mini-panel-token/{token}', [Client\Reseller\MiniPanelController::class, 'revoke']);
});


/*
|--------------------------------------------------------------------------
| Public Reseller Checkout, Storefront & Mini Panel Routes (Unauthenticated & CSRF Exempt)
|--------------------------------------------------------------------------
*/
Route::withoutMiddleware(['auth', 'auth:sanctum', 'verified', \Illuminate\Foundation\Http\Middleware\VerifyCsrfToken::class])->group(function () {
    Route::get('/pay/{uuid}', [Client\Reseller\PublicPaymentLinkController::class, 'show']);
    Route::get('/pay/{uuid}/status', [Client\Reseller\PublicPaymentLinkController::class, 'status']);
    Route::post('/pay/{uuid}/nowpayments-payment', [Client\Reseller\PublicPaymentLinkController::class, 'createInPagePayment']);
    Route::post('/pay/{uuid}/nowpayments-invoice', [Client\Reseller\PublicPaymentLinkController::class, 'createHostedInvoice']);
    Route::post('/pay/{uuid}', [Client\Reseller\PublicPaymentLinkController::class, 'pay']);

    /*
    |--------------------------------------------------------------------------
    | Public White-Label Storefront API (Anti-Tamper)
    |--------------------------------------------------------------------------
    */
    Route::get('/storefront/{identifier}', [Client\Reseller\PublicStorefrontController::class, 'getStorefrontData']);
    Route::post('/storefront/{identifier}/order', [Client\Reseller\PublicStorefrontController::class, 'createStorefrontOrder']);

    /*
    |--------------------------------------------------------------------------
    | Mini Panel — Public Token-Based VPS Management
    | No auth cookie needed — the token IS the authentication.
    |--------------------------------------------------------------------------
    */
    Route::prefix('/mini-panel/{token}')->group(function () {
        Route::get('/',         [Client\Reseller\MiniPanelController::class, 'show']);
        Route::get('/state',    [Client\Reseller\MiniPanelController::class, 'state']);
        Route::post('/power',   [Client\Reseller\MiniPanelController::class, 'power']);
        Route::post('/console', [Client\Reseller\MiniPanelController::class, 'console']);
    });

    /*
    |--------------------------------------------------------------------------
    | Payment Gateway Webhooks (no auth, CSRF exempt — verified by HMAC signature)
    |--------------------------------------------------------------------------
    */
    Route::post('/webhooks/nowpayments', [Client\Reseller\NowPaymentsWebhookController::class, 'handle']);

    /*
    |--------------------------------------------------------------------------
    | Vertex Sites Public Template Gallery & Worker Form Ingest
    |--------------------------------------------------------------------------
    */
    Route::get('/public/site-templates', [Client\SiteBuilderController::class, 'publicTemplates']);
    Route::post('/webhooks/site-submit/{uuid}', [Client\SiteBuilderController::class, 'ingestSubmissionWebhook']);
});



