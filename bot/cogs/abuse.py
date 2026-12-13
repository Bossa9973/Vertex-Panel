"""
abuse.py — Vertex Bot — Anti-Abuse Audit & Remediation
======================================================
Slash command: /listabuse [channel]

Features:
- Scans panel API for users with duplicate claim milestones (e.g. 15 and 25 invites)
  or duplicate staff promo + dashboard claims.
- Shows current balance vs legitimate balance and active servers.
- Interactive remediation: directly wipes all VPS instances from Proxmox VE and the panel DB,
  and resets balance to the highest legitimate reward (adding legitimate boosts).
- Optional publication of the audit report to a selected staff channel.
"""
from __future__ import annotations

import asyncio
from typing import Optional
import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from utils.formatting import add_chunked_fields, safe_float, truncate_text
from utils.permissions import is_admin, log_to_channel
from utils.views import BaseSafeView

ACCENT  = 0x5865F2
SUCCESS = 0x57F287
WARNING = 0xFEE75C
DANGER  = 0xED4245


def format_report_embed(abusers: list, title_prefix: str = "") -> discord.Embed:
    """Format the abuse audit report embed."""
    total_abusers = len(abusers)
    total_excess = sum(a.get("excess_balance", 0) for a in abusers)
    total_servers = sum(a.get("active_servers_count", 0) for a in abusers)

    embed = discord.Embed(
        title=f"{title_prefix}🚨 Reward Abuse & Duplicate Claim Audit",
        color=DANGER,
        description=(
            f"**{total_abusers}** abusive account(s) detected.\n"
            f"• **Total Excess Claimed:** `{total_excess:,.0f} BOLTs`\n"
            f"• **Active VPS Instances Affected:** `{total_servers}`\n"
            f"• **Policy:** Claiming lower tiers resets counters. Stacking or promo duplicates violate limits."
        ),
    )

    for idx, a in enumerate(abusers[:12], start=1):
        disc_mention = f"<@{a['discord_id']}>" if a.get("discord_id") else f"`{a.get('name', 'User')}`"
        reasons_raw = "\n".join(f"  • {r}" for r in a.get("reasons", []))
        reasons_str = truncate_text(reasons_raw, 500)
        balance_info = (
            f"Balance: `{safe_float(a.get('current_balance')):,.0f}` ➔ **Reset Target: `{safe_float(a.get('legitimate_balance')):,.0f}` BOLTs** "
            f"(`-{safe_float(a.get('excess_balance')):,.0f}` excess)"
        )
        servers_info = f"VPS Servers: `{a.get('active_servers_count', 0)}` active"

        embed.add_field(
            name=truncate_text(f"#{idx} {a.get('name', 'User')} ({disc_mention})", 256),
            value=truncate_text(f"{reasons_str}\n{balance_info}\n{servers_info}", 1024),
            inline=False,
        )

    if total_abusers > 12:
        embed.set_footer(text=f"Showing top 12 of {total_abusers} flagged accounts.")
    else:
        embed.set_footer(text="Use the interactive controls below to remediate and wipe instances.")

    return embed


class RemediationConfirmView(BaseSafeView):
    """Confirmation view to execute instant wipe and balance reset."""

    def __init__(
        self,
        abuser: dict,
        admin: discord.User | discord.Member,
        target_channel: Optional[discord.TextChannel] = None,
        parent_view: Optional["AbuseAuditView"] = None,
    ):
        super().__init__(timeout=180)
        self.abuser = abuser
        self.admin = admin
        self.target_channel = target_channel
        self.parent_view = parent_view

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await self.deny_interaction(interaction, "❌ Only the command admin can confirm remediation.")
            return False
        return True

    @discord.ui.button(label="⚡ Wipe VPS & Restore Balance", style=discord.ButtonStyle.danger, emoji="💥")
    async def confirm_remediation(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._execute(interaction, suspend_days=0)

    @discord.ui.button(label="⛔ Wipe, Restore & Suspend (14d)", style=discord.ButtonStyle.danger, emoji="🔒")
    async def confirm_remediation_suspend(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._execute(interaction, suspend_days=14)

    @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary)
    async def cancel_button(self, interaction: discord.Interaction, button: discord.ui.Button):
        self.disable_all()
        self.stop()
        await interaction.response.edit_message(content="Remediation cancelled.", view=self)

    async def _execute(self, interaction: discord.Interaction, suspend_days: int = 0):
        await interaction.response.defer(ephemeral=True)
        prev_states = self.snapshot_disabled_states()
        self.disable_all()

        res = await panel_api.remediate_abuse(
            admin_discord_id=str(self.admin.id),
            user_id=self.abuser.get("user_id"),
            discord_id=self.abuser.get("discord_id"),
            wipe_servers=True,
            suspend_days=suspend_days,
            reasons=self.abuser.get("reasons", []),
        )

        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            err = res.get("error") or "Unknown remediation error."
            fail_embed = discord.Embed(
                title="❌ Remediation Failed",
                description=f"Could not remediate user: `{err}`",
                color=DANGER,
            )
            return await interaction.followup.send(embed=fail_embed, ephemeral=True)

        self.stop()
        try:
            await interaction.edit_original_response(view=self)
        except Exception:
            pass

        if self.parent_view is not None:
            await self.parent_view.remove_abuser(self.abuser.get("user_id"))

        servers_wiped = res.get("servers_wiped", 0)
        old_bal = safe_float(res.get("old_balance", 0))
        new_bal = safe_float(res.get("new_balance", 0))
        day_label = f"{suspend_days} Day{'s' if suspend_days != 1 else ''}"
        susp_text = f"• **Account Suspended:** `Yes ({day_label})` — cannot claim rewards or deploy VPS\n" if suspend_days > 0 else ""

        success_embed = discord.Embed(
            title="🛡️ Abuse Remediation Complete",
            color=SUCCESS,
            description=(
                f"Successfully remediated **{self.abuser.get('name')}** "
                f"(<@{self.abuser.get('discord_id')}>):\n\n"
                f"• **VPS Instances Wiped:** `{servers_wiped}` (Purged from Proxmox & DB)\n"
                f"• **Balance Restored:** `{old_bal:,.2f}` ➔ **`{new_bal:,.2f}` BOLTs** (highest earned reward)\n"
                f"{susp_text}"
                f"• **Duplicate Claims:** Cleaned & synchronized to highest reward tier\n"
                f"• **Admin:** <@{self.admin.id}>"
            ),
        )
        success_embed.set_footer(text="Logged to abuser_records and activity_log audit.")

        await interaction.followup.send(embed=success_embed, ephemeral=True)

        # Post certificate to target channel if designated
        if self.target_channel:
            try:
                await self.target_channel.send(embed=success_embed)
            except Exception as e:
                print(f"[abuse] Failed to post remediation cert to channel: {e}")


class AbuserSelect(discord.ui.Select):
    """Dropdown to select an abusive user for remediation (25 per page)."""

    def __init__(
        self,
        abusers: list,
        admin: discord.User | discord.Member,
        target_channel: Optional[discord.TextChannel] = None,
        page: int = 0,
        parent_view: Optional["AbuseAuditView"] = None,
    ):
        self.abusers_map = {str(a["user_id"]): a for a in abusers}
        self.admin = admin
        self.target_channel = target_channel
        self.parent_view = parent_view

        start = page * 25
        page_slice = abusers[start:start + 25]
        total_pages = max(1, (len(abusers) + 24) // 25)

        options = []
        for a in page_slice:
            label = f"{a.get('name', 'User')} (ID #{a['user_id']})"[:100]
            desc = (
                f"Cur: {safe_float(a.get('current_balance')):,.0f} -> "
                f"Legit: {safe_float(a.get('legitimate_balance')):,.0f} | {a.get('active_servers_count', 0)} VPS"
            )[:100]
            options.append(discord.SelectOption(
                label=label,
                value=str(a["user_id"]),
                description=desc,
                emoji="⚠️",
            ))

        placeholder = (
            f"Select an abuser to inspect (Page {page + 1}/{total_pages})..."
            if total_pages > 1
            else "Select an abuser to inspect and remediate..."
        )
        super().__init__(
            placeholder=placeholder,
            min_values=1,
            max_values=1,
            options=options,
            row=0,
        )

    async def callback(self, interaction: discord.Interaction):
        await interaction.response.defer(ephemeral=True)

        selected_id = self.values[0]
        abuser = self.abusers_map.get(selected_id)
        if not abuser:
            return await interaction.followup.send("User record not found (may already be remediated).", ephemeral=True)

        reasons = truncate_text("\n".join(f"• {r}" for r in abuser.get("reasons", [])), 1500)
        confirm_embed = discord.Embed(
            title=truncate_text(f"⚠️ Inspect & Remediate: {abuser.get('name')}", 256),
            color=WARNING,
            description=(
                f"**User:** <@{abuser.get('discord_id')}> (`{abuser.get('email')}`)\n\n"
                f"**Detected Violations:**\n{reasons}\n\n"
                f"**Remediation Policy:**\n"
                f"1. 💣 **Wipe all `{abuser.get('active_servers_count', 0)}` active VPS instances** "
                f"immediately from Proxmox VE and delete from panel database.\n"
                f"2. ⚖️ **Restore Balance** from `{safe_float(abuser.get('current_balance')):,.2f}` ➔ "
                f"**`{safe_float(abuser.get('legitimate_balance')):,.2f}` BOLTs** (highest claimed reward, capped at 8k).\n"
                f"3. 🧹 **Prune duplicate claims** in the database.\n"
                f"4. ⛔ **Optionally suspend user account** from earning or deploying servers.\n\n"
                f"Choose a remediation action below:"
            ),
        )

        view = RemediationConfirmView(
            abuser=abuser,
            admin=self.admin,
            target_channel=self.target_channel,
            parent_view=self.parent_view,
        )
        await interaction.followup.send(embed=confirm_embed, view=view, ephemeral=True)


class BatchRemediationConfirmView(BaseSafeView):
    """Confirmation view to execute instant wipe and balance reset on ALL abusers at once."""

    def __init__(
        self,
        abusers: list,
        admin: discord.User | discord.Member,
        suspend_days: int = 0,
        target_channel: Optional[discord.TextChannel] = None,
    ):
        super().__init__(timeout=180)
        self.abusers = abusers
        self.admin = admin
        self.suspend_days = suspend_days
        self.target_channel = target_channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await self.deny_interaction(interaction, "❌ Only the command admin can confirm batch punishment.")
            return False
        return True

    @discord.ui.button(label="🔴 CONFIRM & PUNISH ALL NOW", style=discord.ButtonStyle.danger, emoji="💥")
    async def confirm_batch_button(self, interaction: discord.Interaction, button: discord.ui.Button):
        await interaction.response.defer(ephemeral=True)
        prev_states = self.snapshot_disabled_states()
        self.disable_all()

        res = await panel_api.remediate_all_abusers(
            admin_discord_id=str(self.admin.id),
            wipe_servers=True,
            suspend_days=self.suspend_days,
        )

        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            err = res.get("error") or res.get("message") or "Unknown batch remediation error."
            fail_embed = discord.Embed(
                title="❌ Batch Remediation Failed",
                description=f"Could not remediate abusers: `{err}`",
                color=DANGER,
            )
            return await interaction.followup.send(embed=fail_embed, ephemeral=True)

        self.stop()
        try:
            await interaction.edit_original_response(view=self)
        except Exception:
            pass

        total_users = res.get("total_abusers", len(self.abusers))
        servers_wiped = res.get("servers_wiped", 0)
        excess_revoked = safe_float(res.get("total_excess_revoked", 0.0))
        accounts_suspended = res.get("accounts_suspended", 0)
        remediated_users = res.get("remediated_users", [])

        susp_line = f"• **Accounts Suspended ({self.suspend_days}d):** `{accounts_suspended}`\n" if self.suspend_days > 0 else ""

        success_embed = discord.Embed(
            title="🛡️ Batch Abuse Punishment Complete",
            color=SUCCESS,
            description=(
                f"Successfully remediated **all {total_users} detected abusive account(s)** at once!\n\n"
                f"• **Accounts Punished:** `{total_users}`\n"
                f"• **VPS Instances Wiped:** `{servers_wiped}` (Purged from Proxmox & DB)\n"
                f"• **Excess Balance Revoked:** `-{excess_revoked:,.2f} BOLTs`\n"
                f"{susp_line}"
                f"• **Duplicate Claims:** Cleaned & synced to highest legitimate milestone\n"
                f"• **Admin:** <@{self.admin.id}>"
            ),
        )

        if remediated_users:
            user_lines = []
            for item in remediated_users:
                u = item.get("user") or item
                u_name = u.get("name", "User")
                u_disc = f"<@{u.get('discord_id')}>" if u.get("discord_id") else f"`{u_name}`"
                wiped = item.get("servers_wiped", 0)
                diff = abs(safe_float(item.get("diff", 0.0)))
                user_lines.append(f"• {u_disc}: Wiped `{wiped}` VPS | Revoked `-{diff:,.0f} BOLTs`")

            add_chunked_fields(success_embed, "📋 Remediated Accounts", user_lines, max_fields=6)

        success_embed.set_footer(text="Logged to abuser_records and activity_log audit.")
        await interaction.followup.send(embed=success_embed, ephemeral=True)

        if self.target_channel:
            try:
                pub_embed = discord.Embed(
                    title="🚨 Staff Enforcement: Batch Abuse Punishment Executed",
                    color=DANGER,
                    description=(
                        f"Admin <@{self.admin.id}> executed a **batch punishment** on all detected abusers:\n\n"
                        f"• **Abusive Accounts Remediated:** `{total_users}`\n"
                        f"• **Total VPS Instances Wiped:** `{servers_wiped}` (Proxmox VE & Database)\n"
                        f"• **Excess Claimed BOLTs Revoked:** `-{excess_revoked:,.2f} BOLTs`\n"
                        f"{susp_line}"
                        f"• **Action Type:** Proxmox hypervisor wipe + Balance Reset to legitimate tier"
                    ),
                )
                pub_embed.set_footer(text="Automated Anti-Abuse Enforcement Audit")
                await self.target_channel.send(embed=pub_embed)
            except Exception as e:
                print(f"[abuse] Failed to post batch remediation cert to channel: {e}")

    @discord.ui.button(label="❌ Cancel & Abort", style=discord.ButtonStyle.secondary)
    async def cancel_batch_button(self, interaction: discord.Interaction, button: discord.ui.Button):
        self.disable_all()
        self.stop()
        await interaction.response.edit_message(content="Batch remediation cancelled.", view=self)


class AbuseAuditView(BaseSafeView):
    """Main interactive view for /listabuse and /listabusers."""

    def __init__(
        self,
        abusers: list,
        admin: discord.User | discord.Member,
        target_channel: Optional[discord.TextChannel] = None,
        already_published: bool = False,
    ):
        super().__init__(timeout=300)
        self.abusers = list(abusers)
        self.admin = admin
        self.target_channel = target_channel
        self.already_published = already_published
        self.page = 0
        self.select_item: Optional[AbuserSelect] = None
        self._rebuild_select()

    def _total_pages(self) -> int:
        return max(1, (len(self.abusers) + 24) // 25)

    def _rebuild_select(self) -> None:
        if self.select_item is not None:
            self.remove_item(self.select_item)
            self.select_item = None

        total_pages = self._total_pages()
        if self.page >= total_pages:
            self.page = max(0, total_pages - 1)

        if self.abusers:
            self.select_item = AbuserSelect(
                abusers=self.abusers,
                admin=self.admin,
                target_channel=self.target_channel,
                page=self.page,
                parent_view=self,
            )
            self.add_item(self.select_item)

        has_abusers = len(self.abusers) > 0
        self.punish_all_button.disabled = not has_abusers
        self.punish_and_suspend_all_button.disabled = not has_abusers
        self.prev_page_btn.disabled = (self.page <= 0)
        self.next_page_btn.disabled = (self.page >= total_pages - 1)
        if self.already_published:
            self.publish_report.disabled = True
            self.publish_report.label = "✅ Published to Channel"

    async def remove_abuser(self, user_id) -> None:
        self.abusers = [a for a in self.abusers if str(a.get("user_id")) != str(user_id)]
        self._rebuild_select()
        if self.message:
            try:
                await self.message.edit(embed=format_report_embed(self.abusers), view=self)
            except Exception:
                pass

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await self.deny_interaction(interaction, "❌ Only the command admin can use these controls.")
            return False
        return True

    @discord.ui.button(
        label="⚡ Punish All Abusers (Wipe & Reset)",
        style=discord.ButtonStyle.danger,
        emoji="💥",
        row=1,
    )
    async def punish_all_button(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._prompt_batch(interaction, suspend_days=0)

    @discord.ui.button(
        label="⛔ Punish & Suspend All (14d)",
        style=discord.ButtonStyle.danger,
        emoji="🔒",
        row=1,
    )
    async def punish_and_suspend_all_button(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._prompt_batch(interaction, suspend_days=14)

    @discord.ui.button(
        label="◀ Prev",
        style=discord.ButtonStyle.secondary,
        row=2,
    )
    async def prev_page_btn(self, interaction: discord.Interaction, button: discord.ui.Button):
        if self.page > 0:
            self.page -= 1
            self._rebuild_select()
        await interaction.response.edit_message(view=self)

    @discord.ui.button(
        label="Next ▶",
        style=discord.ButtonStyle.secondary,
        row=2,
    )
    async def next_page_btn(self, interaction: discord.Interaction, button: discord.ui.Button):
        if self.page < self._total_pages() - 1:
            self.page += 1
            self._rebuild_select()
        await interaction.response.edit_message(view=self)

    @discord.ui.button(
        label="📢 Publish Report to Channel",
        style=discord.ButtonStyle.primary,
        emoji="📢",
        row=2,
    )
    async def publish_report(self, interaction: discord.Interaction, button: discord.ui.Button):
        await interaction.response.defer(ephemeral=True)
        embed = format_report_embed(self.abusers, title_prefix="[PUBLISHED AUDIT] ")
        try:
            target = self.target_channel or interaction.channel
            await target.send(embed=embed)
            self.already_published = True
            button.disabled = True
            button.label = "✅ Published to Channel"
            await interaction.edit_original_response(view=self)
            await interaction.followup.send(f"✅ Audit report published to {target.mention}!", ephemeral=True)
        except Exception as e:
            await interaction.followup.send(f"❌ Failed to post to channel: `{e}`", ephemeral=True)

    async def _prompt_batch(self, interaction: discord.Interaction, suspend_days: int = 0):
        total_users = len(self.abusers)
        total_servers = sum(a.get("active_servers_count", 0) for a in self.abusers)
        total_excess = sum(safe_float(a.get("excess_balance", 0)) for a in self.abusers)

        susp_note = f"**YES ({suspend_days} days lock)**" if suspend_days > 0 else "No"

        confirm_embed = discord.Embed(
            title="⚠️ CONFIRM: Batch Punish All Detected Abusers",
            color=DANGER,
            description=(
                f"Are you sure you want to punish **ALL {total_users} abusers at once**?\n\n"
                f"**Scope of Destruction:**\n"
                f"• 💣 **Active VPS Instances:** `{total_servers}` servers will be **killed in Proxmox VE and deleted from the database**.\n"
                f"• ⚖️ **Balances:** Will be restored to legitimate earnings (total `{total_excess:,.0f} BOLTs` revoked).\n"
                f"• 🧹 **Duplicate Claims:** Will be pruned and capped.\n"
                f"• 🔒 **Suspension Applied:** {susp_note}\n\n"
                f"**⚠️ THIS ACTION CANNOT BE UNDONE.**"
            ),
        )

        view = BatchRemediationConfirmView(
            abusers=self.abusers,
            admin=self.admin,
            suspend_days=suspend_days,
            target_channel=self.target_channel,
        )
        await interaction.response.send_message(embed=confirm_embed, view=view, ephemeral=True)


class Abuse(commands.Cog):
    """Admin commands to inspect and remediate reward claim abusers."""

    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @app_commands.command(
        name="listabuse",
        description="Admin: List users who abused reward claims and optionally wipe instances & reset balance",
    )
    @app_commands.describe(
        channel="Optional text channel to publish the audit report into",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def listabuse(
        self,
        interaction: discord.Interaction,
        channel: Optional[discord.TextChannel] = None,
    ) -> None:
        if not is_admin(interaction):
            return await interaction.response.send_message("❌ Admin privileges required.", ephemeral=True)
        await self._handle_listabuse(interaction, channel)

    @app_commands.command(
        name="listabusers",
        description="Admin: List users who abused reward claims (alias for /listabuse)",
    )
    @app_commands.describe(
        channel="Optional text channel to publish the audit report into",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def listabusers(
        self,
        interaction: discord.Interaction,
        channel: Optional[discord.TextChannel] = None,
    ) -> None:
        if not is_admin(interaction):
            return await interaction.response.send_message("❌ Admin privileges required.", ephemeral=True)
        await self._handle_listabuse(interaction, channel)

    @app_commands.command(
        name="punish_all_abusers",
        description="Admin: Punish and wipe VPS instances for all detected abusers at once",
    )
    @app_commands.describe(
        suspend="Also suspend all abusive accounts for 14 days (default: False)",
        channel="Optional text channel to publish enforcement audit into",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def punish_all_abusers(
        self,
        interaction: discord.Interaction,
        suspend: bool = False,
        channel: Optional[discord.TextChannel] = None,
    ) -> None:
        if not is_admin(interaction):
            return await interaction.response.send_message("❌ Admin privileges required.", ephemeral=True)
        await interaction.response.defer(ephemeral=True)

        res = await panel_api.get_abuse_list()
        if not res or res.get("ok") is False:
            err = res.get("error") if res else "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Failed to fetch abuse list: `{err}`", ephemeral=True)

        abusers = res.get("abusers", [])
        if not abusers:
            clean_embed = discord.Embed(
                title="✅ No Abuse Detected",
                description="There are currently no abusive accounts requiring punishment.",
                color=SUCCESS,
            )
            return await interaction.followup.send(embed=clean_embed, ephemeral=True)

        suspend_days = 14 if suspend else 0
        total_users = len(abusers)
        total_servers = sum(a.get("active_servers_count", 0) for a in abusers)
        total_excess = sum(a.get("excess_balance", 0) for a in abusers)
        susp_note = "**YES (14 days lock)**" if suspend_days > 0 else "No"

        confirm_embed = discord.Embed(
            title="⚠️ CONFIRM: Batch Punish All Detected Abusers",
            color=DANGER,
            description=(
                f"Ready to punish **ALL {total_users} detected abusers at once**.\n\n"
                f"• 💣 **VPS Servers to Wipe:** `{total_servers}` active instances (Proxmox VE & Database)\n"
                f"• ⚖️ **Total Excess Balance to Revoke:** `-{total_excess:,.0f} BOLTs`\n"
                f"• 🧹 **Duplicate Claims:** Pruned & synced to highest earned milestone\n"
                f"• 🔒 **Suspension Applied:** {susp_note}\n\n"
                f"Click below to confirm and execute punishment immediately:"
            ),
        )

        view = BatchRemediationConfirmView(
            abusers=abusers,
            admin=interaction.user,
            suspend_days=suspend_days,
            target_channel=channel,
        )
        await interaction.followup.send(embed=confirm_embed, view=view, ephemeral=True)

    async def _handle_listabuse(
        self,
        interaction: discord.Interaction,
        channel: Optional[discord.TextChannel] = None,
    ) -> None:
        await interaction.response.defer(ephemeral=True)

        res = await panel_api.get_abuse_list()
        if not res or res.get("ok") is False:
            err = res.get("error") if res else "Unknown error contacting panel."
            fail_embed = discord.Embed(
                title="❌ Abuse Check Failed",
                description=f"Could not retrieve abuse list: `{err}`",
                color=DANGER,
            )
            return await interaction.followup.send(embed=fail_embed, ephemeral=True)

        abusers = res.get("abusers", [])

        if not abusers:
            clean_embed = discord.Embed(
                title="✅ No Abuse Detected",
                description=(
                    "All user claims and balances are compliant.\n"
                    "No duplicate milestone claims or staff promo collisions found."
                ),
                color=SUCCESS,
            )
            return await interaction.followup.send(embed=clean_embed, ephemeral=True)

        report_embed = format_report_embed(abusers)

        # If a channel was designated as argument, publish immediately
        published_msg = ""
        auto_published = False
        if channel:
            try:
                pub_embed = format_report_embed(abusers, title_prefix="[STAFF AUDIT] ")
                await channel.send(embed=pub_embed)
                published_msg = f"\n\n📢 *Audit report automatically published to {channel.mention}.*"
                auto_published = True
            except Exception as e:
                published_msg = f"\n\n⚠️ *Could not post to {channel.mention}: {e}*"

        view = AbuseAuditView(
            abusers=abusers,
            admin=interaction.user,
            target_channel=channel,
            already_published=auto_published,
        )
        msg = await interaction.followup.send(
            content=f"Found **{len(abusers)}** user(s) with policy violations.{published_msg}",
            embed=report_embed,
            view=view,
            ephemeral=True,
        )
        view.message = msg

    @app_commands.command(
        name="suspend",
        description="Admin: Suspend a user from claiming rewards and deploying VPS servers",
    )
    @app_commands.describe(
        user="Discord user to suspend",
        days="Duration of suspension in days (1-365, default: 14)",
        reason="Reason for suspension",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def suspend_cmd(
        self,
        interaction: discord.Interaction,
        user: discord.User,
        days: app_commands.Range[int, 1, 365] = 14,
        reason: str = "Reward abuse and policy violation",
    ) -> None:
        if not is_admin(interaction):
            return await interaction.response.send_message("❌ Admin privileges required.", ephemeral=True)
        await interaction.response.defer(ephemeral=True)

        res = await panel_api.suspend_user(
            admin_discord_id=str(interaction.user.id),
            discord_id=str(user.id),
            days=days,
            reason=reason,
        )

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Failed to suspend user: `{err}`", ephemeral=True)

        until = res.get("suspended_until", f"{days} days")
        embed = discord.Embed(
            title="🔒 User Suspended",
            color=DANGER,
            description=(
                f"**User:** {user.mention} (`{user.id}`)\n"
                f"**Suspended Until:** `{until}` ({days} days)\n"
                f"**Reason:** {reason}\n"
                f"**Enforcement:** Blocked from claiming BOLTs and deploying new VPS instances.\n"
                f"**Admin:** {interaction.user.mention}"
            ),
        )
        await interaction.followup.send(embed=embed, ephemeral=True)
        await log_to_channel(self.bot, embed)

        try:
            dm_embed = discord.Embed(
                title="🔒 Account Suspended — Vertex Nodes",
                color=DANGER,
                description=(
                    f"Your Vertex Nodes panel account has been suspended for **{days} day(s)**.\n\n"
                    f"**Suspended Until:** `{until}`\n"
                    f"**Reason:** {reason}\n"
                    f"You are blocked from claiming BOLTs and deploying new VPS instances during this period."
                ),
            )
            await user.send(embed=dm_embed)
        except Exception:
            pass

    @app_commands.command(
        name="unsuspend",
        description="Admin: Remove suspension from a user account",
    )
    @app_commands.describe(
        user="Discord user to unsuspend",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def unsuspend_cmd(
        self,
        interaction: discord.Interaction,
        user: discord.User,
    ) -> None:
        if not is_admin(interaction):
            return await interaction.response.send_message("❌ Admin privileges required.", ephemeral=True)
        await interaction.response.defer(ephemeral=True)

        res = await panel_api.unsuspend_user(
            admin_discord_id=str(interaction.user.id),
            discord_id=str(user.id),
        )

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Failed to unsuspend user: `{err}`", ephemeral=True)

        embed = discord.Embed(
            title="🔓 User Unsuspended",
            color=SUCCESS,
            description=(
                f"**User:** {user.mention} (`{user.id}`)\n"
                f"**Status:** Suspension lifted. User can now claim eligible rewards and deploy servers.\n"
                f"**Admin:** {interaction.user.mention}"
            ),
        )
        await interaction.followup.send(embed=embed, ephemeral=True)
        await log_to_channel(self.bot, embed)

        try:
            dm_embed = discord.Embed(
                title="🔓 Account Unsuspended — Vertex Nodes",
                color=SUCCESS,
                description="Your Vertex Nodes panel suspension has been lifted. You can now claim eligible rewards and deploy servers.",
            )
            await user.send(embed=dm_embed)
        except Exception:
            pass

    @app_commands.command(
        name="abusers",
        description="Admin: View recorded abusers, history, and suspension status",
    )
    @app_commands.describe(
        user="Optional user to filter",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def abusers_cmd(
        self,
        interaction: discord.Interaction,
        user: Optional[discord.User] = None,
    ) -> None:
        if not is_admin(interaction):
            return await interaction.response.send_message("❌ Admin privileges required.", ephemeral=True)
        await interaction.response.defer(ephemeral=True)

        discord_id = str(user.id) if user else None
        res = await panel_api.get_abusers(discord_id=discord_id)

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            return await interaction.followup.send(f"❌ Failed to fetch abuser history: `{err}`", ephemeral=True)

        abusers = res.get("abusers", [])
        if not abusers:
            return await interaction.followup.send("✅ No recorded abuser records found.", ephemeral=True)

        embed = discord.Embed(
            title="📋 Abuser Records & History",
            color=WARNING,
            description=f"Showing **{min(len(abusers), 15)}** of **{len(abusers)}** abuser record(s):",
        )

        for a in abusers[:15]:
            susp = f"🔒 Suspended until `{a.get('suspended_until')}`" if a.get("is_suspended") else "🟢 Active"
            reasons = truncate_text(", ".join(a.get("reasons", [])) or "N/A", 200)
            old_b = safe_float(a.get("old_balance"))
            new_b = safe_float(a.get("new_balance"))
            embed.add_field(
                name=truncate_text(f"{a.get('username', 'User')} (<@{a.get('discord_id')}>)", 256),
                value=truncate_text(
                    f"**Status:** `{a.get('status')}` | {susp}\n"
                    f"**Balance:** `{old_b:,.0f}` ➔ `{new_b:,.0f}` BOLTs\n"
                    f"**Servers Wiped:** `{a.get('servers_wiped', 0)}`\n"
                    f"**Reasons:** *{reasons}*",
                    1024,
                ),
                inline=False,
            )

        await interaction.followup.send(embed=embed, ephemeral=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(Abuse(bot))
