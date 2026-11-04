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
        if (!Schema::hasTable('server_deletion_archives')) {
            Schema::create('server_deletion_archives', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('server_id')->nullable()->index();
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->string('discord_id', 32)->nullable()->index();
                $table->string('name', 191);
                $table->string('hostname', 191)->nullable();
                $table->unsignedBigInteger('vmid')->nullable();
                $table->unsignedBigInteger('node_id')->nullable()->index();
                $table->string('node_name', 191)->nullable();
                $table->string('template_uuid', 64)->nullable();
                $table->string('template_name', 191)->nullable();
                $table->string('plan_name', 191)->nullable();
                $table->string('plan_tier', 32)->default('free');
                $table->decimal('cpu', 5, 2)->default(1.00);
                $table->unsignedBigInteger('memory_bytes')->default(1073741824);
                $table->unsignedBigInteger('disk_bytes')->default(21474836480);
                $table->string('description', 255)->nullable();
                $table->timestamp('original_created_at')->nullable();
                $table->timestamp('expires_at')->nullable();
                $table->timestamp('activity_expires_at')->nullable();
                $table->timestamp('deleted_at')->useCurrent();
                $table->string('deleted_by_discord_id', 32)->nullable();
                $table->string('deletion_method', 64)->nullable();
                $table->json('raw_properties')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'deleted_at']);
                $table->index(['discord_id', 'deleted_at']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('server_deletion_archives');
    }
};

