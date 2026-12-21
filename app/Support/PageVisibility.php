<?php

namespace Convoy\Support;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PageVisibility
{
    public const SETTING_KEY = 'page_visibility_settings';
    public const CACHE_KEY = 'setting.page_visibility_settings';

    /**
     * Canonical page & dashboard widget visibility defaults.
     * false = visible to all users, true = hidden from non-admins (nav omitted & 404).
     *
     * @var array<string, bool>
     */
    public const DEFAULTS = [
        'rewards' => false,
        'event_2027' => false,
        'earn' => false,
        'billing' => false,
        'sites' => false,
        'reseller' => false,
        'promo_banners' => false,
        'rewards_strip' => false,
    ];

    /**
     * Return all visibility flags normalized to booleans.
     *
     * @return array<string, bool>
     */
    public static function all(): array
    {
        try {
            return Cache::remember(self::CACHE_KEY, 300, function () {
                $setting = DB::table('settings')->where('key', self::SETTING_KEY)->first();
                $decoded = $setting ? json_decode($setting->value, true) : null;

                return self::normalize(is_array($decoded) ? $decoded : []);
            });
        } catch (\Throwable $e) {
            return self::DEFAULTS;
        }
    }

    /**
     * Check whether a single page/widget key is hidden from non-admins.
     */
    public static function isHidden(string $key): bool
    {
        $all = self::all();

        return (bool) ($all[$key] ?? false);
    }

    /**
     * Check whether EVERY key in the provided list is hidden from non-admins.
     * Useful for shared endpoints (e.g. rewards inventory shared by wheel & 2027 event).
     *
     * @param  array<int, string>  $keys
     */
    public static function areAllHidden(array $keys): bool
    {
        if (empty($keys)) {
            return false;
        }

        $all = self::all();
        foreach ($keys as $key) {
            if (!($all[$key] ?? false)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Persist updated visibility settings and bust the cache.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, bool>
     */
    public static function update(array $payload): array
    {
        $setting = DB::table('settings')->where('key', self::SETTING_KEY)->first();
        $current = $setting ? json_decode($setting->value, true) : [];
        if (!is_array($current)) {
            $current = [];
        }

        $merged = self::normalize(array_merge($current, $payload));

        DB::table('settings')->updateOrInsert(
            ['key' => self::SETTING_KEY],
            [
                'value' => json_encode($merged),
                'updated_at' => now(),
            ]
        );

        Cache::forget(self::CACHE_KEY);

        return $merged;
    }

    /**
     * Filter and cast an arbitrary array to known visibility keys.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, bool>
     */
    public static function normalize(array $input): array
    {
        $normalized = [];
        foreach (self::DEFAULTS as $key => $default) {
            $normalized[$key] = array_key_exists($key, $input)
                ? (bool) $input[$key]
                : $default;
        }

        return $normalized;
    }
}
