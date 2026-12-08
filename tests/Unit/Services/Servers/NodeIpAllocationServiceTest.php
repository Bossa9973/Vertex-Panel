<?php

use Convoy\Models\Address;
use Convoy\Models\AddressPool;
use Convoy\Models\Location;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\User;
use Convoy\Services\Servers\NodeIpAllocationService;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

function makeNodeWithPools(string $mode, string $primary = 'ipv4', int $v4Count = 0, int $v6Count = 0): array
{
    $location = Location::factory()->create();
    $node = Node::factory()->for($location)->create([
        'ip_allocation_mode' => $mode,
        'primary_ip_version' => $primary,
    ]);

    $v4Pool = AddressPool::create(['name' => 'Pool V4 ' . uniqid()]);
    $v6Pool = AddressPool::create(['name' => 'Pool V6 ' . uniqid()]);
    $node->addressPools()->attach([$v4Pool->id, $v6Pool->id]);

    $v4s = [];
    for ($i = 1; $i <= $v4Count; $i++) {
        $v4s[] = Address::create([
            'address_pool_id' => $v4Pool->id,
            'server_id' => null,
            'type' => 'ipv4',
            'address' => "10.10.0.{$i}",
            'cidr' => 24,
            'gateway' => '10.10.0.1',
            'mac_address' => null,
        ]);
    }

    $v6s = [];
    for ($i = 1; $i <= $v6Count; $i++) {
        $v6s[] = Address::create([
            'address_pool_id' => $v6Pool->id,
            'server_id' => null,
            'type' => 'ipv6',
            'address' => "2001:db8::{$i}",
            'cidr' => 64,
            'gateway' => '2001:db8::1',
            'mac_address' => null,
        ]);
    }

    return [$node, $v4s, $v6s];
}

it('allocates both 1 IPv4 and 1 IPv6 on dual_stack nodes', function () {
    [$node] = makeNodeWithPools('dual_stack', 'ipv6', 2, 2);

    $ids = app(NodeIpAllocationService::class)->selectAddressIdsForNode($node);

    expect($ids)->toHaveCount(2);

    $types = Address::whereIn('id', $ids)->pluck('type')->sort()->values()->all();
    expect($types)->toBe(['ipv4', 'ipv6']);
});

it('strictly blocks dual_stack allocation with HTTP 422 when IPv4 is exhausted', function () {
    [$node] = makeNodeWithPools('dual_stack', 'ipv6', 0, 3);

    expect(fn () => app(NodeIpAllocationService::class)->selectAddressIdsForNode($node))
        ->toThrow(UnprocessableEntityHttpException::class, 'no available IPv4 addresses');
});

it('strictly blocks dual_stack allocation with HTTP 422 when IPv6 is exhausted', function () {
    [$node] = makeNodeWithPools('dual_stack', 'ipv4', 3, 0);

    expect(fn () => app(NodeIpAllocationService::class)->selectAddressIdsForNode($node))
        ->toThrow(UnprocessableEntityHttpException::class, 'no available IPv6 addresses');
});

it('allocates only IPv6 on ipv6_only nodes even when IPv4 pool is empty', function () {
    [$node] = makeNodeWithPools('ipv6_only', 'ipv6', 0, 2);

    $ids = app(NodeIpAllocationService::class)->selectAddressIdsForNode($node);

    expect($ids)->toHaveCount(1);
    expect(Address::find($ids[0])->type)->toBe('ipv6');
});

it('allocates only IPv4 on ipv4_only nodes even when IPv6 pool is empty', function () {
    [$node] = makeNodeWithPools('ipv4_only', 'ipv4', 2, 0);

    $ids = app(NodeIpAllocationService::class)->selectAddressIdsForNode($node);

    expect($ids)->toHaveCount(1);
    expect(Address::find($ids[0])->type)->toBe('ipv4');
});

it('atomically binds both addresses to a server and refreshes addresses relation', function () {
    [$node] = makeNodeWithPools('dual_stack', 'ipv6', 1, 1);
    $user = User::factory()->create();
    $server = Server::factory()->create([
        'user_id' => $user->id,
        'node_id' => $node->id,
    ]);

    $ids = app(NodeIpAllocationService::class)->allocateAndAttach($server);

    expect($ids)->toHaveCount(2);
    expect($server->addresses)->toHaveCount(2);
    expect($server->getPrimaryAddress()->type)->toBe('ipv6');
});
