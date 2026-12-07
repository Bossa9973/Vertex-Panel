<?php

namespace Convoy\Services\Sites;

use Carbon\Carbon;
use Convoy\Models\UserSite;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class CloudflareSitesService
{
    private const CF_API_BASE = 'https://api.cloudflare.com/client/v4';

    private const RESERVED_SLUGS = [
        'admin', 'administrator', 'root', 'panel', 'dash', 'dashboard',
        'api', 'www', 'mail', 'webmail', 'smtp', 'imap', 'pop', 'pop3',
        'ftp', 'sftp', 'ssh', 'sish', 'wings', 'node', 'nodes', 'vertex',
        'vertexnodes', 'staff', 'mod', 'moderator', 'support', 'help',
        'billing', 'pay', 'payment', 'payments', 'checkout', 'status',
        'cdn', 'cname', 'sites', 'ns1', 'ns2', 'ns3', 'ns4', 'dns',
        'mx', 'spf', 'dkim', 'dmarc', 'cloudflare', 'pterodactyl', 'ptero',
        'localhost', 'local', 'test', 'testing', 'dev', 'staging', 'prod',
        'production', 'login', 'signin', 'signup', 'register', 'auth',
        'oauth', 'sso', 'webhook', 'webhooks', 'security', 'abuse', 'legal',
        'dmca', 'privacy', 'terms', 'official', 'verify', 'verification',
        'account', 'accounts', 'console', 'proxmox', 'pve', 'horizon',
        'bot', 'discord', 'reseller', 'client', 'templates', 'store',
    ];

    private const PROHIBITED_SUBSTRINGS = [
        'vertex', 'admin', 'staff', 'official', 'billing', 'paypal', 'stripe',
        'cloudflare', 'discord', 'phish', 'scam', 'fuck', 'shit', 'bitch',
        'porn', 'xxx', 'casino',
    ];

    public function baseDomain(): string
    {
        return strtolower(trim((string) config('services.cloudflare_sites.base_domain', 'vertexnodes.top'), ". \t\n\r"));
    }

    public function cnameTarget(): string
    {
        return strtolower(trim((string) config('services.cloudflare_sites.cname_target', 'cname.vertexnodes.top'), ". \t\n\r"));
    }

    public function isKvConfigured(): bool
    {
        return !empty($this->apiToken())
            && !empty($this->accountId())
            && !empty($this->kvNamespaceId());
    }

    public function isSaasConfigured(): bool
    {
        return !empty($this->apiToken())
            && !empty($this->zoneId());
    }

    private function apiToken(): string
    {
        return trim((string) config('services.cloudflare_sites.api_token', ''));
    }

    private function accountId(): string
    {
        return trim((string) config('services.cloudflare_sites.account_id', ''));
    }

    private function zoneId(): string
    {
        return trim((string) config('services.cloudflare_sites.zone_id', ''));
    }

    private function kvNamespaceId(): string
    {
        return trim((string) config('services.cloudflare_sites.kv_namespace_id', ''));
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
     * Validate a user-chosen 1st-level subdomain slug (<slug>.vertexnodes.top).
     */
    public function validateSlug(string $raw): string
    {
        $slug = strtolower(trim($raw));
        if (!preg_match('/^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/', $slug)) {
            throw new RuntimeException('Subdomain slug must be 3-48 characters using lowercase letters, numbers, and hyphens.');
        }

        if (str_contains($slug, '--')) {
            throw new RuntimeException('Subdomain slug cannot contain consecutive hyphens.');
        }

        if (in_array($slug, self::RESERVED_SLUGS, true)) {
            throw new RuntimeException("Subdomain '{$slug}' is reserved for system use.");
        }

        foreach (self::PROHIBITED_SUBSTRINGS as $bad) {
            if (str_contains($slug, $bad)) {
                throw new RuntimeException("Subdomain contains a restricted keyword ('{$bad}').");
            }
        }

        return $slug;
    }

    /**
     * Validate and normalize a user's custom domain hostname.
     */
    public function validateCustomDomain(string $raw): string
    {
        $domain = strtolower(trim($raw));
        $domain = preg_replace('#^https?://#', '', $domain) ?? $domain;
        $domain = explode('/', $domain)[0];
        $domain = explode(':', $domain)[0];
        $domain = trim($domain, ". \t\n\r");

        if ($domain === '' || strlen($domain) > 253) {
            throw new RuntimeException('Please enter a valid domain name.');
        }

        if (filter_var($domain, FILTER_VALIDATE_IP)) {
            throw new RuntimeException('IP addresses cannot be linked as custom domains.');
        }

        if (!preg_match('/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $domain)) {
            throw new RuntimeException('Invalid domain format. Example: www.yourdomain.com');
        }

        $base = $this->baseDomain();
        if ($domain === $base || str_ends_with($domain, '.' . $base)) {
            throw new RuntimeException("Domains ending in .{$base} cannot be added as custom domains.");
        }

        return $domain;
    }

    /**
     * Push published site runtime payload to Cloudflare KV for all active hostnames of the site.
     */
    public function publishToKv(UserSite $site): void
    {
        if (!$this->isKvConfigured()) {
            Log::info('CloudflareSitesService: KV not configured; skipping remote KV sync.', ['site_id' => $site->id]);
            return;
        }

        $payload = json_encode([
            'siteUuid'     => $site->uuid,
            'templateId'   => $site->template_id,
            'slug'         => $site->slug,
            'customDomain' => $site->custom_domain_status === UserSite::DOMAIN_ACTIVE ? $site->custom_domain : null,
            'config'       => $site->published_config ?? $site->draft_config ?? [],
            'updatedAt'    => Carbon::now()->toIso8601String(),
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        $defaultHost = $site->getDefaultHostname($this->baseDomain());
        $this->putKvKey("host:{$defaultHost}", $payload);

        if ($site->custom_domain && $site->custom_domain_status === UserSite::DOMAIN_ACTIVE) {
            $this->putKvKey("host:" . strtolower($site->custom_domain), $payload);
        }
    }

    public function removeFromKv(string $hostname): void
    {
        if (!$this->isKvConfigured()) {
            return;
        }

        $key = rawurlencode('host:' . strtolower(trim($hostname)));
        $url = "/accounts/{$this->accountId()}/storage/kv/namespaces/{$this->kvNamespaceId()}/values/{$key}";
        $res = $this->client()->delete($url);
        if (!$res->successful() && $res->status() !== 404) {
            Log::warning('CloudflareSitesService: failed deleting KV key', [
                'hostname' => $hostname,
                'status'   => $res->status(),
                'body'     => $res->body(),
            ]);
        }
    }

    private function putKvKey(string $keyName, string $jsonValue): void
    {
        $encodedKey = rawurlencode($keyName);
        $url = "/accounts/{$this->accountId()}/storage/kv/namespaces/{$this->kvNamespaceId()}/values/{$encodedKey}";

        $res = Http::baseUrl(self::CF_API_BASE)
            ->withToken($this->apiToken())
            ->withBody($jsonValue, 'application/json')
            ->timeout(15)
            ->put($url);

        if (!$res->successful()) {
            throw new RuntimeException('Failed to publish site configuration to Cloudflare KV: ' . $res->body());
        }
    }

    /**
     * Pre-check whether a domain's DNS CNAME points to our white-label target
     * BEFORE calling Cloudflare for SaaS Custom Hostnames API (protects the 100 free slots).
     *
     * @return array{matched: bool, observed: array<int, string>, expected: string}
     */
    public function checkDnsCname(string $domain): array
    {
        $expected = $this->cnameTarget();
        $observed = [];

        try {
            $res = Http::withHeaders(['Accept' => 'application/dns-json'])
                ->timeout(6)
                ->get('https://cloudflare-dns.com/dns-query', [
                    'name' => $domain,
                    'type' => 'CNAME',
                ]);

            if ($res->successful()) {
                $answers = $res->json('Answer', []);
                foreach ($answers as $ans) {
                    if ((int) ($ans['type'] ?? 0) === 5 && !empty($ans['data'])) {
                        $target = strtolower(rtrim((string) $ans['data'], '.'));
                        $observed[] = $target;
                    }
                }
            }
        } catch (\Throwable $e) {
            Log::warning('CloudflareSitesService: DoH CNAME lookup failed', [
                'domain' => $domain,
                'error'  => $e->getMessage(),
            ]);
        }

        return [
            'matched'  => in_array($expected, $observed, true),
            'observed' => array_values(array_unique($observed)),
            'expected' => $expected,
        ];
    }

    /**
     * Register a custom hostname in Cloudflare for SaaS.
     *
     * @return array{id: string, status: string, ssl_status: string, verification_errors: array<int, string>}
     */
    public function registerCustomHostname(string $domain): array
    {
        if (!$this->isSaasConfigured()) {
            throw new RuntimeException('Cloudflare for SaaS is not configured on this panel.');
        }

        $res = $this->client()->post("/zones/{$this->zoneId()}/custom_hostnames", [
            'hostname' => $domain,
            'ssl'      => [
                'method' => 'http',
                'type'   => 'dv',
                'settings' => [
                    'http2'       => 'on',
                    'min_tls_version' => '1.2',
                ],
            ],
        ]);

        if (!$res->successful()) {
            $errMsg = $res->json('errors.0.message') ?: $res->body();
            throw new RuntimeException('Cloudflare Custom Hostname registration failed: ' . $errMsg);
        }

        $result = $res->json('result', []);
        return [
            'id'                  => (string) ($result['id'] ?? ''),
            'status'              => (string) ($result['status'] ?? 'pending'),
            'ssl_status'          => (string) ($result['ssl']['status'] ?? 'initializing'),
            'verification_errors' => $result['verification_errors'] ?? [],
        ];
    }

    /**
     * Refresh status of an existing Cloudflare Custom Hostname.
     *
     * @return array{status: string, ssl_status: string, is_active: bool, error: string|null}
     */
    public function getCustomHostnameStatus(string $cfHostnameId): array
    {
        if (!$this->isSaasConfigured()) {
            throw new RuntimeException('Cloudflare for SaaS is not configured on this panel.');
        }

        $res = $this->client()->get("/zones/{$this->zoneId()}/custom_hostnames/{$cfHostnameId}");
        if (!$res->successful()) {
            throw new RuntimeException('Failed to fetch Cloudflare custom hostname status.');
        }

        $result = $res->json('result', []);
        $status = (string) ($result['status'] ?? 'pending');
        $sslStatus = (string) ($result['ssl']['status'] ?? 'initializing');
        $errors = $result['verification_errors'] ?? [];
        $sslErrors = $result['ssl']['validation_errors'] ?? [];

        $allErrors = array_filter(array_merge(
            is_array($errors) ? $errors : [],
            is_array($sslErrors) ? array_map(fn ($e) => is_array($e) ? ($e['message'] ?? '') : (string) $e, $sslErrors) : [],
        ));

        return [
            'status'     => $status,
            'ssl_status' => $sslStatus,
            'is_active'  => $status === 'active' && $sslStatus === 'active',
            'error'      => !empty($allErrors) ? implode('; ', $allErrors) : null,
        ];
    }

    public function deleteCustomHostname(string $cfHostnameId): void
    {
        if (!$this->isSaasConfigured() || trim($cfHostnameId) === '') {
            return;
        }

        $res = $this->client()->delete("/zones/{$this->zoneId()}/custom_hostnames/{$cfHostnameId}");
        if (!$res->successful() && $res->status() !== 404) {
            Log::warning('CloudflareSitesService: failed deleting custom hostname', [
                'cf_hostname_id' => $cfHostnameId,
                'status'         => $res->status(),
                'body'           => $res->body(),
            ]);
        }
    }

    /**
     * Scheduled hygiene sweep: release unverified custom domains older than $hours
     * so abandoned attempts never waste the 100 free Cloudflare for SaaS slots.
     */
    public function cleanupStalePendingDomains(int $hours = 48): int
    {
        $cutoff = Carbon::now()->subHours($hours);
        $stale = UserSite::query()
            ->whereIn('custom_domain_status', [
                UserSite::DOMAIN_PENDING_DNS,
                UserSite::DOMAIN_VERIFYING,
                UserSite::DOMAIN_ERROR,
            ])
            ->whereNotNull('custom_domain')
            ->where('custom_domain_requested_at', '<', $cutoff)
            ->get();

        $cleaned = 0;
        foreach ($stale as $site) {
            try {
                if ($site->cf_hostname_id) {
                    $this->deleteCustomHostname($site->cf_hostname_id);
                }
                if ($site->custom_domain) {
                    $this->removeFromKv($site->custom_domain);
                }
                $site->update([
                    'custom_domain'              => null,
                    'custom_domain_status'       => UserSite::DOMAIN_NONE,
                    'cf_hostname_id'             => null,
                    'custom_domain_requested_at' => null,
                    'custom_domain_verified_at'  => null,
                    'custom_domain_error'        => null,
                ]);
                $cleaned++;
            } catch (\Throwable $e) {
                Log::warning('CloudflareSitesService: stale domain cleanup failed', [
                    'site_id' => $site->id,
                    'error'   => $e->getMessage(),
                ]);
            }
        }

        return $cleaned;
    }
}
