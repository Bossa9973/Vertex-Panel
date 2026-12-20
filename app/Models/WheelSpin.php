<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WheelSpin extends Model
{
    protected $table = 'wheel_spins';

    protected $fillable = [
        'user_id',
        'discord_id',
        'ip_hash',
        'prize_key',
        'prize_label',
        'prize_type',
        'rarity',
        'slice_index',
        'base_bolts',
        'multiplier_applied',
        'final_bolts',
        'doubled_token_used',
        'doubled_token_saved',
        'metadata',
        'spun_at',
    ];

    protected $casts = [
        'slice_index' => 'integer',
        'base_bolts' => 'float',
        'multiplier_applied' => 'float',
        'final_bolts' => 'float',
        'doubled_token_used' => 'boolean',
        'doubled_token_saved' => 'boolean',
        'metadata' => 'array',
        'spun_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
