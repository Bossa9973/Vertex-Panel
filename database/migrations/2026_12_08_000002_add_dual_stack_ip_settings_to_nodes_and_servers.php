<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('nodes', function (Blueprint $table) {
            if (!Schema::hasColumn('nodes', 'ip_allocation_mode')) {
                $table->string('ip_allocation_mode', 20)->default('ipv4_only')->after('network');
            }
            if (!Schema::hasColumn('nodes', 'primary_ip_version')) {
                $table->string('primary_ip_version', 10)->default('ipv4')->after('ip_allocation_mode');
            }
        });

        Schema::table('servers', function (Blueprint $table) {
            if (!Schema::hasColumn('servers', 'primary_ip_preference')) {
                $table->string('primary_ip_preference', 10)->nullable()->default(null)->after('hostname');
            }
        });

        try {
            Schema::table('ip_addresses', function (Blueprint $table) {
                $table->index(['address_pool_id', 'type', 'server_id'], 'ip_addresses_pool_type_server_idx');
            });
        } catch (\Throwable $e) {
            // Index may already exist on migrated databases
        }

        // Auto-detect existing nodes' initial allocation mode & primary version from attached IPAM pools.
        if (Schema::hasTable('nodes') && Schema::hasTable('address_pool_to_node') && Schema::hasTable('ip_addresses')) {
            $nodeIds = DB::table('nodes')->pluck('id');

            foreach ($nodeIds as $nodeId) {
                $types = DB::table('ip_addresses')
                    ->join('address_pool_to_node', 'ip_addresses.address_pool_id', '=', 'address_pool_to_node.address_pool_id')
                    ->where('address_pool_to_node.node_id', $nodeId)
                    ->distinct()
                    ->pluck('ip_addresses.type')
                    ->map(fn ($t) => strtolower((string) $t))
                    ->all();

                $hasV4 = in_array('ipv4', $types, true);
                $hasV6 = in_array('ipv6', $types, true);

                if ($hasV4 && $hasV6) {
                    $mode = 'dual_stack';
                    $primary = 'ipv4';
                } elseif ($hasV6 && !$hasV4) {
                    $mode = 'ipv6_only';
                    $primary = 'ipv6';
                } else {
                    $mode = 'ipv4_only';
                    $primary = 'ipv4';
                }

                DB::table('nodes')
                    ->where('id', $nodeId)
                    ->update([
                        'ip_allocation_mode' => $mode,
                        'primary_ip_version' => $primary,
                    ]);
            }
        }
    }

    public function down(): void
    {
        try {
            Schema::table('ip_addresses', function (Blueprint $table) {
                $table->dropIndex('ip_addresses_pool_type_server_idx');
            });
        } catch (\Throwable $e) {
        }

        Schema::table('servers', function (Blueprint $table) {
            if (Schema::hasColumn('servers', 'primary_ip_preference')) {
                $table->dropColumn('primary_ip_preference');
            }
        });

        Schema::table('nodes', function (Blueprint $table) {
            $cols = [];
            if (Schema::hasColumn('nodes', 'primary_ip_version')) {
                $cols[] = 'primary_ip_version';
            }
            if (Schema::hasColumn('nodes', 'ip_allocation_mode')) {
                $cols[] = 'ip_allocation_mode';
            }
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
