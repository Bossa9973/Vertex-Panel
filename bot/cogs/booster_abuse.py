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

import asyncio
import json
import os
import re
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands, tasks

import config
import panel_api
from security_alerts import (
    dm_owner_security_alert,
    is_admin_or_staff,
    is_ceo_or_server_owner,
)
from utils.permissions import log_to_channel
from utils.views import BaseSafeModal, BaseSafeView

ACCENT = 0x5865F2
PRIMARY = ACCENT
SUCCESS = 0x57F287
WARNING = 0xFEE75C
DANGER = 0xED4245

NOTIFIED_FILE = str(config.DATA_DIR / "booster_notified.json")


def is_ceo_or_owner(user: Union[discord.Member, discord.User], guild: Optional[discord.Guild] = None) -> bool:
    """Check if user is the CEO or Server Owner."""
    return is_ceo_or_server_owner(user, guild)


def _is_member_active_booster(member: discord.Member, guild: discord.Guild) -> bool:
    """Verify active booster status using official Discord flags/roles only (never spoofable role names)."""
    if member.premium_since is not None:
        return True
    booster_role = guild.premium_subscriber_role
    if booster_role and booster_role in member.roles:
        return True
    return any(getattr(r, "is_premium_subscriber", lambda: False)() for r in member.roles)


async def _check_user_active_booster(
    bot: commands.Bot,
    discord_id_str: str,
) -> tuple[bool, Optional[discord.Member], bool]:
    """
    Returns (is_boosting, member_or_None, had_transient_api_error).
    If a transient Discord API error occurs (e.g. 429/500), fails safe so active
    boosters are not falsely treated as unboosted.
    """
    if not discord_id_str or not discord_id_str.isdigit():
        return False, None, False
    uid = int(discord_id_str)
    had_error = False
    for guild in bot.guilds:
        try:
            m = guild.get_member(uid)
            if not m:
                m = await guild.fetch_member(uid)
            if m and _is_member_active_booster(m, guild):
                return True, m, False
        except discord.NotFound:
            continue
        except discord.Forbidden:
            had_error = True
        except Exception as e:
            print(f"[booster_abuse] fetch_member transient error for {discord_id_str} in {guild.id}: {e}")
            had_error = True
    return False, None, had_error


def _load_notified_users() -> set[str]:
    try:
        if os.path.exists(NOTIFIED_FILE):
            with open(NOTIFIED_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list):
                return {str(x) for x in data if str(x).isdigit()}
    except Exception as e:
        print(f"[booster_abuse] Failed loading {NOTIFIED_FILE}: {e}")
    return set()


def _save_notified_users(users: set[str]) -> None:
    try:
        os.makedirs(os.path.dirname(NOTIFIED_FILE), exist_ok=True)
        tmp = f"{NOTIFIED_FILE}.tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(sorted(users), f)
        os.replace(tmp, NOTIFIED_FILE)
    except Exception as e:
        print(f"[booster_abuse] Failed saving {NOTIFIED_FILE}: {e}")


def extract_target_id(target_str: str) -> Optional[str]:
    """Extract clean snowflake/numeric ID from user mention or numeric ID string."""
    cleaned = target_str.strip()
    match = re.search(r"(\d{16,20})", cleaned)
    if match:
        return match.group(1)
    if cleaned.isdigit():
        return cleaned
    return None


async def send_audit_log(bot: commands.Bot, embed: discord.Embed) -> None:
    """Sends audit embed to configured log channel."""
    await log_to_channel(bot, embed)


async def _send_dm_safe(bot: commands.Bot, discord_id: Union[str, int], embed: discord.Embed) -> bool:
    sid = str(discord_id or "").strip()
    if not sid.isdigit():
        return False
    uid = int(sid)
    try:
        user_obj = bot.get_user(uid) or await bot.fetch_user(uid)
        if user_obj:
            await user_obj.send(embed=embed)
            return True
    except discord.Forbidden:
        return False
    except discord.HTTPException as e:
        if e.status == 429:
            retry_sec = getattr(e, "retry_after", None) or 5.0
            await asyncio.sleep(float(retry_sec))
            try:
                user_obj = bot.get_user(uid) or await bot.fetch_user(uid)
                if user_obj:
                    await user_obj.send(embed=embed)
                    return True
            except Exception:
                return False
    except Exception as e:
        print(f"[booster_abuse] Could not send DM to {sid}: {e}")
    return False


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


class PunishConfirmModal(BaseSafeModal, title="Confirm VM Wipe & Punishment"):
    target_input = discord.ui.TextInput(
        label="Confirm Target (Discord ID, User ID, or Name)",
        placeholder="Type target ID or username to confirm permanent wipe...",
        required=True,
    )

    def __init__(self, abuser: dict, admin: discord.Member | discord.User, bot: commands.Bot):
        super().__init__()
        self.abuser = abuser
        self.admin = admin
        self.bot = bot

    async def on_submit(self, interaction: discord.Interaction):
        entered = self.target_input.value.strip().lower()
        valid_matches = {
            str(v).strip().lower()
            for v in (
                self.abuser.get("discord_id"),
                self.abuser.get("user_id"),
                self.abuser.get("discord_username"),
                self.abuser.get("name"),
            )
            if v is not None and str(v).strip()
        }
        if entered not in valid_matches:
            await interaction.response.send_message(
                "❌ Confirmation mismatch: entered value does not match the target's Discord ID, panel ID, or username.",
                ephemeral=True,
            )
            return

        await interaction.response.defer(ephemeral=True)

        disc_id_check = str(self.abuser.get("discord_id") or "").strip()
        is_boosting, _, had_err = await _check_user_active_booster(self.bot, disc_id_check)
        if is_boosting:
            await interaction.followup.send(
                f"❌ **Action Blocked**: <@{disc_id_check}> is currently an **active Discord Server Booster**! Active boosters have permanent immunity from deletion.",
                ephemeral=True,
            )
            return
        if had_err:
            await interaction.followup.send(
                f"⚠️ Could not verify live Discord boost status for <@{disc_id_check}> due to a temporary Discord API error. Please retry.",
                ephemeral=True,
            )
            return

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

        disc_id = self.abuser.get("discord_id")
        if disc_id:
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
            await _send_dm_safe(self.bot, disc_id, dm_embed)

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


class PunishAllConfirmModal(BaseSafeModal, title="Confirm Mass VM Wipe"):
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
        if self.confirm_input.value.strip().upper() != "PUNISH ALL":
            return await interaction.response.send_message("❌ Mass wipe cancelled: please type `PUNISH ALL` exactly.", ephemeral=True)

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
                await _send_dm_safe(self.bot, disc_id, dm_embed)
                await asyncio.sleep(0.25)

        embed = discord.Embed(
            title="💥 Mass Booster Abuse Remediation Complete",
            color=SUCCESS,
            description=(
                "Successfully remediated all active booster abusers:\n\n"
                f"• **Accounts Remediated:** `{users_punished}`\n"
                f"• **VMs Permanently Wiped:** `{servers_wiped}` (Purged from Proxmox VE & DB)\n"
                f"• **Total Rewards Revoked:** `-{bolts_revoked:,.2f} BOLTs`\n"
                f"• **Executed by CEO:** {self.admin.mention}"
            ),
        )
        await interaction.followup.send(embed=embed, ephemeral=True)
        await send_audit_log(self.bot, embed)


class BoosterAbuseView(BaseSafeView):
    def __init__(self, abusers: list, admin: discord.Member | discord.User, bot: commands.Bot):
        super().__init__(timeout=300)
        self.abusers = abusers
        self.admin = admin
        self.bot = bot

        if abusers:
            self.add_item(BoosterAbuseSelect(abusers=abusers, admin=admin, bot=bot))

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await self.deny_interaction(interaction, "❌ Access Denied. Restricted to CEO/Owner.")
        return True

    @discord.ui.button(label="💥 Punish All Abusers", style=discord.ButtonStyle.danger, emoji="⚠️", row=1)
    async def btn_punish_all(self, interaction: discord.Interaction, button: discord.ui.Button):
        if not self.abusers:
            return await interaction.response.send_message("No booster abusers found to punish.", ephemeral=True)

        modal = PunishAllConfirmModal(admin=interaction.user, bot=self.bot, count=len(self.abusers))
        await interaction.response.send_modal(modal)


class SecureBaView(BaseSafeView):
    def __init__(
        self,
        boosters: list[dict],
        admin: discord.Member | discord.User,
        bot: commands.Bot,
        page: int = 0,
        page_size: int = 6,
    ):
        super().__init__(timeout=600)
        self.boosters = boosters
        self.admin = admin
        self.bot = bot
        self.current_page = page
        self.page_size = page_size
        self.total_pages = max(1, (len(boosters) + page_size - 1) // page_size)
        self._sync_buttons()

    def _sync_buttons(self):
        self.btn_prev.disabled = (self.current_page == 0)
        self.btn_next.disabled = (self.current_page >= self.total_pages - 1)
        self.btn_page_num.label = f"Page {self.current_page + 1}/{self.total_pages}"
        pending_count = sum(1 for b in self.boosters if not b.get("is_secured") and b.get("is_linked"))
        self.btn_approve_all.disabled = (pending_count == 0)
        self.btn_approve_all.label = f"🛡️ Approve All Linked Pending ({pending_count})"

    def build_embed(self) -> discord.Embed:
        confirmed_count = sum(1 for b in self.boosters if b.get("is_secured"))
        pending_count = sum(1 for b in self.boosters if not b.get("is_secured"))
        total = len(self.boosters)

        embed = discord.Embed(
            title="🛡️ Vertex Host // Discord Booster Verification & Security",
            color=PRIMARY,
            description=(
                f"Active boosters discovered on Discord server:\n\n"
                f"• **Total Active Boosters:** `{total}`\n"
                f"• **Confirmed & Protected:** `{confirmed_count}` 🟢\n"
                f"• **Pending Security Approval:** `{pending_count}` 🟡\n\n"
                f"*Use navigation buttons below to view pages, or click **Approve All Pending**.*"
            ),
        )

        start = self.current_page * self.page_size
        end = start + self.page_size
        page_items = self.boosters[start:end]

        if not page_items:
            embed.add_field(name="No Boosters Found", value="No active boosters were detected on this server.", inline=False)
        else:
            for b in page_items:
                is_sec = b.get("is_secured", False)
                status_badge = "🟢 CONFIRMED" if is_sec else "🟡 PENDING APPROVAL"
                m_mention = f"<@{b['discord_id']}>"
                name = b.get("name") or b.get("discord_username") or "User"
                since_str = b.get("since_str", "Active")
                vm_count = b.get("servers_count", 0)
                linked_str = f"Panel User: **{name}** (VMs: `{vm_count}`)" if b.get("is_linked") else "*(No panel account linked)*"

                val = (
                    f"• **Member:** {m_mention} (`{b['discord_id']}`)\n"
                    f"• **Boosting Since:** `{since_str}`\n"
                    f"• **Panel Account:** {linked_str}\n"
                    f"• **Security Status:** `{status_badge}`"
                )
                embed.add_field(
                    name=f"{status_badge} — {name}",
                    value=val,
                    inline=False,
                )

        embed.set_footer(text=f"Page {self.current_page + 1} of {self.total_pages} • Vertex Security Guard • CEO: {self.admin.name}")
        return embed

    @discord.ui.button(label="◀️ Previous", style=discord.ButtonStyle.secondary, row=0)
    async def btn_prev(self, interaction: discord.Interaction, button: discord.ui.Button):
        if interaction.user.id != self.admin.id and not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ This control is reserved for the CEO.", ephemeral=True)
        if self.current_page > 0:
            self.current_page -= 1
            self._sync_buttons()
            await interaction.response.edit_message(embed=self.build_embed(), view=self)
        else:
            await interaction.response.defer()

    @discord.ui.button(label="Page 1/1", style=discord.ButtonStyle.secondary, disabled=True, row=0)
    async def btn_page_num(self, interaction: discord.Interaction, button: discord.ui.Button):
        pass

    @discord.ui.button(label="Next ▶️", style=discord.ButtonStyle.secondary, row=0)
    async def btn_next(self, interaction: discord.Interaction, button: discord.ui.Button):
        if interaction.user.id != self.admin.id and not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ This control is reserved for the CEO.", ephemeral=True)
        if self.current_page < self.total_pages - 1:
            self.current_page += 1
            self._sync_buttons()
            await interaction.response.edit_message(embed=self.build_embed(), view=self)
        else:
            await interaction.response.defer()

    @discord.ui.button(label="🛡️ Approve All Pending", style=discord.ButtonStyle.success, emoji="✅", row=1)
    async def btn_approve_all(self, interaction: discord.Interaction, button: discord.ui.Button):
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            await interaction.response.send_message(
                "❌ Access Denied. Strictly restricted to CEO / Server Owner.\n⚠️ The Server Owner has been alerted via Direct Message.",
                ephemeral=True,
            )
            await dm_owner_security_alert(
                bot_instance=self.bot,
                title="🚨 SECURITY ALERT: Admin Attempted Bulk Booster Protection",
                description=(
                    f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to click 'Approve All Pending' in `SecureBaView`!**\n\n"
                    f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                    f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                    f"• **Action Taken:** Execution blocked immediately."
                ),
                fields=[
                    ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                    ("Action", "Bulk Approve All Boosters", True),
                ],
                guild=interaction.guild,
            )
            return

        pending_ids = [b["discord_id"] for b in self.boosters if not b.get("is_secured") and b.get("is_linked")]
        if not pending_ids:
            return await interaction.response.send_message("ℹ️ No linked pending boosters to approve.", ephemeral=True)

        await interaction.response.defer()

        res = await panel_api.secure_booster(
            admin_discord_id=str(interaction.user.id),
            discord_ids=pending_ids,
        )

        if not res.get("ok"):
            err = res.get("error") or "Unknown error updating panel."
            return await interaction.followup.send(f"❌ Failed to secure boosters: `{err}`", ephemeral=True)

        total_secured = res.get("total_secured", len(pending_ids))
        total_restored = res.get("total_servers_restored", 0)

        for b in self.boosters:
            if b["discord_id"] in pending_ids:
                b["is_secured"] = True
                b["status"] = "confirmed"

        self._sync_buttons()
        await interaction.edit_original_response(embed=self.build_embed(), view=self)

        for did in pending_ids:
            dm_embed = discord.Embed(
                title="🛡️ Vertex Host // Server Booster Status Verified",
                color=SUCCESS,
                description=(
                    "Hello,\n\n"
                    "Your Discord Server Booster status has been **verified and confirmed** by the CEO.\n\n"
                    "• **Status:** Active & Protected Booster\n"
                    "• **Cloud VMs:** Fully secured and active (any suspensions revoked)\n\n"
                    "Thank you for supporting Vertex Host!"
                ),
            )
            await _send_dm_safe(self.bot, did, dm_embed)
            await asyncio.sleep(0.25)

        audit_embed = discord.Embed(
            title="🛡️ Booster Security Approval Completed",
            color=SUCCESS,
            description=(
                f"**CEO {interaction.user.mention}** approved and secured active boosters:\n\n"
                f"• **Boosters Confirmed:** `{total_secured}`\n"
                f"• **VMs Unsuspended / Restored:** `{total_restored}`\n"
                f"• **Policy:** Boost status verified, active immunity applied."
            ),
        )
        await send_audit_log(self.bot, audit_embed)
        await interaction.followup.send(
            f"✅ Successfully approved and secured `{total_secured}` booster(s)! Unsuspended `{total_restored}` server(s).",
            ephemeral=True,
        )


class BoosterAbuseCog(commands.Cog):

    """
    CEO management cog for detecting booster abuse, enforcing 24h grace freezing,
    and executing permanent hypervisor wipes via !list-ba and !punish-ba.
    """

    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self._notified_removal_users: set[str] = _load_notified_users()
        self._sync_lock = asyncio.Lock()

    async def cog_load(self):
        if not self.booster_audit_task.is_running():
            self.booster_audit_task.start()
        print("[booster_abuse] Cog loaded and audit loop started.")

    async def cog_unload(self):
        self.booster_audit_task.cancel()

    async def get_active_guild_booster_ids(self) -> set[str]:
        active_ids: set[str] = set()
        for guild in self.bot.guilds:
            try:
                if not guild.chunked and not guild.members:
                    await guild.chunk()
            except Exception as e:
                print(f"[booster_abuse] guild.chunk warning on {guild.name}: {e}")

            for m in guild.premium_subscribers:
                active_ids.add(str(m.id))

            for m in guild.members:
                if _is_member_active_booster(m, guild):
                    active_ids.add(str(m.id))

        return active_ids

    async def sync_booster_claimants(self) -> dict:
        """Audits all VM claimants against live active Discord boosters."""
        async with self._sync_lock:
            res = await panel_api.get_booster_claimants()
            if not res.get("ok"):
                return {"ok": False, "error": res.get("error")}

            claimants = res.get("claimants", [])
            active_booster_ids = await self.get_active_guild_booster_ids()

            verified_boosters = []
            unboosted_abusers = []
            changed_notified = False
            sem = asyncio.Semaphore(8)

            async def _sync_one(c: dict) -> None:
                nonlocal changed_notified
                disc_id = str(c.get("discord_id") or "").strip()
                if not disc_id:
                    return

                async with sem:
                    is_boosting = disc_id in active_booster_ids
                    had_err = False

                    if not is_boosting and disc_id.isdigit():
                        is_boosting, _, had_err = await _check_user_active_booster(self.bot, disc_id)
                        if is_boosting:
                            active_booster_ids.add(disc_id)

                    if had_err and not is_boosting:
                        # Skip updating panel for this claimant when Discord REST errored transiently
                        return

                    await panel_api.update_booster_status(disc_id, is_boosting=is_boosting)
                    if is_boosting:
                        verified_boosters.append(c)
                        if disc_id in self._notified_removal_users:
                            self._notified_removal_users.discard(disc_id)
                            changed_notified = True
                    else:
                        unboosted_abusers.append(c)

            await asyncio.gather(*(_sync_one(c) for c in claimants))

            if changed_notified:
                await asyncio.to_thread(_save_notified_users, self._notified_removal_users)

            return {
                "ok": True,
                "total_claimants": len(claimants),
                "total_discord_boosters": len(active_booster_ids),
                "verified_boosters": len(verified_boosters),
                "unboosted_abusers": len(unboosted_abusers),
            }

    # ── Background Task: Automated Guild Sync & 24h Freeze Loop ──────────────

    @tasks.loop(minutes=5)
    async def booster_audit_task(self):
        """
        Background worker (runs every 5 minutes):
        1. Queries panel for expired 24h grace trackers and auto-freezes (suspends) VMs.
        2. Live audits every VM claimant against Discord server roles.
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

            # Step 1b: Execute autonomous permanent wipe for abusers whose frozen period (24h) or server departure expired
            wipe_res = await panel_api.wipe_expired_frozen_boosters()
            if wipe_res.get("ok") and wipe_res.get("total_users_wiped", 0) > 0:
                wiped_users = wipe_res.get("wiped_users", [])
                for wu in wiped_users:
                    disc_id = wu.get("discord_id")
                    name = wu.get("name")
                    srv_count = wu.get("servers_wiped", 0)
                    revoked_bolts = wu.get("revoked_bolts", 0.0)

                    # Send termination notification DM
                    if disc_id:
                        try:
                            user_obj = await self.bot.fetch_user(int(disc_id))
                            if user_obj:
                                term_dm = discord.Embed(
                                    title="💥 Vertex Host // Cloud Instances Terminated & Wiped",
                                    color=DANGER,
                                    description=(
                                        f"Hello **{name}**,\n\n"
                                        "Your cloud VPS instances have been **permanently wiped and destroyed on the hypervisor**, "
                                        "and your booster reward claims have been revoked.\n\n"
                                        "**Reason:** Discord Server Boost was removed or server was departed, and the "
                                        "enforcement windows expired without being reinstated.\n\n"
                                        "• **Status:** Account restricted from future booster reward claims.\n"
                                        "• If you have questions or believe this is an error, please contact server administration."
                                    ),
                                )
                                await user_obj.send(embed=term_dm)
                        except Exception as e:
                            print(f"[booster_abuse] Wipe termination DM delivery failed for {disc_id}: {e}")

                    # Log to audit channel
                    wipe_log_embed = discord.Embed(
                        title="💥 Autonomous Booster Wipe Executed // Permanent Deletion",
                        color=DANGER,
                        description=(
                            f"**Target:** <@{disc_id}> (`{name}`)\n"
                            f"• **VMs Permanently Wiped:** `{srv_count}` (Purged from Proxmox VE & DB)\n"
                            f"• **Boost Rewards Revoked:** `-{revoked_bolts:,.2f} BOLTs`\n"
                            f"• **Action Taken:** Autonomous system enforcement (48h unboost expired or 24h server leave).\n"
                            f"• **Blacklist Status:** Account restricted from future booster reward claims."
                        ),
                    )
                    await send_audit_log(self.bot, wipe_log_embed)

            # Step 2: Live audit every VM claimant against Discord roles
            await self.sync_booster_claimants()

            # Step 3: Check abusers list to dispatch any pending 24h warning DMs
            abuse_data = await panel_api.get_booster_abuse_list()
            if abuse_data.get("ok"):
                abusers = abuse_data.get("abusers", [])
                for a in abusers:
                    disc_id = str(a.get("discord_id") or "")
                    if not disc_id:
                        continue

                    # If confirmed unboosted and we haven't sent the initial 24h warning DM yet
                    if disc_id not in self._notified_removal_users and not a.get("is_frozen"):
                        self._notified_removal_users.add(disc_id)
                        await asyncio.to_thread(_save_notified_users, self._notified_removal_users)
                        hours_left = a.get("hours_remaining", 24)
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
                                "queued for administrative wipe (`/punish-ba`)."
                            ),
                        )
                        warn_dm.set_footer(text="Automated Vertex Security Guard • Single-account binding")
                        delivered = await _send_dm_safe(self.bot, disc_id, warn_dm)
                        if not delivered:
                            fb_embed = discord.Embed(
                                title="⚠️ Booster Notice Delivery Fallback",
                                color=WARNING,
                                description=(
                                    f"Could not DM user <@{disc_id}> (`{a.get('name')}`).\n"
                                    f"Boost removal was flagged. Grace countdown active: `{hours_left:g}h remaining`."
                                ),
                            )
                            await send_audit_log(self.bot, fb_embed)
                        await asyncio.sleep(0.25)

        except Exception as e:
            print(f"[booster_abuse] booster_audit_task iteration error: {e}")

    @booster_audit_task.before_loop
    async def before_booster_audit_task(self):
        await self.bot.wait_until_ready()

    @booster_audit_task.error
    async def on_booster_audit_error(self, error: Exception) -> None:
        print(f"[booster_abuse] Unhandled booster_audit_task error: {error}")

    # ── Command: !list-ba (CEO list booster abuse) ────────────────────────────

    @commands.command(name="list-ba", aliases=["listba"])
    async def list_ba_cmd(self, ctx: commands.Context):
        """
        CEO command to list all booster abuse cases (users who claimed VM and unboosted).
        Invocation: !list-ba or vdb list-ba
        """
        if not is_ceo_or_owner(ctx.author, ctx.guild):
            return await ctx.send("❌ Access Denied. This command is strictly restricted to the CEO / Server Owner.", delete_after=10)

        async with ctx.typing():
            # Run live audit first so results are 100% current against Discord
            await self.sync_booster_claimants()
            res = await panel_api.get_booster_abuse_list()

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await ctx.send(f"❌ Failed to fetch booster abuse list: `{err}`")

        abusers = res.get("abusers", [])
        if not abusers:
            clean_embed = discord.Embed(
                title="✅ No Booster Abuse Detected",
                description=(
                    "All users who claimed server boost rewards are actively boosting in Discord,\n"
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
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def list_ba_slash(self, interaction: discord.Interaction):
        """Slash command alias for !list-ba."""
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied. Strictly restricted to CEO / Server Owner.", ephemeral=True)

        await interaction.response.defer(ephemeral=True)
        await self.sync_booster_claimants()
        res = await panel_api.get_booster_abuse_list()
        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Failed to fetch booster abuse list: `{err}`", ephemeral=True)

        abusers = res.get("abusers", [])
        if not abusers:
            clean_embed = discord.Embed(
                title="✅ No Booster Abuse Detected",
                description=(
                    "All users who claimed server boost rewards are actively boosting in Discord,\n"
                    "or have no active cloud VM instances on the platform."
                ),
                color=SUCCESS,
            )
            return await interaction.followup.send(embed=clean_embed, ephemeral=True)

        embed = format_booster_abuse_embed(abusers)
        view = BoosterAbuseView(abusers=abusers, admin=interaction.user, bot=self.bot)
        await interaction.followup.send(embed=embed, view=view, ephemeral=True)

    # ── Command: !sync-ba (CEO force sync with Discord) ───────────────────────

    @commands.command(name="sync-ba", aliases=["syncba"])
    async def sync_ba_cmd(self, ctx: commands.Context):
        """CEO command to force a live sync of all booster claimants with Discord."""
        if not is_ceo_or_owner(ctx.author, ctx.guild):
            return await ctx.send("❌ Access Denied. Restricted to CEO / Server Owner.")

        async with ctx.typing():
            res = await self.sync_booster_claimants()
            if not res.get("ok"):
                return await ctx.send(f"❌ Live sync failed: `{res.get('error')}`")

            discord_boosters = res.get("total_discord_boosters", 0)
            total = res.get("total_claimants", 0)
            verified = res.get("verified_boosters", 0)
            abusers = res.get("unboosted_abusers", 0)

            embed = discord.Embed(
                title="🔄 Live Booster Audit & Sync Complete",
                color=PRIMARY,
                description=(
                    f"Successfully audited all panel VM claimants against Discord server roles:\n\n"
                    f"• **Discord Active Boosters Detected:** `{discord_boosters}` 💎\n"
                    f"• **Total VM Claimants Checked:** `{total}`\n"
                    f"• **Claimants Actively Boosting:** `{verified}` 🟢\n"
                    f"• **Claimants Unboosted (Abusers):** `{abusers}` ⚠️\n\n"
                    f"Run `!list-ba` to inspect abusers or `!punish-ba` to remediate."
                ),
            )
            await ctx.send(embed=embed)

    @app_commands.command(
        name="sync-ba",
        description="CEO: Live audit and sync all booster claimants against Discord roles",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def sync_ba_slash(self, interaction: discord.Interaction):
        """Slash command alias for !sync-ba."""
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied. Strictly restricted to CEO / Server Owner.", ephemeral=True)

        await interaction.response.defer(ephemeral=True)
        res = await self.sync_booster_claimants()
        if not res.get("ok"):
            return await interaction.followup.send(f"❌ Live sync failed: `{res.get('error')}`", ephemeral=True)

        discord_boosters = res.get("total_discord_boosters", 0)
        total = res.get("total_claimants", 0)
        verified = res.get("verified_boosters", 0)
        abusers = res.get("unboosted_abusers", 0)

        embed = discord.Embed(
            title="🔄 Live Booster Audit & Sync Complete",
            color=PRIMARY,
            description=(
                "Successfully audited all panel VM claimants against Discord server roles:\n\n"
                f"• **Discord Active Boosters Detected:** `{discord_boosters}` 💎\n"
                f"• **Total VM Claimants Checked:** `{total}`\n"
                f"• **Claimants Actively Boosting:** `{verified}` 🟢\n"
                f"• **Claimants Unboosted (Abusers):** `{abusers}` ⚠️\n\n"
                "Run `/list-ba` to inspect abusers or `/punish-ba` to remediate."
            ),
        )
        await interaction.followup.send(embed=embed, ephemeral=True)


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

        # ── Branch A: Mass wipe of all active booster abusers (requires confirmation) ──
        if target.strip().lower() in ["all", "everyone", "*"]:
            confirm_view = BaseSafeView(timeout=120)
            cog_ref = self

            class PrefixMassPunishView(BaseSafeView):
                def __init__(self):
                    super().__init__(timeout=120)

                async def interaction_check(self, i: discord.Interaction) -> bool:
                    if i.user.id != ctx.author.id or not is_ceo_or_owner(i.user, i.guild):
                        return await self.deny_interaction(i, "❌ Restricted to the initiating CEO.")
                    return True

                @discord.ui.button(label="💥 Confirm Mass Wipe All Abusers", style=discord.ButtonStyle.danger)
                async def btn_confirm(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                    await i.response.send_modal(PunishAllConfirmModal(admin=i.user, bot=cog_ref.bot, count=0))
                    self.stop()

                @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
                async def btn_cancel(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                    await i.response.edit_message(content="Mass punishment cancelled.", embed=None, view=None)
                    self.stop()

            pv = PrefixMassPunishView()
            pv.message = await ctx.send(
                embed=discord.Embed(
                    title="⚠️ Confirm Mass Booster Abuse Wipe",
                    description="Click below to type `PUNISH ALL` and permanently wipe all expired booster abusers.",
                    color=DANGER,
                ),
                view=pv,
            )
            return

        # ── Branch B: Targeted user punishment ───────────────────────────
        target_id = extract_target_id(target)
        if not target_id:
            return await ctx.send(f"❌ Could not resolve Discord ID or User ID from `{target}`. Use `!punish-ba @user` or `!punish-ba all`.")

        async with ctx.typing():
            if target_id.isdigit():
                is_boosting, m_obj, had_err = await _check_user_active_booster(self.bot, target_id)
                if is_boosting and m_obj:
                    return await ctx.send(f"❌ **Action Blocked**: {m_obj.mention} (`{m_obj.name}`) is currently an **active Discord Server Booster**! Active boosters cannot be punished or wiped.")
                if had_err:
                    return await ctx.send(f"⚠️ Could not verify live boost status for `{target_id}` due to a temporary Discord API error. Please retry.")

            res = await panel_api.punish_booster_abuse(
                admin_discord_id=str(ctx.author.id),
                discord_id=target_id,
            )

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
            user_ref = f"<@{disc_id}>" if disc_id else f"`{user_name}`"

            embed = discord.Embed(
                title="💥 Booster Abuse Remediation Complete",
                color=SUCCESS,
                description=(
                    f"Successfully executed wipe on **{user_name}** ({user_ref}):\n\n"
                    f"• **VMs Permanently Wiped:** `{wiped_count}` (Purged from Proxmox VE & Panel DB)\n"
                    f"• **Boost Reward Revoked:** `-{revoked_bolts:,.2f} BOLTs`\n"
                    f"• **Updated Balance:** `{new_balance:,.2f} BOLTs`\n"
                    f"• **Executed by CEO:** {ctx.author.mention}"
                ),
            )
            await ctx.send(embed=embed)

            if disc_id:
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
                await _send_dm_safe(self.bot, disc_id, dm_embed)

            await send_audit_log(self.bot, embed)

    @app_commands.command(
        name="punish-ba",
        description="CEO: Wipe VM and revoke rewards for a booster abuser, or all abusers",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(
        target="Target Discord member to punish (leave empty if punishing all)",
        all_abusers="Set to True to punish and wipe ALL active booster abusers (prompts confirmation)",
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

        if all_abusers:
            await interaction.response.send_modal(PunishAllConfirmModal(admin=interaction.user, bot=self.bot, count=0))
            return

        await interaction.response.defer(ephemeral=True)
        if target:
            is_boosting, _, had_err = await _check_user_active_booster(self.bot, str(target.id))
            if is_boosting:
                return await interaction.followup.send(
                    f"❌ **Action Blocked**: {target.mention} is currently an **active Discord Server Booster**! Active boosters have permanent immunity from deletion.",
                    ephemeral=True,
                )
            if had_err:
                return await interaction.followup.send(
                    f"⚠️ Could not verify live boost status for {target.mention} due to a temporary Discord API error. Please retry.",
                    ephemeral=True,
                )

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

    # ── Method: get_all_guild_boosters (Helper for !secure-ba) ────────────────

    async def get_all_guild_boosters(self) -> list[dict]:
        """Collect all active premium subscribers across guilds and fetch their panel status."""
        active_map: dict[str, dict] = {}

        for guild in self.bot.guilds:
            try:
                if not guild.chunked and not guild.members:
                    await guild.chunk()
            except Exception:
                pass

            for m in guild.members:
                if _is_member_active_booster(m, guild):
                    did = str(m.id)
                    if did not in active_map:
                        since = m.premium_since
                        since_str = since.strftime("%Y-%m-%d %H:%M UTC") if since else "Active"
                        active_map[did] = {
                            "discord_id": did,
                            "discord_username": str(m),
                            "member": m,
                            "since_str": since_str,
                            "is_secured": False,
                            "status": "untracked",
                            "is_linked": False,
                            "servers_count": 0,
                        }

        if not active_map:
            return []

        # Query panel for list_only status
        try:
            bot_admin_id = str(self.bot.user.id if self.bot.user else "0")
            status_res = await panel_api.secure_booster(
                admin_discord_id=bot_admin_id,
                discord_ids=list(active_map.keys()),
                list_only=True,
            )
            if status_res.get("ok"):
                for item in status_res.get("results", []):
                    did = item.get("discord_id")
                    if did in active_map:
                        active_map[did]["is_secured"] = item.get("is_secured", False)
                        active_map[did]["status"] = item.get("status", "untracked")
                        active_map[did]["is_linked"] = item.get("is_linked", False)
                        active_map[did]["servers_count"] = item.get("servers_count", 0)
                        active_map[did]["name"] = item.get("name")
        except Exception as e:
            print(f"[booster_abuse] Error querying panel booster statuses: {e}")

        # Sort: pending first, then confirmed
        boosters_list = list(active_map.values())
        boosters_list.sort(key=lambda x: (1 if x["is_secured"] else 0, x["discord_username"].lower()))
        return boosters_list

    # ── Command: !secure-ba (CEO verify, list, and confirm server boosters) ────

    @commands.command(name="secure-ba", aliases=["secureba"])
    async def secure_ba_cmd(self, ctx: commands.Context, target: Optional[str] = None):
        """
        CEO command to verify, list, and confirm server boosters.
        Usage:
          !secure-ba              -> Interactive paginated review of all active boosters
          !secure-ba @user        -> Directly confirm and secure a specific user
          !secure-ba <discord_id> -> Directly confirm and secure by Discord ID
        """
        if not is_ceo_or_owner(ctx.author, ctx.guild):
            if not is_admin_or_staff(ctx.author, ctx.guild, self.bot):
                await ctx.send("❌ Access Denied. This command is restricted to the CEO / Server Owner.", delete_after=8)
                return
            target_id = extract_target_id(target) if target else None
            is_self = (target_id == str(ctx.author.id)) or (target and target.lower() in ["me", "myself", "self"])
            target_user = None
            if target_id and target_id.isdigit():
                try:
                    target_user = ctx.guild.get_member(int(target_id)) if ctx.guild else None
                    if not target_user:
                        target_user = await self.bot.fetch_user(int(target_id))
                except Exception:
                    pass
            is_target_admin = is_admin_or_staff(target_user, ctx.guild, self.bot) if target_user else False

            if is_self:
                title = "🚨 SECURITY ALERT: Admin Attempted Self-VM Boost Protection"
                desc = (
                    f"**Administrator {ctx.author.mention} (`{ctx.author.id}`) attempted to boost-protect their OWN VM from freeze and wipes using `!secure-ba`!**\n\n"
                    f"• **Channel:** {ctx.channel.mention}\n"
                    f"• **Guild:** {ctx.guild.name if ctx.guild else 'Unknown'}\n"
                    f"• **Target:** `{ctx.author.name}` (`{ctx.author.id}`) [SELF-PROTECTION]\n"
                    f"• **Action Taken:** Execution blocked immediately."
                )
            elif is_target_admin:
                title = "🚨 SECURITY ALERT: Admin Attempted Admin-to-Admin VM Boost Protection"
                desc = (
                    f"**Administrator {ctx.author.mention} (`{ctx.author.id}`) attempted to boost-protect fellow administrator {target_user.mention if target_user else target} from freeze and wipes using `!secure-ba`!**\n\n"
                    f"• **Channel:** {ctx.channel.mention}\n"
                    f"• **Guild:** {ctx.guild.name if ctx.guild else 'Unknown'}\n"
                    f"• **Target Admin:** {target_user.mention if target_user else target}\n"
                    f"• **Action Taken:** Execution blocked immediately."
                )
            else:
                title = "🚨 SECURITY ALERT: Unauthorized Booster Protection Attempt"
                desc = (
                    f"**Administrator {ctx.author.mention} (`{ctx.author.id}`) attempted to execute booster protection command `!secure-ba`.**\n\n"
                    f"• **Target Specified:** `{target or 'Interactive List Review'}`\n"
                    f"• **Channel:** {ctx.channel.mention}\n"
                    f"• **Guild:** {ctx.guild.name if ctx.guild else 'Unknown'}\n"
                    f"• **Action Taken:** Execution blocked immediately."
                )

            await dm_owner_security_alert(
                bot_instance=self.bot,
                title=title,
                description=desc,
                fields=[
                    ("Acting Admin", f"{ctx.author.mention} (`{ctx.author.id}`)", True),
                    ("Target", f"{target_user.mention if target_user else (target or 'None')}", True),
                    ("Command", "`!secure-ba`", True),
                ],
                guild=ctx.guild,
            )
            return await ctx.send(
                "🛑 **ACCESS DENIED // CRITICAL SECURITY POLICY VIOLATION**\n\n"
                "Booster status verification and VM protection is strictly restricted to the **CEO / Server Owner**.\n"
                "⚠️ **The Server Owner has been notified of this attempt via Direct Message.**"
            )

        # Single target mode
        if target and target.lower() not in ["list", "sync", "all-boosters", "all"]:
            target_id = extract_target_id(target)
            if not target_id:
                return await ctx.send(f"❌ Could not resolve Discord ID or User ID from `{target}`.")

            async with ctx.typing():
                res = await panel_api.secure_booster(
                    admin_discord_id=str(ctx.author.id),
                    discord_id=target_id,
                )
                if not res.get("ok") and target_id.isdigit() and len(target_id) < 10:
                    res = await panel_api.secure_booster(
                        admin_discord_id=str(ctx.author.id),
                        user_id=int(target_id),
                    )

                if not res.get("ok"):
                    err = res.get("error") or "Unknown error contacting panel."
                    return await ctx.send(f"❌ Failed to secure booster: `{err}`")

                restored = res.get("total_servers_restored", 0)

                embed = discord.Embed(
                    title="🛡️ Booster Status Confirmed & Secured",
                    color=SUCCESS,
                    description=(
                        f"Successfully verified and secured <@{target_id}> (`{target_id}`):\n\n"
                        f"• **Status:** Active Booster (Protected from freeze & wipes)\n"
                        f"• **VMs Unsuspended / Restored:** `{restored}`\n"
                        f"• **Confirmed by CEO:** {ctx.author.mention}"
                    ),
                )
                await ctx.send(embed=embed)

                # Send DM
                try:
                    u_obj = await self.bot.fetch_user(int(target_id))
                    if u_obj:
                        dm_embed = discord.Embed(
                            title="🛡️ Vertex Host // Booster Verified & VM Secured",
                            color=SUCCESS,
                            description=(
                                "Hello,\n\n"
                                "Your Discord Server Booster status has been **verified and secured** by the CEO.\n\n"
                                "• **Cloud Instances:** Fully active and protected.\n"
                                "• Any suspensions have been lifted.\n\n"
                                "Thank you for supporting Vertex Host!"
                            ),
                        )
                        await u_obj.send(embed=dm_embed)
                except Exception:
                    pass

                await send_audit_log(self.bot, embed)
                return

        # Paginated review mode
        async with ctx.typing():
            boosters = await self.get_all_guild_boosters()
            if not boosters:
                return await ctx.send("ℹ️ No active boosters were found on the connected Discord server(s).")

            view = SecureBaView(boosters=boosters, admin=ctx.author, bot=self.bot)
            await ctx.send(embed=view.build_embed(), view=view)

    @app_commands.command(
        name="secure-ba",
        description="CEO: Review active boosters and confirm/secure their VM status",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(
        target="Specific user to verify and secure (leave empty to open interactive review)",
        approve_all_pending="Immediately approve and secure all pending boosters",
    )
    async def secure_ba_slash(
        self,
        interaction: discord.Interaction,
        target: Optional[discord.User] = None,
        approve_all_pending: bool = False,
    ):
        """Slash command alias for !secure-ba."""
        if not is_ceo_or_owner(interaction.user, interaction.guild):
            if not is_admin_or_staff(interaction.user, interaction.guild, self.bot):
                await interaction.response.send_message(
                    "❌ **Access Denied.** `/secure-ba` is restricted to the CEO / Server Owner.",
                    ephemeral=True,
                )
                return
            is_self = bool(target and target.id == interaction.user.id)
            is_target_admin = is_admin_or_staff(target, interaction.guild, self.bot) if target else False

            if is_self:
                title = "🚨 SECURITY ALERT: Admin Attempted Self-VM Boost Protection"
                desc = (
                    f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to boost-protect their OWN VM from freeze and wipes using `/secure-ba`!**\n\n"
                    f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                    f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                    f"• **Target:** {target.mention} [SELF-PROTECTION]\n"
                    f"• **Action Taken:** Execution blocked immediately."
                )
            elif is_target_admin:
                title = "🚨 SECURITY ALERT: Admin Attempted Admin-to-Admin VM Boost Protection"
                desc = (
                    f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to boost-protect fellow administrator {target.mention} from freeze and wipes using `/secure-ba`!**\n\n"
                    f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                    f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                    f"• **Target Admin:** {target.mention}\n"
                    f"• **Action Taken:** Execution blocked immediately."
                )
            else:
                title = "🚨 SECURITY ALERT: Unauthorized Booster Protection Attempt"
                desc = (
                    f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to execute `/secure-ba` booster VM protection.**\n\n"
                    f"• **Target Specified:** `{target.mention if target else ('All Pending' if approve_all_pending else 'Interactive Review')}`\n"
                    f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                    f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                    f"• **Action Taken:** Execution blocked immediately."
                )

            await interaction.response.send_message(
                "🛑 **ACCESS DENIED // CRITICAL SECURITY POLICY VIOLATION**\n\n"
                "Booster status verification and VM protection is strictly restricted to the **CEO / Server Owner**.\n"
                "⚠️ **The Server Owner has been notified of this attempt via Direct Message.**",
                ephemeral=True,
            )
            await dm_owner_security_alert(
                bot_instance=self.bot,
                title=title,
                description=desc,
                fields=[
                    ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                    ("Target", f"{target.mention if target else ('All Pending' if approve_all_pending else 'None')}", True),
                    ("Command", "`/secure-ba`", True),
                ],
                guild=interaction.guild,
            )
            return

        await interaction.response.defer(ephemeral=True)

        if target:
            res = await panel_api.secure_booster(
                admin_discord_id=str(interaction.user.id),
                discord_id=str(target.id),
            )
            if not res.get("ok"):
                return await interaction.followup.send(f"❌ Failed: `{res.get('error')}`", ephemeral=True)

            restored = res.get("total_servers_restored", 0)
            embed = discord.Embed(
                title="🛡️ Booster Status Confirmed & Secured",
                color=SUCCESS,
                description=(
                    f"Successfully verified and secured {target.mention}:\n\n"
                    "• **Status:** Active Booster (Protected)\n"
                    f"• **VMs Unsuspended / Restored:** `{restored}`\n"
                    f"• **Confirmed by CEO:** {interaction.user.mention}"
                ),
            )
            await interaction.followup.send(embed=embed, ephemeral=True)

            dm_embed = discord.Embed(
                title="🛡️ Vertex Host // Booster Verified & VM Secured",
                color=SUCCESS,
                description=(
                    "Hello,\n\n"
                    "Your Discord Server Booster status has been **verified and secured** by the CEO.\n\n"
                    "• **Cloud Instances:** Fully active and protected.\n"
                    "• Any suspensions have been lifted.\n\n"
                    "Thank you for supporting Vertex Host!"
                ),
            )
            await _send_dm_safe(self.bot, target.id, dm_embed)
            await send_audit_log(self.bot, embed)
            return

        if approve_all_pending:
            res = await panel_api.secure_booster(
                admin_discord_id=str(interaction.user.id),
                all_pending=True,
            )
            if not res.get("ok"):
                return await interaction.followup.send(f"❌ Failed: `{res.get('error')}`", ephemeral=True)

            total = res.get("total_secured", 0)
            restored = res.get("total_servers_restored", 0)
            embed = discord.Embed(
                title="🛡️ All Pending Boosters Approved & Secured",
                color=SUCCESS,
                description=(
                    f"CEO {interaction.user.mention} approved all pending boosters:\n\n"
                    f"• **Total Boosters Secured:** `{total}`\n"
                    f"• **VMs Unsuspended / Restored:** `{restored}`\n"
                    "• **Status:** Active Immunity Applied"
                ),
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            await send_audit_log(self.bot, embed)
            return

        boosters = await self.get_all_guild_boosters()
        if not boosters:
            return await interaction.followup.send("ℹ️ No active boosters were found on the connected Discord server(s).", ephemeral=True)

        view = SecureBaView(boosters=boosters, admin=interaction.user, bot=self.bot)
        view.message = await interaction.followup.send(embed=view.build_embed(), view=view, ephemeral=True, wait=True)


async def setup(bot: commands.Bot):
    await bot.add_cog(BoosterAbuseCog(bot))

