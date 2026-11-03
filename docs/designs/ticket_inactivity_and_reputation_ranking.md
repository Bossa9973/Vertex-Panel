# Discord Support Ticket Inactivity, Client AI Resumption & 5-Category Reputation Ranking

* **Author:** Bossa9973
* **Status:** Proposed
* **Date:** 2026-11-03

---

## Overview

In the Discord customer support environment managed by `ai-support-bot` and `Vertex-Panel`, tickets claimed by human staff members immediately disable automated AI assistance (`continueWithAi: false`). If the assigned staff member becomes unresponsive, ticket creators are left waiting in silent channels without assistance. While a 20-minute peer takeover timer exists, it relies entirely on secondary staff being online and available to intervene.

This design document specifies the architecture and implementation for:
1. **Client Inactivity Choice Gate (Minute 25)**: When staff does not respond for 25 continuous minutes following a client message, the bot delivers an interactive prompt in the ticket channel enabling the user to resume troubleshooting with the AI Assistant or re-alert the support team.
2. **Automated Staff Unassignment & Accountability**: Selecting AI assistance revokes the inactive claim, clears exclusive channel permission overrides, restores shared staff visibility, and records an `inactivity_drop` event against the claimer.
3. **Vertex Panel 5-Category Reputation & Ranking Engine (100 Max Points)**: Replaces the coarse 3-factor calculation in `SupportHubController.php` with a balanced 5-pillar scoring model (Customer Satisfaction, Technical Quality, Responsiveness, Throughput, and Disciplinary Standing) to determine staff ranking tiers, while maintaining equal ticket claiming rights for all staff.

---

## The Problem

When a staff member claims an active support ticket in Discord or sends an initial message, the bot isolates channel visibility to that staff member and silences the AI assistant. If that staff member stops replying (e.g., due to multitasking, stepping away, or losing connection), the client has no recourse:
* **User Abandonment**: The client is trapped in an unresponsive channel, unable to ask the AI for further help or self-service troubleshooting.
* **Passive Takeover Failure**: The 20-minute takeover protocol only unlocks a button for other staff. During low-concurrency shifts or off-peak hours when no other staff are active, tickets remain stranded indefinitely.
* **Flawed Reputation Attribution**: The existing 100-point staff reputation score in Vertex Panel does not track abandoned tickets or response delays. A staff member who claims tickets, goes idle for hours, and eventually posts two brief replies can still pass automated audit checks and receive reward credits.

---

## Goals

* **G1: End-User Agency**: Present an interactive prompt to the ticket creator at minute 25 of continuous staff silence, allowing the user to resume AI assistance or re-alert staff.
* **G2: Frictionless Context Continuity**: When the user resumes AI assistance, the AI must immediately ingest the client's pending messages and reply without forcing the user to repeat their problem.
* **G3: Automatic Unassignment & Permission Restoration**: On AI resumption, clear the inactive claimer (`claimedBy: null`, `staffActive: false`), restore the AI loop (`continueWithAi: true`), and revert Discord channel permissions from exclusive to shared staff visibility.
* **G4: Objective 5-Category Reputation Scoring**: Refactor `SupportHubController.php` into 5 distinct categories totaling 100 points: Customer Satisfaction (25 pts), Technical Quality (25 pts), Responsiveness & Retention (20 pts), Resolution Throughput (15 pts), and Disciplinary Standing (15 pts).
* **G5: Inactivity Telemetry**: Track `inactivity_drop_count` and `takeover_count` in `support_tickets` to penalize responsiveness scores on Vertex Panel.
* **G6: Equal Claiming Privileges**: Ensure all staff maintain equal access to claim incoming tickets without concurrency limits or queue lockouts.

---

## Non-Goals

* **NG1: Web-Based Ticket Chat Desk**: Staff ticket dialogue will not be moved into Vertex Panel; all ticket conversations remain native to Discord channels.
* **NG2: Automatic Inactivity Ticket Closure**: Inactive tickets will not be closed or discarded automatically without problem resolution.
* **NG3: Replacement of Peer Takeover**: The 20-minute peer takeover window will not be removed; it remains active as an internal staff handoff mechanism prior to the client prompt at minute 25.
* **NG4: Claim Concurrency Throttling**: Staff will not be blocked from claiming tickets based on their reputation score or tier rank.

---

## Open Questions

* None currently open; foundational problem statement, timing thresholds, and reputation weights have been verified in the brainstorming phase.

---

## Critical User Journeys (CUJs)

### CUJ 1: Client Resumes AI Assistance After Staff Inactivity
* **Given**: A ticket is claimed by Staff Member A, and the client sends a technical inquiry at 12:00.
* **When**: 12:25 arrives (25 minutes of continuous staff silence) with no staff reply.
* **Then**: The bot posts an interactive embed with "Resume with AI Assistant" and "Keep Waiting & Ping Team". The client clicks "Resume with AI Assistant". The bot unassigns Staff Member A, strips exclusive permission overrides, logs an `inactivity_drop` against Staff Member A, and the AI immediately generates a diagnostic response addressing the client's 12:00 message.

### CUJ 2: Staff Member Responds Inside Grace Period
* **Given**: Staff Member A has been silent for 24 minutes and 50 seconds following a client message.
* **When**: Staff Member A sends a reply at 24 minutes and 55 seconds.
* **Then**: The 25-minute timer is cancelled, choice buttons are prevented from rendering (or removed if already generated), and the ticket remains exclusively with Staff Member A.

### CUJ 3: Staff Reputation Scoring & Tier Update on Vertex Panel
* **Given**: Staff Member A accumulates 2 client inactivity drops and 1 peer takeover during the week.
* **When**: An administrator views the Staff Rep & Earnings tab in Vertex Panel.
* **Then**: `SupportHubController.php` calculates Category 3 (Responsiveness) as $20 - (2 \times 3) - (1 \times 2) = 12$ out of 20 points, displaying the individual pillar breakdown and updated tier badge.

---

## Technical Plan (Architecture)

### 1. System State Machine & Lifecycle Transitions

```mermaid
stateDiagram-v2
    [*] --> OpenAiActive : User creates ticket
    OpenAiActive --> StaffClaimedExclusive : Staff clicks Claim or sends message
    
    state StaffClaimedExclusive {
        [*] --> ActiveTimerRunning
        ActiveTimerRunning --> ActiveTimerRunning : Staff sends reply (Timer resets to 0)
    }

    StaffClaimedExclusive --> StaffIdlePeerTakeover : 20 minutes elapse without staff reply
    
    state StaffIdlePeerTakeover {
        [*] --> PeerButtonVisible
        PeerButtonVisible --> StaffClaimedExclusive : Peer takes over or Claimer replies
    }

    StaffIdlePeerTakeover --> ClientChoiceGate : 25 minutes elapse without staff reply
    
    state ClientChoiceGate {
        [*] --> PromptPosted
        PromptPosted --> OpenAiActive : Client clicks "Resume with AI" (Unassigns staff)
        PromptPosted --> StaffAlertedPending : Client clicks "Ping Staff" (Staff role alerted)
        PromptPosted --> StaffClaimedExclusive : Staff sends message (60s grace check passed)
    }

    StaffAlertedPending --> OpenAiActive : Client later clicks "Resume with AI"
    StaffAlertedPending --> StaffClaimedExclusive : Staff member claims or replies
    OpenAiActive --> [*] : Ticket resolved / closed
    StaffClaimedExclusive --> [*] : Ticket resolved / closed
```

### 2. Discord Support Bot Components (`ai-support-bot`)

#### A. Resolution & Inactivity Manager (`src/utils/resolutionManager.js`)
* **Dual-Timer Schedule**:
  * `CLAIM_ACTIVE_WINDOW_MS`: 20 minutes ($20 \times 60 \times 1000$).
  * `CLIENT_INACTIVITY_GATE_MS`: 25 minutes ($25 \times 60 \times 1000$).
* **Timer Anchoring Principle**:
  * When a client sends a message in a claimed ticket (`ticket.claimedBy` is set), the manager verifies if an unresponded client message anchor exists.
  * The timer measures strictly from the **first unresponded client message after the last staff message**. Subsequent client messages do not push back or reset this timestamp.
* **Timer Teardown**:
  * Cleared immediately upon `onStaffReply`, `onTakeover`, or `closeTicket`.
* **Client Prompt Generation (`triggerClientInactivityGate`)**:
  * Validates ticket is still open and unclaimed by another party.
  * Posts an interactive embed to the channel:
    * Title: `Staff Inactivity — Need Immediate Assistance?`
    * Description: Highlights that assigned staff (<@claimerId>) has been quiet for 25 minutes.
    * Buttons:
      * `ticket_client_resume_ai` (Style: Success, Label: `Resume with AI Assistant`, Emoji: `🤖`)
      * `ticket_client_ping_staff` (Style: Secondary, Label: `Keep Waiting & Ping Team`, Emoji: `🔔`)

#### B. Button Interaction Handler (`src/handlers/buttonHandler.js`)
* **Security Gate**:
  * Both buttons enforce `interaction.user.id === ticket.userId`. Non-creators receive an ephemeral rejection: `Only the ticket creator may select an inactivity option.`
* **`ticket_client_resume_ai` Execution**:
  1. **Race Condition Defense**: Checks `ticket.lastStaffReplyAt`. If `Date.now() - ticket.lastStaffReplyAt < 60000`, the action aborts with an ephemeral notification: `Staff has just replied! Please review the message.`
  2. **Unassignment & State Mutation**:
     * Sets `ticket.claimedBy = null`.
     * Sets `ticket.staffActive = false`.
     * Sets `ticket.continueWithAi = true`.
     * Sets `ticket.takeoverAvailable = false`.
     * Records `ticket.inactivityDropCount = (ticket.inactivityDropCount || 0) + 1`.
     * Records `ticket.lastDroppedByStaffId = previousClaimerId`.
  3. **Channel Overrides**: Calls `ticketManager.reopenStaffAccess(channel)` to strip the claimer's exclusive permission overrides and restore shared support role visibility.
  4. **Telemetry Sync**: Dispatches `/api/bot/tickets/sync` with `inactivity_drop_staff_id = previousClaimerId`.
  5. **Immediate AI Turnaround**: Fetches the pending unresponded client message and pushes it directly into the AI queue, generating an immediate context-aware diagnostic response.
* **`ticket_client_ping_staff` Execution**:
  1. Rate-limited to once every 15 minutes per ticket to prevent notification spam.
  2. Posts a high-priority mention to `<@&SUPPORT_ROLE_ID>` indicating the client is waiting for human assistance.

#### C. Message Handler Updates (`src/handlers/messageHandler.js`)
* When any staff member sends a message in a ticket where the client choice prompt is active:
  * The prompt message and buttons are deleted or updated to disabled state.
  * The 25-minute timer is cleared.

---

### 3. Vertex Panel Backend & API Components (`Vertex-Panel`)

#### A. Database Migration (`database/migrations/xxxx_xx_xx_add_inactivity_telemetry_to_support_tickets.php`)
Adds columns to `support_tickets`:
* `inactivity_drop_count`: `unsignedInteger` default `0`.
* `takeover_count`: `unsignedInteger` default `0`.
* `dropped_by_staff_id`: `string(32)` nullable.

#### B. Bot API Controller (`app/Http/Controllers/Bot/BotApiController.php`)
* Enhances `syncTicketState` to process incoming payload:
  * `inactivity_drop_staff_id`: When supplied, increments `inactivity_drop_count` on the ticket and logs an activity record in `staff_activity_log`.
  * `takeover_staff_id`: Increments `takeover_count`.

#### C. Support Hub Controller (`app/Http/Controllers/Admin/SupportHubController.php`)
Refactors `public function staff()` to calculate the 5-pillar 100-point reputation model:

$$\text{Reputation} = \min(100, \max(0, C_1 + C_2 + C_3 + C_4 + C_5))$$

1. **Category 1: Customer Satisfaction (CSAT - 25 Points)**:
   * Formula: $(\text{avg\_stars} / 5.0) \times 25.0$.
   * If unrated, defaults to $4.0 \text{ stars} = 20.0 \text{ points}$.
2. **Category 2: Technical Audit Quality (25 Points)**:
   * Formula: $(\text{audit\_passes} / \text{total\_audits}) \times 25.0$.
   * If zero audits exist, defaults to $25.0 \text{ points}$. Deducts proportionately for failed audits.
3. **Category 3: Responsiveness & Retention (20 Points)**:
   * Formula: $\max(0, 20.0 - (3.0 \times \text{inactivity\_drops}) - (2.0 \times \text{takeovers}))$.
   * Starts at full 20.0 points; penalizes unassigned drops and peer takeovers.
4. **Category 4: Resolution Throughput (15 Points)**:
   * Formula: $\min(15.0, (\text{closed\_tickets} / 30.0) \times 15.0)$.
   * Awards 0.5 points per closed ticket up to 30 tickets.
5. **Category 5: Disciplinary Standing (15 Points)**:
   * Formula: $\max(0, 15.0 - (15.0 \times \text{strikes}))$.
   * Formal strikes reduce category to 0 points. An active suspension immediately zeroes out the total reputation score ($0$).

#### Staff Ranking Tier Boundaries:
* **Elite Staff (Tier 1)**: 90–100 pts.
* **Senior Staff (Tier 2)**: 75–89 pts.
* **Junior Staff (Tier 3)**: 55–74 pts.
* **Probationary / At-Risk**: < 55 pts.

---

### 4. Vertex Panel Frontend (`resources/scripts/components/admin/supporthub/StaffRepTab.tsx`)

* Updates the staff table to display:
  * Tier badge with icon and distinct color styling (Elite: Gold/Emerald, Senior: Blue/Indigo, Junior: Slate, At-Risk: Amber/Rose).
  * 5-Pillar mini breakdown tooltip / progress indicators showing exact points per category ($C_1$ to $C_5$).
  * Inactivity drop count and peer takeover count columns in the audit drawer.

---

## Alternatives Considered

### Alternative A: Tier-Based Claim Concurrency Throttling
* **Pros**: Prevents lower-rated or at-risk staff from holding more than 1–2 tickets simultaneously.
* **Cons**: If ticket traffic surges during off-peak hours with low staff concurrency, restricting staff from claiming additional tickets starves clients and creates an artificial queue bottleneck.
* **Reason for Rejection**: `Rejected by author: Equal claiming privileges must be maintained across all staff tiers to prevent ticket starvation and queue bottlenecks during off-peak shifts.`

### Alternative B: Unrestricted Client Toggle Button (Anytime AI Resumption)
* **Pros**: Grants instantaneous control to the user at any point during support interaction.
* **Cons**: Enables users to impulsively toggle between human and AI while staff is actively investigating in an external terminal, causing state thrashing and conflicting guidance.
* **Reason for Rejection**: `Rejected by author: State thrashing and race conditions between staff and AI; client agency must be gated by a verified 25-minute inactivity threshold.`

### Alternative C: Passive Peer Takeover Without Client Recourse (Status Quo)
* **Pros**: Requires no client-facing Discord interface changes.
* **Cons**: Fails completely whenever secondary staff are offline or unavailable, stranding users in silent channels indefinitely.
* **Reason for Rejection**: `Rejected by author: Strands clients without recourse whenever secondary staff concurrency is low.`

### Alternative D: Automated Ticket Closure on Inactivity
* **Pros**: Artificially depresses queue metrics and enforces strict ticket closure times.
* **Cons**: Destroys customer satisfaction by closing tickets with unresolved issues and penalizing users for staff unresponsiveness.
* **Reason for Rejection**: `Rejected by author: Abruptly closing tickets without resolution damages customer trust and punishes users for staff delays.`

---

## Non-Functional Requirements

### Security & Privacy
* **Client Authority Verification**: The Discord interaction handler validates `interaction.user.id === ticket.userId` before accepting any button inputs. Staff or third-party users cannot trigger client resumption or spoof team pings.
* **Bot-to-Panel API Authentication**: All telemetry sync requests (`/api/bot/tickets/sync`) carry the existing shared bearer token (`BOT_API_SECRET`).

### Performance & Latency
* **Event Loop Non-Blocking**: Timer scheduling uses lightweight in-memory timeouts tracked by channel ID in `resolutionManager.js`.
* **Database Indexing**: The `support_tickets` table utilizes existing indexes on `claimed_by_discord_id` and `status` to ensure reputation aggregation executes in $< 15\text{ms}$.

### Rollout & Backward Compatibility
* **Schema Migration Safety**: New columns in `support_tickets` default to `0` or `null`, ensuring existing historical tickets continue to evaluate without data corruption or schema errors.
* **Graceful Fallback**: If `Vertex-Panel` is temporarily unreachable during an inactivity drop, `ai-support-bot` updates local SQLite/JSON state and retries the sync payload asynchronously.

---

## Detailed Implementation Plan

### Target Files to Create/Modify

#### 1. `/root/ai-support-bot/src/config.js` (Modify)
* **Type / Scope**: Bot Runtime Configuration
* **Proposed Changes**:
  * Add `tickets.clientInactivityGateMs = 25 * 60 * 1000` (25 minutes).
  * Add `tickets.clientPingStaffCooldownMs = 15 * 60 * 1000` (15 minutes).
  * Add `tickets.staffReplyGracePeriodMs = 60 * 1000` (60 seconds).
* **Rationale**: Centralizes timing parameters to prevent hardcoded magic numbers across handlers and allow environment overrides.

#### 2. `/root/ai-support-bot/src/utils/resolutionManager.js` (Modify)
* **Type / Scope**: Ticket Lifecycle & Timer Scheduling Subsystem
* **Proposed Changes**:
  * Add `clientInactivityTimers` Map (`channelId` $\rightarrow$ `{ timer, anchorTimestamp }`).
  * Add `onClientMessage(channel, ticket)`: Checks if `ticket.claimedBy` is set and no active anchor exists; initializes `anchorTimestamp = Date.now()` and schedules timer for 25 minutes.
  * Add `triggerClientInactivityGate(channel, ticket)`: Validates ticket state, constructs Discord embed with action row buttons (`ticket_client_resume_ai`, `ticket_client_ping_staff`), and posts to channel.
  * Update `onStaffReply`, `onTakeover`, and `closeTicket`: Clear and delete any active client inactivity timer for the channel.
* **Rationale**: Implements the core 25-minute timeout countdown anchored strictly to the first unresponded client message.

#### 3. `/root/ai-support-bot/src/utils/ticketManager.js` (Modify)
* **Type / Scope**: Discord Channel Permission & Overrides Manager
* **Proposed Changes**:
  * Add `reopenStaffAccess(channel)`: Removes exclusive claimer permissions (`ViewChannel`, `SendMessages`), clears the deny override on the support staff role, and restores shared visibility for all team members.
* **Rationale**: Reverts channel isolation when an idle staff member is unassigned so all staff can observe subsequent AI assistance.

#### 4. `/root/ai-support-bot/src/handlers/buttonHandler.js` (Modify)
* **Type / Scope**: Discord Component Interaction Router
* **Proposed Changes**:
  * Implement `ticket_client_resume_ai`:
    * Verify `interaction.user.id === ticket.userId`.
    * Verify `Date.now() - (ticket.lastStaffReplyAt || 0) >= 60000` (race guard).
    * Mutate ticket state: `claimedBy = null`, `staffActive = false`, `continueWithAi = true`, `takeoverAvailable = false`.
    * Track dropped staff ID and increment local `inactivityDropCount`.
    * Call `ticketManager.reopenStaffAccess(interaction.channel)`.
    * Call `panelApi.syncTicketState` with `inactivity_drop_staff_id`.
    * Post status embed in channel: `"[Notice] Ticket unassigned due to staff inactivity. AI Support is now active."`
    * Fetch pending client messages and trigger immediate AI response pipeline.
  * Implement `ticket_client_ping_staff`:
    * Verify `interaction.user.id === ticket.userId`.
    * Check 15-minute rate limit.
    * Post mention to support role with alert embed.
* **Rationale**: Provides secure, authenticated execution for client choice actions and completes the handoff back to the AI.

#### 5. `/root/ai-support-bot/src/handlers/messageHandler.js` (Modify)
* **Type / Scope**: Message Event Processing Pipeline
* **Proposed Changes**:
  * Hook client message processing: Call `resolutionManager.onClientMessage(message.channel, ticket)` if ticket is claimed.
  * Hook staff message processing: If client choice buttons are present in the channel, disable or remove them and clear the 25-minute timer.
* **Rationale**: Coordinates message arrival with timer initialization and teardown.

#### 6. `/root/ai-support-bot/tests/clientInactivityGate.test.js` (Create)
* **Type / Scope**: Automated Bot Integration Test Suite
* **Proposed Changes**:
  * Unit test timer anchoring on client messages following staff messages.
  * Unit test rejection of non-creator button clicks.
  * Unit test 60-second staff reply race guard.
  * Unit test state mutation and permission reversion on AI resumption.
* **Rationale**: Prevents regression in timeout mechanics, authorization checks, and state transitions.

#### 7. `/root/Vertex-Panel/database/migrations/2026_11_03_000001_add_inactivity_telemetry_to_support_tickets.php` (Create)
* **Type / Scope**: Database Schema Migration
* **Proposed Changes**:
  * Add `inactivity_drop_count` (`unsignedInteger`, default 0).
  * Add `takeover_count` (`unsignedInteger`, default 0).
  * Add `dropped_by_staff_id` (`string(32)`, nullable).
* **Rationale**: Persists inactivity telemetry per ticket for reputation score calculation and audit tracking.

#### 8. `/root/Vertex-Panel/app/Http/Controllers/Bot/BotApiController.php` (Modify)
* **Type / Scope**: Bot-to-Panel Webhook API Controller
* **Proposed Changes**:
  * Update `syncTicketState(Request $request)`:
    * Parse `inactivity_drop_staff_id`: When present, increment `inactivity_drop_count` on the ticket and record an activity log entry in `staff_activity_log`.
    * Parse `takeover_staff_id`: When present, increment `takeover_count`.
* **Rationale**: Receives and records telemetry emitted by the Discord bot.

#### 9. `/root/Vertex-Panel/app/Http/Controllers/Admin/SupportHubController.php` (Modify)
* **Type / Scope**: Admin Support Hub Controller
* **Proposed Changes**:
  * Refactor `staff(Request $request)` calculation:
    * $C_1$ (CSAT): $(\text{avg\_stars} / 5.0) \times 25.0$ (unrated default: 20.0).
    * $C_2$ (AI Audit): $(\text{audit\_passes} / \text{total\_audits}) \times 25.0$ (unaudited default: 25.0).
    * $C_3$ (Responsiveness): $\max(0, 20.0 - (3.0 \times \text{inactivity\_drops}) - (2.0 \times \text{takeovers}))$.
    * $C_4$ (Throughput): $\min(15.0, (\text{closed\_tickets} / 30.0) \times 15.0)$.
    * $C_5$ (Disciplinary Cleanliness): $\max(0, 15.0 - (15.0 \times \text{strikes}))$ (0 if suspended).
    * Total: $\min(100, \max(0, C_1 + C_2 + C_3 + C_4 + C_5))$.
    * Map total to `tier`: `elite` ($\ge 90$), `senior` ($\ge 75$), `junior` ($\ge 55$), `probationary` ($< 55$).
    * Include category breakdowns in JSON response: `csat_score`, `audit_score`, `responsiveness_score`, `throughput_score`, `disciplinary_score`, `inactivity_drops`, `takeovers`.
* **Rationale**: Replaces the crude 3-factor score with the comprehensive 5-pillar mathematical model.

#### 10. `/root/Vertex-Panel/resources/scripts/components/admin/supporthub/StaffRepTab.tsx` (Modify)
* **Type / Scope**: React Admin User Interface
* **Proposed Changes**:
  * Add tier badge column with color-coded pills (Elite: Gold/Emerald, Senior: Indigo, Junior: Slate, Probationary: Rose).
  * Render a 5-pillar hover popover/tooltip showing points scored in $C_1$ through $C_5$.
  * Add columns for inactivity drops and peer takeovers in the staff details drawer.
* **Rationale**: Provides administrators with clear visibility into how staff reputation is derived across each specific category.

#### 11. `/root/Vertex-Panel/tests/Feature/SupportHubReputationTest.php` (Create)
* **Type / Scope**: Backend PHPUnit Feature Test Suite
* **Proposed Changes**:
  * Test $C_1$ through $C_5$ edge cases (unrated defaults, zero audits, multiple drops, active suspensions).
  * Test tier mapping logic across all score boundaries ($54, 55, 74, 75, 89, 90$).
  * Test `syncTicketState` processing of inactivity drops.
* **Rationale**: Guarantees mathematical accuracy and regression protection for the reputation engine.

---

### Verification Plan

* **Compilation & Linting**:
  * Node Bot: `node --check src/utils/resolutionManager.js src/handlers/buttonHandler.js src/handlers/messageHandler.js`
  * Laravel Backend: `php -l app/Http/Controllers/Admin/SupportHubController.php && php -l app/Http/Controllers/Bot/BotApiController.php`
  * Frontend Build: `npm --prefix /root/Vertex-Panel run build`
* **Automated Unit & Feature Tests**:
  * Bot test suite: `npm --prefix /root/ai-support-bot test`
  * Panel test suite: `php /root/Vertex-Panel/artisan test tests/Feature/SupportHubReputationTest.php`
* **End-to-End Manual Scenario Verification**:
  1. Create a test ticket in Discord, claim it as Staff Member A, send a client message, fast-forward/simulate 25 minutes, verify client choice embed posts.
  2. Click "Resume with AI Assistant" as a non-creator $\rightarrow$ verify ephemeral rejection.
  3. Click "Resume with AI Assistant" as creator $\rightarrow$ verify Staff Member A unassigned, channel visible to staff role, telemetry synced to panel, AI responds immediately.
  4. Inspect Vertex Panel Staff Rep tab $\rightarrow$ verify Staff Member A's Responsiveness score dropped by 3 points and tier updated.

--------------------------------------------------------------------------------

<!-- Provenance: Indicates initial structural drafting via EGM. -->

*Drafted with EGM*
