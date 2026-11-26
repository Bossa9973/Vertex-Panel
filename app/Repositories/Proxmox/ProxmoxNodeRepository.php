<?php

namespace Convoy\Repositories\Proxmox;

use Convoy\Models\Node;
use Convoy\Exceptions\Repository\Proxmox\ProxmoxConnectionException;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Webmozart\Assert\Assert;

/**
 * Node-level Proxmox repository — operates on the node itself via Proxmox REST API.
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
     * Regenerate the cloud-init drive for a VM.
     *
     * CRITICAL for cloned VMs: Proxmox carries the template's cloud-init state
     * forward when cloning. Regenerating the cloud-init ISO ensures the VM boots
     * with the freshly synced ciuser/cipassword, hostname, and ipconfig0.
     *
     * Proxmox API: PUT /api2/json/nodes/{node}/qemu/{vmid}/cloudinit
     *
     * @param  string  $nodeName  The Proxmox node cluster name (e.g. "pve")
     * @param  int     $vmid      The VM ID to regenerate cloud-init for
     */
    public function regenerateCloudInit(string $nodeName, int $vmid): void
    {
        Assert::isInstanceOf($this->node, Node::class);

        // Proxmox's AnyEvent.pm calls decode_json($r->content) on PUT/POST with
        // application/json; sending '{}' prevents HTTP 500 malformed JSON errors.
        $this->getHttpClient()
            ->withBody('{}', 'application/json')
            ->put("/api2/json/nodes/{$nodeName}/qemu/{$vmid}/cloudinit")
            ->json();
    }
}

