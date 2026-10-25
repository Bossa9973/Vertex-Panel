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
        if (!Schema::hasTable('support_tickets')) {
            Schema::create('support_tickets', function (Blueprint $table) {
                $table->id();
                $table->string('ticket_channel_id', 64)->unique();
                $table->unsignedInteger('ticket_number')->nullable()->index();
                $table->string('user_discord_id', 32)->index();
                $table->string('user_username', 64)->nullable();
                $table->string('category', 64)->default('general_support')->index();
                $table->string('status', 32)->default('open')->index(); // open, needs_staff, claimed, closed
                $table->string('claimed_by_discord_id', 32)->nullable()->index();
                $table->timestamp('claimed_at')->nullable();
                $table->timestamp('last_staff_reply_at')->nullable();
                $table->timestamp('last_client_reply_at')->nullable();
                $table->timestamp('closed_at')->nullable()->index();
                $table->string('closed_by_discord_id', 32)->nullable();
                $table->string('close_reason', 255)->nullable();
                $table->string('ai_audit_verdict', 16)->nullable()->index(); // PASS, FAIL, PENDING
                $table->decimal('ai_audit_score', 5, 2)->nullable();
                $table->text('ai_audit_reasoning')->nullable();
                $table->tinyInteger('rating_stars')->nullable()->index(); // 1-5
                $table->decimal('bolts_awarded', 8, 2)->default(0.00);
                $table->text('initial_reason')->nullable();
                $table->timestamps();

                $table->index(['status', 'created_at']);
                $table->index(['claimed_by_discord_id', 'status']);
            });
        }

        if (!Schema::hasTable('support_ticket_transcripts')) {
            Schema::create('support_ticket_transcripts', function (Blueprint $table) {
                $table->id();
                $table->string('ticket_channel_id', 64)->unique();
                $table->longText('html_content')->nullable();
                $table->mediumText('plain_text')->nullable();
                $table->unsignedInteger('message_count')->default(0);
                $table->unsignedInteger('file_size_bytes')->default(0);
                $table->timestamps();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('support_ticket_transcripts');
        Schema::dropIfExists('support_tickets');
    }
};
