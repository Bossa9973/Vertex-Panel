<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VpsPlan extends Model
{
    use HasFactory;

    protected $table = 'vps_plans';

    protected $fillable = [
        'name',
        'ram',
        'cpu',
        'disk',
        'price',
        'plan_type',
        'description',
    ];

    protected $casts = [
        'ram' => 'integer',
        'cpu' => 'integer',
        'disk' => 'integer',
        'price' => 'float',
        'plan_type' => 'string',
    ];

    public function scopeForPlatform($query)
    {
        return $query->whereIn('plan_type', ['platform', 'both']);
    }

    public function scopeForResellers($query)
    {
        return $query->whereIn('plan_type', ['reseller', 'both']);
    }
}
