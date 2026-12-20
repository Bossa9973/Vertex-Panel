<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdventClaim extends Model
{
    protected $table = 'advent_claims';

    protected $fillable = [
        'user_id',
        'discord_id',
        'event_key',
        'day_number',
        'is_recovery',
        'prize_key',
        'prize_label',
        'prize_type',
        'rarity',
        'base_bolts',
        'booster_multiplier',
        'final_bolts',
        'ip_hash',
        'metadata',
        'claimed_at',
    ];

    protected $casts = [
        'day_number' => 'integer',
        'is_recovery' => 'boolean',
        'base_bolts' => 'float',
        'booster_multiplier' => 'float',
        'final_bolts' => 'float',
        'metadata' => 'array',
        'claimed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
