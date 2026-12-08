<?php

use Convoy\Models\Address;
use Convoy\Models\AddressPool;
use Convoy\Models\User;

function attachDualStackAddresses($node, $server, string $v4 = '10.50.0.10', string $v6 = '2001:db8:50::10'): array
{
    $pool = AddressPool::create(['name' => 'Dual Pool ' . uniqid()]);
    $node->addressPools()->attach($pool->id);

    $addr4 = Address::create([
        'address_pool_id' => $pool->id,
        'server_id' => $server->id,
        'type' => 'ipv4',
        'address' => $v4,
        'cidr' => 24,
        'gateway' => '10.50.0.1',
        'mac_address' => null,
    ]);

    $addr6 = Address::create([
        'address_pool_id' => $pool->id,
        'server_id' => $server->id,
        'type' => 'ipv6',
        'address' => $v6,
        'cidr' => 64,
        'gateway' => '2001:db8:50::1',
        'mac_address' => null,
    ]);

    $server->load(['addresses', 'node']);

    return [$addr4, $addr6];
}

it('inherits node primary_ip_version when VM preference is null and respects per-VM override', function () {
    [,, $node, $server] = createServerModel();
    $node->update(['ip_allocation_mode' => 'dual_stack', 'primary_ip_version' => 'ipv6']);
    attachDualStackAddresses($node, $server, '10.50.0.10', '2001:db8:50::10');

    // Inheriting VM follows node primary (IPv6)
    expect($server->primary_ip_preference)->toBeNull();
    expect($server->getEffectivePrimaryIpVersion())->toBe('ipv6');
    expect($server->getPrimaryAddress()->address)->toBe('2001:db8:50::10');

    // Flipping node primary to IPv4 immediately updates inheriting VM
    $node->update(['primary_ip_version' => 'ipv4']);
    $server->load('node');
    expect($server->getEffectivePrimaryIpVersion())->toBe('ipv4');
    expect($server->getPrimaryAddress()->address)->toBe('10.50.0.10');

    // Explicit per-VM override stays fixed even when node changes
    $server->update(['primary_ip_preference' => 'ipv6']);
    $server->refresh()->load(['addresses', 'node']);
    expect($server->getEffectivePrimaryIpVersion())->toBe('ipv6');
    expect($server->getPrimaryAddress()->address)->toBe('2001:db8:50::10');
});

it('hides secondary IP from Client API while exposing all IPs in Admin API', function () {
    [$user,, $node, $server] = createServerModel();
    $node->update(['ip_allocation_mode' => 'dual_stack', 'primary_ip_version' => 'ipv6']);
    attachDualStackAddresses($node, $server, '10.60.0.22', '2001:db8:60::22');

    // Client endpoint: ONLY primary IPv6 returned; IPv4 is completely filtered out
    $clientRes = $this->actingAs($user)->getJson("/api/client/servers/{$server->uuid}");
    $clientRes->assertOk();
    $clientData = $clientRes->json('data');

    expect($clientData['primary_ip'])->toBe('2001:db8:60::22');
    expect($clientData['primary_ip_type'])->toBe('ipv6');
    expect($clientData['limits']['addresses']['ipv4'])->toBe([]);
    expect($clientData['limits']['addresses']['ipv6'])->toHaveCount(1);
    expect($clientData['limits']['addresses']['ipv6'][0]['address'])->toBe('2001:db8:60::22');
    expect(json_encode($clientData))->not->toContain('10.60.0.22');

    // Admin endpoint: BOTH IPv4 and IPv6 returned + primary metadata
    $admin = User::factory()->create(['root_admin' => true]);
    $adminRes = $this->actingAs($admin)->getJson("/api/admin/servers/{$server->id}");
    $adminRes->assertOk();
    $adminData = $adminRes->json('data');

    expect($adminData['primary_ip'])->toBe('2001:db8:60::22');
    expect($adminData['effective_primary_ip_version'])->toBe('ipv6');
    expect($adminData['limits']['addresses']['ipv4'])->toHaveCount(1);
    expect($adminData['limits']['addresses']['ipv6'])->toHaveCount(1);
});

it('allows admin to configure node ip_allocation_mode and primary_ip_version with single-stack normalization', function () {
    [,, $node] = createServerModel();
    $admin = User::factory()->create(['root_admin' => true]);

    $payload = [
        'location_id' => $node->location_id,
        'name' => $node->name,
        'cluster' => $node->cluster,
        'verify_tls' => true,
        'fqdn' => $node->fqdn,
        'port' => $node->port,
        'memory' => $node->memory,
        'memory_overallocate' => $node->memory_overallocate,
        'disk' => $node->disk,
        'disk_overallocate' => $node->disk_overallocate,
        'vm_storage' => $node->vm_storage,
        'backup_storage' => $node->backup_storage,
        'iso_storage' => $node->iso_storage,
        'network' => $node->network,
        'ip_allocation_mode' => 'dual_stack',
        'primary_ip_version' => 'ipv6',
    ];

    $res = $this->actingAs($admin)->putJson("/api/admin/nodes/{$node->id}", $payload);
    $res->assertOk();
    expect($res->json('data.ip_allocation_mode'))->toBe('dual_stack');
    expect($res->json('data.primary_ip_version'))->toBe('ipv6');

    // Switching to ipv4_only auto-normalizes primary_ip_version to ipv4
    $payload['ip_allocation_mode'] = 'ipv4_only';
    $payload['primary_ip_version'] = 'ipv6';
    $res2 = $this->actingAs($admin)->putJson("/api/admin/nodes/{$node->id}", $payload);
    $res2->assertOk();
    expect($res2->json('data.ip_allocation_mode'))->toBe('ipv4_only');
    expect($res2->json('data.primary_ip_version'))->toBe('ipv4');
});
