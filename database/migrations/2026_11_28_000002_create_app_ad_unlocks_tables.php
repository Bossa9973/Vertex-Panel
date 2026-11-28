<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('app_ad_unlocks')) {
            Schema::create('app_ad_unlocks', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('server_id')->nullable()->constrained('servers')->cascadeOnDelete();
                $table->string('app_key', 48)->default('incus_bot');
                $table->unsignedTinyInteger('links_completed')->default(0);
                $table->unsignedTinyInteger('links_required')->default(3);
                $table->timestamp('unlocked_at')->nullable();
                $table->timestamp('consumed_at')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'server_id', 'app_key'], 'app_ad_unlocks_lookup');
            });
        }

        if (!Schema::hasTable('app_ad_unlock_sessions')) {
            Schema::create('app_ad_unlock_sessions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('unlock_id')->constrained('app_ad_unlocks')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->unsignedBigInteger('server_id')->nullable();
                $table->string('app_key', 48)->default('incus_bot');
                $table->unsignedTinyInteger('step_number')->default(1);
                $table->string('token', 64)->unique();
                $table->string('client_nonce_hash', 64)->nullable();
                $table->text('shrinkme_url')->nullable();
                $table->text('destination_url');
                $table->string('status', 32)->default('pending');
                $table->string('ip_address', 45)->nullable();
                $table->text('user_agent')->nullable();
                $table->string('claim_referer', 512)->nullable();
                $table->timestamp('started_at');
                $table->timestamp('shrinkme_landed_at')->nullable();
                $table->timestamp('verified_at')->nullable();
                $table->timestamp('claimed_at')->nullable();
                $table->timestamp('expires_at');
                $table->timestamps();

                $table->index(['unlock_id', 'status']);
                $table->index(['token', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('app_ad_unlock_sessions');
        Schema::dropIfExists('app_ad_unlocks');
    }
};
