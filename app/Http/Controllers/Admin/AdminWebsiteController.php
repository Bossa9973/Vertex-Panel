<?php

namespace Convoy\Http\Controllers\Admin;

use Convoy\Facades\Activity;
use Convoy\Http\Controllers\ApiController;
use Convoy\Services\Website\WebsiteSyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminWebsiteController extends ApiController
{
    public function __construct(private WebsiteSyncService $websiteSync)
    {
    }

    public function index(Request $request): JsonResponse
    {
        if (!$request->user()?->hasAdminPermission('view_website')) {
            return response()->json(['success' => false, 'message' => 'Insufficient permissions.'], 403);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'content' => $this->websiteSync->getContent(),
                'sync' => $this->websiteSync->getSyncMeta(),
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        if (!$request->user()?->hasAdminPermission('manage_website')) {
            return response()->json(['success' => false, 'message' => 'Insufficient permissions.'], 403);
        }
        $validated = $request->validate([
            'pricing' => 'required|array',
            'pricing.basePlans' => 'required|array|min:1|max:10',
            'pricing.basePlans.*.id' => 'required|string|in:vps,container',
            'pricing.basePlans.*.label' => 'required|string|max:80',
            'pricing.basePlans.*.baseRamGb' => 'required|integer|min:1|max:1024',
            'pricing.basePlans.*.baseCpuValue' => 'required|numeric|min:0.25|max:10000',
            'pricing.basePlans.*.baseCpuUnit' => 'required|string|in:vCores,%',
            'pricing.basePlans.*.cpuStep' => 'required|numeric|min:0.1|max:1000',
            'pricing.basePlans.*.baseDiskGb' => 'required|integer|min:1|max:20000',
            'pricing.basePlans.*.sortOrder' => 'required|integer|min:0|max:1000',
            'pricing.basePlans.*.enabled' => 'required|boolean',

            'pricing.topupOffers' => 'required|array|min:1|max:20',
            'pricing.topupOffers.*.id' => 'required|string|regex:/^[a-z0-9][a-z0-9_-]{0,63}$/',
            'pricing.topupOffers.*.priceLabel' => 'required|string|max:32',
            'pricing.topupOffers.*.priceUsdCents' => 'required|integer|min:0|max:10000000',
            'pricing.topupOffers.*.bolts' => 'required|integer|min:0|max:100000000',
            'pricing.topupOffers.*.boltsLabel' => 'required|string|max:48',
            'pricing.topupOffers.*.bonusLabel' => 'required|string|max:64',
            'pricing.topupOffers.*.popular' => 'nullable|boolean',
            'pricing.topupOffers.*.isFree' => 'nullable|boolean',
            'pricing.topupOffers.*.sortOrder' => 'required|integer|min:0|max:1000',
            'pricing.topupOffers.*.enabled' => 'required|boolean',

            'pricing.resources' => 'required|array|min:1|max:30',
            'pricing.resources.*.id' => 'required|string|regex:/^[a-z0-9][a-z0-9_-]{0,63}$/',
            'pricing.resources.*.name' => 'required|string|max:64',
            'pricing.resources.*.unitLabel' => 'required|string|max:64',
            'pricing.resources.*.cost' => 'required|integer|min:0|max:10000000',
            'pricing.resources.*.appliesTo' => 'required|array|min:1|max:2',
            'pricing.resources.*.appliesTo.*' => 'required|string|in:vps,container',
            'pricing.resources.*.tone' => 'required|string|in:emerald,blue,indigo,sky,violet,cyan,amber',
            'pricing.resources.*.quickStep' => 'nullable|integer|min:1|max:100',
            'pricing.resources.*.sortOrder' => 'required|integer|min:0|max:1000',
            'pricing.resources.*.enabled' => 'required|boolean',

            'pricing.presets' => 'present|array|max:20',
            'pricing.presets.*.id' => 'required|string|regex:/^[a-z0-9][a-z0-9_-]{0,63}$/',
            'pricing.presets.*.label' => 'required|string|max:64',
            'pricing.presets.*.basePlanId' => 'nullable|string|in:vps,container',
            'pricing.presets.*.quantities' => 'present|array',
            'pricing.presets.*.sortOrder' => 'required|integer|min:0|max:1000',
            'pricing.presets.*.enabled' => 'required|boolean',

            'announcements' => 'required|array',
            'announcements.navbarBanner' => 'required|array',
            'announcements.navbarBanner.enabled' => 'required|boolean',
            'announcements.navbarBanner.text' => 'present|string|max:240',
            'announcements.navbarBanner.couponCode' => 'present|string|max:32',
            'announcements.navbarBanner.backgroundColor' => 'required|string|in:bg-blue-600,bg-emerald-600,bg-amber-600,bg-rose-600,bg-indigo-600,bg-neutral-900',
            'announcements.navbarBanner.linkHref' => 'nullable|string|max:512',
            'announcements.navbarBanner.linkLabel' => 'nullable|string|max:64',
            'announcements.navbarBanner.startsAt' => 'nullable|date',
            'announcements.navbarBanner.endsAt' => 'nullable|date',

            'announcements.alertBar' => 'nullable|array',
            'announcements.alertBar.enabled' => 'required_with:announcements.alertBar|boolean',
            'announcements.alertBar.text' => 'present|string|max:240',
            'announcements.alertBar.couponCode' => 'present|string|max:32',
            'announcements.alertBar.backgroundColor' => 'required_with:announcements.alertBar|string|in:bg-blue-600,bg-emerald-600,bg-amber-600,bg-rose-600,bg-indigo-600,bg-neutral-900',
            'announcements.alertBar.linkHref' => 'nullable|string|max:512',
            'announcements.alertBar.linkLabel' => 'nullable|string|max:64',
            'announcements.alertBar.startsAt' => 'nullable|date',
            'announcements.alertBar.endsAt' => 'nullable|date',

            'locations' => 'required|array|min:1|max:50',
            'locations.*.id' => 'required|string|regex:/^[a-z0-9][a-z0-9_-]{0,63}$/',
            'locations.*.name' => 'required|string|max:80',
            'locations.*.countryCode' => 'required|string|size:2',
            'locations.*.regionLabel' => 'required|string|max:80',
            'locations.*.regionGroup' => 'required|string|max:24',
            'locations.*.status' => 'required|string|in:operational,limited,maintenance,full',
            'locations.*.inStock' => 'required|boolean',
            'locations.*.sortOrder' => 'required|integer|min:0|max:1000',
            'locations.*.enabled' => 'required|boolean',

            'faqs' => 'present|array|max:50',
            'faqs.*.id' => 'required|string|regex:/^[a-z0-9][a-z0-9_-]{0,63}$/',
            'faqs.*.question' => 'required|string|max:240',
            'faqs.*.answer' => 'required|string|max:2000',
            'faqs.*.linkHref' => 'nullable|string|max:512',
            'faqs.*.linkLabel' => 'nullable|string|max:80',
            'faqs.*.sortOrder' => 'required|integer|min:0|max:1000',
            'faqs.*.enabled' => 'required|boolean',

            'siteCopy' => 'required|array',
            'siteCopy.discordBanner' => 'required|array',
            'siteCopy.discordBanner.title' => 'required|string|max:120',
            'siteCopy.discordBanner.subtitle' => 'required|string|max:240',
            'siteCopy.discordBanner.description' => 'required|string|max:320',
            'siteCopy.discordBanner.ctaLabel' => 'required|string|max:64',
            'siteCopy.discordBanner.ctaHref' => 'required|string|max:512',
            'siteCopy.featuresNetwork' => 'required|array',
            'siteCopy.featuresNetwork.heading' => 'required|string|max:120',
            'siteCopy.featuresNetwork.description' => 'required|string|max:400',
            'siteCopy.featuresNetwork.stats' => 'required|array|min:1|max:6',
            'siteCopy.featuresNetwork.stats.*.value' => 'required|string|max:24',
            'siteCopy.featuresNetwork.stats.*.label' => 'required|string|max:48',
            'siteCopy.featuresNetwork.vpsPoints' => 'required|array|min:1|max:10',
            'siteCopy.featuresNetwork.vpsPoints.*' => 'required|string|max:200',
            'siteCopy.featuresNetwork.dockerPoints' => 'required|array|min:1|max:10',
            'siteCopy.featuresNetwork.dockerPoints.*' => 'required|string|max:200',
            'siteCopy.footerStatus' => 'required|array',
            'siteCopy.footerStatus.systemsOperationalText' => 'required|string|max:120',
            'siteCopy.footerStatus.allOperational' => 'required|boolean',
        ]);

        // Normalize announcement IDs & placements and uppercase country codes
        $validated['announcements']['navbarBanner']['id'] = 'navbar_banner';
        $validated['announcements']['navbarBanner']['placement'] = 'navbar_banner';
        if (isset($validated['announcements']['alertBar'])) {
            $validated['announcements']['alertBar']['id'] = 'alert_bar';
            $validated['announcements']['alertBar']['placement'] = 'alert_bar';
        }
        foreach ($validated['locations'] as $idx => $loc) {
            $validated['locations'][$idx]['countryCode'] = strtoupper($loc['countryCode']);
        }

        $this->websiteSync->saveContent($validated);
        $syncResult = $this->websiteSync->pushToWebsite($validated);

        try {
            Activity::event('admin:website-update')
                ->actor($request->user())
                ->description('Admin updated public website content and triggered sync')
                ->property(['synced' => $syncResult['synced'], 'status_code' => $syncResult['status_code']])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {
        }

        return response()->json([
            'success' => true,
            'message' => $syncResult['synced']
                ? 'Website settings saved and pushed live.'
                : 'Website settings saved locally, but live sync failed.',
            'data' => [
                'content' => $this->websiteSync->getContent(),
                'sync' => $this->websiteSync->getSyncMeta(),
                'pushResult' => $syncResult,
            ],
        ]);
    }

    public function sync(Request $request): JsonResponse
    {
        if (!$request->user()?->hasAdminPermission('manage_website')) {
            return response()->json(['success' => false, 'message' => 'Insufficient permissions.'], 403);
        }

        $content = $this->websiteSync->getContent();
        $syncResult = $this->websiteSync->pushToWebsite($content);

        try {
            Activity::event('admin:website-sync')
                ->actor($request->user())
                ->description('Admin manually triggered website sync')
                ->property(['synced' => $syncResult['synced'], 'status_code' => $syncResult['status_code']])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {
        }

        return response()->json([
            'success' => $syncResult['synced'],
            'message' => $syncResult['synced']
                ? 'Website synced successfully.'
                : ($syncResult['error'] ?? 'Website sync failed.'),
            'data' => [
                'sync' => $this->websiteSync->getSyncMeta(),
                'pushResult' => $syncResult,
            ],
        ], $syncResult['synced'] ? 200 : 502);
    }
}
