<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class UserSite extends Model
{
    protected $table = 'user_sites';

    protected $guarded = ['id', 'created_at', 'updated_at'];

    protected $casts = [
        'draft_config'                => 'array',
        'published_config'            => 'array',
        'published_at'                => 'datetime',
        'custom_domain_requested_at'  => 'datetime',
        'custom_domain_verified_at'   => 'datetime',
    ];

    protected bool $skipValidation = true;

    public const STATUS_DRAFT = 'draft';
    public const STATUS_PUBLISHED = 'published';
    public const STATUS_SUSPENDED = 'suspended';

    public const DOMAIN_NONE = 'none';
    public const DOMAIN_PENDING_DNS = 'pending_dns';
    public const DOMAIN_VERIFYING = 'verifying';
    public const DOMAIN_ACTIVE = 'active';
    public const DOMAIN_ERROR = 'error';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(SiteFormSubmission::class, 'site_id');
    }

    public function getDefaultHostname(string $baseDomain): ?string
    {
        $slug = trim((string) ($this->slug ?? ''));
        if ($slug === '') {
            return null;
        }

        return strtolower($slug . '.' . ltrim($baseDomain, '.'));
    }

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (UserSite $site) {
            if (empty($site->uuid)) {
                $site->uuid = (string) Str::uuid();
            }
        });
    }
}
