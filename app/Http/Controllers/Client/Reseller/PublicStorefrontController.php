<?php

namespace Convoy\Http\Controllers\Client\Reseller;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\Node;
use Convoy\Models\ResellerPaymentLink;
use Convoy\Models\ResellerPlan;
use Convoy\Models\ResellerStorefront;
use Convoy\Models\Template;
use Convoy\Models\VpsPlan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class PublicStorefrontController extends Controller
{
    /**
     * Fetch public storefront configuration and plans with immutable server-side pricing.
     */
    public function getStorefrontData(string $identifier): JsonResponse
    {
        $storefront = ResellerStorefront::with('reseller')
            ->where('uuid', $identifier)
            ->orWhere('slug', $identifier)
            ->first();

        if (!$storefront || !$storefront->is_active) {
            return response()->json(['message' => 'Storefront not found or inactive.'], 404);
        }

        $reseller = $storefront->reseller;
        if (!$reseller || (!$reseller->is_reseller && !$reseller->root_admin)) {
            return response()->json(['message' => 'Reseller account is currently disabled.'], 403);
        }

        // Fetch VPS plans
        $plansQuery = VpsPlan::orderBy('price', 'asc');
        if (!empty($storefront->enabled_plans) && is_array($storefront->enabled_plans)) {
            $plansQuery->whereIn('id', $storefront->enabled_plans);
        }
        $vpsPlans = $plansQuery->get();

        // Fetch reseller markups for these plans
        $resellerPlans = ResellerPlan::where('reseller_id', $reseller->id)
            ->where('active', true)
            ->get()
            ->keyBy('vps_plan_id');

        $formattedPlans = $vpsPlans->map(function ($plan) use ($resellerPlans) {
            $rPlan = $resellerPlans->get($plan->id);
            $basePrice = (float) $plan->price;
            $sellingPrice = $rPlan ? (float) $rPlan->custom_price : $basePrice;

            return [
                'vps_plan_id' => $plan->id,
                'name' => $plan->name,
                'cpu' => $plan->cpu,
                'ram' => $plan->ram,
                'disk' => $plan->disk,
                'price' => round($sellingPrice, 2),
            ];
        });

        // Templates
        $templates = Template::select('uuid', 'name')->get();
        if ($templates->isEmpty()) {
            $templates = collect([
                ['uuid' => 'ubuntu-24-04', 'name' => 'Ubuntu 24.04 LTS (Noble Numbat)'],
                ['uuid' => 'debian-12', 'name' => 'Debian 12 (Bookworm)'],
                ['uuid' => 'alpine-3-19', 'name' => 'Alpine Linux 3.19 (Minimal)'],
            ]);
        }

        $defaultCoins = ['USDT', 'SOL', 'BTC', 'LTC', 'ETH'];
        $enabledCoins = !empty($storefront->enabled_coins) ? $storefront->enabled_coins : $defaultCoins;

        return response()->json([
            'storefront' => [
                'uuid' => $storefront->uuid,
                'slug' => $storefront->slug,
                'name' => $storefront->name,
                'tagline' => $storefront->tagline,
                'primary_color' => $storefront->primary_color,
                'accent_color' => $storefront->accent_color,
                'theme_mode' => $storefront->theme_mode,
                'custom_css' => $storefront->custom_css,
                'enabled_coins' => $enabledCoins,
                'support_link' => $storefront->support_link,
                'reseller_name' => $reseller->name,
            ],
            'plans' => $formattedPlans,
            'templates' => $templates,
        ]);
    }

    /**
     * Create an anti-tamper order. The client sends NO PRICE.
     * The server resolves the price exclusively from the database.
     */
    public function createStorefrontOrder(Request $request, string $identifier): JsonResponse
    {
        $storefront = ResellerStorefront::with('reseller')
            ->where('uuid', $identifier)
            ->orWhere('slug', $identifier)
            ->first();

        if (!$storefront || !$storefront->is_active) {
            return response()->json(['message' => 'Storefront not found or inactive.'], 404);
        }

        $reseller = $storefront->reseller;
        if (!$reseller || (!$reseller->is_reseller && !$reseller->root_admin)) {
            return response()->json(['message' => 'Reseller account is disabled.'], 403);
        }

        $validated = $request->validate([
            'plan_id' => 'required|integer|exists:vps_plans,id',
            'server_name' => 'required|string|min:2|max:40',
            'template_uuid' => 'nullable|string',
            'coin' => 'required|string|in:USDT,SOL,BTC,LTC,ETH',
        ]);

        // Verify plan is enabled for this storefront if plan filtering is active
        if (!empty($storefront->enabled_plans) && is_array($storefront->enabled_plans)) {
            if (!in_array($validated['plan_id'], $storefront->enabled_plans)) {
                return response()->json(['message' => 'This plan is not available through this storefront.'], 422);
            }
        }

        $vpsPlan = VpsPlan::findOrFail($validated['plan_id']);

        // Server-side price resolution
        $resellerPlan = ResellerPlan::where('reseller_id', $reseller->id)
            ->where('vps_plan_id', $vpsPlan->id)
            ->first();

        $basePrice = (float) $vpsPlan->price;
        if ($resellerPlan) {
            $sellingPrice = (float) $resellerPlan->custom_price;
            $markupAmount = max(0, $sellingPrice - $basePrice);
            $modelType = $resellerPlan->model_type;
        } else {
            $sellingPrice = $basePrice;
            $markupAmount = 0.00;
            $modelType = 'zero_cost';
        }

        // Pick available datacenter node
        $node = Node::where('hidden', false)->first();
        $nodeId = $node ? $node->id : 1;

        $templateUuid = $validated['template_uuid'] ?? 'ubuntu-24-04';
        $orderUuid = (string) Str::uuid();

        // Create immutable payment link record
        $link = ResellerPaymentLink::create([
            'uuid' => $orderUuid,
            'reseller_id' => $reseller->id,
            'reseller_plan_id' => $resellerPlan?->id,
            'vps_plan_id' => $vpsPlan->id,
            'node_id' => $nodeId,
            'template_uuid' => $templateUuid,
            'server_name' => $validated['server_name'],
            'model_type' => $modelType,
            'base_price' => $basePrice,
            'selling_price' => $sellingPrice,
            'markup_amount' => $markupAmount,
            'coin' => $validated['coin'],
            'status' => 'pending',
            'maxelpay_status' => 'pending',
            'nowpayments_status' => 'pending',
        ]);

        $appUrl = config('app.url', 'http://localhost:8000');
        $host = parse_url($appUrl, PHP_URL_HOST) ?? 'localhost';
        $publicBaseUrl = ($host === 'localhost' || $host === '127.0.0.1')
            ? 'https://vertexnodes.net'
            : (str_starts_with($appUrl, 'http://') ? 'https://' . substr($appUrl, 7) : $appUrl);

        $checkoutUrl = url("/pay/{$orderUuid}");

        // Attempt NOWPayments invoice & in-page session creation if configured
        $nowpaymentsApiKey = config('services.nowpayments.api_key', '');
        if (!empty($nowpaymentsApiKey)) {
            try {
                /** @var \Convoy\Services\NowPaymentsService $nowpayments */
                $nowpayments = app(\Convoy\Services\NowPaymentsService::class);
                $invoice = $nowpayments->createInvoice([
                    'orderId'        => "STORE-{$orderUuid}",
                    'amount'         => $sellingPrice,
                    'currency'       => 'usd',
                    'payCurrency'    => $validated['coin'],
                    'description'    => "{$storefront->name}: {$validated['server_name']} ({$vpsPlan->name})",
                    'successUrl'     => "{$publicBaseUrl}/pay/{$orderUuid}?status=success",
                    'cancelUrl'      => "{$publicBaseUrl}/pay/{$orderUuid}?status=cancelled",
                    'ipnCallbackUrl' => "{$publicBaseUrl}/api/client/webhooks/nowpayments",
                ]);

                $link->nowpayments_payment_id = $invoice['paymentId'];
                $link->nowpayments_status     = 'pending';
                $link->checkout_url           = $invoice['invoiceUrl'];
                $checkoutUrl                  = $invoice['invoiceUrl'];

                try {
                    $inPage = $nowpayments->createPayment([
                        'orderId'        => "STORE-{$orderUuid}",
                        'amount'         => $sellingPrice,
                        'currency'       => 'usd',
                        'payCurrency'    => $validated['coin'],
                        'description'    => "{$storefront->name}: {$validated['server_name']} ({$vpsPlan->name})",
                        'ipnCallbackUrl' => "{$publicBaseUrl}/api/client/webhooks/nowpayments",
                    ]);
                    $link->pay_address  = $inPage['payAddress'];
                    $link->pay_amount   = $inPage['payAmount'];
                    $link->pay_currency = $inPage['payCurrency'];
                    $link->qr_code_url  = $inPage['qrCodeUrl'];
                } catch (\Exception $inPageErr) {
                    \Illuminate\Support\Facades\Log::info('Storefront in-page payment deferred: ' . $inPageErr->getMessage());
                }

                $link->save();
            } catch (\Exception $e) {
                // Fallback to local checkout link
            }
        }

        return response()->json([
            'order_id'     => $orderUuid,
            'checkout_url' => $checkoutUrl,
            'status'       => 'pending',
            'amount'       => $sellingPrice,
            'coin'         => $validated['coin'],
            'plan_name'    => $vpsPlan->name,
            'pay_address'  => $link->pay_address,
            'pay_amount'   => $link->pay_amount ? (float) $link->pay_amount : null,
            'pay_currency' => $link->pay_currency,
            'qr_code_url'  => $link->qr_code_url,
        ]);
    }

    /**
     * Render the standalone white-label hosted storefront page.
     */
    public function serveHostedPage(string $slug)
    {
        $storefront = ResellerStorefront::with('reseller')
            ->where('slug', $slug)
            ->orWhere('uuid', $slug)
            ->first();

        if (!$storefront || !$storefront->is_active) {
            abort(404, 'Storefront not found or disabled.');
        }

        return view('storefront.hosted', [
            'storefront' => $storefront,
            'panelUrl' => config('app.url'),
        ]);
    }
}
