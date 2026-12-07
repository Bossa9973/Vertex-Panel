<?php

namespace Convoy\Services\Website;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class WebsiteSyncService
{
    public const CONTENT_SETTING_KEY = 'vertex_website_content';
    public const SYNC_META_SETTING_KEY = 'vertex_website_sync_meta';

    /**
     * Return default website content payload matching vertex-last defaults.
     *
     * @return array<string, mixed>
     */
    public function defaults(): array
    {
        return [
            'pricing' => [
                'basePlans' => [
                    [
                        'id' => 'vps',
                        'label' => 'Linux VPS (4 GB)',
                        'baseRamGb' => 4,
                        'baseCpuValue' => 2,
                        'baseCpuUnit' => 'vCores',
                        'cpuStep' => 0.5,
                        'baseDiskGb' => 50,
                        'sortOrder' => 0,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'container',
                        'label' => 'Container (6 GB)',
                        'baseRamGb' => 6,
                        'baseCpuValue' => 200,
                        'baseCpuUnit' => '%',
                        'cpuStep' => 50,
                        'baseDiskGb' => 50,
                        'sortOrder' => 1,
                        'enabled' => true,
                    ],
                ],
                'topupOffers' => [
                    [
                        'id' => 'free-0',
                        'priceLabel' => '$0',
                        'priceUsdCents' => 0,
                        'bolts' => 0,
                        'boltsLabel' => '0 BOLTs',
                        'bonusLabel' => 'Free baseline',
                        'popular' => false,
                        'isFree' => true,
                        'sortOrder' => 0,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'topup-5',
                        'priceLabel' => '$5',
                        'priceUsdCents' => 500,
                        'bolts' => 5000,
                        'boltsLabel' => '5,000 BOLTs',
                        'bonusLabel' => 'Base top-up',
                        'popular' => false,
                        'isFree' => false,
                        'sortOrder' => 1,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'topup-10',
                        'priceLabel' => '$10',
                        'priceUsdCents' => 1000,
                        'bolts' => 11000,
                        'boltsLabel' => '11,000 BOLTs',
                        'bonusLabel' => '+1,000 bonus',
                        'popular' => false,
                        'isFree' => false,
                        'sortOrder' => 2,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'topup-25',
                        'priceLabel' => '$25',
                        'priceUsdCents' => 2500,
                        'bolts' => 30000,
                        'boltsLabel' => '30,000 BOLTs',
                        'bonusLabel' => '+5,000 bonus',
                        'popular' => true,
                        'isFree' => false,
                        'sortOrder' => 3,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'topup-50',
                        'priceLabel' => '$50',
                        'priceUsdCents' => 5000,
                        'bolts' => 65000,
                        'boltsLabel' => '65,000 BOLTs',
                        'bonusLabel' => '+15,000 bonus',
                        'popular' => false,
                        'isFree' => false,
                        'sortOrder' => 4,
                        'enabled' => true,
                    ],
                ],
                'resources' => [
                    [
                        'id' => 'memory',
                        'name' => 'Memory',
                        'unitLabel' => '+1 GB RAM',
                        'cost' => 500,
                        'appliesTo' => ['vps', 'container'],
                        'tone' => 'emerald',
                        'quickStep' => 5,
                        'sortOrder' => 0,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'cpu',
                        'name' => 'CPU',
                        'unitLabel' => '+50% shared CPU',
                        'cost' => 350,
                        'appliesTo' => ['vps', 'container'],
                        'tone' => 'blue',
                        'quickStep' => 5,
                        'sortOrder' => 1,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'storage',
                        'name' => 'Storage',
                        'unitLabel' => '+10 GB disk',
                        'cost' => 250,
                        'appliesTo' => ['vps', 'container'],
                        'tone' => 'indigo',
                        'quickStep' => 5,
                        'sortOrder' => 2,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'ipv4',
                        'name' => 'Public IPv4',
                        'unitLabel' => '1 VPS address',
                        'cost' => 2500,
                        'appliesTo' => ['vps'],
                        'tone' => 'sky',
                        'quickStep' => null,
                        'sortOrder' => 3,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'slot',
                        'name' => 'Server slot',
                        'unitLabel' => '+1 server slot',
                        'cost' => 600,
                        'appliesTo' => ['container'],
                        'tone' => 'violet',
                        'quickStep' => 5,
                        'sortOrder' => 4,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'port',
                        'name' => 'Extra port',
                        'unitLabel' => '+1 port',
                        'cost' => 250,
                        'appliesTo' => ['container'],
                        'tone' => 'cyan',
                        'quickStep' => 5,
                        'sortOrder' => 5,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'location',
                        'name' => 'Location choice',
                        'unitLabel' => '1 placement',
                        'cost' => 150,
                        'appliesTo' => ['container'],
                        'tone' => 'amber',
                        'quickStep' => null,
                        'sortOrder' => 6,
                        'enabled' => true,
                    ],
                ],
                'presets' => [
                    [
                        'id' => 'base-free',
                        'label' => 'Base Free',
                        'basePlanId' => null,
                        'quantities' => new \stdClass(),
                        'sortOrder' => 0,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'ipv4-vps',
                        'label' => 'IPv4 VPS',
                        'basePlanId' => 'vps',
                        'quantities' => ['memory' => 2, 'ipv4' => 1],
                        'sortOrder' => 1,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'docker-node',
                        'label' => 'Game / Docker Node',
                        'basePlanId' => 'container',
                        'quantities' => ['memory' => 2, 'cpu' => 2, 'slot' => 1, 'port' => 2],
                        'sortOrder' => 2,
                        'enabled' => true,
                    ],
                    [
                        'id' => 'high-ram',
                        'label' => 'High-RAM Node',
                        'basePlanId' => 'vps',
                        'quantities' => ['memory' => 12, 'cpu' => 4, 'storage' => 5, 'ipv4' => 1],
                        'sortOrder' => 3,
                        'enabled' => true,
                    ],
                ],
            ],
            'announcements' => [
                'navbarBanner' => [
                    'id' => 'navbar_banner',
                    'placement' => 'navbar_banner',
                    'enabled' => false,
                    'text' => 'Start free with 4 GB VPS or 6 GB Docker containers',
                    'couponCode' => 'VERTEX',
                    'backgroundColor' => 'bg-blue-600',
                    'linkHref' => null,
                    'linkLabel' => null,
                    'startsAt' => null,
                    'endsAt' => null,
                ],
                'alertBar' => [
                    'id' => 'alert_bar',
                    'placement' => 'alert_bar',
                    'enabled' => false,
                    'text' => '',
                    'couponCode' => '',
                    'backgroundColor' => 'bg-amber-600',
                    'linkHref' => null,
                    'linkLabel' => null,
                    'startsAt' => null,
                    'endsAt' => null,
                ],
            ],
            'locations' => [
                [
                    'id' => 'ams-nl',
                    'name' => 'Amsterdam, NL',
                    'countryCode' => 'NL',
                    'regionLabel' => 'EU West · Free IPv6',
                    'regionGroup' => 'EU',
                    'status' => 'operational',
                    'inStock' => true,
                    'sortOrder' => 0,
                    'enabled' => true,
                ],
                [
                    'id' => 'chi-us',
                    'name' => 'Chicago, US',
                    'countryCode' => 'US',
                    'regionLabel' => 'US Central · Free IPv6',
                    'regionGroup' => 'US',
                    'status' => 'operational',
                    'inStock' => true,
                    'sortOrder' => 1,
                    'enabled' => true,
                ],
                [
                    'id' => 'lax-us',
                    'name' => 'Los Angeles, US',
                    'countryCode' => 'US',
                    'regionLabel' => 'US West · Free IPv6',
                    'regionGroup' => 'US',
                    'status' => 'operational',
                    'inStock' => true,
                    'sortOrder' => 2,
                    'enabled' => true,
                ],
            ],
            'faqs' => [
                [
                    'id' => 'faq-free-hosting',
                    'question' => 'What can I host for free?',
                    'answer' => 'Choose a Linux VPS for full control over your operating system, or run a supported Docker workload in Pterodactyl — including Minecraft servers, Node.js and Python apps or bots, Bun projects, and NGINX sites.',
                    'linkHref' => null,
                    'linkLabel' => null,
                    'sortOrder' => 0,
                    'enabled' => true,
                ],
                [
                    'id' => 'faq-free-compute',
                    'question' => 'How much compute comes with a free account?',
                    'answer' => 'Your free container workspace includes 6 GB RAM, 200% shared CPU (2 vCores), 50 GB disk, one server slot, and one extra port. Free VPS hosting has a separate limit of 4 GB RAM, 2 vCores, and 50 GB disk. A $5+ top-up unlocks VPS spec increases.',
                    'linkHref' => null,
                    'linkLabel' => null,
                    'sortOrder' => 1,
                    'enabled' => true,
                ],
                [
                    'id' => 'faq-ipv4-ipv6',
                    'question' => 'How do IPv4 and IPv6 work on a VPS?',
                    'answer' => 'IPv6 is free on eligible nodes. A public IPv4 address for a VPS costs 2,500 BOLTs. Check address availability on your chosen node in the dashboard before deploying.',
                    'linkHref' => null,
                    'linkLabel' => null,
                    'sortOrder' => 2,
                    'enabled' => true,
                ],
                [
                    'id' => 'faq-locations',
                    'question' => 'Where can I deploy my server?',
                    'answer' => 'VPS placement includes Los Angeles, Chicago, and Amsterdam, subject to capacity. Container automatic placement is free; manual location choice costs 150 BOLTs only after a successful manual deploy.',
                    'linkHref' => null,
                    'linkLabel' => null,
                    'sortOrder' => 3,
                    'enabled' => true,
                ],
                [
                    'id' => 'faq-bolts',
                    'question' => 'How do I add BOLTs and assign resources?',
                    'answer' => 'Open Buy BOLTs in dash.vertexnodes.top, pick a one-time USD top-up by card or cryptocurrency, purchase increments in the Resource store, and assign them in My servers.',
                    'linkHref' => null,
                    'linkLabel' => null,
                    'sortOrder' => 4,
                    'enabled' => true,
                ],
                [
                    'id' => 'faq-refund',
                    'question' => 'When can I get a refund?',
                    'answer' => "Under Vertex's refund policy, refunds are available only for a payment made with a stolen card or an issue with your service, subject to rights required by law.",
                    'linkHref' => '/terms-of-services',
                    'linkLabel' => 'Read Terms of Service',
                    'sortOrder' => 5,
                    'enabled' => true,
                ],
            ],
            'siteCopy' => [
                'discordBanner' => [
                    'title' => 'Deploy on Vertex',
                    'subtitle' => 'Sign in with Discord at dash.vertexnodes.top and launch in under a minute',
                    'description' => 'Start free with 4 GB VPS or 6 GB Docker containers — upgrade anytime with prepaid BOLTs',
                    'ctaLabel' => 'Sign in to Dashboard',
                    'ctaHref' => 'https://dash.vertexnodes.top',
                ],
                'featuresNetwork' => [
                    'heading' => 'US & EU Infrastructure',
                    'description' => 'Deploy Linux VPS and Docker containers directly in Los Angeles, Chicago, or Amsterdam with automatic or manual node placement.',
                    'stats' => [
                        ['value' => '3', 'label' => 'Locations'],
                        ['value' => '2', 'label' => 'Continents'],
                        ['value' => 'Free', 'label' => 'IPv6 Included'],
                    ],
                    'vpsPoints' => [
                        '4 GB RAM, 2 vCores & 50 GB disk included free',
                        'Ubuntu 24.04/22.04 LTS, Debian 13/12 & CentOS Stream',
                        'Direct SSH root access on KVM hardware virtualization',
                        'Optional public IPv4 (2,500 BOLTs) & spec upgrades via top-up',
                    ],
                    'dockerPoints' => [
                        '6 GB RAM, 200% shared CPU & 50 GB disk included free',
                        'Paper, Forge, Fabric Minecraft, Node.js, Python & NGINX',
                        'One server slot + one extra port ready via Pterodactyl',
                        'Free auto-placement or manual region choice (150 BOLTs)',
                    ],
                ],
                'footerStatus' => [
                    'systemsOperationalText' => 'All systems operational',
                    'allOperational' => true,
                ],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getContent(): array
    {
        $row = DB::table('settings')->where('key', self::CONTENT_SETTING_KEY)->first();
        if (!$row) {
            return $this->defaults();
        }

        $decoded = json_decode((string) $row->value, true);
        if (!is_array($decoded)) {
            return $this->defaults();
        }

        return array_replace_recursive($this->defaults(), $decoded);
    }

    /**
     * @param array<string, mixed> $content
     */
    public function saveContent(array $content): void
    {
        DB::table('settings')->updateOrInsert(
            ['key' => self::CONTENT_SETTING_KEY],
            [
                'value' => json_encode($content, JSON_UNESCAPED_SLASHES),
                'updated_at' => now(),
            ],
        );
    }

    /**
     * @return array{configured: bool, last_synced_at: string|null, last_sync_status: string|null, last_sync_error: string|null}
     */
    public function getSyncMeta(): array
    {
        $url = trim((string) config('services.vertex_website.url', ''));
        $apiKey = trim((string) config('services.vertex_website.api_key', ''));
        $configured = $url !== '' && strlen($apiKey) >= 32;

        $row = DB::table('settings')->where('key', self::SYNC_META_SETTING_KEY)->first();
        $decoded = $row ? json_decode((string) $row->value, true) : null;

        return [
            'configured' => $configured,
            'last_synced_at' => is_array($decoded) ? ($decoded['last_synced_at'] ?? null) : null,
            'last_sync_status' => is_array($decoded) ? ($decoded['last_sync_status'] ?? null) : null,
            'last_sync_error' => is_array($decoded) ? ($decoded['last_sync_error'] ?? null) : null,
        ];
    }

    /**
     * Push the given website content payload to vertex-last /api/admin/sync.
     *
     * @param array<string, mixed> $content
     * @return array{synced: bool, status_code: int|null, error: string|null, synced_at: string}
     */
    public function pushToWebsite(array $content): array
    {
        $baseUrl = rtrim(trim((string) config('services.vertex_website.url', '')), '/');
        $apiKey = trim((string) config('services.vertex_website.api_key', ''));
        $timeout = max(2, (int) config('services.vertex_website.timeout', 8));
        $nowIso = now()->toIso8601String();

        if ($baseUrl === '' || strlen($apiKey) < 32) {
            $error = 'WEBSITE_API_URL or WEBSITE_API_KEY (>= 32 chars) is not configured on the panel server.';
            $this->saveSyncMeta([
                'last_synced_at' => $nowIso,
                'last_sync_status' => 'unconfigured',
                'last_sync_error' => $error,
            ]);

            return [
                'synced' => false,
                'status_code' => null,
                'error' => $error,
                'synced_at' => $nowIso,
            ];
        }

        // Normalize preset quantities so empty PHP arrays serialize as JSON objects {}
        if (isset($content['pricing']['presets']) && is_array($content['pricing']['presets'])) {
            foreach ($content['pricing']['presets'] as $idx => $preset) {
                $q = $preset['quantities'] ?? [];
                if (is_array($q) && empty($q)) {
                    $content['pricing']['presets'][$idx]['quantities'] = new \stdClass();
                }
            }
        }

        try {
            $response = Http::connectTimeout(3)
                ->timeout($timeout)
                ->withToken($apiKey)
                ->acceptJson()
                ->put("{$baseUrl}/api/admin/sync", $content);

            if ($response->successful()) {
                $this->saveSyncMeta([
                    'last_synced_at' => $nowIso,
                    'last_sync_status' => 'ok',
                    'last_sync_error' => null,
                ]);

                return [
                    'synced' => true,
                    'status_code' => $response->status(),
                    'error' => null,
                    'synced_at' => $nowIso,
                ];
            }

            $bodyErr = $response->json('error') ?? ('HTTP ' . $response->status());
            $errorMsg = is_string($bodyErr) ? $bodyErr : ('HTTP ' . $response->status());
            $this->saveSyncMeta([
                'last_synced_at' => $nowIso,
                'last_sync_status' => 'failed',
                'last_sync_error' => $errorMsg,
            ]);

            return [
                'synced' => false,
                'status_code' => $response->status(),
                'error' => $errorMsg,
                'synced_at' => $nowIso,
            ];
        } catch (\Throwable $e) {
            $errorMsg = 'Website unreachable: ' . $e->getMessage();
            $this->saveSyncMeta([
                'last_synced_at' => $nowIso,
                'last_sync_status' => 'failed',
                'last_sync_error' => $errorMsg,
            ]);

            return [
                'synced' => false,
                'status_code' => null,
                'error' => $errorMsg,
                'synced_at' => $nowIso,
            ];
        }
    }

    /**
     * @param array<string, mixed> $meta
     */
    private function saveSyncMeta(array $meta): void
    {
        DB::table('settings')->updateOrInsert(
            ['key' => self::SYNC_META_SETTING_KEY],
            [
                'value' => json_encode($meta, JSON_UNESCAPED_SLASHES),
                'updated_at' => now(),
            ],
        );
    }
}
