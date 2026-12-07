<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SiteFormSubmission extends Model
{
    protected $table = 'site_form_submissions';

    public $timestamps = false;

    protected $guarded = ['id'];

    protected $casts = [
        'payload'    => 'array',
        'created_at' => 'datetime',
    ];

    protected bool $skipValidation = true;

    public function site(): BelongsTo
    {
        return $this->belongsTo(UserSite::class, 'site_id');
    }
}
