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
        Schema::table('vps_plans', function (Blueprint $table) {
            if (!Schema::hasColumn('vps_plans', 'plan_type')) {
                $table->string('plan_type', 20)->default('both')->after('price');
                $table->index('plan_type');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('vps_plans', function (Blueprint $table) {
            if (Schema::hasColumn('vps_plans', 'plan_type')) {
                $table->dropIndex(['plan_type']);
                $table->dropColumn('plan_type');
            }
        });
    }
};
