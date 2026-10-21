<?php

namespace Convoy\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class OwnerAlertService
{
    /**
     * Ensure the owner_security_alerts_queue table exists.
     */
    public static function ensureTable(): void
    {
        try {
            if (!Schema::hasTable('owner_security_alerts_queue')) {
                Schema::create('owner_security_alerts_queue', function ($table) {
                    $table->bigIncrements('id');
                    $table->string('title');
                    $table->text('description');
                    $table->string('admin_discord_id')->nullable();
                    $table->string('admin_name')->nullable();
                    $table->string('target_discord_id')->nullable();
                    $table->string('target_name')->nullable();
                    $table->string('violation_type')->nullable();
                    $table->text('details')->nullable();
                    $table->boolean('sent')->default(false);
                    $table->timestamps();
                });
            }
        } catch (\Throwable $e) {
            Log::warning("[OwnerAlertService] Error creating table: " . $e->getMessage());
        }
    }

    /**
     * Enqueue a high-priority security alert for the bot to DM the Server Owner.
     */
    public static function queueAlert(array $params): void
    {
        try {
            self::ensureTable();

            DB::table('owner_security_alerts_queue')->insert([
                'title'             => $params['title'] ?? '🚨 SECURITY ALERT: Unauthorized Admin Action',
                'description'       => $params['description'] ?? 'An administrator attempted an unauthorized action violating server security policies.',
                'admin_discord_id'  => $params['admin_discord_id'] ?? null,
                'admin_name'        => $params['admin_name'] ?? null,
                'target_discord_id' => $params['target_discord_id'] ?? null,
                'target_name'       => $params['target_name'] ?? null,
                'violation_type'    => $params['violation_type'] ?? 'policy_violation',
                'details'           => isset($params['details']) ? json_encode($params['details']) : null,
                'sent'              => false,
                'created_at'        => now(),
                'updated_at'        => now(),
            ]);

            Log::warning("[OwnerSecurityAlert] Alert queued: {$params['title']} - Admin: " . ($params['admin_discord_id'] ?? 'N/A') . " - Target: " . ($params['target_discord_id'] ?? 'N/A'));
        } catch (\Throwable $e) {
            Log::error("[OwnerAlertService] Failed to queue alert: " . $e->getMessage());
        }
    }
}
