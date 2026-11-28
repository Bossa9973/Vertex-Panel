<?php

use Convoy\Models\IncusBotDeploy;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\User;
use Convoy\Services\Apps\AppInstallTerminalLockService;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

it('locks all console and tmate endpoints (including for root admins) while Pterodactyl or Incus Bot is installing and unlocks on complete or failed', function () {
    [$owner, , , $server] = createServerModel();
    $admin = User::factory()->create(['root_admin' => true]);

    $ptero = PterodactylDeploy::create([
        'user_id'       => $owner->id,
        'server_id'     => $server->id,
        'vmid'          => $server->vmid,
        'status'        => 'installing',
        'deploy_secret' => str_repeat('a', 64),
        'panel_fqdn'    => 'panel.example.com',
        'wings_fqdn'    => 'wings.example.com',
    ]);

    // Server payload exposes active app_install_lock
    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}")
        ->assertOk()
        ->assertJsonPath('data.app_install_lock.locked', true)
        ->assertJsonPath('data.app_install_lock.app', 'pterodactyl');

    // Owner blocked with HTTP 423 on console & sshx/tmate
    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/create-console-session", ['type' => 'novnc'])
        ->assertStatus(423);

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/create-sshx-session")
        ->assertStatus(423);

    // Root admin is also locked while install runs
    $this->actingAs($admin)
        ->postJson("/api/client/servers/{$server->uuid_short}/create-console-session", ['type' => 'xtermjs'])
        ->assertStatus(423);

    // Completing Pterodactyl immediately unlocks terminal
    $ptero->update(['status' => 'complete']);
    expect(app(AppInstallTerminalLockService::class)->isLocked($server))->toBeFalse();

    // Active Incus Bot install re-engages the lock
    $incus = IncusBotDeploy::create([
        'user_id'         => $owner->id,
        'server_id'       => $server->id,
        'vmid'            => $server->vmid,
        'status'          => 'provisioning',
        'deploy_secret'   => str_repeat('b', 64),
        'guild_id'        => '123456789012345678',
        'install_vmguard' => true,
        'vmguard_mode'    => 'ALERT_ONLY',
    ]);

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/create-console-session", ['type' => 'novnc'])
        ->assertStatus(423);

    // Failed Incus Bot install unlocks terminal automatically
    $incus->update(['status' => 'failed', 'error' => 'Simulated failure']);
    expect(app(AppInstallTerminalLockService::class)->isLocked($server))->toBeFalse();
});

it('terminates active Proxmox vncproxy and termproxy tasks and guest shells on the spot', function () {
    [$owner, , , $server] = createServerModel();

    $vncUpid = 'UPID:pve1:00001234:00005678:66000000:vncproxy:100:convoy-abc@pve:';
    $termUpid = 'UPID:pve1:00001235:00005679:66000001:termproxy:100:convoy-def@pve:';
    $backupUpid = 'UPID:pve1:00001236:00005680:66000002:vzdump:100:root@pam:';

    $deletedPaths = [];

    Http::fake(function (Request $request) use ($vncUpid, $termUpid, $backupUpid, &$deletedPaths) {
        $url = $request->url();
        if ($request->method() === 'GET' && str_contains($url, '/tasks')) {
            return Http::response([
                'data' => [
                    ['upid' => $vncUpid, 'type' => 'vncproxy'],
                    ['upid' => $termUpid, 'type' => 'termproxy'],
                    ['upid' => $backupUpid, 'type' => 'vzdump'],
                ],
            ], 200);
        }
        if ($request->method() === 'DELETE' && str_contains($url, '/tasks/')) {
            $deletedPaths[] = urldecode($url);
            return Http::response(['data' => null], 200);
        }
        if (str_contains($url, '/agent/ping')) {
            return Http::response(['data' => ['result' => []]], 200);
        }
        if (str_contains($url, '/agent/exec')) {
            return Http::response(['data' => ['pid' => 777]], 200);
        }
        return Http::response(['data' => []], 200);
    });

    $result = app(AppInstallTerminalLockService::class)->terminateActiveSessions($server);

    expect($result['proxmox_tasks_killed'])->toBe([$vncUpid, $termUpid])
        ->and($result['guest_sessions_killed'])->toBeTrue();

    // Backup task must NOT be killed; only vncproxy and termproxy tasks are terminated
    expect(implode(' ', $deletedPaths))->toContain($vncUpid)
        ->and(implode(' ', $deletedPaths))->toContain($termUpid)
        ->and(implode(' ', $deletedPaths))->not->toContain($backupUpid);
});

it('wipes install scripts, logs, and credentials before firing webhooks in both install templates', function () {
    $pteroTpl = file_get_contents(storage_path('app/templates/pterodactyl-install.sh'));
    $incusTpl = file_get_contents(storage_path('app/templates/incus-bot-install.sh'));

    expect($pteroTpl)
        ->toContain('cleanup_sensitive_files')
        ->toContain('rm -f /root/ptero-install.sh /var/log/ptero-install.log /var/log/ptero-install.prev.log /root/.ptero_credentials')
        ->toContain("trap 'cleanup_sensitive_files' EXIT")
        ->not->toContain('cat <<CREDS > /root/.ptero_credentials');

    expect($incusTpl)
        ->toContain('cleanup_sensitive_files')
        ->toContain('rm -rf /root/incus-bot-install.sh "$LOG_FILE" "${LOG_FILE}.prev" /tmp/vertex-incus-*')
        ->toContain("trap 'cleanup_sensitive_files' EXIT");
});
