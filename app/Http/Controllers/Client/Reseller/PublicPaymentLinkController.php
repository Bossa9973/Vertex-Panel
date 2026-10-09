<?php

namespace Convoy\Http\Controllers\Client\Reseller;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\CustomerServerToken;
use Convoy\Models\Node;
use Convoy\Models\ResellerCoinBalance;
use Convoy\Models\ResellerPaymentLink;
use Convoy\Models\ResellerTransaction;
use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Models\User;
use Convoy\Models\VpsPlan;
use Convoy\Services\NowPaymentsService;
use Convoy\Services\Servers\ServerCreationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PublicPaymentLinkController extends Controller
{
    /**
     * Show Public Payment Link Details for Client Checkout
     */
    public function show(string $uuid): JsonResponse
    {
        $link = ResellerPaymentLink::with(['vpsPlan', 'node.location', 'reseller', 'server.addresses', 'server.node'])
            ->where('uuid', $uuid)
            ->firstOrFail();

        $template = Template::where('uuid', $link->template_uuid)->first();

        $miniPanelToken = null;
        $miniPanelUrl = null;
        if ($link->status === 'paid' && $link->server_id) {
            $tokenRecord = CustomerServerToken::where('server_id', $link->server_id)
                ->where('revoked', false)
                ->first();
            if ($tokenRecord) {
                $miniPanelToken = $tokenRecord->token;
                $miniPanelUrl = url("/mini-panel/{$tokenRecord->token}");
            }
        }

        return response()->json([
            'payment_link' => [
                'uuid'                   => $link->uuid,
                'server_name'            => $link->server_name,
                'model_type'             => $link->model_type,
                'selling_price'          => (float) $link->selling_price,
                'coin'                   => $link->coin,
                'status'                 => $link->status,
                'nowpayments_status'     => $link->nowpayments_status ?? 'pending',
                'nowpayments_payment_id' => $link->nowpayments_payment_id,
                'checkout_url'           => $link->checkout_url,
                'pay_address'            => $link->pay_address,
                'pay_amount'             => $link->pay_amount ? (float) $link->pay_amount : null,
                'pay_currency'           => $link->pay_currency,
                'qr_code_url'            => $link->qr_code_url,
                'paid_at'                => $link->paid_at,
                'reseller_name'          => $link->reseller ? $link->reseller->name : 'Vertex Host Partner',
                'nowpayments_enabled'    => !empty(config('services.nowpayments.api_key')),
            ],
            'plan' => [
                'name' => $link->vpsPlan->name,
                'cpu'  => $link->vpsPlan->cpu,
                'ram'  => $link->vpsPlan->ram,
                'disk' => $link->vpsPlan->disk,
            ],
            'node' => $link->node ? [
                'name'     => $link->node->name,
                'location' => $link->node->location ? $link->node->location->description : 'Global Node',
            ] : null,
            'template' => $template ? [
                'name' => $template->name,
            ] : null,
            'server' => $link->server ? [
                'name'     => $link->server->name,
                'hostname' => $link->server->hostname,
                'ip'       => $link->server->addresses->first()?->address ?? $link->server->node?->fqdn ?? null,
                'status'   => $link->server->status,
            ] : null,
            'mini_panel_token' => $miniPanelToken,
            'mini_panel_url'   => $miniPanelUrl,
        ]);
    }

    /**
     * Generate or return an in-page NOWPayments payment session (crypto address + QR code).
     */
    public function createInPagePayment(Request $request, string $uuid, NowPaymentsService $nowpayments): JsonResponse
    {
        $link = ResellerPaymentLink::with(['vpsPlan', 'node', 'reseller'])
            ->where('uuid', $uuid)
            ->firstOrFail();

        if ($link->status === 'paid') {
            return response()->json([
                'message'   => 'This payment link has already been paid and provisioned.',
                'status'    => 'paid',
                'server_id' => $link->server_id,
            ], 400);
        }

        if (!$nowpayments->isConfigured()) {
            return response()->json([
                'message' => 'NOWPayments gateway is not configured on this platform.',
            ], 503);
        }

        $validated = $request->validate([
            'coin' => 'nullable|string|in:USDT,SOL,BTC,LTC,ETH',
        ]);

        $targetCoin = strtoupper($validated['coin'] ?? $link->coin ?? 'USDT');

        // Check if existing unexpired in-page payment matches target coin
        if (!empty($link->pay_address) && !empty($link->pay_amount) && strtoupper((string)$link->pay_currency) === strtoupper(NowPaymentsService::mapCoinToPayCurrency($targetCoin))) {
            return response()->json([
                'payment_id'   => $link->nowpayments_payment_id,
                'payment_status' => $link->nowpayments_status,
                'pay_address'  => $link->pay_address,
                'pay_amount'   => (float) $link->pay_amount,
                'pay_currency' => strtoupper((string) $link->pay_currency),
                'qr_code_url'  => $link->qr_code_url,
                'status'       => $link->status,
            ]);
        }

        $appUrl = config('app.url', 'http://localhost:8000');
        $host = parse_url($appUrl, PHP_URL_HOST) ?? 'localhost';
        $publicBaseUrl = ($host === 'localhost' || $host === '127.0.0.1')
            ? 'https://vertexnodes.net'
            : (str_starts_with($appUrl, 'http://') ? 'https://' . substr($appUrl, 7) : $appUrl);

        try {
            $payment = $nowpayments->createPayment([
                'orderId'        => "RESELLER-{$uuid}",
                'amount'         => (float) $link->selling_price,
                'currency'       => 'usd',
                'payCurrency'    => $targetCoin,
                'description'    => "VPS: {$link->server_name} ({$link->vpsPlan->name})",
                'ipnCallbackUrl' => "{$publicBaseUrl}/api/client/webhooks/nowpayments",
            ]);

            $link->nowpayments_payment_id = $payment['paymentId'];
            $link->nowpayments_status     = $payment['paymentStatus'];
            $link->pay_address            = $payment['payAddress'];
            $link->pay_amount             = $payment['payAmount'];
            $link->pay_currency           = $payment['payCurrency'];
            $link->qr_code_url            = $payment['qrCodeUrl'];
            $link->coin                   = $targetCoin;
            $link->save();

            return response()->json([
                'payment_id'     => $payment['paymentId'],
                'payment_status' => $payment['paymentStatus'],
                'pay_address'    => $payment['payAddress'],
                'pay_amount'     => $payment['payAmount'],
                'pay_currency'   => $payment['payCurrency'],
                'network'        => $payment['network'],
                'qr_code_url'    => $payment['qrCodeUrl'],
                'status'         => 'pending',
            ]);
        } catch (\Exception $e) {
            Log::error('In-page NOWPayments payment creation failed', [
                'uuid'  => $uuid,
                'error' => $e->getMessage(),
            ]);
            return response()->json([
                'message' => 'Failed to initialize crypto payment: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Generate or retrieve hosted NOWPayments invoice URL for redirect.
     */
    public function createHostedInvoice(Request $request, string $uuid, NowPaymentsService $nowpayments): JsonResponse
    {
        $link = ResellerPaymentLink::with(['vpsPlan', 'node', 'reseller'])
            ->where('uuid', $uuid)
            ->firstOrFail();

        if ($link->status === 'paid') {
            return response()->json([
                'message'   => 'This payment link has already been paid and provisioned.',
                'status'    => 'paid',
                'server_id' => $link->server_id,
            ], 400);
        }

        if (!empty($link->checkout_url) && str_contains($link->checkout_url, 'nowpayments.io')) {
            return response()->json([
                'invoice_url' => $link->checkout_url,
                'status'      => 'pending',
            ]);
        }

        if (!$nowpayments->isConfigured()) {
            return response()->json([
                'message' => 'NOWPayments gateway is not configured.',
            ], 503);
        }

        $appUrl = config('app.url', 'http://localhost:8000');
        $host = parse_url($appUrl, PHP_URL_HOST) ?? 'localhost';
        $publicBaseUrl = ($host === 'localhost' || $host === '127.0.0.1')
            ? 'https://vertexnodes.net'
            : (str_starts_with($appUrl, 'http://') ? 'https://' . substr($appUrl, 7) : $appUrl);

        try {
            $invoice = $nowpayments->createInvoice([
                'orderId'        => "RESELLER-{$uuid}",
                'amount'         => (float) $link->selling_price,
                'currency'       => 'usd',
                'payCurrency'    => $link->coin,
                'description'    => "VPS: {$link->server_name} ({$link->vpsPlan->name})",
                'successUrl'     => "{$publicBaseUrl}/pay/{$uuid}?status=success",
                'cancelUrl'      => "{$publicBaseUrl}/pay/{$uuid}?status=cancelled",
                'ipnCallbackUrl' => "{$publicBaseUrl}/api/client/webhooks/nowpayments",
            ]);

            $link->nowpayments_payment_id = $invoice['paymentId'];
            $link->nowpayments_status     = 'pending';
            $link->checkout_url           = $invoice['invoiceUrl'];
            $link->save();

            return response()->json([
                'invoice_url' => $invoice['invoiceUrl'],
                'status'      => 'pending',
            ]);
        } catch (\Exception $e) {
            Log::error('NOWPayments createHostedInvoice failed', [
                'uuid'  => $uuid,
                'error' => $e->getMessage(),
            ]);
            return response()->json([
                'message' => 'Failed to create hosted invoice: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Poll Payment Link Status for live in-page confirmation & Mini Panel token retrieval.
     */
    public function status(string $uuid): JsonResponse
    {
        $link = ResellerPaymentLink::with(['server.addresses', 'server.node'])
            ->where('uuid', $uuid)
            ->firstOrFail();

        $miniPanelToken = null;
        $miniPanelUrl = null;

        if ($link->status === 'paid' && $link->server_id) {
            // Find or issue mini panel token
            $tokenRecord = CustomerServerToken::where('server_id', $link->server_id)
                ->where('revoked', false)
                ->first();

            if (!$tokenRecord) {
                try {
                    $tokenRecord = CustomerServerToken::create([
                        'token'                    => 'mp_' . Str::random(40),
                        'server_id'                => $link->server_id,
                        'reseller_id'              => $link->reseller_id,
                        'reseller_payment_link_id' => $link->id,
                        'customer_label'           => $link->server_name,
                        'expires_at'               => Carbon::now()->addDays(90),
                        'revoked'                  => false,
                    ]);
                } catch (\Exception $e) {
                    // Ignore token create failure
                }
            }

            if ($tokenRecord) {
                $miniPanelToken = $tokenRecord->token;
                $miniPanelUrl = url("/mini-panel/{$tokenRecord->token}");
            }
        }

        return response()->json([
            'status'             => $link->status,
            'nowpayments_status' => $link->nowpayments_status ?? 'pending',
            'paid_at'            => $link->paid_at,
            'server_id'          => $link->server_id,
            'server'             => $link->server ? [
                'name'     => $link->server->name,
                'hostname' => $link->server->hostname,
                'ip'       => $link->server->addresses->first()?->address ?? $link->server->node?->fqdn ?? null,
                'status'   => $link->server->status,
            ] : null,
            'mini_panel_token'   => $miniPanelToken,
            'mini_panel_url'     => $miniPanelUrl,
        ]);
    }

    /**
     * Complete Payment & Provision Server for End Client.
     * Direct unverified provisioning is disabled for public users to prevent free server exploits.
     * All orders must be fulfilled through the verified NOWPayments gateway webhook.
     */
    public function pay(Request $request, string $uuid, ServerCreationService $creationService): JsonResponse
    {
        $link = ResellerPaymentLink::with(['vpsPlan', 'node', 'reseller'])
            ->where('uuid', $uuid)
            ->firstOrFail();

        if ($link->status === 'paid') {
            return response()->json([
                'message'   => 'This payment link has already been paid and processed.',
                'server_id' => $link->server_id,
            ], 400);
        }

        /** @var User|null $clientUser */
        $clientUser = $request->user();

        // Enforce payment gateway requirement: only root_admin with explicit override can simulate local sandbox payments
        $isAdminOverride = ($clientUser && $clientUser->root_admin && $request->boolean('admin_sandbox_override', false));
        if (!$isAdminOverride) {
            return response()->json([
                'success' => false,
                'message' => 'Direct payment simulation is disabled. Payments must be completed through the official NOWPayments gateway.',
            ], 403);
        }

        $validated = $request->validate([
            'account_password' => 'required|string|min:8|max:100',
        ]);

        $targetUserId = $clientUser ? $clientUser->id : ($link->client_user_id ?? $link->reseller_id);

        /** @var VpsPlan $plan */
        $plan = $link->vpsPlan;

        /** @var Node $node */
        $node = $link->node ?? Node::firstOrFail();

        /** @var Template|null $template */
        $template = Template::where('uuid', $link->template_uuid)->first() ?? Template::first();
        $templateUuid = $template ? $template->uuid : ($link->template_uuid ?: 'ubuntu-24-04');
        $templateName = $template ? $template->name : 'Linux Server';

        $hostname = Str::slug($link->server_name) . '.vertexnodes.net';
        $memoryBytes = (int) $plan->ram * 1024 * 1024;
        $diskBytes = (int) $plan->disk * 1024 * 1024 * 1024;

        $serverData = [
            'node_id'              => $node->id,
            'user_id'              => $targetUserId,
            'name'                 => $link->server_name,
            'hostname'             => $hostname,
            'vmid'                 => null,
            'limits'               => [
                'cpu'         => (int) $plan->cpu,
                'memory'      => $memoryBytes,
                'disk'        => $diskBytes,
                'snapshots'   => 0,
                'backups'     => null,
                'bandwidth'   => null,
                'address_ids' => [],
            ],
            'account_password'     => $validated['account_password'],
            'should_create_server' => true,
            'template_uuid'        => $templateUuid,
            'start_on_completion'  => true,
            'plan_tier'            => 'paid',
        ];

        $server = null;
        try {
            /** @var Server $server */
            $server = $creationService->handle($serverData);
            $server->plan_tier   = 'paid';
            $server->description = "Plan: {$plan->name} | OS: {$templateName} (Reseller Partner VPS)";
            $server->expires_at  = Carbon::now()->addDays(30);
            $server->save();
        } catch (\Exception $e) {
            Log::warning('Server creation daemon failed, creating local server record', ['error' => $e->getMessage()]);
            $newUuid = (string) Str::uuid();
            $server = Server::create([
                'node_id'         => $node->id,
                'user_id'         => $targetUserId,
                'name'            => $link->server_name,
                'hostname'        => $hostname,
                'vmid'            => random_int(1000, 999999),
                'uuid'            => $newUuid,
                'uuid_short'      => substr($newUuid, 0, 8),
                'status'          => null,
                'plan_tier'       => 'paid',
                'description'     => "Plan: {$plan->name} | OS: {$template->name} (Reseller Partner VPS)",
                'cpu'             => (int) $plan->cpu,
                'memory'          => $memoryBytes,
                'disk'            => $diskBytes,
                'snapshot_limit'  => 0,
                'backup_limit'    => 0,
                'bandwidth_limit' => 0,
                'expires_at'      => Carbon::now()->addDays(30),
            ]);
        }

        // Auto-generate CustomerServerToken for immediate Mini Panel access
        $miniPanelToken = null;
        try {
            $tokenString = 'mp_' . Str::random(40);
            $cToken = CustomerServerToken::create([
                'token'                    => $tokenString,
                'server_id'                => $server->id,
                'reseller_id'              => $link->reseller_id,
                'reseller_payment_link_id' => $link->id,
                'customer_label'           => $link->server_name,
                'expires_at'               => Carbon::now()->addDays(90),
                'revoked'                  => false,
            ]);
            $miniPanelToken = $cToken->token;
        } catch (\Exception $tErr) {
            Log::warning('Failed generating customer token on manual pay', ['error' => $tErr->getMessage()]);
        }

        // Mark Payment Link as Paid
        $link->status         = 'paid';
        $link->client_user_id = $targetUserId;
        $link->server_id      = $server->id;
        $link->paid_at        = Carbon::now();
        $link->save();

        // Zero-Swap Coin Ledger Profit Credit for Reseller
        $resellerId = $link->reseller_id;
        $coin = strtoupper($link->coin);

        $profitAmount = $link->model_type === 'own_inventory'
            ? (float) $link->selling_price
            : (float) $link->markup_amount;

        if ($profitAmount > 0) {
            $coinBalance = ResellerCoinBalance::firstOrCreate(
                ['user_id' => $resellerId, 'coin' => $coin],
                ['balance' => 0.00, 'locked_balance' => 0.00]
            );

            $coinBalance->balance = (float) $coinBalance->balance + $profitAmount;
            $coinBalance->save();

            ResellerTransaction::create([
                'user_id'      => $resellerId,
                'type'         => 'earnings_credit',
                'coin'         => $coin,
                'amount'       => $profitAmount,
                'reference_id' => $link->uuid,
                'description'  => "Client Server Sale Profit: {$link->server_name} ({$profitAmount} {$coin})",
            ]);
        }

        return response()->json([
            'success'          => true,
            'message'          => 'Payment successful! Server has been deployed.',
            'server'           => [
                'id'       => $server->id,
                'uuid'     => $server->uuid,
                'name'     => $server->name,
                'vmid'     => $server->vmid,
                'status'   => $server->status,
            ],
            'mini_panel_token' => $miniPanelToken,
            'mini_panel_url'   => $miniPanelToken ? url("/mini-panel/{$miniPanelToken}") : null,
        ]);
    }
}
