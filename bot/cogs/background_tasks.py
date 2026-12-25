"""
cogs/background_tasks.py — Supervised Background Polling Loops
=============================================================
Handles:
  1. pterodactyl_dm_task (60s): Delivers Pterodactyl panel credentials via DM
  2. staff_unsuspend_sweep_task (5m): Sweeps expired Strike 2 staff suspensions
  3. owner_security_alert_sweep_task (15s): Delivers panel security alerts to CEO/Owner

All loops use per-loop asyncio.Lock overlap guards, permanent-vs-transient error
handling, delivery deduplication caches (so transient mark-sent failures do not
re-DM users), and @*.error handlers so loops never die silently.
"""
from __future__ import annotations

import asyncio
import datetime
import discord
from discord.ext import commands, tasks

from cogs.tracker import BOOST_MESSAGE_TYPES, parse_boost_message_count
import indexed_logger
import panel_api
from security_alerts import dm_owner_security_alert
from utils.formatting import escape_codeblock, truncate_text

BOOST_BACKFILL_DAYS = 90
BOOST_BACKFILL_MESSAGE_LIMIT = 1000
BOOST_BACKFILL_SKEW_MINUTES = 5


def _as_utc(dt: datetime.datetime | None) -> datetime.datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=datetime.timezone.utc)
    return dt.astimezone(datetime.timezone.utc)


async def scan_guild_boost_history(
    guild: discord.Guild,
    days: int = BOOST_BACKFILL_DAYS,
    limit: int = BOOST_BACKFILL_MESSAGE_LIMIT,
) -> dict[str, int]:
    """
    Scan guild.system_channel for recent boost system messages to recover multi-boost
    counts since each active booster's premium_since. Never touches claimable boosts.
    """
    active_since: dict[str, datetime.datetime | None] = {}
    for member in getattr(guild, "premium_subscribers", []):
        if getattr(member, "bot", False):
            continue
        active_since[str(member.id)] = _as_utc(getattr(member, "premium_since", None))

    counts: dict[str, int] = {}
    system_channel = getattr(guild, "system_channel", None)
    if system_channel is not None and active_since:
        cutoff = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)
        skew = datetime.timedelta(minutes=BOOST_BACKFILL_SKEW_MINUTES)
        try:
            async for msg in system_channel.history(limit=limit, oldest_first=False):
                msg_created = _as_utc(getattr(msg, "created_at", None))
                if msg_created is not None and msg_created < cutoff:
                    break
                if getattr(msg, "type", None) not in BOOST_MESSAGE_TYPES:
                    continue
                author = getattr(msg, "author", None)
                if author is None or getattr(author, "bot", False):
                    continue
                uid = str(author.id)
                if uid not in active_since:
                    continue
                since = active_since[uid]
                if since is not None and msg_created is not None and msg_created < (since - skew):
                    continue
                counts[uid] = counts.get(uid, 0) + parse_boost_message_count(msg)
        except discord.Forbidden:
            print(f"[active_boost_sync] Missing Read Message History permission in system_channel for guild {guild.id}.")
        except Exception as e:
            print(f"[active_boost_sync] History backfill failed for guild {guild.id}: {e}")

    return {uid: max(1, counts.get(uid, 0)) for uid in active_since}


class BackgroundTasks(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self._ptero_lock = asyncio.Lock()
        self._sweep_lock = asyncio.Lock()
        self._alert_lock = asyncio.Lock()
        self._boost_sync_lock = asyncio.Lock()
        self._delivered_ptero_ids: set[int] = set()
        self._delivered_alert_ids: set[int] = set()
        self._did_boost_backfill: bool = False

    async def cog_load(self) -> None:
        if not self.pterodactyl_dm_task.is_running():
            self.pterodactyl_dm_task.start()
        if not self.staff_unsuspend_sweep_task.is_running():
            self.staff_unsuspend_sweep_task.start()
        if not self.owner_security_alert_sweep_task.is_running():
            self.owner_security_alert_sweep_task.start()
        if not self.active_boost_sync_task.is_running():
            self.active_boost_sync_task.start()

    async def cog_unload(self) -> None:
        self.pterodactyl_dm_task.cancel()
        self.staff_unsuspend_sweep_task.cancel()
        self.owner_security_alert_sweep_task.cancel()
        self.active_boost_sync_task.cancel()

    # ─── 1. Pterodactyl Deploy DM Task ────────────────────────────────────────

    @tasks.loop(seconds=60)
    async def pterodactyl_dm_task(self) -> None:
        if self._ptero_lock.locked():
            return
        async with self._ptero_lock:
            try:
                pending = await panel_api.poll_pterodactyl_dm_queue()
            except Exception as e:
                print(f"[ptero_dm] poll failed: {e}")
                return

            for item in pending:
                discord_id = str(item.get("discord_id", "")).strip()
                queue_id = item.get("id")
                status = str(item.get("status", "complete")).strip()

                if not discord_id or not queue_id:
                    continue

                try:
                    qid = int(queue_id)
                except (TypeError, ValueError):
                    continue

                # If already delivered locally in this run, just retry marking sent
                if qid in self._delivered_ptero_ids:
                    if await panel_api.mark_pterodactyl_dm_sent(qid):
                        self._delivered_ptero_ids.discard(qid)
                    continue

                if not discord_id.isdigit():
                    print(f"[ptero_dm] Invalid discord_id {discord_id!r} for queue #{qid}; marking sent.")
                    await panel_api.mark_pterodactyl_dm_sent(qid)
                    continue

                uid = int(discord_id)
                try:
                    user = self.bot.get_user(uid) or await self.bot.fetch_user(uid)
                except (discord.NotFound, ValueError):
                    print(f"[ptero_dm] Discord user {discord_id} does not exist; dropping queue #{qid}.")
                    await panel_api.mark_pterodactyl_dm_sent(qid)
                    continue
                except Exception as e:
                    print(f"[ptero_dm] Transient error fetching user {discord_id}: {e}")
                    continue

                if status == "complete":
                    panel_fqdn = str(item.get("panel_fqdn") or "your-panel.example.com").strip()
                    panel_url = panel_fqdn if panel_fqdn.startswith(("http://", "https://")) else f"https://{panel_fqdn}"
                    embed = discord.Embed(
                        title="🎉 Your Pterodactyl Panel is Ready!",
                        description="Your Pterodactyl Panel + Wings installation has completed successfully.",
                        color=0x5865F2,
                        timestamp=discord.utils.utcnow(),
                    )
                    embed.add_field(name="🔗 Panel URL", value=panel_url, inline=False)
                    embed.add_field(name="📧 Admin Email", value=f"`{item.get('admin_email', 'N/A')}`", inline=True)
                    embed.add_field(name="🔑 Admin Password", value=f"`{item.get('admin_password', 'N/A')}`", inline=True)
                    embed.add_field(name="🌐 Wings FQDN", value=f"`{item.get('wings_fqdn', 'N/A')}`", inline=False)
                    embed.add_field(
                        name="⚠️ Next Steps",
                        value=(
                            "1. Log in to your panel with the credentials above.\n"
                            "2. In Cloudflare Zero Trust → Tunnels, add **public hostnames** "
                            f"for `{panel_fqdn}` (port 80) "
                            f"and `{item.get('wings_fqdn', '')}` (port 8080).\n"
                            "3. Your Wings node should connect automatically within 2 minutes."
                        ),
                        inline=False,
                    )
                    embed.set_footer(text="Vertex Panel • Pterodactyl Auto-Deploy")
                else:
                    error_msg = escape_codeblock(truncate_text(item.get("error") or "Unknown installation error.", 500))
                    embed = discord.Embed(
                        title="❌ Pterodactyl Installation Failed",
                        description=(
                            f"The installation encountered an error:\n```{error_msg}```\n"
                            "Please contact support with your deploy ID."
                        ),
                        color=0xEF4444,
                        timestamp=discord.utils.utcnow(),
                    )
                    embed.add_field(name="Deploy ID", value=str(item.get("deploy_id", "N/A")), inline=True)
                    embed.set_footer(text="Vertex Panel • Pterodactyl Auto-Deploy")

                dm_handled = False
                try:
                    await user.send(embed=embed)
                    dm_handled = True
                    print(f"[ptero_dm] DM sent to {discord_id} (deploy #{item.get('deploy_id')}, status={status})")
                except discord.Forbidden:
                    dm_handled = True
                    print(f"[ptero_dm] Cannot DM {discord_id} — DMs disabled")
                except Exception as e:
                    print(f"[ptero_dm] Transient error sending DM to {discord_id}: {e}")

                if not dm_handled:
                    continue

                try:
                    await indexed_logger.log_deployment(
                        bot=self.bot,
                        discord_id=discord_id,
                        panel_fqdn=str(item.get("panel_fqdn", "")),
                        admin_email=str(item.get("admin_email", "N/A")),
                        wings_fqdn=str(item.get("wings_fqdn", "N/A")),
                        deploy_id=str(item.get("deploy_id", qid)),
                        status=status,
                        error_msg=item.get("error"),
                    )
                except Exception as log_err:
                    print(f"[ptero_dm] Failed to send deploy log: {log_err}")

                if await panel_api.mark_pterodactyl_dm_sent(qid):
                    self._delivered_ptero_ids.discard(qid)
                else:
                    self._delivered_ptero_ids.add(qid)
                    if len(self._delivered_ptero_ids) > 500:
                        self._delivered_ptero_ids.clear()

    @pterodactyl_dm_task.before_loop
    async def before_ptero_dm_task(self) -> None:
        await self.bot.wait_until_ready()

    @pterodactyl_dm_task.error
    async def on_ptero_dm_error(self, error: Exception) -> None:
        print(f"[ptero_dm] Unhandled loop error (will recover): {error}")

    # ─── 2. Staff Suspension Sweep Task ───────────────────────────────────────

    @tasks.loop(minutes=5)
    async def staff_unsuspend_sweep_task(self) -> None:
        if self._sweep_lock.locked():
            return
        async with self._sweep_lock:
            try:
                res = await panel_api.sweep_staff_suspensions()
                if res.get("ok"):
                    cleared = res.get("punishments_cleared", 0)
                    vms = res.get("vms_unsuspended", 0)
                    if cleared > 0 or vms > 0:
                        print(f"[staff_sweep] Cleared {cleared} expired Strike 2 punishment(s) and restored {vms} VM(s).")
            except Exception as e:
                print(f"[staff_sweep] Sweep loop error: {e}")

    @staff_unsuspend_sweep_task.before_loop
    async def before_staff_unsuspend_sweep(self) -> None:
        await self.bot.wait_until_ready()

    @staff_unsuspend_sweep_task.error
    async def on_staff_sweep_error(self, error: Exception) -> None:
        print(f"[staff_sweep] Unhandled loop error (will recover): {error}")

    # ─── 3. Owner Security Alerts Sweep Task ──────────────────────────────────

    @tasks.loop(seconds=15)
    async def owner_security_alert_sweep_task(self) -> None:
        if self._alert_lock.locked():
            return
        async with self._alert_lock:
            try:
                pending = await panel_api.poll_owner_security_alerts()
                for item in pending:
                    raw_id = item.get("id")
                    try:
                        alert_id = int(raw_id) if raw_id is not None else None
                    except (TypeError, ValueError):
                        alert_id = None

                    if alert_id is not None and alert_id in self._delivered_alert_ids:
                        ack = await panel_api.mark_owner_security_alert_sent(alert_id)
                        if ack.get("ok"):
                            self._delivered_alert_ids.discard(alert_id)
                        continue

                    title = item.get("title") or "🚨 SECURITY ALERT: Unauthorized Admin Action"
                    description = item.get("description") or "An administrator attempted a policy violation."
                    admin_id = item.get("admin_discord_id")
                    target_id = item.get("target_discord_id")
                    v_type = item.get("violation_type") or "unauthorized_action"

                    fields = []
                    if admin_id:
                        fields.append(("Acting Admin", f"<@{admin_id}> (`{admin_id}`)", True))
                    if target_id:
                        fields.append(("Target User", f"<@{target_id}> (`{target_id}`)", True))
                    fields.append(("Violation Type", f"`{v_type}`", True))
                    fields.append(("Origin", "Panel Web Controller", True))

                    sent = await dm_owner_security_alert(
                        bot_instance=self.bot,
                        title=title,
                        description=description,
                        fields=fields,
                    )
                    if sent and alert_id is not None:
                        ack = await panel_api.mark_owner_security_alert_sent(alert_id)
                        if not ack.get("ok"):
                            self._delivered_alert_ids.add(alert_id)
                            if len(self._delivered_alert_ids) > 500:
                                self._delivered_alert_ids.clear()
            except Exception as e:
                print(f"[owner_alert_sweep] Error in sweep task: {e}")

    @owner_security_alert_sweep_task.before_loop
    async def before_owner_alert_sweep(self) -> None:
        await self.bot.wait_until_ready()

    @owner_security_alert_sweep_task.error
    async def on_owner_alert_error(self, error: Exception) -> None:
        print(f"[owner_alert_sweep] Unhandled loop error (will recover): {error}")

    # ─── 4. Live Active Boost Sync (Daily Wheel & Countdown to 2027 Event) ──

    @tasks.loop(minutes=5)
    async def active_boost_sync_task(self) -> None:
        if self._boost_sync_lock.locked():
            return
        async with self._boost_sync_lock:
            try:
                boosters: dict[str, int] = {}
                do_backfill = not self._did_boost_backfill and bool(self.bot.guilds)
                for guild in self.bot.guilds:
                    if do_backfill:
                        guild_counts = await scan_guild_boost_history(guild)
                        for uid, cnt in guild_counts.items():
                            boosters[uid] = boosters.get(uid, 0) + cnt
                    else:
                        for member in getattr(guild, "premium_subscribers", []):
                            if not member.bot:
                                boosters[str(member.id)] = max(1, boosters.get(str(member.id), 0))
                res = await panel_api.sync_active_boosts(boosters)
                if do_backfill and isinstance(res, dict) and res.get("ok"):
                    self._did_boost_backfill = True
                    multi = {u: c for u, c in boosters.items() if c >= 2}
                    print(
                        f"[active_boost_sync] Startup backfill complete: {len(boosters)} active booster(s), "
                        f"{len(multi)} with 2+ boosts."
                    )
            except Exception as e:
                print(f"[active_boost_sync] Error syncing active boosts: {e}")

    @active_boost_sync_task.before_loop
    async def before_active_boost_sync(self) -> None:
        await self.bot.wait_until_ready()

    @active_boost_sync_task.error
    async def on_active_boost_sync_error(self, error: Exception) -> None:
        print(f"[active_boost_sync] Unhandled loop error (will recover): {error}")


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(BackgroundTasks(bot))
