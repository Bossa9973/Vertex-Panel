<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AppAdUnlock extends Model
{
    protected $table = 'app_ad_unlocks';

    protected $guarded = ['id', 'created_at', 'updated_at'];

    protected $casts = [
        'links_completed' => 'integer',
        'links_required'  => 'integer',
        'unlocked_at'     => 'datetime',
        'consumed_at'     => 'datetime',
    ];

    protected bool $skipValidation = true;

    public const APP_INCUS_BOT = 'incus_bot';
    public const APP_WEBSITE_BUILDER = 'website_builder';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function server(): BelongsTo
    {
        return $this->belongsTo(Server::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(AppAdUnlockSession::class, 'unlock_id');
    }

    public function isUnlocked(): bool
    {
        return $this->unlocked_at !== null || $this->links_completed >= $this->links_required;
    }
}
