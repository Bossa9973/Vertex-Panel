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
        if (!Schema::hasTable('booster_abuse_trackers')) {
            Schema::create('booster_abuse_trackers', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->string('discord_id', 32)->index();
                $table->boolean('is_actively_boosting')->default(false);
                $table->timestamp('boost_removed_at')->nullable();
                $table->timestamp('freeze_due_at')->nullable();
                $table->timestamp('wipe_due_at')->nullable();
                $table->timestamp('notice_sent_at')->nullable();
                $table->timestamp('frozen_at')->nullable();
                $table->timestamp('punished_at')->nullable();
                $table->string('punished_by_discord_id', 32)->nullable();
                $table->boolean('is_left_server')->default(false);
                $table->boolean('is_booster_blacklisted')->default(false);
                $table->string('status', 32)->default('active_booster'); // active_booster, notice_sent, frozen, punished_wiped, resolved_reboosted
                $table->timestamps();

                $table->index(['is_actively_boosting', 'status']);
                $table->index(['freeze_due_at', 'status']);
                $table->index(['wipe_due_at', 'status']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('booster_abuse_trackers');
    }
};
