<?php

namespace Convoy\Services\Pterodactyl;

use Convoy\Enums\Server\State;
use Convoy\Helpers\PasswordHelper;
use Convoy\Jobs\Pterodactyl\InstallPterodactylOnServerJob;
use Convoy\Models\PterodactylDeploy;
use Convoy\Models\Server;
use Convoy\Models\User;
use Convoy\Repositories\Proxmox\Server\ProxmoxConfigRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxGuestAgentRepository;
use Convoy\Repositories\Proxmox\Server\ProxmoxServerRepository;
use Convoy\Services\CloudflareTunnelService;
use Convoy\Services\CloudInitTemplateService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpException;

class PterodactylInstallService
{
    public const STALE_TIMEOUT_MINUTES = 35;

    private const EOL_UBUNTU_CODENAMES = [
        'focal', 'eoan', 'disco', 'cosmic', 'bionic', 'artful',
        'zesty', 'yakkety', 'xenial', 'trusty', 'precise',
    ];

    private const EOL_DEBIAN_CODENAMES = [
        'buster', 'stretch', 'jessie', 'wheezy', 'squeeze',
    ];

    /**
     * Legacy / backward-compatibility IANA timezone aliases that browsers
     * (especially Chromium on Windows) still emit, which modern Debian 12+ /
     * Ubuntu 24.04+ minimal images omit unless `tzdata-legacy` is installed.
     *
     * @var array<string, string>
     */
    private const LEGACY_TIMEZONE_ALIASES = [
        'africa/asmera'          => 'Africa/Asmara',
        'africa/timbuktu'        => 'Africa/Bamako',
        'america/argentina/comodrivadavia' => 'America/Argentina/Catamarca',
        'america/atka'           => 'America/Adak',
        'america/buenos_aires'   => 'America/Argentina/Buenos_Aires',
        'america/catamarca'      => 'America/Argentina/Catamarca',
        'america/coral_harbour'  => 'America/Atikokan',
        'america/cordoba'        => 'America/Argentina/Cordoba',
        'america/ensenada'       => 'America/Tijuana',
        'america/fort_wayne'     => 'America/Indiana/Indianapolis',
        'america/godthab'        => 'America/Nuuk',
        'america/indianapolis'   => 'America/Indiana/Indianapolis',
        'america/jujuy'          => 'America/Argentina/Jujuy',
        'america/knox_in'        => 'America/Indiana/Knox',
        'america/louisville'     => 'America/Kentucky/Louisville',
        'america/mendoza'        => 'America/Argentina/Mendoza',
        'america/montreal'       => 'America/Toronto',
        'america/porto_acre'     => 'America/Rio_Branco',
        'america/rosario'        => 'America/Argentina/Cordoba',
        'america/santa_isabel'   => 'America/Tijuana',
        'america/shiprock'       => 'America/Denver',
        'america/virgin'         => 'America/Port_of_Spain',
        'antarctica/south_pole'  => 'Pacific/Auckland',
        'asia/ashkhabad'         => 'Asia/Ashgabat',
        'asia/calcutta'          => 'Asia/Kolkata',
        'asia/chongqing'         => 'Asia/Shanghai',
        'asia/chungking'         => 'Asia/Shanghai',
        'asia/dacca'             => 'Asia/Dhaka',
        'asia/harbin'            => 'Asia/Shanghai',
        'asia/istanbul'          => 'Europe/Istanbul',
        'asia/kashgar'           => 'Asia/Urumqi',
        'asia/katmandu'          => 'Asia/Kathmandu',
        'asia/macao'             => 'Asia/Macau',
        'asia/rangoon'           => 'Asia/Yangon',
        'asia/saigon'            => 'Asia/Ho_Chi_Minh',
        'asia/tel_aviv'          => 'Asia/Jerusalem',
        'asia/thimbu'            => 'Asia/Thimphu',
        'asia/ujung_pandang'     => 'Asia/Makassar',
        'asia/ulan_bator'        => 'Asia/Ulaanbaatar',
        'atlantic/faeroe'        => 'Atlantic/Faroe',
        'atlantic/jan_mayen'     => 'Arctic/Longyearbyen',
        'australia/act'          => 'Australia/Sydney',
        'australia/canberra'     => 'Australia/Sydney',
        'australia/currie'       => 'Australia/Hobart',
        'australia/lhi'          => 'Australia/Lord_Howe',
        'australia/nsw'          => 'Australia/Sydney',
        'australia/north'        => 'Australia/Darwin',
        'australia/queensland'   => 'Australia/Brisbane',
        'australia/south'        => 'Australia/Adelaide',
        'australia/tasmania'     => 'Australia/Hobart',
        'australia/victoria'     => 'Australia/Melbourne',
        'australia/west'         => 'Australia/Perth',
        'australia/yancowinna'   => 'Australia/Broken_Hill',
        'brazil/acre'            => 'America/Rio_Branco',
        'brazil/denoronha'       => 'America/Noronha',
        'brazil/east'            => 'America/Sao_Paulo',
        'brazil/west'            => 'America/Manaus',
        'canada/atlantic'        => 'America/Halifax',
        'canada/central'         => 'America/Winnipeg',
        'canada/eastern'         => 'America/Toronto',
        'canada/mountain'        => 'America/Edmonton',
        'canada/newfoundland'    => 'America/St_Johns',
        'canada/pacific'         => 'America/Vancouver',
        'canada/saskatchewan'    => 'America/Regina',
        'canada/yukon'           => 'America/Whitehorse',
        'chile/continental'      => 'America/Santiago',
        'chile/easterisland'     => 'Pacific/Easter',
        'cuba'                   => 'America/Havana',
        'egypt'                  => 'Africa/Cairo',
        'eire'                   => 'Europe/Dublin',
        'etc/gmt'                => 'UTC',
        'etc/gmt+0'              => 'UTC',
        'etc/gmt-0'              => 'UTC',
        'etc/gmt0'               => 'UTC',
        'etc/greenwich'          => 'UTC',
        'etc/uct'                => 'UTC',
        'etc/universal'          => 'UTC',
        'etc/utc'                => 'UTC',
        'etc/zulu'               => 'UTC',
        'europe/belfast'         => 'Europe/London',
        'europe/kiev'            => 'Europe/Kyiv',
        'europe/nicosia'         => 'Asia/Nicosia',
        'europe/tiraspol'        => 'Europe/Chisinau',
        'europe/uzhgorod'        => 'Europe/Kyiv',
        'europe/zaporozhye'      => 'Europe/Kyiv',
        'gb'                     => 'Europe/London',
        'gb-eire'                => 'Europe/London',
        'gmt'                    => 'UTC',
        'gmt+0'                  => 'UTC',
        'gmt-0'                  => 'UTC',
        'gmt0'                   => 'UTC',
        'greenwich'              => 'UTC',
        'hongkong'               => 'Asia/Hong_Kong',
        'iceland'                => 'Atlantic/Reykjavik',
        'iran'                   => 'Asia/Tehran',
        'israel'                 => 'Asia/Jerusalem',
        'jamaica'                => 'America/Jamaica',
        'japan'                  => 'Asia/Tokyo',
        'kwajalein'              => 'Pacific/Kwajalein',
        'libya'                  => 'Africa/Tripoli',
        'mexico/bajanorte'       => 'America/Tijuana',
        'mexico/bajasur'         => 'America/Mazatlan',
        'mexico/general'         => 'America/Mexico_City',
        'nz'                     => 'Pacific/Auckland',
        'nz-chat'                => 'Pacific/Chatham',
        'navajo'                 => 'America/Denver',
        'prc'                    => 'Asia/Shanghai',
        'pacific/enderbury'      => 'Pacific/Kanton',
        'pacific/johnston'       => 'Pacific/Honolulu',
        'pacific/ponape'         => 'Pacific/Pohnpei',
        'pacific/samoa'          => 'Pacific/Pago_Pago',
        'pacific/truk'           => 'Pacific/Chuuk',
        'pacific/yap'            => 'Pacific/Chuuk',
        'poland'                 => 'Europe/Warsaw',
        'portugal'               => 'Europe/Lisbon',
        'roc'                    => 'Asia/Taipei',
        'rok'                    => 'Asia/Seoul',
        'singapore'              => 'Asia/Singapore',
        'turkey'                 => 'Europe/Istanbul',
        'uct'                    => 'UTC',
        'us/alaska'              => 'America/Anchorage',
        'us/aleutian'            => 'America/Adak',
        'us/arizona'             => 'America/Phoenix',
        'us/central'             => 'America/Chicago',
        'us/east-indiana'        => 'America/Indiana/Indianapolis',
        'us/eastern'             => 'America/New_York',
        'us/hawaii'              => 'Pacific/Honolulu',
        'us/indiana-starke'      => 'America/Indiana/Knox',
        'us/michigan'            => 'America/Detroit',
        'us/mountain'            => 'America/Denver',
        'us/pacific'             => 'America/Los_Angeles',
        'us/samoa'               => 'Pacific/Pago_Pago',
        'universal'              => 'UTC',
        'w-su'                   => 'Europe/Moscow',
        'zulu'                   => 'UTC',
    ];

    /** @var array<string, string>|null */
    private static ?array $canonicalTimezones = null;

    /**
     * Canonicalize and validate an IANA timezone so deprecated browser aliases
     * (like Asia/Calcutta) never break PHP DateTimeZone on Debian 12+ / Ubuntu 24.04+.
     */
    public static function normalizeTimezone(?string $timezone): string
    {
        $raw = trim((string) $timezone);
        if ($raw === '') {
            return 'UTC';
        }

        $lower = strtolower($raw);
        if (isset(self::LEGACY_TIMEZONE_ALIASES[$lower])) {
            $raw = self::LEGACY_TIMEZONE_ALIASES[$lower];
            $lower = strtolower($raw);
        }

        if (self::$canonicalTimezones === null) {
            self::$canonicalTimezones = [];
            foreach (\DateTimeZone::listIdentifiers() as $identifier) {
                self::$canonicalTimezones[strtolower($identifier)] = $identifier;
            }
        }

        if (isset(self::$canonicalTimezones[$lower])) {
            return self::$canonicalTimezones[$lower];
        }

        return 'UTC';
    }

    /**
     * Extract the installer step tag (e.g. "4/7 panel") from a webhook failure message.
     */
    public static function extractFailedStep(?string $error): ?string
    {
        if (!$error) {
            return null;
        }

        if (preg_match('/^\[(\d+\/\d+\s+[a-z0-9_-]+)\]/i', trim($error), $m)) {
            return trim($m[1]);
        }

        return null;
    }

    public function __construct(
        private CloudflareTunnelService $cloudflare,
        private CloudInitTemplateService $templates,
        private ProxmoxServerRepository $serverRepo,
        private ProxmoxConfigRepository $configRepo,
        private ProxmoxGuestAgentRepository $guestAgentRepo,
    ) {
    }

    public function isAppInstallEnabled(): bool
    {
        try {
            $setting = DB::table('settings')->where('key', 'app_installation_enabled')->first();

            return $setting ? ($setting->value === 'true' || $setting->value === '1') : true;
        } catch (\Throwable) {
            return true;
        }
    }

    /**
     * Extract a raw Cloudflare Tunnel token from either a bare token or any
     * Cloudflare Zero Trust connector command (Linux multi-command, service
     * install, Windows cloudflared.exe, or Docker --token).
     */
    public function extractCloudflareTunnelToken(string $raw): string
    {
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return '';
        }

        if (preg_match('/(?:cloudflared(?:\.exe)?\s+service\s+install\s+|--token(?:=|\s+))["\']?([A-Za-z0-9+\/_=-]{20,})["\']?/i', $trimmed, $matches)) {
            return trim($matches[1]);
        }

        if (preg_match('/(?:^|[\s"\'=:])(eyJ[A-Za-z0-9+\/_=-]{40,})/', $trimmed, $matches)) {
            return trim($matches[1]);
        }

        return (string) preg_replace('/\s+/', '', trim($trimmed, "\"' \t\n\r\0\x0B"));
    }

    /**
     * Expire pending/provisioning/installing deploys untouched for more than 35 minutes.
     */
    public function expireStaleDeploys(?int $serverId = null, ?PterodactylDeploy $deploy = null): void
    {
        $timeoutMsg = 'Installation timed out after 35 minutes without receiving a completion webhook from the VM. Check /var/log/ptero-install.log on your VPS for details.';
        $cutoff = now()->subMinutes(self::STALE_TIMEOUT_MINUTES);

        if ($deploy !== null) {
            if (
                in_array($deploy->status, ['pending', 'provisioning', 'installing'], true)
                && $deploy->updated_at
                && $deploy->updated_at->lt($cutoff)
            ) {
                $updated = PterodactylDeploy::where('id', $deploy->id)
                    ->whereIn('status', ['pending', 'provisioning', 'installing'])
                    ->update([
                        'status' => 'failed',
                        'error'  => $timeoutMsg,
                    ]);

                if ($updated > 0) {
                    $deploy->refresh();
                }
            }

            if ($serverId === null) {
                return;
            }
        }

        $query = PterodactylDeploy::whereIn('status', ['pending', 'provisioning', 'installing'])
            ->where('updated_at', '<', $cutoff);

        if ($serverId !== null) {
            $query->where('server_id', $serverId);
        }

        $query->update([
            'status' => 'failed',
            'error'  => $timeoutMsg,
        ]);
    }

    public function latestVisibleDeploy(Server $server): ?PterodactylDeploy
    {
        $this->expireStaleDeploys(serverId: $server->id);

        return PterodactylDeploy::where('server_id', $server->id)
            ->where('status', '!=', 'removed')
            ->latest('id')
            ->first();
    }

    public function formatDeployResponse(?PterodactylDeploy $deploy): ?array
    {
        if ($deploy === null) {
            return null;
        }

        $config = is_array($deploy->config) ? $deploy->config : [];
        $isManaged = !empty($deploy->cf_tunnel_id) || !empty($deploy->subdomain_slug);
        $hasResumeConfig = !empty($config['panel_fqdn'] ?? $deploy->panel_fqdn)
            && !empty($config['wings_fqdn'] ?? $deploy->wings_fqdn)
            && ($isManaged || !empty($config['cf_tunnel_token']));

        $data = [
            'id'             => $deploy->id,
            'status'         => $deploy->status,
            'panel_fqdn'     => $deploy->panel_fqdn,
            'wings_fqdn'     => $deploy->wings_fqdn,
            'subdomain_slug' => $deploy->subdomain_slug,
            'is_managed'     => $isManaged,
            'error'          => $deploy->error,
            'failed_step'    => $deploy->status === 'failed' ? self::extractFailedStep($deploy->error) : null,
            'can_resume'     => $deploy->status === 'failed' && $hasResumeConfig,
            'created_at'     => $deploy->created_at?->toIso8601String(),
            'updated_at'     => $deploy->updated_at?->toIso8601String(),
        ];

        if ($deploy->status === 'complete' && is_array($deploy->credentials)) {
            $creds = $deploy->credentials;
            $data['credentials'] = [
                'panel_url'      => $creds['panel_url'] ?? ($deploy->panel_fqdn ? 'https://' . $deploy->panel_fqdn : null),
                'admin_email'    => $creds['admin_email'] ?? null,
                'admin_password' => $creds['admin_password'] ?? null,
                'node_id'        => $creds['node_id'] ?? $deploy->ptero_node_id,
                'node_status'    => $creds['node_status'] ?? 'ready',
            ];
        }

        return $data;
    }

    public function buildUserDefaults(User $user, Server $server): array
    {
        $defaultUsername = preg_replace('/[^a-zA-Z0-9]/', '', (string) ($user->name ?? 'admin')) ?: 'admin';

        $latest = PterodactylDeploy::where('server_id', $server->id)
            ->where('status', '!=', 'removed')
            ->latest('id')
            ->first();

        $subdomainSlug = (string) ($latest?->subdomain_slug ?? '');
        if ($subdomainSlug === '') {
            $candidate = Str::slug((string) ($server->name ?? ''));
            $candidate = trim(substr($candidate, 0, 30), '-');
            if (preg_match('/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$/', $candidate) && !str_contains($candidate, '--')) {
                $subdomainSlug = $candidate;
            }
        }

        return [
            'admin_email'     => (string) ($user->email ?? ''),
            'admin_username'  => substr($defaultUsername, 0, 24),
            'admin_firstname' => (string) ($user->name ?: 'Admin'),
            'admin_lastname'  => 'User',
            'subdomain_slug'  => $subdomainSlug,
        ];
    }

    /**
     * Inspect Proxmox VM state, guest-agent configuration, QGA responsiveness,
     * OS compatibility, and existing service/port conflicts.
     */
    public function preflight(Server $server): array
    {
        $vmState = 'unknown';
        try {
            $stateData = $this->serverRepo->setServer($server)->getState();
            if ($stateData->state === State::RUNNING) {
                $vmState = 'running';
            } elseif ($stateData->state === State::STOPPED) {
                $vmState = 'stopped';
            }
        } catch (\Throwable $e) {
            Log::warning("PterodactylInstallService::preflight getState failed for Server #{$server->id}: {$e->getMessage()}");
        }

        $proxmoxAgentEnabled = false;
        try {
            $config = $this->configRepo->setServer($server)->getConfig();
            $proxmoxAgentEnabled = $this->isProxmoxAgentEnabled($config);
        } catch (\Throwable $e) {
            Log::warning("PterodactylInstallService::preflight getConfig failed for Server #{$server->id}: {$e->getMessage()}");
        }

        $result = [
            'vm_state'              => $vmState,
            'proxmox_agent_enabled' => $proxmoxAgentEnabled,
            'qga_responsive'        => false,
            'os_supported'          => null,
            'os_id'                 => null,
            'os_codename'           => null,
            'os_pretty_name'        => null,
            'can_install'           => false,
            'will_auto_start'       => false,
            'blocking_reason'       => null,
            'has_conflicts'         => false,
            'conflicts'             => [],
        ];

        if ($vmState === 'unknown') {
            $result['blocking_reason'] = 'Could not determine VPS power state from the Proxmox hypervisor. Please try again shortly.';

            return $result;
        }

        if ($vmState === 'stopped') {
            $result['will_auto_start'] = true;
            $result['can_install'] = true;

            return $result;
        }

        // VM is running — verify QGA responsiveness
        $qgaResponsive = $this->guestAgentRepo->setServer($server)->ping();
        $result['qga_responsive'] = $qgaResponsive;

        if (!$qgaResponsive) {
            $result['blocking_reason'] = $proxmoxAgentEnabled
                ? 'QEMU Guest Agent is not responding inside your VPS OS. Connect via console or SSH and run: apt update && apt install -y qemu-guest-agent && systemctl enable --now qemu-guest-agent'
                : 'QEMU Guest Agent is disabled in Proxmox VM hardware settings. Stop your VPS and start it again (or start the installer while stopped so Vertex Panel can enable it automatically before boot).';

            return $result;
        }

        // Run a single fast read-only shell probe via QGA
        try {
            $probeOutput = $this->guestAgentRepo->setServer($server)->execAndWait($this->buildPreflightProbeCommand(), 12);
        } catch (\Throwable $e) {
            Log::warning("PterodactylInstallService::preflight probe failed for Server #{$server->id}: {$e->getMessage()}");
            $result['blocking_reason'] = 'Failed to probe guest OS and running services via QEMU Guest Agent. Please try again.';

            return $result;
        }

        $stdout = (string) ($probeOutput['out-data'] ?? '');
        if ($stdout === '' || !str_contains($stdout, '===OS_RELEASE===')) {
            $result['os_supported'] = false;
            $result['blocking_reason'] = 'Unable to inspect guest OS via QEMU Guest Agent (probe returned no output). Please try again.';

            return $result;
        }

        $sections = $this->parseProbeSections($stdout);

        $osInfo = $this->evaluateOsSupport($sections['OS_RELEASE'] ?? '');
        $result['os_id'] = $osInfo['os_id'];
        $result['os_codename'] = $osInfo['os_codename'];
        $result['os_pretty_name'] = $osInfo['os_pretty_name'];
        $result['os_supported'] = $osInfo['supported'];

        $conflicts = $this->detectConflicts($sections);
        $result['conflicts'] = $conflicts;
        $result['has_conflicts'] = count($conflicts) > 0;

        if (!$osInfo['supported']) {
            $label = $osInfo['os_pretty_name'] ?: ($osInfo['os_id'] ?: 'Unknown OS');
            $result['can_install'] = false;
            $result['blocking_reason'] = "Unsupported OS ({$label}). Pterodactyl auto-installer requires Ubuntu 22.04+ or Debian 11+.";

            return $result;
        }

        $result['can_install'] = true;

        return $result;
    }

    /**
     * Clean up Cloudflare Tunnel & DNS resources for all deploys on a server
     * (optionally excluding one deploy ID) and update their status.
     */
    public function cleanupServerDeploys(
        Server $server,
        string $newStatus = 'removed',
        ?string $reason = null,
        ?int $exceptDeployId = null,
    ): void {
        $query = PterodactylDeploy::where('server_id', $server->id);

        if ($exceptDeployId !== null) {
            $query->where('id', '!=', $exceptDeployId);
        }

        $deploys = $query->get();

        foreach ($deploys as $deploy) {
            try {
                $this->cloudflare->cleanup($deploy);
            } catch (\Throwable $e) {
                Log::warning("PterodactylInstallService: Cloudflare cleanup failed for deploy #{$deploy->id} (Server #{$server->id}): {$e->getMessage()}");
            }

            if ($deploy->status !== 'removed') {
                $updates = ['status' => $newStatus];
                if ($reason !== null) {
                    $updates['error'] = $reason;
                }
                $deploy->update($updates);
            }
        }
    }

    /**
     * Build the encrypted install configuration for an existing VPS server.
     */
    public function buildInstallConfig(Server $server, User $user, array $input, ?array $provisionedCf): array
    {
        $server->loadMissing('node.location');

        $locCode = $server->node?->location?->short_code
            ? strtoupper((string) $server->node->location->short_code)
            : 'AUTO';
        $locationShort = strtoupper((string) preg_replace('/[^a-zA-Z0-9]/', '', $locCode)) ?: 'AUTO';

        // Server::memory and Server::disk use MebibytesToAndFromBytes (get returns bytes, DB stores MiB)
        $memoryBytes = (int) ($server->memory ?? 0);
        $diskBytes = (int) ($server->disk ?? 0);
        $memoryMiB = $memoryBytes > 0 ? (int) floor($memoryBytes / 1048576) : 4096;
        $diskMiB = $diskBytes > 0 ? (int) floor($diskBytes / 1048576) : 51200;

        $nodeMemory = max(512, (int) round($memoryMiB * 0.8));
        $nodeDisk = max(5120, (int) round($diskMiB * 0.8));

        $defaults = $this->buildUserDefaults($user, $server);

        $panelFqdn = $provisionedCf['panel_fqdn'] ?? ($input['panel_fqdn'] ?? '');
        $wingsFqdn = $provisionedCf['wings_fqdn'] ?? ($input['wings_fqdn'] ?? '');
        $cfToken = $provisionedCf['cf_tunnel_token'] ?? ($input['cf_tunnel_token'] ?? '');

        return [
            'panel_fqdn'       => $panelFqdn,
            'wings_fqdn'       => $wingsFqdn,
            'cf_tunnel_token'  => $cfToken,
            'admin_email'      => !empty($input['admin_email']) ? (string) $input['admin_email'] : $defaults['admin_email'],
            'admin_username'   => !empty($input['admin_username']) ? (string) $input['admin_username'] : $defaults['admin_username'],
            'admin_firstname'  => !empty($input['admin_firstname']) ? (string) $input['admin_firstname'] : $defaults['admin_firstname'],
            'admin_lastname'   => !empty($input['admin_lastname']) ? (string) $input['admin_lastname'] : $defaults['admin_lastname'],
            'admin_password'   => PasswordHelper::generate(),
            'db_password'      => PasswordHelper::generate(),
            'db_root_password' => PasswordHelper::generate(),
            'timezone'         => self::normalizeTimezone($input['timezone'] ?? 'UTC'),
            'node_name'        => 'vertex-node-' . $server->id,
            'node_memory'      => $nodeMemory,
            'node_disk'        => $nodeDisk,
            'location_short'   => $locationShort,
            'force_overwrite'  => !empty($input['force_overwrite']),
            'resume_mode'      => !empty($input['resume_mode']),
        ];
    }

    /**
     * Validate, provision Cloudflare resources if managed, persist the PterodactylDeploy,
     * and dispatch InstallPterodactylOnServerJob for an already-installed VPS.
     *
     * @throws HttpException
     */
    public function startInstallForExistingServer(Server $server, User $user, array $validated): PterodactylDeploy
    {
        if (!$this->isAppInstallEnabled()) {
            throw new HttpException(403, 'Application auto-installation is currently disabled by the administrator.');
        }

        $lock = Cache::lock("ptero_server_install_{$server->id}", 20);
        if (!$lock->get()) {
            throw new HttpException(429, 'A Pterodactyl installation is already being processed for this server. Please wait a few seconds before trying again.');
        }

        $provisionedCf = null;

        try {
            $this->expireStaleDeploys(serverId: $server->id);

            $hasActiveDeploy = PterodactylDeploy::where('server_id', $server->id)
                ->whereIn('status', ['pending', 'provisioning', 'installing'])
                ->exists();

            if ($hasActiveDeploy) {
                throw new HttpException(409, 'A Pterodactyl installation is already in progress on this server.');
            }

            $hasCompleteDeploy = PterodactylDeploy::where('server_id', $server->id)
                ->where('status', 'complete')
                ->exists();

            if ($hasCompleteDeploy && empty($validated['confirm_reinstall'])) {
                throw new HttpException(422, 'Pterodactyl is already installed on this server. Confirm re-installation (confirm_reinstall) to reconfigure or overwrite.');
            }

            $preflight = $this->preflight($server);
            if (!$preflight['can_install']) {
                throw new HttpException(422, $preflight['blocking_reason'] ?: 'This VPS failed pre-flight checks and cannot install Pterodactyl right now.');
            }

            $forceOverwrite = !empty($validated['force_overwrite']);
            if ($preflight['has_conflicts'] && !$forceOverwrite) {
                throw new HttpException(422, 'Conflicting services or existing files were detected on this VPS. Confirm overwrite (force_overwrite) to stop conflicting services and proceed.');
            }

            $domainMode = (string) ($validated['domain_mode']
                ?? (!empty($validated['cf_tunnel_token']) ? 'custom' : 'managed'));

            $managedSlug = null;
            $panelFqdn = '';
            $wingsFqdn = '';
            $cfTokenForPrecheck = '';

            if ($domainMode === 'managed') {
                if (!$this->cloudflare->isConfigured()) {
                    throw new HttpException(422, 'Managed Vertex subdomains are not configured. Please use your own Cloudflare Tunnel.');
                }

                $rawSlug = (string) ($validated['subdomain'] ?? $validated['ptero_subdomain'] ?? '');
                $isAdmin = (bool) ($server->user?->root_admin ?? false);
                $availability = $this->cloudflare->validateAndCheckAvailability($rawSlug, $server->id, $isAdmin);
                if (!$availability['available']) {
                    throw new HttpException(422, $availability['reason'] ?? 'Selected subdomain is unavailable.');
                }

                $managedSlug = $availability['slug'];
                $panelFqdn = (string) $availability['panel_fqdn'];
                $wingsFqdn = (string) $availability['wings_fqdn'];
                $cfTokenForPrecheck = 'managed-placeholder-token';
            } elseif ($domainMode === 'custom') {
                $cleanToken = $this->extractCloudflareTunnelToken((string) ($validated['cf_tunnel_token'] ?? ''));
                $panelFqdn = rtrim((string) preg_replace('#^https?://#i', '', trim((string) ($validated['panel_fqdn'] ?? ''))), '/');
                $wingsFqdn = rtrim((string) preg_replace('#^https?://#i', '', trim((string) ($validated['wings_fqdn'] ?? ''))), '/');

                if ($cleanToken === '') {
                    throw new HttpException(422, "Field 'cf_tunnel_token' is required for custom-domain Pterodactyl installation.");
                }
                if ($panelFqdn === '' || !preg_match('/^[a-zA-Z0-9.\-]+$/', $panelFqdn)) {
                    throw new HttpException(422, "Field 'panel_fqdn' must be a valid hostname.");
                }
                if ($wingsFqdn === '' || !preg_match('/^[a-zA-Z0-9.\-]+$/', $wingsFqdn)) {
                    throw new HttpException(422, "Field 'wings_fqdn' must be a valid hostname.");
                }

                $cfTokenForPrecheck = $cleanToken;
            } else {
                throw new HttpException(422, 'Invalid domain_mode. Expected "managed" or "custom".');
            }

            $deploySecret = bin2hex(random_bytes(32));

            $config = $this->buildInstallConfig($server, $user, array_merge($validated, [
                'panel_fqdn'      => $panelFqdn,
                'wings_fqdn'      => $wingsFqdn,
                'cf_tunnel_token' => $cfTokenForPrecheck,
                'force_overwrite' => $forceOverwrite,
            ]), null);

            // Pre-validate rendering pterodactyl-install.sh BEFORE provisioning Cloudflare resources
            try {
                $this->renderInstallScript($server, $config, 0, $deploySecret);
            } catch (\Throwable $e) {
                throw new HttpException(422, 'Pterodactyl install template validation failed: ' . $e->getMessage());
            }

            if ($domainMode === 'managed' && $managedSlug !== null) {
                // If this server already owns DNS/tunnel records for the exact same managed subdomain,
                // clean up those Cloudflare records first so Cloudflare does not reject duplicate CNAMEs.
                $sameSlugDeploys = PterodactylDeploy::where('server_id', $server->id)
                    ->where(function ($q) use ($managedSlug, $panelFqdn, $wingsFqdn) {
                        $q->where('subdomain_slug', $managedSlug)
                            ->orWhere('panel_fqdn', $panelFqdn)
                            ->orWhere('wings_fqdn', $wingsFqdn);
                    })
                    ->where(function ($q) {
                        $q->whereNotNull('cf_tunnel_id')
                            ->orWhereNotNull('cf_panel_record_id')
                            ->orWhereNotNull('cf_wings_record_id');
                    })
                    ->get();

                foreach ($sameSlugDeploys as $oldSameSlug) {
                    try {
                        $this->cloudflare->cleanup($oldSameSlug);
                    } catch (\Throwable $e) {
                        Log::warning("PterodactylInstallService: Pre-reprovision Cloudflare cleanup failed for deploy #{$oldSameSlug->id}: {$e->getMessage()}");
                    }
                }

                try {
                    $provisionedCf = $this->cloudflare->provision($managedSlug);
                    $config['cf_tunnel_token'] = $provisionedCf['cf_tunnel_token'];
                } catch (\Throwable $e) {
                    throw new HttpException(502, 'Failed to provision Cloudflare Tunnel & DNS: ' . $e->getMessage());
                }
            }

            $deploy = PterodactylDeploy::create([
                'user_id'            => $user->id,
                'server_id'          => $server->id,
                'vmid'               => $server->vmid,
                'status'             => 'pending',
                'deploy_secret'      => $deploySecret,
                'panel_fqdn'         => $panelFqdn,
                'wings_fqdn'         => $wingsFqdn,
                'subdomain_slug'     => $provisionedCf['slug'] ?? null,
                'cf_tunnel_id'       => $provisionedCf['cf_tunnel_id'] ?? null,
                'cf_panel_record_id' => $provisionedCf['cf_panel_record_id'] ?? null,
                'cf_wings_record_id' => $provisionedCf['cf_wings_record_id'] ?? null,
                'config'             => $config,
            ]);

            // Clean up any previous deploys on this server now that the new deploy is persisted
            $this->cleanupServerDeploys(
                $server,
                'removed',
                'Replaced by a newer Pterodactyl installation.',
                $deploy->id,
            );

            // Immediately sever any running Coterm, noVNC, xTerm.js, tmate, or guest TTY sessions
            app(\Convoy\Services\Apps\AppInstallTerminalLockService::class)->terminateActiveSessions($server);

            InstallPterodactylOnServerJob::dispatch(
                $server->id,
                $deploy->id,
                (bool) $preflight['will_auto_start'],
            );

            return $deploy;
        } catch (\Throwable $e) {
            if ($provisionedCf !== null && empty($deploy)) {
                $this->cloudflare->deleteResources(
                    $provisionedCf['cf_tunnel_id'] ?? null,
                    $provisionedCf['cf_panel_record_id'] ?? null,
                    $provisionedCf['cf_wings_record_id'] ?? null,
                );
            }

            throw $e;
        } finally {
            $lock->release();
        }
    }

    /**
     * Resume the latest failed Pterodactyl deployment in-place without forcing
     * the user to re-enter tunnel tokens/domains or clear conflict warnings from
     * the half-completed install. Already-completed steps are verified and skipped
     * inside pterodactyl-install.sh when RESUME_MODE=1.
     *
     * @throws HttpException
     */
    public function resumeFailedInstall(Server $server, User $user, ?string $timezone = null): PterodactylDeploy
    {
        if (!$this->isAppInstallEnabled()) {
            throw new HttpException(403, 'Application auto-installation is currently disabled by the administrator.');
        }

        $lock = Cache::lock("ptero_server_install_{$server->id}", 20);
        if (!$lock->get()) {
            throw new HttpException(429, 'A Pterodactyl installation is already being processed for this server. Please wait a few seconds before trying again.');
        }

        $reprovisionedCf = null;

        try {
            $this->expireStaleDeploys(serverId: $server->id);

            $hasActiveDeploy = PterodactylDeploy::where('server_id', $server->id)
                ->whereIn('status', ['pending', 'provisioning', 'installing'])
                ->exists();

            if ($hasActiveDeploy) {
                throw new HttpException(409, 'A Pterodactyl installation is already in progress on this server.');
            }

            $deploy = PterodactylDeploy::where('server_id', $server->id)
                ->where('status', '!=', 'removed')
                ->latest('id')
                ->first();

            if (!$deploy || $deploy->status !== 'failed') {
                throw new HttpException(422, 'There is no failed Pterodactyl installation available to continue on this server.');
            }

            $config = is_array($deploy->config) ? $deploy->config : [];
            $isManaged = !empty($deploy->subdomain_slug);
            $panelFqdn = (string) ($config['panel_fqdn'] ?? $deploy->panel_fqdn ?? '');
            $wingsFqdn = (string) ($config['wings_fqdn'] ?? $deploy->wings_fqdn ?? '');
            $cfToken = (string) ($config['cf_tunnel_token'] ?? '');

            if ($panelFqdn === '' || $wingsFqdn === '' || (!$isManaged && $cfToken === '')) {
                throw new HttpException(422, 'Saved configuration for this failed deploy is incomplete. Please use Edit Settings & Retry instead.');
            }

            // Check VM power state, QGA responsiveness, and OS support without failing on
            // conflicts caused by the previous half-finished installation.
            $preflight = $this->preflight($server);
            if (!$preflight['can_install']) {
                throw new HttpException(422, $preflight['blocking_reason'] ?: 'This VPS failed pre-flight checks and cannot resume Pterodactyl right now.');
            }

            $defaults = $this->buildUserDefaults($user, $server);
            $resolvedTimezone = self::normalizeTimezone(
                ($timezone !== null && trim($timezone) !== '') ? $timezone : ($config['timezone'] ?? 'UTC')
            );

            $updatedConfig = array_merge($config, [
                'panel_fqdn'       => $panelFqdn,
                'wings_fqdn'       => $wingsFqdn,
                'admin_email'      => !empty($config['admin_email']) ? (string) $config['admin_email'] : $defaults['admin_email'],
                'admin_username'   => !empty($config['admin_username']) ? (string) $config['admin_username'] : $defaults['admin_username'],
                'admin_firstname'  => !empty($config['admin_firstname']) ? (string) $config['admin_firstname'] : $defaults['admin_firstname'],
                'admin_lastname'   => !empty($config['admin_lastname']) ? (string) $config['admin_lastname'] : $defaults['admin_lastname'],
                'admin_password'   => !empty($config['admin_password']) ? (string) $config['admin_password'] : PasswordHelper::generate(),
                'db_password'      => !empty($config['db_password']) ? (string) $config['db_password'] : PasswordHelper::generate(),
                'db_root_password' => !empty($config['db_root_password']) ? (string) $config['db_root_password'] : PasswordHelper::generate(),
                'timezone'         => $resolvedTimezone,
                'node_name'        => !empty($config['node_name']) ? (string) $config['node_name'] : ('vertex-node-' . $server->id),
                'force_overwrite'  => true,
                'resume_mode'      => true,
            ]);

            $cfUpdates = [];
            if ($isManaged && (empty($deploy->cf_tunnel_id) || $cfToken === '')) {
                if (!$this->cloudflare->isConfigured()) {
                    throw new HttpException(422, 'Managed Vertex subdomains are not configured. Please use Edit Settings & Retry with your own Cloudflare Tunnel.');
                }

                $isAdmin = (bool) ($server->user?->root_admin ?? false);
                $availability = $this->cloudflare->validateAndCheckAvailability((string) $deploy->subdomain_slug, $server->id, $isAdmin);
                if (!$availability['available']) {
                    throw new HttpException(422, $availability['reason'] ?? 'Previously selected subdomain is no longer available. Please use Edit Settings & Retry.');
                }

                try {
                    $reprovisionedCf = $this->cloudflare->provision($availability['slug']);
                    $updatedConfig['cf_tunnel_token'] = $reprovisionedCf['cf_tunnel_token'];
                    $updatedConfig['panel_fqdn'] = $reprovisionedCf['panel_fqdn'];
                    $updatedConfig['wings_fqdn'] = $reprovisionedCf['wings_fqdn'];
                    $cfUpdates = [
                        'panel_fqdn'         => $reprovisionedCf['panel_fqdn'],
                        'wings_fqdn'         => $reprovisionedCf['wings_fqdn'],
                        'subdomain_slug'     => $reprovisionedCf['slug'],
                        'cf_tunnel_id'       => $reprovisionedCf['cf_tunnel_id'],
                        'cf_panel_record_id' => $reprovisionedCf['cf_panel_record_id'],
                        'cf_wings_record_id' => $reprovisionedCf['cf_wings_record_id'],
                    ];
                } catch (\Throwable $e) {
                    throw new HttpException(502, 'Failed to re-provision Cloudflare Tunnel & DNS: ' . $e->getMessage());
                }
            }

            // Pre-validate script rendering before transitioning status
            try {
                $this->renderInstallScript($server, $updatedConfig, $deploy->id, $deploy->deploy_secret);
            } catch (\Throwable $e) {
                throw new HttpException(422, 'Pterodactyl install template validation failed: ' . $e->getMessage());
            }

            $deploy->update(array_merge($cfUpdates, [
                'status' => 'pending',
                'error'  => null,
                'vmid'   => $server->vmid,
                'config' => $updatedConfig,
            ]));

            // Immediately sever any running Coterm, noVNC, xTerm.js, tmate, or guest TTY sessions
            app(\Convoy\Services\Apps\AppInstallTerminalLockService::class)->terminateActiveSessions($server);

            InstallPterodactylOnServerJob::dispatch(
                $server->id,
                $deploy->id,
                (bool) $preflight['will_auto_start'],
            );

            return $deploy->fresh();
        } catch (\Throwable $e) {
            if ($reprovisionedCf !== null && isset($deploy) && $deploy->status === 'failed') {
                $this->cloudflare->deleteResources(
                    $reprovisionedCf['cf_tunnel_id'] ?? null,
                    $reprovisionedCf['cf_panel_record_id'] ?? null,
                    $reprovisionedCf['cf_wings_record_id'] ?? null,
                );
            }

            throw $e;
        } finally {
            $lock->release();
        }
    }

    /**
     * Render storage/app/templates/pterodactyl-install.sh for a given config & deploy metadata.
     */
    public function renderInstallScript(Server $server, array $config, int $deployId, string $deploySecret): string
    {
        return $this->templates->render('pterodactyl-install.sh', [
            'PANEL_FQDN'       => $config['panel_fqdn'] ?? '',
            'WINGS_FQDN'       => $config['wings_fqdn'] ?? '',
            'CF_TUNNEL_TOKEN'  => $config['cf_tunnel_token'] ?? '',
            'ADMIN_EMAIL'      => $config['admin_email'] ?? '',
            'ADMIN_USERNAME'   => $config['admin_username'] ?? '',
            'ADMIN_FIRSTNAME'  => $config['admin_firstname'] ?? '',
            'ADMIN_LASTNAME'   => $config['admin_lastname'] ?? '',
            'ADMIN_PASSWORD'   => $config['admin_password'] ?? '',
            'DB_PASSWORD'      => $config['db_password'] ?? '',
            'DB_ROOT_PASSWORD' => $config['db_root_password'] ?? '',
            'TIMEZONE'         => self::normalizeTimezone($config['timezone'] ?? 'UTC'),
            'NODE_NAME'        => $config['node_name'] ?? ('vertex-node-' . $server->id),
            'NODE_MEMORY'      => (string) ($config['node_memory'] ?? 4096),
            'NODE_DISK'        => (string) ($config['node_disk'] ?? 51200),
            'LOCATION_SHORT'   => $config['location_short'] ?? 'AUTO',
            'DEPLOY_ID'        => (string) $deployId,
            'DEPLOY_SECRET'    => $deploySecret,
            'WEBHOOK_URL'      => rtrim((string) config('app.url'), '/') . '/api/deploy/pterodactyl/webhook',
            'FORCE_OVERWRITE'  => !empty($config['force_overwrite']) ? '1' : '0',
            'RESUME_MODE'      => !empty($config['resume_mode']) ? '1' : '0',
        ]);
    }

    /**
     * Determine whether Proxmox VM config has the QEMU Guest Agent enabled.
     */
    public function isProxmoxAgentEnabled(array $config): bool
    {
        $rawAgent = null;

        if (array_key_exists('agent', $config)) {
            $rawAgent = $config['agent'];
        } else {
            foreach ($config as $entry) {
                if (is_array($entry) && ($entry['key'] ?? null) === 'agent') {
                    $rawAgent = $entry['value'] ?? null;
                    break;
                }
            }
        }

        if ($rawAgent === null) {
            return false;
        }

        if (is_bool($rawAgent)) {
            return $rawAgent;
        }

        if (is_int($rawAgent)) {
            return $rawAgent === 1;
        }

        $val = strtolower(trim((string) $rawAgent));
        if ($val === '') {
            return false;
        }

        if (preg_match('/(?:^|,)\s*enabled\s*=\s*(1|0|true|false)\b/', $val, $m)) {
            return in_array($m[1], ['1', 'true'], true);
        }

        return (bool) preg_match('/^(1|true|yes)(?:,|$)/', $val);
    }

    /**
     * Parse /etc/os-release content and verify Ubuntu 22.04+ or Debian 11+ support.
     *
     * @return array{supported: bool, os_id: ?string, os_codename: ?string, os_pretty_name: ?string, version_id: ?string}
     */
    public function evaluateOsSupport(string $osReleaseContent): array
    {
        $kv = [];
        foreach (preg_split('/\r?\n/', $osReleaseContent) ?: [] as $line) {
            $line = trim($line);
            if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) {
                continue;
            }
            [$k, $v] = explode('=', $line, 2);
            $k = trim($k);
            $v = trim($v);
            if (
                (str_starts_with($v, '"') && str_ends_with($v, '"'))
                || (str_starts_with($v, "'") && str_ends_with($v, "'"))
            ) {
                $v = substr($v, 1, -1);
            }
            $kv[$k] = $v;
        }

        $osId = isset($kv['ID']) && $kv['ID'] !== '' ? strtolower($kv['ID']) : null;
        $versionId = isset($kv['VERSION_ID']) && $kv['VERSION_ID'] !== '' ? $kv['VERSION_ID'] : null;
        $codename = isset($kv['VERSION_CODENAME']) && $kv['VERSION_CODENAME'] !== ''
            ? strtolower($kv['VERSION_CODENAME'])
            : (isset($kv['UBUNTU_CODENAME']) && $kv['UBUNTU_CODENAME'] !== '' ? strtolower($kv['UBUNTU_CODENAME']) : null);
        $prettyName = isset($kv['PRETTY_NAME']) && $kv['PRETTY_NAME'] !== '' ? $kv['PRETTY_NAME'] : null;

        $supported = false;

        if ($osId === 'ubuntu') {
            $notEolCodename = $codename === null || !in_array($codename, self::EOL_UBUNTU_CODENAMES, true);
            $versionOk = $versionId === null || version_compare($versionId, '22.04', '>=');
            $supported = $notEolCodename && $versionOk;
        } elseif ($osId === 'debian') {
            $notEolCodename = $codename === null || !in_array($codename, self::EOL_DEBIAN_CODENAMES, true);
            $versionOk = $versionId === null || version_compare($versionId, '11', '>=');
            $supported = $notEolCodename && $versionOk;
        }

        return [
            'supported'      => $supported,
            'os_id'          => $osId,
            'os_codename'    => $codename,
            'os_pretty_name' => $prettyName,
            'version_id'     => $versionId,
        ];
    }

    private function buildPreflightProbeCommand(): string
    {
        return implode("\n", [
            'echo "===OS_RELEASE==="',
            'cat /etc/os-release 2>/dev/null || true',
            'echo "===PORTS==="',
            '(ss -tlnp 2>/dev/null || netstat -tlnp 2>/dev/null || true)',
            'echo "===CONFLICT_SVCS==="',
            'for svc in apache2 httpd caddy lighttpd; do systemctl is-active --quiet "$svc" 2>/dev/null && echo "$svc"; done',
            'echo "===NGINX_SITES==="',
            'if [ -d /etc/nginx/sites-enabled ]; then for f in /etc/nginx/sites-enabled/*; do [ -e "$f" ] || [ -L "$f" ] || continue; bn=$(basename "$f"); [ "$bn" != "pterodactyl.conf" ] && [ "$bn" != "default" ] && echo "$bn"; done; fi',
            'echo "===PTERO_EXISTS==="',
            '[ -f /var/www/pterodactyl/artisan ] && echo "panel"',
            '[ -x /usr/local/bin/wings ] && echo "wings"',
            'echo "===CLOUDFLARED==="',
            'systemctl is-active --quiet cloudflared 2>/dev/null && echo "active" || true',
            'echo "===MARIADB==="',
            'MYSQL_BIN=$(command -v mariadb || command -v mysql || true)',
            'if [ -n "$MYSQL_BIN" ] && (systemctl is-active --quiet mariadb 2>/dev/null || systemctl is-active --quiet mysql 2>/dev/null); then',
            '  if "$MYSQL_BIN" -u root -e "SELECT 1;" >/dev/null 2>&1; then echo "root_ok"',
            '  elif [ -f /etc/mysql/debian.cnf ] && "$MYSQL_BIN" --defaults-file=/etc/mysql/debian.cnf -e "SELECT 1;" >/dev/null 2>&1; then echo "debian_cnf_ok"',
            '  else echo "auth_blocked"; fi',
            'else echo "not_running"; fi',
        ]);
    }

    /**
     * @return array<string, string>
     */
    private function parseProbeSections(string $stdout): array
    {
        $sections = [];
        $current = null;
        $buffer = [];

        foreach (preg_split('/\r?\n/', $stdout) ?: [] as $line) {
            if (preg_match('/^===([A-Z0-9_]+)===$/', trim($line), $m)) {
                if ($current !== null) {
                    $sections[$current] = trim(implode("\n", $buffer));
                }
                $current = $m[1];
                $buffer = [];
            } elseif ($current !== null) {
                $buffer[] = $line;
            }
        }

        if ($current !== null) {
            $sections[$current] = trim(implode("\n", $buffer));
        }

        return $sections;
    }

    /**
     * @param array<string, string> $sections
     * @return list<array{code: string, severity: string, title: string, detail: string}>
     */
    private function detectConflicts(array $sections): array
    {
        $conflicts = [];

        $portsOut = $sections['PORTS'] ?? '';
        $conflictSvcs = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $sections['CONFLICT_SVCS'] ?? '') ?: [])));
        $nginxSites = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $sections['NGINX_SITES'] ?? '') ?: [])));
        $pteroItems = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $sections['PTERO_EXISTS'] ?? '') ?: [])));
        $cloudflaredOut = trim($sections['CLOUDFLARED'] ?? '');
        $mariadbOut = trim($sections['MARIADB'] ?? '');

        if ($portsOut !== '' && preg_match('/(?:[\d.*\]]:)80(?:\s|$)/m', $portsOut)) {
            $conflicts[] = [
                'code'     => 'port_80_in_use',
                'severity' => 'warning',
                'title'    => 'Port 80 is already in use',
                'detail'   => 'Another service is listening on TCP port 80. Pterodactyl Panel requires Nginx to bind port 80.',
            ];
        }

        if ($portsOut !== '' && preg_match('/(?:[\d.*\]]:)8080(?:\s|$)/m', $portsOut)) {
            $conflicts[] = [
                'code'     => 'port_8080_in_use',
                'severity' => 'warning',
                'title'    => 'Port 8080 is already in use',
                'detail'   => 'Another service is listening on TCP port 8080. Pterodactyl Wings listens on port 8080 behind the tunnel.',
            ];
        }

        if (!empty($conflictSvcs)) {
            $conflicts[] = [
                'code'     => 'conflicting_web_server',
                'severity' => 'error',
                'title'    => 'Conflicting web server detected',
                'detail'   => 'Active service(s): ' . implode(', ', $conflictSvcs) . '. Enabling overwrite will stop and disable them so Nginx can serve Pterodactyl.',
            ];
        }

        if (!empty($nginxSites)) {
            $conflicts[] = [
                'code'     => 'nginx_sites_existing',
                'severity' => 'warning',
                'title'    => 'Existing Nginx sites enabled',
                'detail'   => 'Found enabled site(s): ' . implode(', ', $nginxSites) . '. Enabling overwrite will move them to /etc/nginx/sites-disabled-by-vertex/.',
            ];
        }

        if (!empty($pteroItems)) {
            $labels = [];
            if (in_array('panel', $pteroItems, true)) {
                $labels[] = 'Pterodactyl Panel';
            }
            if (in_array('wings', $pteroItems, true)) {
                $labels[] = 'Wings daemon';
            }
            $conflicts[] = [
                'code'     => 'pterodactyl_existing',
                'severity' => 'warning',
                'title'    => 'Existing Pterodactyl installation detected',
                'detail'   => 'Detected ' . implode(' and ', $labels) . ' on this VPS. Continuing will reconfigure Panel/Wings and reset the admin password.',
            ];
        }

        if ($cloudflaredOut === 'active') {
            $conflicts[] = [
                'code'     => 'cloudflared_active',
                'severity' => 'warning',
                'title'    => 'Active Cloudflare Tunnel service detected',
                'detail'   => 'An existing cloudflared service is running and will be replaced with the new tunnel configuration.',
            ];
        }

        if ($mariadbOut === 'auth_blocked') {
            $conflicts[] = [
                'code'     => 'mariadb_root_auth',
                'severity' => 'error',
                'title'    => 'MariaDB root access is password-protected',
                'detail'   => 'Neither unix_socket root login nor /etc/mysql/debian.cnf succeeded. Restore root socket authentication if database setup fails.',
            ];
        }

        return $conflicts;
    }
}
