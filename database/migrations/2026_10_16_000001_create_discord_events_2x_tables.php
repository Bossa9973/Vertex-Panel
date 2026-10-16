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
        if (!Schema::hasTable('discord_events_2x')) {
            Schema::create('discord_events_2x', function (Blueprint $table) {
                $table->id();
                $table->string('title', 255)->default('2X Community Multiplier Event');
                $table->text('description')->nullable();
                $table->enum('reward_type', ['invites', 'boosts', 'both'])->default('both');
                $table->unsignedInteger('bonus_cap_per_user')->default(10);
                $table->unsignedInteger('goal_members')->nullable();
                $table->unsignedInteger('goal_boosts')->nullable();
                $table->unsignedInteger('duration_hours')->nullable();
                $table->timestamp('starts_at')->useCurrent();
                $table->timestamp('ends_at')->nullable();
                $table->unsignedInteger('initial_member_count')->default(0);
                $table->unsignedInteger('initial_boost_count')->default(0);
                $table->unsignedInteger('current_member_count')->default(0);
                $table->unsignedInteger('current_boost_count')->default(0);
                $table->enum('status', ['active', 'completed', 'cancelled'])->default('active');
                $table->string('end_reason', 255)->nullable();
                $table->string('discord_event_id', 64)->nullable();
                $table->string('announcement_channel_id', 64)->nullable();
                $table->string('created_by_discord_id', 32)->nullable();
                $table->unsignedBigInteger('total_bonus_invites_awarded')->default(0);
                $table->unsignedBigInteger('total_bonus_boosts_awarded')->default(0);
                $table->timestamps();

                $table->index('status');
            });
        }

        if (!Schema::hasTable('discord_bonus_rewards')) {
            Schema::create('discord_bonus_rewards', function (Blueprint $table) {
                $table->id();
                $table->string('discord_id', 32)->index();
                $table->unsignedBigInteger('event_id')->nullable()->index();
                $table->unsignedInteger('bonus_invites')->default(0);
                $table->unsignedInteger('bonus_boosts')->default(0);
                $table->unsignedInteger('claimed_bonus_invites')->default(0);
                $table->unsignedInteger('claimed_bonus_boosts')->default(0);
                $table->timestamps();

                $table->unique(['discord_id', 'event_id']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('discord_bonus_rewards');
        Schema::dropIfExists('discord_events_2x');
    }
};
