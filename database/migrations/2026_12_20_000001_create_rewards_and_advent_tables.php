<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Live active Discord boost counter (kept separate from discord_stats.boosts
        // because EarnBoltsController resets discord_stats.boosts to 0 on claim).
        if (Schema::hasTable('discord_stats')) {
            Schema::table('discord_stats', function (Blueprint $table) {
                if (!Schema::hasColumn('discord_stats', 'active_boosts')) {
                    $table->unsignedTinyInteger('active_boosts')->default(0);
                }
                if (!Schema::hasColumn('discord_stats', 'active_boosts_synced_at')) {
                    $table->timestamp('active_boosts_synced_at')->nullable();
                }
            });
        }

        if (!Schema::hasTable('wheel_spins')) {
            Schema::create('wheel_spins', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->index();
                $table->string('discord_id', 32)->index();
                $table->string('ip_hash', 64)->nullable()->index();
                $table->string('prize_key', 64);
                $table->string('prize_label', 120);
                $table->string('prize_type', 32);
                $table->string('rarity', 24)->index();
                $table->unsignedTinyInteger('slice_index')->default(0);
                $table->decimal('base_bolts', 12, 2)->default(0);
                $table->decimal('multiplier_applied', 4, 2)->default(1.00);
                $table->decimal('final_bolts', 12, 2)->default(0);
                $table->boolean('doubled_token_used')->default(false);
                $table->boolean('doubled_token_saved')->default(false);
                $table->json('metadata')->nullable();
                $table->timestamp('spun_at')->index();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('user_reward_inventory')) {
            Schema::create('user_reward_inventory', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->index();
                $table->string('source', 32)->index(); // wheel | advent_2027
                $table->string('item_type', 40)->index(); // two_x_token | wheel_recharge | vps_days | vps_voucher | vps_nano_pass | site_slot | badge_2027
                $table->string('label', 120);
                $table->string('rarity', 24)->default('rare');
                $table->json('value')->nullable();
                $table->string('status', 24)->default('available')->index(); // available | redeemed | expired
                $table->timestamp('expires_at')->nullable()->index();
                $table->timestamp('redeemed_at')->nullable();
                $table->json('metadata')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('advent_claims')) {
            Schema::create('advent_claims', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->index();
                $table->string('discord_id', 32)->index();
                $table->string('event_key', 32)->default('nye_2027');
                $table->unsignedTinyInteger('day_number');
                $table->boolean('is_recovery')->default(false);
                $table->string('prize_key', 64);
                $table->string('prize_label', 120);
                $table->string('prize_type', 32);
                $table->string('rarity', 24)->index();
                $table->decimal('base_bolts', 12, 2)->default(0);
                $table->decimal('booster_multiplier', 4, 2)->default(1.00);
                $table->decimal('final_bolts', 12, 2)->default(0);
                $table->string('ip_hash', 64)->nullable();
                $table->json('metadata')->nullable();
                $table->timestamp('claimed_at');
                $table->timestamps();

                $table->unique(['user_id', 'event_key', 'day_number'], 'advent_user_event_day_unique');
                $table->unique(['discord_id', 'event_key', 'day_number'], 'advent_discord_event_day_unique');
            });
        }

        if (!Schema::hasTable('user_badges')) {
            Schema::create('user_badges', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->index();
                $table->string('badge_key', 48);
                $table->string('label', 120);
                $table->string('rarity', 24)->default('legendary');
                $table->string('source', 40)->default('advent_2027');
                $table->timestamp('awarded_at');
                $table->timestamps();

                $table->unique(['user_id', 'badge_key'], 'user_badges_unique');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('user_badges');
        Schema::dropIfExists('advent_claims');
        Schema::dropIfExists('user_reward_inventory');
        Schema::dropIfExists('wheel_spins');

        if (Schema::hasTable('discord_stats')) {
            Schema::table('discord_stats', function (Blueprint $table) {
                if (Schema::hasColumn('discord_stats', 'active_boosts')) {
                    $table->dropColumn('active_boosts');
                }
                if (Schema::hasColumn('discord_stats', 'active_boosts_synced_at')) {
                    $table->dropColumn('active_boosts_synced_at');
                }
            });
        }
    }
};
