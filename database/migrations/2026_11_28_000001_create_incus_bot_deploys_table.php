<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('incus_bot_deploys')) {
            Schema::create('incus_bot_deploys', function (Blueprint $table) {
                $table->id();

                $table->foreignId('user_id')
                    ->constrained()
                    ->cascadeOnDelete();

                $table->foreignId('server_id')
                    ->nullable()
                    ->constrained()
                    ->nullOnDelete();

                $table->unsignedBigInteger('vmid')->nullable();

                // pending -> provisioning -> installing -> complete | failed | removed
                $table->string('status', 32)->default('pending')->index();

                // Per-deploy 64-hex secret for authenticated bundle download & webhook POST
                $table->string('deploy_secret', 64)->unique();

                // Encrypted JSON (Discord token, IDs, secret key, VMGuard webhook, etc.)
                $table->text('config')->nullable();

                // Encrypted JSON populated on completion (bot_tag, guild_id, incus_version, etc.)
                $table->text('summary')->nullable();

                $table->string('guild_id', 32)->nullable();
                $table->boolean('install_vmguard')->default(true);
                $table->string('vmguard_mode', 32)->default('ALERT_ONLY');

                $table->text('error')->nullable();

                $table->timestamps();

                $table->index(['server_id', 'status']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('incus_bot_deploys');
    }
};
