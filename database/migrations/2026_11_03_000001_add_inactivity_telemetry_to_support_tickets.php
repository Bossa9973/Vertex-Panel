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
        if (Schema::hasTable('support_tickets')) {
            Schema::table('support_tickets', function (Blueprint $table) {
                if (!Schema::hasColumn('support_tickets', 'inactivity_drop_count')) {
                    $table->unsignedInteger('inactivity_drop_count')->default(0)->after('bolts_awarded');
                }
                if (!Schema::hasColumn('support_tickets', 'takeover_count')) {
                    $table->unsignedInteger('takeover_count')->default(0)->after('inactivity_drop_count');
                }
                if (!Schema::hasColumn('support_tickets', 'dropped_by_staff_id')) {
                    $table->string('dropped_by_staff_id', 32)->nullable()->after('takeover_count')->index();
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('support_tickets')) {
            Schema::table('support_tickets', function (Blueprint $table) {
                if (Schema::hasColumn('support_tickets', 'dropped_by_staff_id')) {
                    $table->dropColumn('dropped_by_staff_id');
                }
                if (Schema::hasColumn('support_tickets', 'takeover_count')) {
                    $table->dropColumn('takeover_count');
                }
                if (Schema::hasColumn('support_tickets', 'inactivity_drop_count')) {
                    $table->dropColumn('inactivity_drop_count');
                }
            });
        }
    }
};
