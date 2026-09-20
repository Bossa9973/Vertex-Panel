<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class ResellerStorefront extends Model
{
    use HasFactory;

    protected $table = 'reseller_storefronts';

    protected $fillable = [
        'reseller_id',
        'uuid',
        'slug',
        'name',
        'tagline',
        'primary_color',
        'accent_color',
        'theme_mode',
        'custom_css',
        'enabled_plans',
        'enabled_coins',
        'support_link',
        'is_active',
    ];

    protected $casts = [
        'enabled_plans' => 'array',
        'enabled_coins' => 'array',
        'is_active' => 'boolean',
    ];

    public function reseller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reseller_id');
    }

    /**
     * Generate unique prefix-based UUID for embed scripts (e.g. sf_1a2b3c4d5e)
     */
    public static function generateStorefrontUuid(): string
    {
        return 'sf_' . Str::lower(Str::random(18));
    }
}
