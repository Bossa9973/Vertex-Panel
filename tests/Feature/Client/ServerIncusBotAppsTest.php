<?php

use Convoy\Jobs\IncusBot\InstallIncusBotOnServerJob;
use Convoy\Models\AppAdUnlock;
use Convoy\Models\AppAdUnlockSession;
use Convoy\Models\IncusBotDeploy;
use Convoy\Models\Template;
use Convoy\Models\TemplateGroup;
use Convoy\Models\User;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Services\Apps\AppAdUnlockService;
use Convoy\Services\CloudInitTemplateService;
use Convoy\Services\IncusBot\IncusBotInstallService;
use Convoy\Services\VertexTunnelService;
use Illuminate\Contracts\Queue\Job as QueueJobContract;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

function incusBuildProbeStdout(array $overrides = []): string
{
    $defaults = [
        'OS_RELEASE'  => "ID=ubuntu\nVERSION_ID=\"24.04\"\nVERSION_CODENAME=noble\nPRETTY_NAME=\"Ubuntu 24.04.1 LTS\"",
        'INCUS_BIN'   => '',
        'KVM_DEV'     => 'yes',
        'BOT_SERVICE' => '',
    ];

    $sections = array_merge($defaults, $overrides);
    $lines = [];
    foreach ($sections as $key => $body) {
        $lines[] = "==={$key}===";
        if ($body !== '') {
            $lines[] = $body;
        }
    }

    return implode("\n", $lines) . "\n";
}

function incusRunningVmFakes(string $probeStdout, array $vmConfig = ['agent' => '1']): array
{
    return [
        '*/status/current'     => Http::response(['data' => [
            'status' => 'running',
            'uptime' => 3600,
            'cpu'    => 0.05,
            'maxmem' => 2147483648,
            'mem'    => 536870912,
        ]], 200),
        '*/qemu/*/config'      => Http::response(['data' => $vmConfig], 200),
        '*/agent/ping'         => Http::response(['data' => ['result' => []]], 200),
        '*/agent/exec'         => Http::response(['data' => ['pid' => 4242]], 200),
        '*/agent/exec-status*' => Http::response(['data' => [
            'exited'   => 1,
            'exitcode' => 0,
            'out-data' => $probeStdout,
        ]], 200),
    ];
}

function incusValidPayload(array $overrides = []): array
{
    return array_merge([
        'discord_token'           => 'MTIzNDU2Nzg5MDEyMzQ1Njc4OQ.ABCDEF.1234567890abcdef1234567890',
        'guild_id'                => '123456789012345678',
        'main_admin_id'           => '223456789012345678',
        'admin_role_id'           => '323456789012345678',
        'install_vmguard'         => true,
        'vmguard_mode'            => 'ALERT_ONLY',
        'free_uptime_seconds'     => 3600,
        'prefix_commands_enabled' => true,
        'command_prefix'          => '!',
    ], $overrides);
}

it('renders incus-bot-install.sh with LF endings, zero unreplaced placeholders, and port forwarding locked off', function () {
    [$owner, , , $server] = createServerModel();
    /** @var IncusBotInstallService $service */
    $service = app(IncusBotInstallService::class);
    $config = $service->buildInstallConfig(incusValidPayload());

    $deploy = IncusBotDeploy::create([
        'user_id'         => $owner->id,
        'server_id'       => $server->id,
        'vmid'            => $server->vmid,
        'status'          => 'pending',
        'deploy_secret'   => str_repeat('a', 64),
        'config'          => $config,
        'guild_id'        => $config['guild_id'],
        'install_vmguard' => true,
        'vmguard_mode'    => 'ALERT_ONLY',
    ]);

    $rendered = $service->renderInstallScript($deploy);

    expect($rendered)->not->toContain("\r")
        ->and($rendered)->not->toMatch('/##[A-Z0-9_]+##/')
        ->and($rendered)->toContain('PORT_FORWARDING=false')
        ->and($rendered)->toContain('AUTO_FORWARD_SSH=false')
        ->and($rendered)->toContain('TMATE_ENABLED=true')
        ->and($rendered)->toContain('VMGUARD_ENFORCEMENT_MODE=ALERT_ONLY');
});

it('denies another non-admin user with 404 on server incus-bot apps endpoints', function () {
    [$owner, , , $server] = createServerModel();
    $otherUser = User::factory()->create(['root_admin' => false]);

    $this->actingAs($otherUser)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot")
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot/preflight")
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot/unlock/start")
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot", incusValidPayload())
        ->assertNotFound();

    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot")
        ->assertOk()
        ->assertJsonPath('app_installation_enabled', true)
        ->assertJsonPath('deploy', null)
        ->assertJsonPath('ad_unlock.required', true)
        ->assertJsonPath('ad_unlock.unlocked', false)
        ->assertJsonPath('ad_unlock.links_required', 3);
});

it('blocks free-tier installs with 402 until 3 sponsored links are verified, while paid servers and root admins are exempt', function () {
    Bus::fake();

    [$owner, , , $server] = createServerModel();
    $server->update(['plan_tier' => 'free']);
    Http::fake(incusRunningVmFakes(incusBuildProbeStdout()));

    // Free tier with 0/3 links -> 402 Payment Required
    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot", incusValidPayload())
        ->assertStatus(402);

    Bus::assertNotDispatched(InstallIncusBotOnServerJob::class);

    // Mark 3/3 unlocked -> 202 Accepted and job dispatched
    AppAdUnlock::updateOrCreate(
        [
            'user_id'   => $owner->id,
            'server_id' => $server->id,
            'app_key'   => AppAdUnlock::APP_INCUS_BOT,
        ],
        [
            'links_completed' => 3,
            'links_required'  => 3,
            'unlocked_at'     => now(),
        ]
    );

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot", incusValidPayload())
        ->assertStatus(202)
        ->assertJsonPath('success', true);

    Bus::assertDispatched(InstallIncusBotOnServerJob::class);

    // Paid server is exempt without any ad unlock records
    [$paidOwner, , , $paidServer] = createServerModel();
    $paidServer->update(['plan_tier' => 'paid']);

    $this->actingAs($paidOwner)
        ->getJson("/api/client/servers/{$paidServer->uuid_short}/apps/incus-bot")
        ->assertOk()
        ->assertJsonPath('ad_unlock.required', false)
        ->assertJsonPath('ad_unlock.unlocked', true)
        ->assertJsonPath('ad_unlock.reason', 'paid_tier');

    // Root admin is exempt
    $admin = User::factory()->create(['root_admin' => true]);
    $this->actingAs($admin)
        ->getJson('/api/client/deploy/incus-bot/unlock-status')
        ->assertOk()
        ->assertJsonPath('ad_unlock.required', false)
        ->assertJsonPath('ad_unlock.unlocked', true)
        ->assertJsonPath('ad_unlock.reason', 'admin');
});

it('rejects POST install with 403 when app_installation_enabled is false while GET still shows completed deploy', function () {
    [$owner, , , $server] = createServerModel();
    $server->update(['plan_tier' => 'paid']);

    DB::table('settings')->updateOrInsert(
        ['key' => 'app_installation_enabled'],
        ['value' => 'false']
    );

    $deploy = IncusBotDeploy::create([
        'user_id'         => $owner->id,
        'server_id'       => $server->id,
        'vmid'            => $server->vmid,
        'status'          => 'complete',
        'deploy_secret'   => str_repeat('b', 64),
        'guild_id'        => '123456789012345678',
        'install_vmguard' => true,
        'vmguard_mode'    => 'ALERT_ONLY',
        'summary'         => ['service_status' => 'active', 'tmate_enabled' => true],
    ]);

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot", incusValidPayload())
        ->assertForbidden();

    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/incus-bot")
        ->assertOk()
        ->assertJsonPath('app_installation_enabled', false)
        ->assertJsonPath('deploy.id', $deploy->id)
        ->assertJsonPath('deploy.status', 'complete');
});

it('authenticates bundle downloads and webhook callbacks with deploy secret', function () {
    [$owner, , , $server] = createServerModel();
    $secret = str_repeat('c', 64);

    $deploy = IncusBotDeploy::create([
        'user_id'         => $owner->id,
        'server_id'       => $server->id,
        'vmid'            => $server->vmid,
        'status'          => 'installing',
        'deploy_secret'   => $secret,
        'guild_id'        => '123456789012345678',
        'install_vmguard' => true,
        'vmguard_mode'    => 'ALERT_ONLY',
    ]);

    // Invalid secret -> 401
    $this->withHeaders([
        'X-Deploy-Id'     => (string) $deploy->id,
        'X-Deploy-Secret' => str_repeat('0', 64),
    ])->get('/api/deploy/incus-bot/bundle')->assertUnauthorized();

    // Valid secret for active deploy -> 200 tarball stream
    $this->withHeaders([
        'X-Deploy-Id'     => (string) $deploy->id,
        'X-Deploy-Secret' => $secret,
    ])->get('/api/deploy/incus-bot/bundle')->assertOk();

    // Webhook completion updates deploy status and summary
    $this->postJson('/api/deploy/incus-bot/webhook', [
        'deploy_id' => $deploy->id,
        'secret'    => $secret,
        'status'    => 'complete',
        'summary'   => [
            'incus_version'     => '6.0.0',
            'kvm_available'     => true,
            'vmguard_installed' => true,
            'vmguard_active'    => true,
            'port_forwarding'   => false,
            'tmate_enabled'     => true,
        ],
    ])->assertOk();

    $deploy->refresh();
    expect($deploy->status)->toBe('complete')
        ->and($deploy->summary['port_forwarding'])->toBeFalse()
        ->and($deploy->summary['tmate_enabled'])->toBeTrue();

    // Completed deploy can no longer download the bundle (403)
    $this->withHeaders([
        'X-Deploy-Id'     => (string) $deploy->id,
        'X-Deploy-Secret' => $secret,
    ])->get('/api/deploy/incus-bot/bundle')->assertForbidden();
});

it('runs InstallIncusBotOnServerJob via QGA without touching VertexTunnelService or host SSH keys', function () {
    [$owner, , , $server] = createServerModel();
    /** @var IncusBotInstallService $service */
    $service = app(IncusBotInstallService::class);

    $deploy = IncusBotDeploy::create([
        'user_id'         => $owner->id,
        'server_id'       => $server->id,
        'vmid'            => $server->vmid,
        'status'          => 'pending',
        'deploy_secret'   => str_repeat('e', 64),
        'guild_id'        => '123456789012345678',
        'install_vmguard' => true,
        'vmguard_mode'    => 'ALERT_ONLY',
        'config'          => $service->buildInstallConfig(incusValidPayload()),
    ]);

    $writtenFiles = [];

    $serverRepo = Mockery::mock(ProxmoxServerRepository::class);
    $serverRepo->shouldReceive('setServer')->andReturnSelf();
    $serverRepo->shouldReceive('getState')->andReturn(
        (object) ['state' => \Convoy\Enums\Server\State::RUNNING]
    );

    $configRepo = Mockery::mock(ProxmoxConfigRepository::class);
    $powerRepo = Mockery::mock(ProxmoxPowerRepository::class);

    $agentRepo = Mockery::mock(ProxmoxGuestAgentRepository::class);
    $agentRepo->shouldReceive('setServer')->andReturnSelf();
    $agentRepo->shouldReceive('ping')->andReturn(true);
    $agentRepo->shouldReceive('execAndWait')->once()->andReturn([
        'exited'   => 1,
        'exitcode' => 0,
        'out-data' => "OS_ID=ubuntu\nOS_CODENAME=noble\nOS_PRETTY=Ubuntu 24.04.1 LTS\n",
    ]);
    $agentRepo->shouldReceive('fileWrite')->once()->andReturnUsing(function (string $path, string $content) use (&$writtenFiles) {
        $writtenFiles[$path] = $content;
    });
    $agentRepo->shouldReceive('exec')->once()->andReturn(9001);

    // Explicitly ensure VertexTunnelService is never resolved/called
    $tunnelMock = Mockery::mock(VertexTunnelService::class);
    $tunnelMock->shouldNotReceive('ensureKey');
    app()->instance(VertexTunnelService::class, $tunnelMock);

    $job = new InstallIncusBotOnServerJob($server->id, $deploy->id, true);
    $queueJob = Mockery::mock(QueueJobContract::class);
    $queueJob->shouldReceive('attempts')->andReturn(1);
    $job->setJob($queueJob);

    $job->handle($serverRepo, $configRepo, $powerRepo, $agentRepo, $service);

    expect($writtenFiles)->toHaveKey('/root/incus-bot-install.sh')
        ->and($writtenFiles['/root/incus-bot-install.sh'])->toContain('PORT_FORWARDING=false')
        ->and($writtenFiles['/root/incus-bot-install.sh'])->not->toContain('/tmp/.vertex_vm_key');

    $deploy->refresh();
    expect($deploy->status)->toBe('installing');
});

it('marks IncusBotDeploy as removed when the server is reinstalled', function () {
    Bus::fake();
    [$owner, $node, , $server] = createServerModel();

    $group = TemplateGroup::create(['node_id' => $node->id, 'name' => 'Ubuntu']);
    $template = Template::create([
        'template_group_id' => $group->id,
        'name'              => 'Ubuntu 24.04 LTS',
        'vmid'              => 9001,
        'hidden'            => false,
    ]);

    $deploy = IncusBotDeploy::create([
        'user_id'         => $owner->id,
        'server_id'       => $server->id,
        'vmid'            => $server->vmid,
        'status'          => 'complete',
        'deploy_secret'   => str_repeat('f', 64),
        'guild_id'        => '123456789012345678',
        'install_vmguard' => true,
        'vmguard_mode'    => 'ALERT_ONLY',
    ]);

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/settings/reinstall", [
            'template_uuid'    => $template->uuid,
            'account_password' => 'StrongPass123!',
        ])
        ->assertNoContent();

    $deploy->refresh();
    expect($deploy->status)->toBe('removed');
});
