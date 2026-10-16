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
        if (Schema::hasTable('discord_invited_users')) {
            Schema::table('discord_invited_users', function (Blueprint $table) {
                if (!Schema::hasColumn('discord_invited_users', 'is_rejoin')) {
                    $table->boolean('is_rejoin')->default(false)->after('is_fake');
                }
                if (!Schema::hasColumn('discord_invited_users', 'claimed_at')) {
                    $table->timestamp('claimed_at')->nullable()->after('status')->index();
                }
                if (!Schema::hasColumn('discord_invited_users', 'updated_at')) {
                    $table->timestamp('updated_at')->nullable()->after('created_at');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('discord_invited_users')) {
            Schema::table('discord_invited_users', function (Blueprint $table) {
                if (Schema::hasColumn('discord_invited_users', 'is_rejoin')) {
                    $table->dropColumn('is_rejoin');
                }
                if (Schema::hasColumn('discord_invited_users', 'claimed_at')) {
                    $table->dropColumn('claimed_at');
                }
                if (Schema::hasColumn('discord_invited_users', 'updated_at')) {
                    $table->dropColumn('updated_at');
                }
            });
        }
    }
};
