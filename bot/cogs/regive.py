"""
cogs/regive.py — Re-Give Deleted VPS Program (vdb regive-toggle, /re-give, vdb re-give)
"""
from __future__ import annotations

import time
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from utils.formatting import format_date, format_discord_timestamp, safe_float, safe_int, safe_str
from utils.permissions import is_admin_member, is_ceo_user, is_staff_or_admin, log_to_channel
from utils.views import BaseSafeView


def _format_rem_str(rem_sec: Optional[int | float]) -> str:
    if rem_sec is None:
        return "Permanent (Until Disabled)"
    sec = safe_int(rem_sec)
    if sec <= 0:
        return "Expired"
    return f"<t:{int(time.time() + sec)}:R>"


class RegiveActiveStatusView(BaseSafeView):
    """Displayed to CEO / Owner when the /re-give toggle is currently active."""

    def __init__(self, admin: Union[discord.Member, discord.User], rule: dict):
        super().__init__(timeout=300)
        self.admin = admin
        self.rule = rule

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if not is_ceo_user(interaction.user, interaction.guild):
            return await self.deny_interaction(interaction, "❌ This administrative session is restricted to the CEO.")
        return True

    @discord.ui.button(label="🛑 Disable Re-Give Program", style=discord.ButtonStyle.danger, emoji="🛑")
    async def btn_disable(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        prev_states = self.snapshot_disabled_states()
        self.disable_all()
        await interaction.response.edit_message(view=self)

        res = await panel_api.save_regive_rule(active=False, valid_duration_hours=0, admin_discord_id=str(interaction.user.id))
        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            await interaction.edit_original_response(view=self)
            await interaction.followup.send(f"❌ Failed to disable program: `{res.get('error')}`", ephemeral=True)
            return

        embed = discord.Embed(
            title="🛑 /re-give Program Deactivated",
            description=(
                f"The `/re-give` restoration program has been **disabled** by {interaction.user.mention}.\n\n"
                "Staff members can no longer execute `/re-give @user` until re-enabled by the CEO."
            ),
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        embed.set_footer(text="Vertex CEO Operations • Re-Give System")
        await interaction.edit_original_response(embed=embed, view=None)

        log_embed = discord.Embed(
            title="🛑 [Audit Log] /re-give Program Deactivated",
            description=f"**CEO:** {interaction.user.mention} (`{interaction.user.id}`)\n**Status:** Inactive (Disabled)",
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="🔄 Refresh Status", style=discord.ButtonStyle.secondary, emoji="🔄")
    async def btn_refresh(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.defer()
        status = await panel_api.get_regive_rule_status()
        rule = status.get("rule") if status.get("active") else None
        if not rule:
            embed = discord.Embed(
                title="🔴 /re-give Program // Inactive",
                description="The program is currently inactive or has expired. Run `vdb regive-toggle` or `!regive-toggle` to configure.",
                color=0xEF4444,
            )
            await interaction.edit_original_response(embed=embed, view=None)
            self.stop()
            return

        rem_str = _format_rem_str(rule.get("remaining_seconds"))
        embed = discord.Embed(
            title="🟢 /re-give Program // Active Status",
            description=(
                "The `/re-give` restoration program is currently **ACTIVE**.\n\n"
                "• **Status:** `🟢 Active`\n"
                f"• **Enabled By:** <@{rule.get('enabled_by')}>\n"
                f"• **Valid Window:** {rem_str}\n\n"
                "Staff members can execute `/re-give @user` to restore deleted virtual machines."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        embed.set_footer(text="Vertex CEO Operations • Re-Give System")
        await interaction.edit_original_response(embed=embed, view=self)


class RegiveSetupWizardView(BaseSafeView):
    """Displayed to CEO to configure and activate the /re-give toggle."""

    def __init__(self, admin: Union[discord.Member, discord.User]):
        super().__init__(timeout=300)
        self.admin = admin
        self.duration_hours = 24

        options = [
            discord.SelectOption(label="1 Hour Window", value="1", description="Valid for 1 hour"),
            discord.SelectOption(label="6 Hours Window", value="6", description="Valid for 6 hours"),
            discord.SelectOption(label="12 Hours Window", value="12", description="Valid for 12 hours"),
            discord.SelectOption(label="24 Hours Window (Default)", value="24", description="Valid for 24 hours", default=True),
            discord.SelectOption(label="48 Hours Window", value="48", description="Valid for 48 hours"),
            discord.SelectOption(label="Permanent (Until Disabled)", value="0", description="Remains active until manually turned off"),
        ]

        self.duration_select = discord.ui.Select(
            placeholder="Select Program Active Duration...",
            options=options,
            min_values=1,
            max_values=1,
        )
        self.duration_select.callback = self.on_duration_selected
        self.add_item(self.duration_select)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if not is_ceo_user(interaction.user, interaction.guild):
            return await self.deny_interaction(interaction, "❌ This administrative session is restricted to the CEO.")
        return True

    async def on_duration_selected(self, interaction: discord.Interaction) -> None:
        self.duration_hours = safe_int(self.duration_select.values[0], 24)
        for opt in self.duration_select.options:
            opt.default = opt.value == str(self.duration_hours)

        dur_text = f"{self.duration_hours} hours" if self.duration_hours > 0 else "Permanent (Until Disabled)"
        embed = discord.Embed(
            title="⚙️ /re-give Program Activation Setup",
            description=(
                "Configure and activate the `/re-give` restoration program.\n\n"
                "• **Target State:** `🟢 ACTIVE`\n"
                f"• **Selected Window:** `{dur_text}`\n\n"
                "When enabled, staff members can execute `/re-give @user` to deploy a user's last deleted VPS "
                "with original specifications, preserved final expiry date, and reset 72-hour activity window."
            ),
            color=0x3B82F6,
        )
        embed.set_footer(text="CEO Operations • Click 'Activate Program' to confirm")
        await interaction.response.edit_message(embed=embed, view=self)

    @discord.ui.button(label="🚀 Activate /re-give Program", style=discord.ButtonStyle.success, emoji="🚀", row=1)
    async def btn_activate(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        prev_states = self.snapshot_disabled_states()
        self.disable_all()
        await interaction.response.edit_message(view=self)

        res = await panel_api.save_regive_rule(
            active=True,
            valid_duration_hours=self.duration_hours,
            admin_discord_id=str(self.admin.id),
        )

        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            await interaction.edit_original_response(view=self)
            await interaction.followup.send(f"❌ Failed to activate program: `{res.get('error')}`", ephemeral=True)
            return

        dur_str = f"{self.duration_hours} hours" if self.duration_hours > 0 else "Permanent (Until Disabled)"
        now_ts = int(time.time())
        expires_str = f"<t:{now_ts + (self.duration_hours * 3600)}:R>" if self.duration_hours > 0 else "Until Manually Disabled"

        active_embed = discord.Embed(
            title="✅ /re-give Program Activated",
            description=(
                "The `/re-give` restoration program has been **successfully enabled**.\n\n"
                f"• **Active Duration:** `{dur_str}` (Expires: {expires_str})\n"
                f"• **Authorized Operator:** {self.admin.mention}\n\n"
                "Staff members can now use `/re-give @user` to redeploy deleted VPS instances."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        active_embed.set_footer(text="Vertex CEO Operations • Re-Give System")
        await interaction.edit_original_response(embed=active_embed, view=None)

        log_embed = discord.Embed(
            title="📋 [Audit Log] /re-give Program Activated",
            description=(
                f"**CEO:** {self.admin.mention} (`{self.admin.id}`)\n"
                f"**Duration:** `{dur_str}`\n"
                f"**Expires:** {expires_str}"
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=1)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        embed = discord.Embed(title="❌ Cancelled", description="Setup cancelled. Program remains inactive.", color=0x6B7280)
        await interaction.response.edit_message(embed=embed, view=None)
        self.stop()


class StaffRegiveInteractiveView(BaseSafeView):
    """Interactive view for staff to redeploy a user's archived/deleted VPS."""

    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        archives: list[dict],
        nodes: list[dict],
        channel: discord.abc.Messageable,
        is_public_channel: bool = False,
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.archives = archives
        self.nodes = nodes
        self.channel = channel
        self.is_public_channel = is_public_channel
        self.selected_archive: dict = archives[0] if archives else {}
        self.selected_node_id: Optional[int] = None

        orig_node_id = safe_int(self.selected_archive.get("node_id"), 0)
        if orig_node_id > 0 and any(safe_int(n.get("id")) == orig_node_id for n in nodes):
            self.selected_node_id = orig_node_id
        elif nodes:
            self.selected_node_id = safe_int(nodes[0].get("id"), 0) or None

        if len(archives) > 1:
            arch_options = []
            for idx, a in enumerate(archives[:25]):
                name = safe_str(a.get("name") or f"Archive #{idx+1}")
                cpu = safe_float(a.get("cpu", 1))
                ram = safe_int(a.get("memory_mb", 1024))
                deploy_date = format_date(a.get("deployed_at") or a.get("created_at"), default="")
                del_date = format_date(a.get("deleted_at"), default="")
                exp_date = format_date(a.get("expires_at"), default="")

                badge = a.get("status_badge", "deleted")
                if badge == "missing_unlinked":
                    tag = "🔴 [Missing]"
                    date_part = f"Deployed: {deploy_date}" if deploy_date else "Not on Dash"
                    if exp_date:
                        date_part += f" • Exp: {exp_date}"
                    desc = f"{date_part} • {cpu:g}C/{ram}M"
                elif badge == "redeploy_interrupted":
                    tag = "⚠️ [Interrupted]"
                    date_part = f"Failed Redeploy • Exp: {exp_date}" if exp_date else "Failed Redeploy"
                    desc = f"{date_part} • {cpu:g}C/{ram}M"
                else:
                    tag = "📦 [Deleted]"
                    date_part = f"Deleted: {del_date}" if del_date else (f"Exp: {exp_date}" if exp_date else "Deleted")
                    desc = f"{date_part} • {cpu:g}C/{ram}M"

                arch_options.append(
                    discord.SelectOption(
                        label=f"{tag} {name}"[:100],
                        description=desc[:100],
                        value=str(a.get("id")),
                        default=(idx == 0),
                    )
                )
            self.arch_select = discord.ui.Select(
                placeholder="Select Deleted or Missing VPS to Restore...",
                options=arch_options,
                min_values=1,
                max_values=1,
                row=0,
            )
            self.arch_select.callback = self.on_archive_selected
            self.add_item(self.arch_select)

        if nodes:
            node_options = []
            for idx, n in enumerate(nodes[:25]):
                nid = safe_int(n.get("id"))
                nname = safe_str(n.get("name") or f"Node #{nid}")
                loc = safe_str(n.get("location") or n.get("location_name") or "Primary")
                free_ips = n.get("free_ips_count")
                ip_str = f"{free_ips} free IPs" if free_ips is not None else "Online"
                is_def = (nid == self.selected_node_id) or (self.selected_node_id is None and idx == 0)
                node_options.append(
                    discord.SelectOption(
                        label=f"{nname} ({loc})"[:100],
                        description=f"Status: {ip_str}"[:100],
                        value=str(nid),
                        default=is_def,
                    )
                )
            self.node_select = discord.ui.Select(
                placeholder="Select Destination Node...",
                options=node_options,
                min_values=1,
                max_values=1,
                row=1,
            )
            self.node_select.callback = self.on_node_selected
            self.add_item(self.node_select)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ This administrative session belongs to another operator.")
        return True

    def get_selected_node(self) -> dict:
        if self.selected_node_id is not None:
            for n in self.nodes:
                if safe_int(n.get("id")) == self.selected_node_id:
                    return n
        return self.nodes[0] if self.nodes else {}

    def build_preview_embed(self) -> discord.Embed:
        a = self.selected_archive or {}
        srv_name = safe_str(a.get("name") or "VPS Instance")
        vmid = a.get("vmid")
        vmid_str = f" `(VMID: #{vmid})`" if vmid else ""
        cpu = safe_float(a.get("cpu", 1))
        ram = safe_int(a.get("memory_mb", 1024))
        disk = safe_int(a.get("disk_mb", 20480))
        disk_str = f"{disk / 1024:.1f}".rstrip("0").rstrip(".") + " GB SSD" if disk >= 1024 else f"{disk} MB SSD"
        tier = safe_str(a.get("plan_tier", "free")).upper()
        plan = safe_str(a.get("plan_name", "VPS Plan"))
        tmpl_name = safe_str(a.get("template_name") or "Auto-match on target node")
        orig_node = safe_str(a.get("node_name") or "Previous Node")

        deploy_ts = format_discord_timestamp(a.get("deployed_at") or a.get("created_at"), style="f", default=None)
        del_ts = format_discord_timestamp(a.get("deleted_at"), style="f", default=None)
        expiry_ts = format_discord_timestamp(a.get("expires_at"), style="f", default="30 Days / Permanent")
        renew_ts = format_discord_timestamp(a.get("last_renewed_at"), style="f", default=None)
        renew_count = safe_int(a.get("renewal_count", 0))

        node = self.get_selected_node()
        node_name = safe_str(node.get("name") or "Selected Destination Node")
        loc_name = safe_str(node.get("location") or node.get("location_name") or node_name)
        free_ips = node.get("free_ips_count")
        ip_info = f" • `{free_ips} free IPs available`" if free_ips is not None else ""

        badge = a.get("status_badge", "deleted")
        if badge == "missing_unlinked":
            status_text = "🔴 **MISSING FROM DASHBOARD** *(Disappeared without formal deletion record)*"
            color_accent = 0xEF4444
        elif badge == "redeploy_interrupted":
            status_text = "⚠️ **REDEPLOYMENT INTERRUPTED** *(Failed during prior migration/redeploy)*"
            color_accent = 0xF59E0B
        else:
            status_text = "📦 **DELETED**"
            if del_ts:
                status_text += f" *(Removed on {del_ts})*"
            color_accent = 0x22C55E

        lines = [
            f"Prepare direct redeployment of previous VPS for {self.target_user.mention}.\n",
            f"• **Restoring VM:** `{srv_name}`{vmid_str}",
            f"• **Current Status:** {status_text}",
            f"• **Hardware Specs:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk_str}`",
            f"• **Plan & Tier:** `{plan}` (`{tier}`)",
            f"• **OS Template:** `{tmpl_name}`",
            f"• **Original Node:** `{orig_node}`",
        ]

        if deploy_ts:
            lines.append(f"• **Originally Deployed:** {deploy_ts}")
        if badge == "missing_unlinked" and del_ts:
            lines.append(f"• **Disappeared / Last Seen:** {del_ts}")
        elif badge != "missing_unlinked" and del_ts and "Removed on" not in status_text:
            lines.append(f"• **Deleted On:** {del_ts}")

        if renew_count > 0:
            renew_detail = (
                f"• **Last Renewal:** {renew_ts} `({renew_count} renewal{'s' if renew_count != 1 else ''})`"
                if renew_ts
                else f"• **Renewals Recorded:** `{renew_count}`"
            )
            lines.append(renew_detail)

        lines.extend([
            f"• **Preserved Expiry Date:** {expiry_ts} *(Preserved strictly)*",
            "• **Inactivity Timer:** `Reset to 72 Hours` *(Fresh cycle)*",
            f"• **Destination Node:** `{node_name}` (`{loc_name}`){ip_info}\n",
            "Click **🚀 Deploy VPS** to provision the instance directly and dispatch connection credentials via DM.",
        ])

        embed = discord.Embed(
            title=f"📦 /re-give VPS Deployment // {self.target_user.display_name}",
            description="\n".join(lines),
            color=color_accent,
        )
        embed.set_footer(text="Staff Operations • Step 1: Verify & Confirm Deployment")
        return embed

    async def on_archive_selected(self, interaction: discord.Interaction) -> None:
        selected_id = self.arch_select.values[0]
        self.selected_archive = next((a for a in self.archives if str(a.get("id")) == selected_id), self.archives[0])
        for opt in self.arch_select.options:
            opt.default = opt.value == selected_id
        await interaction.response.edit_message(embed=self.build_preview_embed(), view=self)

    async def on_node_selected(self, interaction: discord.Interaction) -> None:
        self.selected_node_id = safe_int(self.node_select.values[0])
        for opt in self.node_select.options:
            opt.default = opt.value == str(self.selected_node_id)
        await interaction.response.edit_message(embed=self.build_preview_embed(), view=self)

    @discord.ui.button(label="🚀 Deploy VPS", style=discord.ButtonStyle.success, emoji="🚀", row=2)
    async def btn_deploy(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        self.disable_all()
        node = self.get_selected_node()
        node_name = safe_str(node.get("name") or "Destination Node")

        progress_embed = discord.Embed(
            title="⏳ Provisioning Re-Given VPS...",
            description=(
                f"Connecting to hypervisor `{node_name}`...\n"
                "• Allocating network address from pool\n"
                "• Cloning OS distribution image\n"
                "• Preserving expiration dates and resetting 72h activity timer\n\n"
                "*This operation takes 15–30 seconds. Please hold on...*"
            ),
            color=0x3B82F6,
        )
        await interaction.response.edit_message(embed=progress_embed, view=self)

        arch = self.selected_archive
        arch_id = arch.get("id")
        parsed_arch_id = safe_int(arch_id, 0)
        is_hist = bool(arch.get("is_historical_reconstructed", False)) or parsed_arch_id <= 0

        res = await panel_api.regive_deploy_vm(
            admin_discord_id=str(self.admin.id),
            target_user_discord_id=str(self.target_user.id),
            archive_id=None if is_hist else parsed_arch_id,
            target_node_id=self.selected_node_id,
            archive_payload=arch if is_hist else None,
        )

        if not res.get("ok"):
            err_msg = res.get("error", "Unknown error during server provisioning.")
            fail_embed = discord.Embed(
                title="❌ Deployment Failed",
                description=f"Could not deploy re-given VPS: `{err_msg}`\nPlease inspect node resources and address pools.",
                color=0xEF4444,
            )
            try:
                await interaction.edit_original_response(embed=fail_embed, view=None)
            except Exception:
                pass
            self.stop()
            return

        new_vmid = safe_str(res.get("vmid") or "N/A")
        new_ip = safe_str(res.get("ip") or "N/A")
        srv_name = safe_str(res.get("server_name") or arch.get("name") or "VPS Instance")
        target_loc = safe_str(res.get("target_location") or node_name)
        new_password = res.get("new_password")
        expires_at = format_discord_timestamp(res.get("expires_at"), style="f", default="30 Days / Preserved")
        cpu = safe_float(arch.get("cpu", 1))
        ram = safe_int(arch.get("memory_mb", 1024))
        disk = safe_int(arch.get("disk_mb", 20480))

        # Deliver DM credentials first (never aborted by dismissed ephemeral messages)
        dm_sent = False
        try:
            dm_desc = (
                f"Your virtual machine **{srv_name}** has been restored and deployed onto **{node_name}** (`{target_loc}`).\n\n"
                f"• **IP Address:** `{new_ip}`\n"
                f"• **VMID:** `#{new_vmid}`\n"
                f"• **Specifications:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk`\n"
                f"• **Final Expiration Date:** {expires_at}\n"
                "• **Activity Timer:** Reset (+72 Hours Active Window)\n"
            )
            if new_password:
                dm_desc += (
                    f"\n🔑 **New OS Root Password:** ||`{new_password}`||\n"
                    "*(A fresh OS template was installed. Please sign in via SSH or Web Console to configure your instance).* \n"
                )

            dm_embed = discord.Embed(title="📦 Cloud VPS Restored & Deployed", description=dm_desc, color=0x22C55E)
            dm_embed.set_footer(text="Vertex Cloud Infrastructure • /re-give")
            await self.target_user.send(embed=dm_embed)
            dm_sent = True
        except Exception as e:
            print(f"[/re-give] Could not send DM to {self.target_user.id}: {e}")

        ip_display = f"`{new_ip}`" if not self.is_public_channel else "*(Sent via DM & Audit Log)*"
        dm_note = (
            f"Connection credentials have been securely dispatched to {self.target_user.mention} via direct message."
            if dm_sent
            else f"⚠️ Could not DM {self.target_user.mention} (DMs closed) — credentials must be viewed on the Vertex Panel."
        )

        done_embed = discord.Embed(
            title="✅ Virtual Machine Re-Given & Deployed Successfully",
            description=(
                f"Virtual machine **{srv_name}** has been restored and deployed for {self.target_user.mention}.\n\n"
                f"• **Destination Node:** `{node_name}` (`{target_loc}`)\n"
                f"• **Assigned IP:** {ip_display}\n"
                f"• **New VMID:** `#{new_vmid}`\n"
                f"• **Specifications:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk`\n"
                f"• **Final Expiration:** {expires_at} *(Original Date Preserved)*\n"
                "• **Activity Cycle:** Reset (Fresh 72h window)\n\n"
                f"{dm_note}"
            ),
            color=0x22C55E,
        )
        done_embed.set_footer(text="Vertex Infrastructure • Re-Give System")
        try:
            await interaction.edit_original_response(embed=done_embed, view=None)
        except Exception as e:
            print(f"[/re-give] Could not edit response message: {e}")

        log_embed = discord.Embed(
            title="📦 [Audit Log] Virtual Machine Re-Given",
            description=(
                f"**VM Name:** `{srv_name}`\n"
                f"**Owner:** {self.target_user.mention} (`{self.target_user.id}`)\n"
                f"**Staff Member:** {self.admin.mention} (`{self.admin.id}`)\n"
                f"**Assigned IP:** `{new_ip}`\n"
                f"**VMID:** `#{new_vmid}`\n"
                f"**Destination Node:** `{node_name}` (`{target_loc}`)\n"
                f"**Specifications:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk`\n"
                f"**Expiry Preserved:** {expires_at}\n"
                "**Activity Timer:** Reset to 72 hours\n"
                f"**DM Delivered:** `{dm_sent}`\n"
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.set_footer(text="Vertex Audit Logger • Re-Give Engine")
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=2)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        cancel_embed = discord.Embed(
            title="❌ Re-Give Cancelled",
            description="Re-give operation was cancelled. No changes were made.",
            color=0x6B7280,
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)
        self.stop()


class RegiveCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @commands.command(name="regive-toggle")
    async def regive_toggle_cmd(self, ctx: commands.Context) -> None:
        """Invocation: vdb regive-toggle or !regive-toggle"""
        if not is_ceo_user(ctx.author, ctx.guild):
            await ctx.send("❌ Access Denied.", delete_after=5)
            return

        status = await panel_api.get_regive_rule_status()
        is_active = bool(status.get("active", False))
        rule = status.get("rule") if is_active else None

        if is_active and rule:
            rem_str = _format_rem_str(rule.get("remaining_seconds"))
            embed = discord.Embed(
                title="🟢 /re-give Program // Active Status",
                description=(
                    "The `/re-give` restoration program is currently **ACTIVE**.\n\n"
                    "• **Status:** `🟢 Active`\n"
                    f"• **Enabled By:** <@{rule.get('enabled_by')}>\n"
                    f"• **Time Remaining:** {rem_str}\n\n"
                    "Staff members can currently execute `/re-give @user` to restore deleted virtual machines.\n"
                    "Click **🛑 Disable Re-Give Program** below to close the program."
                ),
                color=0x22C55E,
            )
            embed.set_footer(text="Vertex CEO Operations • Re-Give System")
            view = RegiveActiveStatusView(admin=ctx.author, rule=rule)
            view.message = await ctx.send(embed=embed, view=view)
        else:
            embed = discord.Embed(
                title="⚙️ /re-give Program Setup",
                description=(
                    "The `/re-give` restoration program is currently **INACTIVE**.\n\n"
                    "When enabled, staff members can execute `/re-give @user` to deploy a user's last deleted VPS "
                    "with original specifications, preserved expiration date, and reset 72-hour activity window.\n\n"
                    "**Step 1:** Select how long the program should remain active from the dropdown below.\n"
                    "**Step 2:** Click **🚀 Activate /re-give Program** to enable."
                ),
                color=0x3B82F6,
            )
            embed.set_footer(text="CEO Operations • Select duration & activate")
            wizard_view = RegiveSetupWizardView(admin=ctx.author)
            wizard_view.message = await ctx.send(embed=embed, view=wizard_view)

    @app_commands.command(
        name="re-give",
        description="Staff tool: Redeploy user's last deleted VPS with original specs & expiry (Staff / Admin)",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    @app_commands.describe(user="The target user whose previous VPS to restore")
    async def regive_cmd(self, interaction: discord.Interaction, user: Union[discord.Member, discord.User]) -> None:
        if not is_staff_or_admin(interaction, self.bot):
            await interaction.response.send_message("❌ Access Denied.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        rule_status = await panel_api.get_regive_rule_status()
        if not rule_status.get("ok") or not rule_status.get("active"):
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ Service Unavailable",
                    description="The `/re-give` program is currently disabled.",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        history_res = await panel_api.get_user_regive_history(str(user.id))
        if history_res.get("ok") is False:
            await interaction.followup.send(
                embed=discord.Embed(
                    title="⚠️ History Lookup Failed",
                    description=f"Panel API error: `{history_res.get('error', 'Unknown error')}`",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        archives = history_res.get("archives") or []
        if not archives:
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ No Deleted VPS Records Found",
                    description=f"No previous VPS deletion or termination history was found for {user.mention} (`{user.id}`).",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        nodes = await panel_api.get_relocation_nodes(include_all=True)
        if not nodes:
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ No Nodes Available",
                    description="No hypervisor destination nodes were returned by the panel API.",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        view = StaffRegiveInteractiveView(
            admin=interaction.user,
            target_user=user,
            archives=archives,
            nodes=nodes,
            channel=interaction.channel,
            is_public_channel=False,
        )
        view.message = await interaction.followup.send(embed=view.build_preview_embed(), view=view, ephemeral=True, wait=True)

    @commands.command(name="re-give")
    async def regive_prefix_cmd(self, ctx: commands.Context, user: Optional[discord.Member] = None) -> None:
        """Internal command: vdb re-give @user or !re-give @user"""
        if not is_admin_member(ctx.author, ctx.guild, self.bot):
            await ctx.send("❌ Access Denied.", delete_after=5)
            return

        if not user:
            await ctx.send("❌ Usage: `vdb re-give @user` or `!re-give @user`", delete_after=10)
            return

        rule_status = await panel_api.get_regive_rule_status()
        if not rule_status.get("ok") or not rule_status.get("active"):
            await ctx.send("❌ This service is currently unavailable.", delete_after=10)
            return

        history_res = await panel_api.get_user_regive_history(str(user.id))
        if history_res.get("ok") is False:
            await ctx.send(f"⚠️ Failed to load history: `{history_res.get('error', 'API error')}`", delete_after=10)
            return

        archives = history_res.get("archives") or []
        if not archives:
            await ctx.send(f"❌ No previous VPS deletion records found for {user.mention}.", delete_after=10)
            return

        nodes = await panel_api.get_relocation_nodes(include_all=True)
        if not nodes:
            await ctx.send("❌ No hypervisor nodes available.", delete_after=10)
            return

        view = StaffRegiveInteractiveView(
            admin=ctx.author,
            target_user=user,
            archives=archives,
            nodes=nodes,
            channel=ctx.channel,
            is_public_channel=True,
        )
        view.message = await ctx.send(embed=view.build_preview_embed(), view=view)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(RegiveCog(bot))
