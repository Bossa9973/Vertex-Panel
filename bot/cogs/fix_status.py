"""
cogs/fix_status.py — Staff /fix-status Command (Reset install_failed → ready)
"""
from __future__ import annotations

from typing import Union
import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from utils.formatting import safe_float, safe_int, safe_str
from utils.permissions import is_staff_or_admin, log_to_channel
from utils.views import BaseSafeView


class FixStatusSelectView(BaseSafeView):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        servers: list[dict],
    ):
        super().__init__(timeout=180)
        self.admin = admin
        self.target_user = target_user
        self.servers = servers

        options = []
        for idx, srv in enumerate(servers[:25]):
            srv_name = safe_str(srv.get("name") or f"Server-{idx+1}")
            srv_id = safe_str(srv.get("id"))
            vmid = safe_str(srv.get("vmid") or "N/A")
            node = safe_str(srv.get("node_name") or "Primary")
            ram = safe_int(srv.get("memory_mb"))
            options.append(
                discord.SelectOption(
                    label=f"{srv_name} (ID: #{srv_id} | VMID: {vmid})"[:100],
                    description=f"{ram:,} MB RAM | Node: {node}"[:100],
                    value=srv_id,
                )
            )

        self.select_menu = discord.ui.Select(
            placeholder="Select a failed server to set to ready...",
            options=options,
            min_values=1,
            max_values=1,
            row=0,
        )
        self.select_menu.callback = self.on_server_selected
        self.add_item(self.select_menu)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ This admin session belongs to another administrator.")
        return True

    async def on_server_selected(self, interaction: discord.Interaction) -> None:
        prev_states = self.snapshot_disabled_states()
        self.disable_all()
        await interaction.response.defer()

        selected_id = safe_int(self.select_menu.values[0])
        srv = next((s for s in self.servers if safe_int(s.get("id")) == selected_id), None)
        if not srv:
            self.restore_disabled_states(prev_states)
            await interaction.followup.send("❌ Selected server not found in cache.", ephemeral=True)
            return

        res = await panel_api.reset_failed_server_status(str(self.target_user.id), server_ids=[selected_id])
        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            await interaction.edit_original_response(view=self)
            err = res.get("error") or "Failed to reset server status."
            await interaction.followup.send(f"❌ Failed to fix server status: {err}", ephemeral=True)
            return

        srv_name = safe_str(srv.get("name") or "Server")
        vmid = safe_str(srv.get("vmid") or "N/A")
        node_name = safe_str(srv.get("node_name") or "N/A")

        success_embed = discord.Embed(
            title="✅ Server Status Restored to Ready",
            description=(
                f"Successfully reset status from `install_failed` to **ready (`null`)** for server **{srv_name}**.\n\n"
                "The server is now unlocked and fully accessible to the user on the dashboard."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        success_embed.add_field(name="Owner", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        success_embed.add_field(name="Server", value=f"**{srv_name}** (`#{selected_id}`)", inline=True)
        success_embed.add_field(name="VMID / Node", value=f"`{vmid}` on `{node_name}`", inline=True)
        success_embed.set_footer(text="Vertex Cloud Management System")

        await interaction.edit_original_response(embed=success_embed, view=None)

        log_embed = discord.Embed(
            title="🔧 [Audit Log] Server Status Fixed (install_failed → ready)",
            description=f"Admin {self.admin.mention} restored an `install_failed` server to ready status.",
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Server Fixed", value=f"**{srv_name}** (ID `#{selected_id}`, VMID `{vmid}`, Node `{node_name}`)", inline=False)
        log_embed.set_footer(text="Status Reset Module")
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="Fix All Failed", style=discord.ButtonStyle.success, emoji="⚡", row=1)
    async def btn_fix_all(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        prev_states = self.snapshot_disabled_states()
        self.disable_all()
        await interaction.response.defer()

        res = await panel_api.reset_failed_server_status(str(self.target_user.id), reset_all=True)
        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            await interaction.edit_original_response(view=self)
            err = res.get("error") or "Failed to reset server status."
            await interaction.followup.send(f"❌ Failed to fix server statuses: {err}", ephemeral=True)
            return

        fixed_count = res.get("fixed_count", len(self.servers))
        fixed_servers = res.get("fixed_servers", [])

        success_embed = discord.Embed(
            title="✅ All Failed Servers Restored to Ready",
            description=(
                f"Successfully reset status from `install_failed` to **ready (`null`)** for **{fixed_count} server(s)** owned by {self.target_user.mention}.\n\n"
                "All instances are now unlocked and active on the dashboard."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        if fixed_servers:
            srv_summary = "\n".join(f"• **{safe_str(s.get('name'))}** (ID `#{s.get('id')}`, VMID `{s.get('vmid')}`)" for s in fixed_servers[:10])
            if len(fixed_servers) > 10:
                srv_summary += f"\n*...and {len(fixed_servers) - 10} more*"
            success_embed.add_field(name="Fixed Instances", value=srv_summary, inline=False)

        success_embed.set_footer(text="Vertex Cloud Management System")
        await interaction.edit_original_response(embed=success_embed, view=None)

        log_embed = discord.Embed(
            title="⚡ [Audit Log] Bulk Server Status Fixed (install_failed → ready)",
            description=f"Admin {self.admin.mention} restored **{fixed_count} server(s)** from `install_failed` to ready for {self.target_user.mention}.",
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Fixed Count", value=f"`{fixed_count}` server(s)", inline=True)
        if fixed_servers:
            srv_summary = "\n".join(f"• **{safe_str(s.get('name'))}** (ID `#{s.get('id')}`, VMID `{s.get('vmid')}`)" for s in fixed_servers[:10])
            log_embed.add_field(name="Fixed Servers", value=srv_summary, inline=False)
        log_embed.set_footer(text="Bulk Status Reset Module")
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary, emoji="❌", row=1)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        cancel_embed = discord.Embed(
            title="🚫 Status Fix Cancelled",
            description=f"Cancelled status reset operation for {self.target_user.mention}.",
            color=0x6B7280,
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)
        self.stop()


class FixStatusCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @app_commands.command(name="fix-status", description="Staff tool: Reset a user's install_failed servers back to ready (Staff / Admin)")
    @app_commands.describe(user="The target user whose install_failed servers to inspect and fix")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def fix_status_cmd(self, interaction: discord.Interaction, user: Union[discord.Member, discord.User]) -> None:
        if not is_staff_or_admin(interaction, self.bot):
            await interaction.response.send_message("❌ Access Denied. This command is restricted to staff and administrators.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        data = await panel_api.get_failed_install_servers(str(user.id))
        if not data.get("ok"):
            error_msg = data.get("error") or "Failed to query servers."
            embed = discord.Embed(
                title="⚠️ Lookup Notice",
                description=f"Could not retrieve servers for {user.mention}: {error_msg}",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        servers = data.get("servers") or []
        if not servers:
            embed = discord.Embed(
                title="✅ No Failed Installs Found",
                description=f"User {user.mention} (`{user.id}`) currently has **no servers** in `install_failed` status.",
                color=0x22C55E,
            )
            embed.set_footer(text="All servers are healthy or no instances exist.")
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        embed = discord.Embed(
            title=f"⚠️ Failed Install Servers — {user.display_name}",
            description=(
                f"Found **{len(servers)} server(s)** in `install_failed` status owned by {user.mention}.\n\n"
                "Select an individual server from the dropdown below to set its status to **ready (`null`)**, or click **Fix All Failed**."
                + (f"\n*(Showing first 25 of {len(servers)} servers in dropdown)*" if len(servers) > 25 else "")
            ),
            color=0xF59E0B,
            timestamp=discord.utils.utcnow(),
        )
        embed.set_author(name=user.display_name, icon_url=user.display_avatar.url)

        srv_lines = []
        for srv in servers[:10]:
            s_name = safe_str(srv.get("name") or "Server")
            s_id = srv.get("id")
            s_vmid = srv.get("vmid") or "N/A"
            s_node = safe_str(srv.get("node_name") or "Primary")
            s_ram = safe_int(srv.get("memory_mb"))
            s_cpu = safe_float(srv.get("cpu_cores", 1))
            srv_lines.append(f"• **{s_name}** (ID: `#{s_id}` | VMID: `{s_vmid}`) — `{s_cpu:g} vCPU`, `{s_ram:,} MB` on `{s_node}`")

        if len(servers) > 10:
            srv_lines.append(f"*...and {len(servers) - 10} more servers*")

        embed.add_field(name="Failed Servers", value="\n".join(srv_lines), inline=False)
        embed.set_footer(text="Resetting status unlocks the server and makes it fully accessible on the dashboard.")

        view = FixStatusSelectView(admin=interaction.user, target_user=user, servers=servers)
        view.message = await interaction.followup.send(embed=embed, view=view, ephemeral=True, wait=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(FixStatusCog(bot))
