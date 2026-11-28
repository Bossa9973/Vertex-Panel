<?php

namespace Convoy\Services;

use Convoy\Models\PterodactylDeploy;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use RuntimeException;

class CloudflareTunnelService
{
    private const CF_API_BASE = 'https://api.cloudflare.com/client/v4';

    /**
     * Strictly prohibited exact slugs and protected substrings to prevent
     * impersonation, phishing, infrastructure collisions, and abuse.
     */
    private const RESERVED_EXACT = [
        'admin', 'administrator', 'root', 'panel', 'dash', 'dashboard',
        'api', 'www', 'mail', 'webmail', 'smtp', 'imap', 'pop', 'pop3',
        'ftp', 'sftp', 'ssh', 'sish', 'wings', 'node', 'nodes', 'vertex',
        'vertexnodes', 'staff', 'mod', 'moderator', 'support', 'help',
        'billing', 'pay', 'payment', 'payments', 'checkout', 'status',
        'cdn', 'ns1', 'ns2', 'ns3', 'ns4', 'dns', 'mx', 'spf', 'dkim',
        'dmarc', 'cloudflare', 'pterodactyl', 'ptero', 'localhost', 'local',
        'test', 'testing', 'dev', 'staging', 'prod', 'production', 'login',
        'signin', 'signup', 'register', 'auth', 'oauth', 'sso', 'webhook',
        'webhooks', 'security', 'abuse', 'legal', 'dmca', 'privacy', 'terms',
        'official', 'verify', 'verification', 'account', 'accounts', 'console',
        'proxmox', 'pve', 'horizon', 'bot', 'discord', 'reseller', 'client',
    ];

    private const PROHIBITED_SUBSTRINGS = [
        'vertex', 'admin', 'staff', 'official', 'billing', 'paypal', 'stripe',
        'cloudflare', 'discord', 'phish', 'scam', 'fuck', 'shit', 'bitch',
        'nigger', 'nigga', 'faggot', 'retard', 'porn', 'xxx', 'casino',
    ];

    public function isConfigured(): bool
    {
        return !empty($this->apiToken())
            && !empty($this->accountId())
            && !empty($this->zoneId())
            && !empty($this->baseDomain());
    }

    public function baseDomain(): string
    {
        return strtolower(trim((string) config('services.cloudflare_ptero.base_domain', ''), ". \t\n\r"));
    }

    private function apiToken(): string
    {
        return trim((string) config('services.cloudflare_ptero.api_token', ''));
    }

    private function accountId(): string
    {
        return trim((string) config('services.cloudflare_ptero.account_id', ''));
    }

    private function zoneId(): string
    {
        return trim((string) config('services.cloudflare_ptero.zone_id', ''));
    }

    private function client(): PendingRequest
    {
        return Http::baseUrl(self::CF_API_BASE)
            ->withToken($this->apiToken())
            ->acceptJson()
            ->asJson()
            ->timeout(15)
            ->connectTimeout(5);
    }

    /**
     * Validate a user-chosen subdomain slug against format rules, reserved/prohibited
     * words, local active deploys, and live Cloudflare DNS records.
     *
     * When $ignoreServerId is provided (e.g. reconfiguring Pterodactyl on an existing VPS),
     * local records and live Cloudflare DNS records owned by that server's own deploy(s)
     * are treated as available so the server can keep its current managed subdomain.
     *
     * @return array{available: bool, slug: string, reason: ?string, panel_fqdn: ?string, wings_fqdn: ?string}
     */
    public function validateAndCheckAvailability(string $rawSlug, ?int $ignoreServerId = null): array
    {
        $slug = strtolower(trim($rawSlug));
        $domain = $this->baseDomain();

        if (!$this->isConfigured()) {
            return [
                'available'  => false,
                'slug'       => $slug,
                'reason'     => 'Managed Cloudflare subdomains are not configured on this panel.',
                'panel_fqdn' => null,
                'wings_fqdn' => null,
            ];
        }

        if (!preg_match('/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$/', $slug) || str_contains($slug, '--')) {
            return [
                'available'  => false,
                'slug'       => $slug,
                'reason'     => 'Subdomain must be 3–30 lowercase letters, numbers, or single hyphens (no leading/trailing hyphen).',
                'panel_fqdn' => null,
                'wings_fqdn' => null,
            ];
        }

        if (in_array($slug, self::RESERVED_EXACT, true)) {
            return [
                'available'  => false,
                'slug'       => $slug,
                'reason'     => "The subdomain '{$slug}' is reserved and cannot be used.",
                'panel_fqdn' => null,
                'wings_fqdn' => null,
            ];
        }

        foreach (self::PROHIBITED_SUBSTRINGS as $blocked) {
            if (str_contains($slug, $blocked)) {
                return [
                    'available'  => false,
                    'slug'       => $slug,
                    'reason'     => "The subdomain contains a prohibited or reserved term ('{$blocked}').",
                    'panel_fqdn' => null,
                    'wings_fqdn' => null,
                ];
            }
        }

        $panelFqdn = "{$slug}-panel.{$domain}";
        $wingsFqdn = "{$slug}-wings.{$domain}";

        $localQuery = PterodactylDeploy::query()
            ->where(function ($q) use ($slug, $panelFqdn, $wingsFqdn) {
                $q->where('subdomain_slug', $slug)
                    ->orWhere('panel_fqdn', $panelFqdn)
                    ->orWhere('wings_fqdn', $wingsFqdn);
            })
            ->where(function ($q) {
                $q->whereIn('status', ['pending', 'provisioning', 'installing'])
                    ->orWhere(function ($q2) {
                        $q2->where('status', 'complete')
                            ->whereNotNull('server_id');
                    });
            });

        if ($ignoreServerId !== null) {
            $localQuery->where(function ($q) use ($ignoreServerId) {
                $q->whereNull('server_id')
                    ->orWhere('server_id', '!=', $ignoreServerId);
            });
        }

        $localTaken = $localQuery->exists();

        if ($localTaken) {
            return [
                'available'  => false,
                'slug'       => $slug,
                'reason'     => "'{$slug}' is already in use by another deployment.",
                'panel_fqdn' => $panelFqdn,
                'wings_fqdn' => $wingsFqdn,
            ];
        }

        $panelExists = $this->dnsRecordExists($panelFqdn);
        if ($panelExists) {
            $panelOwnedByServer = $ignoreServerId !== null
                && PterodactylDeploy::query()
                    ->where('server_id', $ignoreServerId)
                    ->where('panel_fqdn', $panelFqdn)
                    ->whereNotNull('cf_panel_record_id')
                    ->where('cf_panel_record_id', '!=', '')
                    ->exists();

            if (!$panelOwnedByServer) {
                return [
                    'available'  => false,
                    'slug'       => $slug,
                    'reason'     => "DNS records for '{$slug}' already exist on {$domain}.",
                    'panel_fqdn' => $panelFqdn,
                    'wings_fqdn' => $wingsFqdn,
                ];
            }
        }

        $wingsExists = $this->dnsRecordExists($wingsFqdn);
        if ($wingsExists) {
            $wingsOwnedByServer = $ignoreServerId !== null
                && PterodactylDeploy::query()
                    ->where('server_id', $ignoreServerId)
                    ->where('wings_fqdn', $wingsFqdn)
                    ->whereNotNull('cf_wings_record_id')
                    ->where('cf_wings_record_id', '!=', '')
                    ->exists();

            if (!$wingsOwnedByServer) {
                return [
                    'available'  => false,
                    'slug'       => $slug,
                    'reason'     => "DNS records for '{$slug}' already exist on {$domain}.",
                    'panel_fqdn' => $panelFqdn,
                    'wings_fqdn' => $wingsFqdn,
                ];
            }
        }

        return [
            'available'  => true,
            'slug'       => $slug,
            'reason'     => null,
            'panel_fqdn' => $panelFqdn,
            'wings_fqdn' => $wingsFqdn,
        ];
    }

    /**
     * Create a Cloudflare Tunnel, configure ingress for Panel (:80) and Wings (:8080),
     * and create proxied CNAME DNS records for both subdomains.
     * Rolls back created Cloudflare resources if any step fails.
     *
     * @return array{
     *   slug: string,
     *   panel_fqdn: string,
     *   wings_fqdn: string,
     *   cf_tunnel_id: string,
     *   cf_tunnel_token: string,
     *   cf_panel_record_id: string,
     *   cf_wings_record_id: string
     * }
     */
    public function provision(string $slug): array
    {
        if (!$this->isConfigured()) {
            throw new RuntimeException('Cloudflare automated tunnel provisioning is not configured.');
        }

        $domain    = $this->baseDomain();
        $panelFqdn = "{$slug}-panel.{$domain}";
        $wingsFqdn = "{$slug}-wings.{$domain}";
        $accountId = $this->accountId();
        $zoneId    = $this->zoneId();

        $tunnelId      = null;
        $panelRecordId = null;
        $wingsRecordId = null;

        try {
            // 1. Create the tunnel
            $tunnelName = "vertex-ptero-{$slug}-" . Str::lower(Str::random(4));
            $createResp = $this->client()->post("/accounts/{$accountId}/cfd_tunnel", [
                'name'       => $tunnelName,
                'config_src' => 'cloudflare',
            ]);

            if (!$createResp->successful() || !$createResp->json('success')) {
                throw new RuntimeException('Cloudflare tunnel creation failed: ' . $this->extractCfError($createResp));
            }

            $tunnelId = (string) $createResp->json('result.id');
            if ($tunnelId === '') {
                throw new RuntimeException('Cloudflare returned an empty tunnel ID.');
            }

            // 2. Fetch the connector token
            $tokenResp = $this->client()->get("/accounts/{$accountId}/cfd_tunnel/{$tunnelId}/token");
            if (!$tokenResp->successful() || !$tokenResp->json('success')) {
                throw new RuntimeException('Failed to fetch Cloudflare tunnel token: ' . $this->extractCfError($tokenResp));
            }

            $tunnelToken = (string) $tokenResp->json('result');
            if ($tunnelToken === '') {
                throw new RuntimeException('Cloudflare returned an empty tunnel token.');
            }

            // 3. Configure tunnel ingress rules (Panel -> :80, Wings -> :8080)
            $ingressResp = $this->client()->put("/accounts/{$accountId}/cfd_tunnel/{$tunnelId}/configurations", [
                'config' => [
                    'ingress' => [
                        [
                            'hostname' => $panelFqdn,
                            'service'  => 'http://localhost:80',
                        ],
                        [
                            'hostname' => $wingsFqdn,
                            'service'  => 'http://localhost:8080',
                        ],
                        [
                            'service' => 'http_status:404',
                        ],
                    ],
                ],
            ]);

            if (!$ingressResp->successful() || !$ingressResp->json('success')) {
                throw new RuntimeException('Failed to configure Cloudflare tunnel ingress: ' . $this->extractCfError($ingressResp));
            }

            // 4. Create proxied CNAME records pointing to <tunnel_id>.cfargotunnel.com
            $target = "{$tunnelId}.cfargotunnel.com";
            $panelRecordId = $this->createCnameRecord($zoneId, $panelFqdn, $target);
            $wingsRecordId = $this->createCnameRecord($zoneId, $wingsFqdn, $target);

            return [
                'slug'               => $slug,
                'panel_fqdn'         => $panelFqdn,
                'wings_fqdn'         => $wingsFqdn,
                'cf_tunnel_id'       => $tunnelId,
                'cf_tunnel_token'    => $tunnelToken,
                'cf_panel_record_id' => $panelRecordId,
                'cf_wings_record_id' => $wingsRecordId,
            ];
        } catch (\Throwable $e) {
            $this->deleteResources($tunnelId, $panelRecordId, $wingsRecordId);
            throw $e;
        }
    }

    /**
     * Delete Cloudflare DNS records and tunnel associated with a PterodactylDeploy.
     * Safe and idempotent.
     */
    public function cleanup(PterodactylDeploy $deploy): void
    {
        if (!$this->isConfigured()) {
            return;
        }

        if (
            empty($deploy->cf_tunnel_id)
            && empty($deploy->cf_panel_record_id)
            && empty($deploy->cf_wings_record_id)
        ) {
            return;
        }

        $this->deleteResources(
            $deploy->cf_tunnel_id,
            $deploy->cf_panel_record_id,
            $deploy->cf_wings_record_id
        );

        $deploy->update([
            'cf_tunnel_id'       => null,
            'cf_panel_record_id' => null,
            'cf_wings_record_id' => null,
        ]);
    }

    public function deleteResources(?string $tunnelId, ?string $panelRecordId, ?string $wingsRecordId): void
    {
        if (!$this->isConfigured()) {
            return;
        }

        $zoneId    = $this->zoneId();
        $accountId = $this->accountId();

        foreach (array_filter([$panelRecordId, $wingsRecordId]) as $recordId) {
            try {
                $this->client()->delete("/zones/{$zoneId}/dns_records/{$recordId}");
            } catch (\Throwable $e) {
                Log::warning("Cloudflare DNS record cleanup failed for {$recordId}: {$e->getMessage()}");
            }
        }

        if (!empty($tunnelId)) {
            try {
                $this->client()->delete("/accounts/{$accountId}/cfd_tunnel/{$tunnelId}?cascade=true");
            } catch (\Throwable $e) {
                Log::warning("Cloudflare tunnel cleanup failed for {$tunnelId}: {$e->getMessage()}");
            }
        }
    }

    private function dnsRecordExists(string $fqdn): bool
    {
        $resp = $this->client()->get("/zones/{$this->zoneId()}/dns_records", [
            'name' => $fqdn,
        ]);

        if (!$resp->successful() || !$resp->json('success')) {
            throw new RuntimeException('Cloudflare DNS availability check failed: ' . $this->extractCfError($resp));
        }

        return count($resp->json('result', [])) > 0;
    }

    private function createCnameRecord(string $zoneId, string $fqdn, string $target): string
    {
        $resp = $this->client()->post("/zones/{$zoneId}/dns_records", [
            'type'    => 'CNAME',
            'name'    => $fqdn,
            'content' => $target,
            'proxied' => true,
            'ttl'     => 1,
        ]);

        if (!$resp->successful() || !$resp->json('success')) {
            throw new RuntimeException("Failed to create DNS CNAME for {$fqdn}: " . $this->extractCfError($resp));
        }

        $id = (string) $resp->json('result.id');
        if ($id === '') {
            throw new RuntimeException("Cloudflare returned an empty DNS record ID for {$fqdn}.");
        }

        return $id;
    }

    private function extractCfError($response): string
    {
        $errors = $response->json('errors');
        if (is_array($errors) && !empty($errors)) {
            return implode('; ', array_map(fn ($e) => $e['message'] ?? json_encode($e), $errors));
        }

        return 'HTTP ' . $response->status();
    }
}
