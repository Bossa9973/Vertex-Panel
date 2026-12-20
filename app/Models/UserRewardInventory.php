<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserRewardInventory extends Model
{
    protected $table = 'user_reward_inventory';

    protected $fillable = [
        'user_id',
        'source',
        'item_type',
        'label',
        'rarity',
        'value',
        'status',
        'expires_at',
        'redeemed_at',
        'metadata',
    ];

    protected $casts = [
        'value' => 'array',
        'expires_at' => 'datetime',
        'redeemed_at' => 'datetime',
        'metadata' => 'array',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
