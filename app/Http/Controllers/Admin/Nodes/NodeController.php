<?php

namespace Convoy\Http\Controllers\Admin\Nodes;

use Convoy\Exceptions\Repository\Proxmox\ProxmoxConnectionException;
use Convoy\Http\Controllers\ApiController;
use Convoy\Http\Requests\Admin\Nodes\StoreNodeRequest;
use Convoy\Http\Requests\Admin\Nodes\UpdateNodeRequest;
use Convoy\Models\Filters\FiltersNodeWildcard;
use Convoy\Models\Node;
use Convoy\Repositories\Proxmox\Node\ProxmoxAccessRepository;
use Convoy\Transformers\Admin\NodeTransformer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\QueryBuilder;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;

class NodeController extends ApiController
{
    public function index(Request $request)
    {
        $nodes = QueryBuilder::for(Node::query())
                             ->withCount(['servers'])
                             ->allowedFilters(
                                 [AllowedFilter::exact('id'), 'name', 'fqdn', AllowedFilter::exact(
                                     'location_id',
                                 ), AllowedFilter::exact(
                                     'coterm_id',
                                 )->nullable(), AllowedFilter::custom(
                                     '*',
                                     new FiltersNodeWildcard(),
                                 )],
                             )
                             ->paginate(min($request->query('per_page', 50), 100))->appends(
                $request->query(),
            );

        return fractal($nodes, new NodeTransformer())->respond();
    }

    public function show(Node $node)
    {
        $node->append(['memory_allocated', 'disk_allocated']);

        $node->loadCount('servers');

        return fractal($node, new NodeTransformer())->respond();
    }

    public function store(StoreNodeRequest $request)
    {
        $node = Node::create($request->validated());

        return fractal($node, new NodeTransformer())->respond();
    }

    public function update(UpdateNodeRequest $request, Node $node)
    {
        $node->update($request->validated());

        return fractal($node, new NodeTransformer())->respond();
    }

    public function destroy(Node $node)
    {
        $node->loadCount('servers');

        if ($node->servers_count > 0) {
            throw new AccessDeniedHttpException(
                'This node cannot be deleted with servers still associated.',
            );
        }

        $node->delete();

        return $this->returnNoContent();
    }

    /**
     * Resets the Proxmox VE root (or specified user) password using the Proxmox Access API.
     */
    public function resetRootPassword(
        Request $request,
        Node $node,
        ProxmoxAccessRepository $accessRepository
    ) {
        $request->validate([
            'password' => 'required|string|min:6|max:128',
            'userid'   => 'sometimes|nullable|string|max:64',
        ]);

        $userid = $request->input('userid') ?: 'root@pam';
        if (!str_contains($userid, '@')) {
            $userid .= '@pam';
        }

        try {
            $accessRepository->setNode($node)->updatePassword(
                $userid,
                $request->input('password')
            );
        } catch (\Throwable $e) {
            Log::error("Failed to reset PVE password for {$userid} on node #{$node->id} ({$node->name}): {$e->getMessage()}");

            return response()->json([
                'errors' => [
                    [
                        'code'   => 'ProxmoxPasswordResetFailedException',
                        'status' => '500',
                        'detail' => $this->formatProxmoxErrorMessage($node, $e, 'Failed to reset Proxmox password'),
                    ]
                ]
            ], 500);
        }

        \Convoy\Facades\Activity::event('node:reset-root-password')
            ->subject($node)
            ->property(['node_id' => $node->id, 'node_name' => $node->name, 'userid' => $userid])
            ->log("Reset PVE password for {$userid} on node {$node->name}");

        return response()->json([
            'success' => true,
            'message' => "Successfully updated PVE password for {$userid} on {$node->name}.",
        ]);
    }

    /**
     * Creates a new Proxmox VE Administrator user on the node and grants Administrator role on /.
     */
    public function createPveAdminUser(
        Request $request,
        Node $node,
        ProxmoxAccessRepository $accessRepository
    ) {
        $request->validate([
            'username' => ['required', 'string', 'min:1', 'max:64', 'regex:/^[A-Za-z0-9._-]+(@(pve|pam))?$/'],
            'password' => ['required', 'string', 'min:6', 'max:128'],
            'email'    => ['sometimes', 'nullable', 'email', 'max:191'],
            'comment'  => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);

        $rawUsername = trim((string) $request->input('username'));
        $userid = str_contains($rawUsername, '@') ? $rawUsername : "{$rawUsername}@pve";

        if (strtolower($userid) === 'root@pam') {
            return response()->json([
                'errors' => [
                    [
                        'code'   => 'ProxmoxCreateAdminUserValidationException',
                        'status' => '422',
                        'detail' => 'Cannot create root@pam as a new user; use Reset PVE Password to update root@pam.',
                    ]
                ]
            ], 422);
        }

        $email = $request->filled('email') ? trim((string) $request->input('email')) : null;
        $comment = $request->filled('comment') ? trim((string) $request->input('comment')) : null;

        try {
            $repo = $accessRepository->setNode($node);
            $repo->createPveUser(
                $userid,
                $request->input('password'),
                $email,
                $comment
            );

            try {
                $repo->grantAcl('/', $userid, 'Administrator', true);
            } catch (\Throwable $aclError) {
                try {
                    $repo->deleteUserById($userid);
                } catch (\Throwable) {
                }

                throw $aclError;
            }
        } catch (\Throwable $e) {
            Log::error("Failed to create PVE admin user {$userid} on node #{$node->id} ({$node->name}): {$e->getMessage()}");

            $raw = $this->extractProxmoxErrorText($e);
            if (str_contains(strtolower($raw), 'already exists')) {
                return response()->json([
                    'errors' => [
                        [
                            'code'   => 'ProxmoxAdminUserAlreadyExistsException',
                            'status' => '422',
                            'detail' => "User {$userid} already exists on Proxmox VE node {$node->name}.",
                        ]
                    ]
                ], 422);
            }

            return response()->json([
                'errors' => [
                    [
                        'code'   => 'ProxmoxCreateAdminUserFailedException',
                        'status' => '500',
                        'detail' => $this->formatProxmoxErrorMessage($node, $e, 'Failed to create Proxmox admin user'),
                    ]
                ]
            ], 500);
        }

        \Convoy\Facades\Activity::event('node:create-pve-admin-user')
            ->subject($node)
            ->property([
                'node_id'   => $node->id,
                'node_name' => $node->name,
                'userid'    => $userid,
                'role'      => 'Administrator',
            ])
            ->log("Created PVE Administrator user {$userid} on node {$node->name}");

        return response()->json([
            'success' => true,
            'userid'  => $userid,
            'role'    => 'Administrator',
            'message' => "Successfully created PVE Administrator user {$userid} on {$node->name}.",
        ]);
    }

    private function extractProxmoxErrorText(\Throwable $e): string
    {
        if ($e instanceof ProxmoxConnectionException && $e->getResponse() !== null) {
            $body = trim($e->getResponse()->body());
            if ($body !== '') {
                return $e->getMessage() . ' ' . $body;
            }
        }

        return $e->getMessage();
    }

    private function formatProxmoxErrorMessage(Node $node, \Throwable $e, string $fallbackPrefix): string
    {
        $raw = $this->extractProxmoxErrorText($e);
        $lower = strtolower($raw);

        if (str_contains($raw, 'cURL error 28') || str_contains($lower, 'timed out')) {
            return "Connection to Proxmox VE node {$node->name} ({$node->fqdn}:{$node->port}) timed out. Ensure the node is online and port {$node->port} is open in firewalls.";
        }

        if (str_contains($raw, '403') || str_contains($lower, 'permission denied')) {
            return 'Proxmox API returned 403 Forbidden. Ensure the API token has Administrator permissions on path / with privilege separation disabled.';
        }

        if (str_contains($raw, '401') || str_contains($lower, 'authentication failed')) {
            return "Proxmox authentication failed. Please verify the node's API Token ID and Secret in Node Settings.";
        }

        return "{$fallbackPrefix}: {$e->getMessage()}";
    }

    /**
     * Toggles whether inbound VM relocations are permitted to this node.
     */
    public function toggleRelocation(Request $request, Node $node)
    {
        $current = $node->allow_relocation ?? true;
        $newVal  = $request->has('allow_relocation') ? $request->boolean('allow_relocation') : !$current;

        $node->update(['allow_relocation' => $newVal]);

        \Convoy\Facades\Activity::event('node:toggle-relocation')
            ->subject($node)
            ->property(['node_id' => $node->id, 'node_name' => $node->name, 'allow_relocation' => $newVal])
            ->log(($newVal ? 'Enabled' : 'Disabled') . " inbound VM relocations for node {$node->name}");

        return response()->json([
            'success'          => true,
            'allow_relocation' => (bool) $newVal,
            'message'          => "Inbound relocations to {$node->name} are now " . ($newVal ? 'ENABLED' : 'DISABLED') . '.',
        ]);
    }
}

