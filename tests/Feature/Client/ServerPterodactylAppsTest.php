<?php

use Convoy\Jobs\Pterodactyl\InstallPterodactylOnServerJob;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Template;
use Convoy\Models\TemplateGroup;
use Convoy\Models\User;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxPowerRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Services\CloudflareTunnelService;
use Convoy\Services\CloudInitTemplateService;
use Convoy\Services\Pterodactyl\PterodactylInstallService;
use Convoy\Services\VertexTunnelService;
use Illuminate\Contracts\Queue\Job as QueueJobContract;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;

function pteroConfigureManagedCloudflare(): void
{
    config()->set('services.cloudflare_ptero', [
        'api_token'   => 'cf-test-token',
        'account_id'  => 'acct-123',
        'zone_id'     => 'zone-456',
        'base_domain' => 'vertexnodes.top',
    ]);
}

function pteroBuildProbeStdout(array $overrides = []): string
{
    $defaults = [
        'OS_RELEASE'    => "ID=ubuntu\nVERSION_ID=\"22.04\"\nVERSION_CODENAME=jammy\nPRETTY_NAME=\"Ubuntu 22.04.4 LTS\"",
        'PORTS'         => "State  Recv-Q Send-Q Local Address:Port Peer Address:Port\nLISTEN 0      128    0.0.0.0:22         0.0.0.0:*",
        'CONFLICT_SVCS' => '',
        'NGINX_SITES'   => '',
        'PTERO_EXISTS'  => '',
        'CLOUDFLARED'   => '',
        'MARIADB'       => 'not_running',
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

function pteroRunningVmFakes(string $probeStdout, array $vmConfig = ['agent' => '1']): array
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

it('denies another non-admin user with 404 on server pterodactyl apps endpoints', function () {
    [$owner, , , $server] = createServerModel();
    $otherUser = User::factory()->create(['root_admin' => false]);

    $this->actingAs($otherUser)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl")
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/preflight")
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/check-subdomain?slug=alpha-node")
        ->assertNotFound();

    $this->actingAs($otherUser)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", [
            'domain_mode' => 'managed',
            'subdomain'   => 'alpha-node',
        ])
        ->assertNotFound();

    pteroConfigureManagedCloudflare();
    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl")
        ->assertOk()
        ->assertJsonPath('app_installation_enabled', true)
        ->assertJsonPath('managed_domain', 'vertexnodes.top')
        ->assertJsonPath('deploy', null)
        ->assertJsonStructure([
            'app_installation_enabled',
            'managed_domain',
            'deploy',
            'defaults' => ['admin_email', 'admin_username', 'admin_firstname', 'admin_lastname', 'subdomain_slug'],
        ]);
});

it('includes server_uuid in legacy deploy status show endpoint', function () {
    [$owner, , , $server] = createServerModel();

    $deploy = PterodactylDeploy::create([
        'user_id'       => $owner->id,
        'server_id'     => $server->id,
        'vmid'          => $server->vmid,
        'status'        => 'installing',
        'deploy_secret' => str_repeat('d', 64),
        'panel_fqdn'    => 'alpha-panel.vertexnodes.top',
        'wings_fqdn'    => 'alpha-wings.vertexnodes.top',
    ]);

    $this->actingAs($owner)
        ->getJson("/api/client/deploy/pterodactyl/{$deploy->id}")
        ->assertOk()
        ->assertJsonPath('status', 'installing')
        ->assertJsonPath('server_uuid', $server->uuid_short);
});

it('returns can_install=true and os_supported=true on preflight for running Ubuntu 22.04 with QGA', function () {
    [$owner, , , $server] = createServerModel();
    Http::fake(pteroRunningVmFakes(pteroBuildProbeStdout()));

    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/preflight")
        ->assertOk()
        ->assertJson([
            'vm_state'              => 'running',
            'proxmox_agent_enabled' => true,
            'qga_responsive'        => true,
            'os_supported'          => true,
            'os_id'                 => 'ubuntu',
            'os_codename'           => 'jammy',
            'can_install'           => true,
            'will_auto_start'       => false,
            'has_conflicts'         => false,
            'conflicts'             => [],
        ]);
});

it('returns can_install=false and os_supported=false on preflight for EOL Ubuntu 20.04', function () {
    [$owner, , , $server] = createServerModel();
    Http::fake(pteroRunningVmFakes(pteroBuildProbeStdout([
        'OS_RELEASE' => "ID=ubuntu\nVERSION_ID=\"20.04\"\nVERSION_CODENAME=focal\nPRETTY_NAME=\"Ubuntu 20.04.6 LTS\"",
    ])));

    $res = $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/preflight")
        ->assertOk()
        ->assertJson([
            'os_supported' => false,
            'can_install'  => false,
        ]);

    expect($res->json('blocking_reason'))->toContain('Unsupported OS');
});

it('returns can_install=false and os_supported=false on preflight for Windows or non-Linux OS', function () {
    [$owner, , , $server] = createServerModel();
    Http::fake(pteroRunningVmFakes(pteroBuildProbeStdout([
        'OS_RELEASE' => '',
    ])));

    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/preflight")
        ->assertOk()
        ->assertJson([
            'os_supported' => false,
            'can_install'  => false,
        ]);
});

it('returns has_conflicts=true on preflight when apache2 and port 80 are detected', function () {
    [$owner, , , $server] = createServerModel();
    Http::fake(pteroRunningVmFakes(pteroBuildProbeStdout([
        'PORTS'         => "LISTEN 0 511 0.0.0.0:80 0.0.0.0:* users:((\"apache2\",pid=812,fd=4))",
        'CONFLICT_SVCS' => 'apache2',
    ])));

    $res = $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/preflight")
        ->assertOk()
        ->assertJson([
            'os_supported'  => true,
            'can_install'   => true,
            'has_conflicts' => true,
        ]);

    $codes = collect($res->json('conflicts'))->pluck('code')->all();
    expect($codes)->toContain('port_80_in_use');
    expect($codes)->toContain('conflicting_web_server');
});

it('returns will_auto_start=true and can_install=true on preflight for a stopped VM', function () {
    [$owner, , , $server] = createServerModel();
    Http::fake([
        '*/status/current' => Http::response(['data' => [
            'status' => 'stopped',
            'uptime' => 0,
            'cpu'    => 0.0,
            'maxmem' => 2147483648,
            'mem'    => 0,
        ]], 200),
        '*/qemu/*/config'  => Http::response(['data' => ['agent' => '0']], 200),
    ]);

    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/preflight")
        ->assertOk()
        ->assertJson([
            'vm_state'        => 'stopped',
            'will_auto_start' => true,
            'can_install'     => true,
            'os_supported'    => null,
        ]);
});

it('blocks POST with 403 when app_installation_enabled is false while GET still returns completed deploy credentials', function () {
    pteroConfigureManagedCloudflare();
    [$owner, , , $server] = createServerModel();

    DB::table('settings')->updateOrInsert(
        ['key' => 'app_installation_enabled'],
        ['value' => 'false', 'created_at' => now(), 'updated_at' => now()],
    );

    PterodactylDeploy::create([
        'user_id'        => $owner->id,
        'server_id'      => $server->id,
        'vmid'           => $server->vmid,
        'status'         => 'complete',
        'deploy_secret'  => str_repeat('e', 64),
        'panel_fqdn'     => 'live-panel.vertexnodes.top',
        'wings_fqdn'     => 'live-wings.vertexnodes.top',
        'subdomain_slug' => 'live',
        'cf_tunnel_id'   => 'tun-live-1',
        'credentials'    => [
            'panel_url'      => 'https://live-panel.vertexnodes.top',
            'admin_email'    => 'owner@example.com',
            'admin_password' => 'SuperSecret99!',
            'node_id'        => 7,
            'node_status'    => 'ready',
        ],
    ]);

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", [
            'domain_mode'       => 'managed',
            'subdomain'         => 'new-slug',
            'confirm_reinstall' => true,
        ])
        ->assertStatus(403);

    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl")
        ->assertOk()
        ->assertJsonPath('app_installation_enabled', false)
        ->assertJsonPath('deploy.status', 'complete')
        ->assertJsonPath('deploy.credentials.panel_url', 'https://live-panel.vertexnodes.top')
        ->assertJsonPath('deploy.credentials.admin_email', 'owner@example.com')
        ->assertJsonPath('deploy.credentials.admin_password', 'SuperSecret99!')
        ->assertJsonPath('deploy.credentials.node_id', 7);
});

it('enforces conflict gating requiring force_overwrite when conflicts exist', function () {
    [$owner, , , $server] = createServerModel();

    Http::fake(pteroRunningVmFakes(pteroBuildProbeStdout([
        'PORTS'         => "LISTEN 0 511 0.0.0.0:80 0.0.0.0:* users:((\"apache2\",pid=812,fd=4))",
        'CONFLICT_SVCS' => 'apache2',
    ])));

    $payload = [
        'domain_mode'     => 'custom',
        'cf_tunnel_token' => 'cloudflared service install ' . str_repeat('A', 120),
        'panel_fqdn'      => 'https://panel.custom.example/',
        'wings_fqdn'      => 'https://wings.custom.example/',
    ];

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", $payload)
        ->assertStatus(422);

    Queue::assertNotPushed(InstallPterodactylOnServerJob::class);

    $res = $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", [
            ...$payload,
            'force_overwrite' => true,
        ])
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('deploy.status', 'pending')
        ->assertJsonPath('deploy.panel_fqdn', 'panel.custom.example')
        ->assertJsonPath('deploy.wings_fqdn', 'wings.custom.example');

    $deploy = PterodactylDeploy::findOrFail($res->json('deploy_id'));
    expect($deploy->config['force_overwrite'])->toBeTrue();
    expect($deploy->config['cf_tunnel_token'])->toBe(str_repeat('A', 120));

    Queue::assertPushed(InstallPterodactylOnServerJob::class);
});

it('returns 409 when an active pterodactyl deploy is already in progress on the server', function () {
    [$owner, , , $server] = createServerModel();

    PterodactylDeploy::create([
        'user_id'       => $owner->id,
        'server_id'     => $server->id,
        'vmid'          => $server->vmid,
        'status'        => 'installing',
        'deploy_secret' => str_repeat('f', 64),
        'panel_fqdn'    => 'busy-panel.vertexnodes.top',
        'wings_fqdn'    => 'busy-wings.vertexnodes.top',
    ]);

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", [
            'domain_mode'     => 'custom',
            'cf_tunnel_token' => str_repeat('B', 120),
            'panel_fqdn'      => 'panel.busy.example',
            'wings_fqdn'      => 'wings.busy.example',
        ])
        ->assertStatus(409);

    Queue::assertNotPushed(InstallPterodactylOnServerJob::class);
});

it('allows check-subdomain to reuse same server slug while blocking other servers', function () {
    pteroConfigureManagedCloudflare();
    [$owner, , , $server] = createServerModel();
    [$otherOwner, , , $otherServer] = createServerModel();

    PterodactylDeploy::create([
        'user_id'            => $owner->id,
        'server_id'          => $server->id,
        'vmid'               => $server->vmid,
        'status'             => 'complete',
        'deploy_secret'      => str_repeat('1', 64),
        'panel_fqdn'         => 'alpha-node-panel.vertexnodes.top',
        'wings_fqdn'         => 'alpha-node-wings.vertexnodes.top',
        'subdomain_slug'     => 'alpha-node',
        'cf_tunnel_id'       => 'old-tun-1',
        'cf_panel_record_id' => 'old-rec-panel',
        'cf_wings_record_id' => 'old-rec-wings',
    ]);

    Http::fake([
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records?*' => Http::response([
            'success' => true,
            'result'  => [['id' => 'old-rec-panel']],
        ], 200),
    ]);

    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/check-subdomain?slug=alpha-node")
        ->assertOk()
        ->assertJsonPath('available', true)
        ->assertJsonPath('slug', 'alpha-node');

    $this->actingAs($otherOwner)
        ->getJson("/api/client/servers/{$otherServer->uuid_short}/apps/pterodactyl/check-subdomain?slug=alpha-node")
        ->assertOk()
        ->assertJsonPath('available', false);
});

it('requires confirm_reinstall on completed deploy and cleans old CF resources when keeping the same managed subdomain', function () {
    pteroConfigureManagedCloudflare();
    [$owner, , , $server] = createServerModel();

    $existingDeploy = PterodactylDeploy::create([
        'user_id'            => $owner->id,
        'server_id'          => $server->id,
        'vmid'               => $server->vmid,
        'status'             => 'complete',
        'deploy_secret'      => str_repeat('a', 64),
        'panel_fqdn'         => 'alpha-node-panel.vertexnodes.top',
        'wings_fqdn'         => 'alpha-node-wings.vertexnodes.top',
        'subdomain_slug'     => 'alpha-node',
        'cf_tunnel_id'       => 'old-tun-1',
        'cf_panel_record_id' => 'old-rec-panel',
        'cf_wings_record_id' => 'old-rec-wings',
    ]);

    // Rejects without confirm_reinstall=true
    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", [
            'domain_mode' => 'managed',
            'subdomain'   => 'alpha-node',
        ])
        ->assertStatus(422);

    Http::fake(array_merge(pteroRunningVmFakes(pteroBuildProbeStdout()), [
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records?*' => Http::response([
            'success' => true,
            'result'  => [['id' => 'old-rec-panel']],
        ], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/old-rec-panel' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/old-rec-wings' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/old-tun-1?cascade=true' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel' => Http::response(['success' => true, 'result' => ['id' => 'new-tun-2']], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/new-tun-2/token' => Http::response(['success' => true, 'result' => str_repeat('t', 120)], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/new-tun-2/configurations' => Http::response(['success' => true, 'result' => []], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records' => Http::sequence()
            ->push(['success' => true, 'result' => ['id' => 'new-rec-panel']], 200)
            ->push(['success' => true, 'result' => ['id' => 'new-rec-wings']], 200),
    ]));

    $res = $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", [
            'domain_mode'       => 'managed',
            'subdomain'         => 'alpha-node',
            'confirm_reinstall' => true,
        ])
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('deploy.subdomain_slug', 'alpha-node');

    $existingDeploy->refresh();
    expect($existingDeploy->status)->toBe('removed');
    expect($existingDeploy->cf_tunnel_id)->toBeNull();
    expect($existingDeploy->cf_panel_record_id)->toBeNull();
    expect($existingDeploy->cf_wings_record_id)->toBeNull();

    $newDeploy = PterodactylDeploy::findOrFail($res->json('deploy_id'));
    expect($newDeploy->cf_tunnel_id)->toBe('new-tun-2');

    Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && str_ends_with($r->url(), '/dns_records/old-rec-panel'));
    Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && str_ends_with($r->url(), '/dns_records/old-rec-wings'));
    Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && str_contains($r->url(), '/cfd_tunnel/old-tun-1?cascade=true'));
    Queue::assertPushed(InstallPterodactylOnServerJob::class);
});

it('switches managed subdomain on reconfigure and cleans up previous CF tunnel and DNS', function () {
    pteroConfigureManagedCloudflare();
    [$owner, , , $server] = createServerModel();

    $existingDeploy = PterodactylDeploy::create([
        'user_id'            => $owner->id,
        'server_id'          => $server->id,
        'vmid'               => $server->vmid,
        'status'             => 'complete',
        'deploy_secret'      => str_repeat('b', 64),
        'panel_fqdn'         => 'alpha-node-panel.vertexnodes.top',
        'wings_fqdn'         => 'alpha-node-wings.vertexnodes.top',
        'subdomain_slug'     => 'alpha-node',
        'cf_tunnel_id'       => 'old-tun-1',
        'cf_panel_record_id' => 'old-rec-panel',
        'cf_wings_record_id' => 'old-rec-wings',
    ]);

    Http::fake(array_merge(pteroRunningVmFakes(pteroBuildProbeStdout()), [
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records?*' => Http::response([
            'success' => true,
            'result'  => [],
        ], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel' => Http::response(['success' => true, 'result' => ['id' => 'beta-tun-3']], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/beta-tun-3/token' => Http::response(['success' => true, 'result' => str_repeat('b', 120)], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/beta-tun-3/configurations' => Http::response(['success' => true, 'result' => []], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records' => Http::sequence()
            ->push(['success' => true, 'result' => ['id' => 'beta-rec-panel']], 200)
            ->push(['success' => true, 'result' => ['id' => 'beta-rec-wings']], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/old-rec-panel' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/old-rec-wings' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/old-tun-1?cascade=true' => Http::response(['success' => true], 200),
    ]));

    $res = $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl", [
            'domain_mode'       => 'managed',
            'subdomain'         => 'beta-node',
            'confirm_reinstall' => true,
        ])
        ->assertOk()
        ->assertJsonPath('deploy.subdomain_slug', 'beta-node')
        ->assertJsonPath('deploy.panel_fqdn', 'beta-node-panel.vertexnodes.top');

    $existingDeploy->refresh();
    expect($existingDeploy->status)->toBe('removed');
    expect($existingDeploy->cf_tunnel_id)->toBeNull();

    $newDeploy = PterodactylDeploy::findOrFail($res->json('deploy_id'));
    expect($newDeploy->cf_tunnel_id)->toBe('beta-tun-3');
    Queue::assertPushed(InstallPterodactylOnServerJob::class);
});

it('auto-starts stopped VM and enables agent=1 in InstallPterodactylOnServerJob', function () {
    [$owner, , , $server] = createServerModel();

    $deploy = PterodactylDeploy::create([
        'user_id'       => $owner->id,
        'server_id'     => $server->id,
        'vmid'          => $server->vmid,
        'status'        => 'pending',
        'deploy_secret' => str_repeat('2', 64),
        'panel_fqdn'    => 'panel.existing.example',
        'wings_fqdn'    => 'wings.existing.example',
        'config'        => ['panel_fqdn' => 'panel.existing.example'],
    ]);

    $tunnelMock = \Mockery::mock(VertexTunnelService::class);
    $tunnelMock->shouldNotReceive('provision');
    app()->instance(VertexTunnelService::class, $tunnelMock);

    Http::fake([
        '*/status/current' => Http::response(['data' => [
            'status' => 'stopped',
            'uptime' => 0,
            'cpu'    => 0.0,
            'maxmem' => 2147483648,
            'mem'    => 0,
        ]], 200),
        '*/qemu/*/config'  => Http::sequence()
            ->push(['data' => ['agent' => '0']], 200)
            ->push(['data' => null], 200),
        '*/status/start'   => Http::response(['data' => 'UPID:node1:start'], 200),
    ]);

    $job = new InstallPterodactylOnServerJob($server->id, $deploy->id, true);
    $queueJob = \Mockery::mock(QueueJobContract::class);
    $queueJob->shouldReceive('attempts')->andReturn(1);
    $queueJob->shouldReceive('release')->once()->with(InstallPterodactylOnServerJob::POLL_INTERVAL_SECONDS);
    $job->setJob($queueJob);

    $job->handle(
        app(ProxmoxServerRepository::class),
        app(ProxmoxConfigRepository::class),
        app(ProxmoxPowerRepository::class),
        app(ProxmoxGuestAgentRepository::class),
        app(CloudInitTemplateService::class),
        app(CloudflareTunnelService::class),
        app(PterodactylInstallService::class),
    );

    $deploy->refresh();
    expect($deploy->status)->toBe('provisioning');

    Http::assertSent(fn (Request $r) => $r->method() === 'POST' && str_ends_with($r->url(), '/config') && ($r->data()['agent'] ?? null) == 1);
    Http::assertSent(fn (Request $r) => $r->method() === 'POST' && str_ends_with($r->url(), '/status/start'));
    Http::assertNotSent(fn (Request $r) => str_ends_with($r->url(), '/agent/file-write'));
});

it('pushes /root/ptero-install.sh and launches systemd-run without touching vertex tunnel key', function () {
    [$owner, , , $server] = createServerModel();

    $deploy = PterodactylDeploy::create([
        'user_id'       => $owner->id,
        'server_id'     => $server->id,
        'vmid'          => $server->vmid,
        'status'        => 'provisioning',
        'deploy_secret' => str_repeat('5', 64),
        'panel_fqdn'    => 'panel.existing.example',
        'wings_fqdn'    => 'wings.existing.example',
        'config'        => [
            'panel_fqdn'       => 'panel.existing.example',
            'wings_fqdn'       => 'wings.existing.example',
            'cf_tunnel_token'  => str_repeat('z', 120),
            'admin_email'      => 'admin@example.com',
            'admin_username'   => 'admin',
            'admin_firstname'  => 'Alex',
            'admin_lastname'   => 'Smith',
            'admin_password'   => 'AdminPass123456',
            'db_password'      => 'DbPass12345678',
            'db_root_password' => 'RootPass123456',
            'timezone'         => 'UTC',
            'node_name'        => 'vertex-node-' . $server->id,
            'node_memory'      => 1638,
            'node_disk'        => 16384,
            'location_short'   => 'US1',
            'force_overwrite'  => true,
        ],
    ]);

    $tunnelMock = \Mockery::mock(VertexTunnelService::class);
    $tunnelMock->shouldNotReceive('provision');
    app()->instance(VertexTunnelService::class, $tunnelMock);

    Http::fake([
        '*/status/current'     => Http::response(['data' => [
            'status' => 'running',
            'uptime' => 30,
            'cpu'    => 0.1,
            'maxmem' => 2147483648,
            'mem'    => 400000000,
        ]], 200),
        '*/agent/ping'         => Http::response(['data' => ['result' => []]], 200),
        '*/agent/exec'         => Http::response(['data' => ['pid' => 777]], 200),
        '*/agent/exec-status*' => Http::response(['data' => [
            'exited'   => 1,
            'exitcode' => 0,
            'out-data' => "ID=ubuntu\nVERSION_ID=\"22.04\"\nVERSION_CODENAME=jammy\nPRETTY_NAME=\"Ubuntu 22.04.4 LTS\"\n",
        ]], 200),
        '*/agent/file-write'   => Http::response(['data' => null], 200),
    ]);

    $job = new InstallPterodactylOnServerJob($server->id, $deploy->id, true);
    $job->handle(
        app(ProxmoxServerRepository::class),
        app(ProxmoxConfigRepository::class),
        app(ProxmoxPowerRepository::class),
        app(ProxmoxGuestAgentRepository::class),
        app(CloudInitTemplateService::class),
        app(CloudflareTunnelService::class),
        app(PterodactylInstallService::class),
    );

    $deploy->refresh();
    expect($deploy->status)->toBe('installing');

    Http::assertSent(function (Request $r) {
        if (!str_ends_with($r->url(), '/agent/file-write') || ($r->data()['file'] ?? null) !== '/root/ptero-install.sh') {
            return false;
        }
        $decoded = (string) base64_decode((string) ($r->data()['content'] ?? ''), true);
        return str_contains($decoded, 'PANEL_FQDN="panel.existing.example"')
            && str_contains($decoded, 'FORCE_OVERWRITE="1"');
    });

    Http::assertNotSent(fn (Request $r) => str_ends_with($r->url(), '/agent/file-write') && ($r->data()['file'] ?? null) === '/tmp/.vertex_vm_key');

    Http::assertSent(function (Request $r) {
        $cmd = $r->data()['command'][2] ?? '';
        return str_ends_with($r->url(), '/agent/exec')
            && str_contains($cmd, 'systemd-run --unit=vertex-ptero-install')
            && str_contains($cmd, 'flock -n /var/lock/ptero-install.lock bash /root/ptero-install.sh');
    });
});

it('fails deploy and cleans up cloudflare resources when InstallPterodactylOnServerJob detects unsupported OS', function () {
    pteroConfigureManagedCloudflare();
    [$owner, , , $server] = createServerModel();

    $deploy = PterodactylDeploy::create([
        'user_id'            => $owner->id,
        'server_id'          => $server->id,
        'vmid'               => $server->vmid,
        'status'             => 'provisioning',
        'deploy_secret'      => str_repeat('3', 64),
        'panel_fqdn'         => 'bad-os-panel.vertexnodes.top',
        'wings_fqdn'         => 'bad-os-wings.vertexnodes.top',
        'subdomain_slug'     => 'bad-os',
        'cf_tunnel_id'       => 'tun-bad-os',
        'cf_panel_record_id' => 'rec-bad-panel',
        'cf_wings_record_id' => 'rec-bad-wings',
        'config'             => ['panel_fqdn' => 'bad-os-panel.vertexnodes.top'],
    ]);

    Http::fake([
        '*/status/current'     => Http::response(['data' => [
            'status' => 'running',
            'uptime' => 120,
            'cpu'    => 0.1,
            'maxmem' => 2147483648,
            'mem'    => 300000000,
        ]], 200),
        '*/agent/ping'         => Http::response(['data' => ['result' => []]], 200),
        '*/agent/exec'         => Http::response(['data' => ['pid' => 888]], 200),
        '*/agent/exec-status*' => Http::response(['data' => [
            'exited'   => 1,
            'exitcode' => 0,
            'out-data' => "ID=almalinux\nVERSION_ID=\"9.3\"\nPRETTY_NAME=\"AlmaLinux 9.3\"\n",
        ]], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/rec-bad-panel' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/rec-bad-wings' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/tun-bad-os?cascade=true' => Http::response(['success' => true], 200),
    ]);

    $job = new InstallPterodactylOnServerJob($server->id, $deploy->id, true);
    $job->handle(
        app(ProxmoxServerRepository::class),
        app(ProxmoxConfigRepository::class),
        app(ProxmoxPowerRepository::class),
        app(ProxmoxGuestAgentRepository::class),
        app(CloudInitTemplateService::class),
        app(CloudflareTunnelService::class),
        app(PterodactylInstallService::class),
    );

    $deploy->refresh();
    expect($deploy->status)->toBe('failed');
    expect($deploy->error)->toContain('Unsupported OS');
    expect($deploy->cf_tunnel_id)->toBeNull();
    expect($deploy->cf_panel_record_id)->toBeNull();
    expect($deploy->cf_wings_record_id)->toBeNull();

    Http::assertNotSent(fn (Request $r) => str_ends_with($r->url(), '/agent/file-write'));
});

it('cleans up managed cloudflare resources and marks prior deploy removed on SettingsController reinstall', function () {
    pteroConfigureManagedCloudflare();
    Bus::fake();

    [$owner, , $node, $server] = createServerModel();

    $group = TemplateGroup::create([
        'node_id' => $node->id,
        'name'    => 'Linux',
        'hidden'  => false,
    ]);
    $template = Template::create([
        'template_group_id' => $group->id,
        'name'              => 'Ubuntu 22.04 LTS',
        'vmid'              => 9001,
        'hidden'            => false,
    ]);

    $deploy = PterodactylDeploy::create([
        'user_id'            => $owner->id,
        'server_id'          => $server->id,
        'vmid'               => $server->vmid,
        'status'             => 'complete',
        'deploy_secret'      => str_repeat('4', 64),
        'panel_fqdn'         => 'wipe-panel.vertexnodes.top',
        'wings_fqdn'         => 'wipe-wings.vertexnodes.top',
        'subdomain_slug'     => 'wipe',
        'cf_tunnel_id'       => 'tun-wipe-1',
        'cf_panel_record_id' => 'rec-wipe-panel',
        'cf_wings_record_id' => 'rec-wipe-wings',
    ]);

    Http::fake([
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/rec-wipe-panel' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/rec-wipe-wings' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/tun-wipe-1?cascade=true' => Http::response(['success' => true], 200),
    ]);

    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/settings/reinstall", [
            'template_uuid'       => $template->uuid,
            'account_password'    => 'StrongPass123!',
            'start_on_completion' => true,
        ])
        ->assertNoContent();

    $deploy->refresh();
    expect($deploy->status)->toBe('removed');
    expect($deploy->error)->toBe('Server OS was reinstalled.');
    expect($deploy->cf_tunnel_id)->toBeNull();
    expect($deploy->cf_panel_record_id)->toBeNull();
    expect($deploy->cf_wings_record_id)->toBeNull();

    Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && str_ends_with($r->url(), '/dns_records/rec-wipe-panel'));
    Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && str_ends_with($r->url(), '/dns_records/rec-wipe-wings'));
    Http::assertSent(fn (Request $r) => $r->method() === 'DELETE' && str_contains($r->url(), '/cfd_tunnel/tun-wipe-1?cascade=true'));
});

it('normalizes legacy Asia/Calcutta timezone on install and supports 1-click resume from failed step despite partial install artifacts', function () {
    [$owner, , , $server] = createServerModel();
    $otherUser = User::factory()->create(['root_admin' => false]);

    $failedDeploy = PterodactylDeploy::create([
        'user_id'       => $owner->id,
        'server_id'     => $server->id,
        'vmid'          => $server->vmid,
        'status'        => 'failed',
        'deploy_secret' => str_repeat('9', 64),
        'panel_fqdn'    => 'panel.henohost.site',
        'wings_fqdn'    => 'wings.henohost.site',
        'error'         => '[4/7 panel] Command failed (exit 255) at line 470: /usr/bin/php artisan migrate --seed --force --no-interaction',
        'config'        => [
            'panel_fqdn'       => 'panel.henohost.site',
            'wings_fqdn'       => 'wings.henohost.site',
            'cf_tunnel_token'  => str_repeat('T', 120),
            'admin_email'      => 'admin@henohost.site',
            'admin_username'   => 'admin',
            'admin_firstname'  => 'Heno',
            'admin_lastname'   => 'Admin',
            'admin_password'   => 'AdminPass123456',
            'db_password'      => 'DbPass12345678',
            'db_root_password' => 'RootPass123456',
            'timezone'         => 'Asia/Calcutta',
            'node_name'        => 'vertex-node-' . $server->id,
            'node_memory'      => 4096,
            'node_disk'        => 51200,
            'location_short'   => 'IN1',
        ],
    ]);

    // Unauthorized user gets 404
    $this->actingAs($otherUser)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/resume")
        ->assertNotFound();

    // GET exposes failed_step and can_resume=true
    $this->actingAs($owner)
        ->getJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl")
        ->assertOk()
        ->assertJsonPath('deploy.status', 'failed')
        ->assertJsonPath('deploy.failed_step', '4/7 panel')
        ->assertJsonPath('deploy.can_resume', true);

    // VM already has half-installed Panel, Nginx on port 80, and active cloudflared
    Http::fake(pteroRunningVmFakes(pteroBuildProbeStdout([
        'PORTS'        => "LISTEN 0 511 0.0.0.0:80 0.0.0.0:* users:((\"nginx\",pid=901,fd=6))",
        'PTERO_EXISTS' => "panel",
        'CLOUDFLARED'  => "active",
    ])));

    // Resume succeeds without conflict error and normalizes Asia/Calcutta -> Asia/Kolkata
    $this->actingAs($owner)
        ->postJson("/api/client/servers/{$server->uuid_short}/apps/pterodactyl/resume", [
            'timezone' => 'Asia/Calcutta',
        ])
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('deploy_id', $failedDeploy->id)
        ->assertJsonPath('deploy.status', 'pending');

    $failedDeploy->refresh();
    expect($failedDeploy->status)->toBe('pending');
    expect($failedDeploy->error)->toBeNull();
    expect($failedDeploy->config['timezone'])->toBe('Asia/Kolkata');
    expect($failedDeploy->config['resume_mode'])->toBeTrue();
    expect($failedDeploy->config['force_overwrite'])->toBeTrue();

    Queue::assertPushed(InstallPterodactylOnServerJob::class);

    // Running InstallPterodactylOnServerJob renders RESUME_MODE="1" and TIMEZONE="Asia/Kolkata"
    Http::fake([
        '*/status/current'     => Http::response(['data' => [
            'status' => 'running',
            'uptime' => 300,
            'cpu'    => 0.1,
            'maxmem' => 2147483648,
            'mem'    => 400000000,
        ]], 200),
        '*/agent/ping'         => Http::response(['data' => ['result' => []]], 200),
        '*/agent/exec'         => Http::response(['data' => ['pid' => 999]], 200),
        '*/agent/exec-status*' => Http::response(['data' => [
            'exited'   => 1,
            'exitcode' => 0,
            'out-data' => "ID=ubuntu\nVERSION_ID=\"24.04\"\nVERSION_CODENAME=noble\nPRETTY_NAME=\"Ubuntu 24.04.1 LTS\"\n",
        ]], 200),
        '*/agent/file-write'   => Http::response(['data' => null], 200),
    ]);

    $job = new InstallPterodactylOnServerJob($server->id, $failedDeploy->id, false);
    $job->handle(
        app(ProxmoxServerRepository::class),
        app(ProxmoxConfigRepository::class),
        app(ProxmoxPowerRepository::class),
        app(ProxmoxGuestAgentRepository::class),
        app(CloudInitTemplateService::class),
        app(CloudflareTunnelService::class),
        app(PterodactylInstallService::class),
    );

    Http::assertSent(function (Request $r) {
        if (!str_ends_with($r->url(), '/agent/file-write') || ($r->data()['file'] ?? null) !== '/root/ptero-install.sh') {
            return false;
        }
        $decoded = (string) base64_decode((string) ($r->data()['content'] ?? ''), true);
        return str_contains($decoded, 'TIMEZONE="Asia/Kolkata"')
            && str_contains($decoded, 'RESUME_MODE="1"')
            && str_contains($decoded, 'FORCE_OVERWRITE="1"');
    });
});
