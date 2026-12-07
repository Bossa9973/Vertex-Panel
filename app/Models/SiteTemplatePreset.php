<?php

namespace Convoy\Models;

class SiteTemplatePreset extends Model
{
    protected $table = 'site_template_presets';

    protected $guarded = ['id', 'created_at', 'updated_at'];

    protected $casts = [
        'config'     => 'array',
        'is_active'  => 'boolean',
        'sort_order' => 'integer',
    ];

    protected bool $skipValidation = true;
}
