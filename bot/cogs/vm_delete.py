"""
cogs/vm_delete.py — Staff VM Deletion Workflow (/vm-delete)
"""
from __future__ import annotations

import datetime
import io
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from templates.deletion_transcript import generate_deletion_transcript_html
from utils.formatting import escape_codeblock, format_date, safe_float, safe_int, safe_str, truncate_text
from utils.permissions import is_admin, log_to_channel
from utils.views import BaseSafeModal, BaseSafeView


class VmDeleteWrittenModal(BaseSafeModal):
    def __init__(self, expected_vmid: str, on_success_callback):
        short_vmid = truncate_text(str(expected_vmid).strip(), 20)
        super().__init__(title=f"Confirm Delete: VM {short_vmid}"[:45])
        self.expected_vmid = str(expected_vmid).strip()
        self.on_success_callback = on_success_callback

        expected_phrase = f"I agree to vm {self.expected_vmid} deletion"
        self.agreement_input = discord.ui.TextInput(
            label="Type the exact confirmation phrase",
            placeholder=truncate_text(expected_phrase, 100),
            min_length=12,
            max_length=100,
            required=True,
        )
        self.add_item(self.agreement_input)

    async def on_submit(self, interaction: discord.Interaction) -> None:
        entered_text = self.agreement_input.value.strip()
        expected_text = f"I agree to vm {self.expected_vmid} deletion"

        if entered_text.lower() != expected_text.lower():
            err_msg = (
                "❌ **Confirmation phrase mismatch!**\n\n"
                f"You entered:\n```\n{escape_codeblock(entered_text)}\n```\n"
                f"Expected exact phrase:\n```\n{escape_codeblock(expected_text)}\n```\n"
                "Please click the button again and type the exact required phrase."
            )
            await interaction.response.send_message(err_msg, ephemeral=True)
            return

        await self.on_success_callback(interaction, entered_text)


class DoubleConfirmView(BaseSafeView):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        user_history: dict,
        channel: discord.abc.Messageable,
        step1_time: str,
        prompt_message: Optional[discord.Message] = None,
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.user_history = user_history
        self.channel = channel
        self.step1_time = step1_time
        self.message = prompt_message
        self._processing = False

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.target_user.id:
            return await self.deny_interaction(
                interaction,
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
            )
        return True

    @discord.ui.button(label="⚠️ I Understand & Agree to Proceed", style=discord.ButtonStyle.danger, emoji="⚡")
    async def btn_proceed(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        if self._processing:
            await interaction.response.send_message("⏳ Deletion is already in progress.", ephemeral=True)
            return

        step2_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        vmid = str(self.server.get("vmid") or self.server.get("id") or "N/A")

        async def on_modal_submit(modal_interaction: discord.Interaction, written_text: str) -> None:
            if self._processing:
                await modal_interaction.response.send_message("⏳ Deletion is already in progress.", ephemeral=True)
                return
            self._processing = True

            # Defer immediately before REST calls so Discord's 3s interaction window never expires
            await modal_interaction.response.defer()

            # Disable the channel prompt buttons immediately so the user cannot re-click
            self.disable_all()
            if self.message is not None:
                try:
                    await self.message.edit(view=self)
                except Exception:
                    pass

            step3_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

            srv_id = str(self.server.get("id") or self.server.get("vmid"))
            res = await panel_api.delete_vm(
                server_id=srv_id,
                admin_discord_id=str(self.admin.id),
                user_discord_id=str(self.target_user.id),
            )
            completed_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

            if not res.get("ok"):
                self._processing = False
                err_embed = discord.Embed(
                    title="❌ VM Deletion Failed",
                    description=f"An error occurred while deleting the VM: `{res.get('error', 'Unknown hypervisor/database error')}`\nPlease contact administrator.",
                    color=0xEF4444,
                )
                try:
                    await modal_interaction.edit_original_response(embed=err_embed, view=None)
                except Exception:
                    await self.channel.send(embed=err_embed)
                return

            deletion_method = res.get("method", "standard")
            srv_info = res.get("server") or self.server

            srv_name = safe_str(srv_info.get("name") or self.server.get("name") or "VPS Instance")
            node_name = safe_str(srv_info.get("node_name") or self.server.get("node_name") or "Primary Node")
            node_ip = safe_str(srv_info.get("ip") or self.server.get("ip") or "N/A")
            cpu_cores = safe_float(srv_info.get("cpu_cores") or self.server.get("cpu_cores", 1))
            ram_mb = safe_int(srv_info.get("memory_mb") or self.server.get("memory_mb"))
            disk_mb = safe_int(srv_info.get("disk_mb") or self.server.get("disk_mb"))
            specs_str = f"{cpu_cores:g} vCPU | {ram_mb:,} MB RAM | {disk_mb:,} MB Storage"

            u_data = self.user_history.get("user") or {}
            user_email = safe_str(u_data.get("email") or srv_info.get("owner_email") or "Not Linked")
            guild_name = getattr(interaction.guild, "name", "Vertex Community")
            channel_name = getattr(interaction.channel, "name", "vm-delete")

            transcript_html = generate_deletion_transcript_html(
                vmid=vmid,
                server_name=srv_name,
                node_name=node_name,
                node_ip=node_ip,
                specs_str=specs_str,
                admin_name=self.admin.display_name,
                admin_id=str(self.admin.id),
                user_name=self.target_user.display_name,
                user_id=str(self.target_user.id),
                user_email=user_email,
                guild_name=guild_name,
                channel_name=channel_name,
                written_message=written_text,
                deletion_method="Standard Hypervisor Uninstall" if "standard" in deletion_method else "Automatic Database Wipe Fallback",
                step1_time=self.step1_time,
                step2_time=step2_time,
                step3_time=step3_time,
                completed_time=completed_time,
            )

            transcript_bytes = transcript_html.encode("utf-8")
            dm_file = discord.File(fp=io.BytesIO(transcript_bytes), filename=f"vm-{vmid}-deletion-transcript.html")
            audit_file = discord.File(fp=io.BytesIO(transcript_bytes), filename=f"vm-{vmid}-deletion-transcript.html")

            dm_sent = False
            try:
                dm_embed = discord.Embed(
                    title="📄 VM Deletion Certificate & Transcript Record",
                    description=(
                        f"Your virtual machine **{srv_name}** (VMID: `{vmid}`) has been permanently deleted.\n\n"
                        "Attached below is your official **HTML Deletion Agreement & Audit Certificate** containing the full record and transcript of everything agreed to during this authorization."
                    ),
                    color=0x10B981,
                    timestamp=discord.utils.utcnow(),
                )
                dm_embed.add_field(name="VM Instance", value=f"`{srv_name}` (VMID `#{vmid}`)", inline=True)
                dm_embed.add_field(name="Node / Location", value=f"`{node_name}`", inline=True)
                dm_embed.add_field(name="Executed By", value=f"{self.admin.mention}", inline=True)
                dm_embed.add_field(name="Deletion Method", value=f"`{deletion_method.upper()}`", inline=True)
                dm_embed.add_field(name="Completed At", value=f"`{completed_time}`", inline=True)
                dm_embed.set_footer(text="Vertex Host | Official Cloud Audit Record")
                await self.target_user.send(embed=dm_embed, file=dm_file)
                dm_sent = True
            except Exception as e:
                print(f"[vm-delete] Could not send DM to {self.target_user.id}: {e}")

            success_embed = discord.Embed(
                title="✅ Virtual Machine Deleted Successfully",
                description=(
                    f"Virtual machine **{srv_name}** (VMID: `{vmid}`) has been permanently deleted from Vertex Cloud.\n\n"
                    f"• **Owner:** {self.target_user.mention} (`{self.target_user.id}`)\n"
                    f"• **Initiating Staff:** {self.admin.mention}\n"
                    f"• **Deletion Method:** `{deletion_method.upper()}`\n"
                    f"• **DM Delivery:** {'✅ HTML Audit Certificate delivered to DM.' if dm_sent else '⚠️ User DMs are closed.'}"
                ),
                color=0x10B981,
                timestamp=discord.utils.utcnow(),
            )
            success_embed.add_field(name="🖥️ Specs Released", value=f"`{specs_str}` on `{node_name}`", inline=False)
            success_embed.set_footer(text="Vertex Admin Control Panel | VM Lifecycle Decommissioned")

            try:
                await modal_interaction.edit_original_response(embed=success_embed, view=None)
            except Exception:
                await self.channel.send(embed=success_embed)

            log_embed = discord.Embed(
                title="🗑️ [Audit Log] Cloud VM Deleted & Certificate Generated",
                description=f"VM **{srv_name}** (VMID: `{vmid}`) was destroyed following interactive user authorization.",
                color=0xEF4444,
                timestamp=discord.utils.utcnow(),
            )
            log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
            log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
            log_embed.add_field(name="VMID & Name", value=f"`#{vmid}` — {srv_name}", inline=True)
            log_embed.add_field(name="Node & IP", value=f"`{node_name}` ({node_ip})", inline=True)
            log_embed.add_field(name="Method", value=f"`{deletion_method}`", inline=True)
            log_embed.add_field(name="User Written Agreement", value=f"```\n{escape_codeblock(written_text)}\n```", inline=False)
            log_embed.set_footer(text="Vertex Audit Logger | Deletion Certificate Attached")
            await log_to_channel(interaction.client, log_embed, file=audit_file)
            self.stop()

        await interaction.response.send_modal(VmDeleteWrittenModal(vmid, on_modal_submit))

    @discord.ui.button(label="❌ Cancel Deletion", style=discord.ButtonStyle.secondary)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        self.disable_all()
        cancel_embed = discord.Embed(
            title="❌ VM Deletion Cancelled",
            description=f"VM deletion request for **{self.server.get('name')}** (VMID: `{self.server.get('vmid')}`) was cancelled by {interaction.user.mention}.",
            color=0x6B7280,
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)
        self.stop()


class UserVmConfirmView(BaseSafeView):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        user_history: dict,
        channel: discord.abc.Messageable,
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.user_history = user_history
        self.channel = channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id not in (self.target_user.id, self.admin.id):
            return await self.deny_interaction(
                interaction,
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
            )
        return True

    @discord.ui.button(label="🗑️ Confirm Deletion", style=discord.ButtonStyle.danger, emoji="⚠️")
    async def btn_confirm_initial(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        if interaction.user.id != self.target_user.id:
            await interaction.response.send_message(
                f"❌ Only the VM owner ({self.target_user.mention}) may confirm deletion.",
                ephemeral=True,
            )
            return

        step1_time = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        vmid = str(self.server.get("vmid") or self.server.get("id") or "N/A")
        srv_name = safe_str(self.server.get("name") or "VPS Instance")
        node_name = safe_str(self.server.get("node_name") or "Primary Node")

        double_embed = discord.Embed(
            title="⚠️ CRITICAL: Double Confirmation & Liability Responsibility",
            description=(
                "Please carefully review this statement before proceeding:\n\n"
                "**🛑 Staff Error & Owner Responsibility Notice:**\n"
                "Administrators and staff members can make mistakes. **You (the server owner) are solely responsible for the deletion of this virtual machine**, as staff members only dispatch deletion requests that you have requested or initiated.\n\n"
                "Vertex Host and its administrators are **discharged from all liability** regarding data loss resulting from this deletion.\n\n"
                "To complete this process, you will be required in the final step to type:\n"
                f"```\nI agree to vm {vmid} deletion\n```"
            ),
            color=0xDC2626,
        )
        double_embed.add_field(name="🖥️ VM to be Destroyed", value=f"**{srv_name}** (VMID `#{vmid}`) on `{node_name}`", inline=False)
        double_embed.add_field(name="👤 Responsible Owner", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        double_embed.add_field(name="🛡️ Initiating Staff", value=f"{self.admin.mention}", inline=True)
        double_embed.set_footer(text="Step 2 of 3 | Final Liability & Written Confirmation Step Next")

        next_view = DoubleConfirmView(
            admin=self.admin,
            target_user=self.target_user,
            server=self.server,
            user_history=self.user_history,
            channel=self.channel,
            step1_time=step1_time,
            prompt_message=interaction.message or self.message,
        )
        await interaction.response.edit_message(embed=double_embed, view=next_view)
        self.stop()

    @discord.ui.button(label="❌ Decline Request", style=discord.ButtonStyle.secondary)
    async def btn_decline(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        self.disable_all()
        cancel_embed = discord.Embed(
            title="❌ VM Deletion Request Declined",
            description=f"The VM deletion request for **{self.server.get('name')}** (VMID: `{self.server.get('vmid')}`) was declined by {interaction.user.mention}.",
            color=0x6B7280,
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)

        log_embed = discord.Embed(
            title="ℹ️ [Audit Log] VM Deletion Request Declined",
            description=f"{interaction.user.mention} declined/cancelled the VM deletion request initiated by {self.admin.mention}.",
            color=0x6B7280,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="VM", value=f"{self.server.get('name')} (VMID `{self.server.get('vmid')}`)", inline=True)
        await log_to_channel(interaction.client, log_embed)
        self.stop()


class AdminConfirmSendView(BaseSafeView):
    def __init__(self, admin_view: "AdminVmSelectView"):
        super().__init__(timeout=180)
        self.admin_view = admin_view

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin_view.admin.id:
            return await self.deny_interaction(interaction, "❌ This admin session belongs to another administrator.")
        return True

    @discord.ui.button(label="⚡ Proceed & Dispatch Request to Channel", style=discord.ButtonStyle.danger, emoji="📤")
    async def btn_dispatch(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        srv = self.admin_view.selected_server
        if not srv:
            await interaction.response.send_message("❌ No server selected.", ephemeral=True)
            return

        srv_name = safe_str(srv.get("name") or "VPS Instance")
        vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
        node_name = safe_str(srv.get("node_name") or "Primary Node")
        node_ip = safe_str(srv.get("ip") or "N/A")
        cpu_cores = safe_float(srv.get("cpu_cores", 1))
        ram_mb = safe_int(srv.get("memory_mb"))
        disk_mb = safe_int(srv.get("disk_mb"))
        specs_str = f"{cpu_cores:g} vCPU | {ram_mb:,} MB RAM | {disk_mb:,} MB Disk"
        expiry = format_date(srv.get("expires_at"), default="No Expiry")
        plan_desc = safe_str(srv.get("description") or "Standard Cloud VPS")
        loc_str = safe_str(srv.get("location") or srv.get("location_name") or "Cloud")

        public_embed = discord.Embed(
            title="🚨 Cloud VM Deletion Request // Authorization Required",
            description=(
                f"Staff member {self.admin_view.admin.mention} has initiated a deletion request for your virtual machine.\n\n"
                "**⚠️ Permanent Data Loss Warning:**\n"
                "• All virtual disks, operating system files, and backups will be **permanently wiped**.\n"
                "• All allocated IP addresses will be released.\n"
                "• This action is **IRREVERSIBLE** and cannot be undone.\n\n"
                "Please review the VM specifications below and choose to confirm or decline this request:"
            ),
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        public_embed.add_field(
            name="🖥️ Virtual Machine Details",
            value=(
                f"• **Name:** `{srv_name}`\n"
                f"• **VMID:** `#{vmid}`\n"
                f"• **Node & Location:** `{node_name}` • `{loc_str}`\n"
                f"• **Specs:** `{specs_str}`\n"
                f"• **Expires:** `{expiry}` | `{plan_desc}`"
            ),
            inline=False,
        )
        public_embed.add_field(name="👤 Authorized Owner", value=f"{self.admin_view.target_user.mention} (`{self.admin_view.target_user.id}`)", inline=True)
        public_embed.add_field(name="🛡️ Initiated By Staff", value=f"{self.admin_view.admin.mention}", inline=True)
        public_embed.set_footer(text="Step 1 of 3 | Owner Confirmation Required")

        user_confirm_view = UserVmConfirmView(
            admin=self.admin_view.admin,
            target_user=self.admin_view.target_user,
            server=srv,
            user_history=self.admin_view.user_history,
            channel=self.admin_view.channel,
        )

        await interaction.response.defer()
        try:
            sent_msg = await self.admin_view.channel.send(
                content=f"{self.admin_view.target_user.mention}",
                embed=public_embed,
                view=user_confirm_view,
            )
            user_confirm_view.message = sent_msg
        except Exception as e:
            await interaction.followup.send(
                f"❌ Failed to post deletion prompt to {self.admin_view.channel.mention}: `{e}`",
                ephemeral=True,
            )
            return

        await interaction.edit_original_response(
            embed=discord.Embed(
                title="✅ Deletion Request Dispatched",
                description=f"Official deletion confirmation request has been posted to {self.admin_view.channel.mention} for {self.admin_view.target_user.mention}.",
                color=0x22C55E,
            ),
            view=None,
        )
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_cancel_admin(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.edit_message(
            embed=discord.Embed(title="❌ Cancelled", description="VM deletion workflow was cancelled.", color=0x6B7280),
            view=None,
        )
        self.stop()


class AdminVmSelectView(BaseSafeView):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        servers: list[dict],
        user_history: dict,
        channel: discord.abc.Messageable,
    ):
        super().__init__(timeout=180)
        self.admin = admin
        self.target_user = target_user
        self.servers = servers
        self.user_history = user_history
        self.channel = channel
        self.selected_server: Optional[dict] = None

        options = []
        for idx, srv in enumerate(servers[:25]):
            srv_name = safe_str(srv.get("name") or f"Server-{idx+1}")
            vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
            node = safe_str(srv.get("node_name") or "Primary")
            ram = safe_int(srv.get("memory_mb"))
            options.append(
                discord.SelectOption(
                    label=f"{srv_name} (VMID: {vmid})"[:100],
                    description=f"{ram:,} MB RAM | Node: {node}"[:100],
                    value=str(srv.get("id") or srv.get("vmid")),
                )
            )

        self.select_menu = discord.ui.Select(
            placeholder="Select the Virtual Machine to delete...",
            options=options,
            min_values=1,
            max_values=1,
        )
        self.select_menu.callback = self.on_vm_selected
        self.add_item(self.select_menu)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ This admin session belongs to another administrator.")
        return True

    async def on_vm_selected(self, interaction: discord.Interaction) -> None:
        selected_id = self.select_menu.values[0]
        self.selected_server = next(
            (s for s in self.servers if str(s.get("id")) == selected_id or str(s.get("vmid")) == selected_id),
            None,
        )
        if not self.selected_server:
            await interaction.response.send_message("❌ Selected server not found in cache.", ephemeral=True)
            return

        srv = self.selected_server
        srv_name = safe_str(srv.get("name") or "VPS Instance")
        vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
        node_name = safe_str(srv.get("node_name") or "Primary Node")
        node_ip = safe_str(srv.get("ip") or "N/A")
        cpu_cores = safe_float(srv.get("cpu_cores", 1))
        ram_mb = safe_int(srv.get("memory_mb"))
        disk_mb = safe_int(srv.get("disk_mb"))
        specs_str = f"{cpu_cores:g} vCPU | {ram_mb:,} MB RAM | {disk_mb:,} MB Disk"
        expiry = format_date(srv.get("expires_at"), default="No Expiry")
        plan_desc = safe_str(srv.get("description") or "Standard Cloud VPS")
        loc_name = safe_str(srv.get("location") or srv.get("location_name") or "Cloud")

        confirm_embed = discord.Embed(
            title="🛡️ Admin VM Selection Confirmed",
            description=(
                f"You have selected the following virtual machine owned by **{self.target_user.mention}**.\n\n"
                f"Review the specifications carefully. When you click **Proceed**, the bot will send an official deletion authorization prompt into {self.channel.mention} tagging the user."
            ),
            color=0xEF4444,
        )
        confirm_embed.add_field(name="🖥️ Virtual Machine", value=f"**{srv_name}** (VMID: `#{vmid}`)", inline=False)
        confirm_embed.add_field(name="Node & Location", value=f"`{node_name}` • `{loc_name}` (`{node_ip}`)", inline=True)
        confirm_embed.add_field(name="Specs", value=f"`{specs_str}`", inline=True)
        confirm_embed.add_field(name="Expires", value=f"`{expiry}`", inline=True)
        confirm_embed.add_field(name="Plan & OS", value=f"`{plan_desc}`", inline=False)
        confirm_embed.set_footer(text="Admin Step 2: Confirm selected instance before dispatching to channel")

        confirm_view = AdminConfirmSendView(self)
        confirm_view.message = self.message
        await interaction.response.edit_message(embed=confirm_embed, view=confirm_view)


class VmDeleteCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @app_commands.command(
        name="vm-delete",
        description="Staff tool to delete user VM with multi-step owner verification & HTML transcript (Admin Only)",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def vm_delete_cmd(self, interaction: discord.Interaction, user: Union[discord.Member, discord.User]) -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        user_history_data = await panel_api.get_user_history(str(user.id))
        if not user_history_data.get("ok"):
            embed = discord.Embed(
                title="❌ User Not Found",
                description=f"Could not find panel account or activity records for {user.mention} (`{user.id}`).",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        servers = user_history_data.get("owned_servers") or []
        if not servers:
            embed = discord.Embed(
                title="❌ No Virtual Machines Found",
                description=f"User {user.mention} (`{user.id}`) does not own any active virtual machine instances on Vertex Cloud.",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        admin_view = AdminVmSelectView(
            admin=interaction.user,
            target_user=user,
            servers=servers,
            user_history=user_history_data,
            channel=interaction.channel,
        )

        overview_embed = discord.Embed(
            title=f"🗑️ Staff VM Deletion // User: {user.display_name}",
            description=(
                f"User {user.mention} currently has **{len(servers)} virtual machine{'s' if len(servers) != 1 else ''}**.\n\n"
                "**Select a VM from the dropdown below to begin the deletion authorization workflow:**"
                + (f"\n*(Showing first 25 of {len(servers)} servers in dropdown)*" if len(servers) > 25 else "")
            ),
            color=0xEF4444,
        )

        for s in servers[:6]:
            s_name = safe_str(s.get("name") or "VPS")
            vmid = safe_str(s.get("vmid") or s.get("id") or "N/A")
            node = safe_str(s.get("node_name") or "Node")
            ip = safe_str(s.get("ip") or "N/A")
            cpu = safe_float(s.get("cpu_cores", 1))
            ram = safe_int(s.get("memory_mb"))
            disk = safe_int(s.get("disk_mb"))
            specs = f"{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk"
            overview_embed.add_field(
                name=f"🖥️ {s_name} (VMID: `#{vmid}`)",
                value=f"• **Node:** `{node}` (`{ip}`)\n• **Specs:** `{specs}`",
                inline=True,
            )

        overview_embed.set_footer(text="Admin Step 1: Visible only to staff • Select VM to dispatch request")
        admin_view.message = await interaction.followup.send(embed=overview_embed, view=admin_view, ephemeral=True, wait=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(VmDeleteCog(bot))
