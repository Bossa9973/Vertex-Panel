<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reseller_storefronts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reseller_id')->constrained('users')->cascadeOnDelete();
            $table->string('uuid', 64)->unique();
            $table->string('slug', 64)->unique();
            $table->string('name', 100)->default('Cloud VPS');
            $table->string('tagline', 255)->default('High-performance NVMe cloud instances deployed in seconds.');
            $table->string('primary_color', 30)->default('#7b39fc');
            $table->string('accent_color', 30)->default('#f87b52');
            $table->string('theme_mode', 20)->default('dark');
            $table->text('custom_css')->nullable();
            $table->json('enabled_plans')->nullable();
            $table->json('enabled_coins')->nullable();
            $table->string('support_link')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index('reseller_id');
            $table->index('slug');
            $table->index('uuid');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reseller_storefronts');
    }
};
