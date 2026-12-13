import asyncio
import json
import os
import time
import uuid
from typing import Any, Dict, List, Optional

import discord
from discord import app_commands
from discord.ext import commands, tasks

import panel_api
from security_alerts import is_ceo_or_server_owner

DATA_FILE = os.path.join(
    os.path.dirname(os.path.dirname(__file__)),
    "data",
    "activity_grace_campaign.json",
)

COLOR_INFO = 0x3B82F6
COLOR_WARN = 0xF59E0B
COLOR_URGENT = 0xEA580C
COLOR_DANGER = 0xEF4444
COLOR_SUCCESS = 0x10B981


def _load_campaign() -> Optional[Dict[str, Any]]:
    if not os.path.exists(DATA_FILE):
        return None
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else None
    except Exception as e:
        print(f"[ActivityGrace] Failed to load {DATA_FILE}: {e}")
        return None


def _save_campaign(campaign: Optional[Dict[str, Any]]) -> None:
    try:
        os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
        tmp_path = f"{DATA_FILE}.tmp"
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(campaign or {}, f, indent=2)
        os.replace(tmp_path, DATA_FILE)
    except Exception as e:
        print(f"[ActivityGrace] Failed to save {DATA_FILE}: {e}")


def _build_wave_schedule(started_at: float, hours: int) -> List[Dict[str, Any]]:
    """Build 5 reminder waves over the grace window (for 5h: 5h, 4h, 3h, 2h, 30m left)."""
    total_secs = max(3600, int(hours) * 3600)
    if hours == 5:
        offsets = [0, 3600, 7200, 10800, 16200]
    else:
        final_offset = max(int(total_secs * 0.85), total_secs - 1800)
        step = final_offset / 4.0
        offsets = [0, int(step), int(step * 2), int(step * 3), int(final_offset)]

    waves: List[Dict[str, Any]] = []
    for idx, offset in enumerate(offsets, start=1):
        rem_secs = max(0, total_secs - offset)
        if rem_secs >= 3600 and rem_secs % 3600 == 0:
            label = f"{rem_secs // 3600}h"
        elif rem_secs >= 3600:
            label = f"{rem_secs // 3600}h {(rem_secs % 3600) // 60}m"
        else:
            label = f"{max(1, rem_secs // 60)}m"

        waves.append(
            {
                "step": idx,
                "offset_seconds": offset,
                "send_at": started_at + offset,
                "label": label,
                "status": "pending",  # pending | sent | skipped
                "sent_at": None,
                "sent_users": 0,
                "failed_users": 0,
                "skipped_renewed": 0,
            }
        )
    return waves


def _format_server_line(srv: Dict[str, Any]) -> str:
    name = srv.get("name", "vps")
    vmid = srv.get("vmid", "?")
    node = srv.get("node_name", "Unknown")
    deadline_ts = int(srv.get("deadline_ts", 0))
    is_suspended = bool(srv.get("is_suspended"))

    if is_suspended:
        done = int(srv.get("reactivation_completed", 0))
        req = int(srv.get("reactivation_required", 3))
        action = f"🔴 **Suspended ({done}/{req} links)** — permanent deletion <t:{deadline_ts}:R>"
    else:
        action = f"🟡 **Active** — auto-suspends <t:{deadline_ts}:R>"

    return f"• **`{name}`** (VMID: `{vmid}` · Node: `{node}`)\n  └ {action}"


def _make_dm_embed(
    user_servers: List[Dict[str, Any]],
    step: int,
    total_steps: int,
    hours: int,
    deadline_ts: int,
) -> discord.Embed:
    """Build a consolidated reminder DM embed for a user's unrenewed servers."""
    has_suspended = any(bool(s.get("is_suspended")) for s in user_servers)
    has_active = any(not bool(s.get("is_suspended")) for s in user_servers)

    if step == total_steps:
        color = COLOR_DANGER
        title = f"🚨 FINAL WARNING ({step}/{total_steps}): Free VPS Grace Expiring Soon"
    elif step == 1:
        color = COLOR_WARN
        title = f"⏳ Action Required ({step}/{total_steps}): {hours}-Hour VPS Grace Window Granted"
    else:
        color = COLOR_URGENT
        title = f"⏰ Reminder ({step}/{total_steps}): Renew Your Free VPS Before Expiry"

    if step == 1:
        intro = (
            f"Automated free-tier VPS activity checks are resuming. All eligible free servers have been "
            f"granted **{hours} extra hours** so you have time to renew and avoid downtime.\n\n"
            f"⏰ **Grace Deadline:** <t:{deadline_ts}:R> (<t:{deadline_ts}:F>)"
        )
    elif step == total_steps:
        intro = (
            f"**Final reminder!** Your grace window is almost up.\n"
            f"⏰ **Deadline:** <t:{deadline_ts}:R> (<t:{deadline_ts}:F>)"
        )
    else:
        intro = (
            f"You still have **unrenewed free VPS instance(s)** approaching the grace deadline.\n"
            f"⏰ **Deadline:** <t:{deadline_ts}:R> (<t:{deadline_ts}:F>)"
        )

    lines = [_format_server_line(s) for s in user_servers]
    servers_block = "\n".join(lines)
    if len(servers_block) > 1900:
        kept: List[str] = []
        running_len = 0
        for line in lines:
            if running_len + len(line) + 1 > 1800:
                break
            kept.append(line)
            running_len += len(line) + 1
        omitted = len(lines) - len(kept)
        servers_block = "\n".join(kept) + f"\n*...and {omitted} more server(s) on your dashboard.*"

    instructions: List[str] = []
    if has_active:
        instructions.append(
            "• **Active VPS:** Open your Dashboard and click **Renew (72h)** / **Urgent Renew** to reset your 72h timer."
        )
    if has_suspended:
        instructions.append(
            "• **Suspended VPS:** Open your Dashboard and click **Claim Back (3 Links)** to prevent permanent deletion."
        )

    description = (
        f"{intro}\n\n"
        f"**Affected Server(s) ({len(user_servers)}):**\n"
        f"{servers_block}\n\n"
        f"**How to keep your server(s):**\n"
        + "\n".join(instructions)
    )

    embed = discord.Embed(title=title, description=description, color=color)
    embed.set_footer(text=f"Vertex Panel • Reminder {step} of {total_steps} • Stops automatically once renewed")
    return embed


def _make_public_announcement_embed(
    hours: int,
    deadline_ts: int,
    counts: Dict[str, Any],
) -> discord.Embed:
    """Build the optional public channel announcement embed."""
    overdue_total = int(counts.get("overdue_active", 0)) + int(counts.get("backfilled_null", 0))
    suspended_overdue = int(counts.get("overdue_suspended", 0))
    total_extended = int(counts.get("total_extended", 0))

    embed = discord.Embed(
        title=f"📢 Free VPS Activity Checks Resuming — +{hours}h Grace Period Granted",
        color=COLOR_WARN,
        description=(
            f"The automated 72-hour free VPS activity check is resuming shortly. To give everyone fair time "
            f"to renew without unexpected downtime, **all free-tier VPS timers have been extended by +{hours} hours**.\n\n"
            f"⏰ **New Grace Deadline for Overdue Servers:** <t:{deadline_ts}:R> (<t:{deadline_ts}:F>)\n\n"
            f"**What you need to do:**\n"
            f"• **Active Free VPS:** Visit your Dashboard and complete **Renew (72h)** before the timer expires to avoid suspension.\n"
            f"• **Already Suspended VPS:** Complete **Claim Back (3/3 Links)** on your Dashboard before the wipe deadline.\n"
            f"• Affected owners will also receive up to **5 DM reminders** (automatically stopping once renewed)."
        ),
    )
    embed.add_field(name="🖥️ Servers Extended", value=f"`{total_extended}`", inline=True)
    embed.add_field(name="⏳ Overdue Active", value=f"`{overdue_total}`", inline=True)
    embed.add_field(name="🚨 Deletion-Pending", value=f"`{suspended_overdue}`", inline=True)
    embed.set_footer(text="Vertex Panel • Automated Activity Lifecycle")
    return embed


class RenewDashboardView(discord.ui.View):
    """Link button pointing users directly to the panel dashboard."""

    def __init__(self, dashboard_url: str):
        super().__init__(timeout=None)
        if dashboard_url and dashboard_url.startswith(("http://", "https://")):
            self.add_item(
                discord.ui.Button(
                    label="🔄 Renew Now on Dashboard",
                    style=discord.ButtonStyle.link,
                    url=dashboard_url,
                )
            )


class ActivityGrace(commands.Cog):
    """CEO-only activity grace extension and 5-wave reminder campaign."""

    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self._dispatch_lock = asyncio.Lock()
        self._wave1_task: Optional[asyncio.Task] = None

    async def cog_load(self) -> None:
        if not self.reminder_loop.is_running():
            self.reminder_loop.start()

    async def cog_unload(self) -> None:
        self.reminder_loop.cancel()
        if self._wave1_task and not self._wave1_task.done():
            self._wave1_task.cancel()

    @tasks.loop(seconds=30.0)
    async def reminder_loop(self) -> None:
        """Dispatch scheduled reminder waves across the grace window."""
        async with self._dispatch_lock:
            try:
                campaign = await asyncio.to_thread(_load_campaign)
                if not campaign or campaign.get("status") != "running":
                    return

                now = time.time()
                deadline_ts = int(campaign.get("deadline_ts", 0) or 0)
                waves: List[Dict[str, Any]] = campaign.get("waves", [])

                # If bot was offline past the grace deadline, skip remaining waves instead of firing late warnings
                if deadline_ts > 0 and now > deadline_ts + 300:
                    for w in waves:
                        if w.get("status") == "pending":
                            w["status"] = "skipped"
                            w["sent_at"] = now
                    campaign["status"] = "expired"
                    await asyncio.to_thread(_save_campaign, campaign)
                    print(f"[ActivityGrace] Campaign {campaign.get('campaign_id')} expired past deadline; skipped pending waves.")
                    return

                due_waves = [w for w in waves if w.get("status") == "pending" and float(w.get("send_at", 0)) <= now]
                if not due_waves:
                    if all(w.get("status") != "pending" for w in waves):
                        campaign["status"] = "completed"
                        await asyncio.to_thread(_save_campaign, campaign)
                    return

                if len(due_waves) > 1:
                    for older in due_waves[:-1]:
                        older["status"] = "skipped"
                        older["sent_at"] = now
                    await asyncio.to_thread(_save_campaign, campaign)

                target_wave = due_waves[-1]
                await self._execute_wave(campaign, target_wave)
            except Exception as e:
                print(f"[ActivityGrace] reminder_loop tick error: {e}")

    @reminder_loop.before_loop
    async def before_reminder_loop(self) -> None:
        await self.bot.wait_until_ready()

    @reminder_loop.error
    async def on_reminder_loop_error(self, error: Exception) -> None:
        print(f"[ActivityGrace] Unhandled reminder_loop error: {error}")

    async def _execute_wave(self, campaign: Dict[str, Any], wave: Dict[str, Any]) -> None:
        """Re-check pending servers (for waves > 1) and DM unrenewed owners once per wave."""
        step = int(wave.get("step", 1))
        waves = campaign.get("waves", [])
        total_steps = len(waves)
        hours = int(campaign.get("hours", 5))
        deadline_ts = int(campaign.get("deadline_ts", 0))
        dashboard_url = str(campaign.get("dashboard_url", ""))
        targets_map: Dict[str, Dict[str, Any]] = campaign.get("targets", {})

        pending_ids = [int(sid) for sid in targets_map.keys() if str(sid).isdigit()]
        if not pending_ids:
            wave["status"] = "skipped"
            wave["sent_at"] = time.time()
            campaign["status"] = "completed"
            await asyncio.to_thread(_save_campaign, campaign)
            return

        skipped_renewed = 0
        if step > 1:
            check_res = await panel_api.check_activity_grace_status(pending_ids, deadline_ts)
            if not check_res.get("ok"):
                print(f"[ActivityGrace] Wave {step} status check failed: {check_res.get('error')}")
                return

            fresh_list = check_res.get("still_pending_servers", [])
            fresh_by_id = {str(s["server_id"]): s for s in fresh_list if "server_id" in s}
            skipped_renewed = int(check_res.get("resolved_count", 0))

            updated_targets: Dict[str, Dict[str, Any]] = {}
            for sid_str, srv in fresh_by_id.items():
                prev = targets_map.get(sid_str, {})
                if not srv.get("owner_discord_id") and prev.get("owner_discord_id"):
                    srv["owner_discord_id"] = prev["owner_discord_id"]
                updated_targets[sid_str] = srv

            campaign["targets"] = updated_targets
            targets_map = updated_targets

        if not targets_map:
            wave["status"] = "sent"
            wave["sent_at"] = time.time()
            wave["skipped_renewed"] = skipped_renewed
            for w in waves:
                if w.get("status") == "pending":
                    w["status"] = "skipped"
            campaign["status"] = "completed"
            await asyncio.to_thread(_save_campaign, campaign)
            print(f"[ActivityGrace] Wave {step}/{total_steps}: all tracked servers renewed! Campaign completed.")
            return

        by_user: Dict[str, List[Dict[str, Any]]] = {}
        for srv in targets_map.values():
            disc_id = str(srv.get("owner_discord_id") or "").strip()
            if not disc_id.isdigit():
                continue
            by_user.setdefault(disc_id, []).append(srv)

        sent_users = 0
        failed_users = 0
        view = RenewDashboardView(dashboard_url) if dashboard_url.startswith(("http://", "https://")) else None

        for disc_id, user_servers in by_user.items():
            try:
                uid = int(disc_id)
                user = self.bot.get_user(uid) or await self.bot.fetch_user(uid)
                embed = _make_dm_embed(user_servers, step, total_steps, hours, deadline_ts)
                if view is not None:
                    await user.send(embed=embed, view=view)
                else:
                    await user.send(embed=embed)
                sent_users += 1
            except discord.Forbidden:
                failed_users += 1
            except discord.HTTPException as e:
                if e.status == 429:
                    retry_sec = getattr(e, "retry_after", None) or 5.0
                    await asyncio.sleep(float(retry_sec))
                    try:
                        if view is not None:
                            await user.send(embed=embed, view=view)
                        else:
                            await user.send(embed=embed)
                        sent_users += 1
                    except Exception:
                        failed_users += 1
                else:
                    print(f"[ActivityGrace] Failed DM to {disc_id} on wave {step}: {e}")
                    failed_users += 1
            except Exception as e:
                print(f"[ActivityGrace] Failed DM to {disc_id} on wave {step}: {e}")
                failed_users += 1

            await asyncio.sleep(0.35)

        wave["status"] = "sent"
        wave["sent_at"] = time.time()
        wave["sent_users"] = sent_users
        wave["failed_users"] = failed_users
        wave["skipped_renewed"] = skipped_renewed

        if all(w.get("status") != "pending" for w in waves):
            campaign["status"] = "completed"

        await asyncio.to_thread(_save_campaign, campaign)
        print(
            f"[ActivityGrace] Wave {step}/{total_steps} completed: "
            f"sent={sent_users}, failed={failed_users}, skipped_renewed={skipped_renewed}"
        )

    @app_commands.command(
        name="activity-grace",
        description="CEO Only: Grant grace hours to free VPS timers and send 5 DM reminders (optional public post).",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(
        hours="Hours to grant/extend (1–72, default: 5)",
        channel="Optional channel for a public announcement (leave empty to send DMs only)",
        ping="Mention to include in the public announcement (only used if channel is selected)",
        dry_run="Preview counts without changing timers or sending any messages",
    )
    @app_commands.choices(
        ping=[
            app_commands.Choice(name="@everyone (Default if channel chosen)", value="everyone"),
            app_commands.Choice(name="@here", value="here"),
            app_commands.Choice(name="No ping (Embed only)", value="none"),
        ]
    )
    async def cmd_activity_grace(
        self,
        interaction: discord.Interaction,
        hours: app_commands.Range[int, 1, 72] = 5,
        channel: Optional[discord.TextChannel] = None,
        ping: str = "everyone",
        dry_run: bool = False,
    ):
        if not is_ceo_or_server_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message(
                "❌ **Access Denied.** `/activity-grace` is strictly reserved for the CEO / Server Owner.",
                ephemeral=True,
            )

        async with self._dispatch_lock:
            existing = await asyncio.to_thread(_load_campaign)
            if not dry_run and existing and existing.get("status") == "running":
                return await interaction.response.send_message(
                    "⚠️ An `/activity-grace` reminder campaign is already running.\n"
                    "Use `/activity-grace-status` to inspect it or `/activity-grace-cancel` to stop it first.",
                    ephemeral=True,
                )

        await interaction.response.defer(ephemeral=True)

        res = await panel_api.grant_activity_grace(hours=int(hours), dry_run=bool(dry_run))
        if not res.get("ok"):
            return await interaction.followup.send(
                f"❌ Panel API error: `{res.get('error', 'Unknown error')}`",
                ephemeral=True,
            )

        counts = res.get("counts", {})
        deadline_ts = int(res.get("grace_deadline_ts", time.time() + int(hours) * 3600))
        dashboard_url = str(res.get("dashboard_url", ""))
        dm_targets: List[Dict[str, Any]] = res.get("dm_targets", [])

        if dry_run:
            embed = discord.Embed(
                title="🧪 Activity Grace Preview (Dry Run)",
                color=COLOR_INFO,
                description=(
                    f"No database changes, announcements, or DMs were sent.\n\n"
                    f"• **Extension:** `+{hours} hours`\n"
                    f"• **Overdue Active (→ now +{hours}h):** `{counts.get('overdue_active', 0)}`\n"
                    f"• **Backfilled NULL Active (→ now +{hours}h):** `{counts.get('backfilled_null', 0)}`\n"
                    f"• **Other Active Extended (+{hours}h silently):** `{counts.get('active_extended', 0)}`\n"
                    f"• **Deletion-Pending Suspended (→ now +{hours}h):** `{counts.get('overdue_suspended', 0)}`\n"
                    f"• **Other Suspended Extended (+{hours}h silently):** `{counts.get('suspended_extended', 0)}`\n"
                    f"• **Urgent DM Target Servers:** `{counts.get('dm_target_servers', 0)}`\n"
                    f"• **Unique Linked Discord Owners to DM:** `{counts.get('dm_target_users', 0)}`\n"
                    f"• **Unlinked Servers (no Discord ID):** `{counts.get('unlinked_servers', 0)}`\n"
                    f"• **Public Channel Post:** `{f'#{channel.name} ({ping})' if channel else 'Skipped (no channel selected)'}`"
                ),
            )
            return await interaction.followup.send(embed=embed, ephemeral=True)

        # Optional public announcement
        public_msg_id: Optional[int] = None
        public_status = "Skipped (no channel selected)"
        if channel is not None:
            mention_text = ""
            allowed = discord.AllowedMentions.none()
            if ping == "everyone":
                mention_text = "@everyone"
                allowed = discord.AllowedMentions(everyone=True)
            elif ping == "here":
                mention_text = "@here"
                allowed = discord.AllowedMentions(everyone=True)

            pub_embed = _make_public_announcement_embed(int(hours), deadline_ts, counts)
            pub_view = RenewDashboardView(dashboard_url) if dashboard_url.startswith(("http://", "https://")) else None
            try:
                msg = await channel.send(
                    content=mention_text or None,
                    embed=pub_embed,
                    view=pub_view,
                    allowed_mentions=allowed,
                )
                public_msg_id = msg.id
                public_status = f"Posted in {channel.mention}"
            except Exception as e:
                public_status = f"Failed in {channel.mention}: `{e}`"

        started_at = time.time()
        waves = _build_wave_schedule(started_at, int(hours))
        targets_dict = {
            str(item["server_id"]): item
            for item in dm_targets
            if item.get("owner_discord_id")
        }

        campaign: Dict[str, Any] = {
            "campaign_id": str(uuid.uuid4())[:8],
            "status": "running" if targets_dict else "completed",
            "hours": int(hours),
            "started_at": started_at,
            "deadline_ts": deadline_ts,
            "dashboard_url": dashboard_url,
            "public_channel_id": channel.id if channel else None,
            "public_message_id": public_msg_id,
            "counts": counts,
            "targets": targets_dict,
            "waves": waves,
        }
        async with self._dispatch_lock:
            await asyncio.to_thread(_save_campaign, campaign)

        if targets_dict:
            async def _kickoff_wave_one() -> None:
                try:
                    async with self._dispatch_lock:
                        fresh = await asyncio.to_thread(_load_campaign)
                        if fresh and fresh.get("campaign_id") == campaign["campaign_id"] and fresh.get("status") == "running":
                            w1 = fresh["waves"][0]
                            if w1.get("status") == "pending":
                                await self._execute_wave(fresh, w1)
                except asyncio.CancelledError:
                    raise
                except Exception as e:
                    print(f"[ActivityGrace] Wave 1 kickoff failed: {e}")

            self._wave1_task = asyncio.create_task(_kickoff_wave_one())

        total_waves = len(waves)
        wave_lines = "\n".join(
            f"• Wave {w['step']}/{total_waves} (`{w['label']}` left): <t:{int(w['send_at'])}:t> (<t:{int(w['send_at'])}:R>)"
            for w in waves
        )

        summary = discord.Embed(
            title=f"✅ +{hours}h Activity Grace Applied",
            color=COLOR_SUCCESS,
            description=(
                f"**Campaign ID:** `{campaign['campaign_id']}`\n"
                f"**New Deadline (Overdue/Backfilled):** <t:{deadline_ts}:F> (<t:{deadline_ts}:R>)\n"
                f"**Public Announcement:** {public_status}\n\n"
                f"**Servers Updated (`{counts.get('total_extended', 0)}` total):**\n"
                f"• Overdue Active: `{counts.get('overdue_active', 0)}`\n"
                f"• Backfilled NULL: `{counts.get('backfilled_null', 0)}`\n"
                f"• Other Active (+{hours}h): `{counts.get('active_extended', 0)}`\n"
                f"• Deletion-Pending Suspended: `{counts.get('overdue_suspended', 0)}`\n"
                f"• Other Suspended (+{hours}h): `{counts.get('suspended_extended', 0)}`\n\n"
                f"**5-Wave DM Campaign:**\n"
                f"• Linked Owners Queued: `{counts.get('dm_target_users', 0)}` (`{counts.get('dm_target_servers', 0)}` servers)\n"
                f"• Unlinked Servers (no Discord ID): `{counts.get('unlinked_servers', 0)}`\n\n"
                f"**Reminder Schedule (auto-skips renewed servers):**\n{wave_lines}"
            ),
        )
        await interaction.followup.send(embed=summary, ephemeral=True)

    @app_commands.command(
        name="activity-grace-status",
        description="CEO Only: Check progress of the 5-wave activity grace reminder campaign.",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def cmd_activity_grace_status(self, interaction: discord.Interaction):
        if not is_ceo_or_server_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message(
                "❌ **Access Denied.** Reserved for the CEO / Server Owner.",
                ephemeral=True,
            )

        campaign = await asyncio.to_thread(_load_campaign)
        if not campaign or not campaign.get("campaign_id"):
            return await interaction.response.send_message(
                "ℹ️ No `/activity-grace` campaign has been run yet.",
                ephemeral=True,
            )

        waves = campaign.get("waves", [])
        total_waves = len(waves) or 5
        wave_lines = []
        for w in waves:
            st = w.get("status", "pending")
            icon = "✅" if st == "sent" else ("⏭️" if st == "skipped" else "⏳")
            if st == "sent":
                extra = f" — sent `{w.get('sent_users', 0)}`, failed `{w.get('failed_users', 0)}`, skipped renewed `{w.get('skipped_renewed', 0)}`"
                time_part = f"<t:{int(w.get('send_at', 0))}:R>"
            elif st == "skipped":
                extra = " — *(skipped / cancelled)*"
                time_part = f"<t:{int(w.get('send_at', 0))}:t>"
            else:
                extra = ""
                time_part = f"<t:{int(w.get('send_at', 0))}:R>"
            wave_lines.append(
                f"{icon} **Wave {w.get('step')}/{total_waves}** (`{w.get('label')}` left) · {time_part}{extra}"
            )

        embed = discord.Embed(
            title=f"📊 Activity Grace Campaign `{campaign.get('campaign_id')}`",
            color=COLOR_INFO if campaign.get("status") == "running" else COLOR_SUCCESS,
            description=(
                f"• **Status:** `{str(campaign.get('status', 'unknown')).upper()}`\n"
                f"• **Grace Window:** `+{campaign.get('hours', 5)}h`\n"
                f"• **Deadline:** <t:{int(campaign.get('deadline_ts', 0))}:F> (<t:{int(campaign.get('deadline_ts', 0))}:R>)\n"
                f"• **Remaining Unrenewed Servers Tracked:** `{len(campaign.get('targets', {}))}`\n\n"
                + "\n".join(wave_lines)
            ),
        )
        await interaction.response.send_message(embed=embed, ephemeral=True)

    @app_commands.command(
        name="activity-grace-cancel",
        description="CEO Only: Stop remaining DM reminder waves for the active grace campaign.",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def cmd_activity_grace_cancel(self, interaction: discord.Interaction):
        if not is_ceo_or_server_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message(
                "❌ **Access Denied.** Reserved for the CEO / Server Owner.",
                ephemeral=True,
            )

        async with self._dispatch_lock:
            campaign = await asyncio.to_thread(_load_campaign)
            if not campaign or campaign.get("status") != "running":
                return await interaction.response.send_message(
                    "ℹ️ There is no active `/activity-grace` campaign running.",
                    ephemeral=True,
                )

            campaign["status"] = "cancelled"
            for w in campaign.get("waves", []):
                if w.get("status") == "pending":
                    w["status"] = "skipped"
            await asyncio.to_thread(_save_campaign, campaign)

        hours_val = int(campaign.get("hours", 5))
        await interaction.response.send_message(
            f"🛑 Cancelled remaining reminder waves for campaign `{campaign.get('campaign_id')}`. "
            f"(Existing +{hours_val}h server deadline extensions remain intact.)",
            ephemeral=True,
        )


async def setup(bot: commands.Bot):
    await bot.add_cog(ActivityGrace(bot))
