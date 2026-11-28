<?php

namespace Convoy\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AppAdUnlockSession extends Model
{
    protected $table = 'app_ad_unlock_sessions';

    protected $guarded = ['id', 'created_at', 'updated_at'];

    protected $casts = [
        'step_number'        => 'integer',
        'started_at'         => 'datetime',
        'shrinkme_landed_at' => 'datetime',
        'verified_at'        => 'datetime',
        'claimed_at'         => 'datetime',
        'expires_at'         => 'datetime',
    ];

    protected bool $skipValidation = true;

    public const STATUS_PENDING           = 'pending';
    public const STATUS_VERIFIED          = 'verified';
    public const STATUS_CLAIMED           = 'claimed';
    public const STATUS_BYPASSED_REJECTED = 'bypassed_rejected';
    public const STATUS_EXPIRED           = 'expired';

    public function unlock(): BelongsTo
    {
        return $this->belongsTo(AppAdUnlock::class, 'unlock_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at !== null && Carbon::now()->isAfter($this->expires_at);
    }
}
