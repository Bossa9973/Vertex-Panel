"""
panel_api.py — Discord Bot ↔ Laravel Panel API bridge
======================================================
Replaces firebase_db.py entirely. All data now lives in MySQL via the panel.

All functions are async and use httpx under the hood.
The bot sends:  Authorization: Bot <BOT_API_SECRET>
"""

from __future__ import annotations

import asyncio
from typing import Any, Optional
import httpx

import config

PANEL_URL  = config.PANEL_URL
BOT_SECRET = config.BOT_API_SECRET
BASE_URL   = f"{PANEL_URL}/api/bot"

def _headers() -> dict:
    return {
        "Authorization": f"Bot {config.BOT_API_SECRET}",
        "Accept":        "application/json",
        "Content-Type":  "application/json",
    }

_client: Optional[httpx.AsyncClient] = None

def _get_client() -> httpx.AsyncClient:
    global _client
    if _client is None or _client.is_closed:
        # Short keepalive expiry (5s) avoids reusing stale idle Nginx/Cloudflare sockets
        limits = httpx.Limits(max_keepalive_connections=50, max_connections=200, keepalive_expiry=5.0)
        timeout = httpx.Timeout(15.0, connect=5.0)
        _client = httpx.AsyncClient(
            timeout=timeout,
            limits=limits,
            verify=config.PANEL_SSL_VERIFY,
            follow_redirects=True,
        )
    return _client


async def close_client() -> None:
    """Close the shared httpx.AsyncClient cleanly on bot shutdown."""
    global _client
    if _client is not None and not _client.is_closed:
        await _client.aclose()
        _client = None

async def _post(path: str, payload: dict, timeout: float = 15.0) -> dict:
    """POST to the panel bot API. Returns the JSON response or raises on error."""
    client = _get_client()
    try:
        r = await client.post(f"{BASE_URL}{path}", json=payload, headers=_headers(), timeout=timeout)
    except httpx.TimeoutException:
        raise Exception(f"Connection to {BASE_URL}{path} timed out after {timeout}s (check PANEL_URL in bot/.env)")
    except httpx.ConnectError as ce:
        raise Exception(f"Cannot connect to panel at {BASE_URL} ({ce or 'Connection refused'})")
    except Exception as ex:
        raise Exception(f"POST to {path} failed: {type(ex).__name__}: {ex or repr(ex)}")

    if r.status_code >= 400:
        err_msg = f"HTTP {r.status_code}"
        try:
            body = r.json()
            err_msg = body.get("error") or body.get("message") or f"HTTP {r.status_code}: {r.text[:200]}"
        except Exception:
            err_msg = f"HTTP {r.status_code}: {r.text[:200]}"
        raise Exception(err_msg)
    return r.json()

async def _get(path: str, timeout: float = 15.0, params: Optional[dict[str, Any]] = None) -> dict:
    """GET from the panel bot API. Returns the JSON response or raises on error."""
    client = _get_client()
    try:
        r = await client.get(f"{BASE_URL}{path}", headers=_headers(), params=params, timeout=timeout)
    except httpx.TimeoutException:
        raise Exception(f"Connection to {BASE_URL}{path} timed out after {timeout}s (check PANEL_URL in bot/.env)")
    except httpx.ConnectError as ce:
        raise Exception(f"Cannot connect to panel at {BASE_URL} ({ce or 'Connection refused'})")
    except Exception as ex:
        raise Exception(f"GET from {path} failed: {type(ex).__name__}: {ex or repr(ex)}")

    if r.status_code >= 400:
        err_msg = f"HTTP {r.status_code}"
        try:
            body = r.json()
            err_msg = body.get("error") or body.get("message") or f"HTTP {r.status_code}: {r.text[:200]}"
        except Exception:
            err_msg = f"HTTP {r.status_code}: {r.text[:200]}"
        raise Exception(err_msg)
    return r.json()

# ─── Stats tracking ───────────────────────────────────────────────────────────

async def add_message(discord_id: str, amount: int = 1) -> bool:
    """Increment the message counter for a Discord user. Returns True on success."""
    try:
        res = await _post("/stats/message", {"discord_id": discord_id, "amount": amount}, timeout=15.0)
        return bool(res.get("ok", True))
    except Exception as e:
        print(f"[panel_api] add_message failed for {discord_id}: {e}")
        return False

async def add_boost(
    discord_id: str,
    guild_boost_count: int | None = None,
    count: int = 1,
    message_id: str | None = None,
) -> dict:
    """Increment the boost counter for a Discord user (supports multi-boost count & message_id dedup)."""
    try:
        payload: dict = {"discord_id": discord_id, "count": max(1, min(255, int(count)))}
        if guild_boost_count is not None:
            payload["guild_boost_count"] = guild_boost_count
        if message_id:
            payload["message_id"] = str(message_id)
        return await _post("/stats/boost", payload)
    except Exception as e:
        print(f"[panel_api] add_boost failed for {discord_id}: {e}")
        return {"ok": False}

async def get_stats(discord_id: str) -> dict:
    """Fetch aggregated stats for a Discord user."""
    try:
        res = await _get(f"/stats/{discord_id}")
        if "ok" not in res:
            res["ok"] = True
        return res
    except Exception as e:
        print(f"[panel_api] get_stats failed for {discord_id}: {e}")
        return {"ok": False, "error": str(e), "messages": 0, "boosts": 0, "joined": 0, "left": 0, "fake": 0, "valid": 0}

# ─── 2X Multiplier Event System ───────────────────────────────────────────────

async def start_2x_event(payload: dict) -> dict:
    """Start a new 2X Multiplier Event in the panel."""
    return await _post("/2x/start", payload)

async def get_active_2x_event() -> dict:
    """Fetch current active 2X Multiplier Event."""
    try:
        return await _get("/2x/active")
    except Exception as e:
        print(f"[panel_api] get_active_2x_event failed: {e}")
        return {"ok": False, "is_active": False, "event": None}

async def end_2x_event(reason: str = "manual_stop") -> dict:
    """End or cancel the active 2X Multiplier Event."""
    try:
        return await _post("/2x/end", {"reason": reason})
    except Exception as e:
        print(f"[panel_api] end_2x_event failed: {e}")
        return {"ok": False, "ended": False}

async def sync_2x_counts(current_member_count: int | None = None, current_boost_count: int | None = None) -> dict:
    """Sync guild member & boost counts and evaluate completion goals."""
    payload = {}
    if current_member_count is not None:
        payload["current_member_count"] = current_member_count
    if current_boost_count is not None:
        payload["current_boost_count"] = current_boost_count
    try:
        return await _post("/2x/sync-counts", payload)
    except Exception as e:
        print(f"[panel_api] sync_2x_counts failed: {e}")
        return {"ok": False, "is_active": False}

# ─── Invite tracking ──────────────────────────────────────────────────────────

async def track_invite_create(code: str, inviter_id: str) -> None:
    """Store a new invite code and its creator."""
    try:
        await _post("/invite/track", {"code": code, "inviter_discord_id": inviter_id})
    except Exception as e:
        print(f"[panel_api] track_invite_create failed: {e}")

async def track_invites_bulk(invites: list[dict]) -> None:
    """Bulk store multiple invite codes and their creators in one HTTP request."""
    if not invites:
        return
    try:
        await _post("/invite/track-bulk", {"invites": invites}, timeout=30.0)
    except Exception as e:
        print(f"[panel_api] track_invites_bulk failed: {e}")

async def add_invited_user(discord_id: str, inviter_id: str, is_fake: bool, guild_member_count: int | None = None) -> dict:
    """Record that discord_id joined via inviter_id's invite link and apply 2X bonus."""
    try:
        payload = {
            "discord_id":         discord_id,
            "inviter_discord_id": inviter_id,
            "is_fake":            is_fake,
        }
        if guild_member_count is not None:
            payload["guild_member_count"] = guild_member_count
        return await _post("/invite/join", payload)
    except Exception as e:
        print(f"[panel_api] add_invited_user failed: {e}")
        return {"ok": False}

async def update_invited_user_status(discord_id: str, status: str) -> bool:
    """Mark a user as having left (status='left')."""
    try:
        res = await _post("/invite/leave", {"discord_id": discord_id, "status": status})
        return bool(res.get("ok", True))
    except Exception as e:
        print(f"[panel_api] update_invited_user_status failed: {e}")
        return False

# ─── Admin operations ─────────────────────────────────────────────────────────

async def admin_add_messages(discord_id: str, amount: int, admin_discord_id: Optional[str] = None) -> None:
    payload = {"discord_id": discord_id, "amount": amount}
    if admin_discord_id:
        payload["admin_discord_id"] = admin_discord_id
    await _post("/admin/add-messages", payload)

async def admin_add_invites(discord_id: str, amount: int, admin_discord_id: Optional[str] = None) -> None:
    payload = {"discord_id": discord_id, "amount": amount}
    if admin_discord_id:
        payload["admin_discord_id"] = admin_discord_id
    await _post("/admin/add-invites", payload)

async def admin_reset_user(discord_id: str) -> None:
    await _post("/admin/reset-user", {"discord_id": discord_id})

async def admin_reset_all() -> None:
    await _post("/admin/reset-all", {})

async def generate_promo_code(discord_id: str, amount: int, admin_discord_id: str, reason: str = "Admin Gift") -> str:
    """
    Ask the panel to create a promo code for discord_id with reason and admin logging.
    Returns the generated code string, e.g. 'LMN-AB12-CD34'.
    """
    data = await _post("/admin/generate-code", {
        "discord_id":       discord_id,
        "amount":           amount,
        "admin_discord_id": admin_discord_id,
        "reason":           reason,
    })
    return data["code"]

# ─── Balance Operations ──────────────────────────────────────────────────────

async def admin_add_balance(discord_id: str, amount: float, admin_discord_id: str, reason: str = "Admin Credit Grant") -> dict:
    """Add balance (BOLTs) to a user's account."""
    try:
        return await _post("/admin/balance/add", {
            "discord_id":       str(discord_id).strip(),
            "amount":           amount,
            "admin_discord_id": str(admin_discord_id).strip(),
            "reason":           reason,
        })
    except Exception as e:
        return {"ok": False, "error": str(e)}

async def admin_deduct_balance(discord_id: str, amount: float, admin_discord_id: str, reason: str = "Admin Credit Deduction") -> dict:
    """Deduct balance (BOLTs) from a user's account."""
    try:
        return await _post("/admin/balance/deduct", {
            "discord_id":       str(discord_id).strip(),
            "amount":           amount,
            "admin_discord_id": str(admin_discord_id).strip(),
            "reason":           reason,
        })
    except Exception as e:
        return {"ok": False, "error": str(e)}

async def admin_set_balance(discord_id: str, amount: float, admin_discord_id: str, reason: str = "Staff Hard Balance Override") -> dict:
    """Hard set a user's balance to an exact amount."""
    try:
        return await _post("/admin/balance/set", {
            "discord_id":       str(discord_id).strip(),
            "amount":           amount,
            "admin_discord_id": str(admin_discord_id).strip(),
            "reason":           reason,
        })
    except Exception as e:
        return {"ok": False, "error": str(e)}

# ─── Promo Code Revocation & User Promos ─────────────────────────────────────

async def get_user_promos(discord_id: str) -> dict:
    """Fetch all promo codes issued to a Discord user."""
    try:
        return await _get(f"/admin/user-promos/{str(discord_id).strip()}")
    except Exception as e:
        return {"ok": False, "error": str(e), "promos": []}

async def revoke_promo_code(code: str, admin_discord_id: str, reason: str = "Revoked by Administrator") -> dict:
    """Revoke an active promo code."""
    try:
        return await _post("/admin/promo/revoke", {
            "code":             str(code).strip().upper(),
            "admin_discord_id": str(admin_discord_id).strip(),
            "reason":           reason,
        })
    except Exception as e:
        return {"ok": False, "error": str(e)}

# ─── User History & Tracking ──────────────────────────────────────────────────

async def get_user_history(identifier: str) -> dict:
    """
    Fetch comprehensive user history including balance, spending, promo codes,
    owned servers, lifecycle events, and Discord stats.
    """
    try:
        return await _post("/user-history", {"identifier": identifier})
    except Exception as e:
        print(f"[panel_api] get_user_history failed for {identifier}: {e}")
        return {"ok": False, "error": str(e)}

# ─── Promo code redemption ────────────────────────────────────────────────────

async def redeem_code(code: str, discord_id: str) -> dict:
    """
    Redeem a promo code for the given Discord user.
    Returns: { ok, amount, new_balance, message } on success
             { ok=False, error } on failure
    """
    try:
        return await _post("/promo/redeem", {"code": code, "discord_id": discord_id})
    except Exception as e:
        return {"ok": False, "error": str(e)}

# ─── Transaction Lookup ───────────────────────────────────────────────────────

async def get_transaction_details(identifier: str) -> dict:
    """
    Look up detailed metadata for a transaction ID or reference (e.g. RENEW-5OBDSIRG, DEPLOY-XXX).
    Returns detailed info on server name, price when bought, expiry date, creation date, specs, user, etc.
    """
    try:
        return await _post("/transaction", {"reference_id": identifier.strip()})
    except Exception as e:
        print(f"[panel_api] get_transaction_details failed for {identifier}: {e}")
        return {"ok": False, "error": str(e)}

# ─── VM Deletion ─────────────────────────────────────────────────────────────

async def delete_vm(server_id: str, admin_discord_id: str, user_discord_id: str, force: bool = False) -> dict:
    """
    Request the panel to delete a VM instance for a user.
    If standard hypervisor uninstall fails, the panel automatically falls back to database wipe.
    """
    try:
        return await _post("/admin/delete-vm", {
            "server_id": str(server_id).strip(),
            "admin_discord_id": str(admin_discord_id).strip(),
            "user_discord_id": str(user_discord_id).strip(),
            "force": force,
        })
    except Exception as e:
        print(f"[panel_api] delete_vm failed for server {server_id}: {e}")
        return {"ok": False, "error": str(e)}

# ─── VM Relocation & Node Controls ───────────────────────────────────────────

async def get_relocation_nodes(include_all: bool = False) -> list[dict]:
    """
    Fetch eligible destination nodes for VM relocation.
    If include_all=True, returns all nodes with their allow_relocation boolean status.
    """
    try:
        query = "?include_all=1" if include_all else ""
        res = await _get(f"/relocation-nodes{query}")
        return res.get("nodes", []) if res.get("ok") else []
    except Exception as e:
        print(f"[panel_api] get_relocation_nodes failed: {e}")
        return []

async def relocate_vm(server_id: str, target_node_id: int, admin_discord_id: str, user_discord_id: str) -> dict:
    """
    Request the panel to relocate a VM to a target node.
    Preserves exact expiration date, attempts backup/restore with fresh OS fallback,
    and updates IP / credentials.
    """
    try:
        return await _post("/admin/relocate-vm", {
            "server_id": str(server_id).strip(),
            "target_node_id": int(target_node_id),
            "admin_discord_id": str(admin_discord_id).strip(),
            "user_discord_id": str(user_discord_id).strip(),
        }, timeout=180.0)
    except Exception as e:
        print(f"[panel_api] relocate_vm failed: {e}")
        return {"ok": False, "error": str(e)}

async def toggle_node_relocation(node_identifier: str, enabled: bool, admin_discord_id: str) -> dict:
    """
    Enable or disable inbound VM relocations for a specific node.
    """
    try:
        return await _post("/admin/toggle-node-relocation", {
            "node_identifier": str(node_identifier).strip(),
            "enabled": bool(enabled),
            "admin_discord_id": str(admin_discord_id).strip(),
        })
    except Exception as e:
        print(f"[panel_api] toggle_node_relocation failed: {e}")
        return {"ok": False, "error": str(e)}

# ─── Pterodactyl Deploy DM Queue ──────────────────────────────────────────────

async def poll_pterodactyl_dm_queue() -> list:
    """
    Fetch pending Pterodactyl deploy completion DMs from the panel.
    The panel queues them in pterodactyl_dm_queue when a VM finishes installing.
    Returns a list of pending DM payloads (or empty list if none / error).
    """
    try:
        result = await _get("/ptero-dm-queue")
        if result.get("ok") is False:
            print(f"[panel_api] poll_pterodactyl_dm_queue returned error: {result.get('error')}")
            return []
        return result.get("pending", [])
    except Exception as e:
        print(f"[panel_api] poll_pterodactyl_dm_queue failed: {e}")
        return []

async def mark_pterodactyl_dm_sent(queue_id: int) -> bool:
    """Mark a queued Pterodactyl DM as sent so it isn't re-delivered."""
    try:
        res = await _post("/ptero-dm-queue/mark-sent", {"id": queue_id})
        return bool(res.get("ok", True))
    except Exception as e:
        print(f"[panel_api] mark_pterodactyl_dm_sent failed for id {queue_id}: {e}")
        return False

# ─── Server Actions & Controls ────────────────────────────────────────────────

async def get_server_state(discord_id: str, server_id: int) -> dict:
    """Fetch current state of a server owned by a user."""
    try:
        return await _get(f"/server-state/{discord_id}/{server_id}")
    except Exception as e:
        return {"ok": False, "error": str(e)}

async def perform_server_action(discord_id: str, server_id: int, action: str) -> dict:
    """Send a power action (start/stop/restart/kill) to a server."""
    try:
        return await _post("/server-action", {
            "discord_id": str(discord_id).strip(),
            "server_id": int(server_id),
            "action": action.strip().lower(),
        })
    except Exception as e:
        return {"ok": False, "error": str(e)}

async def rename_server(discord_id: str, server_id: int, name: str) -> dict:
    """Rename a server owned by a user."""
    try:
        return await _post("/server-rename", {
            "discord_id": str(discord_id).strip(),
            "server_id": int(server_id),
            "name": name.strip(),
        })
    except Exception as e:
        return {"ok": False, "error": str(e)}

# ─── Inactivity Purge System ────────────────────────────────────────────────

async def get_purge_servers(node_id: int) -> dict:
    """
    Fetch free-tier servers for a given node eligible for inactivity purge.
    Returns {"ok": True, "node_id": ..., "node_name": ..., "servers": [...]} or {"ok": False, "error": ...}
    """
    try:
        return await _get(f"/purge/servers?node_id={node_id}", timeout=20.0)
    except Exception as e:
        print(f"[panel_api] get_purge_servers failed for node {node_id}: {e}")
        return {"ok": False, "error": str(e), "servers": []}

# ════════════════════════════════════════════════════════════════
# Backup Operations
# ════════════════════════════════════════════════════════════════

async def get_nodes() -> list:
    """Fetch all Proxmox nodes from the panel bot API with automatic fallback."""
    try:
        data = await _get("/nodes")
        nodes = data.get("data", [])
        if nodes:
            return nodes
    except Exception as e:
        print(f"[panel_api] get_nodes /nodes failed: {e}")

    # Fallback to /relocation-nodes?include_all=1 if /nodes is missing or cached
    try:
        res = await _get("/relocation-nodes?include_all=1")
        if res.get("ok"):
            nodes = res.get("nodes", [])
            return [{"id": n["id"], "name": n.get("name", f"Node #{n['id']}")} for n in nodes]
    except Exception as ex2:
        print(f"[panel_api] get_nodes fallback /relocation-nodes failed: {ex2}")

    return []


async def get_nodes_detailed() -> dict:
    """Fetch Proxmox nodes with explicit ok/error status so callers can surface API outages."""
    errors = []
    try:
        data = await _get("/nodes")
        nodes = data.get("data", [])
        if nodes or data.get("ok") is True:
            return {"ok": True, "nodes": nodes}
    except Exception as e:
        errors.append(str(e))

    try:
        res = await _get("/relocation-nodes?include_all=1")
        if res.get("ok"):
            nodes = res.get("nodes", [])
            return {"ok": True, "nodes": [{"id": n["id"], "name": n.get("name", f"Node #{n['id']}")} for n in nodes]}
        errors.append(res.get("error", "Unknown error"))
    except Exception as ex2:
        errors.append(str(ex2))

    return {"ok": False, "nodes": [], "error": "; ".join(errors) or "Unable to fetch nodes from panel."}

async def trigger_backups(
    *,
    server_ids: list[int] | None = None,
    node_id: int | None = None,
    tier: str = "all",
    force: bool = True,
) -> dict:
    """
    Trigger VM backups and upload to Google Drive.

    Args:
        server_ids: Specific server IDs to back up (overrides node/tier).
        node_id:    Only back up servers on this node.
        tier:       'all' | 'paid' | 'free'
        force:      Bypass 24-hour backup window (default True for manual triggers).

    Returns:
        { ok, dispatched, skipped, message } or { ok: False, error }
    """
    try:
        payload: dict = {"force": force}
        if server_ids:
            payload["server_ids"] = server_ids
        else:
            payload["all"] = True
            if node_id:
                payload["node_id"] = node_id
            if tier and tier != "all":
                payload["tier"] = tier

        return await _post("/backup/trigger", payload, timeout=60.0)
    except Exception as e:
        print(f"[panel_api] trigger_backups failed: {e}")
        return {"ok": False, "error": str(e)}

async def set_server_tier(server_id: int | str, tier: str) -> dict:
    """Set the plan tier (free or paid) for a specific server."""
    try:
        return await _post("/backup/set-tier", {
            "server_id": int(server_id),
            "tier": tier,
        })
    except Exception as e:
        print(f"[panel_api] set_server_tier failed for #{server_id}: {e}")
        return {"ok": False, "error": str(e)}


# =========================================================================
# Abuse Operations
# =========================================================================

async def get_abuse_list() -> dict:
    """Fetch all users detected for reward claim or promo abuse."""
    try:
        return await _get("/admin/abuse-list", timeout=30.0)
    except Exception as e:
        print(f"[panel_api] get_abuse_list failed: {e}")
        return {"ok": False, "error": str(e), "abusers": []}


async def remediate_abuse(
    admin_discord_id: str,
    user_id: int | None = None,
    discord_id: str | None = None,
    wipe_servers: bool = True,
    suspend_days: int = 0,
    reasons: list[str] | None = None,
) -> dict:
    """Remediate abusive user: wipe all VPS servers (Proxmox + DB) and reset balance to legitimate reward."""
    try:
        payload: dict = {
            "admin_discord_id": str(admin_discord_id),
            "wipe_servers": wipe_servers,
            "suspend_days": suspend_days,
        }
        if user_id is not None:
            payload["user_id"] = user_id
        if discord_id is not None:
            payload["discord_id"] = str(discord_id)
        if reasons is not None:
            payload["reasons"] = reasons

        return await _post("/admin/abuse-remediate", payload, timeout=60.0)
    except Exception as e:
        print(f"[panel_api] remediate_abuse failed for user {user_id or discord_id}: {e}")
        return {"ok": False, "error": str(e)}


async def remediate_all_abusers(
    admin_discord_id: str,
    wipe_servers: bool = True,
    suspend_days: int = 0,
) -> dict:
    """Remediate ALL abusive users at once: wipe all VPS servers (Proxmox + DB) and reset balance to legitimate reward."""
    try:
        payload = {
            "admin_discord_id": str(admin_discord_id),
            "wipe_servers": wipe_servers,
            "suspend_days": suspend_days,
        }
        res = await _post("/admin/abuse-remediate-all", payload, timeout=180.0)
        if res.get("ok"):
            return res
        # Do not silently re-run batch on non-404/non-missing-endpoint errors
        return res
    except Exception as e:
        err_str = str(e)
        if "timed out" in err_str.lower():
            return {
                "ok": False,
                "error": f"Batch remediation timed out while panel was processing ({err_str}). Re-check /listabuse before retrying to avoid duplicates.",
            }
        print(f"[panel_api] remediate_all_abusers failed ({e}), falling back to per-user loop")

    # Fallback only if endpoint connection failed / unavailable
    abuse_data = await get_abuse_list()
    if not abuse_data.get("ok", True) and not abuse_data.get("abusers"):
        return {"ok": False, "error": abuse_data.get("error", "Failed to load abuse list")}
    abusers = abuse_data.get("abusers", [])
    if not abusers:
        return {
            "ok": True,
            "total_abusers": 0,
            "servers_wiped": 0,
            "total_excess_revoked": 0.0,
            "accounts_suspended": 0,
            "remediated_users": [],
            "failed_users": [],
            "message": "No abusive accounts found.",
        }

    total_servers = 0
    total_revoked = 0.0
    total_suspended = 0
    results = []
    failed_users = []

    for a in abusers:
        r = await remediate_abuse(
            admin_discord_id=admin_discord_id,
            user_id=a.get("user_id"),
            discord_id=a.get("discord_id"),
            wipe_servers=wipe_servers,
            suspend_days=suspend_days,
            reasons=a.get("reasons", []),
        )
        if r.get("ok"):
            wiped = r.get("servers_wiped", 0)
            old_b = r.get("old_balance", 0)
            new_b = r.get("new_balance", 0)
            diff = max(0.0, float(old_b) - float(new_b))
            total_servers += wiped
            total_revoked += diff
            if suspend_days > 0:
                total_suspended += 1
            results.append(r)
        else:
            failed_users.append({"user_id": a.get("user_id"), "discord_id": a.get("discord_id"), "error": r.get("error", "Unknown error")})
        await asyncio.sleep(0.1)

    return {
        "ok": len(results) > 0 or len(failed_users) == 0,
        "total_abusers": len(results),
        "servers_wiped": total_servers,
        "total_excess_revoked": round(total_revoked, 2),
        "accounts_suspended": total_suspended,
        "remediated_users": results,
        "failed_users": failed_users,
        "message": (
            f"Remediated {len(results)}/{len(abusers)} accounts, wiped {total_servers} VPS instances, "
            f"and revoked {total_revoked:,.2f} BOLTs."
            + (f" ({len(failed_users)} failed)" if failed_users else "")
        ),
    }


async def get_abusers(discord_id: str | None = None, user_id: int | None = None) -> dict:
    """Fetch saved abusers list and history (for AI support bot and dashboard)."""
    try:
        params: dict[str, Any] = {}
        if discord_id:
            params["discord_id"] = str(discord_id).strip()
        if user_id is not None:
            params["user_id"] = int(user_id)
        return await _get("/admin/abusers", timeout=20.0, params=params or None)
    except Exception as e:
        print(f"[panel_api] get_abusers failed: {e}")
        return {"ok": False, "error": str(e), "abusers": []}


async def suspend_user(
    admin_discord_id: str,
    discord_id: str | None = None,
    user_id: int | None = None,
    days: int = 14,
    reason: str = "",
) -> dict:
    """Suspend a user from earning rewards and deploying VPS servers."""
    try:
        payload = {
            "admin_discord_id": str(admin_discord_id),
            "days": days,
            "reason": reason,
        }
        if discord_id is not None:
            payload["discord_id"] = str(discord_id)
        if user_id is not None:
            payload["user_id"] = user_id

        return await _post("/admin/user-suspend", payload, timeout=20.0)
    except Exception as e:
        print(f"[panel_api] suspend_user failed: {e}")
        return {"ok": False, "error": str(e)}


async def unsuspend_user(
    admin_discord_id: str,
    discord_id: str | None = None,
    user_id: int | None = None,
) -> dict:
    """Unsuspend a user account."""
    try:
        payload = {
            "admin_discord_id": str(admin_discord_id),
        }
        if discord_id is not None:
            payload["discord_id"] = str(discord_id)
        if user_id is not None:
            payload["user_id"] = user_id

        return await _post("/admin/user-unsuspend", payload, timeout=20.0)
    except Exception as e:
        print(f"[panel_api] unsuspend_user failed: {e}")
        return {"ok": False, "error": str(e)}


# ─── Global Redeploy Program API ─────────────────────────────────────────────

async def get_redeploy_rule_status() -> dict:
    """Fetch current status of the global VM redeployment rule from the panel."""
    try:
        return await _get("/admin/redeploy-rule/status", timeout=10.0)
    except Exception as e:
        print(f"[panel_api] get_redeploy_rule_status failed: {e}")
        return {"ok": False, "error": str(e), "active": False}


async def save_redeploy_rule(
    source_node_ids: list[int],
    target_node_id: int,
    mode: str,
    extra_days: int,
    valid_duration_hours: int,
    admin_discord_id: str,
) -> dict:
    """Save and activate a global VM redeployment rule on the panel."""
    try:
        return await _post("/admin/redeploy-rule/save", {
            "source_node_ids": [int(nid) for nid in source_node_ids],
            "target_node_id": int(target_node_id),
            "mode": str(mode).strip().lower(),
            "extra_days": int(extra_days),
            "valid_duration_hours": int(valid_duration_hours),
            "admin_discord_id": str(admin_discord_id).strip(),
        }, timeout=15.0)
    except Exception as e:
        print(f"[panel_api] save_redeploy_rule failed: {e}")
        return {"ok": False, "error": str(e)}


async def cancel_redeploy_rule(admin_discord_id: str) -> dict:
    """Cancel and deactivate the current global VM redeployment rule."""
    try:
        return await _post("/admin/redeploy-rule/cancel", {
            "admin_discord_id": str(admin_discord_id).strip(),
        }, timeout=15.0)
    except Exception as e:
        print(f"[panel_api] cancel_redeploy_rule failed: {e}")
        return {"ok": False, "error": str(e)}


async def redeploy_vm_direct(
    server_id: str,
    admin_discord_id: str,
    user_discord_id: str,
) -> dict:
    """
    Directly redeploy a VM from an inaccessible source node to the designated target node.
    Wipes old DB record immediately and provisions fresh VM on target node.
    """
    try:
        return await _post("/admin/redeploy-vm-direct", {
            "server_id": str(server_id).strip(),
            "admin_discord_id": str(admin_discord_id).strip(),
            "user_discord_id": str(user_discord_id).strip(),
        }, timeout=180.0)
    except Exception as e:
        print(f"[panel_api] redeploy_vm_direct failed: {e}")
        return {"ok": False, "error": str(e)}


# ─── Re-Give Program Operations (CEO Toggle & Staff /re-give) ────────────────

async def get_regive_rule_status() -> dict:
    """Fetch current status of the /re-give toggle set by CEO."""
    try:
        return await _get("/admin/regive-rule/status", timeout=10.0)
    except Exception as e:
        print(f"[panel_api] get_regive_rule_status failed: {e}")
        return {"ok": False, "error": str(e), "active": False}


async def save_regive_rule(
    active: bool,
    valid_duration_hours: int,
    admin_discord_id: str
) -> dict:
    """Save /re-give program toggle status (CEO Only)."""
    try:
        return await _post("/admin/regive-rule/save", {
            "active": bool(active),
            "valid_duration_hours": int(valid_duration_hours),
            "admin_discord_id": str(admin_discord_id).strip(),
        }, timeout=15.0)
    except Exception as e:
        print(f"[panel_api] save_regive_rule failed: {e}")
        return {"ok": False, "error": str(e)}


async def get_user_regive_history(discord_id: str) -> dict:
    """Fetch deleted VPS archives for a user for /re-give."""
    try:
        return await _get(f"/admin/regive-history/{discord_id}", timeout=15.0)
    except Exception as e:
        print(f"[panel_api] get_user_regive_history failed for {discord_id}: {e}")
        return {"ok": False, "error": str(e), "archives": []}


async def regive_deploy_vm(
    admin_discord_id: str,
    target_user_discord_id: str,
    archive_id: Any = None,
    target_node_id: Optional[int] = None,
    template_uuid: Optional[str] = None,
    archive_payload: Optional[dict] = None
) -> dict:
    """Deploy a previously deleted/purged VPS for a user."""
    try:
        payload = {
            "admin_discord_id": str(admin_discord_id).strip(),
            "target_user_discord_id": str(target_user_discord_id).strip(),
        }
        if archive_id is not None:
            payload["archive_id"] = archive_id
        if target_node_id is not None:
            payload["target_node_id"] = int(target_node_id)
        if template_uuid:
            payload["template_uuid"] = str(template_uuid).strip()
        if archive_payload:
            payload["archive_payload"] = archive_payload

        return await _post("/admin/regive-deploy", payload, timeout=180.0)
    except Exception as e:
        print(f"[panel_api] regive_deploy_vm failed: {e}")
        return {"ok": False, "error": str(e)}


# ─── CEO Proxmox VM Adoption Operations (vdb adopt-vm & /adopt-vm) ────────────

async def adopt_search_archives(query: str, admin_discord_id: str) -> dict:
    """Search deletion archives for adoptable VMs by name, slug, or user."""
    try:
        return await _get(
            "/admin/adopt-search",
            timeout=15.0,
            params={"query": query, "admin_discord_id": admin_discord_id},
        )
    except Exception as e:
        print(f"[panel_api] adopt_search_archives failed: {e}")
        return {"ok": False, "error": str(e)}


async def adopt_inspect_vm(
    admin_discord_id: str,
    node_id: int,
    vmid: int,
    target_user_id: Optional[int] = None,
    target_discord_id: Optional[str] = None,
    target_email: Optional[str] = None,
) -> dict:
    """Inspect a Proxmox VM live on the hypervisor and check user quotas."""
    try:
        payload = {
            "admin_discord_id": str(admin_discord_id).strip(),
            "node_id": int(node_id),
            "vmid": int(vmid),
        }
        if target_user_id is not None:
            payload["target_user_id"] = int(target_user_id)
        if target_discord_id:
            payload["target_discord_id"] = str(target_discord_id).strip()
        if target_email:
            payload["target_email"] = str(target_email).strip()

        return await _post("/admin/adopt-inspect", payload, timeout=20.0)
    except Exception as e:
        print(f"[panel_api] adopt_inspect_vm failed: {e}")
        return {"ok": False, "error": str(e)}


async def adopt_execute_vm(
    admin_discord_id: str,
    node_id: int,
    vmid: int,
    target_user_id: Optional[int] = None,
    target_discord_id: Optional[str] = None,
    target_email: Optional[str] = None,
    name: Optional[str] = None,
    custom_expiry_days: Optional[int] = None,
    override_quota: bool = False,
    plan_tier: Optional[str] = None
) -> dict:
    """Execute adoption and binding of an existing Proxmox VM to an account."""
    try:
        payload = {
            "admin_discord_id": str(admin_discord_id).strip(),
            "node_id": int(node_id),
            "vmid": int(vmid),
            "override_quota": bool(override_quota),
        }
        if target_user_id is not None:
            payload["target_user_id"] = int(target_user_id)
        if target_discord_id:
            payload["target_discord_id"] = str(target_discord_id).strip()
        if target_email:
            payload["target_email"] = str(target_email).strip()
        if name:
            payload["name"] = str(name).strip()
        if custom_expiry_days is not None:
            payload["custom_expiry_days"] = int(custom_expiry_days)
        if plan_tier:
            payload["plan_tier"] = str(plan_tier).strip()

        return await _post("/admin/adopt-execute", payload, timeout=30.0)
    except Exception as e:
        print(f"[panel_api] adopt_execute_vm failed: {e}")
        return {"ok": False, "error": str(e)}


# ─── Booster Abuse & 24h Freeze / Wipe Operations ────────────────────────────

async def update_booster_status(discord_id: str, is_boosting: bool, left_server: bool = False) -> dict:
    """Notify panel whether a Discord user is actively boosting or has stopped boosting (or departed)."""
    try:
        payload = {
            "discord_id": str(discord_id).strip(),
            "is_boosting": bool(is_boosting),
        }
        if left_server:
            payload["left_server"] = True
        return await _post("/booster/status", payload, timeout=15.0)
    except Exception as e:
        print(f"[panel_api] update_booster_status failed for {discord_id}: {e}")
        return {"ok": False, "error": str(e)}


async def get_booster_abuse_list() -> dict:
    """Fetch list of users who claimed a VM via boosting but removed their boost."""
    try:
        return await _get("/booster/abuse-list", timeout=20.0)
    except Exception as e:
        print(f"[panel_api] get_booster_abuse_list failed: {e}")
        return {"ok": False, "error": str(e), "abusers": []}


async def get_booster_claimants() -> dict:
    """Retrieve all users who claimed boost rewards and own VMs for Discord live audit."""
    try:
        return await _get("/booster/claimants", timeout=30.0)
    except Exception as e:
        print(f"[panel_api] get_booster_claimants failed: {e}")
        return {"ok": False, "error": str(e), "claimants": []}


async def freeze_expired_boosters() -> dict:
    """Trigger suspension/freeze of VMs whose 24-hour grace window expired without re-boosting."""
    try:
        return await _post("/booster/freeze-expired", {}, timeout=30.0)
    except Exception as e:
        print(f"[panel_api] freeze_expired_boosters failed: {e}")
        return {"ok": False, "error": str(e), "frozen_count": 0, "frozen_users": []}


async def wipe_expired_frozen_boosters() -> dict:
    """Trigger autonomous permanent wipe of VMs whose 24h frozen window (or 24h server leave) has elapsed."""
    try:
        return await _post("/booster/wipe-expired", {}, timeout=300.0)
    except Exception as e:
        print(f"[panel_api] wipe_expired_frozen_boosters failed: {e}")
        return {"ok": False, "error": str(e), "total_users_wiped": 0, "total_servers_wiped": 0, "wiped_users": []}


async def punish_booster_abuse(
    admin_discord_id: str,
    discord_id: Optional[str] = None,
    user_id: Optional[int] = None,
    punish_all: bool = False,
) -> dict:
    """Wipe Proxmox VM, delete panel server record, and revoke boost claims for an abuser or all abusers."""
    payload: dict = {
        "admin_discord_id": str(admin_discord_id).strip(),
    }
    if punish_all:
        payload["all"] = True
    elif discord_id:
        payload["discord_id"] = str(discord_id).strip()
    elif user_id is not None:
        payload["user_id"] = int(user_id)

    try:
        return await _post("/booster/punish", payload, timeout=300.0)
    except Exception as e:
        print(f"[panel_api] punish_booster_abuse failed: {e}")
        return {"ok": False, "error": str(e)}


async def secure_booster(
    admin_discord_id: str,
    discord_id: Optional[str] = None,
    user_id: Optional[int] = None,
    discord_ids: Optional[list[str]] = None,
    all_pending: bool = False,
    list_only: bool = False,
) -> dict:
    """Confirm, whitelist and secure active booster status; unfreezes any frozen VMs."""
    payload: dict = {
        "admin_discord_id": str(admin_discord_id).strip(),
    }
    if list_only:
        payload["list_only"] = True
    if all_pending:
        payload["all_pending"] = True
    if discord_ids:
        payload["discord_ids"] = [str(d).strip() for d in discord_ids if str(d).strip()]
    if discord_id:
        payload["discord_id"] = str(discord_id).strip()
    if user_id is not None:
        payload["user_id"] = int(user_id)

    try:
        return await _post("/booster/secure", payload, timeout=120.0)
    except Exception as e:
        print(f"[panel_api] secure_booster failed: {e}")
        return {"ok": False, "error": str(e)}


# ─── Plans, Rewards & Dynamic User Eligibility ─────────────────────────────────

async def get_plans_and_rewards() -> dict:
    """Fetch all earn reward milestones and VPS plans from the panel."""
    try:
        return await _get("/plans-and-rewards")
    except Exception as e:
        print(f"[panel_api] get_plans_and_rewards failed: {e}")
        return {"ok": False, "error": str(e), "award_tasks": [], "vps_plans": []}


async def get_user_eligibility(discord_id: str) -> dict:
    """
    Fetch target user's real database invite, boost, and claim stats to determine
    eligible reward tiers for /add_bolts.
    """
    try:
        return await _post("/user-eligibility", {"discord_id": str(discord_id).strip()})
    except Exception as e:
        print(f"[panel_api] get_user_eligibility failed for {discord_id}: {e}")
        return {"ok": False, "error": str(e), "milestones": []}


# ─── Staff 3-Strike Punishment & Audit System ──────────────────────────────────

async def issue_staff_strike(
    staff_discord_id: str,
    strike_level: int,
    reason: str,
    admin_discord_id: str
) -> dict:
    """
    Issue disciplinary strike against a staff member:
    - Strike 1: Warning
    - Strike 2: 4-day stop and suspension of all owned VMs
    - Strike 3: Staff demotion (root_admin = 0) and immediate VM wipe
    """
    try:
        return await _post("/admin/staff-strike", {
            "staff_discord_id": str(staff_discord_id).strip(),
            "strike_level": int(strike_level),
            "reason": str(reason).strip(),
            "admin_discord_id": str(admin_discord_id).strip(),
        })
    except Exception as e:
        print(f"[panel_api] issue_staff_strike failed: {e}")
        return {"ok": False, "error": str(e)}


async def get_staff_audit(discord_id: Optional[str] = None) -> dict:
    """
    Inspect staff strike history, promo codes issued, and recent administrative actions.
    """
    try:
        payload = {"discord_id": str(discord_id).strip()} if discord_id else {}
        return await _post("/admin/staff-audit", payload)
    except Exception as e:
        print(f"[panel_api] get_staff_audit failed: {e}")
        return {"ok": False, "error": str(e), "strikes": [], "promos_issued": [], "recent_actions": []}


async def sweep_staff_suspensions() -> dict:
    """
    Sweep and automatically unsuspend Strike 2 VMs whose 4-day suspension period has elapsed.
    """
    try:
        return await _post("/admin/staff-unsuspend-sweep", {})
    except Exception as e:
        print(f"[panel_api] sweep_staff_suspensions failed: {e}")
        return {"ok": False, "error": str(e), "punishments_cleared": 0, "vms_unsuspended": 0}


async def poll_owner_security_alerts() -> list[dict]:
    """
    Poll the panel for pending owner security alerts (e.g. triggered by admin actions in the web panel).
    """
    try:
        res = await _get("/owner-alerts/pending")
        return res.get("alerts", [])
    except Exception as e:
        print(f"[panel_api] poll_owner_security_alerts failed: {e}")
        return []


async def mark_owner_security_alert_sent(alert_id: int) -> dict:
    """
    Mark a queued owner security alert as sent.
    """
    try:
        return await _post("/owner-alerts/mark-sent", {"id": int(alert_id)})
    except Exception as e:
        print(f"[panel_api] mark_owner_security_alert_sent failed: {e}")
        return {"ok": False, "error": str(e)}


# ─── Staff Ticket Resolution Rewards ──────────────────────────────────────────

async def claim_staff_ticket_reward(
    staff_discord_id: str,
    ticket_channel_id: str,
    ticket_creator_id: str,
    resolution_type: str = "client_confirmed",
    claimed_by_discord_id: Optional[str] = None,
    audit_summary: Optional[str] = None,
    ai_audit_verdict: Optional[str] = None,
    ai_audit_score: Optional[float] = None,
    rating_stars: Optional[int] = None,
    ai_reasoning: Optional[str] = None,
) -> dict:
    """
    Issue the anti-abuse verified 25 BOLTs reward for staff resolving a ticket.
    Strictly verifies helper identity, daily caps (max 300 BOLTs / 12 tickets),
    anti-collusion cooldowns, AI quality audit verdict, and dynamic star rating.
    """
    try:
        payload = {
            "staff_discord_id": str(staff_discord_id),
            "ticket_channel_id": str(ticket_channel_id),
            "ticket_creator_id": str(ticket_creator_id),
            "resolution_type": resolution_type,
        }
        if claimed_by_discord_id:
            payload["claimed_by_discord_id"] = str(claimed_by_discord_id)
        if audit_summary:
            payload["audit_summary"] = str(audit_summary)
        if ai_audit_verdict:
            payload["ai_audit_verdict"] = str(ai_audit_verdict)
        if ai_audit_score is not None:
            payload["ai_audit_score"] = float(ai_audit_score)
        if rating_stars is not None:
            payload["rating_stars"] = int(rating_stars)
        if ai_reasoning:
            payload["ai_reasoning"] = str(ai_reasoning)
        return await _post("/staff/ticket-reward", payload)
    except Exception as e:
        print(f"[panel_api] claim_staff_ticket_reward failed for {staff_discord_id}: {e}")
        return {"ok": False, "error": str(e)}


async def get_staff_ticket_stats(discord_id: str) -> dict:
    """
    Fetch staff ticket resolution reward stats (daily count, daily bolts, cap remaining).
    """
    try:
        return await _get(f"/staff/ticket-reward/stats/{discord_id}")
    except Exception as e:
        print(f"[panel_api] get_staff_ticket_stats failed for {discord_id}: {e}")
        return {"ok": False, "error": str(e)}


# ─── Failed Install Server Fix System ──────────────────────────────────────────

async def get_failed_install_servers(discord_id: str) -> dict:
    """
    Retrieve all servers with install_failed status for a given Discord user.
    """
    try:
        return await _get(f"/admin/failed-install-servers/{discord_id}")
    except Exception as e:
        print(f"[panel_api] get_failed_install_servers failed for {discord_id}: {e}")
        return {"ok": False, "error": str(e), "servers": []}


async def reset_failed_server_status(
    discord_id: str,
    server_ids: list[int] | None = None,
    reset_all: bool = False
) -> dict:
    """
    Reset status from install_failed to ready (null) for specified server(s) or all.
    """
    try:
        payload = {
            "discord_id": discord_id,
            "server_ids": server_ids or [],
            "reset_all": reset_all,
        }
        return await _post("/admin/reset-failed-status", payload)
    except Exception as e:
        print(f"[panel_api] reset_failed_server_status failed for {discord_id}: {e}")
        return {"ok": False, "error": str(e)}


# ─── Activity Grace Extension & Reminder Status ────────────────────────────────

async def grant_activity_grace(hours: int = 5, dry_run: bool = False) -> dict:
    """
    Extend free-tier activity/deletion deadlines by `hours` and return urgent DM targets.
    """
    try:
        return await _post(
            "/admin/activity-grace",
            {"hours": int(hours), "dry_run": bool(dry_run)},
            timeout=60.0,
        )
    except Exception as e:
        print(f"[panel_api] grant_activity_grace failed: {e}")
        return {"ok": False, "error": str(e)}


async def check_activity_grace_status(server_ids: list[int], grace_deadline_ts: int) -> dict:
    """
    Re-check which tracked servers still haven't renewed/reactivated before sending follow-up DMs.
    """
    try:
        return await _post(
            "/admin/activity-grace/check",
            {
                "server_ids": [int(sid) for sid in server_ids],
                "grace_deadline_ts": int(grace_deadline_ts),
            },
            timeout=30.0,
        )
    except Exception as e:
        print(f"[panel_api] check_activity_grace_status failed: {e}")
        return {"ok": False, "error": str(e)}


async def sync_active_boosts(boosters: dict[str, int]) -> dict:
    """
    Sync live active Discord Nitro boosters for Daily Wheel & Countdown to 2027 Event.
    """
    try:
        return await _post("/sync-active-boosts", {"boosters": boosters}, timeout=20.0)
    except Exception as e:
        print(f"[panel_api] sync_active_boosts failed: {e}")
        return {"ok": False, "error": str(e)}


async def admin_set_boosts(
    discord_id: str,
    active_boosts: int,
    claimable_boosts: int | None = None,
    admin_discord_id: str | None = None,
) -> dict:
    """CEO override to set exact active_boosts (and optionally claimable boosts) for a user."""
    payload: dict = {
        "discord_id": str(discord_id),
        "active_boosts": max(0, min(255, int(active_boosts))),
    }
    if claimable_boosts is not None:
        payload["claimable_boosts"] = max(0, int(claimable_boosts))
    if admin_discord_id:
        payload["admin_discord_id"] = str(admin_discord_id)
    return await _post("/admin/set-boosts", payload, timeout=15.0)







