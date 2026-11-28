<?php

use Convoy\Http\Controllers\Client\PterodactylDeployController;
use Convoy\Jobs\Server\BootstrapVmViaAgentJob;
use Convoy\Models\PterodactylDeploy;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Services\CloudflareTunnelService;
use Convoy\Services\CloudInitTemplateService;
use Convoy\Services\Servers\CloudinitService;
use Convoy\Services\Servers\SyncBuildService;
use Convoy\Services\VertexTunnelService;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

it('renders pterodactyl-install.sh with LF endings, no unreplaced vars, and escaped shell chars', function () {
    $baseVars = [
        'PANEL_FQDN'       => 'panel.example.com',
        'WINGS_FQDN'       => 'wings.example.com',
        'CF_TUNNEL_TOKEN'  => 'tok$en"value',
        'ADMIN_EMAIL'      => 'admin@example.com',
        'ADMIN_USERNAME'   => 'admin',
        'ADMIN_FIRSTNAME'  => 'Alex',
        'ADMIN_LASTNAME'   => 'Smith',
        'ADMIN_PASSWORD'   => 'Pass12345678',
        'DB_PASSWORD'      => 'DbPass123456',
        'DB_ROOT_PASSWORD' => 'RootPass1234',
        'TIMEZONE'         => 'UTC',
        'NODE_NAME'        => 'vertex-node-1',
        'NODE_MEMORY'      => '4096',
        'NODE_DISK'        => '51200',
        'LOCATION_SHORT'   => 'US1',
        'DEPLOY_ID'        => '42',
        'DEPLOY_SECRET'    => 'deadbeef',
        'WEBHOOK_URL'      => 'https://panel.example.com/api/deploy/pterodactyl/webhook',
        'FORCE_OVERWRITE'  => '0',
        'RESUME_MODE'      => '0',
    ];

    $rendered = app(CloudInitTemplateService::class)->render('pterodactyl-install.sh', $baseVars);

    expect($rendered)->not->toContain("\r");
    expect($rendered)->toContain('CF_TUNNEL_TOKEN="tok\\$en\\"value"');
    expect($rendered)->toContain('FORCE_OVERWRITE="0"');
    expect($rendered)->toContain('RESUME_MODE="0"');
    expect(preg_match('/##[A-Z_]+##/', $rendered))->toBe(0);

    $renderedOverwrite = app(CloudInitTemplateService::class)->render('pterodactyl-install.sh', [
        ...$baseVars,
        'FORCE_OVERWRITE' => '1',
        'RESUME_MODE'     => '1',
    ]);

    expect($renderedOverwrite)->not->toContain("\r");
    expect($renderedOverwrite)->toContain('FORCE_OVERWRITE="1"');
    expect($renderedOverwrite)->toContain('RESUME_MODE="1"');
    expect(preg_match('/##[A-Z_]+##/', $renderedOverwrite))->toBe(0);
});

it('normalizes legacy IANA timezone aliases and invalid timezones safely', function () {
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone('Asia/Calcutta'))->toBe('Asia/Kolkata');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone('asia/calcutta'))->toBe('Asia/Kolkata');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone('Asia/Kolkata'))->toBe('Asia/Kolkata');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone('Europe/Kiev'))->toBe('Europe/Kyiv');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone('Asia/Saigon'))->toBe('Asia/Ho_Chi_Minh');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone('Etc/UTC'))->toBe('UTC');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone('Not/A_Real_Zone'))->toBe('UTC');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone(''))->toBe('UTC');
    expect(\Convoy\Services\Pterodactyl\PterodactylInstallService::normalizeTimezone(null))->toBe('UTC');
});

it('uses supplied plain password and ignores masked proxmox cipassword in cloud-init user data', function () {
    Http::fake([
        '*/qemu/*/config' => Http::sequence()
            ->push(['data' => ['ciuser' => 'root', 'cipassword' => '**********']], 200)
            ->push(['data' => ['ciuser' => 'root', 'cipassword' => '**********']], 200),
    ]);

    [, , , $server] = createServerModel();
    $service = app(CloudinitService::class);

    $withoutPlain = $service->generateCloudInitUserDataArray($server);
    expect($withoutPlain)->not->toHaveKey('password');

    $withPlain = $service->generateCloudInitUserDataArray($server, 'RealSecretPass99');
    expect($withPlain['password'])->toBe('RealSecretPass99');
    expect($withPlain['chpasswd'])->toBe(['expire' => false]);
});

it('normalizes CRLF to LF when dumping multi-line write_files content', function () {
    $yaml = app(CloudinitService::class)->dumpCloudInitArray([
        'write_files' => [
            [
                'path'        => '/root/test.sh',
                'permissions' => '0700',
                'content'     => "#!/bin/bash\r\necho ok\r\n",
            ],
        ],
    ]);

    expect($yaml)->not->toContain("\r");
    expect($yaml)->toContain("content: |\n");
    expect($yaml)->toContain("      #!/bin/bash\n");
});

it('enables guest agent and regenerates native cloud-init in SyncBuildService without SSH or snippets', function () {
    Http::fake([
        '*/qemu/*/config'    => Http::response(['data' => [
            'ciuser'       => 'root',
            'cipassword'   => '**********',
            'name'         => 'ptero-vps.vertex-vms.host',
            'searchdomain' => 'ptero-vps.vertex-vms.host',
            'nameserver'   => '1.1.1.1',
        ]], 200),
        '*/qemu/*/cloudinit' => Http::response(['data' => null], 200),
    ]);

    [, , , $server] = createServerModel();

    app(SyncBuildService::class)->handle($server, 'UserRootPass123');

    Http::assertSent(function (Request $r) {
        return $r->method() === 'PUT'
            && str_ends_with($r->url(), '/cloudinit')
            && $r->body() === '{}';
    });

    Http::assertSent(function (Request $r) {
        $data = $r->data();
        return $r->method() === 'POST'
            && str_contains($r->url(), '/config')
            && ($data['agent'] ?? null) == 1
            && ! array_key_exists('cicustom', $data);
    });

    Http::assertNotSent(function (Request $r) {
        return str_contains($r->url(), '/storage/') && str_contains($r->url(), '/upload');
    });
});

it('bootstraps vertex tunnel key and pterodactyl installer via QEMU Guest Agent REST API', function () {
    Http::fake([
        '*/agent/ping'        => Http::response(['data' => ['result' => []]], 200),
        '*/agent/file-write'  => Http::response(['data' => null], 200),
        '*/agent/exec'        => Http::response(['data' => ['pid' => 4242]], 200),
        '*/agent/exec-status' => Http::response(['data' => ['exited' => 1, 'exitcode' => 0]], 200),
    ]);

    [$user, , , $server] = createServerModel();

    $deploy = PterodactylDeploy::create([
        'user_id'       => $user->id,
        'server_id'     => $server->id,
        'vmid'          => $server->vmid,
        'status'        => 'provisioning',
        'deploy_secret' => str_repeat('a', 64),
        'panel_fqdn'    => 'panel.example.com',
        'wings_fqdn'    => 'wings.example.com',
        'config'        => [
            'panel_fqdn'       => 'panel.example.com',
            'wings_fqdn'       => 'wings.example.com',
            'cf_tunnel_token'  => str_repeat('x', 120),
            'admin_email'      => 'admin@example.com',
            'admin_username'   => 'admin',
            'admin_firstname'  => 'Alex',
            'admin_lastname'   => 'Smith',
            'admin_password'   => 'AdminPass123456',
            'db_password'      => 'DbPass12345678',
            'db_root_password' => 'RootPass123456',
            'timezone'         => 'UTC',
            'node_name'        => 'vertex-node-' . $server->id,
            'node_memory'      => 4096,
            'node_disk'        => 51200,
            'location_short'   => 'US1',
        ],
    ]);

    $tunnelMock = \Mockery::mock(VertexTunnelService::class);
    $tunnelMock->shouldReceive('provision')->once()->andReturn("-----BEGIN OPENSSH PRIVATE KEY-----\ntestkey\n-----END OPENSSH PRIVATE KEY-----");
    app()->instance(VertexTunnelService::class, $tunnelMock);

    $job = new BootstrapVmViaAgentJob($server->id);
    $job->handle(
        app(ProxmoxGuestAgentRepository::class),
        $tunnelMock,
        app(CloudInitTemplateService::class),
        app(CloudflareTunnelService::class),
    );

    $deploy->refresh();
    expect($deploy->status)->toBe('installing');

    Http::assertSent(function (Request $r) {
        return $r->method() === 'POST'
            && str_ends_with($r->url(), '/agent/ping')
            && $r->body() === '{}';
    });

    Http::assertSent(function (Request $r) {
        return str_ends_with($r->url(), '/agent/file-write')
            && ($r->data()['file'] ?? null) === '/tmp/.vertex_vm_key';
    });

    Http::assertSent(function (Request $r) {
        return str_ends_with($r->url(), '/agent/file-write')
            && ($r->data()['file'] ?? null) === '/root/ptero-install.sh'
            && ($r->data()['encode'] ?? null) === 0
            && str_contains((string) base64_decode((string) ($r->data()['content'] ?? ''), true), 'PANEL_FQDN="panel.example.com"');
    });

    Http::assertSent(function (Request $r) {
        $cmd = $r->data()['command'][2] ?? '';
        return str_ends_with($r->url(), '/agent/exec')
            && str_contains($cmd, 'systemd-run --unit=vertex-ptero-install')
            && str_contains($cmd, 'flock -n /var/lock/ptero-install.lock bash /root/ptero-install.sh');
    });
});

it('chunks files larger than 42 KB in ProxmoxGuestAgentRepository::fileWrite', function () {
    Http::fake([
        '*/agent/file-write'  => Http::response(['data' => null], 200),
        '*/agent/exec'        => Http::response(['data' => ['pid' => 99]], 200),
        '*/agent/exec-status' => Http::response(['data' => ['exited' => 1, 'exitcode' => 0]], 200),
    ]);

    [, , , $server] = createServerModel();
    $repo = app(ProxmoxGuestAgentRepository::class)->setServer($server);
    $repo->fileWrite('/root/large.sh', str_repeat('A', 70 * 1024));

    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/agent/file-write') && ($r->data()['file'] ?? '') === '/root/large.sh.part0');
    Http::assertSent(fn (Request $r) => str_ends_with($r->url(), '/agent/file-write') && ($r->data()['file'] ?? '') === '/root/large.sh.part1');
    Http::assertSent(function (Request $r) {
        $cmd = $r->data()['command'][2] ?? '';
        return str_ends_with($r->url(), '/agent/exec') && str_contains($cmd, '/root/large.sh.part0') && str_contains($cmd, '/root/large.sh.part1');
    });
});

it('rejects serverless standalone pterodactyl store and expires stale deploys after 35 minutes', function () {
    [$user] = createServerModel();

    $storeRes = $this->actingAs($user)->postJson('/api/client/deploy/pterodactyl', []);
    $storeRes->assertStatus(422);

    $deploy = PterodactylDeploy::create([
        'user_id'       => $user->id,
        'status'        => 'installing',
        'deploy_secret' => str_repeat('b', 64),
        'panel_fqdn'    => 'panel.example.com',
        'wings_fqdn'    => 'wings.example.com',
    ]);
    PterodactylDeploy::where('id', $deploy->id)->update([
        'updated_at' => now()->subMinutes(40),
    ]);

    $showRes = $this->actingAs($user)->getJson("/api/client/deploy/pterodactyl/{$deploy->id}");
    $showRes->assertOk()
        ->assertJsonPath('status', 'failed');

    expect($showRes->json('error'))->toContain('timed out after 35 minutes');
});

it('rejects reserved and invalid cloudflare subdomain slugs', function () {
    config()->set('services.cloudflare_ptero', [
        'api_token'   => 'cf-test-token',
        'account_id'  => 'acct-123',
        'zone_id'     => 'zone-456',
        'base_domain' => 'vertexnodes.top',
    ]);

    $cf = app(CloudflareTunnelService::class);

    expect($cf->validateAndCheckAvailability('ab')['available'])->toBeFalse();
    expect($cf->validateAndCheckAvailability('admin')['available'])->toBeFalse();
    expect($cf->validateAndCheckAvailability('my-vertex-srv')['available'])->toBeFalse();
    expect($cf->validateAndCheckAvailability('bad--slug')['available'])->toBeFalse();
});

it('provisions and cleans up cloudflare tunnel and dns records', function () {
    config()->set('services.cloudflare_ptero', [
        'api_token'   => 'cf-test-token',
        'account_id'  => 'acct-123',
        'zone_id'     => 'zone-456',
        'base_domain' => 'vertexnodes.top',
    ]);

    Http::fake([
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records?*' => Http::response(['success' => true, 'result' => []], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel' => Http::response(['success' => true, 'result' => ['id' => 'tun-uuid-1']], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/tun-uuid-1/token' => Http::response(['success' => true, 'result' => str_repeat('t', 120)], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/tun-uuid-1/configurations' => Http::response(['success' => true, 'result' => []], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records' => Http::sequence()
            ->push(['success' => true, 'result' => ['id' => 'rec-panel-1']], 200)
            ->push(['success' => true, 'result' => ['id' => 'rec-wings-1']], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/rec-panel-1' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/zones/zone-456/dns_records/rec-wings-1' => Http::response(['success' => true], 200),
        'https://api.cloudflare.com/client/v4/accounts/acct-123/cfd_tunnel/tun-uuid-1?cascade=true' => Http::response(['success' => true], 200),
    ]);

    $cf = app(CloudflareTunnelService::class);
    $avail = $cf->validateAndCheckAvailability('alpha-node');
    expect($avail['available'])->toBeTrue();
    expect($avail['panel_fqdn'])->toBe('alpha-node-panel.vertexnodes.top');
    expect($avail['wings_fqdn'])->toBe('alpha-node-wings.vertexnodes.top');

    $res = $cf->provision('alpha-node');
    expect($res['cf_tunnel_id'])->toBe('tun-uuid-1');
    expect($res['cf_panel_record_id'])->toBe('rec-panel-1');
    expect($res['cf_wings_record_id'])->toBe('rec-wings-1');

    [$user] = createServerModel();
    $deploy = PterodactylDeploy::create([
        'user_id'            => $user->id,
        'status'             => 'complete',
        'deploy_secret'      => str_repeat('c', 64),
        'subdomain_slug'     => 'alpha-node',
        'cf_tunnel_id'       => $res['cf_tunnel_id'],
        'cf_panel_record_id' => $res['cf_panel_record_id'],
        'cf_wings_record_id' => $res['cf_wings_record_id'],
    ]);

    $cf->cleanup($deploy);
    $deploy->refresh();
    expect($deploy->cf_tunnel_id)->toBeNull();
    expect($deploy->cf_panel_record_id)->toBeNull();
    expect($deploy->cf_wings_record_id)->toBeNull();
});
