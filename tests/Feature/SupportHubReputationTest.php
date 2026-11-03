<?php

use Convoy\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

it('calculates 5-category reputation scores and tiers for staff', function () {
    $admin = User::factory()->create([
        'root_admin' => true,
        'discord_id' => 'staff_discord_101',
    ]);

    if (Schema::hasTable('support_tickets')) {
        DB::table('support_tickets')->insert([
            'ticket_channel_id'      => 'chan_test_901',
            'ticket_number'          => 901,
            'user_discord_id'        => 'client_user_555',
            'claimed_by_discord_id'  => 'staff_discord_101',
            'status'                 => 'closed',
            'rating_stars'           => 5,
            'ai_audit_verdict'       => 'PASS',
            'ai_audit_score'         => 95.0,
            'bolts_awarded'          => 10.0,
            'inactivity_drop_count'  => 0,
            'takeover_count'         => 0,
            'created_at'             => now(),
            'updated_at'             => now(),
        ]);
    }

    $response = $this->actingAs($admin)->getJson('/api/admin/support-hub/staff');

    $response->assertOk();
    $data = $response->json();
    expect($data['ok'])->toBeTrue();
    expect($data['staff'])->toBeArray();

    $staffMember = collect($data['staff'])->firstWhere('discord_id', 'staff_discord_101');
    expect($staffMember)->not->toBeNull();
    expect($staffMember['reputation_score'])->toBeGreaterThanOrEqual(70);
    expect($staffMember['tier'])->toBeIn(['elite', 'senior', 'junior', 'probationary']);
    expect($staffMember['reputation_breakdown'])->toHaveKeys(['csat', 'audit', 'responsiveness', 'throughput', 'discipline']);
});
