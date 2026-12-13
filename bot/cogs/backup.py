"""
backup.py  —  Vertex Bot  —  Admin Backup Commands
===================================================
Slash command group: /backup
"""
from __future__ import annotations

import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from utils.permissions import is_admin
from utils.views import BaseSafeView

DRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1wi6f02OkegTIlZDWUohgH4ohkhbDNbLK"
ACCENT = 0x5865F2
SUCCESS = 0x57F287
WARNING = 0xFEE75C
DANGER = 0xED4245


def _tier_label(tier: str) -> str:
    return {"all": "All tiers", "paid": "Paid tier only", "free": "Free tier only"}.get(tier, tier)


class BackupAllConfirmView(BaseSafeView):
    def __init__(self, admin: discord.User | discord.Member, tier: str, cog: "Backup"):
        super().__init__(timeout=120)
        self.admin = admin
        self.tier = tier
        self.cog = cog

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            return await self.deny_interaction(interaction, "❌ Only the initiating admin may confirm this cluster-wide backup.")
        return True

    @discord.ui.button(label="🚀 Confirm Cluster Backup", style=discord.ButtonStyle.danger)
    async def btn_confirm(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        self.disable_all()
        await interaction.response.edit_message(
            embed=discord.Embed(
                color=WARNING,
                title="Dispatching Backups...",
                description=f"Triggering backup for **all servers** ({_tier_label(self.tier)})...\n\nFiles upload to Google Drive the moment each snapshot finishes.",
            ),
            view=None,
        )
        result = await panel_api.trigger_backups(tier=self.tier, force=True)
        embed = self.cog._build_result_embed(result)
        await interaction.edit_original_response(embed=embed)
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.edit_message(
            embed=discord.Embed(color=0x6B7280, title="Cancelled", description="Cluster-wide backup was cancelled."),
            view=None,
        )
        self.stop()


class Backup(commands.Cog):
    """Admin commands to trigger Proxmox VM backups to Google Drive and manage backup tiers."""

    backup_group = app_commands.Group(
        name="backup",
        description="Admin: trigger VM backups and push to Google Drive",
        guild_only=True,
        default_permissions=discord.Permissions(manage_messages=True),
    )

    @backup_group.command(name="nodes", description="List all Proxmox nodes and their IDs")
    async def backup_nodes(self, interaction: discord.Interaction) -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. Administrator permissions required.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        res = await panel_api.get_nodes_detailed()
        if not res.get("ok"):
            embed = discord.Embed(
                color=DANGER,
                title="Panel API Error",
                description=f"Could not fetch nodes from the panel: `{res.get('error', 'Unknown error')}`",
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        nodes = res.get("nodes") or []
        if not nodes:
            embed = discord.Embed(
                color=WARNING,
                title="No Nodes Configured",
                description="The panel returned 0 Proxmox nodes.",
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        lines = "\n".join(f"`#{n['id']}` - **{n['name']}**" for n in nodes)
        embed = discord.Embed(color=ACCENT, title="Proxmox Nodes", description=lines)
        embed.set_footer(text="Use /backup node node_id:<id> to backup a specific node")
        await interaction.followup.send(embed=embed, ephemeral=True)

    @backup_group.command(name="all", description="Backup all VMs and upload to Google Drive")
    @app_commands.describe(tier="Which plan tier to target (default: all)")
    @app_commands.choices(
        tier=[
            app_commands.Choice(name="All servers (free + paid)", value="all"),
            app_commands.Choice(name="Paid tier only", value="paid"),
            app_commands.Choice(name="Free tier only", value="free"),
        ]
    )
    async def backup_all(self, interaction: discord.Interaction, tier: str = "all") -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. Administrator permissions required.", ephemeral=True)
            return

        view = BackupAllConfirmView(interaction.user, tier, self)
        embed = discord.Embed(
            color=WARNING,
            title="⚠️ Confirm Cluster-Wide Backup",
            description=f"This will trigger `force=True` Proxmox backups for **all servers** ({_tier_label(tier)}). Continue?",
        )
        await interaction.response.send_message(embed=embed, view=view, ephemeral=True)
        try:
            view.message = await interaction.original_response()
        except Exception:
            pass

    @backup_group.command(name="node", description="Backup all VMs on a specific Proxmox node")
    @app_commands.describe(
        node_id="Node ID - use /backup nodes to find it",
        tier="Filter by plan tier (default: all)",
    )
    @app_commands.choices(
        tier=[
            app_commands.Choice(name="All servers (free + paid)", value="all"),
            app_commands.Choice(name="Paid tier only", value="paid"),
            app_commands.Choice(name="Free tier only", value="free"),
        ]
    )
    async def backup_node(self, interaction: discord.Interaction, node_id: app_commands.Range[int, 1, 999999], tier: str = "all") -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. Administrator permissions required.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        working_msg = await self._send_working(interaction, f"Triggering backup for node **#{node_id}** ({_tier_label(tier)})...")
        result = await panel_api.trigger_backups(node_id=node_id, tier=tier, force=True)
        await self._send_result(interaction, result, working_msg)

    @backup_group.command(name="vm", description="Backup a single VM by its panel server ID")
    @app_commands.describe(server_id="Server ID to backup (e.g. 42)")
    async def backup_vm(self, interaction: discord.Interaction, server_id: app_commands.Range[int, 1, 99999999]) -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. Administrator permissions required.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        working_msg = await self._send_working(interaction, f"Triggering instant backup for server **#{server_id}**...")
        result = await panel_api.trigger_backups(server_ids=[server_id], force=True)
        await self._send_result(interaction, result, working_msg)

    @backup_group.command(name="server", description="Backup multiple specific servers by comma-separated panel IDs")
    @app_commands.describe(ids="Comma-separated Server IDs: e.g. 42 or 1,2,5")
    async def backup_server(self, interaction: discord.Interaction, ids: str) -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. Administrator permissions required.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        server_ids: list[int] = []
        invalid_tokens: list[str] = []
        for raw in ids.split(","):
            tok = raw.strip()
            if not tok:
                continue
            if tok.isdigit() and int(tok) > 0:
                server_ids.append(int(tok))
            else:
                invalid_tokens.append(tok)

        if invalid_tokens or not server_ids:
            bad = ", ".join(f"`{t}`" for t in invalid_tokens[:10])
            embed = discord.Embed(
                color=DANGER,
                title="Invalid Server ID(s)",
                description=(
                    f"Invalid ID token(s): {bad}\n" if invalid_tokens else ""
                ) + "Provide valid positive comma-separated integers, e.g. `1,2,5`.",
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        ids_display = ", ".join(f"`#{i}`" for i in server_ids)
        working_msg = await self._send_working(interaction, f"Triggering backup for server(s): {ids_display}...")
        result = await panel_api.trigger_backups(server_ids=server_ids, force=True)
        await self._send_result(interaction, result, working_msg)

    @backup_group.command(name="set_tier", description="Mark a server as Paid (hourly cloud backups) or Free (standard)")
    @app_commands.describe(server_id="Server ID (find it in Admin -> Servers)", tier="Choose Paid or Free")
    @app_commands.choices(
        tier=[
            app_commands.Choice(name="Paid (Included in hourly cloud backups)", value="paid"),
            app_commands.Choice(name="Free (Standard / manual backups only)", value="free"),
        ]
    )
    async def backup_set_tier(self, interaction: discord.Interaction, server_id: app_commands.Range[int, 1, 99999999], tier: str) -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. Administrator permissions required.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        result = await panel_api.set_server_tier(server_id, tier)
        if not result or not result.get("ok"):
            err = (result or {}).get("error") or (result or {}).get("message") or "Unknown error updating server tier."
            embed = discord.Embed(color=DANGER, title="Tier Update Failed", description=err)
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        tier_badge = "💎 Paid Tier (Hourly Cloud Backups Active)" if tier == "paid" else "📦 Free Tier (Standard)"
        embed = discord.Embed(
            color=SUCCESS,
            title="✅ Server Plan Tier Updated",
            description=f"Server `#{server_id}` (**{result.get('name', 'Server')}**) has been marked as **{tier_badge}**.",
        )
        embed.set_footer(text="Paid servers are automatically backed up every hour at :00")
        await interaction.followup.send(embed=embed, ephemeral=True)

    async def _send_working(self, interaction: discord.Interaction, description: str) -> discord.WebhookMessage:
        embed = discord.Embed(
            color=WARNING,
            title="Dispatching Backups...",
            description=description + "\n\nFiles upload to Google Drive the moment each snapshot finishes.",
        )
        return await interaction.followup.send(embed=embed, ephemeral=True, wait=True)

    def _build_result_embed(self, result: dict) -> discord.Embed:
        if not result or result.get("ok") is False:
            err = (result or {}).get("error") or (result or {}).get("message") or "Unknown error - check panel logs."
            return discord.Embed(color=DANGER, title="Backup Trigger Failed", description=err)

        dispatched = result.get("dispatched", 0)
        skipped = result.get("skipped", 0)
        embed = discord.Embed(
            color=SUCCESS if dispatched > 0 else WARNING,
            title="Backup Triggered" if dispatched > 0 else "Nothing Dispatched",
            description=result.get("message", "Backup jobs dispatched."),
        )
        embed.add_field(name="Dispatched", value=f"`{dispatched}`", inline=True)
        embed.add_field(name="Skipped", value=f"`{skipped}`", inline=True)
        if dispatched > 0:
            embed.add_field(name="Google Drive", value=f"[Open Folder]({DRIVE_FOLDER_URL})", inline=True)
            embed.set_footer(text="Uploads happen immediately as each snapshot completes")
        else:
            embed.set_footer(text="No backup jobs were queued")
        return embed

    async def _send_result(
        self,
        interaction: discord.Interaction,
        result: dict,
        working_msg: discord.WebhookMessage,
    ) -> None:
        embed = self._build_result_embed(result)
        try:
            await working_msg.edit(embed=embed)
        except Exception:
            await interaction.followup.send(embed=embed, ephemeral=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(Backup(bot))
