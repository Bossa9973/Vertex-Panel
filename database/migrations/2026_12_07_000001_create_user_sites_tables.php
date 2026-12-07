<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('user_sites')) {
            Schema::create('user_sites', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('uuid', 36)->unique();
                $table->string('template_id', 64);
                $table->string('preset_id', 64)->nullable();
                $table->string('slug', 63)->unique();
                $table->string('custom_domain', 255)->nullable()->unique();
                $table->string('custom_domain_status', 32)->default('none'); // none, pending_dns, verifying, active, error
                $table->string('cf_hostname_id', 128)->nullable();
                $table->timestamp('custom_domain_requested_at')->nullable();
                $table->timestamp('custom_domain_verified_at')->nullable();
                $table->text('custom_domain_error')->nullable();
                $table->string('status', 24)->default('draft'); // draft, published, suspended
                $table->json('draft_config');
                $table->json('published_config')->nullable();
                $table->timestamp('published_at')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'status']);
                $table->index(['custom_domain_status', 'custom_domain_requested_at'], 'user_sites_domain_cleanup_idx');
            });
        }

        if (!Schema::hasTable('site_template_presets')) {
            Schema::create('site_template_presets', function (Blueprint $table) {
                $table->id();
                $table->string('template_id', 64);
                $table->string('slug', 64)->unique();
                $table->string('name', 120);
                $table->text('description')->nullable();
                $table->text('thumbnail_url')->nullable();
                $table->json('config');
                $table->boolean('is_active')->default(true);
                $table->integer('sort_order')->default(0);
                $table->timestamps();

                $table->index(['template_id', 'is_active']);
            });
        }

        if (!Schema::hasTable('site_form_submissions')) {
            Schema::create('site_form_submissions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('site_id')->constrained('user_sites')->cascadeOnDelete();
                $table->string('form_type', 48)->default('contact');
                $table->string('sender_name', 120)->nullable();
                $table->string('sender_email', 190)->nullable();
                $table->text('message');
                $table->json('payload')->nullable();
                $table->string('ip_hash', 64)->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['site_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('site_form_submissions');
        Schema::dropIfExists('site_template_presets');
        Schema::dropIfExists('user_sites');
    }
};
