<?php

namespace Convoy\Enums\Network;

enum IpAllocationMode: string
{
    case DUAL_STACK = 'dual_stack';
    case IPV4_ONLY = 'ipv4_only';
    case IPV6_ONLY = 'ipv6_only';

    /**
     * Returns the IP address types required when auto-allocating for a node in this mode.
     *
     * @return list<string>
     */
    public function requiredTypes(): array
    {
        return match ($this) {
            self::DUAL_STACK => [AddressType::IPV4->value, AddressType::IPV6->value],
            self::IPV4_ONLY => [AddressType::IPV4->value],
            self::IPV6_ONLY => [AddressType::IPV6->value],
        };
    }

    /**
     * Normalizes a requested primary IP version to match this allocation mode.
     */
    public function normalizePrimaryVersion(?string $requested): string
    {
        return match ($this) {
            self::IPV4_ONLY => AddressType::IPV4->value,
            self::IPV6_ONLY => AddressType::IPV6->value,
            self::DUAL_STACK => in_array($requested, [AddressType::IPV4->value, AddressType::IPV6->value], true)
                ? $requested
                : AddressType::IPV4->value,
        };
    }
}
