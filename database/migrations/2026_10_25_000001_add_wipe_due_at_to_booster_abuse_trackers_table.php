<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('booster_abuse_trackers')) {
            Schema::table('booster_abuse_trackers', function (Blueprint $table) {
                if (!Schema::hasColumn('booster_abuse_trackers', 'wipe_due_at')) {
                    $table->timestamp('wipe_due_at')->nullable()->after('freeze_due_at');
                    $table->index(['wipe_due_at', 'status']);
                }
                if (!Schema::hasColumn('booster_abuse_trackers', 'is_left_server')) {
                    $table->boolean('is_left_server')->default(false)->after('punished_by_discord_id');
                }
                if (!Schema::hasColumn('booster_abuse_trackers', 'is_booster_blacklisted')) {
                    $table->boolean('is_booster_blacklisted')->default(false)->after('is_left_server');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('booster_abuse_trackers')) {
            Schema::table('booster_abuse_trackers', function (Blueprint $table) {
                if (Schema::hasColumn('booster_abuse_trackers', 'wipe_due_at')) {
                    $table->dropColumn('wipe_due_at');
                }
                if (Schema::hasColumn('booster_abuse_trackers', 'is_left_server')) {
                    $table->dropColumn('is_left_server');
                }
                if (Schema::hasColumn('booster_abuse_trackers', 'is_booster_blacklisted')) {
                    $table->dropColumn('is_booster_blacklisted');
                }
            });
        }
    }
};
