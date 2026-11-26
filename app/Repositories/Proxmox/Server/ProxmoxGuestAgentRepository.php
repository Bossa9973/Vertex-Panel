<?php

namespace Convoy\Repositories\Proxmox\Server;

use Convoy\Models\Server;
use Webmozart\Assert\Assert;
use Convoy\Repositories\Proxmox\ProxmoxRepository;
use Convoy\Exceptions\Repository\Proxmox\ProxmoxConnectionException;

class ProxmoxGuestAgentRepository extends ProxmoxRepository
{
    /**
     * Get Guest Agent status.
     *
     * @return mixed
     *
     * @throws ProxmoxConnectionException
     */
    public function guestAgentOs()
    {
        Assert::isInstanceOf($this->server, Server::class);

        $response = $this->getHttpClient()
            ->withUrlParameters([
                'node' => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->get('/api2/json/nodes/{node}/qemu/{server}/agent/get-osinfo')
            ->json();

        return $this->getData($response);
    }

    /**
     * Update Guest Agent password for Administrator user.
     *
     * @param string $password
     * @return mixed
     *
     * @throws ProxmoxConnectionException
     */
    public function updateGuestAgentPassword(string $username, string $password)
    {
        Assert::isInstanceOf($this->server, Server::class);

        $params = [
            'username' => $username,
            'password' => $password,
        ];

        $response = $this->getHttpClient()
            ->withUrlParameters([
                'node' => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->post('/api2/json/nodes/{node}/qemu/{server}/agent/set-user-password', $params)
            ->json();

        return $this->getData($response);
    }

    /**
     * Execute command inside VM via Proxmox QEMU Guest Agent.
     */
    public function exec(string $command)
    {
        Assert::isInstanceOf($this->server, Server::class);

        $params = [
            'command' => ['/bin/sh', '-c', $command],
        ];

        $response = $this->getHttpClient()
            ->withUrlParameters([
                'node' => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->post('/api2/json/nodes/{node}/qemu/{server}/agent/exec', $params)
            ->json();

        return $this->getData($response);
    }

    /**
     * Read file inside VM via Proxmox QEMU Guest Agent (GET request).
     */
    public function fileRead(string $file)
    {
        Assert::isInstanceOf($this->server, Server::class);

        $response = $this->getHttpClient()
            ->withUrlParameters([
                'node' => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->get('/api2/json/nodes/{node}/qemu/{server}/agent/file-read', [
                'file' => $file,
            ])
            ->json();

        return $this->getData($response);
    }

    /**
     * Ping the QEMU Guest Agent to check if the guest OS has booted and QGA is responding.
     */
    public function ping(): bool
    {
        Assert::isInstanceOf($this->server, Server::class);

        try {
            // Proxmox's AnyEvent.pm calls decode_json($r->content) whenever
            // Content-Type is application/json, so POST with no body crashes with HTTP 500.
            // Sending '{}' gives Proxmox a valid empty JSON object.
            $this->getHttpClient()
                ->withUrlParameters([
                    'node'   => $this->node->cluster,
                    'server' => $this->server->vmid,
                ])
                ->withBody('{}', 'application/json')
                ->post('/api2/json/nodes/{node}/qemu/{server}/agent/ping')
                ->json();

            return true;
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::debug("ProxmoxGuestAgentRepository::ping failed for VM {$this->server->vmid}: {$e->getMessage()}");
            return false;
        }
    }

    /**
     * Write a file inside the VM via Proxmox QEMU Guest Agent API.
     *
     * Proxmox enforces a 60 KB (61,440 byte) maxLength on /agent/file-write and
     * crashes with "Wide character in subroutine entry" if Perl's encode_base64()
     * receives UTF-8 characters when encode=1. We therefore base64-encode in PHP
     * and pass encode=0 (pure ASCII payload), auto-chunking raw payloads > 42 KB
     * (so each base64 chunk stays safely under 60 KB).
     *
     * @throws ProxmoxConnectionException
     */
    public function fileWrite(string $file, string $content): void
    {
        Assert::isInstanceOf($this->server, Server::class);

        $rawChunkLimit = 42 * 1024;
        if (strlen($content) <= $rawChunkLimit) {
            $this->writeRawFileChunk($file, $content);
            return;
        }

        $chunks = str_split($content, 36 * 1024);
        $partFiles = [];

        foreach ($chunks as $idx => $chunk) {
            $partPath = "{$file}.part{$idx}";
            $this->writeRawFileChunk($partPath, $chunk);
            $partFiles[] = escapeshellarg($partPath);
        }

        $targetArg = escapeshellarg($file);
        $partsList = implode(' ', $partFiles);
        $result = $this->execAndWait("cat {$partsList} > {$targetArg} && rm -f {$partsList}", 30);

        if (($result['exitcode'] ?? 1) !== 0) {
            throw new \RuntimeException(
                "Failed to reassemble chunked file '{$file}' via QEMU Guest Agent (exitcode: " . ($result['exitcode'] ?? 'unknown') . ').'
            );
        }
    }

    /**
     * Write a single <= 42 KB raw payload (<= 56 KB base64) using Proxmox /agent/file-write.
     *
     * @throws ProxmoxConnectionException
     */
    protected function writeRawFileChunk(string $file, string $content): void
    {
        $this->getHttpClient()
            ->withUrlParameters([
                'node'   => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->post('/api2/json/nodes/{node}/qemu/{server}/agent/file-write', [
                'file'    => $file,
                'content' => base64_encode($content),
                'encode'  => 0,
            ])
            ->json();
    }

    /**
     * Execute a shell command inside the VM and poll exec-status until it exits.
     *
     * @return array<string, mixed>
     *
     * @throws ProxmoxConnectionException
     */
    public function execAndWait(string $command, int $maxWaitSeconds = 15): array
    {
        $exec = $this->exec($command);
        $pid = (int) ($exec['pid'] ?? 0);

        if ($pid <= 0) {
            return is_array($exec) ? $exec : [];
        }

        $deadline = microtime(true) + $maxWaitSeconds;
        $status = [];

        while (microtime(true) < $deadline) {
            usleep(250000); // 250ms
            $status = $this->execStatus($pid);
            if (is_array($status) && ! empty($status['exited'])) {
                return $status;
            }
        }

        return is_array($status) ? $status : [];
    }

    /**
     * Get exec status for a command PID.
     */
    public function execStatus(int $pid)
    {
        Assert::isInstanceOf($this->server, Server::class);

        $response = $this->getHttpClient()
            ->withUrlParameters([
                'node' => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->get('/api2/json/nodes/{node}/qemu/{server}/agent/exec-status', [
                'pid' => $pid,
            ])
            ->json();

        return $this->getData($response);
    }
}