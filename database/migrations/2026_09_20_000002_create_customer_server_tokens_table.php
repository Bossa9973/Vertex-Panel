<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('customer_server_tokens', function (Blueprint $table) {
            $table->id();

            // The actual token string (mp_ prefix + 40 random chars)
            $table->string('token', 64)->unique()->index();

            // The VPS this token grants access to
            $table->foreignId('server_id')
                  ->constrained('servers')
                  ->cascadeOnDelete();

            // The reseller who issued this token
            $table->foreignId('reseller_id')
                  ->constrained('users')
                  ->cascadeOnDelete();

            // Optional: link back to the payment that created this server
            $table->foreignId('reseller_payment_link_id')
                  ->nullable()
                  ->constrained('reseller_payment_links')
                  ->nullOnDelete();

            // Label for the reseller to identify the customer (e.g. email or name)
            $table->string('customer_label')->nullable();

            // When this token stops working (nullable = never expires)
            $table->timestamp('expires_at')->nullable();

            // Soft revocation — reseller can kill a token without deleting the row
            $table->boolean('revoked')->default(false);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('customer_server_tokens');
    }
};
