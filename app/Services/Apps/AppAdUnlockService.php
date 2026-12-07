<?php

namespace Convoy\Services\Apps;

use Carbon\Carbon;
use Convoy\Models\AppAdUnlock;
use Convoy\Models\AppAdUnlockSession;
use Convoy\Models\Server;
use Convoy\Models\User;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * 3-link Shrinkme.io anti-bypass unlock gate for Free-tier 1-click app installs
 * (e.g. Incus Discord Bot + VMGuard). Paid VPSes and Root Admins are exempt.
 */
class AppAdUnlockService
{
    public const DEFAULT_LINKS_REQUIRED = 3;

    public function isExempt(User $user, ?Server $server = null, string $appKey = AppAdUnlock::APP_INCUS_BOT): bool
    {
        if ($user->root_admin) {
            return true;
        }

        if ($server !== null && $server->hasPaidTier()) {
            return true;
        }

        if ($server === null && $appKey === AppAdUnlock::APP_WEBSITE_BUILDER) {
            if ($user->is_reseller || $user->servers()->where('plan_tier', 'paid')->exists()) {
                return true;
            }
        }

        return false;
    }

    public function findOrCreateUnlock(User $user, ?Server $server, string $appKey = AppAdUnlock::APP_INCUS_BOT): AppAdUnlock
    {
        $query = AppAdUnlock::query()
            ->where('user_id', $user->id)
            ->where('app_key', $appKey);

        if ($server !== null) {
            $query->where('server_id', $server->id);
        } else {
            $query->whereNull('server_id')->whereNull('consumed_at');
        }

        $existing = $query->latest('id')->first();
        if ($existing) {
            return $existing;
        }

        return AppAdUnlock::create([
            'user_id'         => $user->id,
            'server_id'       => $server?->id,
            'app_key'         => $appKey,
            'links_completed' => 0,
            'links_required'  => self::DEFAULT_LINKS_REQUIRED,
        ]);
    }

    public function getUnlockStatus(User $user, ?Server $server, string $appKey = AppAdUnlock::APP_INCUS_BOT): array
    {
        if ($this->isExempt($user, $server, $appKey)) {
            return [
                'required'       => false,
                'unlocked'       => true,
                'completed'      => self::DEFAULT_LINKS_REQUIRED,
                'links_required' => self::DEFAULT_LINKS_REQUIRED,
                'remaining'      => 0,
                'display'        => self::DEFAULT_LINKS_REQUIRED . '/' . self::DEFAULT_LINKS_REQUIRED,
                'reason'         => $user->root_admin ? 'admin' : 'paid_tier',
                'active_session' => null,
            ];
        }

        $unlock = $this->findOrCreateUnlock($user, $server, $appKey);
        $completed = min($unlock->links_required, max(0, (int) $unlock->links_completed));
        $remaining = max(0, $unlock->links_required - $completed);

        $latestSession = AppAdUnlockSession::where('unlock_id', $unlock->id)
            ->latest('id')
            ->first();

        return [
            'required'       => true,
            'unlocked'       => $unlock->isUnlocked(),
            'completed'      => $completed,
            'links_required' => (int) $unlock->links_required,
            'remaining'      => $remaining,
            'display'        => "{$completed}/{$unlock->links_required}",
            'unlocked_at'    => $unlock->unlocked_at?->toIso8601String(),
            'reason'         => 'free_tier',
            'active_session' => $latestSession ? [
                'session_id'  => $latestSession->id,
                'status'      => $latestSession->status,
                'step_number' => $latestSession->step_number,
                'is_claimed'  => $latestSession->status === AppAdUnlockSession::STATUS_CLAIMED,
                'is_expired'  => $latestSession->isExpired(),
            ] : null,
        ];
    }

    /**
     * Start the next Shrinkme.io verification link (1/3, 2/3, or 3/3) for unlocking an app.
     */
    public function startSession(
        User $user,
        ?Server $server,
        string $appKey,
        Request $request,
        ?string $clientNonce = null,
    ): array {
        if ($server !== null && $server->user_id !== $user->id && !$user->root_admin) {
            throw new Exception('Unauthorized: You do not own this server.');
        }

        if ($this->isExempt($user, $server, $appKey)) {
            throw new Exception('This feature is already unlocked and does not require sponsored links.');
        }

        $unlock = $this->findOrCreateUnlock($user, $server, $appKey);
        if ($unlock->isUnlocked()) {
            throw new Exception('This app is already unlocked for this server.');
        }

        $stepNumber = min($unlock->links_required, max(1, ((int) $unlock->links_completed) + 1));
        $clientNonceHash = !empty($clientNonce) ? hash('sha256', $clientNonce) : null;

        $recent = AppAdUnlockSession::where('unlock_id', $unlock->id)
            ->where('step_number', $stepNumber)
            ->where('status', AppAdUnlockSession::STATUS_PENDING)
            ->where('started_at', '>=', Carbon::now()->subSeconds(45))
            ->where('expires_at', '>', Carbon::now())
            ->first();

        if ($recent) {
            if ($clientNonceHash) {
                $recent->update(['client_nonce_hash' => $clientNonceHash]);
            }

            return [
                'session_id'         => $recent->id,
                'token'              => $recent->token,
                'session_type'       => 'app_unlock',
                'step_number'        => $recent->step_number,
                'links_required'     => $unlock->links_required,
                'shrinkme_url'       => $recent->shrinkme_url ?: $recent->destination_url,
                'expires_in_seconds' => (int) max(0, Carbon::parse($recent->expires_at)->getTimestamp() - Carbon::now()->getTimestamp()),
                'started_at'         => $recent->started_at->toIso8601String(),
            ];
        }

        $token = Str::random(48);
        $sig   = hash_hmac('sha256', "app_unlock|{$token}|{$unlock->id}|{$user->id}", config('app.key'));

        $baseUrl        = rtrim((string) config('app.url', url('/')), '/');
        $destinationUrl = "{$baseUrl}/activity/claim?session={$token}&sig={$sig}";

        $shrinkmeApiKey  = DB::table('settings')->where('key', 'shrinkme_api_key')->value('value')
            ?: config('services.shrinkme.api_key', '');
        $shrinkmeEnabled = DB::table('settings')->where('key', 'shrinkme_enabled')->value('value');
        $isEnabled       = $shrinkmeEnabled !== 'false' && $shrinkmeEnabled !== '0';

        $shortUrl = null;
        if (!empty($shrinkmeApiKey) && $isEnabled) {
            try {
                $apiUrl = 'https://shrinkme.io/api?api=' . urlencode((string) $shrinkmeApiKey) . '&url=' . urlencode($destinationUrl);
                $resp   = Http::timeout(6)->get($apiUrl);
                if ($resp->successful()) {
                    $json = $resp->json();
                    if (!empty($json['status']) && $json['status'] === 'success' && !empty($json['shortenedUrl'])) {
                        $shortUrl = $json['shortenedUrl'];
                    }
                }
            } catch (\Throwable $e) {
                Log::warning('AppAdUnlockService: Shrinkme API generation failed, falling back to direct URL: ' . $e->getMessage());
            }
        }

        if (!$shortUrl) {
            $shortUrl = $destinationUrl;
        }

        $session = AppAdUnlockSession::create([
            'unlock_id'         => $unlock->id,
            'user_id'           => $user->id,
            'server_id'         => $server?->id,
            'app_key'           => $appKey,
            'step_number'       => $stepNumber,
            'token'             => $token,
            'client_nonce_hash' => $clientNonceHash,
            'shrinkme_url'      => $shortUrl,
            'destination_url'   => $destinationUrl,
            'status'            => AppAdUnlockSession::STATUS_PENDING,
            'ip_address'        => $request->ip(),
            'user_agent'        => substr((string) $request->userAgent(), 0, 500),
            'started_at'        => Carbon::now(),
            'expires_at'        => Carbon::now()->addMinutes(15),
        ]);

        return [
            'session_id'         => $session->id,
            'token'              => $session->token,
            'session_type'       => 'app_unlock',
            'step_number'        => $session->step_number,
            'links_required'     => $unlock->links_required,
            'shrinkme_url'       => $session->shrinkme_url,
            'expires_in_seconds' => 900,
            'started_at'         => $session->started_at->toIso8601String(),
        ];
    }

    public function hasToken(string $token): bool
    {
        return AppAdUnlockSession::where('token', $token)->exists();
    }

    public function recordLanding(string $token, string $sig, User $user, Request $request): array
    {
        /** @var AppAdUnlockSession $session */
        $session = AppAdUnlockSession::where('token', $token)->firstOrFail();

        if ($session->user_id !== $user->id) {
            throw new Exception('Unauthorized: Verification session belongs to a different user account.');
        }

        $expectedSig = hash_hmac('sha256', "app_unlock|{$token}|{$session->unlock_id}|{$user->id}", config('app.key'));
        if (!hash_equals($expectedSig, $sig)) {
            throw new Exception('Invalid or tampered security signature.');
        }

        if ($session->status !== AppAdUnlockSession::STATUS_PENDING) {
            return ['landed' => false, 'already_consumed' => true];
        }

        if ($session->isExpired()) {
            $session->update(['status' => AppAdUnlockSession::STATUS_EXPIRED]);
            throw new Exception('Security Error: This verification link has expired.');
        }

        $currentIp = $request->ip();
        if (!empty($session->ip_address) && $currentIp && !in_array($currentIp, ['127.0.0.1', '::1', 'localhost'], true)) {
            if ($session->ip_address !== $currentIp) {
                $session->update(['status' => AppAdUnlockSession::STATUS_BYPASSED_REJECTED]);
                throw new Exception('Verification Failed: Network environment mismatch. Please complete the link on the same device/network.');
            }
        }

        $shrinkmeEnabled = DB::table('settings')->where('key', 'shrinkme_enabled')->value('value');
        $shrinkmeActive  = ($shrinkmeEnabled !== 'false' && $shrinkmeEnabled !== '0');
        $shrinkmeApiKey  = DB::table('settings')->where('key', 'shrinkme_api_key')->value('value')
            ?: config('services.shrinkme.api_key', '');

        if ($shrinkmeActive && !empty($shrinkmeApiKey)) {
            $referrerToCheck = strtolower((string) ($request->input('navigation_referrer') ?: $request->header('referer', '')));
            foreach (['bypass.city', 'thebypasser.com', 'linkvertise-bypass', 'sub2unlock', 'bypass-links.com', 'adlinkfly-bypass', 'direct-bypass'] as $bypassDomain) {
                if ($referrerToCheck && str_contains($referrerToCheck, $bypassDomain)) {
                    $session->update([
                        'status'        => AppAdUnlockSession::STATUS_BYPASSED_REJECTED,
                        'claim_referer' => substr($referrerToCheck, 0, 512),
                    ]);
                    throw new Exception('Verification Failed: Bypass tool access detected. Please complete the sponsored link naturally.');
                }
            }
        }

        $session->update([
            'shrinkme_landed_at' => Carbon::now(),
            'claim_referer'      => substr(strtolower((string) $request->header('referer', '')), 0, 512),
        ]);

        $minSeconds = (int) (DB::table('settings')->where('key', 'shrinkme_min_seconds')->value('value')
            ?: config('services.shrinkme.min_seconds', 20));
        $elapsed   = (int) max(0, Carbon::now()->getTimestamp() - Carbon::parse($session->started_at)->getTimestamp());
        $remaining = (int) max(0, $minSeconds - $elapsed);

        $turnstileEnabledVal = DB::table('settings')->where('key', 'turnstile_enabled')->value('value');
        $turnstileActive = $turnstileEnabledVal !== null
            ? ($turnstileEnabledVal === 'true' || $turnstileEnabledVal === '1')
            : (bool) config('services.turnstile.enabled', true);
        $turnstileSiteKey = DB::table('settings')->where('key', 'turnstile_site_key')->value('value')
            ?: config('services.turnstile.site_key', '1x00000000000000000000AA');

        return [
            'landed'             => true,
            'remaining_seconds'  => $remaining,
            'turnstile_enabled'  => $turnstileActive,
            'turnstile_site_key' => $turnstileSiteKey,
        ];
    }

    public function verifyCallback(string $token, string $sig, User $user, Request $request): array
    {
        /** @var AppAdUnlockSession $session */
        $session = AppAdUnlockSession::where('token', $token)->firstOrFail();

        if ($session->user_id !== $user->id) {
            throw new Exception('Unauthorized: Verification session belongs to a different user account.');
        }

        $expectedSig = hash_hmac('sha256', "app_unlock|{$token}|{$session->unlock_id}|{$user->id}", config('app.key'));
        if (!hash_equals($expectedSig, $sig)) {
            throw new Exception('Invalid or tampered security signature.');
        }

        if ($session->status === AppAdUnlockSession::STATUS_CLAIMED) {
            $unlock = $session->unlock;
            $completed = $unlock ? (int) $unlock->links_completed : $session->step_number;
            $required  = $unlock ? (int) $unlock->links_required : self::DEFAULT_LINKS_REQUIRED;
            return [
                'success'          => true,
                'auto_granted'     => true,
                'already_claimed'  => true,
                'session_type'     => 'app_unlock',
                'step_number'      => $session->step_number,
                'step_completed'   => $completed,
                'required'         => $required,
                'remaining'        => max(0, $required - $completed),
                'restored'         => $completed >= $required,
                'progress_display' => "{$completed}/{$required}",
                'server_id'        => $session->server_id ?? 0,
                'message'          => $completed >= $required
                    ? 'All 3/3 sponsored links verified! Your Incus Bot installer is now unlocked.'
                    : "Link {$completed}/{$required} already verified!",
            ];
        }

        if ($session->status === AppAdUnlockSession::STATUS_BYPASSED_REJECTED) {
            throw new Exception('Verification Failed: Security integrity validation failed.');
        }

        if ($session->isExpired()) {
            $session->update(['status' => AppAdUnlockSession::STATUS_EXPIRED]);
            throw new Exception('Security Error: This verification link has expired.');
        }

        // Client nonce check when supplied at session start
        if (!empty($session->client_nonce_hash)) {
            $providedNonce = (string) $request->input('client_nonce', '');
            if ($providedNonce === '' || !hash_equals($session->client_nonce_hash, hash('sha256', $providedNonce))) {
                throw new Exception('Verification Failed: Please keep the dashboard tab open while completing the sponsored link.');
            }
        }

        // Turnstile check when active
        $turnstileEnabledVal = DB::table('settings')->where('key', 'turnstile_enabled')->value('value');
        $turnstileActive = $turnstileEnabledVal !== null
            ? ($turnstileEnabledVal === 'true' || $turnstileEnabledVal === '1')
            : (bool) config('services.turnstile.enabled', true);
        $turnstileSecretKey = DB::table('settings')->where('key', 'turnstile_secret_key')->value('value')
            ?: config('services.turnstile.secret_key', '1x0000000000000000000000000000000AA');

        if ($turnstileActive && !empty($turnstileSecretKey)) {
            $turnstileToken = $request->input('turnstile_token') ?: $request->input('cf-turnstile-response');
            if (empty($turnstileToken)) {
                throw new Exception('Verification Failed: Security challenge token is missing. Please complete the security check.');
            }
            $cfResponse = Http::asForm()->timeout(6)->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                'secret'   => $turnstileSecretKey,
                'response' => $turnstileToken,
                'remoteip' => $request->ip(),
            ]);
            if (!$cfResponse->successful() || !$cfResponse->json('success')) {
                throw new Exception('Verification Failed: Security challenge failed or expired. Please try again.');
            }
        }

        // Minimum elapsed time floor
        $minSeconds = (int) (DB::table('settings')->where('key', 'shrinkme_min_seconds')->value('value')
            ?: config('services.shrinkme.min_seconds', 20));
        $elapsed = (int) max(0, Carbon::now()->getTimestamp() - Carbon::parse($session->started_at)->getTimestamp());
        if ($elapsed < $minSeconds) {
            $remaining = $minSeconds - $elapsed;
            throw new Exception("Verification in progress: Please wait {$remaining} seconds to finalize verification.");
        }

        // Shrinkme landing stamp check
        $shrinkmeEnabled = DB::table('settings')->where('key', 'shrinkme_enabled')->value('value');
        $shrinkmeActive  = ($shrinkmeEnabled !== 'false' && $shrinkmeEnabled !== '0');
        $shrinkmeApiKey  = DB::table('settings')->where('key', 'shrinkme_api_key')->value('value')
            ?: config('services.shrinkme.api_key', '');

        if ($shrinkmeActive && !empty($shrinkmeApiKey) && empty($session->shrinkme_landed_at)) {
            $session->update(['status' => AppAdUnlockSession::STATUS_BYPASSED_REJECTED]);
            throw new Exception('Verification Failed: This link must be opened through the dashboard and completed via the sponsored page.');
        }

        return DB::transaction(function () use ($session, $user) {
            /** @var AppAdUnlockSession $freshSession */
            $freshSession = AppAdUnlockSession::lockForUpdate()->findOrFail($session->id);
            /** @var AppAdUnlock $unlock */
            $unlock = AppAdUnlock::lockForUpdate()->findOrFail($freshSession->unlock_id);

            if ($freshSession->status !== AppAdUnlockSession::STATUS_CLAIMED) {
                $freshSession->update([
                    'status'      => AppAdUnlockSession::STATUS_CLAIMED,
                    'verified_at' => Carbon::now(),
                    'claimed_at'  => Carbon::now(),
                ]);

                $completed = min((int) $unlock->links_required, ((int) $unlock->links_completed) + 1);
                $updates = ['links_completed' => $completed];
                if ($completed >= (int) $unlock->links_required && $unlock->unlocked_at === null) {
                    $updates['unlocked_at'] = Carbon::now();
                }
                $unlock->update($updates);
            }

            $completed = (int) $unlock->links_completed;
            $required  = (int) $unlock->links_required;
            $remaining = max(0, $required - $completed);
            $unlocked  = $completed >= $required;

            return [
                'success'          => true,
                'auto_granted'     => true,
                'session_type'     => 'app_unlock',
                'step_number'      => $freshSession->step_number,
                'step_completed'   => $completed,
                'required'         => $required,
                'remaining'        => $remaining,
                'next_step'        => $unlocked ? null : ($completed + 1),
                'restored'         => $unlocked,
                'progress_display' => "{$completed}/{$required}",
                'server_id'        => $freshSession->server_id ?? 0,
                'status'           => 'claimed',
                'message'          => $unlocked
                    ? 'All 3/3 sponsored links complete! Incus Discord Bot auto-installer is now unlocked — return to your previous tab to install.'
                    : "Link {$completed}/{$required} complete! Return to your previous tab and open Link " . ($completed + 1) . ' to continue.',
            ];
        });
    }

    public function bindPreDeployUnlockToServer(User $user, Server $server, string $appKey = AppAdUnlock::APP_INCUS_BOT): void
    {
        if ($this->isExempt($user, $server)) {
            return;
        }

        $unlock = AppAdUnlock::where('user_id', $user->id)
            ->whereNull('server_id')
            ->where('app_key', $appKey)
            ->whereNull('consumed_at')
            ->whereNotNull('unlocked_at')
            ->latest('id')
            ->first();

        if ($unlock) {
            $unlock->update([
                'server_id'   => $server->id,
                'consumed_at' => Carbon::now(),
            ]);
        }
    }
}
