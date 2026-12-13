from __future__ import annotations

import asyncio
import datetime
import re
import time
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands, tasks

import config
import panel_api
from security_alerts import is_ceo_or_server_owner
from utils.views import BaseSafeModal, BaseSafeView

PURPLE_EMBED = 0x8B5CF6
GREEN_EMBED = 0x10B981
GOLD_EMBED = 0xF59E0B
RED_EMBED = 0xEF4444


def is_ceo_or_owner(user: Union[discord.Member, discord.User], guild: Optional[discord.Guild] = None) -> bool:
    """Check if user is the CEO or Server Owner via centralized security alerts helper."""
    return is_ceo_or_server_owner(user, guild)


def parse_duration_string(duration_str: str) -> Optional[int]:
    """Parse string like '3d', '48h', '2 days', '12 hours' into total hours."""
    if not duration_str or not duration_str.strip():
        return None
    cleaned = duration_str.strip().lower()
    
    # Check for days (e.g. '3d', '3 days')
    day_match = re.search(r"\b(\d+)\s*(?:d|day|days)\b", cleaned)
    hour_match = re.search(r"\b(\d+)\s*(?:h|hr|hrs|hour|hours)\b", cleaned)
    
    total_hours = 0
    if day_match:
        total_hours += int(day_match.group(1)) * 24
    if hour_match:
        total_hours += int(hour_match.group(1))
        
    if total_hours > 0:
        return total_hours
        
    # Fallback to plain integer as hours
    if cleaned.isdigit():
        return int(cleaned)
        
    return None


class Event2X(commands.Cog):
    """2X Multiplier Event system managed exclusively by the CEO."""

    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self._invite_dm_queue: dict[int, dict] = {}
        self._dm_queue_lock = asyncio.Lock()
        self._conclude_lock = asyncio.Lock()
        self._concluded_event_ids: set[str] = set()

    async def cog_load(self) -> None:
        if not self.sync_task.is_running():
            self.sync_task.start()
        if not self.dm_batcher_task.is_running():
            self.dm_batcher_task.start()

    async def cog_unload(self) -> None:
        self.sync_task.cancel()
        self.dm_batcher_task.cancel()
        async with self._dm_queue_lock:
            remaining = list(self._invite_dm_queue.values())
            self._invite_dm_queue.clear()
        for batch in remaining:
            try:
                await self._send_consolidated_invite_dm(batch)
            except Exception as e:
                print(f"[event_2x] Unload DM flush error: {e}")

    # ── Background Task: Monitor goals and timer ──────────────────────────────

    @tasks.loop(seconds=60.0)
    async def sync_task(self):
        """Periodic sync to check member count, boost count, and duration expiry."""
        try:
            active_res = await panel_api.get_active_2x_event()
            if not active_res.get("is_active") or not active_res.get("event"):
                return

            event = active_res["event"]
            guild = (
                self.bot.get_guild(config.DISCORD_GUILD_ID)
                if config.DISCORD_GUILD_ID
                else (self.bot.guilds[0] if self.bot.guilds else None)
            )
            if not guild:
                return

            member_count = guild.member_count
            boost_count = guild.premium_subscription_count or 0

            sync_res = await panel_api.sync_2x_counts(
                current_member_count=member_count,
                current_boost_count=boost_count,
            )

            if sync_res.get("event_ended"):
                await self.handle_event_concluded(
                    guild=guild,
                    event=event,
                    reason=sync_res.get("end_reason", "goal_reached"),
                )
        except Exception as e:
            print(f"[event_2x] Background sync error: {e}")

    @sync_task.before_loop
    async def before_sync(self):
        await self.bot.wait_until_ready()

    @sync_task.error
    async def on_sync_error(self, error: Exception) -> None:
        print(f"[event_2x] Unhandled sync_task error: {error}")

    # ── Background Task: DM Rate-Limiting & Debouncing Batcher ─────────────────

    @tasks.loop(seconds=2.0)
    async def dm_batcher_task(self):
        """Flushes buffered 2X invite notification DMs to prevent Discord 429 rate-limiting."""
        if not self._invite_dm_queue:
            return

        now = time.monotonic()
        to_flush = []

        async with self._dm_queue_lock:
            for inviter_id, item in list(self._invite_dm_queue.items()):
                time_since_update = now - item["last_updated"]
                time_in_queue = now - item["first_queued"]
                count = len(item["joined_members"])

                if time_since_update >= 3.5 or time_in_queue >= 10.0 or count >= 8:
                    to_flush.append(self._invite_dm_queue.pop(inviter_id))

        for batch in to_flush:
            try:
                await self._send_consolidated_invite_dm(batch)
            except Exception as e:
                print(f"[event_2x] Error sending consolidated DM to {batch.get('inviter')}: {e}")
            await asyncio.sleep(0.25)

    @dm_batcher_task.before_loop
    async def before_dm_batcher(self):
        await self.bot.wait_until_ready()

    @dm_batcher_task.error
    async def on_dm_batcher_error(self, error: Exception) -> None:
        print(f"[event_2x] Unhandled dm_batcher_task error: {error}")

    async def _send_consolidated_invite_dm(self, batch: dict):
        """Dispatches a consolidated summary DM to the inviter, handling 429 backoff gracefully."""
        inviter = batch["inviter"]
        members = batch["joined_members"]  # list of dicts: {name, is_fake, is_rejoin, bonus_awarded}
        last_res = batch["last_res"]
        guild = batch["guild"]

        if not members:
            return

        try:
            fake_count = sum(1 for m in members if m["is_fake"])
            rejoin_count = sum(1 for m in members if m["is_rejoin"])
            bonus_count = sum(1 for m in members if m["bonus_awarded"])
            real_count = len(members) - fake_count - rejoin_count

            # Case A: Every join in this burst was an alt (<90 days old)
            if fake_count == len(members):
                names_str = ", ".join(f"**{m['name']}**" for m in members[:5])
                if len(members) > 5:
                    names_str += f" and {len(members) - 5} others"
                embed = discord.Embed(
                    title="⚠️ 2X Event Notice: Invites Not Doubled",
                    description=(
                        f"Hello {inviter.mention},\n\n"
                        f"{names_str} joined using your invite link, but their Discord accounts are "
                        "less than 90 days old (flagged as new/alt).\n\n"
                        "To ensure fair rewards, **the 2X bonus multiplier only applies to verified accounts older than 90 days**."
                    ),
                    color=RED_EMBED,
                )
                embed.set_footer(text="Vertex Anti-Abuse Security Guard")
                await inviter.send(embed=embed)
                return

            # Case B: Every join in this burst was a re-join
            if rejoin_count == len(members):
                names_str = ", ".join(f"**{m['name']}**" for m in members[:5])
                embed = discord.Embed(
                    title="ℹ️ 2X Event Notice: Re-joins Detected",
                    description=(
                        f"Hello {inviter.mention},\n\n"
                        f"{names_str} joined using your invite link, but previously joined this server.\n\n"
                        "**Re-joins do not qualify for referral rewards or 2X bonus multipliers.**"
                    ),
                    color=GOLD_EMBED,
                )
                embed.set_footer(text="Vertex Anti-Abuse Security Guard")
                await inviter.send(embed=embed)
                return

            # Case C: Valid 2X / Referral Invites
            bonuses_used = last_res.get("bonus_invites_for_event", 1)
            bonus_cap = last_res.get("bonus_cap", 10)
            bonus_left = last_res.get("bonus_invites_left", max(0, bonus_cap - bonuses_used))
            real_inv = last_res.get("total_real_invites", real_count)
            bonus_inv = last_res.get("total_bonus_invites", bonus_count)
            total_valid = last_res.get("total_valid_invites", real_inv + bonus_inv)

            goal_members = last_res.get("goal_members")
            curr_members = last_res.get("current_members") or (guild.member_count if guild else 0)
            goal_str = f"{curr_members:,} / {goal_members:,} members" if goal_members else "Active"

            if len(members) == 1:
                single_name = members[0]["name"]
                if bonus_count > 0:
                    title = "🎉 2X Multiplier Bonus Activated!"
                    desc = (
                        f"Great job, {inviter.mention}! **{single_name}** just joined using your invite link!\n"
                        "Because the **2X Event** is active, this invite was **DOUBLED**! 🚀"
                    )
                else:
                    title = "🎁 Verified Invite Recorded (2X Cap Reached)"
                    desc = (
                        f"Nice job, {inviter.mention}! **{single_name}** joined using your invite link.\n"
                        "You have reached your per-user 2X bonus cap for this event, so it was counted as a standard verified invite."
                    )
            else:
                names_str = ", ".join(f"**{m['name']}**" for m in members[:5])
                if len(members) > 5:
                    names_str += f" and {len(members) - 5} more"
                title = f"🔥 {len(members)}x Invites Surge (2X Multiplier)!"
                desc = (
                    f"Awesome streak, {inviter.mention}! **{len(members)} new members** ({names_str}) "
                    f"just joined using your invite link!\n"
                    f"⚡ **+{bonus_count} 2X Bonus Invites** awarded for this burst! 🚀"
                )

            embed = discord.Embed(
                title=title,
                description=desc,
                color=GREEN_EMBED,
            )
            embed.add_field(
                name="⚡ Your 2X Multiplier Progress",
                value=(
                    f"• Doubled Invites: **`{bonuses_used} / {bonus_cap}`**\n"
                    f"• 2X Bonus Invites Left: **`{bonus_left}` more left** until your 2X cap is reached!"
                ),
                inline=False,
            )
            embed.add_field(
                name="🎁 Your Total Reward Stats",
                value=(
                    f"• Real Invites: **`{real_inv}`**\n"
                    f"• 2X Bonus Invites: **`+{bonus_inv}`**\n"
                    f"• **Total Valid Invites:** **`{total_valid}`**\n\n"
                    f"👉 *Claim your BOLTs rewards on the dashboard at:* **[{config.PANEL_PUBLIC_URL}/earn]({config.PANEL_PUBLIC_URL}/earn)**"
                ),
                inline=False,
            )
            embed.add_field(name="🎯 Server Event Goal", value=f"• Current Status: **`{goal_str}`**", inline=False)
            embed.set_footer(text="Vertex Rewards • Keep inviting to earn free hosting!")

            await inviter.send(embed=embed)

        except discord.Forbidden:
            pass  # User has DMs disabled
        except discord.HTTPException as e:
            if e.status == 429:
                retry_sec = getattr(e, "retry_after", None) or 5.0
                print(f"[event_2x] Rate limited (429) while DMing {inviter}. Backing off for {retry_sec}s.")
                await asyncio.sleep(float(retry_sec))
                try:
                    await inviter.send(embed=embed)
                except Exception:
                    pass
            else:
                print(f"[event_2x] HTTPException while DMing {inviter}: {e}")

    # ── Handle Event Completion ───────────────────────────────────────────────

    async def handle_event_concluded(self, guild: discord.Guild, event: dict, reason: str):
        """Marks the Discord scheduled event completed and announces finale once per event."""
        async with self._conclude_lock:
            ev_key = str(event.get("id") or event.get("discord_event_id") or event.get("title") or "active")
            if ev_key in self._concluded_event_ids:
                return
            self._concluded_event_ids.add(ev_key)
            if len(self._concluded_event_ids) > 50:
                self._concluded_event_ids.clear()

            scheduled_event_id = event.get("discord_event_id")
            if scheduled_event_id:
                try:
                    ev_id = int(str(scheduled_event_id).strip())
                    sc_event = guild.get_scheduled_event(ev_id) or await guild.fetch_scheduled_event(ev_id)
                    if sc_event and sc_event.status == discord.EventStatus.active:
                        await sc_event.edit(status=discord.EventStatus.completed)
                except Exception as e:
                    print(f"[event_2x] Could not update Discord scheduled event {scheduled_event_id}: {e}")

            channel_id = event.get("announcement_channel_id")
            if channel_id:
                try:
                    ch = guild.get_channel(int(channel_id)) or await guild.fetch_channel(int(channel_id))
                    if ch and isinstance(ch, discord.TextChannel):
                        reason_labels = {
                            "member_goal_reached": f"🎯 Member Goal Hit! ({event.get('goal_members')} Members Reached)",
                            "boost_goal_reached": f"🚀 Server Boost Goal Hit! ({event.get('goal_boosts')} Boosts Reached)",
                            "time_expired": "⏳ Event Duration Finished!",
                            "cancelled_by_admin": "🛑 Concluded by Administration",
                            "manual_stop": "🛑 Concluded by CEO",
                        }
                        reason_text = reason_labels.get(reason, f"Event Ended ({reason})")
                        earn_url = f"{config.PANEL_PUBLIC_URL}/earn"

                        embed = discord.Embed(
                            title=f"🏆 {event.get('title', '2X Multiplier Event')} Has Concluded!",
                            description=(
                                f"**{reason_text}**\n\n"
                                "Thank you to everyone who invited new members and boosted the server! "
                                "All bonus invites and boosts earned during this event remain stored in your balance permanently—"
                                f"head over to the **[Vertex Panel Earn Page]({earn_url})** to claim your BOLTs rewards!"
                            ),
                            color=GOLD_EMBED,
                        )
                        embed.add_field(
                            name="📊 Final Community Stats",
                            value=(
                                f"• Total Bonus Invites Awarded: **{event.get('total_bonus_invites_awarded', 0):,}**\n"
                                f"• Total Bonus Boosts Awarded: **{event.get('total_bonus_boosts_awarded', 0):,}**\n"
                                f"• Server Member Count: **{guild.member_count:,}**\n"
                                f"• Total Server Boosts: **{guild.premium_subscription_count or 0}**"
                            ),
                            inline=False,
                        )
                        embed.set_footer(text="Vertex Community • 2X Event Finished")
                        await ch.send(embed=embed)
                except Exception as e:
                    print(f"[event_2x] Could not send finale announcement: {e}")

    # ── Events: Join & Boost Handlers with Debounced DMs ──────────────────────

    @commands.Cog.listener()
    async def on_invite_reward(self, member: discord.Member, inviter: discord.User | discord.Member, res: dict, is_fake: bool):
        """Dispatched from tracker.py with API response to deliver buffered DMs and check goals."""
        guild = member.guild
        inviter_id = inviter.id
        now = time.monotonic()
        is_rejoin = bool(res.get("is_rejoin", False))
        bonus_awarded = bool(res.get("bonus_awarded", False))

        # Enqueue for consolidated dispatch to avoid 429 rate-limiting
        async with self._dm_queue_lock:
            if inviter_id not in self._invite_dm_queue:
                self._invite_dm_queue[inviter_id] = {
                    "inviter": inviter,
                    "guild": guild,
                    "joined_members": [],
                    "first_queued": now,
                    "last_updated": now,
                    "last_res": res,
                }

            queue_item = self._invite_dm_queue[inviter_id]
            queue_item["joined_members"].append({
                "name": member.name,
                "id": str(member.id),
                "is_fake": is_fake,
                "is_rejoin": is_rejoin,
                "bonus_awarded": bonus_awarded,
            })
            queue_item["last_updated"] = now
            queue_item["last_res"] = res

        # Check if event concluded from this join
        if res.get("event_ended"):
            active_res = await panel_api.get_active_2x_event()
            event = active_res.get("event") or {}
            await self.handle_event_concluded(
                guild=guild,
                event=event,
                reason=res.get("end_reason", "member_goal_reached"),
            )

    @commands.Cog.listener()
    async def on_boost_reward(self, booster: discord.Member, res: dict):
        """Dispatched when a server boost occurs with API response."""
        guild = booster.guild
        if not res.get("event_active") and not res.get("bonus_awarded"):
            return

        if res.get("bonus_awarded"):
            try:
                used = res.get("bonus_boosts_for_event", 1)
                cap = res.get("bonus_cap", 5)
                left = res.get("bonus_boosts_left", max(0, cap - used))
                real_b = res.get("total_real_boosts", 1)
                bonus_b = res.get("total_bonus_boosts", 1)
                total_v = res.get("total_valid_boosts", real_b + bonus_b)

                curr_boosts = res.get("current_boosts")
                if curr_boosts is None:
                    curr_boosts = guild.premium_subscription_count if (guild and guild.premium_subscription_count is not None) else 0
                goal_str = f"{curr_boosts} / {goal_boosts} boosts" if goal_boosts else "Active"

                embed = discord.Embed(
                    title="🚀 2X Server Boost Bonus Activated!",
                    description=(
                        f"Thank you for boosting the server, {booster.mention}!\n"
                        f"Your boost just received a **2X Multiplier Bonus**! 🌟"
                    ),
                    color=PURPLE_EMBED,
                )
                embed.add_field(
                    name="⚡ Your 2X Boost Progress",
                    value=(
                        f"• Doubled Boosts: **`{used} / {cap}`**\n"
                        f"• 2X Bonus Boosts Left: **`{left}` more left** until cap!"
                    ),
                    inline=False,
                )
                embed.add_field(
                    name="🎁 Your Total Boost Stats",
                    value=(
                        f"• Real Boosts: **`{real_b}`**\n"
                        f"• 2X Bonus Boosts: **`+{bonus_b}`**\n"
                        f"• **Total Valid Boosts:** **`{total_v}`**\n\n"
                        f"👉 *Claim your Server Booster Rewards at:* **[{config.PANEL_PUBLIC_URL}/earn]({config.PANEL_PUBLIC_URL}/earn)**"
                    ),
                    inline=False,
                )
                embed.add_field(name="🎯 Server Boost Goal", value=f"• Current Status: **`{goal_str}`**", inline=False)
                embed.set_footer(text="Vertex Community • Thank you for supporting the server!")
                await booster.send(embed=embed)
            except discord.Forbidden:
                pass
            except Exception as e:
                print(f"[event_2x] Failed to send boost DM to {booster}: {e}")

        if res.get("event_ended"):
            active_res = await panel_api.get_active_2x_event()
            event = active_res.get("event") or {}
            await self.handle_event_concluded(
                guild=guild,
                event=event,
                reason=res.get("end_reason", "boost_goal_reached"),
            )

    # ── Slash Command: /2x ────────────────────────────────────────────────────

    @app_commands.command(name="2x", description="CEO Only: Launch, inspect, or stop a 2X Multiplier Event.")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(action="Choose an action: setup (default), status, or stop")
    @app_commands.choices(action=[
        app_commands.Choice(name="⚡ Setup New 2X Event (Interactive)", value="setup"),
        app_commands.Choice(name="📊 View Live Status & Goal Progress", value="status"),
        app_commands.Choice(name="🛑 Stop Active 2X Event Early", value="stop"),
    ])
    async def cmd_2x(self, interaction: discord.Interaction, action: str = "setup"):
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message(
                "❌ **Access Denied.** The `/2x` command is strictly reserved for the CEO / Server Owner.",
                ephemeral=True,
            )

        if action == "status":
            await self.show_status(interaction)
        elif action == "stop":
            await self.show_stop_confirmation(interaction)
        else:
            await self.start_interactive_setup(interaction)

    async def show_status(self, interaction: discord.Interaction):
        """Displays real-time status of the current 2X event."""
        await interaction.response.defer(ephemeral=True)
        res = await panel_api.get_active_2x_event()
        if not res.get("is_active") or not res.get("event"):
            return await interaction.followup.send(
                "ℹ️ **No 2X event is currently active.** Use `/2x` to launch one!",
                ephemeral=True,
            )

        ev = res["event"]
        guild = interaction.guild

        member_goal = ev.get("goal_members")
        boost_goal = ev.get("goal_boosts")
        curr_m = guild.member_count if guild else ev.get("current_member_count", 0)
        curr_b = (
            guild.premium_subscription_count
            if (guild and guild.premium_subscription_count is not None)
            else ev.get("current_boost_count", 0)
        )

        m_progress = f"`{curr_m:,} / {member_goal:,}` ({int((curr_m / member_goal) * 100)}%)" if member_goal else "Not Set"
        b_progress = f"`{curr_b} / {boost_goal}` ({int((curr_b / boost_goal) * 100)}%)" if boost_goal else "Not Set"

        ends_at_str = "No time limit"
        if ev.get("ends_at"):
            try:
                dt = datetime.datetime.fromisoformat(ev["ends_at"].replace("Z", "+00:00"))
                ends_at_str = f"<t:{int(dt.timestamp())}:R> (<t:{int(dt.timestamp())}:f>)"
            except Exception:
                ends_at_str = ev["ends_at"]

        embed = discord.Embed(
            title=f"🔥 Active Event: {ev.get('title')}",
            description=ev.get("description") or "2X Multiplier Event is LIVE!",
            color=PURPLE_EMBED,
        )
        embed.add_field(name="🎯 Multiplier Target", value=f"• Type: **{ev.get('reward_type', '').upper()}**\n• Cap Per User: **{ev.get('bonus_cap_per_user')} doubled**", inline=True)
        embed.add_field(name="⏳ Time Remaining", value=ends_at_str, inline=True)
        embed.add_field(name="👥 Member Goal", value=m_progress, inline=False)
        embed.add_field(name="🚀 Boost Goal", value=b_progress, inline=False)
        embed.add_field(
            name="📊 Community Bonuses Awarded",
            value=(
                f"• Total Bonus Invites: **{ev.get('total_bonus_invites_awarded', 0):,}**\n"
                f"• Total Bonus Boosts: **{ev.get('total_bonus_boosts_awarded', 0):,}**"
            ),
            inline=False,
        )
        if ev.get("discord_event_id"):
            embed.add_field(name="📅 Discord Scheduled Event", value=f"ID: `{ev.get('discord_event_id')}` (Appears at top of server)", inline=False)

        embed.set_footer(text="CEO Event Controls • Vertex Operations")
        await interaction.followup.send(embed=embed, ephemeral=True)

    async def show_stop_confirmation(self, interaction: discord.Interaction):
        """Allows CEO to cleanly stop the active event."""
        await interaction.response.defer(ephemeral=True)
        res = await panel_api.get_active_2x_event()
        if not res.get("is_active") or not res.get("event"):
            return await interaction.followup.send(
                "ℹ️ **No 2X event is currently active.**",
                ephemeral=True,
            )

        ev = res["event"]

        class StopView(BaseSafeView):
            def __init__(self, cog: Event2X):
                super().__init__(timeout=60)
                self.cog = cog

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if not is_ceo_or_owner(i.user, i.guild):
                    return await self.deny_interaction(i, "❌ Restricted to CEO.")
                return True

            @discord.ui.button(label="🛑 Confirm Stop Event", style=discord.ButtonStyle.danger)
            async def btn_stop(self, i: discord.Interaction, btn: discord.ui.Button):
                prev_states = self.snapshot_disabled_states()
                self.disable_all()
                await i.response.defer()
                end_res = await panel_api.end_2x_event(reason="manual_stop")
                if not end_res.get("ok"):
                    self.restore_disabled_states(prev_states)
                    await i.edit_original_response(view=self)
                    await i.followup.send(f"❌ Failed to stop event: `{end_res.get('error', 'API error')}`", ephemeral=True)
                    return

                if i.guild:
                    await self.cog.handle_event_concluded(guild=i.guild, event=ev, reason="manual_stop")
                await i.edit_original_response(
                    content=f"✅ **Event '{ev.get('title')}' has been stopped successfully.**",
                    embed=None,
                    view=None,
                )
                self.stop()

            @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary)
            async def btn_cancel(self, i: discord.Interaction, btn: discord.ui.Button):
                await i.response.edit_message(content="Operation cancelled.", embed=None, view=None)
                self.stop()

        embed = discord.Embed(
            title="🛑 Stop 2X Event Confirmation",
            description=f"Are you sure you want to stop the active 2X event: **{ev.get('title')}**?\n\nThis will complete the Discord scheduled event and announce finale.",
            color=RED_EMBED,
        )
        sv = StopView(self)
        sv.message = await interaction.followup.send(embed=embed, view=sv, ephemeral=True, wait=True)

    async def start_interactive_setup(self, interaction: discord.Interaction):
        """Step 1: Ephemeral Selector to choose reward type."""
        class TypeSelectView(discord.ui.View):
            def __init__(self, cog: Event2X):
                super().__init__(timeout=180)
                self.cog = cog

            @discord.ui.button(label="👥 Invites Only", style=discord.ButtonStyle.primary, emoji="👥")
            async def btn_inv(self, i: discord.Interaction, btn: discord.ui.Button):
                await self.cog.open_setup_modal(i, reward_type="invites")

            @discord.ui.button(label="🚀 Boosts Only", style=discord.ButtonStyle.primary, emoji="⚡")
            async def btn_boost(self, i: discord.Interaction, btn: discord.ui.Button):
                await self.cog.open_setup_modal(i, reward_type="boosts")

            @discord.ui.button(label="🌟 Both (Invites & Boosts)", style=discord.ButtonStyle.success, emoji="🔥")
            async def btn_both(self, i: discord.Interaction, btn: discord.ui.Button):
                await self.cog.open_setup_modal(i, reward_type="both")

        embed = discord.Embed(
            title="⚡ CEO 2X Multiplier Event Setup // Step 1 of 3",
            description=(
                "Welcome, CEO. Please select which reward category will receive **2X doubled rewards** during this event:\n\n"
                "• **👥 Invites Only:** Double verified new joins up to your cap.\n"
                "• **🚀 Boosts Only:** Double server boosts up to your cap.\n"
                "• **🌟 Both (Invites & Boosts):** Double both invites and boosts!"
            ),
            color=PURPLE_EMBED,
        )
        embed.set_footer(text="Step 1: Select Type • Next: Set Custom Text, Goals & Cap")
        await interaction.response.send_message(embed=embed, view=TypeSelectView(self), ephemeral=True)

    async def open_setup_modal(self, interaction: discord.Interaction, reward_type: str):
        """Step 2: Modal pop-up for custom title, description, cap, and goals."""
        cog = self

        class EventSetupModal(discord.ui.Modal):
            def __init__(self):
                super().__init__(title="2X Event Configuration")

                self.inp_title = discord.ui.TextInput(
                    label="Event Title (Shows at Top of Server)",
                    placeholder="e.g. 🔥 Weekend 2X Multiplier Rush!",
                    default=f"🔥 {reward_type.capitalize()} 2X Multiplier Rush!",
                    max_length=100,
                    required=True,
                )
                self.add_item(self.inp_title)

                self.inp_description = discord.ui.TextInput(
                    label="Custom Description / Rules",
                    style=discord.TextStyle.paragraph,
                    placeholder="Describe event rewards, rules, and link to dashboard...",
                    default=(
                        f"All verified {reward_type} are DOUBLED! "
                        f"Earn rewards twice as fast on the dashboard at {config.PANEL_PUBLIC_URL}/earn until goals are reached!"
                    ),
                    max_length=800,
                    required=True,
                )
                self.add_item(self.inp_description)

                self.inp_cap = discord.ui.TextInput(
                    label="Per-User Doubled Cap (e.g. 10 invites)",
                    placeholder="Max doubled rewards per user (default: 10)",
                    default="10",
                    max_length=5,
                    required=True,
                )
                self.add_item(self.inp_cap)

                self.inp_goals = discord.ui.TextInput(
                    label="End Goals (Members, Boosts, Duration)",
                    placeholder="e.g. 7000 members, 30 boosts, 48h (or 3d)",
                    default="7000 members, 48h",
                    max_length=100,
                    required=False,
                )
                self.add_item(self.inp_goals)

                self.inp_announcement = discord.ui.TextInput(
                    label="Announcement Channel ID & Ping",
                    placeholder="#channel_id | none (or here / everyone)",
                    default="",
                    max_length=50,
                    required=False,
                )
                self.add_item(self.inp_announcement)

            async def on_submit(self, modal_i: discord.Interaction):
                await cog.show_launch_confirmation(
                    interaction=modal_i,
                    reward_type=reward_type,
                    title=self.inp_title.value.strip(),
                    description=self.inp_description.value.strip(),
                    cap_str=self.inp_cap.value.strip(),
                    goals_str=self.inp_goals.value.strip(),
                    announcement_str=self.inp_announcement.value.strip(),
                )

        await interaction.response.send_modal(EventSetupModal())

    async def show_launch_confirmation(
        self,
        interaction: discord.Interaction,
        reward_type: str,
        title: str,
        description: str,
        cap_str: str,
        goals_str: str,
        announcement_str: str,
    ):
        """Step 3: Preview summary and confirmation before launching."""
        try:
            bonus_cap = int(cap_str)
            if bonus_cap < 1:
                bonus_cap = 10
        except ValueError:
            bonus_cap = 10

        # Parse goals
        goal_members = None
        goal_boosts = None
        duration_hours = None

        if goals_str:
            m_match = re.search(r"\b(\d+)\s*(?:m|member|members)\b", goals_str, re.IGNORECASE)
            if m_match:
                goal_members = int(m_match.group(1))

            b_match = re.search(r"\b(\d+)\s*(?:b|boost|boosts)\b", goals_str, re.IGNORECASE)
            if b_match:
                goal_boosts = int(b_match.group(1))

            duration_hours = parse_duration_string(goals_str)

        # Parse announcement channel and ping
        announcement_channel_id = None
        ping_type = "none"
        if announcement_str:
            parts = [p.strip() for p in announcement_str.split("|")]
            ch_part = parts[0]
            ch_match = re.search(r"(\d{16,20})", ch_part)
            if ch_match:
                announcement_channel_id = ch_match.group(1)
            elif ch_part.lower() in ("here", "current") and interaction.channel:
                announcement_channel_id = str(interaction.channel.id)
            else:
                await interaction.response.send_message(
                    "❌ Invalid announcement channel. Provide a numeric channel ID (e.g. `123456789012345678 | everyone`), `here`, or leave blank.",
                    ephemeral=True,
                )
                return

            if len(parts) > 1:
                p_text = parts[1].lower()
                if "everyone" in p_text:
                    ping_type = "everyone"
                elif "here" in p_text:
                    ping_type = "here"

        guild = interaction.guild
        curr_members = guild.member_count if guild else 0
        curr_boosts = guild.premium_subscription_count if (guild and guild.premium_subscription_count is not None) else 0

        embed = discord.Embed(
            title="🚀 2X Event Ready to Launch // Confirmation",
            description="Please review the event configuration below before starting:",
            color=GOLD_EMBED,
        )
        embed.add_field(name="📌 Event Title", value=f"**{title}**", inline=False)
        embed.add_field(name="📝 Description", value=description, inline=False)
        embed.add_field(name="⚡ Reward Type", value=f"**{reward_type.upper()}**", inline=True)
        embed.add_field(name="🎯 Per-User 2X Cap", value=f"**{bonus_cap}** doubled invites/boosts", inline=True)

        goals_summary = []
        if goal_members:
            goals_summary.append(f"• Target Members: **{goal_members:,}** (Current: {curr_members:,})")
        if goal_boosts:
            goals_summary.append(f"• Target Boosts: **{goal_boosts}** (Current: {curr_boosts})")
        if duration_hours:
            goals_summary.append(f"• Duration: **{duration_hours} hours** (~{duration_hours // 24} days)")
        if not goals_summary:
            goals_summary.append("• Manual stop only (No auto-end target set)")

        embed.add_field(name="🏁 Completion Targets (First Hit Ends Event)", value="\n".join(goals_summary), inline=False)
        embed.add_field(
            name="📢 Server Broadcast & Top Calendar Event",
            value=(
                f"• Top Calendar Scheduled Event: **YES (Will appear at top of channel list)**\n"
                f"• Announcement Channel: {f'<#{announcement_channel_id}>' if announcement_channel_id else 'None'}\n"
                f"• Mention Ping: **@{ping_type}**"
            ),
            inline=False,
        )
        embed.set_footer(text="Click 'Launch 2X Event' below to start immediately!")

        cog = self

        class ConfirmLaunchView(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if not is_ceo_or_owner(i.user, i.guild):
                    return await self.deny_interaction(i, "❌ Restricted to CEO.")
                return True

            @discord.ui.button(label="🚀 Launch 2X Event", style=discord.ButtonStyle.success)
            async def btn_confirm(self, i: discord.Interaction, btn: discord.ui.Button):
                if not guild:
                    await i.response.send_message("❌ Must be executed inside a server.", ephemeral=True)
                    return

                self.disable_all()
                await i.response.edit_message(view=self)

                sc_event = None
                discord_event_id = None
                try:
                    start_dt = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=2)
                    end_dt = start_dt + datetime.timedelta(hours=duration_hours or 72)

                    sc_event = await guild.create_scheduled_event(
                        name=title[:100],
                        description=description[:1000],
                        start_time=start_dt,
                        end_time=end_dt,
                        entity_type=discord.EntityType.external,
                        privacy_level=discord.PrivacyLevel.guild_only,
                        location="Discord & Vertex Panel (/earn)",
                    )
                    discord_event_id = str(sc_event.id)
                except Exception as sc_err:
                    print(f"[event_2x] Failed to create Discord Scheduled Event: {sc_err}")

                payload = {
                    "title": title,
                    "description": description,
                    "reward_type": reward_type,
                    "bonus_cap_per_user": bonus_cap,
                    "goal_members": goal_members,
                    "goal_boosts": goal_boosts,
                    "duration_hours": duration_hours,
                    "initial_member_count": curr_members,
                    "initial_boost_count": curr_boosts,
                    "discord_event_id": discord_event_id,
                    "announcement_channel_id": announcement_channel_id,
                    "created_by_discord_id": str(i.user.id),
                }

                try:
                    res = await panel_api.start_2x_event(payload)
                    if not res.get("ok"):
                        raise RuntimeError(res.get("error", "Panel rejected 2X event creation"))
                except Exception as api_err:
                    # Clean up orphaned Discord Scheduled Event if panel registration failed
                    if sc_event is not None:
                        try:
                            await sc_event.delete()
                        except Exception:
                            pass
                    await i.followup.send(f"❌ Failed to start 2X event on panel: {api_err}", ephemeral=True)
                    return

                if announcement_channel_id:
                    try:
                        ch = guild.get_channel(int(announcement_channel_id)) or await guild.fetch_channel(int(announcement_channel_id))
                        if ch and isinstance(ch, discord.TextChannel):
                            ping_prefix = ""
                            allowed = discord.AllowedMentions.none()
                            if ping_type == "everyone":
                                ping_prefix = "@everyone\n"
                                allowed = discord.AllowedMentions(everyone=True)
                            elif ping_type == "here":
                                ping_prefix = "@here\n"
                                allowed = discord.AllowedMentions(everyone=True)

                            earn_url = f"{config.PANEL_PUBLIC_URL}/earn"
                            announce_embed = discord.Embed(
                                title=f"🔥 {title}",
                                description=(
                                    f"**{description}**\n\n"
                                    "✨ **How it Works:**\n"
                                    f"• Every new valid member you invite is **DOUBLED** (up to {bonus_cap} bonus invites)!\n"
                                    "• On every invite, you will receive a direct DM with your live progress!\n"
                                    "• Earned bonus invites & boosts count directly towards claiming BOLTs rewards on the dashboard!\n\n"
                                    f"👉 **Track & Claim Rewards:** **[{earn_url}]({earn_url})**"
                                ),
                                color=PURPLE_EMBED,
                            )
                            if goal_members or goal_boosts or duration_hours:
                                announce_embed.add_field(name="🎯 Event Completion Targets", value="\n".join(goals_summary), inline=False)
                            announce_embed.set_footer(text="Vertex Rewards • Powered by CEO")
                            await ch.send(content=ping_prefix or None, embed=announce_embed, allowed_mentions=allowed)
                    except Exception as ann_err:
                        print(f"[event_2x] Announcement send failed: {ann_err}")

                success_embed = discord.Embed(
                    title="✅ 2X Multiplier Event Launched Successfully!",
                    description=(
                        f"The **{title}** is now **LIVE** across Discord and the Vertex Panel!\n\n"
                        f"• **Discord Scheduled Event:** Created at top of server (`{discord_event_id or 'None'}`)\n"
                        "• **Panel Status:** Active & synced\n"
                        "• **Real-time DM Tracking:** Enabled"
                    ),
                    color=GREEN_EMBED,
                )
                await i.edit_original_response(embed=success_embed, view=None)
                self.stop()

            @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary)
            async def btn_cancel(self, i: discord.Interaction, btn: discord.ui.Button):
                await i.response.edit_message(content="Launch cancelled.", embed=None, view=None)
                self.stop()

        clv = ConfirmLaunchView()
        await interaction.response.send_message(embed=embed, view=clv, ephemeral=True)
        try:
            clv.message = await interaction.original_response()
        except Exception:
            pass


async def setup(bot: commands.Bot):
    await bot.add_cog(Event2X(bot))
