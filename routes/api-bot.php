<?php

use Convoy\Http\Controllers\Bot\BotApiController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Discord Bot API Routes
|--------------------------------------------------------------------------
| All routes are protected by BotApiAuthenticate middleware.
| The bot must send:  Authorization: Bot <BOT_API_SECRET>
*/

// Stats tracking (high-frequency, called on every Discord event)
Route::post('/stats/message',  [BotApiController::class, 'trackMessage']);
Route::post('/stats/boost',    [BotApiController::class, 'trackBoost']);
Route::get('/stats/{discordId}', [BotApiController::class, 'getStats']);

// Invite tracking
Route::post('/invite/track',        [BotApiController::class, 'trackInvite']);
Route::post('/invite/track-bulk',   [BotApiController::class, 'trackInvitesBulk']);
Route::post('/invite/join',         [BotApiController::class, 'recordJoin']);
Route::post('/invite/leave',   [BotApiController::class, 'recordLeave']);

// 2X Multiplier Event System (managed by CEO via /2x and Admin Overview)
Route::post('/2x/start',            [BotApiController::class, 'start2xEvent']);
Route::get('/2x/active',            [BotApiController::class, 'getActive2xEvent']);
Route::post('/2x/end',              [BotApiController::class, 'end2xEvent']);
Route::post('/2x/sync-counts',      [BotApiController::class, 'sync2xCounts']);

// Admin operations
Route::post('/admin/add-messages',   [BotApiController::class, 'adminAddMessages']);
Route::post('/admin/add-invites',    [BotApiController::class, 'adminAddInvites']);
Route::post('/admin/generate-code',  [BotApiController::class, 'generatePromoCode']);
Route::post('/admin/reset-user',     [BotApiController::class, 'adminResetUser']);
Route::post('/admin/reset-all',      [BotApiController::class, 'adminResetAll']);

// Balance Management
Route::post('/admin/balance/add',    [BotApiController::class, 'adminAddBalance']);
Route::post('/admin/balance/deduct', [BotApiController::class, 'adminDeductBalance']);
Route::post('/admin/balance/set',    [BotApiController::class, 'adminSetBalance']);

// Promo Code Revocation & User Promos
Route::post('/admin/promo/revoke',               [BotApiController::class, 'revokePromoCode']);
Route::get('/admin/user-promos/{discordId}',     [BotApiController::class, 'getUserPromoCodes']);
Route::post('/admin/user-promos',                [BotApiController::class, 'getUserPromoCodes']);

// Promo code redemption
Route::post('/promo/redeem',         [BotApiController::class, 'redeemPromoCode']);

// User history & tracking profile (for /userinfo and /add_bolts commands)
Route::post('/user-history',          [BotApiController::class, 'getUserHistory']);
Route::get('/user-history/{identifier}', [BotApiController::class, 'getUserHistory']);

// Transaction & reference ID lookup (for /userinfo transaction inspector and /txinfo command)
Route::post('/transaction',           [BotApiController::class, 'getTransactionDetails']);
Route::get('/transaction/{identifier}', [BotApiController::class, 'getTransactionDetails']);

// Plans, Rewards, & User Eligibility (for /add_bolts dynamic validation)
Route::get('/plans-and-rewards',      [BotApiController::class, 'getPlansAndRewards']);
Route::post('/plans-and-rewards',     [BotApiController::class, 'getPlansAndRewards']);
Route::post('/user-eligibility',      [BotApiController::class, 'getUserEligibility']);

// Staff 3-Strike Punishment & Audit System
Route::post('/admin/staff-strike',            [BotApiController::class, 'issueStaffStrike']);
Route::get('/admin/staff-audit/{discordId?}', [BotApiController::class, 'getStaffAudit']);
Route::post('/admin/staff-audit',             [BotApiController::class, 'getStaffAudit']);
Route::post('/admin/staff-unsuspend-sweep',   [BotApiController::class, 'sweepStaffSuspensions']);

// Staff Ticket Resolution Rewards & Anti-Abuse System
Route::post('/staff/ticket-reward',                  [BotApiController::class, 'claimStaffTicketReward']);
Route::get('/staff/ticket-reward/stats/{discordId}', [BotApiController::class, 'getStaffTicketStats']);

// Support Tickets & Transcripts Sync (for EON AI Support Bot)
Route::post('/tickets/sync',                         [BotApiController::class, 'syncTicketState']);
Route::post('/tickets/transcript',                   [BotApiController::class, 'uploadTranscript']);

// VM Deletion (for /vm-delete interactive workflow)
Route::post('/admin/delete-vm',       [BotApiController::class, 'deleteVm']);

// VM Relocation (for /relocate and /relocate_node commands)
Route::get('/relocation-nodes',              [BotApiController::class, 'getRelocationNodes']);
Route::post('/admin/relocate-vm',            [BotApiController::class, 'relocateVm']);
Route::post('/admin/toggle-node-relocation', [BotApiController::class, 'toggleNodeRelocation']);

// Global VM Redeployment & Restoration Program (for vdb vm-global-redeploy & /restore-vm)
Route::get('/admin/redeploy-rule/status',     [BotApiController::class, 'getRedeployRuleStatus']);
Route::post('/admin/redeploy-rule/save',      [BotApiController::class, 'saveRedeployRule']);
Route::post('/admin/redeploy-rule/cancel',    [BotApiController::class, 'cancelRedeployRule']);
Route::post('/admin/redeploy-vm-direct',      [BotApiController::class, 'redeployVmDirect']);

// Re-Give Program (CEO toggle via vdb regive-toggle / !regive-toggle & staff /re-give)
Route::get('/admin/regive-rule/status',       [BotApiController::class, 'getRegiveRuleStatus']);
Route::post('/admin/regive-rule/save',        [BotApiController::class, 'saveRegiveRule']);
Route::get('/admin/regive-history/{discordId}', [BotApiController::class, 'getUserRegiveHistory']);
Route::post('/admin/regive-deploy',           [BotApiController::class, 'regiveDeployVm']);

// CEO Proxmox VM Adoption & Account Binding (vdb adopt-vm / !adopt-vm & /adopt-vm)
Route::get('/admin/adopt-search',             [BotApiController::class, 'adoptSearchArchives']);
Route::post('/admin/adopt-inspect',            [BotApiController::class, 'adoptInspectVm']);
Route::post('/admin/adopt-execute',            [BotApiController::class, 'adoptExecuteVm']);

// Pterodactyl deploy completion — panel calls this, bot sends a DM to the user
Route::post('/ptero-complete',             [BotApiController::class, 'pterodactylComplete']);

// Pterodactyl DM queue polling — bot reads pending DMs and marks them sent
Route::get('/ptero-dm-queue',              [BotApiController::class, 'pterodactylDmQueue']);
Route::post('/ptero-dm-queue/mark-sent',   [BotApiController::class, 'pterodactylDmMarkSent']);





// ── Bot-initiated safe server actions ──────────────────────────────────────
// Ownership is validated server-side: discord_id -> user -> server.user_id
Route::get('/server-state/{discordId}/{serverId}', [BotApiController::class, 'getServerState']);
Route::post('/server-action',  [BotApiController::class, 'performServerAction']);
Route::post('/server-rename',  [BotApiController::class, 'renameServer']);

// ── Proxmox Nodes & Backup Operations (for /backup slash commands) ──────────
Route::get('/nodes',               [BotApiController::class, 'getNodes']);
Route::post('/backup/trigger',     [BotApiController::class, 'triggerBackups']);
Route::post('/backup/set-tier',    [BotApiController::class, 'setServerTier']);

// ── Inactivity Purge System (for /purge-inactive command) ───────────────────
Route::get('/purge/servers',       [BotApiController::class, 'getServersForPurge']);

// ── Anti-Abuse Inspection, History & Remediation (for /listabuse, bot & AI support) ───
Route::get('/admin/abuse-list',            [BotApiController::class, 'getAbuseList']);
Route::post('/admin/abuse-remediate',      [BotApiController::class, 'remediateAbuse']);
Route::post('/admin/abuse-remediate-all',  [BotApiController::class, 'remediateAllAbusers']);
Route::get('/admin/abusers',               [BotApiController::class, 'getAbusers']);
Route::post('/admin/user-suspend',         [BotApiController::class, 'suspendUser']);
Route::post('/admin/user-unsuspend',       [BotApiController::class, 'unsuspendUser']);

// ── Booster Abuse Lifecycle & Punishment (for !list-ba and !punish-ba) ──────────────
Route::post('/booster/status',          [BotApiController::class, 'updateBoosterStatus']);
Route::get('/booster/claimants',       [BotApiController::class, 'getBoosterClaimants']);
Route::get('/booster/abuse-list',       [BotApiController::class, 'getBoosterAbuseList']);
Route::post('/booster/freeze-expired',  [BotApiController::class, 'freezeExpiredBoosters']);
Route::post('/booster/wipe-expired',    [BotApiController::class, 'wipeExpiredFrozenBoosters']);
Route::post('/booster/punish',          [BotApiController::class, 'punishBoosterAbuse']);
Route::post('/booster/secure',          [BotApiController::class, 'secureBooster']);

// ── Owner Security Alerts Queue (for bot to DM owner upon admin policy violations) ─
Route::get('/owner-alerts/pending',     [BotApiController::class, 'getPendingOwnerAlerts']);
Route::post('/owner-alerts/mark-sent',  [BotApiController::class, 'markOwnerAlertSent']);

// ── Server Status Fix (for /fix-status slash command) ────────────────────────
Route::get('/admin/failed-install-servers/{discordId}', [BotApiController::class, 'getFailedInstallServers']);
Route::post('/admin/reset-failed-status',                [BotApiController::class, 'resetFailedServerStatus']);

// ── Activity Grace Extension & Reminder Status (for /activity-grace) ───────
Route::post('/admin/activity-grace',                     [BotApiController::class, 'grantActivityGrace']);
Route::post('/admin/activity-grace/check',               [BotApiController::class, 'checkActivityGraceStatus']);

// ── Live Active Boost Sync (Daily Wheel & Countdown to 2027 Event) ─────────
Route::post('/sync-active-boosts',                       [BotApiController::class, 'syncActiveBoosts']);
Route::post('/admin/set-boosts',                         [BotApiController::class, 'adminSetBoosts']);




