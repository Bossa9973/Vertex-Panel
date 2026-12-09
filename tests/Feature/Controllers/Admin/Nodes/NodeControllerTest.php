<?php


use Convoy\Models\Location;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    $this->user = User::factory()->create([
        'root_admin' => true,
    ]);
    $this->location = Location::factory()->create();
    $this->node = Node::factory()->for($this->location)->create();
});

it('can fetch nodes', function () {
    $response = $this->actingAs($this->user)->getJson('/api/admin/nodes');

    $response->assertOk();
});

it('can fetch a node', function () {
    $response = $this->actingAs($this->user)->getJson("/api/admin/nodes/{$this->node->id}");

    $response->assertOk();
});

it('can create a node', function () {
    $response = $this->actingAs($this->user)->postJson('/api/admin/nodes', [
        'location_id' => $this->location->id,
        'name' => 'Test Node',
        'cluster' => 'proxmox',
        'fqdn' => 'example.com',
        'token_id' => 'test-token',
        'secret' => 'test-secret',
        'port' => 8006,
        'memory' => 64 * 1024 * 1024 * 1024, // 64GB,
        'memory_overallocate' => 0,
        'disk' => 512 * 1024 * 1024 * 1024, // 512GB,
        'disk_overallocate' => 0,
        'vm_storage' => 'local-lvm',
        'backup_storage' => 'local-lvm',
        'iso_storage' => 'local-lvm',
        'network' => 'vmbr0',
    ]);

    $response->assertOk();
});

it('can update a node', function () {
    $response = $this->actingAs($this->user)->putJson("/api/admin/nodes/{$this->node->id}", [
        'location_id' => $this->location->id,
        'name' => 'Test Node',
        'cluster' => 'proxmox',
        'fqdn' => 'example.com',
        'token_id' => 'test-token',
        'secret' => 'test-secret',
        'port' => 8006,
        'memory' => 64 * 1024 * 1024 * 1024, // 64GB,
        'memory_overallocate' => 0,
        'disk' => 512 * 1024 * 1024 * 1024, // 512GB,
        'disk_overallocate' => 0,
        'vm_storage' => 'local-lvm',
        'backup_storage' => 'local-lvm',
        'iso_storage' => 'local-lvm',
        'network' => 'vmbr0',
    ]);

    $response->assertOk();
});

it("can't downsize without over-allocating", function () {
    $node = Node::factory()->for($this->location)->create([
        'memory' => 64 * 1024 * 1024 * 1024, // 64GB,
        'disk' => 512 * 1024 * 1024 * 1024, // 512GB,
    ]);

    Server::factory()->for($node)->for($this->user)->create([
        'memory' => 32 * 1024 * 1024 * 1024, // 32GB,
        'disk' => 256 * 1024 * 1024 * 1024, // 256GB,
    ]);

    $response = $this->actingAs($this->user)->putJson("/api/admin/nodes/{$node->id}", [
        'location_id' => $this->location->id,
        'name' => 'Test Node',
        'cluster' => 'proxmox',
        'fqdn' => 'example.com',
        'token_id' => 'test-token',
        'secret' => 'test-secret',
        'port' => 8006,
        'memory' => 16 * 1024 * 1024 * 1024, // 16GB,
        'memory_overallocate' => 0,
        'disk' => 128 * 1024 * 1024 * 1024, // 128GB,
        'disk_overallocate' => 0,
        'vm_storage' => 'local-lvm',
        'backup_storage' => 'local-lvm',
        'iso_storage' => 'local-lvm',
        'network' => 'vmbr0',
    ]);

    $response->assertStatus(422);
});

it('can update node without false positive overallocation', function () {
    $node = Node::factory()->for($this->location)->create([
        'memory' => 64 * 1024 * 1024 * 1024, // 64GB,
        'disk' => 512 * 1024 * 1024 * 1024, // 512GB,
    ]);

    Server::factory()->for($node)->for($this->user)->create([
        'memory' => 64 * 1024 * 1024 * 1024, // 64GB,
        'disk' => 256 * 1024 * 1024 * 1024, // 256GB,
    ]);

    $response = $this->actingAs($this->user)->putJson("/api/admin/nodes/{$node->id}", [
        'location_id' => $this->location->id,
        'name' => 'New name',
        'cluster' => 'proxmox',
        'fqdn' => 'example.com',
        'token_id' => 'test-token',
        'secret' => 'test-secret',
        'port' => 8006,
        'memory' => 64 * 1024 * 1024 * 1024, // 64GB,
        'memory_overallocate' => 0,
        'disk' => 512 * 1024 * 1024 * 1024, // 512GB,
        'disk_overallocate' => 0,
        'vm_storage' => 'local-lvm',
        'backup_storage' => 'local-lvm',
        'iso_storage' => 'local-lvm',
        'network' => 'vmbr0',
    ]);

    $response->assertOk();
});

it('can delete a node', function () {
    $response = $this->actingAs($this->user)->deleteJson("/api/admin/nodes/{$this->node->id}");

    $response->assertNoContent();
});

it("can't delete a node with servers", function () {
    Server::factory()->for($this->node)->for($this->user)->create();

    $response = $this->actingAs($this->user)->deleteJson("/api/admin/nodes/{$this->node->id}");

    $response->assertForbidden();
});

it('can create a PVE admin user on a node', function () {
    Http::fake([
        '*/api2/json/access/users' => Http::response(['data' => null], 200),
        '*/api2/json/access/acl'   => Http::response(['data' => null], 200),
    ]);

    $response = $this->actingAs($this->user)->postJson("/api/admin/nodes/{$this->node->id}/create-admin-user", [
        'username' => 'opsadmin',
        'password' => 'StrongPass123!',
        'email'    => 'ops@example.com',
        'comment'  => 'Panel admin',
    ]);

    $response->assertOk()->assertJson([
        'success' => true,
        'userid'  => 'opsadmin@pve',
        'role'    => 'Administrator',
    ]);

    Http::assertSent(function (Request $request) {
        return $request->method() === 'POST'
            && str_ends_with($request->url(), '/api2/json/access/users')
            && $request['userid'] === 'opsadmin@pve'
            && $request['password'] === 'StrongPass123!'
            && $request['email'] === 'ops@example.com'
            && $request['comment'] === 'Panel admin';
    });

    Http::assertSent(function (Request $request) {
        return $request->method() === 'PUT'
            && str_ends_with($request->url(), '/api2/json/access/acl')
            && $request['path'] === '/'
            && $request['users'] === 'opsadmin@pve'
            && $request['roles'] === 'Administrator'
            && $request['propagate'] === 1;
    });
});

it('rolls back created PVE user if granting Administrator ACL fails', function () {
    Http::fake([
        '*/api2/json/access/users'   => Http::response(['data' => null], 200),
        '*/api2/json/access/acl'     => Http::response(['errors' => ['permission denied']], 403),
        '*/api2/json/access/users/*' => Http::response(['data' => null], 200),
    ]);

    $response = $this->actingAs($this->user)->postJson("/api/admin/nodes/{$this->node->id}/create-admin-user", [
        'username' => 'opsadmin',
        'password' => 'StrongPass123!',
    ]);

    $response->assertStatus(500);

    Http::assertSent(function (Request $request) {
        return $request->method() === 'DELETE'
            && str_contains($request->url(), '/api2/json/access/users/opsadmin%40pve');
    });
});

it('rejects creating root@pam as a new PVE admin user', function () {
    $response = $this->actingAs($this->user)->postJson("/api/admin/nodes/{$this->node->id}/create-admin-user", [
        'username' => 'root@pam',
        'password' => 'StrongPass123!',
    ]);

    $response->assertStatus(422);
});

it('forbids non-admin users from creating a PVE admin user', function () {
    $regularUser = User::factory()->create(['root_admin' => false]);

    $response = $this->actingAs($regularUser)->postJson("/api/admin/nodes/{$this->node->id}/create-admin-user", [
        'username' => 'opsadmin',
        'password' => 'StrongPass123!',
    ]);

    $response->assertForbidden();
});
