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
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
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

        return response()->json([
            'success'   => true,
            'sites'     => $sites,
            'templates' => $this->registry->all(),
            'ad_unlock' => $this->adUnlock->getUnlockStatus($user, null, AppAdUnlock::APP_WEBSITE_BUILDER),
            'limits'    => $this->computeLimits($user),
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

    /**
     * Live subdomain availability & policy check with smart alternative suggestions.
     */
    public function checkSlug(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $rawSlug = (string) $request->query('slug', '');
        $excludeUuid = trim((string) $request->query('exclude_uuid', ''));
        $baseDomain = $this->cloudflare->baseDomain();

        $excludeSite = null;
        if ($excludeUuid !== '') {
            $q = UserSite::where('uuid', $excludeUuid);
            if (!$user->root_admin) {
                $q->where('user_id', $user->id);
            }
            $excludeSite = $q->first();
        }

        $normalizedInput = strtolower(trim($rawSlug));
        if ($excludeSite && $excludeSite->slug && $normalizedInput === strtolower($excludeSite->slug)) {
            return response()->json([
                'available'   => true,
                'slug'        => $excludeSite->slug,
                'hostname'    => "{$excludeSite->slug}.{$baseDomain}",
                'reason'      => null,
                'suggestions' => [],
            ]);
        }

        $policy = $this->cloudflare->policy();
        $eval = $policy->evaluate($rawSlug, (bool) $user->root_admin, 3, 48);

        $isTakenFn = function (string $candidate) use ($excludeSite): bool {
            $q = UserSite::where('slug', $candidate);
            if ($excludeSite) {
                $q->where('id', '!=', $excludeSite->id);
            }
            return $q->exists();
        };

        if (!$eval['allowed']) {
            return response()->json([
                'available'   => false,
                'slug'        => $eval['slug'],
                'hostname'    => null,
                'reason'      => $eval['reason'],
                'suggestions' => $policy->suggestAlternatives($rawSlug, $isTakenFn, 4, (bool) $user->root_admin),
            ]);
        }

        if ($isTakenFn($eval['slug'])) {
            return response()->json([
                'available'   => false,
                'slug'        => $eval['slug'],
                'hostname'    => "{$eval['slug']}.{$baseDomain}",
                'reason'      => "Subdomain '{$eval['slug']}.{$baseDomain}' is already taken.",
                'suggestions' => $policy->suggestAlternatives($eval['slug'], $isTakenFn, 4, (bool) $user->root_admin),
            ]);
        }

        return response()->json([
            'available'   => true,
            'slug'        => $eval['slug'],
            'hostname'    => "{$eval['slug']}.{$baseDomain}",
            'reason'      => null,
            'suggestions' => [],
        ]);
    }

    /**
     * Spend 5 unclaimed valid Discord invites once to permanently unlock +1 extra
     * website/subdomain & custom domain slot for free users (cap: 2 total).
     */
    public function unlockSlot(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->root_admin || $user->is_reseller || $user->servers()->where('plan_tier', 'paid')->exists()) {
            return response()->json([
                'success' => false,
                'message' => 'Your account tier already includes expanded website slots.',
            ], 400);
        }

        if ((int) ($user->extra_site_slots ?? 0) >= 1) {
            return response()->json([
                'success' => false,
                'message' => 'You have already unlocked the maximum extra website slot (2/2).',
            ], 400);
        }

        $discordId = trim((string) ($user->discord_id ?? ''));
        if ($discordId === '') {
            return response()->json([
                'success' => false,
                'message' => 'Link your Discord account first to redeem 5 invites for a 2nd website slot.',
            ], 400);
        }

        $required = 5;

        try {
            DB::transaction(function () use ($user, $discordId, $required) {
                $lockedUser = User::where('id', $user->id)->lockForUpdate()->firstOrFail();
                if ((int) ($lockedUser->extra_site_slots ?? 0) >= 1) {
                    throw new \RuntimeException('Extra website slot is already unlocked.');
                }

                $unclaimedReal = 0;
                $unclaimedIds = collect();
                if (Schema::hasTable('discord_invited_users')) {
                    $query = DB::table('discord_invited_users')
                        ->where('inviter_discord_id', $discordId)
                        ->where('status', 'joined')
                        ->where('is_fake', false)
                        ->where(function ($q) {
                            $q->where('is_rejoin', false)->orWhereNull('is_rejoin');
                        })
                        ->whereNull('claimed_at');

                    $unclaimedIds = (clone $query)->limit($required)->pluck('discord_id');
                    $unclaimedReal = (clone $query)->count();
                }

                $bonusAvail = 0;
                if (Schema::hasTable('discord_bonus_rewards')) {
                    $bonusAvail = (int) (DB::table('discord_bonus_rewards')
                        ->where('discord_id', $discordId)
                        ->sum(DB::raw('GREATEST(0, CAST(bonus_invites AS SIGNED) - CAST(claimed_bonus_invites AS SIGNED))')) ?? 0);
                }

                $totalAvail = $unclaimedReal + $bonusAvail;
                if ($totalAvail < $required) {
                    throw new \RuntimeException("You need {$required} unclaimed valid Discord invites to unlock a 2nd website slot (currently {$totalAvail}/{$required}).");
                }

                $realToConsume = min($required, $unclaimedIds->count());
                if ($realToConsume > 0) {
                    DB::table('discord_invited_users')
                        ->whereIn('discord_id', $unclaimedIds->take($realToConsume))
                        ->update(['claimed_at' => Carbon::now(), 'updated_at' => Carbon::now()]);
                }

                $remaining = $required - $realToConsume;
                if ($remaining > 0 && Schema::hasTable('discord_bonus_rewards')) {
                    $bonusRows = DB::table('discord_bonus_rewards')
                        ->where('discord_id', $discordId)
                        ->whereRaw('bonus_invites > claimed_bonus_invites')
                        ->orderBy('id', 'asc')
                        ->lockForUpdate()
                        ->get();

                    foreach ($bonusRows as $bRow) {
                        $avail = max(0, (int) $bRow->bonus_invites - (int) $bRow->claimed_bonus_invites);
                        if ($avail <= 0) {
                            continue;
                        }
                        $take = min($remaining, $avail);
                        DB::table('discord_bonus_rewards')
                            ->where('id', $bRow->id)
                            ->increment('claimed_bonus_invites', $take);
                        $remaining -= $take;
                        if ($remaining <= 0) {
                            break;
                        }
                    }
                }

                $lockedUser->extra_site_slots = 1;
                $lockedUser->extra_site_unlocked_at = Carbon::now();
                $lockedUser->save();
            });
        } catch (\RuntimeException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }

        $freshUser = $user->fresh();
        return response()->json([
            'success' => true,
            'message' => 'Unlocked +1 website, subdomain & custom domain slot!',
            'limits'  => $this->computeLimits($freshUser),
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
     * Create a new draft site from a template + optional preset/config.
     * Subdomain slug is optional at creation time so users can edit first and claim on publish.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $limits = $this->computeLimits($user);
        if ($limits['max_sites'] !== null && $limits['used_sites'] >= $limits['max_sites']) {
            $msg = $limits['can_unlock_extra_with_invites']
                ? 'Free accounts include 1 website. Spend 5 unclaimed Discord invites to unlock a 2nd slot.'
                : "You have reached your limit of {$limits['max_sites']} website(s). Delete an existing site to create a new one.";
            return response()->json([
                'success' => false,
                'message' => $msg,
                'limits'  => $limits,
            ], 422);
        }

        $validated = $request->validate([
            'template_id'  => 'required|string|max:64',
            'preset_id'    => 'nullable|string|max:64',
            'slug'         => 'nullable|string|max:63',
            'draft_config' => 'nullable|array',
        ]);

        $slug = null;
        if (!empty($validated['slug']) && trim((string) $validated['slug']) !== '') {
            try {
                $slug = $this->cloudflare->validateSlug((string) $validated['slug'], (bool) $user->root_admin);
            } catch (\Throwable $e) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }

            if (UserSite::where('slug', $slug)->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => "Subdomain '{$slug}.{$this->cloudflare->baseDomain()}' is already taken.",
                ], 422);
            }
        }

        $initialConfig = $this->registry->resolveInitialConfig(
            $validated['template_id'],
            $validated['preset_id'] ?? null,
        );
        if (!empty($validated['draft_config']) && is_array($validated['draft_config'])) {
            $initialConfig = $this->registry->sanitizeConfig($validated['template_id'], $validated['draft_config']);
        }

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
            'limits'  => $this->computeLimits($user),
        ], 201);
    }

    /**
     * Save draft JSON (validated strictly against the template schema) and optionally claim/rename slug.
     */
    public function update(Request $request, string $uuid): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $site = $this->findOwnedSite($user, $uuid);

        $validated = $request->validate([
            'draft_config' => 'sometimes|required|array',
            'slug'         => 'nullable|string|max:63',
        ]);

        $oldSlugHost = null;
        if (array_key_exists('slug', $validated) && !empty($validated['slug']) && strtolower(trim((string) $validated['slug'])) !== strtolower((string) ($site->slug ?? ''))) {
            try {
                $newSlug = $this->cloudflare->validateSlug((string) $validated['slug'], (bool) $user->root_admin);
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

        if (isset($validated['draft_config'])) {
            $cleanConfig = $this->registry->sanitizeConfig($site->template_id, $validated['draft_config']);
            $site->draft_config = $cleanConfig;
        }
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
     * Claim subdomain (if provided/unclaimed) and publish draft JSON to Cloudflare KV.
     * Requires one-time 3-link Shrinkme unlock on first publish (exempt for admins, resellers, and paid VPS owners).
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

        $validated = $request->validate([
            'slug' => 'nullable|string|max:63',
        ]);

        $requestedSlug = isset($validated['slug']) ? trim((string) $validated['slug']) : '';
        $targetSlug = $site->slug;
        $oldSlugHost = null;

        if ($requestedSlug !== '' && strtolower($requestedSlug) !== strtolower((string) ($site->slug ?? ''))) {
            try {
                $targetSlug = $this->cloudflare->validateSlug($requestedSlug, (bool) $user->root_admin);
            } catch (\Throwable $e) {
                return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
            }

            if (UserSite::where('slug', $targetSlug)->where('id', '!=', $site->id)->exists()) {
                return response()->json([
                    'success' => false,
                    'message' => "Subdomain '{$targetSlug}.{$this->cloudflare->baseDomain()}' is already taken.",
                ], 422);
            }

            $oldSlugHost = $site->getDefaultHostname($this->cloudflare->baseDomain());
        }

        if (empty($targetSlug)) {
            return response()->json([
                'success' => false,
                'message' => 'Please choose a subdomain before publishing your website.',
            ], 422);
        }

        // One-time Shrinkme unlock gate on initial activation/publish
        $firstPublish = $site->published_at === null;
        if ($firstPublish) {
            $unlockStatus = $this->adUnlock->getUnlockStatus($user, null, AppAdUnlock::APP_WEBSITE_BUILDER);
            if (!$unlockStatus['unlocked']) {
                return response()->json([
                    'success'         => false,
                    'requires_unlock' => true,
                    'ad_unlock'       => $unlockStatus,
                    'message'         => "Complete all {$unlockStatus['links_required']} sponsored links ({$unlockStatus['display']}) to publish your website.",
                ], 402);
            }
        }

        $cleanConfig = $this->registry->sanitizeConfig($site->template_id, $site->draft_config ?? []);

        $site->slug = $targetSlug;
        $site->draft_config = $cleanConfig;
        $site->published_config = $cleanConfig;
        $site->status = UserSite::STATUS_PUBLISHED;
        $site->published_at = $site->published_at ?? Carbon::now();
        $site->save();

        try {
            if ($oldSlugHost) {
                $this->cloudflare->removeFromKv($oldSlugHost);
            }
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
            'limits'  => $this->computeLimits($user),
        ]);
    }

    public function unpublish(Request $request, string $uuid): JsonResponse
    {
        $site = $this->findOwnedSite($request->user(), $uuid);

        $defaultHost = $site->getDefaultHostname($this->cloudflare->baseDomain());
        if ($defaultHost) {
            $this->cloudflare->removeFromKv($defaultHost);
        }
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
        /** @var User $user */
        $user = $request->user();
        $site = $this->findOwnedSite($user, $uuid);

        $defaultHost = $site->getDefaultHostname($this->cloudflare->baseDomain());
        if ($defaultHost) {
            $this->cloudflare->removeFromKv($defaultHost);
        }
        if ($site->custom_domain) {
            $this->cloudflare->removeFromKv($site->custom_domain);
        }
        if ($site->cf_hostname_id) {
            $this->cloudflare->deleteCustomHostname($site->cf_hostname_id);
        }

        $site->delete();

        return response()->json([
            'success' => true,
            'limits'  => $this->computeLimits($user),
        ]);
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

        // Enforce custom domain limit per user across all their sites
        $limits = $this->computeLimits($user);
        $maxDomains = $limits['max_custom_domains'];
        $otherUsed = UserSite::where('user_id', $user->id)
            ->where('id', '!=', $site->id)
            ->whereNotNull('custom_domain')
            ->count();
        if ($maxDomains !== null && $otherUsed >= $maxDomains) {
            $msg = $limits['can_unlock_extra_with_invites']
                ? 'Free accounts are limited to 1 custom domain. Spend 5 unclaimed Discord invites on /sites to unlock a 2nd slot, or unlink your existing domain first.'
                : "Your account is limited to {$maxDomains} linked custom domain(s). Unlink an existing custom domain first.";
            return response()->json([
                'success' => false,
                'message' => $msg,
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
    private function computeLimits(User $user): array
    {
        $usedSites = UserSite::where('user_id', $user->id)->count();
        $claimedSubdomains = UserSite::where('user_id', $user->id)->whereNotNull('slug')->count();
        $usedCustomDomains = UserSite::where('user_id', $user->id)->whereNotNull('custom_domain')->count();

        $isPaid = $user->servers()->where('plan_tier', 'paid')->exists();
        $isReseller = (bool) ($user->is_reseller ?? false);
        $extraSlots = min(1, max(0, (int) ($user->extra_site_slots ?? 0)));

        if ($user->root_admin) {
            $tier = 'admin';
            $maxSites = null;
            $maxCustomDomains = null;
        } elseif ($isReseller) {
            $tier = 'reseller';
            $maxSites = 5;
            $maxCustomDomains = 2;
        } elseif ($isPaid) {
            $tier = 'paid';
            $maxSites = 5;
            $maxCustomDomains = 2;
        } else {
            $tier = 'free';
            $maxSites = 1 + $extraSlots;
            $maxCustomDomains = 1 + $extraSlots;
        }

        $unclaimedInvites = $this->countUnclaimedInvites($user);

        return [
            'tier'                          => $tier,
            'max_sites'                     => $maxSites,
            'used_sites'                    => $usedSites,
            'claimed_subdomains'            => $claimedSubdomains,
            'max_custom_domains'            => $maxCustomDomains,
            'used_custom_domains'           => $usedCustomDomains,
            'extra_site_unlocked'           => $extraSlots >= 1,
            'can_unlock_extra_with_invites' => $tier === 'free' && $extraSlots === 0,
            'unclaimed_invites'             => $unclaimedInvites,
            'invites_required_for_extra'    => 5,
            'discord_linked'                => !empty($user->discord_id),
        ];
    }

    private function countUnclaimedInvites(User $user): int
    {
        $discordId = trim((string) ($user->discord_id ?? ''));
        if ($discordId === '') {
            return 0;
        }

        $real = 0;
        if (Schema::hasTable('discord_invited_users')) {
            $real = DB::table('discord_invited_users')
                ->where('inviter_discord_id', $discordId)
                ->where('status', 'joined')
                ->where('is_fake', false)
                ->where(function ($q) {
                    $q->where('is_rejoin', false)->orWhereNull('is_rejoin');
                })
                ->whereNull('claimed_at')
                ->count();
        }

        $bonus = 0;
        if (Schema::hasTable('discord_bonus_rewards')) {
            $bonus = (int) (DB::table('discord_bonus_rewards')
                ->where('discord_id', $discordId)
                ->sum(DB::raw('GREATEST(0, CAST(bonus_invites AS SIGNED) - CAST(claimed_bonus_invites AS SIGNED))')) ?? 0);
        }

        return $real + $bonus;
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
            'default_url'                => $defaultHostname ? "https://{$defaultHostname}" : null,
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
