<?php

use Convoy\Http\Controllers\Public\CatalogController;
use Convoy\Models\Location;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Models\TemplateGroup;
use Convoy\Models\User;
use Convoy\Models\VpsPlan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

beforeEach(function () {
    Cache::forget(CatalogController::CACHE_KEY);
});

it('returns 200 OK with exact public catalog schema, accurate stock math, and zero sensitive fields', function () {
    // Ensure global maintenance is off for this test
    DB::table('settings')->updateOrInsert(
        ['key' => 'page_maintenance_settings'],
        ['value' => json_encode(['global' => false]), 'updated_at' => now()],
    );
    DB::table('settings')->updateOrInsert(
        ['key' => 'app_installation_enabled'],
        ['value' => 'true', 'updated_at' => now()],
    );

    $platformPlan = VpsPlan::create([
        'name'        => 'Test Platform Micro',
        'ram'         => 21504,
        'cpu'         => 4,
        'disk'        => 160,
        'price'       => 1600.00,
        'plan_type'   => 'platform',
        'description' => 'Test BOLTs plan',
    ]);

    $paidPlan = VpsPlan::create([
        'name'        => 'Test Paid Pro',
        'ram'         => 8192,
        'cpu'         => 4,
        'disk'        => 120,
        'price'       => 14.50,
        'plan_type'   => 'reseller',
        'description' => 'Test USD plan',
    ]);

    $location = Location::factory()->create([
        'short_code'  => 'DE-TEST',
        'description' => 'Frankfurt, Germany',
    ]);

    $owner = User::factory()->create();

    // Visible node with 100 GiB RAM + 20% overallocate = 120 GiB effective, 200 GiB disk + 0% overallocate
    $visibleNode = Node::factory()->for($location)->create([
        'name'                => 'Public-Node-Alpha',
        'fqdn'                => 'secret-internal-alpha.pve.local',
        'cluster'             => 'secret-cluster-alpha',
        'token_id'            => 'root@pam!super-secret-token-id',
        'secret'              => 'super-secret-pve-api-key-999',
        'ssh_host'            => '10.99.88.77',
        'ssh_username'        => 'root-secret-user',
        'ssh_private_key'     => '-----BEGIN PRIVATE KEY-----SECRETKEYDATA',
        'port'                => 8006,
        'hidden'              => false,
        'memory'              => 102400 * 1048576, // 102400 MiB stored in DB
        'memory_overallocate' => 20,               // effective: 122880 MiB
        'disk'                => 204800 * 1048576, // 204800 MiB stored in DB
        'disk_overallocate'   => 0,
    ]);

    // Allocate 61440 MiB RAM (50% of 122880 MiB) and 51200 MiB disk (25% of 204800 MiB)
    $uuid1 = (string) Str::uuid();
    Server::factory()->create([
        'uuid'            => $uuid1,
        'uuid_short'      => substr($uuid1, 0, 8),
        'user_id'         => $owner->id,
        'node_id'         => $visibleNode->id,
        'cpu'             => 4,
        'memory'          => 61440 * 1048576,
        'disk'            => 51200 * 1048576,
        'backup_limit'    => 1,
        'snapshot_limit'  => 1,
        'bandwidth_limit' => 100 * 1048576,
    ]);

    // Full visible node (100% RAM allocated)
    $fullNode = Node::factory()->for($location)->create([
        'name'                => 'Public-Node-Full',
        'fqdn'                => 'secret-internal-full.pve.local',
        'hidden'              => false,
        'memory'              => 16384 * 1048576,
        'memory_overallocate' => 0,
        'disk'                => 102400 * 1048576,
        'disk_overallocate'   => 0,
    ]);

    $uuid2 = (string) Str::uuid();
    Server::factory()->create([
        'uuid'            => $uuid2,
        'uuid_short'      => substr($uuid2, 0, 8),
        'user_id'         => $owner->id,
        'node_id'         => $fullNode->id,
        'cpu'             => 4,
        'memory'          => 16384 * 1048576,
        'disk'            => 10240 * 1048576,
        'backup_limit'    => 1,
        'snapshot_limit'  => 1,
        'bandwidth_limit' => 100 * 1048576,
    ]);

    // Hidden node (must NEVER appear in response)
    $hiddenNode = Node::factory()->for($location)->create([
        'name'   => 'Secret-Hidden-Node',
        'fqdn'   => 'secret-hidden-node.pve.local',
        'hidden' => true,
    ]);

    // Templates on visible nodes (including a duplicate name across nodes + a hidden template)
    $visibleGroupA = TemplateGroup::create([
        'node_id' => $visibleNode->id,
        'name'    => 'Linux A',
        'hidden'  => false,
    ]);
    $visibleGroupB = TemplateGroup::create([
        'node_id' => $fullNode->id,
        'name'    => 'Linux B',
        'hidden'  => false,
    ]);
    $hiddenGroup = TemplateGroup::create([
        'node_id' => $visibleNode->id,
        'name'    => 'Hidden Group',
        'hidden'  => true,
    ]);
    $hiddenNodeGroup = TemplateGroup::create([
        'node_id' => $hiddenNode->id,
        'name'    => 'Hidden Node Group',
        'hidden'  => false,
    ]);

    $visibleTpl = Template::create([
        'template_group_id' => $visibleGroupA->id,
        'name'              => 'Test Ubuntu 24.04 Unique',
        'vmid'              => 9001,
        'hidden'            => false,
    ]);
    // Duplicate name on second visible node -> should be deduplicated
    Template::create([
        'template_group_id' => $visibleGroupB->id,
        'name'              => 'Test Ubuntu 24.04 Unique',
        'vmid'              => 9002,
        'hidden'            => false,
    ]);
    // Hidden template on visible node -> excluded
    $hiddenTpl = Template::create([
        'template_group_id' => $visibleGroupA->id,
        'name'              => 'Test Hidden Template',
        'vmid'              => 9003,
        'hidden'            => true,
    ]);
    // Template in hidden group -> excluded
    $hiddenGroupTpl = Template::create([
        'template_group_id' => $hiddenGroup->id,
        'name'              => 'Test Hidden Group Template',
        'vmid'              => 9004,
        'hidden'            => false,
    ]);
    // Template on hidden node -> excluded
    $hiddenNodeTpl = Template::create([
        'template_group_id' => $hiddenNodeGroup->id,
        'name'              => 'Test Hidden Node Template',
        'vmid'              => 9005,
        'hidden'            => false,
    ]);

    // Call unauthenticated endpoint
    $response = $this->getJson('/api/public/catalog');

    $response->assertOk();

    // Verify Cache-Control directives
    $cacheControl = strtolower((string) $response->headers->get('Cache-Control'));
    expect($cacheControl)->toContain('public');
    expect($cacheControl)->toContain('max-age=30');
    expect($cacheControl)->toContain('s-maxage=60');
    expect($cacheControl)->toContain('stale-while-revalidate=120');

    // Verify top-level contract structure
    $response->assertJsonStructure([
        'platform_plans' => [
            '*' => ['id', 'name', 'cpu', 'ram_mb', 'disk_gb', 'bolts', 'invites', 'description'],
        ],
        'paid_plans' => [
            '*' => ['id', 'name', 'cpu', 'ram_mb', 'disk_gb', 'price_usd', 'description'],
        ],
        'nodes' => [
            '*' => ['id', 'name', 'location_code', 'location_name', 'memory_utilization_pct', 'disk_utilization_pct', 'in_stock', 'status'],
        ],
        'templates' => [
            '*' => ['uuid', 'name'],
        ],
        'meta' => [
            'status',
            'maintenance',
            'app_installation_enabled',
            'earn_awards_settings',
            'generated_at',
        ],
    ]);

    $data = $response->json();

    // Verify platform plan mapping & invites calculation (1600 / 200 = 8)
    $foundPlatformPlan = collect($data['platform_plans'])->firstWhere('id', $platformPlan->id);
    expect($foundPlatformPlan)->toBe([
        'id'          => $platformPlan->id,
        'name'        => 'Test Platform Micro',
        'cpu'         => 4,
        'ram_mb'      => 21504,
        'disk_gb'     => 160,
        'bolts'       => 1600,
        'invites'     => 8,
        'description' => 'Test BOLTs plan',
    ]);
    // Reseller-only plan must not appear in platform_plans
    expect(collect($data['platform_plans'])->firstWhere('id', $paidPlan->id))->toBeNull();

    // Verify paid plan mapping
    $foundPaidPlan = collect($data['paid_plans'])->firstWhere('id', $paidPlan->id);
    expect($foundPaidPlan)->toBe([
        'id'          => $paidPlan->id,
        'name'        => 'Test Paid Pro',
        'cpu'         => 4,
        'ram_mb'      => 8192,
        'disk_gb'     => 120,
        'price_usd'   => 14.5,
        'description' => 'Test USD plan',
    ]);
    // Platform-only plan must not appear in paid_plans
    expect(collect($data['paid_plans'])->firstWhere('id', $platformPlan->id))->toBeNull();

    // Verify visible node MiB utilization math & stock
    $foundAlpha = collect($data['nodes'])->firstWhere('id', $visibleNode->id);
    expect($foundAlpha)->toBe([
        'id'                     => $visibleNode->id,
        'name'                   => 'Public-Node-Alpha',
        'location_code'          => 'DE-TEST',
        'location_name'          => 'Frankfurt, Germany',
        'memory_utilization_pct' => 50,
        'disk_utilization_pct'   => 25,
        'in_stock'               => true,
        'status'                 => 'operational',
    ]);

    // Verify full node reports full / out of stock
    $foundFull = collect($data['nodes'])->firstWhere('id', $fullNode->id);
    expect($foundFull['memory_utilization_pct'])->toBe(100);
    expect($foundFull['in_stock'])->toBeFalse();
    expect($foundFull['status'])->toBe('full');

    // Verify hidden node is excluded
    expect(collect($data['nodes'])->firstWhere('id', $hiddenNode->id))->toBeNull();

    // Verify templates: visible included once (deduplicated), hidden/hidden-group/hidden-node excluded
    $matchingVisibleTpls = collect($data['templates'])->where('name', 'Test Ubuntu 24.04 Unique');
    expect($matchingVisibleTpls->count())->toBe(1);
    expect($matchingVisibleTpls->first()['uuid'])->toBe($visibleTpl->uuid);

    $returnedTemplateUuids = collect($data['templates'])->pluck('uuid')->all();
    expect($returnedTemplateUuids)->not->toContain($hiddenTpl->uuid);
    expect($returnedTemplateUuids)->not->toContain($hiddenGroupTpl->uuid);
    expect($returnedTemplateUuids)->not->toContain($hiddenNodeTpl->uuid);

    // Verify meta fields
    expect($data['meta']['status'])->toBe('operational');
    expect($data['meta']['maintenance'])->toBeFalse();
    expect($data['meta']['app_installation_enabled'])->toBeTrue();
    expect($data['meta']['earn_awards_settings'])->toBeArray();
    expect($data['meta']['generated_at'])->toBeString()->not->toBeEmpty();

    // Verify NO sensitive keys exist on any node item
    $forbiddenKeys = [
        'fqdn',
        'token_id',
        'secret',
        'ssh_password',
        'ssh_key',
        'ssh_private_key',
        'ssh_host',
        'ssh_port',
        'ssh_username',
        'port',
        'cluster',
        'ip_address',
        'addresses',
    ];
    foreach ($data['nodes'] as $nodeRow) {
        foreach ($forbiddenKeys as $forbiddenKey) {
            expect($nodeRow)->not->toHaveKey($forbiddenKey);
        }
    }

    // Verify NO sensitive values leaked anywhere in raw response body
    $rawBody = $response->getContent();
    expect($rawBody)->not->toContain('secret-internal-alpha.pve.local');
    expect($rawBody)->not->toContain('secret-cluster-alpha');
    expect($rawBody)->not->toContain('root@pam!super-secret-token-id');
    expect($rawBody)->not->toContain('super-secret-pve-api-key-999');
    expect($rawBody)->not->toContain('10.99.88.77');
    expect($rawBody)->not->toContain('root-secret-user');
    expect($rawBody)->not->toContain('SECRETKEYDATA');
    expect($rawBody)->not->toContain('Secret-Hidden-Node');

    // Verify payload was cached under the required cache key
    expect(Cache::has(CatalogController::CACHE_KEY))->toBeTrue();
});

it('reflects global maintenance mode in meta and node statuses', function () {
    $location = Location::factory()->create([
        'short_code'  => 'US-TEST',
        'description' => 'New York, USA',
    ]);

    $node = Node::factory()->for($location)->create([
        'name'                => 'Public-Node-Maint',
        'hidden'              => false,
        'memory'              => 65536 * 1048576,
        'memory_overallocate' => 0,
        'disk'                => 204800 * 1048576,
        'disk_overallocate'   => 0,
    ]);

    DB::table('settings')->updateOrInsert(
        ['key' => 'page_maintenance_settings'],
        ['value' => json_encode(['global' => true]), 'updated_at' => now()],
    );

    $response = $this->getJson('/api/public/catalog');
    $response->assertOk();

    $data = $response->json();
    expect($data['meta']['maintenance'])->toBeTrue();
    expect($data['meta']['status'])->toBe('maintenance');

    $foundNode = collect($data['nodes'])->firstWhere('id', $node->id);
    expect($foundNode)->not->toBeNull();
    expect($foundNode['status'])->toBe('maintenance');
    expect($foundNode['in_stock'])->toBeFalse();
});
