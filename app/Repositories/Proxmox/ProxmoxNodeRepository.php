<?php

namespace Convoy\Repositories\Proxmox;

use Convoy\Models\Node;
use Convoy\Exceptions\Repository\Proxmox\ProxmoxConnectionException;
use Convoy\Services\Backups\BackupUploadDiagnosticService;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use phpseclib3\Crypt\PublicKeyLoader;
use phpseclib3\Net\SFTP;
use phpseclib3\Net\SSH2;
use Webmozart\Assert\Assert;

/**
 * Node-level Proxmox repository — operates on the node itself, not on a specific VM.
 * Handles snippet uploads, node-level storage management, etc.
 */
class ProxmoxNodeRepository
{
    protected Node $node;

    public function __construct(private Application $app)
    {
    }

    public function setNode(Node $node): static
    {
        $this->node = $node;

        return $this;
    }

    /**
     * Returns a pre-configured HTTP client for JSON requests to the Proxmox API.
     */
    protected function getHttpClient(array $headers = [], array $options = []): \Illuminate\Http\Client\PendingRequest
    {
        Assert::isInstanceOf($this->node, Node::class);

        return Http::withOptions(array_merge([
            'verify'          => $this->node->verify_tls,
            'base_uri'        => "https://{$this->node->fqdn}:{$this->node->port}/",
            'timeout'         => config('convoy.guzzle.timeout'),
            'connect_timeout' => config('convoy.guzzle.connect_timeout'),
            'headers'         => array_merge([
                'Authorization' => "PVEAPIToken={$this->node->token_id}={$this->node->secret}",
                'Accept'        => 'application/json',
            ], $headers),
        ], $options))->throw(function (Response $response, RequestException $exception) {
            throw new ProxmoxConnectionException($response, $exception);
        });
    }

    /**
     * Uploads a cloud-init user-data YAML file to Proxmox storage as a snippet.
     *
     * In Proxmox VE, storage upload REST API does not allow 'snippets' (only iso, vztmpl, import).
     * Therefore SSH/SFTP directly to the host storage directory (/var/lib/vz/snippets) is the primary
     * and official mechanism for creating snippets.
     *
     * @param  string  $filename  Snippet filename, e.g. "vertex-cloudinit-204.yaml"
     * @param  string  $yaml      Full YAML content of the cloud-init user-data file
     * @param  string  $storage   Proxmox storage name (default: "local")
     * @return string             The storage name that accepted the snippet
     */
    public function uploadSnippet(string $filename, string $yaml, string $storage = 'local'): string
    {
        Assert::isInstanceOf($this->node, Node::class);

        // 1. Primary method: SFTP / SSH direct to host (official & required for Proxmox VE snippets)
        if ($this->uploadSnippetViaSsh($filename, $yaml, $storage)) {
            return $storage;
        }

        // 2. Secondary fallback: Proxmox HTTP API upload (in case a custom plugin or proxy handles it)
        $storages = [$storage];
        try {
            $nodeStorages = $this->getHttpClient()
                ->withUrlParameters(['node' => $this->node->cluster])
                ->get('/api2/json/nodes/{node}/storage')
                ->json();

            $data = $nodeStorages['data'] ?? [];
            foreach ($data as $st) {
                $content = $st['content'] ?? '';
                if (str_contains($content, 'snippets') && !empty($st['storage'])) {
                    $storages[] = $st['storage'];
                }
            }
        } catch (\Throwable) {}

        $storages = array_unique(array_merge($storages, ['local', $this->node->iso_storage ?? 'local']));
        $lastErrorDetail = null;

        foreach ($storages as $targetStorage) {
            try {
                $multipart = new \GuzzleHttp\Psr7\MultipartStream([
                    [
                        'name'     => 'content',
                        'contents' => 'snippets',
                    ],
                    [
                        'name'     => 'filename',
                        'contents' => $yaml,
                        'filename' => $filename,
                    ],
                ]);

                Http::withOptions([
                    'verify'          => $this->node->verify_tls,
                    'base_uri'        => "https://{$this->node->fqdn}:{$this->node->port}/",
                    'timeout'         => 30,
                    'connect_timeout' => config('convoy.guzzle.connect_timeout'),
                    'body'            => $multipart,
                ])
                ->withHeaders([
                    'Authorization'  => "PVEAPIToken={$this->node->token_id}={$this->node->secret}",
                    'Accept'         => 'application/json',
                    'Content-Type'   => 'multipart/form-data; boundary=' . $multipart->getBoundary(),
                    'Content-Length' => (string) $multipart->getSize(),
                ])
                ->throw(function (Response $response, RequestException $exception) {
                    throw new ProxmoxConnectionException($response, $exception);
                })
                ->post("/api2/json/nodes/{$this->node->cluster}/storage/{$targetStorage}/upload");

                return $targetStorage;
            } catch (\Throwable $e) {
                $detail = ($e instanceof ProxmoxConnectionException && $e->getResponse()) ? $e->getResponse()->body() : $e->getMessage();
                $lastErrorDetail = $detail;
                Log::debug("uploadSnippet HTTP attempt failed on {$targetStorage}: {$detail}");
            }
        }

        $sshConfigured = !empty($this->node->getRawOriginal('ssh_private_key'));
        $hint = $sshConfigured
            ? "SSH connection failed. Ensure SSH Host and Port ({$this->node->ssh_port}) are accessible and the private key is authorized on the node."
            : "Proxmox VE requires SSH/SFTP access to write snippets to storage. Please configure SSH Settings (Host, Port, and Private Key) in Admin -> Nodes -> {$this->node->name}.";

        throw new \RuntimeException(
            "Unable to upload cloud-init snippet '{$filename}' to Proxmox. {$hint}" .
            ($lastErrorDetail ? " (API: {$lastErrorDetail})" : '')
        );
    }

    /**
     * Uploads a snippet file to Proxmox host storage via SFTP or SSH2 command execution.
     */
    protected function uploadSnippetViaSsh(string $filename, string $yaml, string $storage = 'local'): bool
    {
        $rawKey = trim($this->node->ssh_private_key ?? '');

        // Fallback: check standard key locations on panel server if not configured on Node
        if (empty($rawKey)) {
            foreach ([
                storage_path('app/ssh/id_rsa'),
                storage_path('app/ssh/id_ed25519'),
                ($_SERVER['HOME'] ?? '/root') . '/.ssh/id_rsa',
                ($_SERVER['HOME'] ?? '/root') . '/.ssh/id_ed25519',
            ] as $keyPath) {
                if (file_exists($keyPath) && is_readable($keyPath)) {
                    $rawKey = file_get_contents($keyPath);
                    break;
                }
            }
        } elseif (file_exists($rawKey) && is_readable($rawKey)) {
            $rawKey = file_get_contents($rawKey);
        }

        if (empty($rawKey)) {
            Log::warning("uploadSnippetViaSsh: Node #{$this->node->id} ({$this->node->name}) has no SSH private key configured.");
            return false;
        }

        try {
            $diagnosticService = $this->app->make(BackupUploadDiagnosticService::class);
            $normalizedKey = $diagnosticService->normalizePrivateKey($rawKey);
            $key = PublicKeyLoader::load($normalizedKey);
        } catch (\Throwable $ke) {
            Log::error("uploadSnippetViaSsh: Failed to parse SSH private key for Node #{$this->node->id}: " . $ke->getMessage());
            return false;
        }

        $sshHost = !empty($this->node->ssh_host) ? trim($this->node->ssh_host) : trim($this->node->fqdn ?? '');
        $sshPort = (int) ($this->node->ssh_port ?: 22);
        $sshUser = !empty($this->node->ssh_username) ? trim($this->node->ssh_username) : 'root';

        // Ports to try: configured port first, then 443 and 22 as fallbacks
        $portsToTry = array_values(array_unique(array_filter([$sshPort, 443, 22])));
        $snippetDir = '/var/lib/vz/snippets';

        foreach ($portsToTry as $port) {
            // Attempt 1: SFTP upload
            try {
                $sftp = new SFTP($sshHost, $port, 8);
                $sftp->setTimeout(15);

                if ($sftp->login($sshUser, $key)) {
                    if (!$sftp->is_dir($snippetDir)) {
                        $sftp->mkdir($snippetDir, 0755, true);
                    }
                    if ($sftp->put("{$snippetDir}/{$filename}", $yaml)) {
                        Log::info("uploadSnippetViaSsh: Successfully uploaded {$filename} via SFTP ({$sshHost}:{$port})");
                        return true;
                    }
                }
            } catch (\Throwable $e) {
                Log::debug("uploadSnippetViaSsh SFTP failed on {$sshHost}:{$port}: " . $e->getMessage());
            }

            // Attempt 2: SSH2 command execution fallback (base64 stream)
            try {
                $ssh = new SSH2($sshHost, $port, 8);
                $ssh->setTimeout(15);

                if ($ssh->login($sshUser, $key)) {
                    $b64 = base64_encode($yaml);
                    $cmd = "mkdir -p {$snippetDir} && echo '{$b64}' | base64 -d > {$snippetDir}/{$filename} && [ -f {$snippetDir}/{$filename} ] && echo 'SNIPPET_OK'";
                    $output = trim((string) $ssh->exec($cmd));
                    if (str_contains($output, 'SNIPPET_OK')) {
                        Log::info("uploadSnippetViaSsh: Successfully wrote {$filename} via SSH2 exec ({$sshHost}:{$port})");
                        return true;
                    }
                }
            } catch (\Throwable $e) {
                Log::debug("uploadSnippetViaSsh SSH2 exec failed on {$sshHost}:{$port}: " . $e->getMessage());
            }
        }

        return false;
    }

    /**
     * Regenerate the cloud-init drive for a VM.
     *
     * CRITICAL for cloned VMs: Proxmox carries the template's cloud-init state
     * forward when cloning. Simply setting cicustom via the config API does NOT
     * cause the new snippet to be used — you MUST explicitly regenerate the
     * cloud-init ISO after updating cicustom, otherwise the VM boots with the
     * template's old (or empty) cloud-init configuration.
     *
     * Proxmox API: PUT /api2/json/nodes/{node}/qemu/{vmid}/cloudinit
     *
     * @param  string  $nodeName  The Proxmox node cluster name (e.g. "pve")
     * @param  int     $vmid      The VM ID to regenerate cloud-init for
     */
    public function regenerateCloudInit(string $nodeName, int $vmid): void
    {
        Assert::isInstanceOf($this->node, Node::class);

        $this->getHttpClient()
            ->put("/api2/json/nodes/{$nodeName}/qemu/{$vmid}/cloudinit")
            ->json();
    }
}

