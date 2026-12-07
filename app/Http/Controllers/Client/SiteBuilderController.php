<?php

namespace Convoy\Http\Controllers\Client;

use Carbon\Carbon;
use Convoy\Http\Controllers\Controller;
use Convoy\Models\AppAdUnlock;
use Convoy\Models\SiteFormSubmission;
use Convoy\Models\User;
use Convoy\Models\UserSite;
use Convoy\Services\Apps\AppAdUnlockService;
use Convoy\Services\Sites\CloudflareSitesService;
use Convoy\Services\Sites\ImageKitService;
use Convoy\Services\Sites\SiteTemplateRegistry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class SiteBuilderController extends Controller
{
    public function __construct(
        private SiteTemplateRegistry $registry,
        private CloudflareSitesService $cloudflare,
        private ImageKitService $imagekit,
        private AppAdUnlockService $adUnlock,
    ) {}

    /**
     * Public template catalog for unauthenticated ad-landing gallery (/templates).
     */
    public function publicTemplates(): JsonResponse
    {
        return response()->json([
            'success'   => true,
            'templates' => $this->registry->all(),
            'config'    => [
                'base_domain'  => $this->cloudflare->baseDomain(),
                'cname_target' => $this->cloudflare->cnameTarget(),
            ],
        ]);
    }

    /**
     * List user's sites, available templates, Shrinkme unlock state, and media/domain config.
     */
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $sites = UserSite::where('user_id', $user->id)
            ->orderByDesc('updated_at')
            ->get()
            ->map(fn (UserSite $s) => $this->formatSite($s))
            ->values();

        $customDomainCount = UserSite::where('user_id', $user->id)
            ->whereNotNull('custom_domain')
            ->count();

        return response()->json([
            'success'   => true,
            'sites'     => $sites,
            'templates' => $this->registry->all(),
            'ad_unlock' => $this->adUnlock->getUnlockStatus($user, null, AppAdUnlock::APP_WEBSITE_BUILDER),
            'limits'    => [
                'max_custom_domains'  => 1,
                'used_custom_domains' => $customDomainCount,
            ],
            'config'    => [
                'base_domain'       => $this->cloudflare->baseDomain(),
                'cname_target'      => $this->cloudflare->cnameTarget(),
                'kv_configured'     => $this->cloudflare->isKvConfigured(),
                'saas_configured'   => $this->cloudflare->isSaasConfigured(),
                'b2_configured'     => $this->imagekit->isConfigured(),
                'media_configured'  => $this->imagekit->isConfigured(),
            ],
        ]);
    }

    public function getUnlockStatus(Request $request): JsonResponse
    {
        return response()->json([
            'success'   => true,
            'ad_unlock' => $this->adUnlock->getUnlockStatus($request->user(), null, AppAdUnlock::APP_WEBSITE_BUILDER),
        ]);
    }

    public function startUnlock(Request $request): JsonResponse
    {
        $request->validate([
            'client_nonce' => 'nullable|string|max:128',
        ]);

        try {
            $data = $this->adUnlock->startSession(
                $request->user(),
                null,
                AppAdUnlock::APP_WEBSITE_BUILDER,
                $request,
                $request->input('client_nonce'),
            );

            return response()->json([
                'success' => true,
                'data'    => $data,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Create a new draft site from a template + optional preset.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'template_id' => 'required|string|max:64',
            'preset_id'   => 'nullable|string|max:64',
            'slug'        => 'required|string|max:63',
        ]);

        try {
            $slug = $this->cloudflare->validateSlug($validated['slug']);
        } catch (\Throwable $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }

        if (UserSite::where('slug', $slug)->exists()) {
            return response()->json([
                'success' => false,
                'message' => "Subdomain '{$slug}.{$this->cloudflare->baseDomain()}' is already taken.",
            ], 422);
        }

        $initialConfig = $this->registry->resolveInitialConfig(
            $validated['template_id'],
            $validated['preset_id'] ?? null,
        );

        $site = UserSite::create([
            'user_id'      => $user->id,
            'uuid'         => (string) Str::uuid(),
            'template_id'  => $validated['template_id'],
            'preset_id'    => $validated['preset_id'] ?? null,
            'slug'         => $slug,
            'status'       => UserSite::STATUS_DRAFT,
            'draft_config' => $initialConfig,
        ]);

        return response()->json([
            'success' => true,
            'site'    => $this->formatSite($site),
        ], 201);
    }

    /**
     * Save draft JSON (validated strictly against the template schema).
     */
    public function update(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        $validated = $request->validate([
            'draft_config' => 'required|array',
            'slug'         => 'nullable|string|max:63',
        ]);

        $oldSlugHost = null;
        if (!empty($validated['slug']) && strtolower(trim($validated['slug'])) !== $site->slug) {
            try {
                $newSlug = $this->cloudflare->validateSlug($validated['slug']);
            } catch (\Throwable $e) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }

            if (UserSite::where('slug', $newSlug)->where('id', '!=', $site->id)->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => "Subdomain '{$newSlug}.{$this->cloudflare->baseDomain()}' is already taken.",
                ], 422);
            }

            $oldSlugHost = $site->getDefaultHostname($this->cloudflare->baseDomain());
            $site->slug = $newSlug;
        }

        $cleanConfig = $this->registry->sanitizeConfig($site->template_id, $validated['draft_config']);
        $site->draft_config = $cleanConfig;
        $site->save();

        if ($oldSlugHost && $site->status === UserSite::STATUS_PUBLISHED) {
            $this->cloudflare->removeFromKv($oldSlugHost);
            $this->cloudflare->publishToKv($site);
        }

        return response()->json([
            'success' => true,
            'site'    => $this->formatSite($site->fresh()),
        ]);
    }

    /**
     * Publish draft JSON to Cloudflare KV. Requires one-time 3-link Shrinkme unlock
     * on first publish (exempt for admins, resellers, and paid VPS owners).
     */
    public function publish(Request $request, string $uuid): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $site = $this->findOwnedSite($user, $uuid);

        if ($site->status === UserSite::STATUS_SUSPENDED) {
            return response()->json([
                'success' => false,
                'message' => 'This site has been suspended by an administrator.',
            ], 403);
        }

        // One-time Shrinkme unlock gate on initial activation/publish
        $firstPublish = $site->published_at === null;
        if ($firstPublish) {
            $unlockStatus = $this->adUnlock->getUnlockStatus($user, null, AppAdUnlock::APP_WEBSITE_BUILDER);
            if (!$unlockStatus['unlocked']) {
                return response()->json([
                    'success'   => false,
                    'requires_unlock' => true,
                    'ad_unlock' => $unlockStatus,
                    'message'   => "Complete all {$unlockStatus['links_required']} sponsored links ({$unlockStatus['display']}) to publish your website.",
                ], 402);
            }
        }

        $cleanConfig = $this->registry->sanitizeConfig($site->template_id, $site->draft_config ?? []);

        $site->draft_config = $cleanConfig;
        $site->published_config = $cleanConfig;
        $site->status = UserSite::STATUS_PUBLISHED;
        $site->published_at = $site->published_at ?? Carbon::now();
        $site->save();

        try {
            $this->cloudflare->publishToKv($site);
        } catch (\Throwable $e) {
            Log::error('SiteBuilderController: KV publish failed', [
                'site_id' => $site->id,
                'error'   => $e->getMessage(),
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Saved locally, but Cloudflare KV publish failed: ' . $e->getMessage(),
            ], 502);
        }

        if ($firstPublish && !$this->adUnlock->isExempt($user, null, AppAdUnlock::APP_WEBSITE_BUILDER)) {
            $unlock = AppAdUnlock::where('user_id', $user->id)
                ->whereNull('server_id')
                ->where('app_key', AppAdUnlock::APP_WEBSITE_BUILDER)
                ->whereNull('consumed_at')
                ->whereNotNull('unlocked_at')
                ->latest('id')
                ->first();
            if ($unlock) {
                $unlock->update(['consumed_at' => Carbon::now()]);
            }
        }

        return response()->json([
            'success' => true,
            'site'    => $this->formatSite($site->fresh()),
        ]);
    }

    public function unpublish(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        $this->cloudflare->removeFromKv($site->getDefaultHostname($this->cloudflare->baseDomain()));
        if ($site->custom_domain) {
            $this->cloudflare->removeFromKv($site->custom_domain);
        }

        $site->update(['status' => UserSite::STATUS_DRAFT]);

        return response()->json([
            'success' => true,
            'site'    => $this->formatSite($site->fresh()),
        ]);
    }

    public function destroy(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        $this->cloudflare->removeFromKv($site->getDefaultHostname($this->cloudflare->baseDomain()));
        if ($site->custom_domain) {
            $this->cloudflare->removeFromKv($site->custom_domain);
        }
        if ($site->cf_hostname_id) {
            $this->cloudflare->deleteCustomHostname($site->cf_hostname_id);
        }

        $site->delete();

        return response()->json(['success' => true]);
    }

    /**
     * Link a custom domain (1 per user). Checks DNS CNAME BEFORE calling Cloudflare for SaaS
     * to protect the 100 free Custom Hostname slots.
     */
    public function attachDomain(Request $request, string $uuid): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $site = $this->findOwnedSite($user, $uuid);

        $validated = $request->validate([
            'domain' => 'required|string|max:255',
        ]);

        try {
            $domain = $this->cloudflare->validateCustomDomain($validated['domain']);
        } catch (\Throwable $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }

        // Enforce 1 custom domain per user across all their sites
        $otherUsed = UserSite::where('user_id', $user->id)
            ->where('id', '!=', $site->id)
            ->whereNotNull('custom_domain')
            ->exists();
        if ($otherUsed) {
            return response()->json([
                'success' => false,
                'message' => 'Free accounts are limited to 1 linked custom domain. Unlink your existing custom domain first.',
            ], 422);
        }

        if (UserSite::where('custom_domain', $domain)->where('id', '!=', $site->id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'This custom domain is already linked to another site.',
            ], 422);
        }

        // Clean up previous domain on this site if switching domains
        if ($site->custom_domain && $site->custom_domain !== $domain) {
            $this->cloudflare->removeFromKv($site->custom_domain);
            if ($site->cf_hostname_id) {
                $this->cloudflare->deleteCustomHostname($site->cf_hostname_id);
            }
            $site->cf_hostname_id = null;
            $site->custom_domain_verified_at = null;
        }

        $dnsCheck = $this->cloudflare->checkDnsCname($domain);

        $site->custom_domain = $domain;
        $site->custom_domain_requested_at = Carbon::now();
        $site->custom_domain_error = null;

        if ($dnsCheck['matched'] && $this->cloudflare->isSaasConfigured()) {
            try {
                $cf = $this->cloudflare->registerCustomHostname($domain);
                $site->cf_hostname_id = $cf['id'];
                $site->custom_domain_status = ($cf['status'] === 'active' && $cf['ssl_status'] === 'active')
                    ? UserSite::DOMAIN_ACTIVE
                    : UserSite::DOMAIN_VERIFYING;
                if ($site->custom_domain_status === UserSite::DOMAIN_ACTIVE) {
                    $site->custom_domain_verified_at = Carbon::now();
                }
            } catch (\Throwable $e) {
                $site->custom_domain_status = UserSite::DOMAIN_ERROR;
                $site->custom_domain_error = $e->getMessage();
            }
        } else {
            $site->custom_domain_status = UserSite::DOMAIN_PENDING_DNS;
        }

        $site->save();

        if ($site->custom_domain_status === UserSite::DOMAIN_ACTIVE && $site->status === UserSite::STATUS_PUBLISHED) {
            $this->cloudflare->publishToKv($site);
        }

        return response()->json([
            'success'   => true,
            'site'      => $this->formatSite($site->fresh()),
            'dns_check' => $dnsCheck,
        ]);
    }

    /**
     * Re-check DNS CNAME propagation and/or refresh Cloudflare SSL provisioning status.
     */
    public function verifyDomain(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        if (!$site->custom_domain) {
            return response()->json(['success' => false, 'message' => 'No custom domain attached.'], 400);
        }

        $dnsCheck = $this->cloudflare->checkDnsCname($site->custom_domain);
        if (!$dnsCheck['matched']) {
            $site->update([
                'custom_domain_status' => UserSite::DOMAIN_PENDING_DNS,
                'custom_domain_error'  => "CNAME for {$site->custom_domain} does not point to {$dnsCheck['expected']} yet.",
            ]);

            return response()->json([
                'success'   => true,
                'site'      => $this->formatSite($site->fresh()),
                'dns_check' => $dnsCheck,
            ]);
        }

        if (!$this->cloudflare->isSaasConfigured()) {
            return response()->json([
                'success' => false,
                'message' => 'Cloudflare for SaaS is not configured on this panel.',
            ], 503);
        }

        try {
            if (!$site->cf_hostname_id) {
                $cf = $this->cloudflare->registerCustomHostname($site->custom_domain);
                $site->cf_hostname_id = $cf['id'];
                $isActive = ($cf['status'] === 'active' && $cf['ssl_status'] === 'active');
                $site->custom_domain_status = $isActive ? UserSite::DOMAIN_ACTIVE : UserSite::DOMAIN_VERIFYING;
                $site->custom_domain_error = !empty($cf['verification_errors']) ? implode('; ', $cf['verification_errors']) : null;
            } else {
                $cfStatus = $this->cloudflare->getCustomHostnameStatus($site->cf_hostname_id);
                $isActive = $cfStatus['is_active'];
                $site->custom_domain_status = $isActive ? UserSite::DOMAIN_ACTIVE : UserSite::DOMAIN_VERIFYING;
                $site->custom_domain_error = $cfStatus['error'];
            }

            if ($site->custom_domain_status === UserSite::DOMAIN_ACTIVE) {
                $site->custom_domain_verified_at = Carbon::now();
                $site->custom_domain_error = null;
            }
            $site->save();

            if ($site->custom_domain_status === UserSite::DOMAIN_ACTIVE && $site->status === UserSite::STATUS_PUBLISHED) {
                $this->cloudflare->publishToKv($site);
            }
        } catch (\Throwable $e) {
            $site->update([
                'custom_domain_status' => UserSite::DOMAIN_ERROR,
                'custom_domain_error'  => $e->getMessage(),
            ]);
        }

        return response()->json([
            'success'   => true,
            'site'      => $this->formatSite($site->fresh()),
            'dns_check' => $dnsCheck,
        ]);
    }

    public function unlinkDomain(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        if ($site->custom_domain) {
            $this->cloudflare->removeFromKv($site->custom_domain);
        }
        if ($site->cf_hostname_id) {
            $this->cloudflare->deleteCustomHostname($site->cf_hostname_id);
        }

        $site->update([
            'custom_domain'              => null,
            'custom_domain_status'       => UserSite::DOMAIN_NONE,
            'cf_hostname_id'             => null,
            'custom_domain_requested_at' => null,
            'custom_domain_verified_at'  => null,
            'custom_domain_error'        => null,
        ]);

        return response()->json([
            'success' => true,
            'site'    => $this->formatSite($site->fresh()),
        ]);
    }

    public function presignMediaUpload(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        $validated = $request->validate([
            'content_type' => 'required|string|max:64',
        ]);

        try {
            $data = $this->imagekit->createSignedImageUpload($site->uuid, $validated['content_type']);
            return response()->json([
                'success' => true,
                'upload'  => $data,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    public function submissions(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        $items = SiteFormSubmission::where('site_id', $site->id)
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(fn (SiteFormSubmission $sub) => [
                'id'           => $sub->id,
                'form_type'    => $sub->form_type,
                'sender_name'  => $sub->sender_name,
                'sender_email' => $sub->sender_email,
                'message'      => $sub->message,
                'payload'      => $sub->payload,
                'created_at'   => $sub->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'success'     => true,
            'submissions' => $items,
        ]);
    }

    /**
     * Public HMAC-signed webhook called by Cloudflare Worker /api/submit.
     */
    public function ingestSubmissionWebhook(Request $request, string $uuid): JsonResponse
    {
        $secret = trim((string) config('services.cloudflare_sites.submit_webhook_secret', ''));
        if ($secret === '') {
            return response()->json(['message' => 'Webhook ingest disabled.'], 503);
        }

        $sigHeader = (string) $request->header('X-Vertex-Site-Signature', '');
        $rawBody = $request->getContent();
        $expected = hash_hmac('sha256', $rawBody, $secret);

        if (!hash_equals($expected, strtolower($sigHeader))) {
            return response()->json(['message' => 'Invalid signature.'], 403);
        }

        $site = UserSite::where('uuid', $uuid)->first();
        if (!$site) {
            return response()->json(['message' => 'Site not found.'], 404);
        }

        $data = json_decode($rawBody, true) ?: [];
        SiteFormSubmission::create([
            'site_id'      => $site->id,
            'form_type'    => mb_substr((string) ($data['form_type'] ?? 'contact'), 0, 48),
            'sender_name'  => mb_substr((string) ($data['sender_name'] ?? ''), 0, 120),
            'sender_email' => mb_substr((string) ($data['sender_email'] ?? ''), 0, 190),
            'message'      => mb_substr((string) ($data['message'] ?? ''), 0, 2000),
            'payload'      => ['domain' => $data['domain'] ?? null],
            'ip_hash'      => $request->ip() ? hash('sha256', $request->ip()) : null,
            'created_at'   => Carbon::now(),
        ]);

        return response()->json(['ok' => true]);
    }

    private function findOwnedSite(User $user, string $uuid): UserSite
    {
        $query = UserSite::where('uuid', $uuid);
        if (!$user->root_admin) {
            $query->where('user_id', $user->id);
        }
        return $query->firstOrFail();
    }

    /**
     * @return array<string, mixed>
     */
    private function formatSite(UserSite $site): array
    {
        $baseDomain = $this->cloudflare->baseDomain();
        $defaultHostname = $site->getDefaultHostname($baseDomain);

        return [
            'uuid'                       => $site->uuid,
            'template_id'                => $site->template_id,
            'preset_id'                  => $site->preset_id,
            'slug'                       => $site->slug,
            'default_hostname'           => $defaultHostname,
            'default_url'                => "https://{$defaultHostname}",
            'custom_domain'              => $site->custom_domain,
            'custom_domain_url'          => $site->custom_domain ? "https://{$site->custom_domain}" : null,
            'custom_domain_status'       => $site->custom_domain_status,
            'custom_domain_error'        => $site->custom_domain_error,
            'custom_domain_requested_at' => $site->custom_domain_requested_at?->toIso8601String(),
            'custom_domain_verified_at'  => $site->custom_domain_verified_at?->toIso8601String(),
            'status'                     => $site->status,
            'draft_config'               => $site->draft_config,
            'published_config'           => $site->published_config,
            'published_at'               => $site->published_at?->toIso8601String(),
            'updated_at'                 => $site->updated_at?->toIso8601String(),
            'submissions_count'          => $site->submissions()->count(),
        ];
    }
}
