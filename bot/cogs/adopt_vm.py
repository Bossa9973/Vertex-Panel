"""
cogs/adopt_vm.py — CEO Proxmox VM Adoption (/adopt-vm & vdb adopt-vm)
"""
from __future__ import annotations

import re
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from utils.permissions import check_is_ceo, is_ceo_user, log_to_channel
from utils.views import BaseSafeModal, BaseSafeView


def _parse_target_identifier(raw: str) -> tuple[Optional[int], Optional[str], Optional[str]]:
    """Classify user input into (target_user_id, target_discord_id, target_email)."""
    s = (raw or "").strip()
    if not s:
        return None, None, None
    if "@" in s:
        return None, None, s
    if s.startswith("<@") and s.endswith(">"):
        cleaned = re.sub(r"[^0-9]", "", s)
        return (None, cleaned or None, None)
    if s.isdigit() and len(s) > 12:
        return None, s, None
    if s.isdigit():
        return int(s), None, None
    return None, s, None


class CeoAdoptVmConfirmView(BaseSafeView):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        node_id: int,
        vmid: int,
        target_user_id: Optional[int],
        target_discord_id: Optional[str],
        target_email: Optional[str],
        name: Optional[str],
        custom_expiry_days: Optional[int],
        plan_tier: Optional[str],
        inspection: dict,
        is_public: bool = False,
    ):
        super().__init__(timeout=180)
        self.admin = admin
        self.node_id = node_id
        self.vmid = vmid
        self.target_user_id = target_user_id
        self.target_discord_id = target_discord_id
        self.target_email = target_email
        self.name = name
        self.custom_expiry_days = custom_expiry_days
        self.plan_tier = plan_tier
        self.inspection = inspection
        self.is_public = is_public

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if not is_ceo_user(interaction.user, interaction.guild):
            return await self.deny_interaction(interaction, "❌ Access Denied: CEO only.")
        return True

    @discord.ui.button(label="Adopt & Bind VM", style=discord.ButtonStyle.green, emoji="⚡")
    async def confirm_btn(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        prev_states = self.snapshot_disabled_states()
        self.disable_all()
        await interaction.response.edit_message(view=self)

        res = await panel_api.adopt_execute_vm(
            admin_discord_id=str(interaction.user.id),
            node_id=self.node_id,
            vmid=self.vmid,
            target_user_id=self.target_user_id,
            target_discord_id=self.target_discord_id,
            target_email=self.target_email,
            name=self.name,
            custom_expiry_days=self.custom_expiry_days,
            override_quota=True,
            plan_tier=self.plan_tier,
        )

        if not res.get("ok"):
            self.restore_disabled_states(prev_states)
            await interaction.edit_original_response(view=self)
            err_embed = discord.Embed(
                title="❌ VM Adoption Failed",
                description=f"**Error:** {res.get('error', 'Unknown failure')}",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=not self.is_public)
            return

        srv = res.get("server") or {}
        recipient_str = f"**{srv.get('user_name')}**" if self.is_public else f"**{srv.get('user_name')}** (`{srv.get('user_email')}`)"
        ip_str = "*(Sent via DM & Audit Log)*" if self.is_public else f"`{srv.get('ip')}`"

        success_embed = discord.Embed(
            title="✅ Proxmox VM Adopted Successfully",
            description=(
                f"Proxmox VM **#{srv.get('vmid')}** has been successfully adopted and bound to the panel.\n"
                "Existing virtual disks, operating system, and user data were preserved intact.\n\n"
                f"• **Server Name:** `{srv.get('name')}`\n"
                f"• **Server Slug / UUID:** `{srv.get('uuid_short')}`\n"
                f"• **Assigned IP:** {ip_str}\n"
                f"• **Hypervisor Node:** `{srv.get('node_name')}`\n"
                f"• **Recipient Account:** {recipient_str}\n"
                f"• **Tier:** `{str(srv.get('plan_tier', 'free')).upper()}`\n"
                f"• **Expiration Date:** `{srv.get('expires_at', 'None')}`\n"
            ),
            color=0x10B981,
        )
        success_embed.set_footer(text=f"Executed by CEO {interaction.user.name}")
        await interaction.edit_original_response(embed=success_embed, view=None)

        # Notify owner via DM if Discord ID is linked
        dm_sent = False
        owner_disc = str(srv.get("user_discord_id") or self.target_discord_id or "").strip()
        if owner_disc.isdigit():
            try:
                owner_user = interaction.client.get_user(int(owner_disc)) or await interaction.client.fetch_user(int(owner_disc))
                if owner_user:
                    dm_embed = discord.Embed(
                        title="⚡ Your VPS Has Been Adopted & Restored to Your Panel",
                        description=(
                            f"Proxmox VM **#{srv.get('vmid')}** (`{srv.get('name')}`) has been bound to your Vertex Panel account.\n\n"
                            f"• **Node:** `{srv.get('node_name')}`\n"
                            f"• **IP Address:** `{srv.get('ip')}`\n"
                            f"• **Expiration Date:** `{srv.get('expires_at', 'None')}`"
                        ),
                        color=0x10B981,
                    )
                    await owner_user.send(embed=dm_embed)
                    dm_sent = True
            except Exception as e:
                print(f"[adopt-vm] Could not DM {owner_disc}: {e}")

        # Audit log
        log_embed = discord.Embed(
            title="⚡ [Audit Log] Proxmox VM Adopted",
            description=(
                f"**CEO Operator:** {interaction.user.mention} (`{interaction.user.id}`)\n"
                f"**VMID / Name:** `#{srv.get('vmid')}` — `{srv.get('name')}` (`{srv.get('uuid_short')}`)\n"
                f"**Node / IP:** `{srv.get('node_name')}` (`{srv.get('ip')}`)\n"
                f"**Recipient:** `{srv.get('user_name')}` (`{srv.get('user_email')}`)\n"
                f"**DM Sent:** `{dm_sent}`"
            ),
            color=0x8B5CF6,
            timestamp=discord.utils.utcnow(),
        )
        await log_to_channel(interaction.client, log_embed)
        self.stop()

    @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary, emoji="❌")
    async def cancel_btn(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.edit_message(content="🛑 VM adoption canceled.", embed=None, view=None)
        self.stop()


class CeoAdoptVmModal(BaseSafeModal, title="⚡ CEO: Adopt Proxmox VM"):
    node_id_input = discord.ui.TextInput(
        label="Node ID",
        placeholder="e.g. 1 (Destination Proxmox Node)",
        required=True,
        max_length=6,
    )
    vmid_input = discord.ui.TextInput(
        label="Proxmox VMID",
        placeholder="e.g. 104 (Existing VMID on Proxmox)",
        required=True,
        max_length=10,
    )
    user_input = discord.ui.TextInput(
        label="Target User (ID, Discord ID, or Email)",
        placeholder="Leave blank to use original owner from archive",
        required=False,
        max_length=64,
    )
    custom_expiry_input = discord.ui.TextInput(
        label="Custom Expiry in Days (Optional)",
        placeholder="e.g. 30 (Leave blank for default)",
        required=False,
        max_length=5,
    )
    custom_name_input = discord.ui.TextInput(
        label="Custom Server Name (Optional)",
        placeholder="Leave blank to use Proxmox / Archive name",
        required=False,
        max_length=40,
    )

    def __init__(self, admin: Union[discord.Member, discord.User]):
        super().__init__()
        self.admin = admin

    async def on_submit(self, interaction: discord.Interaction) -> None:
        await interaction.response.defer(ephemeral=True)

        try:
            node_id = int(str(self.node_id_input.value).strip())
            vmid = int(str(self.vmid_input.value).strip())
            if node_id <= 0 or vmid < 100:
                await interaction.followup.send("❌ Node ID must be >= 1 and VMID must be >= 100.", ephemeral=True)
                return
        except ValueError:
            await interaction.followup.send("❌ Node ID and VMID must be valid numbers.", ephemeral=True)
            return

        expiry_raw = str(self.custom_expiry_input.value or "").strip()
        expiry_days: Optional[int] = None
        if expiry_raw:
            try:
                expiry_days = int(expiry_raw)
                if expiry_days < 1 or expiry_days > 3650:
                    await interaction.followup.send("❌ Custom Expiry Days must be between 1 and 3650.", ephemeral=True)
                    return
            except ValueError:
                await interaction.followup.send("❌ Custom Expiry Days must be a valid integer.", ephemeral=True)
                return

        target_user_id, target_discord_id, target_email = _parse_target_identifier(str(self.user_input.value or ""))
        name = str(self.custom_name_input.value).strip() if self.custom_name_input.value else None

        inspect_res = await panel_api.adopt_inspect_vm(
            admin_discord_id=str(interaction.user.id),
            node_id=node_id,
            vmid=vmid,
            target_user_id=target_user_id,
            target_discord_id=target_discord_id,
            target_email=target_email,
        )

        if not inspect_res.get("ok"):
            err_embed = discord.Embed(
                title="❌ Proxmox Inspection Failed",
                description=f"**Error:** {inspect_res.get('error', 'VM not found or unreachable')}",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        specs = inspect_res.get("specs") or {}
        node_info = inspect_res.get("node") or {}
        archive_info = inspect_res.get("archive") or {}
        target_user_info = inspect_res.get("target_user") or {}
        quota = inspect_res.get("quota") or {}
        ipam = inspect_res.get("ipam") or {}

        quota_str = "✅ Within Limits"
        if quota.get("exceeded"):
            quota_str = f"⚠️ **OVER QUOTA** ({quota.get('warning')})\n*CEO override will be applied upon confirmation.*"

        ip_str = "Next free IP in node pool"
        if ipam.get("previous_ip_available"):
            ip_str = f"Preserving previous IP: `{ipam.get('previous_ip')}`"

        preview_embed = discord.Embed(
            title="⚡ CEO VM Adoption Preview",
            description=(
                f"Ready to bind Proxmox VM **#{vmid}** to panel account.\n\n"
                f"• **Node:** `{node_info.get('name')}` (ID: {node_id})\n"
                f"• **Proxmox VM Name:** `{inspect_res.get('proxmox_name')}`\n"
                f"• **Power State:** `{inspect_res.get('power_status')}`\n"
                f"• **Hardware Specs:** `{specs.get('cpu')} vCPU` • `{specs.get('memory_mb')} MB RAM` • `{specs.get('disk_gb')} GB SSD`\n"
                f"• **Recipient User:** **{target_user_info.get('name', 'N/A')}** (`{target_user_info.get('email', 'N/A')}`)\n"
                f"• **IP Allocation:** {ip_str}\n"
                f"• **Expiry:** `{expiry_days or 30} Days`\n"
                f"• **Quota Status:** {quota_str}\n"
            ),
            color=0x8B5CF6,
        )
        preview_embed.set_footer(text="Click 'Adopt & Bind VM' to complete binding.")

        confirm_view = CeoAdoptVmConfirmView(
            admin=interaction.user,
            node_id=node_id,
            vmid=vmid,
            target_user_id=target_user_info.get("id"),
            target_discord_id=target_user_info.get("discord_id"),
            target_email=target_user_info.get("email"),
            name=name or inspect_res.get("proxmox_name"),
            custom_expiry_days=expiry_days,
            plan_tier=archive_info.get("plan_tier") or "free",
            inspection=inspect_res,
            is_public=False,
        )
        confirm_view.message = await interaction.followup.send(embed=preview_embed, view=confirm_view, ephemeral=True, wait=True)


class OpenModalView(BaseSafeView):
    def __init__(self, admin: Union[discord.Member, discord.User]):
        super().__init__(timeout=120)
        self.admin = admin

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if not is_ceo_user(interaction.user, interaction.guild):
            return await self.deny_interaction(interaction, "❌ Access Denied: CEO only.")
        return True

    @discord.ui.button(label="Open Adoption Form", style=discord.ButtonStyle.primary, emoji="📋")
    async def open_modal(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.send_modal(CeoAdoptVmModal(admin=interaction.user))


class AdoptVmCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @commands.command(name="adopt-vm")
    async def adopt_vm_prefix_cmd(
        self,
        ctx: commands.Context,
        node_id: Optional[int] = None,
        vmid: Optional[int] = None,
        user: Optional[Union[discord.Member, discord.User, str]] = None,
    ) -> None:
        """Usage: vdb adopt-vm or vdb adopt-vm <node_id> <vmid> [@user]"""
        if not is_ceo_user(ctx.author, ctx.guild):
            await ctx.send("❌ Access Denied: This command is CEO-only.", delete_after=5)
            return

        if node_id is None or vmid is None:
            modal_trigger_embed = discord.Embed(
                title="⚡ CEO: Adopt Proxmox VM",
                description=(
                    "Re-link and adopt an existing Virtual Machine still present on a Proxmox hypervisor "
                    "into a panel user account without losing data.\n\n"
                    "Click the button below to open the setup form, or run:\n"
                    "`vdb adopt-vm <node_id> <vmid> [@user]`"
                ),
                color=0x8B5CF6,
            )
            modal_trigger_embed.set_footer(text="CEO Executive Action • Vertex Virtualization Engine")
            view = OpenModalView(admin=ctx.author)
            view.message = await ctx.send(embed=modal_trigger_embed, view=view)
            return

        target_user_id: Optional[int] = None
        target_discord_id: Optional[str] = None
        target_email: Optional[str] = None
        if isinstance(user, (discord.Member, discord.User)):
            target_discord_id = str(user.id)
        elif user:
            target_user_id, target_discord_id, target_email = _parse_target_identifier(str(user))

        inspect_res = await panel_api.adopt_inspect_vm(
            admin_discord_id=str(ctx.author.id),
            node_id=node_id,
            vmid=vmid,
            target_user_id=target_user_id,
            target_discord_id=target_discord_id,
            target_email=target_email,
        )

        if not inspect_res.get("ok"):
            await ctx.send(f"❌ Inspection failed: {inspect_res.get('error', 'VM not found')}")
            return

        specs = inspect_res.get("specs") or {}
        node_info = inspect_res.get("node") or {}
        archive_info = inspect_res.get("archive") or {}
        target_user_info = inspect_res.get("target_user") or {}
        quota = inspect_res.get("quota") or {}

        quota_str = "✅ Within Limits"
        if quota.get("exceeded"):
            quota_str = f"⚠️ **OVER QUOTA** ({quota.get('warning')})\n*CEO override will be applied upon confirmation.*"

        preview_embed = discord.Embed(
            title="⚡ CEO VM Adoption Preview",
            description=(
                f"Ready to bind Proxmox VM **#{vmid}** to panel account.\n\n"
                f"• **Node:** `{node_info.get('name')}` (ID: {node_id})\n"
                f"• **Proxmox VM Name:** `{inspect_res.get('proxmox_name')}`\n"
                f"• **Power State:** `{inspect_res.get('power_status')}`\n"
                f"• **Hardware Specs:** `{specs.get('cpu')} vCPU` • `{specs.get('memory_mb')} MB RAM` • `{specs.get('disk_gb')} GB SSD`\n"
                f"• **Recipient User:** **{target_user_info.get('name', 'N/A')}**\n"
                f"• **Quota Status:** {quota_str}\n"
            ),
            color=0x8B5CF6,
        )
        confirm_view = CeoAdoptVmConfirmView(
            admin=ctx.author,
            node_id=node_id,
            vmid=vmid,
            target_user_id=target_user_info.get("id"),
            target_discord_id=target_user_info.get("discord_id"),
            target_email=target_user_info.get("email"),
            name=inspect_res.get("proxmox_name"),
            custom_expiry_days=None,
            plan_tier=archive_info.get("plan_tier") or "free",
            inspection=inspect_res,
            is_public=True,
        )
        confirm_view.message = await ctx.send(embed=preview_embed, view=confirm_view)

    @app_commands.command(name="adopt-vm", description="[CEO Only] Adopt and re-bind an existing Proxmox VM to a user account")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(
        node_id="Proxmox Hypervisor Node ID",
        vmid="Existing Proxmox VMID",
        user="Target user account to give the VM to",
        custom_expiry_days="Custom expiration period in days (1-3650, optional)",
    )
    async def adopt_vm_slash_cmd(
        self,
        interaction: discord.Interaction,
        node_id: Optional[app_commands.Range[int, 1, 999999]] = None,
        vmid: Optional[app_commands.Range[int, 100, 999999999]] = None,
        user: Optional[Union[discord.Member, discord.User]] = None,
        custom_expiry_days: Optional[app_commands.Range[int, 1, 3650]] = None,
    ) -> None:
        if not check_is_ceo(interaction):
            await interaction.response.send_message("❌ Access Denied: This command is CEO-only.", ephemeral=True)
            return

        if node_id is None or vmid is None:
            await interaction.response.send_modal(CeoAdoptVmModal(admin=interaction.user))
            return

        await interaction.response.defer(ephemeral=True)
        target_discord_id = str(user.id) if user else None
        inspect_res = await panel_api.adopt_inspect_vm(
            admin_discord_id=str(interaction.user.id),
            node_id=node_id,
            vmid=vmid,
            target_discord_id=target_discord_id,
        )

        if not inspect_res.get("ok"):
            err_embed = discord.Embed(
                title="❌ Proxmox Inspection Failed",
                description=f"**Error:** {inspect_res.get('error', 'VM not found or unreachable')}",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        specs = inspect_res.get("specs") or {}
        node_info = inspect_res.get("node") or {}
        archive_info = inspect_res.get("archive") or {}
        target_user_info = inspect_res.get("target_user") or {}
        quota = inspect_res.get("quota") or {}

        quota_str = "✅ Within Limits"
        if quota.get("exceeded"):
            quota_str = f"⚠️ **OVER QUOTA** ({quota.get('warning')})\n*CEO override will be applied upon confirmation.*"

        preview_embed = discord.Embed(
            title="⚡ CEO VM Adoption Preview",
            description=(
                f"Ready to bind Proxmox VM **#{vmid}** to panel account.\n\n"
                f"• **Node:** `{node_info.get('name')}` (ID: {node_id})\n"
                f"• **Proxmox VM Name:** `{inspect_res.get('proxmox_name')}`\n"
                f"• **Power State:** `{inspect_res.get('power_status')}`\n"
                f"• **Hardware Specs:** `{specs.get('cpu')} vCPU` • `{specs.get('memory_mb')} MB RAM` • `{specs.get('disk_gb')} GB SSD`\n"
                f"• **Recipient User:** **{target_user_info.get('name', 'N/A')}** (`{target_user_info.get('email', 'N/A')}`)\n"
                f"• **Expiry:** `{custom_expiry_days or 30} Days`\n"
                f"• **Quota Status:** {quota_str}\n"
            ),
            color=0x8B5CF6,
        )
        confirm_view = CeoAdoptVmConfirmView(
            admin=interaction.user,
            node_id=node_id,
            vmid=vmid,
            target_user_id=target_user_info.get("id"),
            target_discord_id=target_user_info.get("discord_id"),
            target_email=target_user_info.get("email"),
            name=inspect_res.get("proxmox_name"),
            custom_expiry_days=custom_expiry_days,
            plan_tier=archive_info.get("plan_tier") or "free",
            inspection=inspect_res,
            is_public=False,
        )
        confirm_view.message = await interaction.followup.send(embed=preview_embed, view=confirm_view, ephemeral=True, wait=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(AdoptVmCog(bot))
