<?php

namespace Convoy\Repositories\Proxmox\Server;

use Convoy\Models\Server;
use Webmozart\Assert\Assert;
use GuzzleHttp\Cookie\CookieJar;
use Convoy\Data\Node\Access\UserCredentialsData;
use Convoy\Repositories\Proxmox\ProxmoxRepository;
use Convoy\Data\Server\Proxmox\Console\NoVncCredentialsData;
use Convoy\Data\Server\Proxmox\Console\XTermCredentialsData;

class ProxmoxConsoleRepository extends ProxmoxRepository
{
    public function createNoVncCredentials(UserCredentialsData $credentials): NoVncCredentialsData
    {
        Assert::isInstanceOf($this->server, Server::class);

        $response = $this->getHttpClient(headers: [
            'CSRFPreventionToken' => $credentials->csrf_token
        ], options: [
            'cookies' => CookieJar::fromArray([
                'PVEAuthCookie' => $credentials->ticket,
            ], $this->node->fqdn)
        ], shouldAuthorize: false)
            ->withUrlParameters([
                'node' => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->post('/api2/json/nodes/{node}/qemu/{server}/vncproxy', [
                'websocket' => true
            ])
            ->json();

        $response = $this->getData($response);

        return NoVncCredentialsData::from([
            'port' => $response['port'],
            'ticket' => $response['ticket'],
            'pve_auth_cookie' => $credentials->ticket,
        ]);
    }

    public function createXTermjsCredentials(UserCredentialsData $credentials): XTermCredentialsData
    {
        Assert::isInstanceOf($this->server, Server::class);

        $response = $this->getHttpClient(headers: [
            'CSRFPreventionToken' => $credentials->csrf_token
        ], options: [
            'cookies' => CookieJar::fromArray([
                'PVEAuthCookie' => $credentials->ticket,
            ], $this->node->fqdn)
        ], shouldAuthorize: false)
            ->withUrlParameters([
                'node' => $this->node->cluster,
                'server' => $this->server->vmid,
            ])
            ->post('/api2/json/nodes/{node}/qemu/{server}/termproxy', [
                'vmid' => $this->server->vmid // this is to fix the "NOT A HASH REFERENCE" stupid error Proxmox has if there's no JSON body
                // bruh fix ur shit proxmox
            ])
            ->json();

        $response = $this->getData($response);

        return XTermCredentialsData::from([
            'port' => $response['port'],
            'ticket' => $response['ticket'],
            'username' => $credentials->username,
            'realm_type' => $credentials->realm_type,
            'pve_auth_cookie' => $credentials->ticket,
        ]);
    }

    /**
     * Immediately terminate any running Proxmox console proxy tasks (vncproxy / termproxy)
     * for this specific VM. Dropping those hypervisor tasks instantly severs live Coterm
     * WebSockets as well as direct noVNC and xTerm.js browser sessions.
     *
     * @return array<int, string> List of terminated UPIDs
     */
    public function terminateActiveConsoleTasks(): array
    {
        Assert::isInstanceOf($this->server, Server::class);

        $response = $this->getHttpClient()
            ->withUrlParameters([
                'node' => $this->node->cluster,
            ])
            ->get('/api2/json/nodes/{node}/tasks', [
                'vmid'   => $this->server->vmid,
                'source' => 'active',
            ])
            ->json();

        $tasks = $this->getData($response);
        if (!is_array($tasks)) {
            return [];
        }

        $terminated = [];
        foreach ($tasks as $task) {
            if (!is_array($task)) {
                continue;
            }
            $type = strtolower((string) ($task['type'] ?? ''));
            $upid = (string) ($task['upid'] ?? '');
            if ($upid === '' || !in_array($type, ['vncproxy', 'termproxy'], true)) {
                continue;
            }

            try {
                $this->getHttpClient()
                    ->delete(
                        '/api2/json/nodes/' . rawurlencode((string) $this->node->cluster)
                        . '/tasks/' . rawurlencode($upid)
                    );
                $terminated[] = $upid;
            } catch (\Throwable $e) {
                // Task may have already exited between list and delete — continue killing others
            }
        }

        return $terminated;
    }
}
