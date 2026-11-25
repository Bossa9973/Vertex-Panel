<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pterodactyl_deploys', function (Blueprint $table) {
            $table->string('subdomain_slug', 64)->nullable()->index()->after('wings_fqdn');
            $table->string('cf_tunnel_id', 64)->nullable()->after('subdomain_slug');
            $table->string('cf_panel_record_id', 64)->nullable()->after('cf_tunnel_id');
            $table->string('cf_wings_record_id', 64)->nullable()->after('cf_panel_record_id');
        });
    }

    public function down(): void
    {
        Schema::table('pterodactyl_deploys', function (Blueprint $table) {
            $table->dropColumn([
                'subdomain_slug',
                'cf_tunnel_id',
                'cf_panel_record_id',
                'cf_wings_record_id',
            ]);
        });
    }
};
