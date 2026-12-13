"""
cogs/public.py — Public User Commands (/help, /plans, /earn, /redeem)
"""
from __future__ import annotations

import discord
from discord import app_commands
from discord.ext import commands

import config
import panel_api
from utils.formatting import add_chunked_fields, safe_float
from utils.permissions import check_is_ceo, is_admin, is_admin_member, log_to_channel


class PublicCommands(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @app_commands.command(name="help", description="Show all available commands")
    async def help_cmd(self, interaction: discord.Interaction) -> None:
        is_ceo = check_is_ceo(interaction)
        is_adm = is_admin(interaction)
        is_staff = is_adm or is_admin_member(interaction.user, interaction.guild, self.bot)

        embed = discord.Embed(title="🚀 Vertex Helper | Command Center", color=0x5865F2)

        if is_ceo:
            embed.add_field(
                name="👑 Executive & Balance Operations (CEO Only)",
                value=(
                    "`/staff-strike @staff <strike> <reason>` — Staff disciplinary enforcement\n"
                    "`/staff-audit [@staff]` — Audit staff strikes, promos & actions\n"
                    "`/add_bolts @user` — Issue verified Bolt promo codes with eligibility audit\n"
                    "`/add_balance` / `/deduct_balance` / `/set_balance` (or `/balance add|deduct|set`)\n"
                    "`/revoke_promo [@user]` — Revoke active promo codes\n"
                    "`/add_invites @user <amt>` / `/add_messages @user <amt>` — Adjust stats\n"
                    "`/reset_user_stats @user` / `/reset_all_stats` — Reset community stats\n"
                    "`/2x <action>` — Launch, inspect, or stop 2X Multiplier events\n"
                    "`/activity-grace` (`status`, `cancel`) — Launch or cancel grace campaigns\n"
                    "`/list-ba` / `/sync-ba` / `/punish-ba` — Booster abuse management\n"
                    "`/adopt-vm` (or `vdb adopt-vm <node_id> <vmid>`) — Adopt Proxmox VM\n"
                    "`vdb regive-toggle` & `!sync [clear-global]` — Program toggle & slash sync"
                ),
                inline=False,
            )

        if is_adm or is_staff:
            embed.add_field(
                name="🛡️ Infrastructure, Moderation & Abuse (Staff / Admin)",
                value=(
                    "`/userinfo @user` & `/txinfo <ref_id>` — Inspect accounts & transactions (Staff+)\n"
                    "`/fix-status @user` — Reset `install_failed` servers back to ready (Staff+)\n"
                    "`/restore-vm @user` / `/re-give @user` — Redeploy or re-give VMs (Staff+)\n"
                    "`/resolve-ticket` / `/ticket-audit` / `/ticket-stats` — Ticket reward audit (Staff+)\n"
                    "`/secure-ba` — Review active boosters (Staff+ / CEO)\n"
                    "`/relocate_node` — Toggle node inbound relocations (Relocation Role+)\n"
                    "`/vm-delete @user` & `/relocate @user` — Verified delete / relocate (Admin+)\n"
                    "`/backup nodes|all|node|vm|server|set_tier` — Proxmox → Drive backups (Admin+)\n"
                    "`/purge-inactive` — Inactivity sweep (Admin+)\n"
                    "`/listabuse` / `/listabusers` / `/abusers` / `/punish_all_abusers` / `/suspend` / `/unsuspend` (Admin+)\n"
                    "`vdb vm-global-redeploy` — Global VM redeployment rule (Head Admin+)\n"
                    "`/set_log_channel #channel` (Admin+) & `vdb spawnpanel` (Staff+)"
                ),
                inline=False,
            )

        embed.add_field(
            name="📊 Public Commands",
            value=(
                "`/earn` — View Free VPS Plans, invite milestones & rewards\n"
                "`/plans` — View all VPS plans & prices from dashboard\n"
                "`/redeem <code>` — Redeem a Bolt promo code\n"
                "`/help` — Show this menu"
            ),
            inline=False,
        )
        embed.set_footer(text="Vertex Host | Powering the Community")
        await interaction.response.send_message(embed=embed, ephemeral=True)

    @app_commands.command(
        name="plans",
        description="View all available VPS plans, hardware specs and BOLT pricing from the dashboard",
    )
    async def view_plans(self, interaction: discord.Interaction) -> None:
        await interaction.response.defer(ephemeral=True)
        res = await panel_api.get_plans_and_rewards()
        if res.get("ok") is False:
            err_embed = discord.Embed(
                title="⚠️ Could Not Load Plans",
                description=f"Failed to fetch live plans from the Vertex Panel: `{res.get('error', 'API unreachable')}`",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        plans = res.get("plans") or res.get("vps_plans") or []
        tasks = res.get("award_tasks") or []

        embed = discord.Embed(
            title="🖥️ Official Vertex VPS Plans & Community Tasks",
            description="All plans and compute tiers available on the Vertex Panel:",
            color=0x3B82F6,
            timestamp=discord.utils.utcnow(),
        )

        plan_lines = []
        for p in plans:
            p_name = p.get("name", "VPS Plan")
            p_price = safe_float(p.get("price_bolts", p.get("amount", 0)))
            p_specs = (
                p.get("specs_text")
                or f"{p.get('cpu', 1)} vCPU • {p.get('ram_mb', 1024)} MB RAM • {p.get('disk_gb', 20)} GB Disk"
            )
            desc = f" — *{p.get('description')}*" if p.get("description") else ""
            plan_lines.append(f"• **{p_name}**: `⚡ {p_price:,.0f} BOLTs`\n  └ `{p_specs}`{desc}")

        add_chunked_fields(
            embed=embed,
            field_title="🖥️ VPS Cloud Instances",
            lines=plan_lines,
            max_len=1000,
            empty_message="*No VPS plans currently configured on dashboard.*",
            max_fields=4,
        )

        if tasks:
            task_lines = []
            for t in tasks:
                t_title = t.get("title", "Task")
                t_reward = safe_float(t.get("reward_bolts", t.get("amount", 0)))
                t_desc = t.get("description") or t.get("requirement") or ""
                task_lines.append(f"• **{t_title}**: `⚡ {t_reward:,.0f} BOLTs`\n  └ *{t_desc}*")
            add_chunked_fields(
                embed=embed,
                field_title="🎁 Community Earn Rewards",
                lines=task_lines,
                max_len=1000,
                empty_message="No tasks configured.",
                max_fields=3,
            )

        embed.set_footer(text=f"Deploy anytime at {config.PANEL_PUBLIC_URL}")
        await interaction.followup.send(embed=embed, ephemeral=True)

    @app_commands.command(
        name="earn",
        description="View Vertex Free VPS Plans, invite milestones and Discord community rewards",
    )
    async def earn_cmd(self, interaction: discord.Interaction) -> None:
        await interaction.response.defer(ephemeral=True)
        earn_url = f"{config.PANEL_PUBLIC_URL}/earn"

        embed = discord.Embed(
            title="⚡ Vertex Free VPS Plans & Community Tasks",
            description=(
                "Complete Discord community challenges and invite friends to earn free BOLTs added directly to your account balance!\n\n"
                "**Vertex Free VPS Plans & Milestones:**\n"
                "• **VPS Nano**: 5 invites | 1k bolts • 100GB Storage • 13 GB RAM DDR4 • 3 Cores\n"
                "• **VPS Micro**: 8 invites | 1.6k bolts • 160GB Storage • 21 GB RAM DDR4 • 4 Cores\n"
                "• **VPS Mini**: 10 invites | 2k bolts • 200GB Storage • 25 GB RAM DDR4 • 6 Cores\n"
                "• **VPS Small**: 12 invites | 2.4k bolts • 240GB Storage • 30 GB RAM DDR4 • 6 Cores\n"
                "• **VPS Medium**: 15 invites | 3k bolts • 300GB Storage • 32 GB RAM DDR4 • 8 Cores\n"
                "• **VPS Large**: 16 invites | 3.2k bolts • 320GB Storage • 40 GB RAM DDR4 • 8 Cores\n"
                "• **VPS XL**: 20 invites | 4k bolts • 400GB Storage • 50 GB RAM DDR4 • 10 Cores\n"
                "• **VPS XXL**: 25 invites | 5k bolts • 500GB Storage • 64 GB RAM DDR4 • 10 Cores\n"
                "• **VPS Jumbo**: 30 invites | 6k bolts • 650GB Storage • 80 GB RAM DDR4 • 12 Cores\n"
                "• **VPS Enterprise**: 40 invites | 8k bolts • 800GB Storage • 96 GB RAM DDR4 • 16 Cores"
            ),
            color=0xF59E0B,
            timestamp=discord.utils.utcnow(),
        )
        embed.add_field(
            name="🚀 Additional Community Earn Tasks",
            value=(
                "• **1 Server Boost**: `⚡ 3,000 BOLTs`\n"
                "• **2 Server Boosts**: `⚡ 5,000 BOLTs`\n"
                "• **200 Messages Sent**: `⚡ 3,000 BOLTs`\n"
                "• **300 Messages Sent**: `⚡ 3,000 BOLTs`"
            ),
            inline=False,
        )
        embed.set_footer(text=f"Claim directly in your dashboard at {earn_url}")

        view = discord.ui.View()
        view.add_item(
            discord.ui.Button(
                label="Open Dashboard /earn Tab",
                url=earn_url,
                style=discord.ButtonStyle.link,
                emoji="⚡",
            )
        )
        await interaction.followup.send(embed=embed, view=view, ephemeral=True)

    @app_commands.command(name="redeem", description="Redeem a Bolt promo code")
    async def redeem(self, interaction: discord.Interaction, code: str) -> None:
        await interaction.response.defer(ephemeral=True)
        normalized_code = code.strip().upper()
        result = await panel_api.redeem_code(normalized_code, str(interaction.user.id))

        if result.get("ok"):
            amount = result.get("amount", 0)
            new_balance = result.get("new_balance", 0)
            embed = discord.Embed(
                title="⚡ Code Redeemed!",
                description=result.get("message", "Credits added to your account."),
                color=0x22C55E,
            )
            embed.add_field(name="Amount", value=f"**{amount} credits**", inline=True)
            embed.add_field(name="New Balance", value=f"**{new_balance} credits**", inline=True)
            embed.set_footer(text="Vertex Panel | Account System")
            await interaction.followup.send(embed=embed, ephemeral=True)

            log_embed = discord.Embed(
                title="🎁 [Audit Log] Bolt Promo Code Redeemed",
                color=0x22C55E,
                timestamp=discord.utils.utcnow(),
            )
            log_embed.add_field(name="User", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
            log_embed.add_field(name="Code", value=f"`{normalized_code}`", inline=True)
            log_embed.add_field(name="Amount Claimed", value=f"**{amount} credits**", inline=True)
            log_embed.add_field(name="New Balance", value=f"**{new_balance} credits**", inline=True)
            log_embed.set_footer(text="Vertex Redemption Logger")
            await log_to_channel(self.bot, log_embed)
        else:
            embed = discord.Embed(
                title="❌ Redemption Error",
                description=result.get(
                    "error",
                    "Your Discord account is not linked to a Vertex panel account. Please sign in at the panel and link your Discord first.",
                ),
                color=0xEF4444,
            )
            embed.set_footer(text="Vertex Panel | Account System")
            await interaction.followup.send(embed=embed, ephemeral=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(PublicCommands(bot))
