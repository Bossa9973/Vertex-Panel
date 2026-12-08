<?php

namespace Convoy\Services\Servers;

use Convoy\Enums\Network\AddressType;
use Convoy\Enums\Network\IpAllocationMode;
use Convoy\Models\Address;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class NodeIpAllocationService
{
    /**
     * Resolves and row-locks unassigned IP address IDs required by the node's IP allocation mode.
     *
     * Call inside a DB transaction so locks remain held until addresses are bound to the server.
     *
     * @param  int[]  $alreadySelectedIds  Unassigned address IDs already chosen/reused (e.g. relocation/adoption)
     * @return int[]
     */
    public function selectAddressIdsForNode(Node $node, array $alreadySelectedIds = []): array
    {
        $mode = $node->getEffectiveIpAllocationMode();
        $requiredTypes = $mode->requiredTypes();

        $selectedIds = array_values(array_unique(array_map('intval', $alreadySelectedIds)));
        $satisfiedTypes = [];

        if (!empty($selectedIds)) {
            $satisfiedTypes = Address::query()
                ->whereIn('id', $selectedIds)
                ->pluck('type')
                ->map(fn ($t) => strtolower((string) $t))
                ->unique()
                ->all();
        }

        $missingTypes = array_values(array_diff($requiredTypes, $satisfiedTypes));
        if (empty($missingTypes)) {
            return $selectedIds;
        }

        $poolIds = DB::table('address_pool_to_node')
            ->where('node_id', $node->id)
            ->pluck('address_pool_id')
            ->all();

        $unavailableTypes = [];

        foreach ($missingTypes as $type) {
            if (empty($poolIds)) {
                $unavailableTypes[] = $type;
                continue;
            }

            $query = Address::query()
                ->whereNull('server_id')
                ->where('type', $type)
                ->whereIn('address_pool_id', $poolIds);

            if (!empty($selectedIds)) {
                $query->whereNotIn('id', $selectedIds);
            }

            $address = $query->lockForUpdate()->inRandomOrder()->first();

            if (!$address) {
                $unavailableTypes[] = $type;
                continue;
            }

            $selectedIds[] = (int) $address->id;
        }

        if (!empty($unavailableTypes)) {
            $labels = array_map(
                fn (string $t) => $t === AddressType::IPV6->value ? 'IPv6' : 'IPv4',
                $unavailableTypes
            );
            $missingList = implode(' and ', $labels);

            $suffix = $mode === IpAllocationMode::DUAL_STACK
                ? ' Dual-stack provisioning requires both an IPv4 and an IPv6 address.'
                : '';

            throw new UnprocessableEntityHttpException(
                "Node '{$node->name}' has no available {$missingList} addresses in its IPAM pools.{$suffix}"
            );
        }

        return $selectedIds;
    }

    /**
     * Atomically reserves (if not explicitly supplied) and binds addresses to a server.
     *
     * @param  int[]  $explicitAddressIds
     * @return int[]
     */
    public function allocateAndAttach(Server $server, array $explicitAddressIds = []): array
    {
        $node = $server->relationLoaded('node') && $server->node
            ? $server->node
            : Node::findOrFail($server->node_id);

        return DB::transaction(function () use ($server, $node, $explicitAddressIds) {
            $addressIds = !empty($explicitAddressIds)
                ? array_values(array_unique(array_map('intval', $explicitAddressIds)))
                : $this->selectAddressIdsForNode($node);

            if (!empty($addressIds)) {
                $poolIds = DB::table('address_pool_to_node')
                    ->where('node_id', $node->id)
                    ->pluck('address_pool_id')
                    ->all();

                $updated = Address::query()
                    ->whereIn('id', $addressIds)
                    ->whereNull('server_id')
                    ->whereIn('address_pool_id', $poolIds)
                    ->update(['server_id' => $server->id]);

                if ($updated < count($addressIds)) {
                    throw new UnprocessableEntityHttpException(
                        "One or more selected IP addresses for node '{$node->name}' are no longer available."
                    );
                }
            }

            $server->load('addresses');

            return $addressIds;
        });
    }
}
