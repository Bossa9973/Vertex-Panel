<?php

namespace Convoy\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerServerToken extends Model
{
    use HasFactory;

    protected $table = 'customer_server_tokens';

    protected $fillable = [
        'token',
        'server_id',
        'reseller_id',
        'reseller_payment_link_id',
        'customer_label',
        'expires_at',
        'revoked',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'revoked'    => 'boolean',
    ];

    // ─── Relationships ────────────────────────────────────────────────────────

    public function server(): BelongsTo
    {
        return $this->belongsTo(Server::class);
    }

    public function reseller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reseller_id');
    }

    public function paymentLink(): BelongsTo
    {
        return $this->belongsTo(ResellerPaymentLink::class, 'reseller_payment_link_id');
    }

    // ─── Scopes ───────────────────────────────────────────────────────────────

    /**
     * Only tokens that are usable right now.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query
            ->where('revoked', false)
            ->where(function (Builder $q) {
                $q->whereNull('expires_at')
                  ->orWhere('expires_at', '>', now());
            });
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    public function isExpired(): bool
    {
        return $this->expires_at !== null && $this->expires_at->isPast();
    }

    public function isValid(): bool
    {
        return !$this->revoked && !$this->isExpired();
    }
}
