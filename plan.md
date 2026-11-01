# Support Ticket System Architecture & Execution Plan

> **Project**: Vertex Support Ecosystem (AI Support Bot & Vertex Panel)  
> **Target Scope**: Admin Pre-Escalation Visibility, Exclusive Claiming & 20-Minute Takeover System, and Automated Staff Resolution Rewards  
> **Status**: Approved via `/grill-me` alignment — Ready for Implementation  

---

## 1. Executive Summary

This plan details the full implementation required to resolve three major operational issues in the ticketing system:
1. **Pre-Escalation Visibility**: Support staff and administrators were previously blocked from viewing newly opened tickets due to hardcoded channel permission denies (`deny: [ViewChannel]`), which only granted view access if the AI escalated the ticket.
2. **Exclusive Claiming & 20-Minute Inactivity Protocol**: When an admin/staff member claims a ticket or speaks in it, they will receive exclusive access (other staff are excluded from viewing). The claimer has a **20-minute active reply window**. Each reply from the claimer refreshes this timer. If 20 minutes elapse without a reply, the ticket is not closed, but its visibility is restored to all admins with a **"Take Over Ticket"** option. When a new admin takes over, they receive exclusive access.
3. **Automated Staff Resolution Rewards (BOLTs)**: Resolving or closing a ticket now automatically triggers the reward evaluation pipeline (`evaluateAndAward`), gating payout on strict anti-abuse criteria ($\ge 2$ substantive replies $\ge 10$ chars $\ge 20$s apart, $\ge 1$ client message, $\ge 2$ min duration, and AI quality pass). Successful payouts and failures are logged to the staff audit channel and direct messaged to the staff member.

---

## 2. Complete State Machine & Workflow

```
┌────────────────────────────────────────────────────────────────────────┐
│                        1. Ticket Created by User                       │
│  - Ticket channel created (ticket-<user>-####)                         │
│  - User permissions: View, Send, Read History                          │
│  - Admins & Support Roles: View, Send, Read History (SHARED VISIBILITY)│
│  - Bot greeting sent with "Claim Ticket" and "Close" controls          │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                ┌───────────────────┴───────────────────┐
                ▼                                       ▼
    [Staff clicks "Claim Ticket"]          [Staff sends first message]
                │                                       │
                └───────────────────┬───────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   2. Admin Takes Over / Exclusive Claim                │
│  - Claimer assigned in DB: ticket.claimedBy = admin.id                │
│  - AI paused: continueWithAi = false, staffActive = true              │
│  - Channel Permissions ISOLATED:                                       │
│      • Claimer gets explicit ALLOW: ViewChannel, SendMessages          │
│      • Shared Admin/Support Role gets DENY: ViewChannel (Excluded)    │
│  - 20-Minute Inactivity Timer Starts                                   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
      ┌─────────────────────────────┴─────────────────────────────┐
      ▼                                                           ▼
[Claimer sends message < 20m]                     [20 minutes elapse without reply]
      │                                                           │
      ▼                                                           ▼
┌───────────────────────────┐             ┌───────────────────────────────────────────────┐
│ Timer Refreshed (+20 mins)│             │ 3. Inactivity Timeout & Re-Opening            │
│ Ticket remains private    │             │ - Shared Admin/Support role View RESTORED     │
└───────────────────────────┘             │ - Ticket marked available for takeover        │
                                          │ - Notice posted: "Claimer inactive for 20m"   │
                                          │ - "Take Over Ticket" button activated         │
                                          └───────────────────────┬───────────────────────┘
                                                                  │
                                                      [Admin B clicks Take Over]
                                                                  │
                                                                  ▼
                                          ┌───────────────────────────────────────────────┐
                                          │ 4. Admin B Exclusive Takeover                 │
                                          │ - Claimer updated: ticket.claimedBy = Admin B │
                                          │ - Admin A explicit allow overwrite revoked    │
                                          │ - Admin B gets explicit allow overwrite       │
                                          │ - Shared roles set back to DENY: ViewChannel  │
                                          │ - Fresh 20-minute timer started for Admin B   │
                                          └───────────────────────┬───────────────────────┘
                                                                  │
                                                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                        5. Ticket Resolution & Closure Pipeline                          │
│  Triggered by: Staff "Close Ticket" -> Confirm, Client confirmation, or 5-Star Rating   │
│                                                                                         │
│  A. Strict Quality Gates Evaluated:                                                     │
│     1. Active Claimer substantive messages >= 2 (>= 10 chars, >= 20s apart)             │
│     2. Client messages >= 1                                                             │
│     3. Ticket duration >= 2 minutes (120,000 ms)                                        │
│     4. AI Support Quality Audit evaluates transcript -> must PASS                       │
│                                                                                         │
│  B. Panel API Execution:                                                                │
│     - POST /api/bot/staff/ticket-reward                                                 │
│     - Authenticated via BOT_API_SECRET                                                  │
│     - Credits 22-30 BOLTs to staff linked account on dash.vertexnodes.top               │
│                                                                                         │
│  C. Audit & Transparency Logging:                                                       │
│     - Success / Failure logged to Staff Audit channel (TRANSCRIPT_CHANNEL_ID)           │
│     - Private DM delivered to staff member with reward balance or unlinked notice       │
│                                                                                         │
│  D. Channel Cleanup:                                                                    │
│     - Generate & save HTML transcript to Panel & Discord log channel                    │
│     - Channel archived / deleted                                                        │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Component Architecture & Code Modifications

### 3.1. Ticket Creation & Pre-Escalation Visibility
**File**: `AI-support-bot-main/src/utils/ticketManager.js`
* **Change**: Remove the explicit `deny: [PermissionFlagsBits.ViewChannel]` applied to `rolesToHide` on ticket creation.
* **Implementation**:
  ```javascript
  // On ticket creation: Grant Admin and Support roles ViewChannel, SendMessages, ReadMessageHistory
  const staffRoleIds = [
    config.tickets?.supportRoleId,
    process.env.ADMIN_ROLE_ID,
    process.env.BOLTS_ADMIN_ROLE_ID,
    config.happyHour?.adminRoleId
  ].filter(Boolean);

  for (const roleId of [...new Set(staffRoleIds)]) {
    permissionOverwrites.push({
      id: roleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks
      ]
    });
  }
  ```

### 3.2. Exclusive Claim Isolation & Inactivity Takeover Protocol
**Files**: `AI-support-bot-main/src/utils/ticketManager.js` & `AI-support-bot-main/src/utils/resolutionManager.js`
* **New Methods in `ticketManager.js`**:
  * `isolateClaimerAccess(channel, claimerId)`:
    * Gives `claimerId` explicit `allow: [ViewChannel, SendMessages]`.
    * Sets shared admin/support roles to `deny: [ViewChannel]`.
  * `reopenStaffAccess(channel, previousClaimerId)`:
    * Restores shared admin/support roles to `allow: [ViewChannel]`.
    * Retains previous claimer overwrite or neutralizes it so all admins can view.
  * `transferClaimerAccess(channel, previousClaimerId, newClaimerId)`:
    * Removes/denies `previousClaimerId` explicit overwrite.
    * Grants `newClaimerId` explicit `allow: [ViewChannel, SendMessages]`.
    * Sets shared admin/support roles back to `deny: [ViewChannel]`.
* **Timers & Logic in `resolutionManager.js`**:
  * **20-Minute Active Reply Timer**:
    * `CLAIM_ACTIVE_WINDOW_MS = 20 * 60 * 1000` (20 minutes).
    * `onTicketClaimed(channel, staffUser)`: Starts `claimer_active_window` timer.
    * `onStaffReply(channel, staffUser)`: If message is from the active claimer, clears and restarts `claimer_active_window` timer.
    * `onClaimerInactivityTimeout(channel, claimerId)`:
      * Calls `ticketManager.reopenStaffAccess(channel, claimerId)`.
      * Updates DB: `ticket.takeoverAvailable = true`.
      * Posts takeover embed to the channel with the **"Take Over Ticket"** (`ticket_takeover`) button.
    * `onTakeover(channel, newStaffUser)`:
      * Updates DB: `ticket.claimedBy = newStaffUser.id`, `ticket.claimedAt = now`, `ticket.takeoverAvailable = false`.
      * Calls `ticketManager.transferClaimerAccess(channel, oldClaimerId, newStaffUser.id)`.
      * Starts fresh 20-minute active reply timer for `newStaffUser`.

### 3.3. Interaction & Message Handlers
**File**: `AI-support-bot-main/src/handlers/buttonHandler.js`
* **`ticket_claim` Handler**:
  * Calls `ticketManager.isolateClaimerAccess(channel, user.id)`.
  * Starts 20-minute active reply timer via `resolutionManager.onTicketClaimed`.
  * Posts success embed confirming exclusive claim.
* **`ticket_takeover` Handler**:
  * Verifies caller is a staff/admin member and not the inactive claimer.
  * Replaces claimer with new staff member.
  * Calls `resolutionManager.onTakeover(channel, user)`.
* **`ticket_close_confirm` Handler (Staff Close)**:
  * **CRITICAL FIX**: Currently only called `ticketManager.closeTicket(channel, user)`.
  * **Updated**: Now invokes `await staffRewardManager.evaluateAndAward(channel, user, 'staff_closed', null)` before archiving/deleting, ensuring staff members earn their BOLTs when they resolve and close tickets!

**File**: `AI-support-bot-main/src/handlers/messageHandler.js`
* **Staff Message Detection**:
  * If ticket is unclaimed: automatically triggers `isolateClaimerAccess` and assigns the speaking staff member as active claimer.
  * If speaking staff member is the active claimer: refreshes the 20-minute inactivity timer.
  * Enforces the 10-char message and 20s interval tracking for `staffSubstantiveMessages`.

### 3.4. Staff Reward Manager & Strict Quality Gates
**File**: `AI-support-bot-main/src/utils/staffRewardManager.js`
* **Strict Evaluation Gates**:
  1. `ticket.staffSubstantiveMessages >= 2` ($\ge 10$ characters, $\ge 20$s apart).
  2. `ticket.clientMessageCount >= 1`.
  3. Ticket duration $\ge 120,000$ ms (2 minutes).
  4. AI Support Quality Audit (`auditTicketSupportQuality`) passes.
* **Panel API Crediting**:
  * Calls `panelApi.claimStaffTicketReward(staffId, channel.id, ticket.userId, resolutionType, options)`.
* **Logging & Notifications**:
  * Sends embed to `STAFF_AUDIT_CHANNEL_ID` (or `TRANSCRIPT_CHANNEL_ID`):
    * Awarded amount, new balance, daily progress (`daily_earned / 300 BOLTs`, `daily_count / 12 tickets`).
    * If failed: Clear rejection reason (e.g. "Staff Discord account not linked to Vertex Panel", "Daily cap reached").
  * Delivers private DM to staff member.

### 3.5. Environment & Panel Secrets
**File**: `AI-support-bot-main/.env`
* Sync `PANEL_BOT_SECRET` with the production panel's `BOT_API_SECRET` to resolve the `401 Unauthorized: invalid bot token` error.
* Ensure `ADMIN_ROLE_ID`, `SUPPORT_ROLE_ID`, and `TRANSCRIPT_CHANNEL_ID` are accurately mapped.

---

## 4. Verification & Testing Strategy

1. **Visibility Test**:
   * Open a new ticket with a test account.
   * Verify an admin/staff account can immediately see and read the channel without AI escalation.
2. **Exclusive Claim Test**:
   * Click "Claim Ticket" or send a message as Staff A.
   * Verify Staff A has access.
   * Check Discord role permissions: verify other staff cannot view the channel.
3. **20-Minute Inactivity & Takeover Test**:
   * Simulate/test 20-minute timer expiration.
   * Verify shared staff role view is restored.
   * Verify "Take Over Ticket" button appears.
   * Have Staff B click "Take Over Ticket".
   * Verify Staff B is now the exclusive claimer, Staff A is excluded, and new 20-minute timer starts.
4. **Staff Reward Execution Test**:
   * Have Staff B send $\ge 2$ substantive responses.
   * Close ticket via "Close Ticket" -> "Confirm Close".
   * Verify `evaluateAndAward` executes.
   * Verify Panel API credits 25 BOLTs to Staff B.
   * Verify audit log in Discord audit channel and DM to Staff B.
