"""
booster_abuse.py — Vertex Bot — Booster Abuse Detection, 24h Freeze & Wipe Cog
================================================================================
Commands:
  • !list-ba   (Alias: vdb list-ba, /list-ba)   — List users who claimed VM & removed boost
  • !punish-ba <target> (Alias: vdb punish-ba, /punish-ba) — Wipe VM & revoke boost claims

Authorized:
  • CEO / Discord Guild Owner / Specific ID 1276619530310778891 / Roles matching CEO/Owner/Founder.
  • Normal staff/admins cannot run these commands.
"""
from __future__ import annotations

import re
import datetime
from typing import Optional, Union
import discord
from discord import app_commands
from discord.ext import commands, tasks

import panel_api

ACCENT  = 0x5865F2
SUCCESS = 0x57F287
WARNING = 0xFEE75C
DANGER  = 0xED4245

CEO_USER_IDS = {1276619530310778891}


def is_ceo_or_owner(user: Union[discord.Member, discord.User], guild: Optional[discord.Guild] = None) -> bool:
    """
    Check if user is the CEO, Server Owner, or possesses an executive Owner/CEO/Founder role.
    Strictly separates the CEO from normal staff administrators.
    """
    if user.id in CEO_USER_IDS:
        return True
    if guild and user.id == guild.owner_id:
        return True
    if isinstance(user, discord.Member):
        for role in getattr(user, "roles", []):
            role_name = getattr(role, "name", "").strip().lower()
            if any(title in role_name for title in ["ceo", "owner", "founder", "head admin"]):
                return True
    return False


def extract_target_id(target_str: str) -> Optional[str]:
    """Extract clean snowflake/numeric ID from user mention, username, or plain string."""
    cleaned = target_str.strip()
    match = re.search(r"(\d{16,20})", cleaned)
    if match:
        return match.group(1)
    if cleaned.isdigit():
        return cleaned
    return None


async def send_audit_log(bot: commands.Bot, embed: discord.Embed):
    """Sends audit embed to DISCORD_LOG_CHANNEL_ID if configured."""
    log_ch_id = __import__("os").getenv("DISCORD_LOG_CHANNEL_ID", "0").strip()
    if not log_ch_id or not log_ch_id.isdigit() or int(log_ch_id) == 0:
        return
    try:
        ch = bot.get_channel(int(log_ch_id))
        if not ch:
            ch = await bot.fetch_channel(int(log_ch_id))
        if ch and hasattr(ch, "send"):
            await ch.send(embed=embed)
    except Exception as e:
        print(f"[booster_abuse] send_audit_log failed: {e}")


def format_booster_abuse_embed(abusers: list) -> discord.Embed:
    """Format list of booster abusers into an interactive Discord embed."""
    total_abusers = len(abusers)
    frozen_count = sum(1 for a in abusers if a.get("is_frozen"))
    grace_count = total_abusers - frozen_count
    total_servers = sum(a.get("servers_count", 0) for a in abusers)

    embed = discord.Embed(
        title="🚀 Booster Abuse Detection // Active Audit",
        color=DANGER,
        description=(
            f"**{total_abusers}** booster abuse case(s) detected.\n"
            f"• **24h Grace Period Active:** `{grace_count}`\n"
            f"• **Frozen Instances:** `{frozen_count}` (Suspended & powered off)\n"
            f"• **Active Cloud VMs Affected:** `{total_servers}`\n\n"
            f"Users who claim boost rewards must maintain an active server boost. "
            f"VMs are frozen 24h after removal, and can be wiped with `!punish-ba`."
        ),
    )

    for idx, a in enumerate(abusers[:12], start=1):
        disc_id = a.get("discord_id")
        user_mention = f"<@{disc_id}>" if disc_id else f"`{a.get('name')}`"

        status = a.get("status", "notice_sent")
        hours_left = a.get("hours_remaining", 0)
        if a.get("is_frozen"):
            status_badge = "🔒 **FROZEN (Grace Window Expired)**"
        elif hours_left > 0:
            status_badge = f"⏳ **Grace Period Active:** `{hours_left:g}h remaining`"
        else:
            status_badge = "⚠️ **Grace Expired — Pending Automatic Freeze**"

        servers = a.get("servers", [])
        srv_lines = []
        for s in servers[:3]:
            vmid = s.get("vmid") or s.get("id")
            s_stat = s.get("status", "active")
            srv_lines.append(f"• `{s.get('name')}` (VMID `#{vmid}`, Node: `{s.get('node_name')}`, IP: `{s.get('ip')}`, Status: `{s_stat}`)")
        if len(servers) > 3:
            srv_lines.append(f"• *+{len(servers) - 3} more server(s)*")

        srv_str = "\n".join(srv_lines) if srv_lines else "• No active servers found."

        embed.add_field(
            name=f"#{idx} {a.get('name', 'User')} ({user_mention} • ID #{a.get('user_id')})",
            value=(
                f"• **Status:** {status_badge}\n"
                f"• **Balance:** `{a.get('credits', 0):,.2f} BOLTs`\n"
                f"• **VMs:**\n{srv_str}\n"
                f"• **Quick Action:** `!punish-ba {disc_id or a.get('user_id')}`"
            ),
            inline=False,
        )

    if total_abusers > 12:
        embed.set_footer(text=f"Showing top 12 of {total_abusers} flagged accounts. Use !punish-ba <target> to wipe.")
    else:
        embed.set_footer(text="CEO Operations • Use buttons below or !punish-ba <@user/ID> to wipe instances.")

    return embed


class PunishConfirmModal(discord.ui.Modal, title="Confirm VM Wipe & Punishment"):
    target_input = discord.ui.TextInput(
        label="Confirm Target (Discord ID or Username)",
        placeholder="Type target ID or username to confirm permanent wipe...",
        required=True,
    )

    def __init__(self, abuser: dict, admin: discord.Member | discord.User, bot: commands.Bot):
        super().__init__()
        self.abuser = abuser
        self.admin = admin
        self.bot = bot

    async def on_submit(self, interaction: discord.Interaction):
        await interaction.response.defer(ephemeral=True)

        res = await panel_api.punish_booster_abuse(
            admin_discord_id=str(self.admin.id),
            discord_id=self.abuser.get("discord_id"),
            user_id=self.abuser.get("user_id"),
        )

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Failed to wipe VM: `{err}`", ephemeral=True)

        wiped_count = res.get("servers_wiped", 0)
        revoked_bolts = res.get("revoked_bolts", 0)
        new_balance = res.get("new_balance", 0)

        embed = discord.Embed(
            title="💥 Booster Abuse Remediation Complete",
            color=SUCCESS,
            description=(
                f"Successfully wiped instances and revoked claims for **{self.abuser.get('name')}** "
                f"(<@{self.abuser.get('discord_id')}>):\n\n"
                f"• **VMs Permanently Wiped:** `{wiped_count}` (Purged from Proxmox VE & DB)\n"
                f"• **Boost Rewards Revoked:** `-{revoked_bolts:,.2f} BOLTs`\n"
                f"• **Updated Balance:** `{new_balance:,.2f} BOLTs`\n"
                f"• **Executed by CEO:** {self.admin.mention}"
            ),
        )
        await interaction.followup.send(embed=embed, ephemeral=True)

        # Notify user via DM
        disc_id = self.abuser.get("discord_id")
        if disc_id:
            try:
                user_obj = await self.bot.fetch_user(int(disc_id))
                if user_obj:
                    dm_embed = discord.Embed(
                        title="⚠️ Vertex Host // Cloud Instance Terminated",
                        color=DANGER,
                        description=(
                            "Your cloud VM instances have been permanently wiped and your boost rewards revoked.\n\n"
                            "**Reason:** Discord Server Boost was removed after claiming a VM reward, and the "
                            "24-hour grace window expired without reinstatement.\n\n"
                            "If you believe this was an error, please contact server administration."
                        ),
                    )
                    await user_obj.send(embed=dm_embed)
            except Exception as e:
                print(f"[booster_abuse] Could not send DM to {disc_id}: {e}")

        # Post audit log
        await send_audit_log(self.bot, embed)


class BoosterAbuseSelect(discord.ui.Select):
    def __init__(self, abusers: list, admin: discord.Member | discord.User, bot: commands.Bot):
        self.abusers_map = {str(a.get("user_id")): a for a in abusers}
        self.admin = admin
        self.bot = bot

        options = []
        for a in abusers[:25]:
            disc_tag = f"@{a.get('discord_username') or a.get('discord_id')}"
            srv_count = a.get("servers_count", 0)
            status_text = "FROZEN" if a.get("is_frozen") else f"{a.get('hours_remaining', 0):g}h left"
            label = f"{a.get('name')} ({disc_tag})"[:100]
            desc = f"VMs: {srv_count} | Status: {status_text} | ID #{a.get('user_id')}"[:100]
            options.append(discord.SelectOption(
                label=label,
                value=str(a.get("user_id")),
                description=desc,
                emoji="💥",
            ))

        super().__init__(
            placeholder="Select a booster abuser to wipe VM instances...",
            min_values=1,
            max_values=1,
            options=options,
        )

    async def callback(self, interaction: discord.Interaction):
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied. Restricted to CEO/Owner.", ephemeral=True)

        selected_id = self.values[0]
        abuser = self.abusers_map.get(selected_id)
        if not abuser:
            return await interaction.response.send_message("Abuser record not found.", ephemeral=True)

        modal = PunishConfirmModal(abuser=abuser, admin=interaction.user, bot=self.bot)
        await interaction.response.send_modal(modal)


class PunishAllConfirmModal(discord.ui.Modal, title="Confirm Mass VM Wipe"):
    confirm_input = discord.ui.TextInput(
        label="Type 'PUNISH ALL' to confirm permanent wipe",
        placeholder="PUNISH ALL",
        required=True,
    )

    def __init__(self, admin: discord.Member | discord.User, bot: commands.Bot, count: int):
        super().__init__()
        self.admin = admin
        self.bot = bot
        self.count = count

    async def on_submit(self, interaction: discord.Interaction):
        if self.confirm_input.value.strip().upper() not in ["PUNISH ALL", "CONFIRM", "YES"]:
            return await interaction.response.send_message("❌ Mass wipe cancelled: confirmation text did not match.", ephemeral=True)

        await interaction.response.defer(ephemeral=True)

        res = await panel_api.punish_booster_abuse(
            admin_discord_id=str(self.admin.id),
            punish_all=True,
        )

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Mass punishment failed: `{err}`", ephemeral=True)

        users_punished = res.get("total_users_punished", 0)
        servers_wiped = res.get("total_servers_wiped", 0)
        bolts_revoked = res.get("total_bolts_revoked", 0)
        users = res.get("users", [])

        if users_punished == 0:
            return await interaction.followup.send("ℹ️ No active booster abusers found to punish.", ephemeral=True)

        for u in users:
            disc_id = u.get("discord_id")
            if disc_id:
                try:
                    user_obj = await self.bot.fetch_user(int(disc_id))
                    if user_obj:
                        dm_embed = discord.Embed(
                            title="⚠️ Vertex Host // Cloud Instance Terminated",
                            color=DANGER,
                            description=(
                                "Your cloud VM instances have been permanently wiped and your boost rewards revoked.\n\n"
                                "**Reason:** Discord Server Boost was removed after claiming a VM reward, and the "
                                "24-hour grace window expired without reinstatement.\n\n"
                                "If you believe this was an error, please contact server administration."
                            ),
                        )
                        await user_obj.send(embed=dm_embed)
                except Exception:
                    pass

        embed = discord.Embed(
            title="💥 Mass Booster Abuse Remediation Complete",
            color=SUCCESS,
            description=(
                f"Successfully remediated all active booster abusers:\n\n"
                f"• **Accounts Remediated:** `{users_punished}`\n"
                f"• **VMs Permanently Wiped:** `{servers_wiped}` (Purged from Proxmox VE & DB)\n"
                f"• **Total Rewards Revoked:** `-{bolts_revoked:,.2f} BOLTs`\n"
                f"• **Executed by CEO:** {self.admin.mention}"
            ),
        )
        await interaction.followup.send(embed=embed, ephemeral=True)
        await send_audit_log(self.bot, embed)


class BoosterAbuseView(discord.ui.View):
    def __init__(self, abusers: list, admin: discord.Member | discord.User, bot: commands.Bot):
        super().__init__(timeout=300)
        self.abusers = abusers
        self.admin = admin
        self.bot = bot

        if abusers:
            self.add_item(BoosterAbuseSelect(abusers=abusers, admin=admin, bot=bot))

    @discord.ui.button(label="💥 Punish All Abusers", style=discord.ButtonStyle.danger, emoji="⚠️", row=1)
    async def btn_punish_all(self, interaction: discord.Interaction, button: discord.ui.Button):
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied. Restricted to CEO/Owner.", ephemeral=True)

        if not self.abusers:
            return await interaction.response.send_message("No booster abusers found to punish.", ephemeral=True)

        modal = PunishAllConfirmModal(admin=interaction.user, bot=self.bot, count=len(self.abusers))
        await interaction.response.send_modal(modal)


class BoosterAbuseCog(commands.Cog):
    """
    CEO management cog for detecting booster abuse, enforcing 24h grace freezing,
    and executing permanent hypervisor wipes via !list-ba and !punish-ba.
    """

    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self._notified_removal_users: set[str] = set()

    async def cog_load(self):
        self.booster_audit_task.start()
        print("[booster_abuse] Cog loaded and audit loop started.")

    async def cog_unload(self):
        self.booster_audit_task.cancel()

    # ── Background Task: Automated Guild Sync & 24h Freeze Loop ──────────────

    @tasks.loop(minutes=5)
    async def booster_audit_task(self):
        """
        Background worker (runs every 5 minutes):
        1. Queries panel for expired 24h grace trackers and auto-freezes (suspends) VMs.
        2. Compares guild premium subscribers with panel claimants to catch offline unboosts.
        3. Sends warning DMs when an unboost is first detected.
        """
        try:
            # Step 1: Execute auto-freeze for expired 24-hour grace periods
            freeze_res = await panel_api.freeze_expired_boosters()
            if freeze_res.get("ok") and freeze_res.get("frozen_count", 0) > 0:
                frozen_users = freeze_res.get("frozen_users", [])
                for fu in frozen_users:
                    disc_id = fu.get("discord_id")
                    name = fu.get("name")
                    srv_count = fu.get("servers_frozen", 0)

                    # Send notification DM
                    if disc_id:
                        try:
                            user_obj = await self.bot.fetch_user(int(disc_id))
                            if user_obj:
                                freeze_dm = discord.Embed(
                                    title="🔒 Vertex Host // Cloud Server Suspended (Frozen)",
                                    color=WARNING,
                                    description=(
                                        f"Hello **{name}**,\n\n"
                                        "Your cloud VPS instances have been **automatically frozen (suspended & powered off)**.\n\n"
                                        "**Reason:** You claimed a Discord boost reward, but your server boost was removed "
                                        "over 24 hours ago without being reinstated.\n\n"
                                        "• **How to restore:** Boost the Discord server again. The system will automatically "
                                        "unsuspend your VM, or you can contact the CEO/Administration.\n"
                                        "• **Warning:** Unresolved instances are subject to permanent deletion (`!punish-ba`)."
                                    ),
                                )
                                await user_obj.send(embed=freeze_dm)
                        except Exception as e:
                            print(f"[booster_abuse] DM delivery failed for frozen user {disc_id}: {e}")

                    # Log to audit channel
                    log_embed = discord.Embed(
                        title="🔒 Auto-Freeze Executed // 24h Grace Expired",
                        color=WARNING,
                        description=(
                            f"**User:** <@{disc_id}> (`{name}`)\n"
                            f"• **Servers Frozen:** `{srv_count}`\n"
                            f"• **Action:** Hypervisor VM power killed and status set to suspended.\n"
                            f"• **Policy:** 24 hours elapsed since boost removal without reinstatement."
                        ),
                    )
                    await send_audit_log(self.bot, log_embed)

            # Step 2: Sync active guild boosters across all connected guilds
            for guild in self.bot.guilds:
                if not guild:
                    continue
                # guild.premium_subscribers contains all active boosters
                active_booster_ids = {str(m.id) for m in guild.premium_subscribers}

                # Audit against panel abusers list to catch any active unboosts
                abuse_data = await panel_api.get_booster_abuse_list()
                if abuse_data.get("ok"):
                    abusers = abuse_data.get("abusers", [])
                    for a in abusers:
                        disc_id = str(a.get("discord_id") or "")
                        if not disc_id:
                            continue

                        # If user is in guild.premium_subscribers, restore them immediately
                        if disc_id in active_booster_ids:
                            await panel_api.update_booster_status(disc_id, is_boosting=True)
                            self._notified_removal_users.discard(disc_id)
                            continue

                        # If unboost is active and we haven't sent the initial 24h warning DM yet
                        if disc_id not in self._notified_removal_users and not a.get("is_frozen"):
                            self._notified_removal_users.add(disc_id)
                            hours_left = a.get("hours_remaining", 24)
                            try:
                                u_obj = await self.bot.fetch_user(int(disc_id))
                                if u_obj:
                                    warn_dm = discord.Embed(
                                        title="⚠️ Vertex Host // Boost Removal Notice",
                                        color=DANGER,
                                        description=(
                                            f"Hello **{a.get('name')}**,\n\n"
                                            "We detected that your Discord Server Boost was removed from our server.\n\n"
                                            f"Because you claimed a VM reward using your booster status, you have a **24-hour grace period** "
                                            f"(approximately `{hours_left:g}h remaining`) to reinstate your server boost.\n\n"
                                            "• If you re-boost within 24 hours, your VM remains fully active.\n"
                                            "• If 24 hours expire without a boost, your VM will be **frozen (suspended)** and "
                                            "queued for administrative wipe (`!punish-ba`)."
                                        ),
                                    )
                                    warn_dm.set_footer(text="Automated Vertex Security Guard • Single-account binding")
                                    await u_obj.send(embed=warn_dm)
                            except Exception as e:
                                # Fallback: post warning alert to audit log channel
                                fb_embed = discord.Embed(
                                    title="⚠️ Booster Notice Delivery Fallback",
                                    color=WARNING,
                                    description=(
                                        f"Could not DM user <@{disc_id}> (`{a.get('name')}`): `{e}`\n"
                                        f"Boost removal was flagged. Grace countdown active: `{hours_left:g}h remaining`."
                                    ),
                                )
                                await send_audit_log(self.bot, fb_embed)

        except Exception as e:
            print(f"[booster_abuse] booster_audit_task iteration error: {e}")

    @booster_audit_task.before_loop
    async def before_booster_audit_task(self):
        await self.bot.wait_until_ready()

    # ── Command: !list-ba (CEO list booster abuse) ────────────────────────────

    @commands.command(name="list-ba", aliases=["listba"])
    async def list_ba_cmd(self, ctx: commands.Context):
        """
        CEO command to list all booster abuse cases (users who claimed VM and unboosted).
        Invocation: !list-ba or vdb list-ba
        """
        if not is_ceo_or_owner(ctx.author, ctx.guild):
            return await ctx.send("❌ Access Denied. This command is strictly restricted to the CEO / Server Owner.", delete_after=10)

        res = await panel_api.get_booster_abuse_list()
        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await ctx.send(f"❌ Failed to fetch booster abuse list: `{err}`")

        abusers = res.get("abusers", [])
        if not abusers:
            clean_embed = discord.Embed(
                title="✅ No Booster Abuse Detected",
                description=(
                    "All users who claimed server boost rewards are actively boosting,\n"
                    "or have no active cloud VM instances on the platform."
                ),
                color=SUCCESS,
            )
            return await ctx.send(embed=clean_embed)

        embed = format_booster_abuse_embed(abusers)
        view = BoosterAbuseView(abusers=abusers, admin=ctx.author, bot=self.bot)
        await ctx.send(embed=embed, view=view)

    @app_commands.command(
        name="list-ba",
        description="CEO: List users who claimed a VM via boosting and removed their boost",
    )
    async def list_ba_slash(self, interaction: discord.Interaction):
        """Slash command alias for !list-ba."""
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied. Strictly restricted to CEO / Server Owner.", ephemeral=True)

        await interaction.response.defer(ephemeral=True)
        res = await panel_api.get_booster_abuse_list()
        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Failed to fetch booster abuse list: `{err}`", ephemeral=True)

        abusers = res.get("abusers", [])
        if not abusers:
            clean_embed = discord.Embed(
                title="✅ No Booster Abuse Detected",
                description=(
                    "All users who claimed server boost rewards are actively boosting,\n"
                    "or have no active cloud VM instances on the platform."
                ),
                color=SUCCESS,
            )
            return await interaction.followup.send(embed=clean_embed, ephemeral=True)

        embed = format_booster_abuse_embed(abusers)
        view = BoosterAbuseView(abusers=abusers, admin=interaction.user, bot=self.bot)
        await interaction.followup.send(embed=embed, view=view, ephemeral=True)

    # ── Command: !punish-ba <target> (CEO wipe VM & revoke claim) ─────────────

    @commands.command(name="punish-ba", aliases=["punishba"])
    async def punish_ba_cmd(self, ctx: commands.Context, *, target: Optional[str] = None):
        """
        CEO command to punish a booster abuser: wipes VM from Proxmox & DB and revokes boost claims.
        Invocation: !punish-ba @user or !punish-ba <discord_id|user_id>
        """
        if not is_ceo_or_owner(ctx.author, ctx.guild):
            return await ctx.send("❌ Access Denied. This command is strictly restricted to the CEO / Server Owner.", delete_after=10)

        if not target:
            return await ctx.send("❌ Please specify the target abuser: `!punish-ba @user`, `!punish-ba <discord_id>`, or `!punish-ba all`")

        # ── Branch A: Mass wipe of all active booster abusers ────────────
        if target.strip().lower() in ["all", "everyone", "*"]:
            async with ctx.typing():
                res = await panel_api.punish_booster_abuse(
                    admin_discord_id=str(ctx.author.id),
                    punish_all=True,
                )

                if not res.get("ok"):
                    err = res.get("error") or "Unknown error contacting panel."
                    return await ctx.send(f"❌ Mass punishment failed: `{err}`")

                users_punished = res.get("total_users_punished", 0)
                servers_wiped = res.get("total_servers_wiped", 0)
                bolts_revoked = res.get("total_bolts_revoked", 0)
                users = res.get("users", [])

                if users_punished == 0:
                    return await ctx.send("ℹ️ No active booster abusers found to punish.")

                embed = discord.Embed(
                    title="💥 Mass Booster Abuse Remediation Complete",
                    color=SUCCESS,
                    description=(
                        f"Successfully remediated all active booster abusers:\n\n"
                        f"• **Accounts Remediated:** `{users_punished}`\n"
                        f"• **VMs Permanently Wiped:** `{servers_wiped}` (Purged from Proxmox VE & DB)\n"
                        f"• **Total Rewards Revoked:** `-{bolts_revoked:,.2f} BOLTs`\n"
                        f"• **Executed by CEO:** {ctx.author.mention}"
                    ),
                )
                await ctx.send(embed=embed)

                for u in users:
                    disc_id = u.get("discord_id")
                    if disc_id:
                        try:
                            user_obj = await self.bot.fetch_user(int(disc_id))
                            if user_obj:
                                dm_embed = discord.Embed(
                                    title="⚠️ Vertex Host // Cloud Instance Terminated",
                                    color=DANGER,
                                    description=(
                                        "Your cloud VM instances have been permanently wiped and your boost rewards revoked.\n\n"
                                        "**Reason:** Discord Server Boost was removed after claiming a VM reward, and the "
                                        "24-hour grace window expired without reinstatement.\n\n"
                                        "If you believe this was an error, please contact server administration."
                                    ),
                                )
                                await user_obj.send(embed=dm_embed)
                        except Exception:
                            pass

                await send_audit_log(self.bot, embed)
                return

        # ── Branch B: Targeted user punishment ───────────────────────────
        target_id = extract_target_id(target)
        if not target_id:
            return await ctx.send(f"❌ Could not resolve Discord ID or User ID from `{target}`. Use `!punish-ba @user` or `!punish-ba all`.")

        async with ctx.typing():
            res = await panel_api.punish_booster_abuse(
                admin_discord_id=str(ctx.author.id),
                discord_id=target_id,
            )

            # If not found by discord_id, try user_id if numeric
            if not res.get("ok") and target_id.isdigit() and len(target_id) < 10:
                res = await panel_api.punish_booster_abuse(
                    admin_discord_id=str(ctx.author.id),
                    user_id=int(target_id),
                )

            if not res.get("ok"):
                err = res.get("error") or "Unknown error contacting panel."
                return await ctx.send(f"❌ Punishment failed: `{err}`")

            wiped_count = res.get("servers_wiped", 0)
            revoked_bolts = res.get("revoked_bolts", 0)
            new_balance = res.get("new_balance", 0)
            user_name = res.get("name", "User")
            disc_id = res.get("discord_id")

            embed = discord.Embed(
                title="💥 Booster Abuse Remediation Complete",
                color=SUCCESS,
                description=(
                    f"Successfully executed wipe on **{user_name}** (<@{disc_id}>):\n\n"
                    f"• **VMs Permanently Wiped:** `{wiped_count}` (Purged from Proxmox VE & Panel DB)\n"
                    f"• **Boost Reward Revoked:** `-{revoked_bolts:,.2f} BOLTs`\n"
                    f"• **Updated Balance:** `{new_balance:,.2f} BOLTs`\n"
                    f"• **Executed by CEO:** {ctx.author.mention}"
                ),
            )
            await ctx.send(embed=embed)

            # Attempt DM to user
            if disc_id:
                try:
                    user_obj = await self.bot.fetch_user(int(disc_id))
                    if user_obj:
                        dm_embed = discord.Embed(
                            title="⚠️ Vertex Host // Cloud Instance Terminated",
                            color=DANGER,
                            description=(
                                "Your cloud VM instances have been permanently wiped and your boost rewards revoked.\n\n"
                                "**Reason:** Discord Server Boost was removed after claiming a VM reward, and the "
                                "24-hour grace window expired without reinstatement.\n\n"
                                "If you believe this was an error, please contact server administration."
                            ),
                        )
                        await user_obj.send(embed=dm_embed)
                except Exception as e:
                    print(f"[booster_abuse] Could not send DM to {disc_id}: {e}")

            # Send audit certificate
            await send_audit_log(self.bot, embed)

    @app_commands.command(
        name="punish-ba",
        description="CEO: Wipe VM and revoke rewards for a booster abuser, or all abusers",
    )
    @app_commands.describe(
        target="Target Discord member to punish (leave empty if punishing all)",
        all_abusers="Set to True to punish and wipe ALL active booster abusers",
    )
    async def punish_ba_slash(
        self,
        interaction: discord.Interaction,
        target: Optional[discord.User] = None,
        all_abusers: bool = False,
    ):
        """Slash command alias for !punish-ba."""
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied. Strictly restricted to CEO / Server Owner.", ephemeral=True)

        if not target and not all_abusers:
            return await interaction.response.send_message("❌ Please specify either a target user or set `all_abusers: True`.", ephemeral=True)

        await interaction.response.defer(ephemeral=True)

        if all_abusers:
            res = await panel_api.punish_booster_abuse(
                admin_discord_id=str(interaction.user.id),
                punish_all=True,
            )

            if not res.get("ok"):
                err = res.get("error") or "Unknown error contacting panel."
                return await interaction.followup.send(f"❌ Mass punishment failed: `{err}`", ephemeral=True)

            users_punished = res.get("total_users_punished", 0)
            servers_wiped = res.get("total_servers_wiped", 0)
            bolts_revoked = res.get("total_bolts_revoked", 0)
            users = res.get("users", [])

            if users_punished == 0:
                return await interaction.followup.send("ℹ️ No active booster abusers found to punish.", ephemeral=True)

            for u in users:
                disc_id = u.get("discord_id")
                if disc_id:
                    try:
                        user_obj = await self.bot.fetch_user(int(disc_id))
                        if user_obj:
                            dm_embed = discord.Embed(
                                title="⚠️ Vertex Host // Cloud Instance Terminated",
                                color=DANGER,
                                description=(
                                    "Your cloud VM instances have been permanently wiped and your boost rewards revoked.\n\n"
                                    "**Reason:** Discord Server Boost was removed after claiming a VM reward, and the "
                                    "24-hour grace window expired without reinstatement.\n\n"
                                    "If you believe this was an error, please contact server administration."
                                ),
                            )
                            await user_obj.send(embed=dm_embed)
                    except Exception:
                        pass

            embed = discord.Embed(
                title="💥 Mass Booster Abuse Remediation Complete",
                color=SUCCESS,
                description=(
                    f"Successfully remediated all active booster abusers:\n\n"
                    f"• **Accounts Remediated:** `{users_punished}`\n"
                    f"• **VMs Permanently Wiped:** `{servers_wiped}` (Purged from Proxmox VE & DB)\n"
                    f"• **Total Rewards Revoked:** `-{bolts_revoked:,.2f} BOLTs`\n"
                    f"• **Executed by CEO:** {interaction.user.mention}"
                ),
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            await send_audit_log(self.bot, embed)
            return

        res = await panel_api.punish_booster_abuse(
            admin_discord_id=str(interaction.user.id),
            discord_id=str(target.id),
        )

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Punishment failed: `{err}`", ephemeral=True)

        wiped_count = res.get("servers_wiped", 0)
        revoked_bolts = res.get("revoked_bolts", 0)
        new_balance = res.get("new_balance", 0)

        embed = discord.Embed(
            title="💥 Booster Abuse Remediation Complete",
            color=SUCCESS,
            description=(
                f"Successfully executed wipe on {target.mention} (`{target.name}`):\n\n"
                f"• **VMs Permanently Wiped:** `{wiped_count}` (Purged from Proxmox VE & Panel DB)\n"
                f"• **Boost Reward Revoked:** `-{revoked_bolts:,.2f} BOLTs`\n"
                f"• **Updated Balance:** `{new_balance:,.2f} BOLTs`\n"
                f"• **Executed by CEO:** {interaction.user.mention}"
            ),
        )
        await interaction.followup.send(embed=embed, ephemeral=True)

        # DM to target
        try:
            dm_embed = discord.Embed(
                title="⚠️ Vertex Host // Cloud Instance Terminated",
                color=DANGER,
                description=(
                    "Your cloud VM instances have been permanently wiped and your boost rewards revoked.\n\n"
                    "**Reason:** Discord Server Boost was removed after claiming a VM reward, and the "
                    "24-hour grace window expired without reinstatement.\n\n"
                    "If you believe this was an error, please contact server administration."
                ),
            )
            await target.send(embed=dm_embed)
        except Exception as e:
            print(f"[booster_abuse] Could not send DM to {target.id}: {e}")

        await send_audit_log(self.bot, embed)


async def setup(bot: commands.Bot):
    await bot.add_cog(BoosterAbuseCog(bot))
