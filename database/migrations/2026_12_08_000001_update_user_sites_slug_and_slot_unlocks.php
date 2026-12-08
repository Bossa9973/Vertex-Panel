<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('user_sites') && Schema::hasColumn('user_sites', 'slug')) {
            $driver = DB::getDriverName();
            if ($driver === 'mysql' || $driver === 'mariadb') {
                DB::statement('ALTER TABLE user_sites MODIFY slug VARCHAR(63) NULL');
            } elseif ($driver === 'pgsql') {
                DB::statement('ALTER TABLE user_sites ALTER COLUMN slug DROP NOT NULL');
            } else {
                Schema::table('user_sites', function (Blueprint $table) {
                    $table->string('slug', 63)->nullable()->change();
                });
            }
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'extra_site_slots')) {
                    $table->unsignedSmallInteger('extra_site_slots')->default(0);
                }
                if (!Schema::hasColumn('users', 'extra_site_unlocked_at')) {
                    $table->timestamp('extra_site_unlocked_at')->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (Schema::hasColumn('users', 'extra_site_unlocked_at')) {
                    $table->dropColumn('extra_site_unlocked_at');
                }
                if (Schema::hasColumn('users', 'extra_site_slots')) {
                    $table->dropColumn('extra_site_slots');
                }
            });
        }

        if (Schema::hasTable('user_sites') && Schema::hasColumn('user_sites', 'slug')) {
            $driver = DB::getDriverName();
            if ($driver === 'mysql' || $driver === 'mariadb') {
                DB::statement('ALTER TABLE user_sites MODIFY slug VARCHAR(63) NOT NULL');
            } elseif ($driver === 'pgsql') {
                DB::statement('ALTER TABLE user_sites ALTER COLUMN slug SET NOT NULL');
            } else {
                Schema::table('user_sites', function (Blueprint $table) {
                    $table->string('slug', 63)->nullable(false)->change();
                });
            }
        }
    }
};
