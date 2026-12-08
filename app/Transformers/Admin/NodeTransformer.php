<?php



namespace Convoy\Transformers\Admin;

use Convoy\Models\Node;
use Illuminate\Support\Str;
use League\Fractal\TransformerAbstract;

class NodeTransformer extends TransformerAbstract
{
    public function transform(Node $node): array
    {
        $locCode = $node->location ? strtoupper($node->location->short_code) : 'DE';
        $locDesc = strtolower($node->location->description ?? '');
        $nodeName = strtolower($node->name ?? '');
        $code = strtolower($locCode);

        $flag = 'https://flagcdn.com/de.svg';
        if (
            Str::contains($code, ['id', 'idn']) ||
            Str::contains($locDesc, ['indonesia', 'jakarta', 'surabaya', 'bandung', 'bali']) ||
            Str::contains($nodeName, ['indonesia', 'id-', 'id_', 'idn-', 'jakarta', 'surabaya']) ||
            $code === 'id' ||
            $code === 'idn' ||
            Str::endsWith($locDesc, [', id', ' id']) ||
            Str::is(['id', 'id-*', 'id_*', '*: id*', '* id*'], $nodeName)
        ) {
            $flag = 'https://flagcdn.com/id.svg';
        } elseif (
            Str::contains($code, ['in', 'ind']) ||
            Str::contains($locDesc, ['india', 'mumbai', 'delhi', 'bangalore', 'chennai', 'hyderabad', 'pune', 'kolkata']) ||
            Str::contains($nodeName, ['india', 'in-', 'in_', 'mumbai', 'delhi', 'bangalore', 'chennai', 'hyderabad', 'pune', 'kolkata', 'ind-'])
        ) {
            $flag = 'https://flagcdn.com/in.svg';
        } elseif (
            Str::contains($code, 'us') ||
            Str::contains($locDesc, ['united states', 'usa', 'america', 'new york', 'dallas', 'chicago', 'los angeles', 'miami']) ||
            Str::contains($nodeName, ['us-', 'us_', 'usa', 'new york'])
        ) {
            $flag = 'https://flagcdn.com/us.svg';
        } elseif (
            Str::contains($code, ['uk', 'gb']) ||
            Str::contains($locDesc, ['united kingdom', 'london', 'great britain', 'england']) ||
            Str::contains($nodeName, ['uk-', 'uk_', 'london'])
        ) {
            $flag = 'https://flagcdn.com/gb.svg';
        } elseif (
            Str::contains($code, 'jp') ||
            Str::contains($locDesc, ['japan', 'tokyo', 'osaka']) ||
            Str::contains($nodeName, ['jp-', 'jp_', 'tokyo'])
        ) {
            $flag = 'https://flagcdn.com/jp.svg';
        } elseif (
            Str::contains($code, 'sg') ||
            Str::contains($locDesc, 'singapore') ||
            Str::contains($nodeName, ['sg-', 'sg_', 'singapore'])
        ) {
            $flag = 'https://flagcdn.com/sg.svg';
        } elseif (
            Str::contains($code, 'au') ||
            Str::contains($locDesc, ['australia', 'sydney', 'melbourne']) ||
            Str::contains($nodeName, ['au-', 'au_', 'sydney'])
        ) {
            $flag = 'https://flagcdn.com/au.svg';
        } elseif (
            Str::contains($code, 'ca') ||
            Str::contains($locDesc, ['canada', 'toronto', 'montreal', 'vancouver'])
        ) {
            $flag = 'https://flagcdn.com/ca.svg';
        } elseif (
            Str::contains($code, 'fr') ||
            Str::contains($locDesc, ['france', 'paris'])
        ) {
            $flag = 'https://flagcdn.com/fr.svg';
        } elseif (
            Str::contains($code, ['de', 'ger']) ||
            Str::contains($locDesc, ['germany', 'frankfurt', 'berlin'])
        ) {
            $flag = 'https://flagcdn.com/de.svg';
        }

        $freeIps = $node->getFreeIpCounts();

        return [
            'id'                  => $node->id,
            'location_id'         => $node->location_id,
            'name'                => $node->name,
            'cluster'             => $node->cluster,
            'verify_tls'          => $node->verify_tls,
            'hidden'              => (bool) $node->hidden,
            'allow_relocation'    => (bool) ($node->allow_relocation ?? true),
            'fqdn'                => $node->fqdn,
            'port'                => $node->port,
            'memory'              => $node->memory,
            'memory_overallocate' => $node->memory_overallocate,
            'memory_allocated'    => $node->memory_allocated,
            'disk'                => $node->disk,
            'disk_overallocate'   => $node->disk_overallocate,
            'disk_allocated'      => $node->disk_allocated,
            'vm_storage'          => $node->vm_storage,
            'backup_storage'      => $node->backup_storage,
            'iso_storage'         => $node->iso_storage,
            'network'             => $node->network,
            'ip_allocation_mode'  => $node->getEffectiveIpAllocationMode()->value,
            'primary_ip_version'  => $node->getEffectivePrimaryIpVersion(),
            'free_ipv4_count'     => $freeIps['ipv4'],
            'free_ipv6_count'     => $freeIps['ipv6'],
            'coterm_id'           => $node->coterm_id,
            'servers_count'       => (int) $node->servers_count,
            'flag'                => $flag,
            'location_code'       => $locCode,
            'location_name'       => $node->location ? $node->location->description : $node->name,
            // SSH / backup upload fields.
            // ssh_private_key is write-only — omitted from GET responses for security.
            'ssh_host'            => $node->ssh_host,
            'ssh_port'            => $node->ssh_port ?? 22,
            'ssh_username'        => $node->ssh_username ?? 'root',
            'backup_path'         => $node->backup_path,
            'ssh_key_configured'  => !empty($node->getRawOriginal('ssh_private_key')),
        ];
    }
}

