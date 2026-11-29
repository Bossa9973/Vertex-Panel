<?php

namespace Convoy\Http\Controllers\Public;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\Node;
use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Models\VpsPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class CatalogController extends Controller
{
    public const CACHE_KEY = 'vertex:public:catalog:v1';
    public const CACHE_TTL_SECONDS = 60;

    /**
     * Return the read-only, cached public catalog payload for the standalone website.
     *
     * GET /api/public/catalog
     */
    public function index(): JsonResponse
    {
        $payload = Cache::remember(
            self::CACHE_KEY,
            self::CACHE_TTL_SECONDS,
            fn (): array => $this->buildCatalog(),
        );

        return response()
            ->json($payload, 200)
            ->header('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=120');
    }

    /**
     * Build the public catalog payload from database state.
     *
     * @return array<string, mixed>
     */
    private function buildCatalog(): array
    {
        $settings = $this->loadPlatformSettings();
        $isMaintenance = (bool) $settings['maintenance'];

        // 1. Platform (BOLTs / community) plans
        $platformPlans = VpsPlan::forPlatform()
            ->orderBy('price', 'asc')
            ->get()
            ->map(function (VpsPlan $plan): array {
                $bolts = (int) round((float) $plan->price);

                return [
                    'id'          => (int) $plan->id,
                    'name'        => (string) $plan->name,
                    'cpu'         => (int) $plan->cpu,
                    'ram_mb'      => (int) $plan->ram,
                    'disk_gb'     => (int) $plan->disk,
                    'bolts'       => $bolts,
                    'invites'     => (int) round((float) $plan->price / 200),
                    'description' => $plan->description !== null ? (string) $plan->description : null,
                ];
            })
            ->values()
            ->all();

        // 2. Paid (USD) plans
        $paidPlans = VpsPlan::where('plan_type', 'reseller')
            ->orderBy('price', 'asc')
            ->get()
            ->map(function (VpsPlan $plan): array {
                return [
                    'id'          => (int) $plan->id,
                    'name'        => (string) $plan->name,
                    'cpu'         => (int) $plan->cpu,
                    'ram_mb'      => (int) $plan->ram,
                    'disk_gb'     => (int) $plan->disk,
                    'price_usd'   => round((float) $plan->price, 2),
                    'description' => $plan->description !== null ? (string) $plan->description : null,
                ];
            })
            ->values()
            ->all();

        // 3. Visible nodes & safe utilization / stock metrics (strictly MiB-to-MiB)
        $visibleNodes = Node::query()
            ->where('hidden', false)
            ->with('location')
            ->orderBy('name', 'asc')
            ->get();

        $visibleNodeIds = $visibleNodes->pluck('id')->all();

        $allocations = empty($visibleNodeIds)
            ? collect()
            : Server::query()
                ->whereIn('node_id', $visibleNodeIds)
                ->select('node_id')
                ->selectRaw('COALESCE(SUM(memory), 0) as memory_allocated_mib')
                ->selectRaw('COALESCE(SUM(disk), 0) as disk_allocated_mib')
                ->groupBy('node_id')
                ->get()
                ->keyBy('node_id');

        $nodes = $visibleNodes->map(function (Node $node) use ($allocations, $isMaintenance): array {
            // Raw DB values are stored in MiB; bypass MebibytesToAndFromBytes cast to match raw SUM() MiB.
            $rawMemoryMib = (float) ($node->getRawOriginal('memory') ?? 0);
            $rawDiskMib = (float) ($node->getRawOriginal('disk') ?? 0);
            $memOverallocate = (float) ($node->memory_overallocate ?? 0);
            $diskOverallocate = (float) ($node->disk_overallocate ?? 0);

            $effectiveMemoryMib = max(0.0, $rawMemoryMib * (1.0 + ($memOverallocate / 100.0)));
            $effectiveDiskMib = max(0.0, $rawDiskMib * (1.0 + ($diskOverallocate / 100.0)));

            $alloc = $allocations->get($node->id);
            $allocatedMemoryMib = (float) ($alloc->memory_allocated_mib ?? 0);
            $allocatedDiskMib = (float) ($alloc->disk_allocated_mib ?? 0);

            $memoryUtilizationPct = $effectiveMemoryMib > 0.0
                ? (int) min(100, max(0, round(($allocatedMemoryMib / $effectiveMemoryMib) * 100.0)))
                : 100;

            $diskUtilizationPct = $effectiveDiskMib > 0.0
                ? (int) min(100, max(0, round(($allocatedDiskMib / $effectiveDiskMib) * 100.0)))
                : 100;

            $hasCapacity = $effectiveMemoryMib > 0.0
                && $effectiveDiskMib > 0.0
                && $allocatedMemoryMib < $effectiveMemoryMib
                && $allocatedDiskMib < $effectiveDiskMib
                && $memoryUtilizationPct < 100
                && $diskUtilizationPct < 100;

            $inStock = !$isMaintenance && $hasCapacity;
            $status = $isMaintenance
                ? 'maintenance'
                : ($hasCapacity ? 'operational' : 'full');

            return [
                'id'                     => (int) $node->id,
                'name'                   => (string) $node->name,
                'location_code'          => $node->location?->short_code !== null ? (string) $node->location->short_code : null,
                'location_name'          => $node->location?->description !== null ? (string) $node->location->description : null,
                'memory_utilization_pct' => $memoryUtilizationPct,
                'disk_utilization_pct'   => $diskUtilizationPct,
                'in_stock'               => $inStock,
                'status'                 => $status,
            ];
        })->values()->all();

        // 4. Non-hidden OS templates scoped to visible nodes, deduplicated by uuid and name
        $templates = [];
        if (!empty($visibleNodeIds)) {
            $rawTemplates = Template::query()
                ->where('hidden', false)
                ->whereHas('group', function ($query) use ($visibleNodeIds) {
                    $query->where('hidden', false)
                        ->whereIn('node_id', $visibleNodeIds);
                })
                ->orderBy('order_column', 'asc')
                ->orderBy('id', 'asc')
                ->get(['uuid', 'name']);

            $seenUuids = [];
            $seenNames = [];

            foreach ($rawTemplates as $tpl) {
                $uuid = (string) $tpl->uuid;
                $name = trim((string) $tpl->name);
                $nameKey = strtolower($name);

                if ($uuid === '' || $name === '' || isset($seenUuids[$uuid]) || isset($seenNames[$nameKey])) {
                    continue;
                }

                $seenUuids[$uuid] = true;
                $seenNames[$nameKey] = true;

                $templates[] = [
                    'uuid' => $uuid,
                    'name' => $name,
                ];
            }
        }

        // 5. Platform metadata
        return [
            'platform_plans' => $platformPlans,
            'paid_plans'     => $paidPlans,
            'nodes'          => $nodes,
            'templates'      => $templates,
            'meta'           => [
                'status'                   => $isMaintenance ? 'maintenance' : 'operational',
                'maintenance'              => $isMaintenance,
                'app_installation_enabled' => (bool) $settings['app_installation_enabled'],
                'earn_awards_settings'     => $settings['earn_awards_settings'],
                'generated_at'             => now()->toIso8601String(),
            ],
        ];
    }

    /**
     * Read platform status and feature settings safely from the settings table.
     *
     * @return array{maintenance: bool, app_installation_enabled: bool, earn_awards_settings: array<string, mixed>}
     */
    private function loadPlatformSettings(): array
    {
        $defaultEarnAwards = [
            'invites_enabled'  => true,
            'boosts_enabled'   => true,
            'messages_enabled' => true,
            'disabled_tasks'   => [],
        ];

        $result = [
            'maintenance'              => false,
            'app_installation_enabled' => true,
            'earn_awards_settings'     => $defaultEarnAwards,
        ];

        if (!Schema::hasTable('settings')) {
            return $result;
        }

        $rows = DB::table('settings')
            ->whereIn('key', [
                'page_maintenance_settings',
                'app_installation_enabled',
                'earn_awards_settings',
            ])
            ->pluck('value', 'key');

        if (isset($rows['page_maintenance_settings'])) {
            $decoded = json_decode((string) $rows['page_maintenance_settings'], true);
            if (is_array($decoded)) {
                $result['maintenance'] = (bool) ($decoded['global'] ?? false);
            }
        }

        if (isset($rows['app_installation_enabled'])) {
            $val = (string) $rows['app_installation_enabled'];
            $result['app_installation_enabled'] = ($val === 'true' || $val === '1');
        }

        if (isset($rows['earn_awards_settings'])) {
            $decoded = json_decode((string) $rows['earn_awards_settings'], true);
            if (is_array($decoded)) {
                $result['earn_awards_settings'] = [
                    'invites_enabled'  => (bool) ($decoded['invites_enabled'] ?? true),
                    'boosts_enabled'   => (bool) ($decoded['boosts_enabled'] ?? true),
                    'messages_enabled' => (bool) ($decoded['messages_enabled'] ?? true),
                    'disabled_tasks'   => is_array($decoded['disabled_tasks'] ?? null)
                        ? array_values($decoded['disabled_tasks'])
                        : [],
                ];
            }
        }

        return $result;
    }
}
