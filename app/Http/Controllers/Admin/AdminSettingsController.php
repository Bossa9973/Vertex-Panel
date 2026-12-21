<?php

namespace Convoy\Http\Controllers\Admin;

use Convoy\Http\Controllers\ApiController;
use Convoy\Support\PageVisibility;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminSettingsController extends ApiController
{
    public function getAnnouncementSetting()
    {
        $setting = DB::table('settings')->where('key', 'announcement_row_enabled')->first();
        $enabled = $setting ? ($setting->value === 'true' || $setting->value === '1') : true;

        return response()->json([
            'success' => true,
            'data' => [
                'enabled' => $enabled,
            ],
        ]);
    }

    public function updateAnnouncementSetting(Request $request)
    {
        $request->validate([
            'enabled' => 'required|boolean',
        ]);

        $enabled = (bool) $request->input('enabled');

        DB::table('settings')->updateOrInsert(
            ['key' => 'announcement_row_enabled'],
            [
                'value' => $enabled ? 'true' : 'false',
                'updated_at' => now(),
            ]
        );

        try {
            \Convoy\Facades\Activity::event('admin:announcement-toggle')
                ->actor($request->user())
                ->description("Admin " . ($enabled ? 'enabled' : 'disabled') . " announcement banner")
                ->property(['enabled' => $enabled])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Announcement row visibility updated.',
            'data' => [
                'enabled' => $enabled,
            ],
        ]);
    }

    public function getTerminalSetting()
    {
        $setting = DB::table('settings')->where('key', 'terminal_console_mode')->first();
        $mode = $setting && in_array($setting->value, ['both', 'sshx']) ? $setting->value : 'both';

        return response()->json([
            'success' => true,
            'data' => [
                'mode' => $mode,
            ],
        ]);
    }

    public function updateTerminalSetting(Request $request)
    {
        $request->validate([
            'mode' => 'required|string|in:both,sshx',
        ]);

        $mode = $request->input('mode');

        DB::table('settings')->updateOrInsert(
            ['key' => 'terminal_console_mode'],
            [
                'value' => $mode,
                'updated_at' => now(),
            ]
        );

        try {
            \Convoy\Facades\Activity::event('admin:terminal-mode-update')
                ->actor($request->user())
                ->description("Admin updated terminal console mode to '{$mode}'")
                ->property(['mode' => $mode])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Terminal console mode updated successfully.',
            'data' => [
                'mode' => $mode,
            ],
        ]);
    }

    public function getMaintenanceSettings()
    {
        $setting = DB::table('settings')->where('key', 'page_maintenance_settings')->first();
        $defaults = [
            'global' => false,
            'dashboard' => false,
            'servers' => false,
            'earn' => false,
            'billing' => false,
            'account' => false,
            'store' => false,
            'tickets' => false,
            'message' => 'This section is currently undergoing scheduled maintenance. Please check back shortly.',
            'estimated_downtime' => null,
            'downtimes' => [],
        ];

        $data = $setting ? json_decode($setting->value, true) : $defaults;
        if (!is_array($data)) {
            $data = $defaults;
        }

        return response()->json([
            'success' => true,
            'data' => array_merge($defaults, $data),
        ]);
    }

    public function updateMaintenanceSettings(Request $request)
    {
        $payload = $request->validate([
            'global' => 'nullable|boolean',
            'dashboard' => 'nullable|boolean',
            'servers' => 'nullable|boolean',
            'earn' => 'nullable|boolean',
            'billing' => 'nullable|boolean',
            'account' => 'nullable|boolean',
            'store' => 'nullable|boolean',
            'tickets' => 'nullable|boolean',
            'message' => 'nullable|string|max:500',
            'estimated_downtime' => 'nullable|string|max:255',
            'downtimes' => 'nullable|array',
        ]);

        $setting = DB::table('settings')->where('key', 'page_maintenance_settings')->first();
        $current = $setting ? json_decode($setting->value, true) : [];
        if (!is_array($current)) {
            $current = [];
        }

        $updated = array_merge($current, $payload);

        DB::table('settings')->updateOrInsert(
            ['key' => 'page_maintenance_settings'],
            [
                'value' => json_encode($updated),
                'updated_at' => now(),
            ]
        );

        try {
            \Convoy\Facades\Activity::event('admin:maintenance-toggle')
                ->actor($request->user())
                ->description("Admin updated maintenance mode settings")
                ->property(['settings' => $updated])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Page maintenance settings updated successfully.',
            'data' => $updated,
        ]);
    }

    public function getPageVisibilitySettings()
    {
        return response()->json([
            'success' => true,
            'data' => PageVisibility::all(),
        ]);
    }

    public function updatePageVisibilitySettings(Request $request)
    {
        $payload = $request->validate([
            'rewards' => 'nullable|boolean',
            'event_2027' => 'nullable|boolean',
            'earn' => 'nullable|boolean',
            'billing' => 'nullable|boolean',
            'sites' => 'nullable|boolean',
            'reseller' => 'nullable|boolean',
            'promo_banners' => 'nullable|boolean',
            'rewards_strip' => 'nullable|boolean',
        ]);

        $updated = PageVisibility::update($payload);

        try {
            \Convoy\Facades\Activity::event('admin:page-visibility-update')
                ->actor($request->user())
                ->description("Admin updated page visibility settings")
                ->property(['settings' => $updated])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Page visibility settings updated successfully.',
            'data' => $updated,
        ]);
    }

    public function getCreditsSettings()
    {
        $topup = DB::table('settings')->where('key', 'credits_topup_enabled')->first();
        $referral = DB::table('settings')->where('key', 'credits_referral_enabled')->first();

        return response()->json([
            'success' => true,
            'data' => [
                'topup_enabled' => $topup ? ($topup->value === 'true' || $topup->value === '1') : true,
                'referral_enabled' => $referral ? ($referral->value === 'true' || $referral->value === '1') : true,
            ],
        ]);
    }

    public function updateCreditsSettings(Request $request)
    {
        $request->validate([
            'topup_enabled' => 'required|boolean',
            'referral_enabled' => 'required|boolean',
        ]);

        $topup = (bool) $request->input('topup_enabled');
        $referral = (bool) $request->input('referral_enabled');

        DB::table('settings')->updateOrInsert(
            ['key' => 'credits_topup_enabled'],
            [
                'value' => $topup ? 'true' : 'false',
                'updated_at' => now(),
            ]
        );

        DB::table('settings')->updateOrInsert(
            ['key' => 'credits_referral_enabled'],
            [
                'value' => $referral ? 'true' : 'false',
                'updated_at' => now(),
            ]
        );

        try {
            \Convoy\Facades\Activity::event('admin:credits-settings-update')
                ->actor($request->user())
                ->description("Admin updated credits settings (Top-Up: " . ($topup ? 'ON' : 'OFF') . ", Referral: " . ($referral ? 'ON' : 'OFF') . ")")
                ->property(['topup_enabled' => $topup, 'referral_enabled' => $referral])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Credits settings updated successfully.',
            'data' => [
                'topup_enabled' => $topup,
                'referral_enabled' => $referral,
            ],
        ]);
    }

    public function getAppInstallSetting()
    {
        $setting = DB::table('settings')->where('key', 'app_installation_enabled')->first();
        $enabled = $setting ? ($setting->value === 'true' || $setting->value === '1') : true;

        return response()->json([
            'success' => true,
            'data' => [
                'enabled' => $enabled,
            ],
        ]);
    }

    public function updateAppInstallSetting(Request $request)
    {
        $request->validate([
            'enabled' => 'required|boolean',
        ]);

        $enabled = (bool) $request->input('enabled');

        DB::table('settings')->updateOrInsert(
            ['key' => 'app_installation_enabled'],
            [
                'value' => $enabled ? 'true' : 'false',
                'updated_at' => now(),
            ]
        );

        try {
            \Convoy\Facades\Activity::event('admin:app-install-toggle')
                ->actor($request->user())
                ->description("Admin " . ($enabled ? 'enabled' : 'disabled') . " 1-click app auto-installation")
                ->property(['enabled' => $enabled])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'App auto-installation setting updated.',
            'data' => [
                'enabled' => $enabled,
            ],
        ]);
    }

    public function getEarnAwardsSettings()
    {
        $setting = DB::table('settings')->where('key', 'earn_awards_settings')->first();
        $defaults = [
            'invites_enabled' => true,
            'boosts_enabled' => true,
            'messages_enabled' => true,
            'disabled_tasks' => [],
        ];

        $data = $setting ? json_decode($setting->value, true) : $defaults;
        if (!is_array($data)) {
            $data = $defaults;
        }

        $allTasks = [
            ['key' => 'invites_5',  'title' => 'VPS Nano (5 Invites)',       'category' => 'invites', 'requirement_text' => '5 invites | 1k BOLTs • 100GB Storage • 13 GB RAM DDR4 • 3 Cores', 'target_count' => 5,  'reward_bolts' => 1000],
            ['key' => 'invites_8',  'title' => 'VPS Micro (8 Invites)',      'category' => 'invites', 'requirement_text' => '8 invites | 1.6k BOLTs • 160GB Storage • 21 GB RAM DDR4 • 4 Cores', 'target_count' => 8,  'reward_bolts' => 1600],
            ['key' => 'invites_10', 'title' => 'VPS Mini (10 Invites)',       'category' => 'invites', 'requirement_text' => '10 invites | 2k BOLTs • 200GB Storage • 25 GB RAM DDR4 • 6 Cores', 'target_count' => 10, 'reward_bolts' => 2000],
            ['key' => 'invites_12', 'title' => 'VPS Small (12 Invites)',      'category' => 'invites', 'requirement_text' => '12 invites | 2.4k BOLTs • 240GB Storage • 30 GB RAM DDR4 • 6 Cores', 'target_count' => 12, 'reward_bolts' => 2400],
            ['key' => 'invites_15', 'title' => 'VPS Medium (15 Invites)',     'category' => 'invites', 'requirement_text' => '15 invites | 3k BOLTs • 300GB Storage • 32 GB RAM DDR4 • 8 Cores', 'target_count' => 15, 'reward_bolts' => 3000],
            ['key' => 'invites_16', 'title' => 'VPS Large (16 Invites)',      'category' => 'invites', 'requirement_text' => '16 invites | 3.2k BOLTs • 320GB Storage • 40 GB RAM DDR4 • 8 Cores', 'target_count' => 16, 'reward_bolts' => 3200],
            ['key' => 'invites_20', 'title' => 'VPS XL (20 Invites)',         'category' => 'invites', 'requirement_text' => '20 invites | 4k BOLTs • 400GB Storage • 50 GB RAM DDR4 • 10 Cores', 'target_count' => 20, 'reward_bolts' => 4000],
            ['key' => 'invites_25', 'title' => 'VPS XXL (25 Invites)',        'category' => 'invites', 'requirement_text' => '25 invites | 5k BOLTs • 500GB Storage • 64 GB RAM DDR4 • 10 Cores', 'target_count' => 25, 'reward_bolts' => 5000],
            ['key' => 'invites_30', 'title' => 'VPS Jumbo (30 Invites)',      'category' => 'invites', 'requirement_text' => '30 invites | 6k BOLTs • 650GB Storage • 80 GB RAM DDR4 • 12 Cores', 'target_count' => 30, 'reward_bolts' => 6000],
            ['key' => 'invites_40', 'title' => 'VPS Enterprise (40 Invites)', 'category' => 'invites', 'requirement_text' => '40 invites | 8k BOLTs • 800GB Storage • 96 GB RAM DDR4 • 16 Cores', 'target_count' => 40, 'reward_bolts' => 8000],
            ['key' => 'boost_1',    'title' => '1 Server Boost',              'category' => 'boosts',  'requirement_text' => 'Boost our Discord server 1 time', 'target_count' => 1, 'reward_bolts' => 3000],
            ['key' => 'boost_2',    'title' => '2 Server Boosts',             'category' => 'boosts',  'requirement_text' => 'Boost our Discord server 2 times', 'target_count' => 2, 'reward_bolts' => 5000],
            ['key' => 'messages_200','title' => '200 Messages Sent',          'category' => 'messages','requirement_text' => 'Send 200 messages in Discord chat channels', 'target_count' => 200, 'reward_bolts' => 3000],
            ['key' => 'messages_300','title' => '300 Messages Sent',          'category' => 'messages','requirement_text' => 'Send 300 messages in Discord chat channels', 'target_count' => 300, 'reward_bolts' => 3000],
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'invites_enabled' => (bool) ($data['invites_enabled'] ?? true),
                'boosts_enabled' => (bool) ($data['boosts_enabled'] ?? true),
                'messages_enabled' => (bool) ($data['messages_enabled'] ?? true),
                'disabled_tasks' => is_array($data['disabled_tasks'] ?? null) ? $data['disabled_tasks'] : [],
                'available_tasks' => $allTasks,
            ],
        ]);
    }

    public function updateEarnAwardsSettings(Request $request)
    {
        $request->validate([
            'invites_enabled' => 'required|boolean',
            'boosts_enabled' => 'required|boolean',
            'messages_enabled' => 'required|boolean',
            'disabled_tasks' => 'nullable|array',
            'disabled_tasks.*' => 'string',
        ]);

        $payload = [
            'invites_enabled' => (bool) $request->input('invites_enabled'),
            'boosts_enabled' => (bool) $request->input('boosts_enabled'),
            'messages_enabled' => (bool) $request->input('messages_enabled'),
            'disabled_tasks' => array_values(array_unique((array) $request->input('disabled_tasks', []))),
        ];

        DB::table('settings')->updateOrInsert(
            ['key' => 'earn_awards_settings'],
            [
                'value' => json_encode($payload),
                'updated_at' => now(),
            ]
        );

        try {
            \Convoy\Facades\Activity::event('admin:earn-awards-update')
                ->actor($request->user())
                ->description("Admin updated /earn community awards configuration")
                ->property(['settings' => $payload])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Earn awards settings updated successfully.',
            'data' => $payload,
        ]);
    }

    public function getFreeServerActivitySettings()
    {
        $apiKey = DB::table('settings')->where('key', 'shrinkme_api_key')->value('value')
            ?: config('services.shrinkme.api_key', '');
        $minSeconds = DB::table('settings')->where('key', 'shrinkme_min_seconds')->value('value')
            ?: config('services.shrinkme.min_seconds', 20);
        $enabled = DB::table('settings')->where('key', 'shrinkme_enabled')->value('value');
        $isEnabled = $enabled !== null ? ($enabled === 'true' || $enabled === '1') : true;

        $turnstileEnabledVal = DB::table('settings')->where('key', 'turnstile_enabled')->value('value');
        $turnstileEnabled = $turnstileEnabledVal !== null
            ? ($turnstileEnabledVal === 'true' || $turnstileEnabledVal === '1')
            : (bool) config('services.turnstile.enabled', true);
        $turnstileSiteKey = DB::table('settings')->where('key', 'turnstile_site_key')->value('value')
            ?: config('services.turnstile.site_key', '1x00000000000000000000AA');
        $turnstileSecretKey = DB::table('settings')->where('key', 'turnstile_secret_key')->value('value')
            ?: config('services.turnstile.secret_key', '1x0000000000000000000000000000000AA');

        $timerHours = (int) (DB::table('settings')->where('key', 'free_server_timer_hours')->value('value') ?: 72);
        $graceMinutes = (int) (DB::table('settings')->where('key', 'free_server_grace_minutes')->value('value') ?: 30);
        $recoveryDays = (int) (DB::table('settings')->where('key', 'free_server_recovery_days')->value('value') ?: 2);

        return response()->json([
            'success' => true,
            'data'    => [
                'shrinkme_api_key'     => $apiKey,
                'shrinkme_min_seconds' => (int) $minSeconds,
                'shrinkme_enabled'     => (bool) $isEnabled,
                'turnstile_enabled'    => (bool) $turnstileEnabled,
                'turnstile_site_key'   => $turnstileSiteKey,
                'turnstile_secret_key' => $turnstileSecretKey,
                'timer_hours'          => $timerHours,
                'grace_minutes'        => $graceMinutes,
                'recovery_days'        => $recoveryDays,
            ],
        ]);
    }

    public function updateFreeServerActivitySettings(Request $request)
    {
        $request->validate([
            'shrinkme_api_key'     => 'nullable|string',
            'shrinkme_min_seconds' => 'required|integer|min:5|max:120',
            'shrinkme_enabled'     => 'required|boolean',
            'turnstile_enabled'    => 'required|boolean',
            'turnstile_site_key'   => 'nullable|string',
            'turnstile_secret_key' => 'nullable|string',
            'timer_hours'          => 'required|integer|min:1|max:720',
            'grace_minutes'        => 'required|integer|min:5|max:180',
            'recovery_days'        => 'required|integer|min:1|max:14',
        ]);

        $settings = [
            'shrinkme_api_key'          => (string) $request->input('shrinkme_api_key', ''),
            'shrinkme_min_seconds'      => (string) $request->input('shrinkme_min_seconds', 20),
            'shrinkme_enabled'          => $request->boolean('shrinkme_enabled') ? 'true' : 'false',
            'turnstile_enabled'         => $request->boolean('turnstile_enabled') ? 'true' : 'false',
            'turnstile_site_key'        => (string) $request->input('turnstile_site_key', ''),
            'turnstile_secret_key'      => (string) $request->input('turnstile_secret_key', ''),
            'free_server_timer_hours'   => (string) $request->input('timer_hours', 72),
            'free_server_grace_minutes' => (string) $request->input('grace_minutes', 30),
            'free_server_recovery_days' => (string) $request->input('recovery_days', 2),
        ];

        foreach ($settings as $k => $v) {
            DB::table('settings')->updateOrInsert(
                ['key' => $k],
                ['value' => $v, 'updated_at' => now()]
            );
        }

        try {
            \Convoy\Facades\Activity::event('admin:activity-settings-update')
                ->actor($request->user())
                ->description("Admin updated Free Server Activity, Shrinkme & Turnstile configuration")
                ->property(['settings' => $settings])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Free server activity and anti-bypass settings updated successfully.',
            'data'    => $request->all(),
        ]);
    }

    /**
     * Get active/recent 2X Multiplier Event settings and real-time goal metrics.
     */
    public function get2xEventSettings()
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_events_2x')) {
            return response()->json([
                'success' => true,
                'data' => [
                    'active_event' => null,
                    'is_active' => false,
                    'total_bonus_users' => 0,
                ],
            ]);
        }

        $event = DB::table('discord_events_2x')
            ->where('status', 'active')
            ->orderBy('id', 'desc')
            ->first();

        if ($event && $event->ends_at && \Illuminate\Support\Carbon::now()->greaterThanOrEqualTo($event->ends_at)) {
            DB::table('discord_events_2x')
                ->where('id', $event->id)
                ->update([
                    'status' => 'completed',
                    'end_reason' => 'time_expired',
                    'updated_at' => now(),
                ]);
            $event = DB::table('discord_events_2x')->where('id', $event->id)->first();
        }

        if (!$event) {
            $event = DB::table('discord_events_2x')
                ->orderBy('id', 'desc')
                ->first();
        }

        $totalBonusUsers = 0;
        if (\Illuminate\Support\Facades\Schema::hasTable('discord_bonus_rewards') && $event) {
            $totalBonusUsers = DB::table('discord_bonus_rewards')
                ->where('event_id', $event->id)
                ->count();
        }

        return response()->json([
            'success' => true,
            'data' => [
                'active_event' => $event,
                'is_active' => $event && $event->status === 'active',
                'total_bonus_users' => $totalBonusUsers,
            ],
        ]);
    }

    /**
     * Admin emergency stop/cancel the active 2X Multiplier Event.
     */
    public function stop2xEvent(Request $request)
    {
        if (!\Illuminate\Support\Facades\Schema::hasTable('discord_events_2x')) {
            return response()->json(['success' => false, 'message' => '2X event table does not exist.'], 400);
        }

        $event = DB::table('discord_events_2x')
            ->where('status', 'active')
            ->first();

        if (!$event) {
            return response()->json(['success' => false, 'message' => 'No active 2X event is currently running.'], 400);
        }

        DB::table('discord_events_2x')
            ->where('id', $event->id)
            ->update([
                'status' => 'cancelled',
                'end_reason' => 'cancelled_by_admin',
                'ends_at' => now(),
                'updated_at' => now(),
            ]);

        try {
            \Convoy\Facades\Activity::event('admin:2x-event-stop')
                ->actor($request->user())
                ->description("Admin stopped 2X Multiplier Event #{$event->id} ({$event->title})")
                ->property(['event_id' => $event->id, 'title' => $event->title])
                ->withRequestMetadata()
                ->log();
        } catch (\Throwable $e) {}

        return response()->json([
            'success' => true,
            'message' => 'Active 2X event has been stopped successfully.',
        ]);
    }
}

