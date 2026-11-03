<?php

namespace Convoy\Http\Controllers\Admin;

use Convoy\Http\Controllers\Controller;
use Convoy\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class SupportHubController extends Controller
{
    /**
     * Get KPI summary metrics for the Support Hub dashboard.
     * GET /api/admin/support-hub/overview
     */
    public function overview(Request $request): JsonResponse
    {
        $hasTicketsTable = Schema::hasTable('support_tickets');
        $hasBoosterTable = Schema::hasTable('booster_abuse_trackers');
        $hasPunishmentsTable = Schema::hasTable('staff_punishments');

        $totalTickets = $hasTicketsTable ? DB::table('support_tickets')->count() : 0;
        $openTickets = $hasTicketsTable ? DB::table('support_tickets')->where('status', 'open')->count() : 0;
        $needsStaffTickets = $hasTicketsTable ? DB::table('support_tickets')->where('status', 'needs_staff')->count() : 0;
        $claimedTickets = $hasTicketsTable ? DB::table('support_tickets')->where('status', 'claimed')->count() : 0;
        $closedTickets = $hasTicketsTable ? DB::table('support_tickets')->where('status', 'closed')->count() : 0;

        $totalBoltsRewarded = $hasTicketsTable ? (float) DB::table('support_tickets')->sum('bolts_awarded') : 0.00;
        $avgRating = $hasTicketsTable ? (float) (DB::table('support_tickets')->whereNotNull('rating_stars')->avg('rating_stars') ?? 0.0) : 0.0;
        
        $totalAudited = $hasTicketsTable ? DB::table('support_tickets')->whereIn('ai_audit_verdict', ['PASS', 'FAIL'])->count() : 0;
        $passedAudited = $hasTicketsTable ? DB::table('support_tickets')->where('ai_audit_verdict', 'PASS')->count() : 0;
        $auditPassRate = $totalAudited > 0 ? round(($passedAudited / $totalAudited) * 100, 1) : 100.0;

        $boostersInGrace = $hasBoosterTable ? DB::table('booster_abuse_trackers')->where('status', 'notice_sent')->count() : 0;
        $boostersFrozen = $hasBoosterTable ? DB::table('booster_abuse_trackers')->where('status', 'frozen')->count() : 0;
        $boostersWiped = $hasBoosterTable ? DB::table('booster_abuse_trackers')->where('status', 'punished_wiped')->count() : 0;

        $staffStrikes = $hasPunishmentsTable ? DB::table('staff_punishments')->count() : 0;

        return response()->json([
            'ok' => true,
            'metrics' => [
                'total_tickets'         => $totalTickets,
                'open_tickets'          => $openTickets,
                'needs_staff_tickets'   => $needsStaffTickets,
                'claimed_tickets'       => $claimedTickets,
                'closed_tickets'        => $closedTickets,
                'total_bolts_rewarded'  => $totalBoltsRewarded,
                'average_rating'        => round($avgRating, 2),
                'audit_pass_rate'       => $auditPassRate,
                'total_audited'         => $totalAudited,
                'boosters_in_grace'     => $boostersInGrace,
                'boosters_frozen'       => $boostersFrozen,
                'boosters_wiped'        => $boostersWiped,
                'staff_strikes_total'   => $staffStrikes,
            ]
        ]);
    }

    /**
     * Get paginated, searchable list of tickets.
     * GET /api/admin/support-hub/tickets
     */
    public function tickets(Request $request): JsonResponse
    {
        if (!Schema::hasTable('support_tickets')) {
            return response()->json(['ok' => true, 'tickets' => ['data' => [], 'total' => 0]]);
        }

        $perPage = min((int) $request->query('per_page', 25), 100);
        $status = $request->query('status');
        $category = $request->query('category');
        $search = trim((string) $request->query('search', ''));

        $query = DB::table('support_tickets')->orderBy('id', 'desc');

        if ($status && in_array($status, ['open', 'needs_staff', 'claimed', 'closed'], true)) {
            $query->where('status', $status);
        }

        if ($category && $category !== 'all') {
            $query->where('category', $category);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('ticket_channel_id', 'like', "%{$search}%")
                  ->orWhere('user_discord_id', 'like', "%{$search}%")
                  ->orWhere('user_username', 'like', "%{$search}%")
                  ->orWhere('claimed_by_discord_id', 'like', "%{$search}%")
                  ->orWhere('close_reason', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $q->orWhere('ticket_number', (int) $search);
                }
            });
        }

        $paginated = $query->paginate($perPage);

        return response()->json([
            'ok'      => true,
            'tickets' => $paginated,
        ]);
    }

    /**
     * Get ticket details, transcript HTML, and AI audit reasoning.
     * GET /api/admin/support-hub/tickets/{channelId}/transcript
     */
    public function ticketTranscript(Request $request, string $channelId): JsonResponse
    {
        $ticket = DB::table('support_tickets')->where('ticket_channel_id', $channelId)->first();
        if (!$ticket) {
            return response()->json(['ok' => false, 'error' => 'Ticket not found.'], 404);
        }

        $transcript = DB::table('support_ticket_transcripts')
            ->where('ticket_channel_id', $channelId)
            ->first();

        // Linked creator user account if registered
        $creatorUser = User::where('discord_id', $ticket->user_discord_id)->first(['id', 'name', 'email', 'credits']);
        // Linked staff user account if claimed
        $staffUser = $ticket->claimed_by_discord_id 
            ? User::where('discord_id', $ticket->claimed_by_discord_id)->first(['id', 'name', 'email']) 
            : null;

        return response()->json([
            'ok'         => true,
            'ticket'     => $ticket,
            'creator'    => $creatorUser,
            'staff'      => $staffUser,
            'transcript' => [
                'html_content'  => $transcript?->html_content,
                'plain_text'    => $transcript?->plain_text,
                'message_count' => (int) ($transcript?->message_count ?? 0),
                'created_at'    => $transcript?->created_at,
            ]
        ]);
    }

    /**
     * Get staff reputation directory, dynamic 100-pt rep score, earnings, and strikes.
     * GET /api/admin/support-hub/staff
     */
    public function staff(Request $request): JsonResponse
    {
        // Gather all staff members: root_admin = 1 or users with discord_id who claimed tickets
        $staffDiscordIds = collect();

        if (Schema::hasTable('support_tickets')) {
            $ticketStaff = DB::table('support_tickets')
                ->whereNotNull('claimed_by_discord_id')
                ->distinct()
                ->pluck('claimed_by_discord_id');
            $staffDiscordIds = $staffDiscordIds->merge($ticketStaff);
        }

        $adminUsers = User::where('root_admin', 1)
            ->whereNotNull('discord_id')
            ->pluck('discord_id');
        $staffDiscordIds = $staffDiscordIds->merge($adminUsers)->unique()->filter()->values();

        $staffList = [];

        foreach ($staffDiscordIds as $discordId) {
            $user = User::where('discord_id', $discordId)->first();

            // Stats from support_tickets
            $claimedCount = 0;
            $closedCount = 0;
            $avgStars = 0.0;
            $starBreakdown = ['1' => 0, '2' => 0, '3' => 0, '4' => 0, '5' => 0];
            $auditPasses = 0;
            $auditFails = 0;
            $auditAvgScore = 0.0;
            $lifetimeBolts = 0.00;

            if (Schema::hasTable('support_tickets')) {
                $tickets = DB::table('support_tickets')
                    ->where('claimed_by_discord_id', $discordId)
                    ->get();

                $claimedCount = $tickets->count();
                $closedCount = $tickets->where('status', 'closed')->count();

                $ratedTickets = $tickets->whereNotNull('rating_stars');
                if ($ratedTickets->count() > 0) {
                    $avgStars = round((float) $ratedTickets->avg('rating_stars'), 2);
                    foreach ($ratedTickets as $rt) {
                        $s = (string) $rt->rating_stars;
                        if (isset($starBreakdown[$s])) {
                            $starBreakdown[$s]++;
                        }
                    }
                }

                $auditPasses = $tickets->where('ai_audit_verdict', 'PASS')->count();
                $auditFails = $tickets->where('ai_audit_verdict', 'FAIL')->count();
                $auditedWithScore = $tickets->whereNotNull('ai_audit_score');
                if ($auditedWithScore->count() > 0) {
                    $auditAvgScore = round((float) $auditedWithScore->avg('ai_audit_score'), 1);
                }

                $lifetimeBolts = (float) $tickets->sum('bolts_awarded');
            }

            $inactivityDrops = 0;
            $takeovers = 0;

            if (Schema::hasTable('support_tickets')) {
                if (Schema::hasColumn('support_tickets', 'dropped_by_staff_id')) {
                    $inactivityDrops = DB::table('support_tickets')
                        ->where('dropped_by_staff_id', $discordId)
                        ->count();
                }

                if (isset($tickets) && Schema::hasColumn('support_tickets', 'takeover_count')) {
                    $takeovers = (int) $tickets->sum('takeover_count');
                }
            }

            // Fallback lifetime earnings from credit_transactions if available
            if ($user && Schema::hasTable('credit_transactions')) {
                $txSum = (float) DB::table('credit_transactions')
                    ->where('user_id', $user->id)
                    ->where('reference_id', 'like', 'TICKET-%')
                    ->sum('amount');
                if ($txSum > $lifetimeBolts) {
                    $lifetimeBolts = $txSum;
                }
            }

            // Strikes from staff_punishments
            $strikesCount = 0;
            $activeSuspension = false;
            if (Schema::hasTable('staff_punishments')) {
                $punishments = DB::table('staff_punishments')
                    ->where('staff_discord_id', $discordId)
                    ->get();
                $strikesCount = $punishments->count();
                $now = now();
                $activeSuspension = $punishments->contains(function ($p) use ($now) {
                    return $p->suspended_until && $p->suspended_until > $now && empty($p->unsuspended_at);
                });
            }

            // Dynamic 5-Category 100-Point Reputation Score Calculation
            // Pillar 1: Customer Satisfaction (CSAT - 25 pts)
            $c1Csat = (isset($ratedTickets) && $ratedTickets->count() > 0) ? ($avgStars / 5.0) * 25.0 : 20.0;

            // Pillar 2: Technical Quality & AI Audit (25 pts)
            $totalAudits = $auditPasses + $auditFails;
            $passRate = $totalAudits > 0 ? ($auditPasses / (float) $totalAudits) : 1.0;
            $c2Audit = $passRate * 25.0;

            // Pillar 3: Responsiveness & Retention (20 pts)
            $c3Responsiveness = max(0.0, 20.0 - ($inactivityDrops * 3.0) - ($takeovers * 2.0));

            // Pillar 4: Resolution Throughput (15 pts)
            $c4Throughput = min(15.0, ($closedCount / 30.0) * 15.0);

            // Pillar 5: Disciplinary Standing (15 pts)
            $c5Discipline = max(0.0, 15.0 - ($strikesCount * 15.0));

            if ($activeSuspension) {
                $finalRepScore = 0;
            } else {
                $rawSum = $c1Csat + $c2Audit + $c3Responsiveness + $c4Throughput + $c5Discipline;
                $finalRepScore = max(0, min(100, (int) round($rawSum)));
            }

            // Staff Ranking Tiers
            $tier = 'probationary';
            if ($finalRepScore >= 90) {
                $tier = 'elite';
            } elseif ($finalRepScore >= 75) {
                $tier = 'senior';
            } elseif ($finalRepScore >= 55) {
                $tier = 'junior';
            }

            $staffList[] = [
                'discord_id'             => $discordId,
                'user_id'                => $user?->id,
                'username'               => $user?->name ?? 'Discord Staff',
                'email'                  => $user?->email,
                'current_credits'        => (float) ($user?->credits ?? 0.00),
                'root_admin'             => (bool) ($user?->root_admin ?? false),
                'reputation_score'       => $finalRepScore,
                'tier'                   => $tier,
                'reputation_breakdown'   => [
                    'csat'               => round($c1Csat, 1),
                    'audit'              => round($c2Audit, 1),
                    'responsiveness'     => round($c3Responsiveness, 1),
                    'throughput'         => round($c4Throughput, 1),
                    'discipline'         => round($c5Discipline, 1),
                ],
                'inactivity_drops'       => $inactivityDrops,
                'takeovers'              => $takeovers,
                'claimed_count'          => $claimedCount,
                'closed_count'           => $closedCount,
                'lifetime_bolts_earned'  => $lifetimeBolts,
                'average_stars'          => $avgStars,
                'star_breakdown'         => $starBreakdown,
                'audit_passes'           => $auditPasses,
                'audit_fails'            => $auditFails,
                'audit_avg_score'        => $auditAvgScore,
                'strikes_count'          => $strikesCount,
                'is_suspended'           => $activeSuspension,
            ];
        }

        // Sort by reputation score descending
        usort($staffList, fn ($a, $b) => $b['reputation_score'] <=> $a['reputation_score']);

        return response()->json([
            'ok'    => true,
            'staff' => $staffList,
        ]);
    }

    /**
     * Get live monitoring telemetry for Booster Abuse, Staff Hoarding Queue, and User Shield.
     * GET /api/admin/support-hub/monitoring
     */
    public function monitoring(Request $request): JsonResponse
    {
        // 1. Booster Abuse Watch
        $boosters = [];
        if (Schema::hasTable('booster_abuse_trackers')) {
            $boosters = DB::table('booster_abuse_trackers')
                ->whereIn('status', ['notice_sent', 'frozen'])
                ->orWhereNotNull('wipe_due_at')
                ->orderBy('id', 'desc')
                ->limit(50)
                ->get()
                ->map(function ($b) {
                    $user = User::find($b->user_id);
                    $now = now()->timestamp;
                    $freezeDue = $b->freeze_due_at ? strtotime($b->freeze_due_at) : null;
                    $wipeDue = $b->wipe_due_at ? strtotime($b->wipe_due_at) : null;

                    return [
                        'id'                     => $b->id,
                        'user_id'                => $b->user_id,
                        'username'               => $user?->name ?? 'User #' . $b->user_id,
                        'discord_id'             => $b->discord_id,
                        'status'                 => $b->status,
                        'is_left_server'         => (bool) $b->is_left_server,
                        'is_booster_blacklisted' => (bool) $b->is_booster_blacklisted,
                        'boost_removed_at'       => $b->boost_removed_at,
                        'freeze_due_at'          => $b->freeze_due_at,
                        'freeze_seconds_left'    => $freezeDue ? max(0, $freezeDue - $now) : null,
                        'wipe_due_at'            => $b->wipe_due_at,
                        'wipe_seconds_left'      => $wipeDue ? max(0, $wipeDue - $now) : null,
                        'frozen_at'              => $b->frozen_at,
                    ];
                });
        }

        // 2. Staff Hoarding & Active Queue
        $activeQueue = [];
        if (Schema::hasTable('support_tickets')) {
            $activeQueue = DB::table('support_tickets')
                ->whereIn('status', ['claimed', 'needs_staff'])
                ->orderBy('claimed_at', 'asc')
                ->limit(50)
                ->get()
                ->map(function ($t) {
                    $claimedTs = $t->claimed_at ? strtotime($t->claimed_at) : null;
                    $lastReplyTs = $t->last_staff_reply_at ? strtotime($t->last_staff_reply_at) : null;
                    $now = now()->timestamp;

                    $responseAgeSec = null;
                    $hoardingSecLeft = null;
                    if ($claimedTs && !$lastReplyTs) {
                        $responseAgeSec = max(0, $now - $claimedTs);
                        $hoardingSecLeft = max(0, 600 - $responseAgeSec); // 10 minutes limit
                    }

                    return [
                        'id'                     => $t->id,
                        'ticket_channel_id'      => $t->ticket_channel_id,
                        'ticket_number'          => $t->ticket_number,
                        'user_discord_id'        => $t->user_discord_id,
                        'user_username'          => $t->user_username,
                        'category'               => $t->category,
                        'status'                 => $t->status,
                        'claimed_by_discord_id'  => $t->claimed_by_discord_id,
                        'claimed_at'             => $t->claimed_at,
                        'response_age_sec'       => $responseAgeSec,
                        'hoarding_sec_left'      => $hoardingSecLeft,
                    ];
                });
        }

        return response()->json([
            'ok'         => true,
            'monitoring' => [
                'booster_abuse' => $boosters,
                'staff_queue'   => $activeQueue,
            ]
        ]);
    }

    /**
     * Perform interactive administrative override actions from Support Hub.
     * POST /api/admin/support-hub/actions
     */
    public function performAction(Request $request): JsonResponse
    {
        $request->validate([
            'action' => 'required|string|in:force_wipe_booster,forgive_booster,force_unclaim_ticket',
            'target_id' => 'required',
        ]);

        $action = $request->input('action');
        $targetId = $request->input('target_id');

        switch ($action) {
            case 'force_wipe_booster':
                $tracker = DB::table('booster_abuse_trackers')->where('id', $targetId)->first();
                if (!$tracker) {
                    return response()->json(['ok' => false, 'error' => 'Booster tracker record not found.'], 404);
                }

                $user = User::find($tracker->user_id);
                if (!$user) {
                    return response()->json(['ok' => false, 'error' => 'Linked user account not found.'], 404);
                }

                // Call BotApiController wipe execution
                $botApi = app(\Convoy\Http\Controllers\Bot\BotApiController::class);
                $wipeResult = $botApi->executeBoosterUserWipe($user, 'ADMIN_SUPPORT_HUB');

                DB::table('booster_abuse_trackers')->where('id', $targetId)->update([
                    'status'                 => 'punished_wiped',
                    'punished_at'            => now(),
                    'punished_by_discord_id' => 'ADMIN_OVERRIDE',
                    'is_booster_blacklisted' => true,
                    'updated_at'             => now(),
                ]);

                return response()->json([
                    'ok'      => true,
                    'message' => 'Booster hypervisor VMs permanently wiped and user blacklisted.',
                    'details' => $wipeResult,
                ]);

            case 'forgive_booster':
                DB::table('booster_abuse_trackers')->where('id', $targetId)->update([
                    'status'                 => 'resolved_reboosted',
                    'freeze_due_at'          => null,
                    'wipe_due_at'            => null,
                    'is_actively_boosting'   => true,
                    'updated_at'             => now(),
                ]);

                return response()->json([
                    'ok'      => true,
                    'message' => 'Booster status restored and freeze/wipe timers cleared.',
                ]);

            case 'force_unclaim_ticket':
                $ticket = DB::table('support_tickets')->where('ticket_channel_id', $targetId)->first();
                if (!$ticket) {
                    return response()->json(['ok' => false, 'error' => 'Ticket not found.'], 404);
                }

                DB::table('support_tickets')->where('ticket_channel_id', $targetId)->update([
                    'status'                => 'needs_staff',
                    'claimed_by_discord_id' => null,
                    'claimed_at'            => null,
                    'updated_at'            => now(),
                ]);

                return response()->json([
                    'ok'      => true,
                    'message' => 'Ticket unassigned from staff and returned to queue.',
                ]);

            default:
                return response()->json(['ok' => false, 'error' => 'Unsupported action.'], 400);
        }
    }
}
