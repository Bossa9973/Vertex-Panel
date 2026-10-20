<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Creates staff_punishments table to record strikes and punishments
     * against abusive or misbehaving staff members.
     * Strike 1: Formal Warning
     * Strike 2: Stop and 4-Day Suspension of all their VMs
     * Strike 3: Staff removal and instant VM wipe on hypervisor + DB
     */
    public function up(): void
    {
        if (!Schema::hasTable('staff_punishments')) {
            Schema::create('staff_punishments', function (Blueprint $table) {
                $table->id();
                $table->string('staff_discord_id', 32)->index();
                $table->unsignedBigInteger('staff_user_id')->nullable()->index();
                $table->tinyInteger('strike_level')->comment('1=Warning, 2=Suspension, 3=Demotion & Wipe');
                $table->text('reason');
                $table->string('action_taken', 255);
                $table->json('vm_ids_affected')->nullable();
                $table->timestamp('suspended_until')->nullable()->index();
                $table->timestamp('unsuspended_at')->nullable()->index();
                $table->string('issued_by_discord_id', 32)->index();
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('staff_punishments');
    }
};
