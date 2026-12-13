# Vertex Panel Discord Bot (`LumenHelper`) Architecture

## Overview

The Discord bot in `/root/Vertex-Panel/bot/` (`LumenHelper`, built on `discord.py >= 2.3.0` and `httpx >= 0.27.0`) bridges Discord community engagement, staff ticket auditing, VM lifecycle administration, anti-abuse enforcement, and CEO economy/billing controls with the Laravel Vertex Panel (`BotApiController`).

- **Entrypoint**: [`main.py`](file:///root/Vertex-Panel/bot/main.py) — instantiates `LumenHelper`, loads all 20 cogs in `COGS_TO_LOAD`, handles single-pass guild/global slash command syncing (`self._commands_synced`), handles case-insensitive `vdb` prefix commands cleanly, installs global slash (`on_tree_error`) and prefix (`on_command_error`) handlers, and closes the shared `panel_api` HTTP client on shutdown.
- **Configuration**: [`config.py`](file:///root/Vertex-Panel/bot/config.py) — parses environment variables safely (`parse_int`, `parse_int_set`, `parse_bool`), defaults `PANEL_PUBLIC_URL` (`https://dash.vertexnodes.top`) and `PANEL_SSL_VERIFY` (`true`), resolves CEO/Admin/Head Admin/Relocation role and user IDs, and persists runtime overrides (e.g., `/set_log_channel`) in `bot/data/bot_settings.json`.
- **Panel HTTP Client**: [`panel_api.py`](file:///root/Vertex-Panel/bot/panel_api.py) — shared `httpx.AsyncClient` with `X-Bot-Secret` header auth, `PANEL_SSL_VERIFY` control, query-parameter encoding (`params=...`), structured error dictionaries (`{"ok": False, "error": ...}`), and clean shutdown via `close_client()`.
- **Shared Utilities (`utils/`)**:
  - [`utils/formatting.py`](file:///root/Vertex-Panel/bot/utils/formatting.py): `safe_float`, `safe_int`, `safe_str`, `is_valid_positive_amount`, `is_valid_non_negative_amount`, `format_bolt_amount`, `format_date`, `format_discord_timestamp`, `truncate_text`, `escape_codeblock`, `add_chunked_fields`.
  - [`utils/permissions.py`](file:///root/Vertex-Panel/bot/utils/permissions.py): DM-safe `is_admin` (Admin, Head Admin, Guild Owner, CEO), `is_staff_or_admin` (Staff, Admin, Head Admin, Guild Owner, CEO), `is_head_admin_or_owner`, `is_ceo_user`, `check_is_ceo`, `is_admin_member`, `can_manage_relocation_nodes`, `log_to_channel`, `enforce_ceo_with_alert`.
  - [`utils/views.py`](file:///root/Vertex-Panel/bot/utils/views.py): `BaseSafeView` (safe timeout auto-disable, error containment, `deny_interaction`, `disable_all`, `snapshot_disabled_states`/`restore_disabled_states`) and `BaseSafeModal`.
- **Security & Indexed Audit Logging**:
  - [`security_alerts.py`](file:///root/Vertex-Panel/bot/security_alerts.py): ID/permission-based CEO, Admin, and Staff checks (no spoofable role-name substring matching) and owner security alert DM dispatch.
  - [`indexed_logger.py`](file:///root/Vertex-Panel/bot/indexed_logger.py): Indexed security/audit embed logging (`log_staff_slip`, VM audit logs) with backtick escaping.
- **Templates (`templates/`)**:
  - [`templates/deletion_transcript.py`](file:///root/Vertex-Panel/bot/templates/deletion_transcript.py): Escaped HTML transcript generator (`generate_deletion_transcript_html`) for `/vm-delete`.

---

## Permission Tiers

| Tier | Enforcement Source | Capabilities |
| :--- | :--- | :--- |
| **Public / Member** | Any Discord user | `/help`, `/plans`, `/earn`, `/redeem`, Stats panel buttons, DM confirmation views (`/vm-delete`, `/relocate`, `/restore-vm`, `/re-give`, `purge`) |
| **Staff** (`manage_messages=True` visibility) | `is_staff_or_admin` / `is_admin_or_staff` (`DISCORD_STAFF_ROLE_ID`, `DISCORD_ADMIN_ROLE_ID`, `DISCORD_HEAD_ADMIN_ROLE_ID`, `Administrator`, Guild Owner, CEO) | `/fix-status`, `/userinfo`, `/txinfo`, `/restore-vm`, `/re-give`, `/resolve-ticket` (`!resolve-ticket`), `/ticket-audit` (`!ticket-audit`), `/ticket-stats` (`!ticket-stats`), `/secure-ba` (non-staff/self checks enforced), `!spawnpanel` |
| **Admin** (`manage_messages=True` visibility) | `is_admin` (`DISCORD_ADMIN_ROLE_ID`, `DISCORD_HEAD_ADMIN_ROLE_ID`, `Administrator`, Guild Owner, CEO) | `/set_log_channel`, `/vm-delete`, `/relocate`, `/listabuse`, `/listabusers`, `/punish_all_abusers`, `/suspend`, `/unsuspend`, `/abusers`, `/backup *`, `/purge-inactive` |
| **Head Admin / Owner** | `is_head_admin_or_owner` | `!vm-global-redeploy` |
| **Relocation Role** (`manage_messages=True` visibility) | `can_manage_relocation_nodes` (`RELOCATION_ADMIN_ROLE_ID`, `Administrator`, CEO) | `/relocate_node` |
| **CEO / Server Owner** (`administrator=True` visibility) | `is_ceo_or_server_owner` (`PRIMARY_CEO_IDS`, `CEO_USER_IDS`, `CEO_DISCORD_ID`, `CEO_ROLE_ID`, Guild Owner) — unauthorized attempts trigger `enforce_ceo_with_alert` | `/add_bolts`, `/add_balance`, `/deduct_balance`, `/set_balance`, `/balance add\|deduct\|set`, `/revoke_promo`, `/add_messages`, `/add_invites`, `/reset_user_stats`, `/reset_all_stats`, `/staff-strike`, `/staff-audit`, `/adopt-vm` (`!adopt-vm`), `/2x`, `/activity-grace`, `/activity-grace-status`, `/activity-grace-cancel`, `/list-ba`, `/sync-ba`, `/punish-ba`, `!regive-toggle`, `!sync` |

---

## Cogs & Command Inventory

| Cog Module | Cog Class | Slash & Prefix Commands |
| :--- | :--- | :--- |
| `cogs.public` | `PublicCommands` | `/help`, `/plans`, `/earn`, `/redeem` |
| `cogs.panel` | `Panel` | `!spawnpanel`, persistent `StatsView` buttons |
| `cogs.tracker` | `Tracker` | Passive listeners: `on_message` (guild-only), `on_invite_create`, `on_invite_delete`, `on_member_join`, `on_member_remove`, `on_member_update` |
| `cogs.admin_inspect` | `AdminInspectCog` | `/set_log_channel`, `/userinfo`, `/txinfo` |
| `cogs.economy_admin` | `EconomyAdminCog` | `/add_bolts`, `/add_balance`, `/deduct_balance`, `/set_balance`, `/balance add\|deduct\|set`, `/revoke_promo`, `/add_messages`, `/add_invites`, `/reset_user_stats`, `/reset_all_stats` |
| `cogs.staff_discipline` | `StaffDisciplineCog` | `/staff-strike`, `/staff-audit` |
| `cogs.tickets` | `TicketsCog` | `/resolve-ticket` (`!resolve-ticket`), `/ticket-audit` (`!ticket-audit`), `/ticket-stats` (`!ticket-stats`) |
| `cogs.abuse` | `Abuse` | `/listabuse`, `/listabusers`, `/punish_all_abusers`, `/suspend`, `/unsuspend`, `/abusers` |
| `cogs.booster_abuse` | `BoosterAbuseCog` | `/list-ba` (`!list-ba`, `!listba`), `/sync-ba` (`!sync-ba`, `!syncba`), `/punish-ba` (`!punish-ba`, `!punishba`), `/secure-ba` (`!secure-ba`, `!secureba`) |
| `cogs.purge` | `Purge` | `/purge-inactive` (and persistent `purge_dash:*` / `purge_dm:*` interaction handlers) |
| `cogs.vm_delete` | `VmDeleteCog` | `/vm-delete` |
| `cogs.fix_status` | `FixStatusCog` | `/fix-status` |
| `cogs.relocate` | `RelocateCog` | `/relocate`, `/relocate_node` |
| `cogs.redeploy` | `RedeployCog` | `!vm-global-redeploy`, `/restore-vm` |
| `cogs.regive` | `RegiveCog` | `!regive-toggle`, `/re-give` (`!re-give`) |
| `cogs.adopt_vm` | `AdoptVmCog` | `/adopt-vm` (`!adopt-vm`) |
| `cogs.backup` | `Backup` | `/backup nodes`, `/backup all`, `/backup node`, `/backup vm`, `/backup server`, `/backup set_tier` |
| `cogs.event_2x` | `Event2X` | `/2x` |
| `cogs.activity_grace` | `ActivityGrace` | `/activity-grace`, `/activity-grace-status`, `/activity-grace-cancel` |
| `cogs.background_tasks` | `BackgroundTasks` | Headless background queue & sweep loops |

---

## Background Loops & Intervals

| Cog | Loop Task | Interval | Responsibility |
| :--- | :--- | :--- | :--- |
| `cogs.tracker` | `_periodic_flush` | `30s` (exponential backoff up to `120s` on API failure) | Flushes buffered Discord message counts to `/api/bot/add-message`; restores counts on failure |
| `cogs.background_tasks` | `pterodactyl_dm_task` | `60s` | Polls `/api/bot/pterodactyl-dm/poll`, delivers deploy/failure DMs, marks sent on delivery success |
| `cogs.background_tasks` | `staff_unsuspend_sweep_task` | `5m` | Calls `/api/bot/admin/staff-unsuspend-sweep`, restores Discord roles, notifies staff and audit log |
| `cogs.background_tasks` | `owner_security_alert_sweep_task` | `15s` | Polls `/api/bot/owner-alerts/poll` and DMs panel CEO/owners for critical web-side security alerts |
| `cogs.booster_abuse` | `booster_audit_task` | `5m` | Reconciles active Discord server boosters against panel booster-abuse/freeze/wipe lifecycle |
| `cogs.event_2x` | `sync_task` | `60s` | Syncs 2X multiplier event member/boost counts, concludes finished events, posts final summary |
| `cogs.event_2x` | `dm_batcher_task` | `2s` | Batched DM delivery for 2X event conclusion notifications with rate-limit handling |
| `cogs.activity_grace` | `reminder_loop` | `30s` | Dispatches 5-wave inactivity reminder DMs for active `/activity-grace` campaigns |
| `cogs.purge` | `_purge_worker_loop` (per session) | `60s` check | Sends Reminder #1 / #2 and sweeps expired unconfirmed inactive sessions safely behind session locks |

---

## Persistent JSON State Files (`bot/data/`)

| File Path | Owner Module | Purpose |
| :--- | :--- | :--- |
| `bot/data/bot_settings.json` | `config.py` | Runtime overrides such as `log_channel_id` set via `/set_log_channel` |
| `bot/data/activity_grace_campaign.json` | `cogs/activity_grace.py` | Active/completed 5-wave inactivity grace reminder campaign state |
| `bot/data/booster_notified.json` | `cogs/booster_abuse.py` | Tracks notified boost-removal grace windows to prevent duplicate alerts across restarts |
| `bot/data/purge_sessions.json` | `cogs/purge.py` | Multi-session `/purge-inactive` server states, confirmation timestamps, and pagination state |

---

## Verification

Run the syntax check and offline automated test suite from `/root/Vertex-Panel`:

```bash
python3 -m compileall -q bot
python3 bot/tests/smoke_check.py
python3 -m unittest discover -s bot/tests -p "test_*.py" -v
```
