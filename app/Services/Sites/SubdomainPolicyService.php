<?php

namespace Convoy\Services\Sites;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Shared subdomain restriction policy enforced across both Website Builder
 * (*.vertexnodes.top) and Pterodactyl managed subdomains (CloudflareTunnelService).
 */
class SubdomainPolicyService
{
    public const SETTINGS_KEY = 'restricted_subdomain_rules';

    public const NEUTRAL_REJECTION = 'This subdomain is reserved or not allowed.';

    /**
     * Core infrastructure/DNS/system slugs that are always blocked (even for admins)
     * to prevent routing or infrastructure collisions.
     */
    private const INFRA_EXACT = [
        'admin', 'administrator', 'root', 'panel', 'dash', 'dashboard',
        'api', 'www', 'mail', 'webmail', 'smtp', 'imap', 'pop', 'pop3',
        'ftp', 'sftp', 'ssh', 'sish', 'wings', 'node', 'nodes',
        'cdn', 'cname', 'sites', 'ns', 'ns1', 'ns2', 'ns3', 'ns4', 'dns',
        'mx', 'spf', 'dkim', 'dmarc', 'autodiscover', 'autoconfig',
        'acme', 'well-known', 'cpanel', 'whm', 'plesk', 'webdisk',
        'mta-sts', 'bimi', 'localhost', 'local', 'internal', 'intranet',
        'vpn', 'wireguard', 'turnstile', 'captcha', 'status', 'webhook',
        'webhooks', 'oauth', 'sso', 'auth', 'login', 'signin', 'signup',
        'register', 'docs', 'blog', 'forum', 'community', 'portal',
        'app', 'apps', 'demo', 'example', 'staging', 'dev', 'test',
        'testing', 'prod', 'production', 'static', 'assets', 'img',
        'images', 'media', 'edge', 'origin', 'proxy', 'tunnel', 'relay',
        'vnc', 'novnc', 'xterm', 'tmate', 'sshx', 'horizon', 'proxmox',
        'pve', 'pterodactyl', 'ptero', 'templates', 'store', 'reseller',
        'client', 'bot', 'legal', 'dmca', 'privacy', 'terms', 'security',
        'abuse', 'verify', 'verification', 'account', 'accounts', 'console',
        'staff', 'mod', 'moderator', 'support', 'help', 'billing', 'pay',
        'payment', 'payments', 'checkout', 'official',
    ];

    /**
     * Built-in regex patterns for Categories 1–4:
     * 1. Brand & phishing targets (catches compound slugs like microsoft-pro)
     * 2. Vertex & internal product names
     * 3. Auth & security-sensitive terms
     * 4. Profanity, slurs, & illegal/abuse terms
     *
     * Generic hosting terms (vps, host, hosting, server, cloud, free, pro, vip,
     * enterprise, reseller) are intentionally NOT blocked here.
     *
     * @var array<string, string>
     */
    private const BUILTIN_REGEX_RULES = [
        // 1. Brand & Phishing Targets (normalized + raw)
        'brand:microsoft'     => '/(?:microsoft|windows|outlook|office365|onedrive|azure)/i',
        'brand:google'        => '/(?:google|gmail|youtube|googledrive|workspace)/i',
        'brand:apple'         => '/(?:apple|icloud|appleid|itunes|appstore)/i',
        'brand:amazon'        => '/(?:amazon|primevideo|(?:^|-)aws(?:-|$))/i',
        'brand:github'        => '/(?:github|gitlab|bitbucket)/i',
        'brand:cloudflare'    => '/(?:cloudflare|cf-tunnel)/i',
        'brand:discord'       => '/(?:discord|discordapp|nitro-(?:free|gift))/i',
        'brand:payments'      => '/(?:paypal|stripe|nowpayments|maxelpay|revolut|venmo|cashapp|mastercard|americanexpress|(?:^|-)wise(?:-|$)|(?:^|-)visa(?:-|$))/i',
        'brand:hosting'       => '/(?:hetzner|(?:^|-)ovh(?:-|$)|digitalocean|linode|vultr|contabo|oraclecloud|kamatera|namecheap|godaddy|porkbun)/i',
        'brand:gaming'        => '/(?:steam|steampowered|steamcommunity|valve|minecraft|mojang|hypixel|roblox|epicgames|fortnite|riotgames|valorant|twitch)/i',
        'brand:social'        => '/(?:instagram|facebook|twitter|tiktok|telegram|whatsapp|snapchat|reddit|netflix|spotify|(?:^|-)meta(?:-|$))/i',
        'brand:crypto'        => '/(?:binance|coinbase|kraken|bybit|(?:^|-)okx(?:-|$)|metamask|phantom|ledger|trezor|trustwallet|bitcoin|ethereum|solana|(?:^|-)usdt(?:-|$)|(?:^|-)crypto(?:-|$)|(?:^|-)bank(?:-|$))/i',

        // 2. Vertex & Internal Product Names
        'vertex:brand'        => '/(?:vertex|vertexnodes|vertexhost|vertexpanel|convoy|shrinkme|weirdhost|eclipse|cosmos|yourhost)/i',
        'vertex:short'        => '/(?:^|-)(?:eon|vtx)(?:-|$)/i',

        // 3. Auth & Security-Sensitive Patterns
        'security:authority'  => '/(?:admin|staff|official|helpdesk|phish|scam|wallet|recovery|verification|support)/i',
        'security:auth_slug'  => '/(?:^|-)(?:login|signin|signup|auth|oauth|sso|verify|account|billing|security|checkout|payment|pay|mod|moderator|console|panel)(?:-|$)/i',

        // 4. Profanity, Slurs, & Illegal/Abuse Terms
        'abuse:profanity'     => '/(?:fuck|shit|bitch|nigger|nigga|faggot|retard|cunt|whore|slut|porn|xxx|hentai|nsfw)/i',
        'abuse:threats'       => '/(?:casino|gambling|malware|ransomware|trojan|stealer|keylog|carding|fullz|ddos|booter|stresser|warez|keygen|botnet|(?:^|-)(?:rat|cvv|crack|exploit)(?:-|$))/i',
    ];

    /**
     * Evaluate a raw slug against syntax, exact infra locks, built-in regex rules,
     * and dynamic admin-configured rules.
     *
     * @return array{
     *   allowed: bool,
     *   slug: string,
     *   reason: ?string,
     *   matched_rule: ?string,
     *   infra_locked: bool
     * }
     */
    public function evaluate(string $rawSlug, bool $allowAdminOverride = false, int $minLen = 3, int $maxLen = 48): array
    {
        $slug = strtolower(trim($rawSlug));

        if (!preg_match('/^[a-z0-9][a-z0-9-]*[a-z0-9]$/', $slug) || strlen($slug) < $minLen || strlen($slug) > $maxLen) {
            return [
                'allowed'      => false,
                'slug'         => $slug,
                'reason'       => "Subdomain must be {$minLen}–{$maxLen} characters using lowercase letters, numbers, and hyphens.",
                'matched_rule' => 'format:chars',
                'infra_locked' => false,
            ];
        }

        if (str_contains($slug, '--')) {
            return [
                'allowed'      => false,
                'slug'         => $slug,
                'reason'       => 'Subdomain cannot contain consecutive hyphens.',
                'matched_rule' => 'format:double_hyphen',
                'infra_locked' => false,
            ];
        }

        if (in_array($slug, self::INFRA_EXACT, true)) {
            return [
                'allowed'      => false,
                'slug'         => $slug,
                'reason'       => self::NEUTRAL_REJECTION,
                'matched_rule' => "infra:{$slug}",
                'infra_locked' => true,
            ];
        }

        $matchedRule = $this->findRestrictedMatch($slug);
        if ($matchedRule !== null && !$allowAdminOverride) {
            return [
                'allowed'      => false,
                'slug'         => $slug,
                'reason'       => self::NEUTRAL_REJECTION,
                'matched_rule' => $matchedRule,
                'infra_locked' => false,
            ];
        }

        return [
            'allowed'      => true,
            'slug'         => $slug,
            'reason'       => null,
            'matched_rule' => $matchedRule,
            'infra_locked' => false,
        ];
    }

    /**
     * Find any matching built-in or dynamic admin rule for a valid-format slug
     * (used both during evaluation and when auditing existing grandfathered sites).
     */
    public function findPolicyViolation(string $rawSlug): ?string
    {
        $slug = strtolower(trim($rawSlug));
        if ($slug === '') {
            return null;
        }
        if (in_array($slug, self::INFRA_EXACT, true)) {
            return "infra:{$slug}";
        }

        return $this->findRestrictedMatch($slug);
    }

    /**
     * Generate up to $limit clean, policy-compliant, available subdomain alternatives.
     *
     * @param callable(string): bool $isTakenFn Returns true when the candidate is already occupied.
     * @return array<int, string>
     */
    public function suggestAlternatives(string $rawSlug, callable $isTakenFn, int $limit = 4, bool $allowAdminOverride = false): array
    {
        $clean = preg_replace('/[^a-z0-9-]+/', '-', strtolower(trim($rawSlug))) ?? '';
        $clean = trim(preg_replace('/-+/', '-', $clean) ?? '', '-');
        if (strlen($clean) < 2) {
            $clean = 'my-site';
        }

        $suffixes = ['hq', 'web', 'site', 'cloud', 'host', 'app', 'hub', 'zone', '1', '2', '3'];
        $candidates = [];

        $baseEval = $this->evaluate($clean, $allowAdminOverride);
        if ($baseEval['allowed']) {
            foreach ($suffixes as $sfx) {
                $candidates[] = substr($clean, 0, 48 - strlen($sfx) - 1) . '-' . $sfx;
            }
        } else {
            // If base slug itself matched a restricted term, propose neutral brand-safe alternatives
            foreach (['my-host', 'my-cloud', 'my-site', 'cloud-hub', 'node-hub'] as $prefix) {
                // Ensure safe prefix (not matching vertex!)
                if ($this->evaluate($prefix, false)['allowed']) {
                    $candidates[] = $prefix;
                }
            }
            $candidates = array_merge($candidates, ['my-cloud-hq', 'free-host-hub', 'cloud-site-1', 'my-vps-page', 'web-node-1']);
        }

        $out = [];
        foreach ($candidates as $cand) {
            if (count($out) >= $limit) {
                break;
            }
            $eval = $this->evaluate($cand, $allowAdminOverride);
            if (!$eval['allowed']) {
                continue;
            }
            if ($isTakenFn($eval['slug'])) {
                continue;
            }
            $out[] = $eval['slug'];
        }

        return array_values(array_unique($out));
    }

    /**
     * Return custom admin-configured rules stored in `settings`.
     *
     * @return array<int, array{id: string, pattern: string, match_type: string, note: string, created_at: string}>
     */
    public function getCustomRules(): array
    {
        if (!Schema::hasTable('settings')) {
            return [];
        }

        $row = DB::table('settings')->where('key', self::SETTINGS_KEY)->first();
        if (!$row || !$row->value) {
            return [];
        }

        $decoded = json_decode((string) $row->value, true);
        if (!is_array($decoded)) {
            return [];
        }

        $rules = [];
        foreach ($decoded as $item) {
            if (!is_array($item) || empty($item['pattern'])) {
                continue;
            }
            $rules[] = [
                'id'         => (string) ($item['id'] ?? md5((string) $item['pattern'])),
                'pattern'    => (string) $item['pattern'],
                'match_type' => in_array($item['match_type'] ?? '', ['exact', 'substring', 'regex'], true)
                    ? (string) $item['match_type']
                    : 'substring',
                'note'       => (string) ($item['note'] ?? ''),
                'created_at' => (string) ($item['created_at'] ?? ''),
            ];
        }

        return $rules;
    }

    /**
     * Persist admin-managed custom subdomain rules into `settings`.
     *
     * @param array<int, array<string, mixed>> $rules
     * @return array<int, array{id: string, pattern: string, match_type: string, note: string, created_at: string}>
     */
    public function saveCustomRules(array $rules): array
    {
        $sanitized = [];
        foreach ($rules as $item) {
            $pattern = trim((string) ($item['pattern'] ?? ''));
            if ($pattern === '') {
                continue;
            }
            $matchType = in_array($item['match_type'] ?? '', ['exact', 'substring', 'regex'], true)
                ? (string) $item['match_type']
                : 'substring';

            if ($matchType === 'regex') {
                $compiled = $this->compileAdminRegex($pattern);
                if ($compiled === null || @preg_match($compiled, 'test-slug') === false) {
                    throw new \InvalidArgumentException("Invalid regex pattern: {$pattern}");
                }
            } else {
                $pattern = strtolower($pattern);
            }

            $sanitized[] = [
                'id'         => (string) ($item['id'] ?? bin2hex(random_bytes(6))),
                'pattern'    => $pattern,
                'match_type' => $matchType,
                'note'       => mb_substr(trim((string) ($item['note'] ?? '')), 0, 120),
                'created_at' => (string) ($item['created_at'] ?? now()->toIso8601String()),
            ];
        }

        DB::table('settings')->updateOrInsert(
            ['key' => self::SETTINGS_KEY],
            [
                'value'      => json_encode($sanitized, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
                'updated_at' => now(),
            ]
        );

        return $sanitized;
    }

    /**
     * Metadata about built-in rule coverage for the Admin Panel overview.
     *
     * @return array{infra_count: int, builtin_regex_count: int, builtin_rules: array<int, array{id: string, regex: string}>}
     */
    public function getPolicySummary(): array
    {
        $builtin = [];
        foreach (self::BUILTIN_REGEX_RULES as $id => $regex) {
            $builtin[] = ['id' => $id, 'regex' => $regex];
        }

        return [
            'infra_count'         => count(self::INFRA_EXACT),
            'builtin_regex_count' => count(self::BUILTIN_REGEX_RULES),
            'builtin_rules'       => $builtin,
        ];
    }

    private function findRestrictedMatch(string $slug): ?string
    {
        $normalized = $this->normalizeLeetspeak($slug);

        foreach (self::BUILTIN_REGEX_RULES as $ruleId => $regex) {
            if (@preg_match($regex, $slug) === 1 || ($normalized !== $slug && @preg_match($regex, $normalized) === 1)) {
                return $ruleId;
            }
        }

        foreach ($this->getCustomRules() as $rule) {
            $pattern = $rule['pattern'];
            $type = $rule['match_type'];

            if ($type === 'exact') {
                $needle = strtolower($pattern);
                if ($slug === $needle || $normalized === $needle) {
                    return "custom:{$pattern}";
                }
            } elseif ($type === 'substring') {
                $needle = strtolower($pattern);
                if ($needle !== '' && (str_contains($slug, $needle) || str_contains($normalized, $needle))) {
                    return "custom:{$pattern}";
                }
            } elseif ($type === 'regex') {
                $compiled = $this->compileAdminRegex($pattern);
                if ($compiled !== null) {
                    if (@preg_match($compiled, $slug) === 1 || ($normalized !== $slug && @preg_match($compiled, $normalized) === 1)) {
                        return "custom_regex:{$pattern}";
                    }
                }
            }
        }

        return null;
    }

    /**
     * Normalize common numeric/symbol substitutions (e.g. m1crosoft, paypa1, v3rtex)
     * so simple leetspeak evasion cannot bypass brand/phishing rules.
     */
    private function normalizeLeetspeak(string $slug): string
    {
        return strtr($slug, [
            '0' => 'o',
            '1' => 'i',
            '3' => 'e',
            '4' => 'a',
            '5' => 's',
            '7' => 't',
            '8' => 'b',
        ]);
    }

    private function compileAdminRegex(string $rawPattern): ?string
    {
        $trimmed = trim($rawPattern);
        if ($trimmed === '' || strlen($trimmed) > 200) {
            return null;
        }

        // Allow user to enter either raw body (e.g. ^mybrand-) or delimited (/.../)
        if (strlen($trimmed) >= 2 && $trimmed[0] === '/' && strrpos($trimmed, '/') > 0) {
            return $trimmed;
        }

        $escaped = str_replace('#', '\\#', $trimmed);
        return "#{$escaped}#i";
    }
}
