<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffPunishment extends Model
{
    protected $table = 'staff_punishments';

    protected $fillable = [
        'staff_discord_id',
        'staff_user_id',
        'strike_level',
        'reason',
        'action_taken',
        'vm_ids_affected',
        'suspended_until',
        'unsuspended_at',
        'issued_by_discord_id',
    ];

    protected $casts = [
        'strike_level'    => 'integer',
        'vm_ids_affected' => 'array',
        'suspended_until' => 'datetime',
        'unsuspended_at'  => 'datetime',
    ];

    public function staffUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'staff_user_id');
    }
}
