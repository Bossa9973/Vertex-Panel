"""
purge.py — Vertex Bot — Inactive Free VPS Purge System
======================================================
Slash command: /purge-inactive

Fixes applied:
  - Persistent AdminDashboardView via deterministic custom_ids routed in on_interaction
  - Atomic JSON save (tmp + os.replace) via asyncio.to_thread and asyncio.Lock
  - Task tracking & clean cancellation on Cancel Purge and cog_unload
  - Per-session deletion lock preventing concurrent execute_deletion races
  - Debounced dashboard refreshes preserving current pagination page
  - Ephemeral Access Denied check before defer(), hours validation, and accurate status/counts
"""
from __future__ import annotations

import asyncio
import json
import math
import os
import time
from typing import Any, Dict, List, Optional

import discord
from discord import app_commands
from discord.ext import commands

import config
import panel_api
from security_alerts import is_ceo_or_server_owner
from utils.permissions import is_head_admin_or_owner
from utils.views import BaseSafeView

ACCENT = 0x5865F2
SUCCESS = 0x57F287
WARNING = 0xFEE75C
DANGER = 0xED4245

DATA_FILE = str(config.DATA_DIR / "purge_sessions.json")
DEFAULT_PURGE_HOURS = 3.0
ITEMS_PER_PAGE = 5


def is_admin(user: discord.Member | discord.User, bot: Optional[commands.Bot] = None) -> bool:
    """Check if a user holds Admin, Head Admin, Guild Owner, or CEO privileges (excludes non-admin staff)."""
    guild = getattr(user, "guild", None)
    if is_ceo_or_server_owner(user, guild) or is_head_admin_or_owner(user, guild):
        return True
    if not isinstance(user, discord.Member) and bot:
        for g in getattr(bot, "guilds", []):
            if is_ceo_or_server_owner(user, g) or is_head_admin_or_owner(user, g):
                return True
            member = g.get_member(user.id)
            if member and any(
                getattr(r, "id", None) in {rid for rid in (config.ADMIN_ROLE_ID, config.HEAD_ADMIN_ROLE_ID) if rid}
                for r in getattr(member, "roles", [])
            ):
                return True
    roles = getattr(user, "roles", [])
    admin_roles = {rid for rid in (config.ADMIN_ROLE_ID, config.HEAD_ADMIN_ROLE_ID) if rid}
    return any(getattr(r, "id", None) in admin_roles for r in roles)


def _load_sessions_sync() -> Dict[str, Any]:
    if not os.path.exists(DATA_FILE):
        return {}
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except Exception as e:
        print(f"[Purge] Failed to load {DATA_FILE}: {e}")
        return {}


def _save_sessions_sync(sessions: Dict[str, Any]) -> None:
    try:
        os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
        tmp_path = f"{DATA_FILE}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(sessions, f, indent=2)
        os.replace(tmp_path, DATA_FILE)
    except Exception as e:
        print(f"[Purge] Failed to save {DATA_FILE}: {e}")


# ════════════════════════════════════════════════════════════════
# DM Confirmation Views & Embeds
# ════════════════════════════════════════════════════════════════


def make_dm_initial_embed(srv: Dict[str, Any], deadline_at: float, hours: float = DEFAULT_PURGE_HOURS) -> discord.Embed:
    """DM #1: Initial notice sent to free VPS owners upon purge initiation."""
    deadline_ts = int(deadline_at)
    hours_label = f"{hours:g} hour{'s' if hours != 1 else ''}"
    embed = discord.Embed(
        title="⚠️ VPS Inactivity Notice — Action Required",
        color=WARNING,
        description=(
            f"Your VPS **{srv['name']}** has been flagged for inactivity.\n\n"
            f"To keep your server active and prevent deletion, you must confirm that you are "
            f"still actively using it within **{hours_label}**.\n\n"
            f"⏰ **Confirmation Deadline:** <t:{deadline_ts}:R> (<t:{deadline_ts}:F>)\n\n"
            "⚠️ **Critical Irreversible Action:**\n"
            "If you do not click the confirmation button below before the deadline, your VPS "
            "will be **permanently and irreversibly deleted**. Once deleted, **admins cannot "
            "recover your VPS or do anything about it** — all data and configurations will be permanently gone."
        ),
    )
    embed.add_field(name="🖥️ Server", value=f"`{srv['name']}` (VMID: `{srv['vmid']}`)", inline=True)
    embed.add_field(name="📍 Node", value=f"`{srv['node_name']}`", inline=True)
    cpu = srv.get("cpu", 1)
    ram = srv.get("memory_mb", 1024)
    disk = srv.get("disk_mb", 10)
    embed.add_field(name="⚙️ Resources", value=f"`{cpu}` vCPU · `{ram}` MB RAM · `{disk}` MB Disk", inline=False)
    embed.set_footer(text="Automated system inactivity notice • Permanent deletion on expiry")
    return embed


def make_dm_warning_embed(srv: Dict[str, Any], deadline_at: float) -> discord.Embed:
    """DM #2: Final 30-minute warning sent to unconfirmed owners."""
    deadline_ts = int(deadline_at)
    embed = discord.Embed(
        title="🚨 FINAL WARNING: 30 Minutes Until VPS Deletion",
        color=DANGER,
        description=(
            f"This is your **final alert** regarding inactivity on VPS **{srv['name']}**.\n\n"
            "Your server is scheduled for **permanent deletion in 30 minutes**.\n\n"
            f"⏰ **Permanent Deletion Deadline:** <t:{deadline_ts}:R> (<t:{deadline_ts}:F>)\n\n"
            "⚠️ **Last Chance to Keep Your Server:**\n"
            "If you do not confirm activity before the timer runs out, your VPS and all stored "
            "data will be wiped completely. **Admins cannot recover your VPS or do anything "
            "about it after deletion.** Click the confirmation button below immediately."
        ),
    )
    embed.add_field(name="🖥️ Server", value=f"`{srv['name']}` (VMID: `{srv['vmid']}`)", inline=True)
    embed.add_field(name="📍 Node", value=f"`{srv['node_name']}`", inline=True)
    embed.set_footer(text="Final automated warning • Immediate irreversible deletion on deadline")
    return embed


def make_dm_confirmed_embed(srv: Dict[str, Any]) -> discord.Embed:
    """Embed shown when owner successfully confirms activity."""
    embed = discord.Embed(
        title="✅ VPS Activity Confirmed",
        color=SUCCESS,
        description=(
            f"You have successfully verified activity for VPS **{srv['name']}** (VMID: `{srv['vmid']}`).\n\n"
            "Your server has been marked as **ACTIVE** and is safe from deletion."
        ),
    )
    embed.set_footer(text="Activity confirmed • Thank you for keeping your VPS active!")
    return embed


class DmConfirmView(discord.ui.View):
    """Button view attached to DMs sent to VPS owners."""

    def __init__(self, session_id: str, server_id: str | int):
        super().__init__(timeout=None)
        custom_id = f"purge_confirm:{session_id}:{server_id}"
        self.add_item(
            discord.ui.Button(
                label="✅ Confirm Activity — Keep My VPS",
                style=discord.ButtonStyle.success,
                custom_id=custom_id,
            )
        )


# ════════════════════════════════════════════════════════════════
# Admin Dashboard Embed & Views
# ════════════════════════════════════════════════════════════════


def make_dashboard_embed(session: Dict[str, Any], page: Optional[int] = None) -> discord.Embed:
    """Format the paginated admin review embed."""
    node_name = session.get("node_name", "Unknown")
    started_at = int(session.get("started_at", time.time()))
    deadline_at = int(session.get("deadline_at", time.time()))
    status = session.get("status", "running")
    hours = float(session.get("hours", DEFAULT_PURGE_HOURS))
    now = time.time()

    servers_dict: Dict[str, Any] = session.get("servers", {})
    all_servers = list(servers_dict.values())
    total_count = len(all_servers)

    confirmed_servers = [s for s in all_servers if s.get("confirmed")]
    deleted_servers = [s for s in all_servers if s.get("deleted")]
    inactive_servers = [s for s in all_servers if not s.get("confirmed") and not s.get("deleted")]

    confirmed_count = len(confirmed_servers)
    deleted_count = len(deleted_servers)
    inactive_count = len(inactive_servers)

    if status == "cancelled":
        status_line = "⏹️ **Purge Cancelled** — Session cancelled by administrator."
        color = 0x6B7280
    elif status in ("deleted", "partial_delete"):
        status_line = (
            "✅ **Purge Executed** — Inactive servers have been deleted from the panel."
            if inactive_count == 0
            else f"⚠️ **Purge Partially Completed** — `{inactive_count}` inactive server(s) failed deletion and remain eligible for retry."
        )
        color = SUCCESS if inactive_count == 0 else WARNING
    elif now >= deadline_at or status == "ready_for_deletion":
        status_line = f"🚨 **Inactivity Window Expired** (<t:{deadline_at}:R>)\nUnconfirmed servers are marked inactive and ready for deletion."
        color = DANGER
    else:
        status_line = f"⏱️ **Inactivity Window Running** — Ends <t:{deadline_at}:R> (<t:{deadline_at}:F>)"
        color = ACCENT

    embed = discord.Embed(
        title=f"🧹 Inactive VPS Purge Dashboard — {node_name}",
        color=color,
        description=(
            f"{status_line}\n\n"
            "📊 **Summary:**\n"
            f"• Total Free Servers: `{total_count}`\n"
            f"• 🟢 Active / Confirmed: `{confirmed_count}`\n"
            f"• 🔴 Inactive / Unconfirmed: `{inactive_count}`\n"
            f"• 🗑️ Deleted: `{deleted_count}`\n"
            f"• Initiated: <t:{started_at}:R>"
        ),
    )

    sorted_servers = sorted(
        all_servers,
        key=lambda s: (1 if s.get("deleted") else (2 if s.get("confirmed") else 0)),
    )

    total_pages = max(1, math.ceil(total_count / ITEMS_PER_PAGE))
    cur_page = int(session.get("current_page", 0) if page is None else page)
    cur_page = max(0, min(cur_page, total_pages - 1))
    start_idx = cur_page * ITEMS_PER_PAGE
    end_idx = start_idx + ITEMS_PER_PAGE
    page_items = sorted_servers[start_idx:end_idx]

    if not page_items:
        embed.add_field(name="No Servers", value="No free servers found on this node.", inline=False)
    else:
        for idx, s in enumerate(page_items, start=start_idx + 1):
            owner_disc = s.get("owner_discord_id")
            owner_mention = f"<@{owner_disc}>" if owner_disc else f"`{s.get('owner_name', 'Unknown')}`"
            specs = f"{s.get('cpu', 1)} vCPU · {s.get('memory_mb', 1024)} MB RAM · {s.get('disk_mb', 10)} MB Disk"

            if s.get("deleted"):
                badge = "🗑️ **[DELETED]**"
                state_desc = "Server removed via panel API"
            elif s.get("confirmed"):
                conf_at = s.get("confirmed_at")
                conf_time_str = f" at <t:{int(conf_at)}:T>" if conf_at else ""
                badge = f"🟢 **[ACTIVE — Confirmed{conf_time_str}]**"
                state_desc = "Owner confirmed activity"
            elif s.get("delete_error"):
                badge = "⚠️ **[DELETE FAILED — RETRYABLE]**"
                state_desc = f"Error: {str(s.get('delete_error'))[:80]}"
            elif now >= deadline_at or status == "ready_for_deletion":
                badge = "🔴 **[INACTIVE — ELIGIBLE FOR DELETION]**"
                state_desc = f"No response within {hours:g}h"
            else:
                dm_st = "DM sent" if s.get("dm_sent") else (s.get("dm_error") or "Pending DM")
                badge = f"🟡 **[PENDING — {dm_st}]**"
                state_desc = "Waiting for owner confirmation"

            field_name = f"#{idx} `{s.get('name')}` (VMID: `{s.get('vmid')}`)"
            field_value = (
                f"{badge}\n"
                f"├ Owner: {owner_mention}\n"
                f"├ Specs: `{specs}`\n"
                f"└ Details: {state_desc}"
            )
            embed.add_field(name=field_name, value=field_value, inline=False)

    embed.set_footer(text=f"Page {cur_page + 1} of {total_pages} • Session ID: {session.get('session_id')}")
    return embed


class AdminDashboardView(discord.ui.View):
    """Persistent paginated dashboard view whose buttons route via deterministic custom_ids."""

    def __init__(self, session: Dict[str, Any]):
        super().__init__(timeout=None)
        session_id = str(session.get("session_id", ""))
        cur_page = int(session.get("current_page", 0))
        total_count = len(session.get("servers", {}))
        total_pages = max(1, math.ceil(total_count / ITEMS_PER_PAGE))
        cur_page = max(0, min(cur_page, total_pages - 1))

        inactive = [
            s for s in session.get("servers", {}).values()
            if not s.get("confirmed") and not s.get("deleted")
        ]
        unconfirmed_count = len(inactive)
        is_cancelled = session.get("status") == "cancelled"

        self.add_item(
            discord.ui.Button(
                label="◀",
                style=discord.ButtonStyle.secondary,
                custom_id=f"purge_dash:prev:{session_id}",
                disabled=is_cancelled or (cur_page <= 0),
                row=0,
            )
        )
        self.add_item(
            discord.ui.Button(
                label=f"{cur_page + 1}/{total_pages}",
                style=discord.ButtonStyle.secondary,
                custom_id=f"purge_dash:page:{session_id}",
                disabled=True,
                row=0,
            )
        )
        self.add_item(
            discord.ui.Button(
                label="▶",
                style=discord.ButtonStyle.secondary,
                custom_id=f"purge_dash:next:{session_id}",
                disabled=is_cancelled or (cur_page >= total_pages - 1),
                row=0,
            )
        )
        self.add_item(
            discord.ui.Button(
                label="🔄 Refresh",
                style=discord.ButtonStyle.primary,
                custom_id=f"purge_dash:refresh:{session_id}",
                disabled=is_cancelled,
                row=0,
            )
        )
        self.add_item(
            discord.ui.Button(
                label=f"🗑️ Delete Inactive ({unconfirmed_count})",
                style=discord.ButtonStyle.danger,
                custom_id=f"purge_dash:delete:{session_id}",
                disabled=is_cancelled or (unconfirmed_count == 0),
                row=1,
            )
        )
        self.add_item(
            discord.ui.Button(
                label="⏹️ Cancel Purge",
                style=discord.ButtonStyle.secondary,
                custom_id=f"purge_dash:cancel:{session_id}",
                disabled=is_cancelled,
                row=1,
            )
        )


class DeleteConfirmView(BaseSafeView):
    """Confirmation view before deleting inactive VPS instances."""

    def __init__(self, cog: "Purge", session_id: str, count: int, admin_id: int):
        super().__init__(timeout=60.0)
        self.cog = cog
        self.session_id = session_id
        self.count = count
        self.admin_id = admin_id

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin_id and not is_admin(interaction.user, self.cog.bot):
            return await self.deny_interaction(interaction, "❌ Admin permission required.")
        return True

    @discord.ui.button(label="💥 Yes, Purge & Delete All", style=discord.ButtonStyle.danger)
    async def confirm(self, interaction: discord.Interaction, button: discord.ui.Button):
        if self.cog.is_deletion_running(self.session_id):
            await interaction.response.edit_message(
                content="⏳ Deletion for this session is already in progress.",
                view=None,
            )
            return

        self.clear_items()
        await interaction.response.edit_message(
            content=f"⚙️ **Initiating deletion of {self.count} inactive servers...**",
            view=None,
        )
        self.cog._spawn_task(
            self.cog.execute_deletion(self.session_id, str(interaction.user.id), interaction.channel)
        )
        self.stop()

    @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary)
    async def cancel(self, interaction: discord.Interaction, button: discord.ui.Button):
        self.clear_items()
        await interaction.response.edit_message(content="❌ Deletion cancelled.", view=None)
        self.stop()


class NodeSelect(discord.ui.Select):
    def __init__(self, cog: "Purge", nodes: List[Dict[str, Any]], hours: float = DEFAULT_PURGE_HOURS):
        options = []
        for n in nodes[:25]:
            nid = str(n.get("id"))
            name = n.get("name", f"Node #{nid}")
            options.append(discord.SelectOption(label=f"{name} (#{nid})"[:100], value=nid, description=f"Target node ID {nid}"))

        super().__init__(
            placeholder="Select a Proxmox node to scan for inactive free VPS...",
            min_values=1,
            max_values=1,
            options=options,
        )
        self.cog = cog
        self.hours = hours

    async def callback(self, interaction: discord.Interaction):
        await interaction.response.defer()
        if not is_admin(interaction.user, self.cog.bot):
            return await interaction.followup.send("❌ Admin permission required.", ephemeral=True)

        node_id = int(self.values[0])
        await self.cog.start_purge_session(interaction, node_id, self.hours)


class NodeSelectView(BaseSafeView):
    def __init__(self, cog: "Purge", nodes: List[Dict[str, Any]], hours: float = DEFAULT_PURGE_HOURS, admin_id: int = 0):
        super().__init__(timeout=120.0)
        self.cog = cog
        self.admin_id = admin_id
        self.add_item(NodeSelect(cog, nodes, hours))

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if self.admin_id and interaction.user.id != self.admin_id and not is_admin(interaction.user, self.cog.bot):
            return await self.deny_interaction(interaction, "❌ Only the initiating admin may use this menu.")
        return True

    @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary)
    async def cancel(self, interaction: discord.Interaction, button: discord.ui.Button):
        await interaction.response.edit_message(content="❌ Purge command cancelled.", embed=None, view=None)
        self.stop()


# ════════════════════════════════════════════════════════════════
# Main Purge Cog
# ════════════════════════════════════════════════════════════════


class Purge(commands.Cog):
    """Inactive Free VPS Purge System — alerts owners, marks inactive, and deletes servers."""

    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self.sessions: Dict[str, Any] = _load_sessions_sync()
        self.active_tasks: Dict[str, asyncio.Task] = {}
        self._bg_tasks: set[asyncio.Task] = set()
        self._save_lock = asyncio.Lock()
        self._delete_locks: Dict[str, asyncio.Lock] = {}
        self._refresh_pending: Dict[str, bool] = {}
        self._initial_dm_events: Dict[str, asyncio.Event] = {}

    def _spawn_task(self, coro) -> asyncio.Task:
        t = asyncio.create_task(coro)
        self._bg_tasks.add(t)
        t.add_done_callback(self._bg_tasks.discard)
        return t

    def is_deletion_running(self, session_id: str) -> bool:
        lock = self._delete_locks.get(session_id)
        return lock is not None and lock.locked()

    async def save_state(self) -> None:
        async with self._save_lock:
            # Prune old completed/cancelled sessions (>14 days) to bound file growth
            cutoff = time.time() - (14 * 86400)
            for sid, sess in list(self.sessions.items()):
                if sess.get("status") in ("deleted", "cancelled") and float(sess.get("started_at", time.time())) < cutoff:
                    self.sessions.pop(sid, None)
            snapshot = json.loads(json.dumps(self.sessions))
            await asyncio.to_thread(_save_sessions_sync, snapshot)

    async def cog_load(self) -> None:
        now = time.time()
        changed = False
        for session_id, session in list(self.sessions.items()):
            if session.get("status") == "running":
                deadline_at = session.get("deadline_at", 0)
                if now >= deadline_at:
                    session["status"] = "ready_for_deletion"
                    changed = True
                    print(f"[Purge] Session {session_id} expired while bot was offline. Marked ready for deletion.")
                else:
                    task = asyncio.create_task(self._run_session_timer(session_id))
                    self.active_tasks[session_id] = task
                    print(f"[Purge] Resumed timer for active session {session_id} (deadline: {int(deadline_at - now)}s).")
        if changed:
            await self.save_state()

    async def cog_unload(self) -> None:
        for task in list(self.active_tasks.values()):
            task.cancel()
        self.active_tasks.clear()
        for t in list(self._bg_tasks):
            t.cancel()
        if self._bg_tasks:
            await asyncio.gather(*self._bg_tasks, return_exceptions=True)

    @app_commands.command(
        name="purge-inactive",
        description="Scan a Proxmox node for free VPS instances, DM owners for inactivity, and purge unconfirmed servers.",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    @app_commands.describe(hours="Inactivity confirmation window in hours (0.25–168, default: 3.0)")
    async def purge_inactive(
        self,
        interaction: discord.Interaction,
        hours: Optional[app_commands.Range[float, 0.25, 168.0]] = None,
    ) -> None:
        if not is_admin(interaction.user, self.bot):
            embed = discord.Embed(
                color=DANGER,
                title="Access Denied",
                description=f"❌ You must be an Administrator or have the staff role <@&{config.ADMIN_ROLE_ID}> to run `/purge-inactive`.",
            )
            await interaction.response.send_message(embed=embed, ephemeral=True)
            return

        await interaction.response.defer(ephemeral=False)
        purge_hours = float(hours) if hours is not None else DEFAULT_PURGE_HOURS

        res = await panel_api.get_nodes_detailed()
        if not res.get("ok"):
            embed = discord.Embed(
                color=DANGER,
                title="Failed to Fetch Nodes",
                description=f"Could not contact panel API: `{res.get('error', 'Unknown error')}`",
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        nodes = res.get("nodes") or []
        if not nodes:
            embed = discord.Embed(
                color=WARNING,
                title="No Nodes Found",
                description="No Proxmox nodes were returned by the panel API.",
            )
            await interaction.followup.send(embed=embed)
            return

        embed = discord.Embed(
            color=ACCENT,
            title="🧹 Inactive Free VPS Purge System",
            description=(
                "Select a Proxmox node below to scan for **free-tier** servers.\n\n"
                f"• Owners will receive an automated inactivity notice with a **{purge_hours:g}-hour** deadline.\n"
                + ("• A final warning will be sent **30 minutes** before the deadline.\n" if purge_hours > 0.5 else "")
                + "• Unconfirmed servers will be flagged inactive for deletion.\n"
                "• Admins can review the interactive pagination dashboard and execute deletion."
            ),
        )
        embed.set_footer(text="Notice messages do not mention staff • Inactivity verification only")
        view = NodeSelectView(self, nodes, purge_hours, admin_id=interaction.user.id)
        view.message = await interaction.followup.send(embed=embed, view=view, wait=True)

    async def start_purge_session(self, interaction: discord.Interaction, node_id: int, hours: float) -> None:
        res = await panel_api.get_purge_servers(node_id)
        if not res.get("ok"):
            err = res.get("error", "Unknown API error")
            embed = discord.Embed(color=DANGER, title="API Error", description=f"Failed to fetch servers: `{err}`")
            await interaction.edit_original_response(content=None, embed=embed, view=None)
            return

        servers = res.get("servers", [])
        node_name = res.get("node_name", f"Node #{node_id}")

        if not servers:
            embed = discord.Embed(
                color=WARNING,
                title="No Free Servers Found",
                description=f"There are no free-tier servers on **{node_name}**.",
            )
            await interaction.edit_original_response(content=None, embed=embed, view=None)
            return

        now = time.time()
        duration_seconds = hours * 3600.0
        deadline_at = now + duration_seconds
        session_id = f"{node_id}_{int(now)}"

        servers_dict: Dict[str, Any] = {}
        for s in servers:
            sid = str(s["id"])
            servers_dict[sid] = {
                "id": s["id"],
                "name": s.get("name", f"VPS-{sid}"),
                "vmid": s.get("vmid", sid),
                "uuid": s.get("uuid", ""),
                "node_id": s.get("node_id", node_id),
                "node_name": s.get("node_name", node_name),
                "owner_id": s.get("owner_id"),
                "owner_name": s.get("owner_name", "Unknown"),
                "owner_discord_id": s.get("owner_discord_id"),
                "cpu": s.get("cpu", 1),
                "memory_mb": s.get("memory_mb", 1024),
                "disk_mb": s.get("disk_mb", 10),
                "status": s.get("status"),
                "confirmed": False,
                "confirmed_at": None,
                "dm_sent": False,
                "dm_error": None,
                "warn_sent": False,
                "deleted": False,
                "delete_error": None,
            }

        session_data: Dict[str, Any] = {
            "session_id": session_id,
            "node_id": node_id,
            "node_name": node_name,
            "admin_id": interaction.user.id,
            "channel_id": interaction.channel_id,
            "message_id": None,
            "current_page": 0,
            "hours": hours,
            "started_at": now,
            "deadline_at": deadline_at,
            "status": "running",
            "servers": servers_dict,
        }

        self.sessions[session_id] = session_data
        self._initial_dm_events[session_id] = asyncio.Event()
        await self.save_state()

        working_embed = discord.Embed(
            color=ACCENT,
            title="⏳ Dispatching Inactivity Notices...",
            description=f"Sending inactivity DMs to **{len(servers_dict)}** free server owners on **{node_name}**...",
        )
        await interaction.edit_original_response(content=None, embed=working_embed, view=None)

        self._spawn_task(self._dispatch_initial_dms(session_id, interaction))
        task = asyncio.create_task(self._run_session_timer(session_id))
        self.active_tasks[session_id] = task

    async def _dispatch_initial_dms(self, session_id: str, interaction: discord.Interaction) -> None:
        """Send DM #1 to all free server owners."""
        try:
            session = self.sessions.get(session_id)
            if not session:
                return

            deadline_at = session.get("deadline_at", time.time() + 10800)
            hours = float(session.get("hours", DEFAULT_PURGE_HOURS))
            servers_dict = session.get("servers", {})

            for sid, srv in list(servers_dict.items()):
                if session.get("status") == "cancelled":
                    break
                discord_id = str(srv.get("owner_discord_id") or "").strip()
                if not discord_id.isdigit():
                    srv["dm_sent"] = False
                    srv["dm_error"] = "No Discord account linked"
                    continue

                uid = int(discord_id)
                try:
                    user = self.bot.get_user(uid) or await self.bot.fetch_user(uid)
                    embed = make_dm_initial_embed(srv, deadline_at, hours=hours)
                    view = DmConfirmView(session_id, sid)
                    await user.send(embed=embed, view=view)
                    srv["dm_sent"] = True
                except discord.Forbidden:
                    srv["dm_sent"] = False
                    srv["dm_error"] = "DMs disabled by user"
                except Exception as ex:
                    srv["dm_sent"] = False
                    srv["dm_error"] = str(ex)[:120]

                await asyncio.sleep(0.3)

            await self.save_state()

            dashboard_embed = make_dashboard_embed(session)
            dashboard_view = AdminDashboardView(session)
            msg = None
            try:
                msg = await interaction.edit_original_response(embed=dashboard_embed, view=dashboard_view)
            except Exception:
                ch_id = session.get("channel_id")
                if ch_id:
                    ch = self.bot.get_channel(ch_id) or await self.bot.fetch_channel(ch_id)
                    if ch:
                        msg = await ch.send(embed=dashboard_embed, view=dashboard_view)
            if msg:
                session["message_id"] = msg.id
                await self.save_state()
        finally:
            ev = self._initial_dm_events.get(session_id)
            if ev is not None:
                ev.set()

    async def _run_session_timer(self, session_id: str) -> None:
        """Track purge session: send 30-min warning alert, then expire at deadline."""
        try:
            session = self.sessions.get(session_id)
            if not session:
                return

            ev = self._initial_dm_events.get(session_id)
            if ev is not None:
                try:
                    await asyncio.wait_for(ev.wait(), timeout=900.0)
                except asyncio.TimeoutError:
                    pass

            deadline_at = session.get("deadline_at", time.time())
            started_at = session.get("started_at", time.time())
            warn_at = deadline_at - 1800.0

            # Only dispatch DM #2 if window > 30 mins
            if warn_at > started_at + 60.0:
                now = time.time()
                time_to_warn = warn_at - now
                if time_to_warn > 0:
                    await asyncio.sleep(time_to_warn)

                session = self.sessions.get(session_id)
                if session and session.get("status") == "running":
                    await self._dispatch_warning_dms(session_id)

            now = time.time()
            time_to_deadline = deadline_at - now
            if time_to_deadline > 0:
                await asyncio.sleep(time_to_deadline)

            session = self.sessions.get(session_id)
            if session and session.get("status") == "running":
                session["status"] = "ready_for_deletion"
                await self.save_state()

                channel_id = session.get("channel_id")
                admin_id = session.get("admin_id")
                node_name = session.get("node_name")
                hours = float(session.get("hours", DEFAULT_PURGE_HOURS))
                inactive_count = len(
                    [s for s in session.get("servers", {}).values() if not s.get("confirmed") and not s.get("deleted")]
                )

                if channel_id:
                    try:
                        channel = self.bot.get_channel(channel_id) or await self.bot.fetch_channel(channel_id)
                        if channel:
                            await channel.send(
                                f"🔔 <@{admin_id}> **Inactivity Window Expired for Node `{node_name}`!**\n"
                                f"The {hours:g}-hour confirmation period has ended.\n"
                                f"• **{inactive_count}** unconfirmed servers are marked inactive and eligible for deletion.\n"
                                "• Review the dashboard above and click **[🗑️ Delete Inactive]** to execute deletion."
                            )
                    except Exception as e:
                        print(f"[Purge] Failed to notify admin channel {channel_id}: {e}")

                await self.refresh_dashboard_message(session_id)
        except asyncio.CancelledError:
            return
        finally:
            self.active_tasks.pop(session_id, None)

    async def _dispatch_warning_dms(self, session_id: str) -> None:
        session = self.sessions.get(session_id)
        if not session:
            return

        deadline_at = session.get("deadline_at", time.time())
        servers_dict = session.get("servers", {})

        for sid, srv in list(servers_dict.items()):
            if session.get("status") != "running":
                break
            if srv.get("confirmed") or srv.get("deleted") or srv.get("warn_sent"):
                continue

            discord_id = str(srv.get("owner_discord_id") or "").strip()
            if not discord_id.isdigit():
                continue

            uid = int(discord_id)
            try:
                user = self.bot.get_user(uid) or await self.bot.fetch_user(uid)
                embed = make_dm_warning_embed(srv, deadline_at)
                view = DmConfirmView(session_id, sid)
                await user.send(embed=embed, view=view)
                srv["warn_sent"] = True
            except Exception as ex:
                print(f"[Purge] Warning DM failed for server {sid} (user {discord_id}): {ex}")

            await asyncio.sleep(0.3)

        await self.save_state()

    @commands.Cog.listener()
    async def on_interaction(self, interaction: discord.Interaction) -> None:
        """Handle DM confirmation buttons and persistent AdminDashboardView buttons."""
        if interaction.type != discord.InteractionType.component:
            return

        custom_id = (interaction.data or {}).get("custom_id", "")

        if custom_id.startswith("purge_dash:"):
            await self._handle_dashboard_button(interaction, custom_id)
            return

        if not custom_id.startswith("purge_confirm:"):
            return

        parts = custom_id.split(":")
        if len(parts) != 3:
            return

        _, session_id, server_id = parts
        session = self.sessions.get(session_id)
        if not session or session.get("status") in ("cancelled", "deleted"):
            await interaction.response.send_message(
                "❌ This purge session has ended or is no longer active.",
                ephemeral=True,
            )
            return

        servers_dict = session.get("servers", {})
        srv = servers_dict.get(str(server_id))
        if not srv:
            await interaction.response.send_message("❌ Server record not found.", ephemeral=True)
            return

        if srv.get("deleted"):
            await interaction.response.send_message(
                "❌ The confirmation deadline for this VPS has expired and the server has been deleted.",
                ephemeral=True,
            )
            return

        if srv.get("confirmed"):
            await interaction.response.send_message(
                "✅ You have already confirmed activity for this VPS! Your server is safe.",
                ephemeral=True,
            )
            if interaction.message:
                try:
                    await interaction.message.edit(embed=make_dm_confirmed_embed(srv), view=None)
                except Exception:
                    pass
            return

        if time.time() > float(session.get("deadline_at", 0)):
            await interaction.response.send_message(
                "❌ The confirmation deadline has already expired.",
                ephemeral=True,
            )
            return

        srv["confirmed"] = True
        srv["confirmed_at"] = time.time()

        conf_embed = make_dm_confirmed_embed(srv)
        try:
            await interaction.response.send_message(
                f"✅ **Activity confirmed!** Your VPS **{srv['name']}** has been verified and will not be deleted.",
                ephemeral=True,
            )
        except Exception as e:
            print(f"[Purge] Failed sending confirm reply: {e}")

        await self.save_state()

        if interaction.message:
            try:
                await interaction.message.edit(embed=conf_embed, view=None)
            except Exception as e:
                print(f"[Purge] Failed to edit DM message for server {server_id}: {e}")

        self._schedule_dashboard_refresh(session_id)

    async def _handle_dashboard_button(self, interaction: discord.Interaction, custom_id: str) -> None:
        parts = custom_id.split(":", 2)
        if len(parts) != 3:
            return
        _, action, session_id = parts

        if not is_admin(interaction.user, self.bot):
            await interaction.response.send_message("❌ Admin permission required.", ephemeral=True)
            return

        session = self.sessions.get(session_id)
        if not session:
            await interaction.response.send_message("❌ Purge session not found or archived.", ephemeral=True)
            return

        total_count = len(session.get("servers", {}))
        total_pages = max(1, math.ceil(total_count / ITEMS_PER_PAGE))
        cur_page = int(session.get("current_page", 0))

        if action == "prev":
            await interaction.response.defer()
            if cur_page > 0:
                session["current_page"] = cur_page - 1
                await self.save_state()
            await interaction.edit_original_response(embed=make_dashboard_embed(session), view=AdminDashboardView(session))
            return

        if action == "next":
            await interaction.response.defer()
            if cur_page < total_pages - 1:
                session["current_page"] = cur_page + 1
                await self.save_state()
            await interaction.edit_original_response(embed=make_dashboard_embed(session), view=AdminDashboardView(session))
            return

        if action == "refresh":
            await interaction.response.edit_message(embed=make_dashboard_embed(session), view=AdminDashboardView(session))
            return

        if action == "delete":
            if self.is_deletion_running(session_id):
                await interaction.response.send_message("⏳ Deletion is already running for this session.", ephemeral=True)
                return
            inactive = [
                s for s in session.get("servers", {}).values()
                if not s.get("confirmed") and not s.get("deleted")
            ]
            if not inactive:
                await interaction.response.send_message("ℹ️ There are no inactive servers to delete.", ephemeral=True)
                return

            confirm_view = DeleteConfirmView(self, session_id, len(inactive), interaction.user.id)
            await interaction.response.send_message(
                f"⚠️ **CONFIRM PERMANENT DELETION**\n"
                f"You are about to permanently delete **{len(inactive)}** inactive VPS servers on node "
                f"**{session.get('node_name')}** via the panel API.\n\n"
                "• All hypervisor VMs will be uninstalled or wiped.\n"
                "• All database records and addresses will be deleted.\n"
                "• **This action cannot be undone!**\n\n"
                "Are you sure you want to proceed?",
                view=confirm_view,
                ephemeral=True,
            )
            try:
                confirm_view.message = await interaction.original_response()
            except Exception:
                pass
            return

        if action == "cancel":
            await interaction.response.defer()
            session["status"] = "cancelled"
            task = self.active_tasks.pop(session_id, None)
            if task and not task.done():
                task.cancel()
            await self.save_state()
            await interaction.edit_original_response(embed=make_dashboard_embed(session), view=AdminDashboardView(session))
            await interaction.followup.send("⏹️ Purge session has been cancelled.", ephemeral=True)

    def _schedule_dashboard_refresh(self, session_id: str) -> None:
        if self._refresh_pending.get(session_id):
            return
        self._refresh_pending[session_id] = True

        async def _debounced() -> None:
            try:
                await asyncio.sleep(2.0)
                await self.refresh_dashboard_message(session_id)
            finally:
                self._refresh_pending.pop(session_id, None)

        self._spawn_task(_debounced())

    async def execute_deletion(self, session_id: str, admin_discord_id: str, channel: Any) -> None:
        """Execute deletion of all inactive servers in sequence under a per-session lock."""
        lock = self._delete_locks.setdefault(session_id, asyncio.Lock())
        if lock.locked():
            return
        async with lock:
            session = self.sessions.get(session_id)
            if not session:
                return

            servers_dict = session.get("servers", {})
            inactive_servers = [
                s for s in servers_dict.values()
                if not s.get("confirmed") and not s.get("deleted")
            ]
            if not inactive_servers:
                return

            total_to_delete = len(inactive_servers)
            deleted_count = 0
            failed_count = 0
            node_name = session.get("node_name", "Unknown")

            progress_msg = None
            if channel:
                try:
                    progress_msg = await channel.send(
                        f"⚙️ **Purging {total_to_delete} inactive VPS servers on `{node_name}`...** (0 / {total_to_delete})"
                    )
                except Exception:
                    pass

            for idx, srv in enumerate(inactive_servers, start=1):
                sid = str(srv["id"])
                user_discord_id = str(srv.get("owner_discord_id") or "0")

                try:
                    res = await panel_api.delete_vm(
                        server_id=sid,
                        admin_discord_id=admin_discord_id,
                        user_discord_id=user_discord_id,
                        force=False,
                    )
                    if res.get("ok"):
                        srv["deleted"] = True
                        srv["delete_error"] = None
                        deleted_count += 1
                    else:
                        srv["delete_error"] = res.get("error", "Unknown panel error")
                        failed_count += 1
                except Exception as e:
                    srv["delete_error"] = str(e)
                    failed_count += 1

                await self.save_state()

                if progress_msg and (idx % 3 == 0 or idx == total_to_delete):
                    try:
                        await progress_msg.edit(
                            content=f"⚙️ **Purging inactive VPS servers on `{node_name}`...** ({idx} / {total_to_delete})"
                        )
                    except Exception:
                        pass

                await asyncio.sleep(0.5)

            session["status"] = "deleted" if failed_count == 0 else "partial_delete"
            await self.save_state()

            preserved_count = len([s for s in servers_dict.values() if s.get("confirmed") and not s.get("deleted")])
            if channel:
                report_embed = discord.Embed(
                    title=f"✅ Inactive VPS Purge Completed — {node_name}" if failed_count == 0 else f"⚠️ Inactive VPS Purge Partial — {node_name}",
                    color=SUCCESS if failed_count == 0 else WARNING,
                    description=(
                        f"Finished purging inactive free-tier servers on **{node_name}**.\n\n"
                        f"• 🗑️ **Deleted Successfully:** `{deleted_count}`\n"
                        f"• ❌ **Failed (Retryable):** `{failed_count}`\n"
                        f"• 🟢 **Preserved (Active):** `{preserved_count}`"
                    ),
                )
                try:
                    if progress_msg:
                        await progress_msg.edit(content=None, embed=report_embed)
                    else:
                        await channel.send(embed=report_embed)
                except Exception:
                    pass

            await self.refresh_dashboard_message(session_id)

    async def refresh_dashboard_message(self, session_id: str) -> None:
        session = self.sessions.get(session_id)
        if not session:
            return

        channel_id = session.get("channel_id")
        message_id = session.get("message_id")
        if not channel_id or not message_id:
            return

        try:
            channel = self.bot.get_channel(channel_id) or await self.bot.fetch_channel(channel_id)
            if not channel:
                return
            msg = await channel.fetch_message(message_id)
            if not msg:
                return

            embed = make_dashboard_embed(session)
            view = AdminDashboardView(session)
            await msg.edit(embed=embed, view=view)
        except Exception as e:
            print(f"[Purge] Could not refresh dashboard message {message_id}: {e}")


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(Purge(bot))
