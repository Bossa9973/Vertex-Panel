"""
cogs/redeploy.py — Global VM Redeployment & Restoration (/restore-vm & vdb vm-global-redeploy)
"""
from __future__ import annotations

import time
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from utils.formatting import format_date, safe_float, safe_int, safe_str
from utils.permissions import is_head_admin_or_owner, is_staff_or_admin, log_to_channel
from utils.views import BaseSafeModal, BaseSafeView


class RedeployActiveStatusView(BaseSafeView):
    """Displayed to Head Admin / Owner when an active redeployment rule is currently running."""

    def __init__(self, admin: Union[discord.Member, discord.User], rule: dict, nodes: list[dict]):
        super().__init__(timeout=300)
        self.admin = admin
        self.rule = rule
        self.nodes = nodes

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id and not is_head_admin_or_owner(interaction.user, interaction.guild):
            return await self.deny_interaction(interaction, "❌ This administrative session belongs to another operator.")
        return True

    @discord.ui.button(label="🛑 End Active Program", style=discord.ButtonStyle.danger, emoji="🛑")
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        prev_states = self.snapshot_disabled_states()
        self.disable_all()
        await interaction.response.edit_message(view=self)

        res = await panel_api.cancel_redeploy_rule(str(interaction.user.id))
        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            await interaction.edit_original_response(view=self)
            await interaction.followup.send(f"❌ Failed to deactivate rule: `{res.get('error')}`", ephemeral=True)
            return

        deactivated_embed = discord.Embed(
            title="🛑 Platform Redeployment Program Deactivated",
            description=f"The active redeployment program has been terminated by {interaction.user.mention}. Staff can no longer execute `/restore-vm`.",
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        deactivated_embed.set_footer(text="Vertex Infrastructure • Operations Control")
        await interaction.edit_original_response(embed=deactivated_embed, view=None)

        log_embed = discord.Embed(
            title="🛑 [Audit Log] Global Redeployment Program Terminated",
            description=f"Terminated by {interaction.user.mention} (`{interaction.user.id}`).",
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="⚙️ Configure New Program", style=discord.ButtonStyle.primary, emoji="🔄")
    async def btn_reconfigure(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        wizard_view = RedeploySetupWizardView(interaction.user, self.nodes)
        wizard_view.message = self.message
        wizard_embed = wizard_view.build_setup_embed()
        await interaction.response.edit_message(embed=wizard_embed, view=wizard_view)
        self.stop()


class RedeployConfigModal(BaseSafeModal):
    def __init__(self, mode: str, on_submit_callback):
        super().__init__(title="Redeployment Window & Duration")
        self.mode = mode
        self.on_submit_callback = on_submit_callback

        if mode == "extended":
            self.extra_days_input = discord.ui.TextInput(
                label="Extra Days to Grant (e.g. 3)",
                placeholder="3",
                default="3",
                min_length=1,
                max_length=3,
                required=True,
            )
            self.add_item(self.extra_days_input)

        self.duration_hours_input = discord.ui.TextInput(
            label="Program Validity Window in Hours (e.g. 48)",
            placeholder="48",
            default="48",
            min_length=1,
            max_length=4,
            required=True,
        )
        self.add_item(self.duration_hours_input)

    async def on_submit(self, interaction: discord.Interaction) -> None:
        try:
            extra_days = int(self.extra_days_input.value.strip()) if self.mode == "extended" else 0
            if extra_days < 0 or extra_days > 365:
                await interaction.response.send_message("❌ Extra days must be between 0 and 365.", ephemeral=True)
                return
        except ValueError:
            await interaction.response.send_message("❌ Please enter a valid number for extra days.", ephemeral=True)
            return

        try:
            duration_hours = int(self.duration_hours_input.value.strip())
            if duration_hours < 1 or duration_hours > 720:
                await interaction.response.send_message("❌ Validity duration must be between 1 and 720 hours.", ephemeral=True)
                return
        except ValueError:
            await interaction.response.send_message("❌ Please enter a valid number of hours.", ephemeral=True)
            return

        await self.on_submit_callback(interaction, self.mode, extra_days, duration_hours)


class RedeployReviewActivateView(BaseSafeView):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        source_node_ids: list[int],
        source_node_names: list[str],
        target_node_id: int,
        target_node_name: str,
        mode: str,
        extra_days: int,
        duration_hours: int,
        channel: discord.abc.Messageable,
    ):
        super().__init__(timeout=180)
        self.admin = admin
        self.source_node_ids = source_node_ids
        self.source_node_names = source_node_names
        self.target_node_id = target_node_id
        self.target_node_name = target_node_name
        self.mode = mode
        self.extra_days = extra_days
        self.duration_hours = duration_hours
        self.channel = channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ This administrative session belongs to another operator.")
        return True

    @discord.ui.button(label="✅ Activate Program Rule", style=discord.ButtonStyle.success, emoji="🚀")
    async def btn_activate(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        prev_states = self.snapshot_disabled_states()
        self.disable_all()
        await interaction.response.edit_message(view=self)

        res = await panel_api.save_redeploy_rule(
            source_node_ids=self.source_node_ids,
            target_node_id=self.target_node_id,
            mode=self.mode,
            extra_days=self.extra_days,
            valid_duration_hours=self.duration_hours,
            admin_discord_id=str(self.admin.id),
        )

        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            await interaction.edit_original_response(view=self)
            await interaction.followup.send(f"❌ Failed to activate rule: `{res.get('error')}`", ephemeral=True)
            return

        mode_desc = f"Extended Time (+{self.extra_days} days & Shrinkme Reset)" if self.mode == "extended" else "Standard Redeploy (Original Expiry Preserved)"
        now_ts = int(time.time())
        expires_ts = now_ts + (self.duration_hours * 3600)

        active_embed = discord.Embed(
            title="✅ Platform Redeployment Program Activated",
            description=(
                "The redeployment rule has been stored in the infrastructure database.\n\n"
                f"• **Source Node(s):** `{', '.join(self.source_node_names)}`\n"
                f"• **Destination Node:** `{self.target_node_name}`\n"
                f"• **Policy:** `{mode_desc}`\n"
                f"• **Valid Window:** `{self.duration_hours} hours` (Expires <t:{expires_ts}:R>)\n\n"
                "Staff members with the staff role can now execute `/restore-vm @user` to migrate virtual machines."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        active_embed.set_footer(text="Vertex Infrastructure • Redeployment Engine")
        await interaction.edit_original_response(embed=active_embed, view=None)

        log_embed = discord.Embed(
            title="📋 [Audit Log] Global Redeployment Program Activated",
            description=(
                f"**Operator:** {self.admin.mention} (`{self.admin.id}`)\n"
                f"**Source Node(s):** `{', '.join(self.source_node_names)}`\n"
                f"**Destination Node:** `{self.target_node_name}`\n"
                f"**Mode:** `{self.mode}` (+{self.extra_days} days)\n"
                f"**Window Duration:** `{self.duration_hours} hours` (Expires <t:{expires_ts}:F>)"
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_cancel_review(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        cancel_embed = discord.Embed(
            title="❌ Setup Cancelled",
            description="Redeployment program configuration was cancelled.",
            color=0x6B7280,
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)
        self.stop()


class RedeploySetupWizardView(BaseSafeView):
    """Interactive wizard allowing Head Admin to configure source and target nodes and mode."""

    def __init__(self, admin: Union[discord.Member, discord.User], nodes: list[dict]):
        super().__init__(timeout=300)
        self.admin = admin
        self.nodes = nodes
        self.selected_source_ids: list[int] = []
        self.selected_target_id: Optional[int] = None

        src_options = []
        dst_options = []
        for n in nodes[:25]:
            n_id = str(n.get("id"))
            n_name = safe_str(n.get("name") or f"Node #{n_id}")
            n_fqdn = safe_str(n.get("fqdn") or "N/A")
            src_options.append(discord.SelectOption(label=n_name[:100], description=n_fqdn[:100], value=n_id))
            dst_options.append(discord.SelectOption(label=n_name[:100], description=n_fqdn[:100], value=n_id))

        self.src_select = discord.ui.Select(
            placeholder="Step 1: Select Affected Source Node(s)...",
            options=src_options,
            min_values=1,
            max_values=min(len(src_options), 10),
            row=0,
        )
        self.src_select.callback = self.on_source_selected
        self.add_item(self.src_select)

        self.dst_select = discord.ui.Select(
            placeholder="Step 2: Select Target Destination Node...",
            options=dst_options,
            min_values=1,
            max_values=1,
            row=1,
        )
        self.dst_select.callback = self.on_target_selected
        self.add_item(self.dst_select)

    def build_setup_embed(self) -> discord.Embed:
        src_names = [safe_str(n.get("name")) for n in self.nodes if safe_int(n.get("id")) in self.selected_source_ids]
        dst_node = next((n for n in self.nodes if safe_int(n.get("id")) == self.selected_target_id), None)
        dst_name = safe_str(dst_node.get("name")) if dst_node else "Not selected"
        src_str = ", ".join(src_names) if src_names else "Not selected"

        embed = discord.Embed(
            title="📦 Platform Redeployment Program Setup",
            description=(
                "Configure a node migration and restoration policy.\n\n"
                f"**Step 1 — Source Node(s):** `{src_str}`\n"
                f"**Step 2 — Destination Node:** `{dst_name}`\n"
                "**Step 3:** Choose your desired redeployment mode below."
                + (f"\n*(Showing first 25 of {len(self.nodes)} nodes)*" if len(self.nodes) > 25 else "")
            ),
            color=0x3B82F6,
        )
        embed.set_footer(text="Step 1–2: Select nodes • Step 3: Choose mode")
        return embed

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ This administrative session belongs to another operator.")
        return True

    async def on_source_selected(self, interaction: discord.Interaction) -> None:
        self.selected_source_ids = [safe_int(v) for v in self.src_select.values]
        for opt in self.src_select.options:
            opt.default = safe_int(opt.value) in self.selected_source_ids
        await interaction.response.edit_message(embed=self.build_setup_embed(), view=self)

    async def on_target_selected(self, interaction: discord.Interaction) -> None:
        self.selected_target_id = safe_int(self.dst_select.values[0])
        for opt in self.dst_select.options:
            opt.default = safe_int(opt.value) == self.selected_target_id
        await interaction.response.edit_message(embed=self.build_setup_embed(), view=self)

    def _validate_selections(self) -> Optional[str]:
        if not self.selected_source_ids:
            return "Please select at least one source node in Step 1."
        if not self.selected_target_id:
            return "Please select a destination target node in Step 2."
        if self.selected_target_id in self.selected_source_ids:
            return "The destination node cannot be one of the source nodes."
        return None

    @discord.ui.button(label="➕ Extended Time + Reset Shrinkme", style=discord.ButtonStyle.success, emoji="⏱️", row=2)
    async def btn_extended(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        err = self._validate_selections()
        if err:
            await interaction.response.send_message(f"❌ {err}", ephemeral=True)
            return
        await interaction.response.send_modal(RedeployConfigModal("extended", self.on_modal_submit))

    @discord.ui.button(label="Standard Redeploy (No Extra Time)", style=discord.ButtonStyle.secondary, emoji="🔄", row=2)
    async def btn_standard(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        err = self._validate_selections()
        if err:
            await interaction.response.send_message(f"❌ {err}", ephemeral=True)
            return
        await interaction.response.send_modal(RedeployConfigModal("standard", self.on_modal_submit))

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.danger, row=2)
    async def btn_cancel_wizard(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.edit_message(
            embed=discord.Embed(title="❌ Setup Cancelled", description="Redeployment program configuration was cancelled.", color=0x6B7280),
            view=None,
        )
        self.stop()

    async def on_modal_submit(self, interaction: discord.Interaction, mode: str, extra_days: int, duration_hours: int) -> None:
        src_names = [safe_str(n.get("name")) for n in self.nodes if safe_int(n.get("id")) in self.selected_source_ids]
        target_node = next((n for n in self.nodes if safe_int(n.get("id")) == self.selected_target_id), None)
        dst_name = safe_str(target_node.get("name") if target_node else f"Node #{self.selected_target_id}")

        mode_title = f"Extended Time (+{extra_days} extra days & Shrinkme Reset)" if mode == "extended" else "Standard Redeploy (Original Expiry Preserved)"
        now_ts = int(time.time())
        expires_ts = now_ts + (duration_hours * 3600)

        review_embed = discord.Embed(
            title="📋 Review Redeployment Program Configuration",
            description=(
                "Please verify the configuration parameters below before activating this rule:\n\n"
                f"• **Source Node(s):** `{', '.join(src_names)}`\n"
                f"• **Destination Node:** `{dst_name}`\n"
                f"• **Policy Mode:** `{mode_title}`\n"
                f"• **Program Duration:** `{duration_hours} hours` (Expires <t:{expires_ts}:R>)\n"
                "• **Shrinkme Reset:** " + ("`Yes (72h cycle for free tier)`" if mode == "extended" else "`No (Original timer preserved)`") + "\n\n"
                "When activated, staff members can use `/restore-vm @user` to redeploy virtual machines residing on the specified source nodes."
            ),
            color=0x3B82F6,
        )
        review_embed.set_footer(text="Step 3 of 3 • Review and confirm activation")

        review_view = RedeployReviewActivateView(
            admin=self.admin,
            source_node_ids=self.selected_source_ids,
            source_node_names=src_names,
            target_node_id=self.selected_target_id or 0,
            target_node_name=dst_name,
            mode=mode,
            extra_days=extra_days,
            duration_hours=duration_hours,
            channel=interaction.channel,
        )
        review_view.message = self.message
        await interaction.response.edit_message(embed=review_embed, view=review_view)
        self.stop()


class UserRestoreConfirmView(BaseSafeView):
    """Public confirmation view sent in channel tagging the VM owner."""

    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        target_node_name: str,
        channel: discord.abc.Messageable,
    ):
        super().__init__(timeout=600)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.target_node_name = target_node_name
        self.channel = channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id not in (self.target_user.id, self.admin.id):
            return await self.deny_interaction(
                interaction,
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
            )
        return True

    @discord.ui.button(label="✅ Authorize Redeployment", style=discord.ButtonStyle.success, emoji="📦")
    async def btn_confirm_restore(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        if interaction.user.id != self.target_user.id:
            await interaction.response.send_message(
                f"❌ Only the VM owner ({self.target_user.mention}) may authorize redeployment.",
                ephemeral=True,
            )
            return

        self.disable_all()
        srv_name = safe_str(self.server.get("name") or "VPS Instance")
        vmid = safe_str(self.server.get("vmid") or self.server.get("id") or "N/A")

        progress_embed = discord.Embed(
            title="⏳ Redeploying Virtual Machine...",
            description=(
                f"**Owner:** {self.target_user.mention}\n"
                f"**VM:** **{srv_name}** (`#{vmid}`)\n\n"
                f"• Recreating virtual machine on `{self.target_node_name}`.\n"
                "• Configuring network allocations and system parameters.\n"
                "• Applying updated expiration policy.\n\n"
                "Please stand by. This takes 10–30 seconds."
            ),
            color=0x3B82F6,
        )
        await interaction.response.edit_message(embed=progress_embed, view=self)

        srv_id = str(self.server.get("id") or self.server.get("vmid"))
        res = await panel_api.redeploy_vm_direct(
            server_id=srv_id,
            admin_discord_id=str(self.admin.id),
            user_discord_id=str(self.target_user.id),
        )

        if not res.get("ok"):
            err_msg = res.get("error", "Unknown hypervisor or database error occurred.")
            fail_embed = discord.Embed(
                title="❌ Redeployment Failed",
                description=f"An error occurred during redeployment: `{err_msg}`\nPlease notify staff.",
                color=0xEF4444,
            )
            try:
                await interaction.edit_original_response(embed=fail_embed, view=None)
            except Exception:
                await self.channel.send(embed=fail_embed)
            self.stop()
            return

        new_vmid = safe_str(res.get("new_vmid") or "N/A")
        new_ip = safe_str(res.get("new_ip") or "N/A")
        old_ip = safe_str(res.get("old_ip") or "N/A")
        target_loc = safe_str(res.get("target_location") or self.target_node_name)
        expires_at = format_date(res.get("expires_at"), default="No Expiry")
        new_password = res.get("new_password")
        mode = res.get("mode", "standard")
        extra_days = res.get("extra_days", 0)

        dm_sent = False
        try:
            dm_desc = (
                f"Your virtual machine **{srv_name}** has been redeployed to **{self.target_node_name}** (`{target_loc}`).\n\n"
                f"• **IP Address:** `{new_ip}`\n"
                f"• **VMID:** `#{new_vmid}`\n"
                f"• **Expiration Date:** `{expires_at}`\n"
            )
            if new_password:
                dm_desc += (
                    f"\n🔑 **New OS Root Password:** ||`{new_password}`||\n"
                    "*(A fresh OS template was applied. Please sign in via SSH or console and set your preferred configuration).* \n"
                )
            if old_ip and old_ip != new_ip and old_ip != "N/A":
                dm_desc += f"\n⚠️ **Notice:** Please update any DNS records or SSH configs pointing to your previous IP (`{old_ip}`)."

            dm_embed = discord.Embed(title="📦 Cloud VPS Redeployment Complete", description=dm_desc, color=0x22C55E)
            dm_embed.set_footer(text="Vertex Cloud Infrastructure")
            await self.target_user.send(embed=dm_embed)
            dm_sent = True
        except Exception as e:
            print(f"[restore-vm] Could not send DM to {self.target_user.id}: {e}")

        dm_note = (
            f"Connection credentials have been dispatched to {self.target_user.mention} via direct message."
            if dm_sent
            else f"⚠️ Could not DM {self.target_user.mention} (DMs closed) — please check the Vertex Panel dashboard for IP and credentials."
        )

        done_embed = discord.Embed(
            title="✅ Virtual Machine Redeployed Successfully",
            description=(
                f"Virtual machine **{srv_name}** has been redeployed for {self.target_user.mention}.\n\n"
                f"• **Destination Node:** `{self.target_node_name}` (`{target_loc}`)\n"
                f"• **New VMID:** `#{new_vmid}`\n"
                f"• **Expiration Date:** `{expires_at}`\n\n"
                f"{dm_note}"
            ),
            color=0x22C55E,
        )
        done_embed.set_footer(text="Vertex Infrastructure • Redeployment Engine")

        try:
            await interaction.edit_original_response(embed=done_embed, view=None)
        except Exception:
            await self.channel.send(embed=done_embed)

        log_embed = discord.Embed(
            title="📦 [Audit Log] Virtual Machine Redeployed",
            description=(
                f"**VM Name:** `{srv_name}`\n"
                f"**Owner:** {self.target_user.mention} (`{self.target_user.id}`)\n"
                f"**Staff Member:** {self.admin.mention} (`{self.admin.id}`)\n"
                f"**Old VMID / New VMID:** `#{vmid}` ➔ `#{new_vmid}`\n"
                f"**Source IP / Destination IP:** `{old_ip}` ➔ `{new_ip}`\n"
                f"**Destination Node:** `{self.target_node_name}` (`{target_loc}`)\n"
                f"**Mode:** `{mode}` (+{extra_days} days)\n"
                f"**Updated Expiration:** `{expires_at}`\n"
                f"**DM Delivered:** `{dm_sent}`\n"
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.set_footer(text="Vertex Audit Logger • Direct Redeploy")
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_decline_restore(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        cancel_embed = discord.Embed(
            title="❌ Redeployment Cancelled",
            description=f"The redeployment request for **{self.server.get('name')}** was cancelled by {interaction.user.mention}.",
            color=0x6B7280,
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)
        self.stop()


class StaffRestoreSelectView(BaseSafeView):
    """Displayed to staff member to select which user VM to redeploy."""

    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        servers: list[dict],
        rule: dict,
        channel: discord.abc.Messageable,
    ):
        super().__init__(timeout=180)
        self.admin = admin
        self.target_user = target_user
        self.servers = servers
        self.rule = rule
        self.channel = channel
        self.selected_server: Optional[dict] = servers[0] if servers else None

        options = []
        for idx, srv in enumerate(servers[:25]):
            srv_name = safe_str(srv.get("name") or f"Server-{idx+1}")
            vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
            node = safe_str(srv.get("node_name") or "Source")
            specs = f"{safe_float(srv.get('cpu_cores', 1)):g}vCPU | {safe_int(srv.get('memory_mb'))}MB | {node}"
            options.append(
                discord.SelectOption(
                    label=f"{srv_name} (VMID: #{vmid})"[:100],
                    description=specs[:100],
                    value=str(srv.get("id") or srv.get("vmid")),
                    default=(idx == 0),
                )
            )

        self.select_menu = discord.ui.Select(
            placeholder="Select Virtual Machine to Redeploy...",
            options=options,
            min_values=1,
            max_values=1,
        )
        self.select_menu.callback = self.on_vm_selected
        self.add_item(self.select_menu)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ This administrative session belongs to another operator.")
        return True

    async def on_vm_selected(self, interaction: discord.Interaction) -> None:
        selected_id = self.select_menu.values[0]
        self.selected_server = next(
            (s for s in self.servers if str(s.get("id")) == selected_id or str(s.get("vmid")) == selected_id),
            None,
        )
        for opt in self.select_menu.options:
            opt.default = opt.value == selected_id
        await self.update_overview(interaction)

    async def update_overview(self, interaction: discord.Interaction) -> None:
        if not self.selected_server:
            return
        srv = self.selected_server
        srv_name = safe_str(srv.get("name") or "VPS Instance")
        vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
        node_name = safe_str(srv.get("node_name") or "Source Node")
        node_ip = safe_str(srv.get("ip") or "N/A")
        target_node_name = safe_str(self.rule.get("target_node_name") or "Target Node")
        cpu = safe_float(srv.get("cpu_cores", 1))
        ram = safe_int(srv.get("memory_mb"))
        disk = safe_int(srv.get("disk_mb"))
        expiry = format_date(srv.get("expires_at"), default="No Expiry")
        mode = self.rule.get("mode", "standard")
        extra_days = self.rule.get("extra_days", 0)

        preview_embed = discord.Embed(
            title=f"📦 Redeploy Selection // {srv_name}",
            description=(
                f"Selected virtual machine owned by {self.target_user.mention}:\n\n"
                f"• **Current Instance:** `{srv_name}` (VMID: `#{vmid}`)\n"
                f"• **Current Location:** `{node_name}` (`{node_ip}`)\n"
                f"• **Destination Node:** `{target_node_name}`\n"
                f"• **Specifications:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk`\n"
                f"• **Current Expiry:** `{expiry}`\n"
                "• **Program Policy:** " + (f"`Extended (+{extra_days} extra days & Shrinkme Reset)`" if mode == "extended" else "`Standard (Preserve Expiry)`") + "\n\n"
                f"Click **Dispatch Request to Channel** to send the authorization prompt to {self.target_user.mention}."
            ),
            color=0x3B82F6,
        )
        preview_embed.set_footer(text="Staff Step 1 • Verify specifications before dispatching")
        await interaction.response.edit_message(embed=preview_embed, view=self)

    @discord.ui.button(label="📤 Dispatch Request to Channel", style=discord.ButtonStyle.primary, emoji="📤", row=1)
    async def btn_dispatch(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        if not self.selected_server:
            await interaction.response.send_message("❌ Please select a server first.", ephemeral=True)
            return

        srv = self.selected_server
        srv_name = safe_str(srv.get("name") or "VPS Instance")
        vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
        node_name = safe_str(srv.get("node_name") or "Source Node")
        src_loc = safe_str(srv.get("location") or srv.get("location_name") or node_name)
        target_node_name = safe_str(self.rule.get("target_node_name") or "Target Node")
        expiry = format_date(srv.get("expires_at"), default="No Expiry")
        mode = self.rule.get("mode", "standard")
        extra_days = self.rule.get("extra_days", 0)

        public_embed = discord.Embed(
            title="📦 Virtual Machine Redeployment Authorization",
            description=(
                f"Staff member {self.admin.mention} has initiated a redeployment for your virtual machine to `{target_node_name}`.\n\n"
                f"• **Virtual Machine:** `{srv_name}` (VMID: `#{vmid}`)\n"
                f"• **Current Location:** `{src_loc}` (`{node_name}`)\n"
                f"• **Destination Node:** `{target_node_name}`\n"
                f"• **Current Expiration:** `{expiry}`\n"
                "• **Policy:** " + (f"Extended time (+{extra_days} extra days added to expiry & fresh 72h cycle for free tier)" if mode == "extended" else "Original expiration date strictly preserved") + "\n\n"
                f"A fresh OS template matching your current distribution will be provisioned on `{target_node_name}`.\n"
                "Please review the specifications and authorize the redeployment below:"
            ),
            color=0x3B82F6,
            timestamp=discord.utils.utcnow(),
        )
        public_embed.add_field(name="Authorized Owner", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        public_embed.add_field(name="Initiated By Staff", value=f"{self.admin.mention}", inline=True)
        public_embed.set_footer(text="Owner Authorization Required • Vertex Infrastructure")

        user_confirm_view = UserRestoreConfirmView(
            admin=self.admin,
            target_user=self.target_user,
            server=srv,
            target_node_name=target_node_name,
            channel=self.channel,
        )

        await interaction.response.defer()
        try:
            sent_msg = await self.channel.send(
                content=f"{self.target_user.mention}",
                embed=public_embed,
                view=user_confirm_view,
            )
            user_confirm_view.message = sent_msg
        except Exception as e:
            await interaction.followup.send(
                f"❌ Failed to post redeployment prompt in {self.channel.mention}: `{e}`",
                ephemeral=True,
            )
            return

        await interaction.edit_original_response(
            embed=discord.Embed(
                title="✅ Redeployment Request Dispatched",
                description=f"Official authorization prompt posted in {self.channel.mention} for {self.target_user.mention}.",
                color=0x22C55E,
            ),
            view=None,
        )
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=1)
    async def btn_cancel_select(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.edit_message(
            embed=discord.Embed(title="❌ Cancelled", description="Redeployment workflow was cancelled.", color=0x6B7280),
            view=None,
        )
        self.stop()


class RedeployCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @commands.command(name="vm-global-redeploy")
    async def vm_global_redeploy_cmd(self, ctx: commands.Context) -> None:
        """Invocation: vdb vm-global-redeploy or !vm-global-redeploy"""
        if not is_head_admin_or_owner(ctx.author, ctx.guild):
            await ctx.send("❌ Access Denied. This command is restricted to the Server Owner and Head Administrators.", delete_after=10)
            return

        rule_status = await panel_api.get_redeploy_rule_status()
        active_rule = rule_status.get("rule") if rule_status.get("active") else None

        nodes = await panel_api.get_relocation_nodes(include_all=True)
        if not nodes:
            await ctx.send("❌ No hypervisor nodes were returned by the panel. Please verify node connectivity.", delete_after=10)
            return

        if active_rule:
            source_names = active_rule.get("source_node_names") or []
            target_name = active_rule.get("target_node_name") or "Target Node"
            mode = active_rule.get("mode", "standard")
            extra_days = active_rule.get("extra_days", 0)
            mode_title = f"Extended Time (+{extra_days}d & Shrinkme Reset)" if mode == "extended" else "Standard (Preserve Expiry)"
            remaining_sec = safe_int(active_rule.get("remaining_seconds", 0))
            rem_hours = remaining_sec // 3600
            rem_min = (remaining_sec % 3600) // 60
            valid_until_ts = int(time.time() + remaining_sec) if remaining_sec > 0 else int(time.time())

            embed = discord.Embed(
                title="📦 Platform Redeployment Program // Active Status",
                description=(
                    "A global VM redeployment rule is currently in effect.\n\n"
                    f"• **Source Node(s):** `{', '.join(source_names)}`\n"
                    f"• **Destination Node:** `{target_name}`\n"
                    f"• **Policy Mode:** `{mode_title}`\n"
                    f"• **Time Remaining:** `{rem_hours}h {rem_min}m` (Expires <t:{valid_until_ts}:R>)\n\n"
                    "Staff members can use `/restore-vm @user` to migrate virtual machines."
                ),
                color=0x22C55E,
            )
            embed.set_footer(text="Head Admin Operations • Manage Active Program")
            view = RedeployActiveStatusView(admin=ctx.author, rule=active_rule, nodes=nodes)
            view.message = await ctx.send(embed=embed, view=view)
        else:
            wizard_view = RedeploySetupWizardView(admin=ctx.author, nodes=nodes)
            wizard_view.message = await ctx.send(embed=wizard_view.build_setup_embed(), view=wizard_view)

    @app_commands.command(name="restore-vm", description="Staff tool: Restore and redeploy a user VM under the active program (Staff / Admin)")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def restore_vm_cmd(self, interaction: discord.Interaction, user: Union[discord.Member, discord.User]) -> None:
        if not is_staff_or_admin(interaction, self.bot):
            await interaction.response.send_message("❌ Access Denied. This command is restricted to staff members.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        rule_status = await panel_api.get_redeploy_rule_status()
        if not rule_status.get("ok") or not rule_status.get("active"):
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ No Active Program",
                    description="There is currently no active redeployment program running on the infrastructure.",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        rule = rule_status.get("rule") or {}
        source_node_ids = set(rule.get("source_node_ids") or [])
        source_node_names = set(rule.get("source_node_names") or [])

        user_history_data = await panel_api.get_user_history(str(user.id))
        if not user_history_data.get("ok"):
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ User Not Found",
                    description=f"Could not find panel account or activity records for {user.mention} (`{user.id}`).",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        all_servers = user_history_data.get("owned_servers") or []
        if not all_servers:
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ No Virtual Machines Found",
                    description=f"User {user.mention} does not own any virtual machine instances on the panel.",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        eligible_servers = [
            s for s in all_servers if s.get("node_id") in source_node_ids or s.get("node_name") in source_node_names
        ]
        if not eligible_servers:
            src_list_str = ", ".join(rule.get("source_node_names") or ["Designated Source Nodes"])
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ No Eligible Virtual Machines",
                    description=(
                        f"User {user.mention} has **{len(all_servers)} virtual machine(s)**, but none reside on "
                        f"the designated source nodes for this program (`{src_list_str}`)."
                    ),
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        staff_view = StaffRestoreSelectView(
            admin=interaction.user,
            target_user=user,
            servers=eligible_servers,
            rule=rule,
            channel=interaction.channel,
        )

        srv = eligible_servers[0]
        srv_name = safe_str(srv.get("name") or "VPS Instance")
        vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
        node_name = safe_str(srv.get("node_name") or "Source Node")
        node_ip = safe_str(srv.get("ip") or "N/A")
        target_node_name = safe_str(rule.get("target_node_name") or "Target Node")
        cpu = safe_float(srv.get("cpu_cores", 1))
        ram = safe_int(srv.get("memory_mb"))
        disk = safe_int(srv.get("disk_mb"))
        expiry = format_date(srv.get("expires_at"), default="No Expiry")
        mode = rule.get("mode", "standard")
        extra_days = rule.get("extra_days", 0)

        overview_embed = discord.Embed(
            title=f"📦 VM Redeployment Selection // User: {user.display_name}",
            description=(
                f"Found **{len(eligible_servers)} eligible virtual machine(s)** owned by {user.mention}.\n\n"
                f"• **Selected VM:** `{srv_name}` (VMID: `#{vmid}`)\n"
                f"• **Current Location:** `{node_name}` (`{node_ip}`)\n"
                f"• **Destination Node:** `{target_node_name}`\n"
                f"• **Specifications:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk`\n"
                f"• **Current Expiry:** `{expiry}`\n"
                "• **Policy Mode:** " + (f"`Extended (+{extra_days} extra days & Shrinkme Reset)`" if mode == "extended" else "`Standard (Preserve Expiry)`") + "\n\n"
                "Select a VM from the dropdown below or click **Dispatch Request to Channel** to request owner authorization."
            ),
            color=0x3B82F6,
        )
        overview_embed.set_footer(text="Staff Step 1: Visible only to staff • Select VM to dispatch")
        staff_view.message = await interaction.followup.send(embed=overview_embed, view=staff_view, ephemeral=True, wait=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(RedeployCog(bot))
