<?php

namespace Convoy\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class NowPaymentsService
{
    protected string $apiKey;
    protected string $ipnSecret;
    protected string $baseUrl;
    protected bool $isSandbox;

    public function __construct()
    {
        $this->isSandbox = strtoupper(config('services.nowpayments.mode', 'SANDBOX')) === 'SANDBOX';
        $this->apiKey    = config('services.nowpayments.api_key', '');
        $this->ipnSecret = config('services.nowpayments.ipn_secret', '');
        $this->baseUrl   = $this->isSandbox
            ? 'https://api-sandbox.nowpayments.io/v1'
            : 'https://api.nowpayments.io/v1';
    }

    /**
     * Check if NOWPayments service is configured with an API key.
     */
    public function isConfigured(): bool
    {
        return !empty($this->apiKey);
    }

    /**
     * Map platform coin symbol to NOWPayments pay_currency symbol.
     */
    public static function mapCoinToPayCurrency(string $coin): string
    {
        $normalized = strtoupper(trim($coin));
        return match ($normalized) {
            'USDT' => 'usdttrc20',
            'SOL'  => 'sol',
            'BTC'  => 'btc',
            'LTC'  => 'ltc',
            'ETH'  => 'eth',
            default => strtolower($coin),
        };
    }

    /**
     * Create a NOWPayments invoice.
     *
     * @param array{
     *   orderId: string,
     *   amount: float,
     *   currency?: string,
     *   payCurrency?: string,
     *   description?: string,
     *   successUrl: string,
     *   cancelUrl: string,
     *   ipnCallbackUrl: string,
     * } $data
     * @return array{paymentId: string, invoiceUrl: string, status: string}
     * @throws \Exception
     */
    public function createInvoice(array $data): array
    {
        $payload = [
            'price_amount'      => (float) $data['amount'],
            'price_currency'    => strtolower($data['currency'] ?? 'usd'),
            'pay_currency'      => self::mapCoinToPayCurrency($data['payCurrency'] ?? 'USDT'),
            'order_id'          => $data['orderId'],
            'order_description' => $data['description'] ?? '',
            'ipn_callback_url'  => $data['ipnCallbackUrl'],
            'success_url'       => $data['successUrl'],
            'cancel_url'        => $data['cancelUrl'],
        ];

        // In sandbox mode, include `case=success` so the payment auto-completes instantly
        if ($this->isSandbox) {
            $payload['case'] = 'success';
        }

        $response = Http::timeout(15)
            ->withHeaders([
                'x-api-key'    => $this->apiKey,
                'Content-Type' => 'application/json',
            ])
            ->post("{$this->baseUrl}/invoice", $payload);

        if (!$response->successful()) {
            Log::error('NOWPayments createInvoice failed', [
                'status' => $response->status(),
                'body'   => $response->json(),
            ]);
            throw new \Exception('NOWPayments invoice creation failed: ' . $response->body());
        }

        $json = $response->json();

        if (empty($json['id']) || empty($json['invoice_url'])) {
            throw new \Exception('NOWPayments returned unexpected response: ' . json_encode($json));
        }

        return [
            'paymentId'  => (string) $json['id'],
            'invoiceUrl' => $json['invoice_url'],
            'status'     => $json['payment_status'] ?? 'waiting',
        ];
    }

    /**
     * Create a direct in-page crypto payment with deposit address and QR code.
     *
     * @param array{
     *   orderId: string,
     *   amount: float,
     *   currency?: string,
     *   payCurrency: string,
     *   description?: string,
     *   ipnCallbackUrl: string,
     * } $data
     * @return array{
     *   paymentId: string,
     *   paymentStatus: string,
     *   payAddress: string,
     *   priceAmount: float,
     *   priceCurrency: string,
     *   payAmount: float,
     *   payCurrency: string,
     *   network: string,
     *   qrCodeUrl: string,
     *   expirationEstimateDate: ?string,
     * }
     * @throws \Exception
     */
    public function createPayment(array $data): array
    {
        $payCurrency = self::mapCoinToPayCurrency($data['payCurrency'] ?? 'USDT');

        $payload = [
            'price_amount'      => (float) $data['amount'],
            'price_currency'    => strtolower($data['currency'] ?? 'usd'),
            'pay_currency'      => $payCurrency,
            'order_id'          => $data['orderId'],
            'order_description' => $data['description'] ?? '',
            'ipn_callback_url'  => $data['ipnCallbackUrl'],
        ];

        if ($this->isSandbox) {
            $payload['case'] = 'success';
        }

        $response = Http::timeout(15)
            ->withHeaders([
                'x-api-key'    => $this->apiKey,
                'Content-Type' => 'application/json',
            ])
            ->post("{$this->baseUrl}/payment", $payload);

        if (!$response->successful()) {
            Log::error('NOWPayments createPayment failed', [
                'status' => $response->status(),
                'body'   => $response->json(),
            ]);
            throw new \Exception('NOWPayments payment creation failed: ' . $response->body());
        }

        $json = $response->json();
        $paymentId = (string) ($json['payment_id'] ?? $json['id'] ?? '');
        $payAddress = (string) ($json['pay_address'] ?? '');
        $payAmount = (float) ($json['pay_amount'] ?? 0);

        if (empty($paymentId) || empty($payAddress)) {
            throw new \Exception('NOWPayments returned incomplete payment data: ' . json_encode($json));
        }

        // Generate QR code data URL for seamless scanning
        $qrCodeData = urlencode($payAddress);
        $qrCodeUrl = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data={$qrCodeData}&margin=10";

        return [
            'paymentId'              => $paymentId,
            'paymentStatus'          => (string) ($json['payment_status'] ?? 'waiting'),
            'payAddress'             => $payAddress,
            'priceAmount'            => (float) ($json['price_amount'] ?? $data['amount']),
            'priceCurrency'          => (string) ($json['price_currency'] ?? 'usd'),
            'payAmount'              => $payAmount,
            'payCurrency'            => strtoupper($json['pay_currency'] ?? $payCurrency),
            'network'                => (string) ($json['network'] ?? ''),
            'qrCodeUrl'              => $qrCodeUrl,
            'expirationEstimateDate' => $json['expiration_estimate_date'] ?? null,
        ];
    }

    /**
     * Retrieve status of a payment directly from NOWPayments.
     */
    public function getPaymentStatus(string $paymentId): ?array
    {
        try {
            $response = Http::timeout(10)
                ->withHeaders(['x-api-key' => $this->apiKey])
                ->get("{$this->baseUrl}/payment/{$paymentId}");

            if ($response->successful()) {
                return $response->json();
            }
        } catch (\Exception $e) {
            Log::warning('NOWPayments getPaymentStatus failed', [
                'payment_id' => $paymentId,
                'error'      => $e->getMessage(),
            ]);
        }

        return null;
    }

    /**
     * Get estimated price for an amount in target cryptocurrency.
     */
    public function getEstimatePrice(float $amount, string $currencyFrom = 'usd', string $currencyTo = 'usdttrc20'): ?float
    {
        try {
            $response = Http::timeout(10)
                ->withHeaders(['x-api-key' => $this->apiKey])
                ->get("{$this->baseUrl}/estimate", [
                    'amount'        => $amount,
                    'currency_from' => strtolower($currencyFrom),
                    'currency_to'   => strtolower($currencyTo),
                ]);

            if ($response->successful()) {
                $json = $response->json();
                return isset($json['estimated_amount']) ? (float) $json['estimated_amount'] : null;
            }
        } catch (\Exception $e) {
            Log::warning('NOWPayments getEstimatePrice failed', ['error' => $e->getMessage()]);
        }

        return null;
    }

    /**
     * Get list of currently supported currencies from NOWPayments.
     */
    public function getCurrencies(): array
    {
        try {
            $response = Http::timeout(10)
                ->withHeaders(['x-api-key' => $this->apiKey])
                ->get("{$this->baseUrl}/currencies");

            if ($response->successful()) {
                $json = $response->json();
                return $json['currencies'] ?? [];
            }
        } catch (\Exception $e) {
            Log::warning('NOWPayments getCurrencies failed', ['error' => $e->getMessage()]);
        }

        return ['usdttrc20', 'sol', 'btc', 'ltc', 'eth'];
    }

    /**
     * Verify a NOWPayments IPN webhook signature.
     * NOWPayments signs the sorted JSON payload with HMAC-SHA512 using your IPN secret.
     * Header: x-nowpayments-sig
     */
    public function verifyIpnSignature(string $rawPayload, string $signature): bool
    {
        if (empty($this->ipnSecret)) {
            if ($this->isSandbox) {
                Log::warning('NOWPayments IPN secret is empty, but SANDBOX mode is active — accepting webhook for testing.');
                return true;
            }
            Log::critical('NOWPayments IPN secret is not configured — rejecting all incoming webhooks. Set NOWPAYMENTS_IPN_SECRET in .env.');
            return false;
        }

        $data = json_decode($rawPayload, true);
        if (!is_array($data)) {
            return false;
        }

        // NOWPayments requires keys to be sorted before HMAC
        ksort($data);
        $sorted = json_encode($data);

        $expected = hash_hmac('sha512', $sorted, $this->ipnSecret);
        return hash_equals($expected, strtolower($signature));
    }
}
