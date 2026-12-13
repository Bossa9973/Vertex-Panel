"""
cogs/relocate.py — Staff VM Relocation & Node Availability (/relocate, /relocate_node)
"""
from __future__ import annotations

from typing import Union
import discord
from discord import app_commands
from discord.ext import commands

import config
import panel_api
from utils.formatting import format_date, safe_int, safe_str
from utils.permissions import can_manage_relocation_nodes, is_admin, log_to_channel
from utils.views import BaseSafeView


class UserRelocationConfirmView(BaseSafeView):
    """Public confirmation card posted in the current channel tagging the VM owner."""

    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        target_node: dict,
        channel: discord.abc.Messageable,
    ):
        super().__init__(timeout=600)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.target_node = target_node
        self.channel = channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id not in (self.target_user.id, self.admin.id):
            return await self.deny_interaction(
                interaction,
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
            )
        return True

    @discord.ui.button(label="✅ Authorize & Relocate VM", style=discord.ButtonStyle.success, emoji="🌐")
    async def btn_confirm(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        if interaction.user.id != self.target_user.id:
            await interaction.response.send_message(
                f"❌ Only the VM owner ({self.target_user.mention}) may authorize relocation.",
                ephemeral=True,
            )
            return

        target_node_id = safe_int(self.target_node.get("id"))
        if target_node_id <= 0:
            await interaction.response.send_message("❌ Invalid target node ID.", ephemeral=True)
            return

        self.disable_all()
        srv_name = safe_str(self.server.get("name") or "VPS Instance")
        vmid = safe_str(self.server.get("vmid") or self.server.get("id") or "N/A")
        target_node_name = safe_str(self.target_node.get("name") or "Target Node")
        target_loc = safe_str(self.target_node.get("location") or self.target_node.get("location_name") or target_node_name)
        source_node_name = safe_str(self.server.get("node_name") or "Source Node")
        source_loc = safe_str(self.server.get("location") or self.server.get("location_name") or source_node_name)

        progress_embed = discord.Embed(
            title="⏳ Relocation In Progress...",
            description=(
                f"**Owner:** {self.target_user.mention}\n"
                f"**VM:** **{srv_name}** (`#{vmid}`)\n"
                f"• **Current Location:** `{source_loc}` (`{source_node_name}`)\n"
                f"• **Destination Location:** `{target_loc}` (`{target_node_name}`)\n\n"
                "• Proxmox snapshot backup & volume streaming initiated.\n"
                "• New instance provisioning on destination node.\n"
                "• Expiration date will be strictly preserved.\n\n"
                "Please stand by. This process takes 1–3 minutes."
            ),
            color=0x3B82F6,
        )
        await interaction.response.edit_message(embed=progress_embed, view=self)

        srv_id = str(self.server.get("id") or self.server.get("vmid"))
        res = await panel_api.relocate_vm(
            server_id=srv_id,
            target_node_id=target_node_id,
            admin_discord_id=str(self.admin.id),
            user_discord_id=str(self.target_user.id),
        )

        if not res.get("ok"):
            err_msg = res.get("error", "Unknown hypervisor or database error occurred.")
            fail_embed = discord.Embed(
                title="❌ VM Relocation Failed",
                description=f"An error occurred during migration: `{err_msg}`\nPlease contact administrator.",
                color=0xEF4444,
            )
            try:
                await interaction.edit_original_response(embed=fail_embed, view=None)
            except Exception:
                await self.channel.send(embed=fail_embed)
            self.stop()
            return

        new_ip = res.get("new_ip", "N/A")
        old_ip = res.get("old_ip", "N/A")
        reused_ip = bool(res.get("reused_ip", False))
        backup_success = bool(res.get("backup_success", False))
        restore_success = bool(res.get("restore_success", False))
        expires_at = res.get("expires_at", "N/A")
        new_password = res.get("new_password")

        src_node_res = res.get("source_node_name") or source_node_name
        src_loc_res = res.get("source_location") or source_loc
        dst_node_res = res.get("target_node_name") or target_node_name
        dst_loc_res = res.get("target_location") or target_loc

        ip_note_dm = f"`{new_ip}` (Reused IP ✅)" if reused_ip else f"`{new_ip}` (New IP Allocated ⚠️)"
        ip_note_public = "Reused IP ✅" if reused_ip else "New IP Allocated (sent via DM / Panel) ⚠️"
        backup_note = "Restored from Backup ✅" if (backup_success and restore_success) else "Fresh OS Installed (Backup skipped/fallback) ⚠️"

        dm_sent = False
        try:
            dm_desc = (
                f"Your virtual machine **{srv_name}** has been relocated to **{dst_loc_res}** (`{dst_node_res}`).\n\n"
                f"• **Origin Location:** `{src_loc_res}` (`{src_node_res}`)\n"
                f"• **IP Address:** {ip_note_dm}\n"
                f"• **Expiration Date:** `{expires_at}` *(Preserved from old server)*\n"
                f"• **Migration Status:** `{backup_note}`\n"
            )
            if not reused_ip:
                dm_desc += (
                    f"\n⚠️ **Notice:** Your server received a new IP address (`{new_ip}`). "
                    f"Please update any DNS A-records, SSH configurations, or bookmarks pointing to `{old_ip}`."
                )
            if new_password:
                dm_desc += (
                    f"\n🔑 **New OS Root Password:** ||`{new_password}`||\n"
                    "*(Because the backup was skipped or storage was isolated, a fresh OS template was applied. Please sign in and set your preferred password).*"
                )

            dm_embed = discord.Embed(title="🌐 Cloud VPS Relocation Complete", description=dm_desc, color=0x22C55E)
            dm_embed.set_footer(text="Vertex Cloud Infrastructure")
            await self.target_user.send(embed=dm_embed)
            dm_sent = True
        except Exception as dm_err:
            print(f"[relocate] Could not send DM to {self.target_user.id}: {dm_err}")

        dm_status_line = "✅ Details sent via DM." if dm_sent else "⚠️ **User DMs are closed** — check your Vertex Panel dashboard for IP/credentials."

        done_embed = discord.Embed(
            title="🎉 Virtual Machine Relocated Successfully!",
            description=(
                f"Virtual machine **{srv_name}** has been successfully relocated for {self.target_user.mention}.\n\n"
                f"• **Source Location:** `{src_loc_res}` (`{src_node_res}`)\n"
                f"• **Destination Location:** `{dst_loc_res}` (`{dst_node_res}`)\n"
                f"• **Network:** {ip_note_public}\n"
                f"• **Data Migration:** `{backup_note}`\n"
                f"• **Expiration Date:** `{expires_at}` *(Strictly Preserved)*\n"
                f"• **DM Delivery:** {dm_status_line}"
            ),
            color=0x22C55E,
        )
        done_embed.set_footer(text="Vertex Cloud • Relocation Engine")

        try:
            await interaction.edit_original_response(embed=done_embed, view=None)
        except Exception:
            await self.channel.send(embed=done_embed)

        log_embed = discord.Embed(
            title="🌐 [Audit Log] Virtual Machine Relocated",
            description=(
                f"**VM Name:** `{srv_name}`\n"
                f"**Owner:** {self.target_user.mention} (`{self.target_user.id}`)\n"
                f"**Staff Admin:** {self.admin.mention} (`{self.admin.id}`)\n"
                f"**From Location:** `{src_loc_res}` (`{src_node_res}`) • `{old_ip}`\n"
                f"**To Location:** `{dst_loc_res}` (`{dst_node_res}`) • `{new_ip}`\n"
                f"**Reused IP:** `{reused_ip}`\n"
                f"**Backup Succeeded:** `{backup_success}`\n"
                f"**Preserved Expiry:** `{expires_at}`\n"
                f"**DM Sent:** `{dm_sent}`\n"
            ),
            color=0x3B82F6,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.set_footer(text="Vertex Audit Logger • VM Relocation")
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="❌ Decline Relocation", style=discord.ButtonStyle.secondary, emoji="🛑")
    async def btn_decline(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        self.disable_all()
        decline_embed = discord.Embed(
            title="🛑 Relocation Request Declined",
            description=f"{interaction.user.mention} declined/cancelled the relocation request for **{self.server.get('name')}**.",
            color=0x6B7280,
        )
        await interaction.response.edit_message(embed=decline_embed, view=None)

        log_embed = discord.Embed(
            title="ℹ️ [Audit Log] VM Relocation Declined",
            description=f"{interaction.user.mention} declined/cancelled the relocation request initiated by {self.admin.mention}.",
            color=0x6B7280,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="VM", value=f"`{self.server.get('name')}` (`#{self.server.get('vmid')}`)", inline=True)
        await log_to_channel(interaction.client, log_embed)
        self.stop()


class DispatchView(BaseSafeView):
    def __init__(self, parent: "AdminRelocateSelectView", srv_name: str, vmid: str, src_loc: str, src_node: str, dst_loc: str, dst_node: str, expiry: str):
        super().__init__(timeout=180)
        self.parent = parent
        self.srv_name = srv_name
        self.vmid = vmid
        self.src_loc = src_loc
        self.src_node = src_node
        self.dst_loc = dst_loc
        self.dst_node = dst_node
        self.expiry = expiry

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.parent.admin.id:
            return await self.deny_interaction(interaction, "❌ This admin session belongs to another administrator.")
        return True

    @discord.ui.button(label="🚀 Dispatch Relocation Request to Channel", style=discord.ButtonStyle.primary, emoji="📤")
    async def btn_dispatch(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        prompt_embed = discord.Embed(
            title="🌐 Virtual Machine Relocation Request // Authorization Required",
            description=(
                f"Staff member {self.parent.admin.mention} has requested to relocate your virtual machine to a different hypervisor location.\n\n"
                "**Relocation Details:**\n"
                f"• **Server:** **{self.srv_name}** (`#{self.vmid}`)\n"
                f"• **Current Location:** `{self.src_loc}` (`{self.src_node}`)\n"
                f"• **Target Location:** `{self.dst_loc}` (`{self.dst_node}`)\n"
                f"• **Expiration Date:** `{self.expiry}` *(Strictly Preserved)*\n\n"
                "**What to Expect:**\n"
                "1. A Proxmox snapshot backup will be generated.\n"
                f"2. A replacement VM will be created on `{self.dst_loc}` with the exact same plan, OS, and expiration date.\n"
                "3. Your backup will be restored. *(If backup is isolated, fresh OS credentials will be sent to your DMs)*.\n"
                "4. Your old instance will be safely decommissioned.\n\n"
                "Please click below to authorize this relocation:"
            ),
            color=0x3B82F6,
        )
        prompt_embed.set_footer(text="Vertex Cloud • Infrastructure Migration")

        user_confirm_view = UserRelocationConfirmView(
            admin=self.parent.admin,
            target_user=self.parent.target_user,
            server=self.parent.selected_server,
            target_node=self.parent.selected_node,
            channel=self.parent.channel,
        )

        await interaction.response.defer()
        try:
            sent_msg = await self.parent.channel.send(
                content=f"🔔 {self.parent.target_user.mention} A server relocation request requires your authorization.",
                embed=prompt_embed,
                view=user_confirm_view,
            )
            user_confirm_view.message = sent_msg
        except Exception as e:
            await interaction.followup.send(
                f"❌ Failed to post relocation prompt in {self.parent.channel.mention}: `{e}`",
                ephemeral=True,
            )
            return

        await interaction.edit_original_response(
            embed=discord.Embed(
                title="✅ Relocation Request Dispatched",
                description=f"Relocation confirmation prompt has been posted in {self.parent.channel.mention} for {self.parent.target_user.mention}.",
                color=0x22C55E,
            ),
            view=None,
        )
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.edit_message(
            embed=discord.Embed(title="❌ Cancelled", description="VM relocation workflow was cancelled.", color=0x6B7280),
            view=None,
        )
        self.stop()


class AdminRelocateSelectView(BaseSafeView):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        servers: list[dict],
        available_nodes: list[dict],
        channel: discord.abc.Messageable,
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.servers = servers
        self.available_nodes = available_nodes
        self.channel = channel
        self.selected_server = None
        self.selected_node = None

        srv_options = []
        for srv in servers[:25]:
            s_name = safe_str(srv.get("name") or "VPS")
            vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
            node = safe_str(srv.get("node_name") or "Node")
            loc = safe_str(srv.get("location") or srv.get("location_name") or "Location")
            ip = safe_str(srv.get("ip") or "N/A")
            srv_options.append(
                discord.SelectOption(
                    label=f"{s_name} (VMID: {vmid})"[:100],
                    description=f"📍 {loc} | 🖥️ {node} | 🌐 {ip}"[:100],
                    value=str(srv.get("id") or srv.get("vmid")),
                )
            )

        self.server_select = discord.ui.Select(
            placeholder="1. Select the Virtual Machine to relocate...",
            options=srv_options,
            min_values=1,
            max_values=1,
            row=0,
        )
        self.server_select.callback = self.on_server_chosen
        self.add_item(self.server_select)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ This admin session belongs to another administrator.")
        return True

    async def on_server_chosen(self, interaction: discord.Interaction) -> None:
        chosen_id = self.server_select.values[0]
        self.selected_server = next(
            (s for s in self.servers if str(s.get("id")) == chosen_id or str(s.get("vmid")) == chosen_id),
            None,
        )
        if not self.selected_server:
            await interaction.response.send_message("❌ Selected server not found.", ephemeral=True)
            return

        current_node_id = self.selected_server.get("node_id")
        eligible = [
            n
            for n in self.available_nodes
            if (
                (n.get("allow_relocation") is True or str(n.get("allow_relocation", "")).strip().lower() in ("1", "true", "yes"))
                and str(n.get("id")) != str(current_node_id)
            )
        ]

        if not eligible:
            await interaction.response.send_message(
                "❌ No eligible destination nodes available with relocations enabled. "
                "Please enable inbound relocations on a destination node first via `/relocate_node`.",
                ephemeral=True,
            )
            return

        self.clear_items()
        node_options = []
        for n in eligible[:25]:
            n_name = safe_str(n.get("name") or f"Node-{n.get('id')}")
            free_ips = safe_int(n.get("free_ips_count", 0))
            loc = safe_str(n.get("location") or n.get("location_name") or "Location")
            node_options.append(
                discord.SelectOption(
                    label=f"{n_name} ({loc})"[:100],
                    description=f"📍 Location: {loc} | Free IPs: {free_ips}"[:100],
                    value=str(n.get("id")),
                    emoji="🖥️",
                )
            )

        self.node_select = discord.ui.Select(
            placeholder="2. Select Destination Node (Target)...",
            options=node_options,
            min_values=1,
            max_values=1,
            row=0,
        )
        self.node_select.callback = self.on_node_chosen
        self.add_item(self.node_select)

        srv_name = safe_str(self.selected_server.get("name"))
        curr_node = safe_str(self.selected_server.get("node_name") or "Current Node")
        curr_loc = safe_str(self.selected_server.get("location") or self.selected_server.get("location_name") or curr_node)

        update_embed = discord.Embed(
            title="🌐 Step 2: Select Target Node",
            description=(
                f"**Relocating:** **{srv_name}**\n"
                f"**Current Location:** `{curr_loc}` (`{curr_node}`)\n\n"
                "Choose an eligible destination node from the dropdown below to proceed:"
            ),
            color=0x3B82F6,
        )
        await interaction.response.edit_message(embed=update_embed, view=self)

    async def on_node_chosen(self, interaction: discord.Interaction) -> None:
        chosen_node_id = self.node_select.values[0]
        self.selected_node = next((n for n in self.available_nodes if str(n.get("id")) == chosen_node_id), None)
        if not self.selected_node:
            await interaction.response.send_message("❌ Selected target node not found.", ephemeral=True)
            return

        self.clear_items()
        srv = self.selected_server
        srv_name = safe_str(srv.get("name") or "VPS")
        vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
        src_node = safe_str(srv.get("node_name") or "Current Node")
        src_loc = safe_str(srv.get("location") or srv.get("location_name") or src_node)
        dst_node = safe_str(self.selected_node.get("name") or "Target Node")
        dst_loc = safe_str(self.selected_node.get("location") or self.selected_node.get("location_name") or dst_node)
        expiry = format_date(srv.get("expires_at"), default="Identical (Preserved)")

        summary_embed = discord.Embed(
            title="🛡️ Admin Relocation Review // Ready to Dispatch",
            description=(
                f"You have prepared a relocation request for **{self.target_user.mention}**.\n\n"
                f"• **Virtual Machine:** **{srv_name}** (`#{vmid}`)\n"
                f"• **Source Location:** `{src_loc}` (`{src_node}`)\n"
                f"• **Destination Location:** `{dst_loc}` (`{dst_node}`) *(Relocations Allowed ✅)*\n"
                f"• **Expiration Date:** `{expiry}` *(Strictly Preserved)*\n\n"
                f"Click **Dispatch to Channel** below to post the authorization prompt in {self.channel.mention} for the user to confirm:"
            ),
            color=0x3B82F6,
        )
        summary_embed.set_footer(text="Admin Step 3: Confirm before dispatching to user")

        dispatch_view = DispatchView(self, srv_name, vmid, src_loc, src_node, dst_loc, dst_node, expiry)
        dispatch_view.message = self.message
        await interaction.response.edit_message(embed=summary_embed, view=dispatch_view)
        self.stop()


class RelocateCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @app_commands.command(name="relocate", description="Staff tool: Relocate a user's VM to another node with owner authorization (Admin Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def relocate_cmd(self, interaction: discord.Interaction, user: Union[discord.Member, discord.User]) -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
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

        servers = user_history_data.get("owned_servers") or []
        if not servers:
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ No Virtual Machines Found",
                    description=f"User {user.mention} does not own any active virtual machine instances on Vertex Cloud.",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        available_nodes = await panel_api.get_relocation_nodes(include_all=True)
        if not available_nodes:
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ No Nodes Configured",
                    description="No hypervisor nodes were returned by the panel.",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        admin_view = AdminRelocateSelectView(
            admin=interaction.user,
            target_user=user,
            servers=servers,
            available_nodes=available_nodes,
            channel=interaction.channel,
        )

        overview_embed = discord.Embed(
            title=f"🌐 Staff VM Relocation // User: {user.display_name}",
            description=(
                f"User {user.mention} currently has **{len(servers)} virtual machine{'s' if len(servers) != 1 else ''}**.\n\n"
                "**Select a VM from the dropdown below to begin the relocation workflow:**"
                + (f"\n*(Showing first 25 of {len(servers)} servers in dropdown)*" if len(servers) > 25 else "")
            ),
            color=0x3B82F6,
        )
        for s in servers[:6]:
            s_name = safe_str(s.get("name") or "VPS")
            vmid = safe_str(s.get("vmid") or s.get("id") or "N/A")
            node = safe_str(s.get("node_name") or "Node")
            ip = safe_str(s.get("ip") or "N/A")
            overview_embed.add_field(name=f"🖥️ {s_name} (VMID: `#{vmid}`)", value=f"• **Node:** `{node}` (`{ip}`)", inline=True)

        overview_embed.set_footer(text="Admin Step 1: Visible only to staff • Select VM to proceed")
        admin_view.message = await interaction.followup.send(embed=overview_embed, view=admin_view, ephemeral=True, wait=True)

    @app_commands.command(name="relocate_node", description="Enable or disable inbound VM relocations for a node (Relocation Role Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    @app_commands.describe(
        node="Node name, ID, or FQDN",
        action="Whether to enable or disable inbound relocations to this node",
    )
    @app_commands.choices(
        action=[
            app_commands.Choice(name="Enable Relocations", value="enable"),
            app_commands.Choice(name="Disable Relocations", value="disable"),
        ]
    )
    async def relocate_node_cmd(
        self,
        interaction: discord.Interaction,
        node: str,
        action: app_commands.Choice[str],
    ) -> None:
        if not can_manage_relocation_nodes(interaction):
            await interaction.response.send_message(
                f"❌ Access Denied. Managing node relocation status requires role <@&{config.RELOCATION_ADMIN_ROLE_ID}> or Administrator permissions.",
                ephemeral=True,
            )
            return

        await interaction.response.defer(ephemeral=True)
        enabled = action.value == "enable"
        res = await panel_api.toggle_node_relocation(
            node_identifier=node,
            enabled=enabled,
            admin_discord_id=str(interaction.user.id),
        )

        if not res.get("ok"):
            await interaction.followup.send(
                embed=discord.Embed(
                    title="❌ Failed to Update Node",
                    description=f"Error: `{res.get('error', 'Unknown error occurred')}`",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        node_name = res.get("node_name", node)
        embed = discord.Embed(
            title="🌐 Node Relocation Availability Updated",
            description=(
                f"Node **{node_name}** has been updated.\n\n"
                f"• **Inbound Relocations:** " + ("`✅ ENABLED`" if enabled else "`❌ DISABLED`") + "\n"
                f"• **Updated By:** {interaction.user.mention}\n"
            ),
            color=0x22C55E if enabled else 0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        embed.set_footer(text="Vertex Infrastructure • Relocation Control")
        await interaction.followup.send(embed=embed, ephemeral=True)
        await log_to_channel(self.bot, embed)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(RelocateCog(bot))
