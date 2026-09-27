<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reseller_payment_links', function (Blueprint $table) {
            if (!Schema::hasColumn('reseller_payment_links', 'pay_address')) {
                $table->string('pay_address')->nullable()->after('nowpayments_status');
            }
            if (!Schema::hasColumn('reseller_payment_links', 'pay_amount')) {
                $table->decimal('pay_amount', 24, 12)->nullable()->after('pay_address');
            }
            if (!Schema::hasColumn('reseller_payment_links', 'pay_currency')) {
                $table->string('pay_currency', 30)->nullable()->after('pay_amount');
            }
            if (!Schema::hasColumn('reseller_payment_links', 'qr_code_url')) {
                $table->text('qr_code_url')->nullable()->after('pay_currency');
            }
        });
    }

    public function down(): void
    {
        Schema::table('reseller_payment_links', function (Blueprint $table) {
            $cols = array_filter(['pay_address', 'pay_amount', 'pay_currency', 'qr_code_url'], function ($col) {
                return Schema::hasColumn('reseller_payment_links', $col);
            });
            if (!empty($cols)) {
                $table->dropColumn(array_values($cols));
            }
        });
    }
};
