<?php

use Convoy\Http\Controllers\Admin;
use Convoy\Http\Middleware\Admin\Server\ValidateServerStatusMiddleware;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Overview Controller Route
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/overview
|
*/
Route::get('/overview', Admin\OverviewController::class);
Route::get('/settings/announcement', [Admin\AdminSettingsController::class, 'getAnnouncementSetting']);
Route::post('/settings/announcement', [Admin\AdminSettingsController::class, 'updateAnnouncementSetting']);
Route::get('/settings/terminal', [Admin\AdminSettingsController::class, 'getTerminalSetting']);
Route::post('/settings/terminal', [Admin\AdminSettingsController::class, 'updateTerminalSetting']);
Route::get('/settings/maintenance', [Admin\AdminSettingsController::class, 'getMaintenanceSettings']);
Route::post('/settings/maintenance', [Admin\AdminSettingsController::class, 'updateMaintenanceSettings']);
Route::get('/settings/page-visibility', [Admin\AdminSettingsController::class, 'getPageVisibilitySettings']);
Route::post('/settings/page-visibility', [Admin\AdminSettingsController::class, 'updatePageVisibilitySettings']);
Route::get('/settings/credits', [Admin\AdminSettingsController::class, 'getCreditsSettings']);
Route::post('/settings/credits', [Admin\AdminSettingsController::class, 'updateCreditsSettings']);
Route::get('/settings/app-install', [Admin\AdminSettingsController::class, 'getAppInstallSetting']);
Route::post('/settings/app-install', [Admin\AdminSettingsController::class, 'updateAppInstallSetting']);
Route::get('/settings/earn-awards', [Admin\AdminSettingsController::class, 'getEarnAwardsSettings']);
Route::post('/settings/earn-awards', [Admin\AdminSettingsController::class, 'updateEarnAwardsSettings']);
Route::get('/settings/free-activity', [Admin\AdminSettingsController::class, 'getFreeServerActivitySettings']);
Route::post('/settings/free-activity', [Admin\AdminSettingsController::class, 'updateFreeServerActivitySettings']);
Route::get('/settings/2x-event', [Admin\AdminSettingsController::class, 'get2xEventSettings']);
Route::post('/settings/2x-event/stop', [Admin\AdminSettingsController::class, 'stop2xEvent']);
Route::get('/settings/website', [Admin\AdminWebsiteController::class, 'index']);
Route::post('/settings/website', [Admin\AdminWebsiteController::class, 'update']);
Route::post('/settings/website/sync', [Admin\AdminWebsiteController::class, 'sync']);
Route::get('/settings/website/domain-policy', [Admin\AdminWebsiteController::class, 'domainPolicyIndex']);
Route::post('/settings/website/domain-policy', [Admin\AdminWebsiteController::class, 'domainPolicyUpdate']);
Route::post('/settings/website/domain-policy/test', [Admin\AdminWebsiteController::class, 'domainPolicyTest']);
Route::get('/settings/website/sites', [Admin\AdminWebsiteController::class, 'listSites']);
Route::post('/settings/website/sites/{uuid}/suspend', [Admin\AdminWebsiteController::class, 'suspendSite']);
Route::post('/settings/website/sites/{uuid}/unsuspend', [Admin\AdminWebsiteController::class, 'unsuspendSite']);
Route::delete('/settings/website/sites/{uuid}', [Admin\AdminWebsiteController::class, 'deleteSite']);


/*
|--------------------------------------------------------------------------
| Location Controller Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/locations
|
*/
Route::prefix('/locations')->group(function () {
    Route::get('/', [Admin\LocationController::class, 'index']);
    Route::post('/', [Admin\LocationController::class, 'store']);

    Route::prefix('/{location}')->group(function () {
        Route::put('/', [Admin\LocationController::class, 'update']);
        Route::delete('/', [Admin\LocationController::class, 'destroy']);
    });
});

/*
|--------------------------------------------------------------------------
| Node Controller Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/nodes
|
*/
Route::prefix('/nodes')->group(function () {
    Route::get('/', [Admin\Nodes\NodeController::class, 'index']);
    Route::post('/', [Admin\Nodes\NodeController::class, 'store']);

    Route::prefix('/{node}')->group(function () {
        Route::get('/', [Admin\Nodes\NodeController::class, 'show']);
        Route::put('/', [Admin\Nodes\NodeController::class, 'update']);
        Route::delete('/', [Admin\Nodes\NodeController::class, 'destroy']);
        Route::post('/reset-root-password', [Admin\Nodes\NodeController::class, 'resetRootPassword']);
        Route::post('/create-admin-user', [Admin\Nodes\NodeController::class, 'createPveAdminUser']);
        Route::post('/toggle-relocation', [Admin\Nodes\NodeController::class, 'toggleRelocation']);

        /*
        |--------------------------------------------------------------------------
        | Node ISOs Controller Routes
        |--------------------------------------------------------------------------
        |
        | Endpoint: /api/admin/nodes/{node}/isos
        |
        */
        Route::resource('/isos', Admin\Nodes\IsoController::class)
             ->only(['index', 'store', 'update', 'destroy']);

        /*
        |--------------------------------------------------------------------------
        | Node Templates Controller Routes
        |--------------------------------------------------------------------------
        |
        | Endpoint: /api/admin/nodes/{node}/template-groups
        |
        */
        Route::post('/copy-templates', [Admin\Nodes\TemplateGroupController::class, 'copyTemplates']);

        Route::prefix('/template-groups')->group(function () {
            Route::get('/', [Admin\Nodes\TemplateGroupController::class, 'index']);
            Route::post('/', [Admin\Nodes\TemplateGroupController::class, 'store']);
            Route::post(
                '/reorder', [Admin\Nodes\TemplateGroupController::class, 'updateOrder'],
            );
            Route::post(
                '/copy', [Admin\Nodes\TemplateGroupController::class, 'copyTemplates'],
            );

            Route::prefix('/{template_group}')->group(function () {
                Route::put('/', [Admin\Nodes\TemplateGroupController::class, 'update']);
                Route::delete('/', [Admin\Nodes\TemplateGroupController::class, 'destroy']);
                Route::prefix('/templates')->group(function () {
                    Route::get('/', [Admin\Nodes\TemplateController::class, 'index']);
                    Route::post('/', [Admin\Nodes\TemplateController::class, 'store']);
                    Route::post('/bulk', [Admin\Nodes\TemplateController::class, 'bulkCreate']);
                    Route::post(
                        '/reorder',
                        [Admin\Nodes\TemplateController::class, 'updateOrder'],
                    );

                    Route::get('/{template}', [Admin\Nodes\TemplateController::class, 'show']);
                    Route::delete('/{template}', [Admin\Nodes\TemplateController::class, 'destroy'],
                    );
                });

                Route::resource('templates', Admin\Nodes\TemplateController::class)
                     ->only(['index', 'store', 'update', 'destroy']);
            });
        });

        /*
        |--------------------------------------------------------------------------
        | Node Addresses Controller Routes
        |--------------------------------------------------------------------------
        |
        | Endpoint: /api/admin/nodes/{node}/addresses
        |
        */
        Route::get('/addresses', [Admin\Nodes\AddressController::class, 'index']);

        /*
         |--------------------------------------------------------------------------
         | Node Helpers Routes
         |--------------------------------------------------------------------------
         */
        Route::get('/tools/query-remote-file', [Admin\Nodes\IsoController::class, 'queryLink']);
    });
});

/*
|--------------------------------------------------------------------------
| Server Controller Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/servers
|
*/
Route::prefix('/servers')->group(function () {
    Route::get('/', [Admin\ServerController::class, 'index']);
    Route::post('/', [Admin\ServerController::class, 'store']);
    Route::post('/bulk-delete', [Admin\ServerController::class, 'bulkDelete']);
    Route::post('/trigger-backups', [Admin\ServerController::class, 'triggerBackups']);

    // CEO-only Proxmox VM Adoption & Account Binding
    Route::prefix('/adopt')->group(function () {
        Route::get('/search', [Admin\ServerAdoptionController::class, 'searchArchives']);
        Route::post('/inspect', [Admin\ServerAdoptionController::class, 'inspectVm']);
        Route::post('/execute', [Admin\ServerAdoptionController::class, 'adoptVm']);
    });

    Route::group(['prefix' => '/{server}', 'middleware' => ValidateServerStatusMiddleware::class],
        function () {
            Route::get('/', [Admin\ServerController::class, 'show'])->withoutMiddleware(
                ValidateServerStatusMiddleware::class,
            );
            Route::patch('/', [Admin\ServerController::class, 'update'])->withoutMiddleware(ValidateServerStatusMiddleware::class);
            Route::post('/tier', [Admin\ServerController::class, 'setTier'])->withoutMiddleware(
                ValidateServerStatusMiddleware::class,
            );
            Route::delete('/', [Admin\ServerController::class, 'destroy'])->withoutMiddleware(
                ValidateServerStatusMiddleware::class,
            );

            Route::prefix('/settings')->group(function () {
                Route::patch('/build', [Admin\ServerController::class, 'updateBuild']);

                Route::post('/suspend', [Admin\ServerController::class, 'suspend']);
                Route::post('/unsuspend', [Admin\ServerController::class, 'unsuspend']);
            });
        });
});

/*
|--------------------------------------------------------------------------
| Address Pool Controller Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/address-pools
|
*/
Route::prefix('/address-pools')->group(function () {
    Route::get('/', [Admin\AddressPools\AddressPoolController::class, 'index']);
    Route::post('/', [Admin\AddressPools\AddressPoolController::class, 'store']);

    Route::prefix('/{address_pool}')->group(function () {
        Route::get('/', [Admin\AddressPools\AddressPoolController::class, 'show']);
        Route::put('/', [Admin\AddressPools\AddressPoolController::class, 'update']);
        Route::delete('/', [Admin\AddressPools\AddressPoolController::class, 'destroy']);
        Route::get(
            '/attached-nodes',
            [Admin\AddressPools\AddressPoolController::class, 'getAttachedNodes'],
        );

        Route::prefix('/addresses')->group(function () {
            Route::get('/', [Admin\AddressPools\AddressController::class, 'index']);
            Route::post('/', [Admin\AddressPools\AddressController::class, 'store']);
            Route::put('/{address}', [Admin\AddressPools\AddressController::class, 'update']);
            Route::delete('/{address}', [Admin\AddressPools\AddressController::class, 'destroy']);
        });
    });
});

/*
|--------------------------------------------------------------------------
| User Controller Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/users
|
*/
Route::resource('users', Admin\UserController::class)
     ->only(['index', 'show', 'store', 'update', 'destroy']);

Route::get('/plans', [Admin\AdminVpsPlansController::class, 'index']);
Route::post('/plans', [Admin\AdminVpsPlansController::class, 'store']);
Route::delete('/plans/{id}', [Admin\AdminVpsPlansController::class, 'destroy']);

Route::get('/users-balances', [Admin\AdminUserBalanceController::class, 'index']);
Route::post('/users/{id}/credits', [Admin\AdminUserBalanceController::class, 'updateCredits']);

Route::get('/user-history', [Admin\AdminUserHistoryController::class, 'index']);
Route::get('/users/{id}/history', [Admin\AdminUserHistoryController::class, 'show']);
Route::get('/transactions/{identifier}', [Admin\AdminUserHistoryController::class, 'transactionDetails']);

/*
|--------------------------------------------------------------------------
| Coterm Controller Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/coterms
|
*/

Route::prefix('/coterms')->group(function () {
    Route::get('/', [Admin\CotermController::class, 'index']);
    Route::post('/', [Admin\CotermController::class, 'store']);

    Route::prefix('/{coterm}')->group(function () {
        Route::get('/', [Admin\CotermController::class, 'show']);
        Route::put('/', [Admin\CotermController::class, 'update']);
        Route::post('/reset-coterm-token', [Admin\CotermController::class, 'resetCotermToken']);
        Route::delete('/', [Admin\CotermController::class, 'destroy']);
        Route::get('/nodes', [Admin\CotermController::class, 'getAttachedNodes']);
        Route::put('/nodes', [Admin\CotermController::class, 'updateAttachedNodes']);
    });
});

/*
|--------------------------------------------------------------------------
| API Token Controller Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/tokens
|
*/
Route::resource('tokens', Admin\TokenController::class)
     ->only(['index', 'store', 'destroy']);

/*
|--------------------------------------------------------------------------
| Admin Role Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/roles
|
*/
Route::prefix('/roles')->group(function () {
    Route::get('/permissions', [Admin\AdminRoleController::class, 'permissions']);
    Route::get('/admin-users', [Admin\AdminRoleController::class, 'adminUsers']);
    Route::post('/assign', [Admin\AdminRoleController::class, 'assignRole']);
    Route::post('/revoke-admin', [Admin\AdminRoleController::class, 'revokeAdmin']);
    Route::post('/toggle-ip-privacy', [Admin\AdminRoleController::class, 'toggleIpPrivacy']);
    Route::get('/', [Admin\AdminRoleController::class, 'index']);
    Route::post('/', [Admin\AdminRoleController::class, 'store']);
    Route::put('/{role}', [Admin\AdminRoleController::class, 'update']);
    Route::delete('/{role}', [Admin\AdminRoleController::class, 'destroy']);
});

Route::get('/audit-logs', [Admin\AdminAuditController::class, 'index']);

/*
|--------------------------------------------------------------------------
| Admin Reseller Management Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/resellers
|
*/
Route::prefix('/resellers')->group(function () {
    Route::get('/', [Admin\AdminResellerController::class, 'index']);
    Route::post('/{id}/toggle-status', [Admin\AdminResellerController::class, 'toggleResellerStatus']);
    Route::get('/withdrawals', [Admin\AdminResellerController::class, 'getWithdrawals']);
    Route::post('/withdrawals/{id}/approve', [Admin\AdminResellerController::class, 'approveWithdrawal']);
    Route::post('/withdrawals/{id}/reject', [Admin\AdminResellerController::class, 'rejectWithdrawal']);
});

/*
|--------------------------------------------------------------------------
| Support Hub, Transcript Archive & Monitoring System Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/support-hub
|
*/
Route::prefix('/support-hub')->group(function () {
    Route::get('/overview', [Admin\SupportHubController::class, 'overview']);
    Route::get('/tickets', [Admin\SupportHubController::class, 'tickets']);
    Route::get('/tickets/{channelId}/transcript', [Admin\SupportHubController::class, 'ticketTranscript']);
    Route::get('/staff', [Admin\SupportHubController::class, 'staff']);
    Route::get('/monitoring', [Admin\SupportHubController::class, 'monitoring']);
    Route::post('/actions', [Admin\SupportHubController::class, 'performAction']);
});

/*
|--------------------------------------------------------------------------
| Admin EON AI & CLI Management Routes
|--------------------------------------------------------------------------
|
| Endpoint: /api/admin/eon
|
*/
Route::prefix('/eon')->group(function () {
    Route::get('/overview', [Admin\AdminEonController::class, 'overview']);
    Route::get('/users', [Admin\AdminEonController::class, 'users']);
    Route::post('/users/{id}/revoke', [Admin\AdminEonController::class, 'revokeUser']);
    Route::post('/emergency-revoke-all', [Admin\AdminEonController::class, 'emergencyRevokeAll']);
});



