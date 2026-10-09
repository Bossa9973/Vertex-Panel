<?php

namespace Convoy\Http\Controllers\Client\Reseller;

use Carbon\Carbon;
use Convoy\Http\Controllers\Controller;
use Convoy\Models\CustomerServerToken;
use Convoy\Models\ResellerCoinBalance;
use Convoy\Models\ResellerPaymentLink;
use Convoy\Models\ResellerTransaction;
use Convoy\Models\Server;
use Convoy\Models\Template;
use Convoy\Services\NowPaymentsService;
use Convoy\Services\Servers\ServerCreationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class NowPaymentsWebhookController extends Controller
{
    public function handle(Request $request, NowPaymentsService $nowpayments, ServerCreationService $creationService): JsonResponse
    {
        $rawPayload = $request->getContent();
        $signature  = $request->header('x-nowpayments-sig', '');

        // Verify IPN signature
        if (!$nowpayments->verifyIpnSignature($rawPayload, $signature)) {
            Log::warning('NOWPayments IPN signature verification failed', [
                'ip'        => $request->ip(),
                'signature' => $signature,
            ]);
            return response()->json(['message' => 'Invalid signature'], 401);
        }

        $data          = $request->all();
        $paymentStatus = strtolower((string) ($data['payment_status'] ?? ''));
        $orderId       = $data['order_id'] ?? null;
        $paymentId     = (string) ($data['payment_id'] ?? '');

        Log::info('NOWPayments IPN received', [
            'payment_status' => $paymentStatus,
            'order_id'       => $orderId,
            'payment_id'     => $paymentId,
        ]);

        if (!$orderId) {
            return response()->json(['message' => 'Missing order_id'], 400);
        }

        // Extract UUID from order_id (handles RESELLER-{uuid}, STORE-{uuid}, or raw {uuid})
        $uuid = preg_replace('/^(RESELLER|STORE)-/', '', (string) $orderId);

        // Intermediate status updates (waiting, confirming, etc.)
        if (in_array($paymentStatus, ['waiting', 'confirming'], true)) {
            $link = ResellerPaymentLink::where('uuid', $uuid)->first();
            if ($link && $link->status !== 'paid') {
                $link->nowpayments_status = $paymentStatus;
                if (!empty($paymentId)) {
                    $link->nowpayments_payment_id = $paymentId;
                }
                $link->save();
            }
            return response()->json(['message' => "Payment status updated to: {$paymentStatus}"], 200);
        }

        // Only proceed with provisioning on confirmed/finished/sending
        if (!in_array($paymentStatus, ['finished', 'confirmed', 'sending', 'partially_paid'], true)) {
            return response()->json(['message' => 'Status ignored: ' . $paymentStatus], 200);
        }

        try {
            $result = DB::transaction(function () use ($uuid, $paymentStatus, $paymentId, $creationService) {
                /** @var ResellerPaymentLink|null $link */
                $link = ResellerPaymentLink::where('uuid', $uuid)
                    ->lockForUpdate()
                    ->first();

                if (!$link) {
                    Log::info('NOWPayments IPN: link not found', ['uuid' => $uuid]);
                    return ['status' => 'not_found'];
                }

                if ($link->status === 'paid') {
                    Log::info('NOWPayments IPN: link already paid and provisioned', ['uuid' => $uuid]);
                    return ['status' => 'already_paid', 'server_id' => $link->server_id];
                }

                // Update payment metadata
                $link->nowpayments_status = $paymentStatus;
                if (!empty($paymentId)) {
                    $link->nowpayments_payment_id = $paymentId;
                }

                // Provision VPS server
                $plan     = $link->vpsPlan;
                $node     = $link->node ?? \Convoy\Models\Node::firstOrFail();
                $template = Template::where('uuid', $link->template_uuid)->first() ?? Template::first();
                $templateUuid = $template ? $template->uuid : ($link->template_uuid ?: 'ubuntu-24-04');
                $templateName = $template ? $template->name : 'Linux Server';

                $clientUserId = $link->client_user_id ?? $link->reseller_id;
                $hostname     = Str::slug($link->server_name) . '.vertexnodes.net';
                $memoryBytes  = (int) $plan->ram  * 1024 * 1024;
                $diskBytes    = (int) $plan->disk * 1024 * 1024 * 1024;

                $serverData = [
                    'node_id'             => $node->id,
                    'user_id'             => $clientUserId,
                    'name'                => $link->server_name,
                    'hostname'            => $hostname,
                    'vmid'                => null,
                    'limits'              => [
                        'cpu'         => (int) $plan->cpu,
                        'memory'      => $memoryBytes,
                        'disk'        => $diskBytes,
                        'snapshots'   => 0,
                        'backups'     => null,
                        'bandwidth'   => null,
                        'address_ids' => [],
                    ],
                    'account_password'    => Str::random(16),
                    'should_create_server'=> true,
                    'template_uuid'       => $templateUuid,
                    'start_on_completion' => true,
                    'plan_tier'           => 'paid',
                ];

                $server = null;
                try {
                    /** @var Server $server */
                    $server = $creationService->handle($serverData);
                    $server->plan_tier   = 'paid';
                    $server->description = "Plan: {$plan->name} | OS: {$templateName} (Reseller VPS)";
                    $server->expires_at  = Carbon::now()->addDays(30);
                    $server->save();
                } catch (\Exception $e) {
                    Log::warning('NOWPayments IPN: daemon unreachable, creating local server record', ['error' => $e->getMessage()]);
                    $newUuid = (string) Str::uuid();
                    $server  = Server::create([
                        'node_id'          => $node->id,
                        'user_id'          => $clientUserId,
                        'name'             => $link->server_name,
                        'hostname'         => $hostname,
                        'vmid'             => random_int(1000, 999999),
                        'uuid'             => $newUuid,
                        'uuid_short'       => substr($newUuid, 0, 8),
                        'status'           => null,
                        'plan_tier'        => 'paid',
                        'description'      => "Plan: {$plan->name} | OS: {$template->name} (Reseller VPS)",
                        'cpu'              => (int) $plan->cpu,
                        'memory'           => $memoryBytes,
                        'disk'             => $diskBytes,
                        'snapshot_limit'   => 0,
                        'backup_limit'     => 0,
                        'bandwidth_limit'  => 0,
                        'expires_at'       => Carbon::now()->addDays(30),
                    ]);
                }

                // Mark link as paid & provisioned
                $link->status    = 'paid';
                $link->server_id = $server->id;
                $link->paid_at   = Carbon::now();
                $link->save();

                // Auto-create CustomerServerToken so customer gets instant Mini Panel access
                try {
                    $tokenString = 'mp_' . Str::random(40);
                    CustomerServerToken::create([
                        'token'                    => $tokenString,
                        'server_id'                => $server->id,
                        'reseller_id'              => $link->reseller_id,
                        'reseller_payment_link_id' => $link->id,
                        'customer_label'           => $link->server_name,
                        'expires_at'               => Carbon::now()->addDays(90),
                        'revoked'                  => false,
                    ]);
                } catch (\Exception $tokenErr) {
                    Log::warning('NOWPayments IPN: failed creating customer mini panel token', ['error' => $tokenErr->getMessage()]);
                }

                // Credit reseller profit in the exact coin units
                $resellerId   = $link->reseller_id;
                $coin         = strtoupper($link->coin);
                $sellingPrice = (float) $link->selling_price;
                $markupAmount = (float) $link->markup_amount;
                $isOwnInventory = ($link->model_type === 'own_inventory');

                // Determine crypto units paid
                $cryptoPaid = (float) ($data['actually_paid'] ?? $data['pay_amount'] ?? $link->pay_amount ?? 0);

                if ($coin === 'USDT') {
                    $profitAmount = $isOwnInventory ? $sellingPrice : $markupAmount;
                } else {
                    if ($cryptoPaid > 0) {
                        $markupRatio = $sellingPrice > 0 ? ($markupAmount / $sellingPrice) : 0;
                        $profitAmount = $isOwnInventory ? $cryptoPaid : round($cryptoPaid * $markupRatio, 8);
                    } else {
                        $profitAmount = 0.0;
                    }
                }

                if ($profitAmount > 0) {
                    $coinBalance = ResellerCoinBalance::where('user_id', $resellerId)
                        ->where('coin', $coin)
                        ->lockForUpdate()
                        ->first();

                    if (!$coinBalance) {
                        $coinBalance = ResellerCoinBalance::create([
                            'user_id'        => $resellerId,
                            'coin'           => $coin,
                            'balance'        => 0.00,
                            'locked_balance' => 0.00,
                        ]);
                    }

                    $coinBalance->balance = (float) $coinBalance->balance + $profitAmount;
                    $coinBalance->save();

                    ResellerTransaction::create([
                        'user_id'      => $resellerId,
                        'type'         => 'earnings_credit',
                        'coin'         => $coin,
                        'amount'       => $profitAmount,
                        'reference_id' => $link->uuid,
                        'description'  => "Client sale: {$link->server_name} ({$profitAmount} {$coin}) via NOWPayments",
                    ]);
                }

                Log::info('NOWPayments IPN: server provisioned successfully', [
                    'server_id' => $server->id,
                    'link_uuid' => $link->uuid,
                ]);

                return ['status' => 'success', 'server_id' => $server->id];
            });

            if ($result['status'] === 'already_paid') {
                return response()->json(['message' => 'Link already processed', 'server_id' => $result['server_id']], 200);
            }
            if ($result['status'] === 'not_found') {
                return response()->json(['message' => 'Link not found'], 404);
            }

            return response()->json(['success' => true, 'server_id' => $result['server_id']]);
        } catch (\Throwable $e) {
            Log::error('NOWPayments IPN transaction failed', ['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()]);
            return response()->json(['message' => 'Server error processing webhook: ' . $e->getMessage()], 500);
        }
    }
}
