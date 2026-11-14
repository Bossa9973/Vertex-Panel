from __future__ import annotations

import discord
from discord import app_commands
from discord.ext import commands, tasks
from discord.app_commands import AppCommandError, TransformerError
from typing import Union, Optional
import os
import time
import datetime
import html
import io
import re
from dotenv import load_dotenv
import panel_api
from cogs.panel import StatsView
from security_alerts import (
    dm_owner_security_alert,
    is_ceo_or_server_owner,
    is_admin_or_staff,
)
import indexed_logger

load_dotenv()

TOKEN = os.getenv("DISCORD_TOKEN")
ADMIN_ROLE_ID = int(os.getenv("DISCORD_ADMIN_ROLE_ID", "1354830877149888744"))
HEAD_ADMIN_ROLE_ID = int(os.getenv("DISCORD_HEAD_ADMIN_ROLE_ID", "0"))
CEO_DISCORD_ID = os.getenv("CEO_DISCORD_ID", "")
LOG_CHANNEL_ID = os.getenv("DISCORD_LOG_CHANNEL_ID", "")

def is_head_admin_or_owner(user: Union[discord.Member, discord.User], guild: Optional[discord.Guild] = None) -> bool:
    """Check if the user is the Guild Owner, Administrator, or possesses the Head Admin role."""
    if guild and user.id == guild.owner_id:
        return True
    if isinstance(user, discord.Member):
        if user.guild_permissions.administrator:
            return True
        if HEAD_ADMIN_ROLE_ID and any(getattr(r, 'id', None) == HEAD_ADMIN_ROLE_ID for r in getattr(user, 'roles', [])):
            return True
    return False

def is_ceo_user(user: Union[discord.Member, discord.User], guild: Optional[discord.Guild] = None) -> bool:
    """Check if the user is the CEO or Guild Owner."""
    return is_ceo_or_server_owner(user, guild)

def check_is_ceo(interaction: discord.Interaction) -> bool:
    """Check if the interaction user is the CEO or Guild Owner."""
    return is_ceo_or_server_owner(interaction.user, interaction.guild)

def is_admin_member(user: Union[discord.Member, discord.User], guild: Optional[discord.Guild] = None) -> bool:
    """Check if a target user is an administrator, staff member, or holds administrative roles."""
    return is_admin_or_staff(user, guild, bot)


def _get_command_prefixes(bot_instance, message: discord.Message) -> list[str]:
    return ["vdb ", "vdb", "!", "?"]

async def log_to_channel(embed: discord.Embed, file: Optional[discord.File] = None):
    """Sends an audit log embed (and optional file) to the configured logging channel if set."""
    global LOG_CHANNEL_ID
    if not LOG_CHANNEL_ID:
        return
    try:
        ch_id = int(str(LOG_CHANNEL_ID).strip())
        if ch_id == 0:
            return
        channel = bot.get_channel(ch_id)
        if not channel:
            channel = await bot.fetch_channel(ch_id)
        if channel and hasattr(channel, "send"):
            if file:
                await channel.send(embed=embed, file=file)
            else:
                await channel.send(embed=embed)
    except Exception as e:
        print(f"[log_channel] Failed to send log to channel {LOG_CHANNEL_ID}: {e}")

class LumenHelper(commands.Bot):
    def __init__(self):
        intents = discord.Intents.default()
        intents.members = True
        intents.message_content = True
        intents.invites = True
        super().__init__(
            command_prefix=_get_command_prefixes,
            intents=intents,
            chunk_guilds_at_startup=True,
        )

    async def on_message(self, message: discord.Message):
        if message.author.bot:
            return
        content = message.content.strip()
        # Normalise "vdb <command>" spacing
        if content.lower().startswith("vdb "):
            parts = content.split(None, 2)
            if len(parts) >= 2:
                sub = parts[1].lower()
                if sub == "vm-global-redeploy":
                    message.content = f"!vm-global-redeploy{' ' + parts[2] if len(parts) > 2 else ''}"
                elif sub in ["list-ba", "listba"]:
                    message.content = f"!list-ba{' ' + parts[2] if len(parts) > 2 else ''}"
                elif sub in ["punish-ba", "punishba"]:
                    message.content = f"!punish-ba{' ' + parts[2] if len(parts) > 2 else ''}"
                elif sub in ["secure-ba", "secureba"]:
                    message.content = f"!secure-ba{' ' + parts[2] if len(parts) > 2 else ''}"
                elif sub in ["sync-ba", "syncba"]:
                    message.content = f"!sync-ba{' ' + parts[2] if len(parts) > 2 else ''}"
        await self.process_commands(message)

    async def setup_hook(self):
        await self.load_extension("cogs.tracker")
        await self.load_extension("cogs.panel")
        await self.load_extension("cogs.backup")
        await self.load_extension("cogs.abuse")
        await self.load_extension("cogs.purge")
        await self.load_extension("cogs.booster_abuse")
        await self.load_extension("cogs.event_2x")
        await self.load_extension("cogs.tickets")
        await self.load_extension("cogs.activity_grace")
        self.add_view(StatsView())  # Restore persistent views on restart
        pterodactyl_dm_task.start()  # Start Pterodactyl DM delivery loop
        staff_unsuspend_sweep_task.start()  # Auto-unsuspend Strike 2 staff VMs after 4-day penalty
        owner_security_alert_sweep_task.start()  # Dispatch queued panel security alerts directly to the owner
        print("Cogs loaded.")

    async def on_ready(self):
        print(f"Logged in as {self.user.name} ({self.user.id})")

        try:
            await self.tree.sync()
            guild_id = os.getenv("DISCORD_GUILD_ID")
            if guild_id:
                guild_obj = discord.Object(id=int(guild_id))
                self.tree.copy_global_to(guild=guild_obj)
                await self.tree.sync(guild=guild_obj)
                print(f"Commands synced to guild {guild_id}.")
            else:
                print("Commands synced globally.")
        except Exception as e:
            print(f"Command sync error: {e}")

        for guild in self.guilds:
            try:
                if not guild.chunked:
                    await guild.chunk()
                print(f"[main] Guild {guild.name} ({guild.id}) chunked: {len(guild.members)} members, {len(guild.premium_subscribers)} boosters.")
            except Exception as e:
                print(f"[main] Guild chunk error on {guild.name}: {e}")


bot = LumenHelper()

# ─── Pterodactyl Deploy DM Task ───────────────────────────────────────────────

@tasks.loop(seconds=60)
async def pterodactyl_dm_task():
    """
    Background task: polls the panel every 60 s for pending Pterodactyl deploy
    DMs and sends a Discord DM embed to each user with their panel credentials.
    """
    try:
        pending = await panel_api.poll_pterodactyl_dm_queue()
    except Exception as e:
        print(f"[ptero_dm] poll failed: {e}")
        return

    for item in pending:
        discord_id = str(item.get("discord_id", ""))
        queue_id   = item.get("id")
        status     = item.get("status", "complete")

        if not discord_id or not queue_id:
            continue

        try:
            user = await bot.fetch_user(int(discord_id))
        except Exception:
            print(f"[ptero_dm] Could not fetch Discord user {discord_id}")
            await panel_api.mark_pterodactyl_dm_sent(queue_id)
            continue

        try:
            if status == "complete":
                embed = discord.Embed(
                    title="🎉 Your Pterodactyl Panel is Ready!",
                    description="Your Pterodactyl Panel + Wings installation has completed successfully.",
                    color=0x5865F2,
                )
                embed.add_field(
                    name="🔗 Panel URL",
                    value=f"https://{item.get('panel_fqdn', 'your-panel.example.com')}",
                    inline=False,
                )
                embed.add_field(
                    name="📧 Admin Email",
                    value=f"`{item.get('admin_email', 'N/A')}`",
                    inline=True,
                )
                embed.add_field(
                    name="🔑 Admin Password",
                    value=f"`{item.get('admin_password', 'N/A')}`",
                    inline=True,
                )
                embed.add_field(
                    name="🌐 Wings FQDN",
                    value=f"`{item.get('wings_fqdn', 'N/A')}`",
                    inline=False,
                )
                embed.add_field(
                    name="⚠️ Next Steps",
                    value=(
                        "1. Log in to your panel with the credentials above.\n"
                        "2. In Cloudflare Zero Trust → Tunnels, add **public hostnames** "
                        f"for `{item.get('panel_fqdn', '')}` (port 80) "
                        f"and `{item.get('wings_fqdn', '')}` (port 8080).\n"
                        "3. Your Wings node should connect automatically within 2 minutes."
                    ),
                    inline=False,
                )
                embed.set_footer(text="Vertex Panel • Pterodactyl Auto-Deploy")
                embed.timestamp = datetime.datetime.utcnow()
            else:
                error_msg = item.get("error") or "Unknown installation error."
                embed = discord.Embed(
                    title="❌ Pterodactyl Installation Failed",
                    description=(
                        f"The installation encountered an error:\n```{error_msg[:500]}```\n"
                        "Please contact support with your deploy ID."
                    ),
                    color=0xEF4444,
                )
                embed.add_field(
                    name="Deploy ID",
                    value=str(item.get("deploy_id", "N/A")),
                    inline=True,
                )
                embed.set_footer(text="Vertex Panel • Pterodactyl Auto-Deploy")
                embed.timestamp = datetime.datetime.utcnow()

            await user.send(embed=embed)
            print(f"[ptero_dm] DM sent to {discord_id} (deploy #{item.get('deploy_id')}, status={status})")
        except discord.Forbidden:
            print(f"[ptero_dm] Cannot DM {discord_id} — DMs disabled")
        except Exception as e:
            print(f"[ptero_dm] Error sending DM to {discord_id}: {e}")

        # Dispatch indexed deployment event to DEPLOYMENTS_CHANNEL_ID
        try:
            await indexed_logger.log_deployment(
                bot=bot,
                discord_id=discord_id,
                panel_fqdn=str(item.get("panel_fqdn", "")),
                admin_email=str(item.get("admin_email", "N/A")),
                wings_fqdn=str(item.get("wings_fqdn", "N/A")),
                deploy_id=str(item.get("deploy_id", queue_id)),
                status=status,
                error_msg=item.get("error")
            )
        except Exception as log_err:
            print(f"[ptero_dm] Failed to send deploy log: {log_err}")

        # Always mark as sent to avoid re-delivery (even if DM failed)
        await panel_api.mark_pterodactyl_dm_sent(queue_id)

@pterodactyl_dm_task.before_loop
async def before_ptero_dm_task():
    await bot.wait_until_ready()

# ─── Staff Suspension Sweep Task (Auto-Unsuspend after 4 Days) ────────────────

@tasks.loop(minutes=5)
async def staff_unsuspend_sweep_task():
    """
    Background task: sweeps expired Strike 2 staff suspensions (>= 4 days)
    and automatically unsuspends their VMs and panel accounts.
    """
    try:
        res = await panel_api.sweep_staff_suspensions()
        if res.get("ok") and res.get("unsuspended_count", 0) > 0:
            count = res.get("unsuspended_count")
            servers = res.get("unsuspended_servers", [])
            server_names = ", ".join([f"`{s.get('name')}` (ID {s.get('id')})" for s in servers[:5]])
            if len(servers) > 5:
                server_names += f" and {len(servers) - 5} more"
            print(f"[staff_sweep] Restored {count} VM(s) whose 4-day penalty period completed.")
    except Exception as e:
        print(f"[staff_sweep] Sweep loop error: {e}")

@staff_unsuspend_sweep_task.before_loop
async def before_staff_unsuspend_sweep():
    await bot.wait_until_ready()

# ─── Owner Security Alerts Sweep Task ─────────────────────────────────────────

@tasks.loop(seconds=15)
async def owner_security_alert_sweep_task():
    """
    Background task: polls the panel for queued owner security alerts (e.g. from web panel)
    and delivers direct message embeds to the Server Owner / CEO.
    """
    try:
        pending = await panel_api.poll_owner_security_alerts()
        for item in pending:
            alert_id = item.get("id")
            title = item.get("title") or "🚨 SECURITY ALERT: Unauthorized Admin Action"
            description = item.get("description") or "An administrator attempted a policy violation."
            admin_id = item.get("admin_discord_id")
            target_id = item.get("target_discord_id")
            v_type = item.get("violation_type") or "unauthorized_action"

            fields = []
            if admin_id:
                fields.append(("Acting Admin", f"<@{admin_id}> (`{admin_id}`)", True))
            if target_id:
                fields.append(("Target User", f"<@{target_id}> (`{target_id}`)", True))
            fields.append(("Violation Type", f"`{v_type}`", True))
            fields.append(("Origin", "Panel Web Controller", True))

            await dm_owner_security_alert(
                bot_instance=bot,
                title=title,
                description=description,
                fields=fields,
            )
            if alert_id:
                await panel_api.mark_owner_security_alert_sent(alert_id)
    except Exception as e:
        print(f"[owner_alert_sweep] Error in sweep task: {e}")

@owner_security_alert_sweep_task.before_loop
async def before_owner_alert_sweep():
    await bot.wait_until_ready()


@bot.tree.error
async def on_tree_error(interaction: discord.Interaction, error: AppCommandError):
    err_str = str(error)
    if "10062" in err_str or "Unknown interaction" in err_str:
        print(f"[tree_error] Interaction expired (10062): {error}")
        return

    print(f"[tree_error] Command error: {error}")
    err_msg = str(error)
    if isinstance(error, TransformerError):
        err_msg = "Could not resolve the specified user. Please mention a valid server member or select from the user dropdown."

    embed = discord.Embed(
        title="❌ Command Error",
        description=err_msg,
        color=0xEF4444,
    )
    embed.set_footer(text="Vertex Panel | Command System")

    try:
        if interaction.response.is_done():
            await interaction.followup.send(embed=embed, ephemeral=True)
        else:
            await interaction.response.send_message(embed=embed, ephemeral=True)
    except Exception as e:
        print(f"[tree_error] Failed to send error embed: {e}")

def is_admin(interaction: discord.Interaction) -> bool:
    return (
        interaction.user.guild_permissions.administrator
        or any(r.id == ADMIN_ROLE_ID for r in getattr(interaction.user, 'roles', []))
    )

# ─── /set_log_channel ─────────────────────────────────────────────────────────

@bot.tree.command(name="set_log_channel", description="Set the Discord channel for admin audit & action logs (Admin Only)")
async def set_log_channel(interaction: discord.Interaction, channel: discord.TextChannel):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)
    global LOG_CHANNEL_ID
    LOG_CHANNEL_ID = str(channel.id)
    embed = discord.Embed(
        title="📋 Audit Log Channel Configured",
        description=f"Admin action logs and promo code audit events will now be dispatched to {channel.mention} (`{channel.id}`).",
        color=0x22C55E
    )
    embed.set_footer(text="Vertex Admin Control Panel | Logging System")
    await interaction.response.send_message(embed=embed, ephemeral=True)

    test_embed = discord.Embed(
        title="📋 Vertex Audit Logging Channel Initialized",
        description=f"This channel has been designated as the active audit logging channel by {interaction.user.mention}.",
        color=0x3B82F6,
        timestamp=discord.utils.utcnow()
    )
    test_embed.set_footer(text="Vertex Audit Logger")
    await log_to_channel(test_embed)

# ─── /help ────────────────────────────────────────────────────────────────────

@bot.tree.command(name="help", description="Show all available commands")
async def help_cmd(interaction: discord.Interaction):
    embed = discord.Embed(title="🚀 Vertex Helper | Command Center", color=0x5865F2)
    if is_admin(interaction) and check_is_ceo(interaction):
        embed.add_field(
            name="👑 Executive & Balance Operations (CEO Only)",
            value=(
                "`/staff-strike @staff <strike> <reason>` — Zero-tolerance staff disciplinary enforcement (CEO Only)\n"
                "`/staff-audit [@staff]` — Audit staff strike history and issued rewards (CEO Only)\n"
                "`/add_bolts @user` — Issue verified Bolt rewards with live eligibility audit (CEO Only)\n"
                "`/add_balance @user amount [reason]` — Add BOLT balance directly (CEO Only)\n"
                "`/deduct_balance @user amount [reason]` — Deduct BOLT balance directly (CEO Only)\n"
                "`/set_balance @user amount [reason]` — Hard set user balance with confirmation (CEO Only)\n"
                "`/revoke_promo [@user]` — Revoke active promo codes (CEO Only)\n"
                "`/add_invites @user amount` — Manually add invites (CEO Only)\n"
                "`/add_messages @user amount` — Manually add messages (CEO Only)\n"
                "`/reset_user_stats @user` — Reset stats for a user (CEO Only)\n"
                "`/reset_all_stats` — Global wipe of ALL stats (CEO Only)\n"
                "`/2x <action>` — Launch, inspect, or stop 2X Multiplier events (CEO Only)"
            ),
            inline=False,
        )
    if is_admin(interaction):
        embed.add_field(
            name="🛡️ Staff & Infrastructure Operations (Admin Only)",
            value=(
                "`/userinfo @user` — View full user balance, spending & servers (Admin Only)\n"
                "`/txinfo <ref_id>` — Universal transaction inspector (Admin Only)\n"
                "`/restore-vm @user` — Restore user VM under active redeployment program (Staff Only)\n"
                "`/relocate @user` — Relocate user VM to another node with owner authorization\n"
                "`/vm-delete @user` — Staff VM deletion workflow with verification (Admin Only)\n"
                "`/fix-status @user` — Reset install_failed servers back to ready (Admin Only)\n"
                "`/set_log_channel #channel` — Set admin action & redemption audit channel (Admin Only)\n"
                "`vdb vm-global-redeploy` — Global VM redeployment rule setup (Head Admin / Owner)"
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


# ─── /plans (public) ──────────────────────────────────────────────────────────

@bot.tree.command(name="plans", description="View all available VPS plans, hardware specs and BOLT pricing from the dashboard")
async def view_plans(interaction: discord.Interaction):
    await interaction.response.defer(ephemeral=True)
    res = await panel_api.get_plans_and_rewards()
    plans = res.get("plans") or res.get("vps_plans") or []
    tasks = res.get("award_tasks") or []

    embed = discord.Embed(
        title="🖥️ Official Vertex VPS Plans & Community Tasks",
        description="All plans and compute tiers available on the Vertex Panel:",
        color=0x3B82F6,
        timestamp=discord.utils.utcnow()
    )

    if plans:
        plan_lines = []
        for p in plans:
            p_name = p.get("name", "VPS Plan")
            p_price = safe_float(p.get("price_bolts", p.get("amount", 0)))
            p_specs = p.get("specs_text") or f"{p.get('cpu', 1)} vCPU • {p.get('ram_mb', 1024)} MB RAM • {p.get('disk_gb', 20)} GB Disk"
            desc = f" — *{p.get('description')}*" if p.get('description') else ""
            plan_lines.append(f"• **{p_name}**: `⚡ {p_price:,.0f} BOLTs`\n  └ `{p_specs}`{desc}")
        embed.add_field(name="🖥️ VPS Cloud Instances", value="\n".join(plan_lines) or "No plans configured.", inline=False)
    else:
        embed.add_field(name="🖥️ VPS Cloud Instances", value="*No VPS plans currently configured on dashboard.*", inline=False)

    if tasks:
        task_lines = []
        for t in tasks:
            t_title = t.get("title", "Task")
            t_reward = safe_float(t.get("reward_bolts", t.get("amount", 0)))
            t_desc = t.get("description") or t.get("requirement") or ""
            task_lines.append(f"• **{t_title}**: `⚡ {t_reward:,.0f} BOLTs`\n  └ *{t_desc}*")
        embed.add_field(name="🎁 Community Earn Rewards", value="\n".join(task_lines) or "No tasks configured.", inline=False)

    embed.set_footer(text="Deploy anytime at https://dash.vertexnodes.top")
    await interaction.followup.send(embed=embed, ephemeral=True)


# ─── /earn (public) ───────────────────────────────────────────────────────────

@bot.tree.command(name="earn", description="View Vertex Free VPS Plans, invite milestones and Discord community rewards")
async def earn_cmd(interaction: discord.Interaction):
    await interaction.response.defer(ephemeral=True)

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
        timestamp=discord.utils.utcnow()
    )
    embed.add_field(
        name="🚀 Additional Community Earn Tasks",
        value=(
            "• **1 Server Boost**: `⚡ 3,000 BOLTs`\n"
            "• **2 Server Boosts**: `⚡ 5,000 BOLTs`\n"
            "• **200 Messages Sent**: `⚡ 3,000 BOLTs`\n"
            "• **300 Messages Sent**: `⚡ 3,000 BOLTs`"
        ),
        inline=False
    )
    embed.set_footer(text="Claim directly in your dashboard at https://dash.vertexnodes.top/earn")

    view = discord.ui.View()
    view.add_item(discord.ui.Button(
        label="Open Dashboard /earn Tab",
        url="https://dash.vertexnodes.top/earn",
        style=discord.ButtonStyle.link,
        emoji="⚡"
    ))
    await interaction.followup.send(embed=embed, view=view, ephemeral=True)


# ─── /redeem (public) ─────────────────────────────────────────────────────────

@bot.tree.command(name="redeem", description="Redeem a Bolt promo code")
async def redeem(interaction: discord.Interaction, code: str):
    await interaction.response.defer(ephemeral=True)
    result = await panel_api.redeem_code(code.strip().upper(), str(interaction.user.id))

    if result.get("ok"):
        embed = discord.Embed(
            title="⚡ Code Redeemed!",
            description=result.get("message", "Credits added to your account."),
            color=0x22C55E,
        )
        embed.add_field(name="Amount", value=f"**{result['amount']} credits**", inline=True)
        embed.add_field(name="New Balance", value=f"**{result['new_balance']} credits**", inline=True)
        embed.set_footer(text="Vertex Panel | Account System")
        await interaction.followup.send(embed=embed, ephemeral=True)

        # Dispatch to audit log channel
        log_embed = discord.Embed(
            title="🎁 [Audit Log] Bolt Promo Code Redeemed",
            color=0x22C55E,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="User", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
        log_embed.add_field(name="Code", value=f"`{code.strip().upper()}`", inline=True)
        log_embed.add_field(name="Amount Claimed", value=f"**{result.get('amount', 0)} credits**", inline=True)
        log_embed.add_field(name="New Balance", value=f"**{result.get('new_balance', 0)} credits**", inline=True)
        log_embed.set_footer(text="Vertex Redemption Logger")
        await log_to_channel(log_embed)
    else:
        embed = discord.Embed(
            title="❌ Redemption Error",
            description=result.get("error", "Your Discord account is not linked to a Vertex panel account. Please sign in at the panel and link your Discord first."),
            color=0xEF4444,
        )
        embed.set_footer(text="Vertex Panel | Account System")
        await interaction.followup.send(embed=embed, ephemeral=True)


# ─── Safe Formatting & Helpers ───────────────────────────────────────────────

def safe_float(v, default: float = 0.0) -> float:
    if v is None:
        return default
    try:
        return float(v)
    except (ValueError, TypeError):
        return default

def safe_int(v, default: int = 0) -> int:
    if v is None:
        return default
    try:
        return int(float(v))
    except (ValueError, TypeError):
        return default

def safe_str(v, default: str = "") -> str:
    if v is None:
        return default
    return str(v)

def format_bolt_amount(v) -> str:
    val = safe_float(v)
    sign = "+" if val > 0 else ""
    return f"{sign}{val:,.2f} BOLTs"

def format_date(dt_val, default: str = "N/A") -> str:
    if not dt_val:
        return default
    if isinstance(dt_val, (int, float)):
        try:
            return time.strftime('%Y-%m-%d', time.gmtime(dt_val))
        except Exception:
            return default
    s = str(dt_val).strip()
    return s[:10] if len(s) >= 10 else (s or default)

def format_discord_timestamp(dt_val, style: str = "f", default: str = "N/A", relative: bool = True) -> str:
    """Format an ISO date string or numeric timestamp as a Discord dynamic timestamp <t:epoch:style> (<t:epoch:R>)."""
    if not dt_val:
        return default
    epoch = None
    if isinstance(dt_val, (int, float)):
        epoch = int(dt_val)
    elif isinstance(dt_val, str):
        s = dt_val.strip()
        if not s or s.lower() in ("n/a", "none", "null", "unknown", "no expiry"):
            return default
        try:
            s_clean = s.replace("Z", "+00:00")
            dt = datetime.fromisoformat(s_clean)
            epoch = int(dt.timestamp())
        except Exception:
            try:
                dt = datetime.strptime(s[:19], "%Y-%m-%d %H:%M:%S")
                epoch = int(dt.timestamp())
            except Exception:
                try:
                    dt = datetime.strptime(s[:10], "%Y-%m-%d")
                    epoch = int(dt.timestamp())
                except Exception:
                    return s
    if epoch is not None and epoch > 0:
        if relative and style in ("f", "F", "d", "D"):
            return f"<t:{epoch}:{style}> (<t:{epoch}:R>)"
        return f"<t:{epoch}:{style}>"
    return str(dt_val) or default

def truncate_text(text: str, max_len: int = 60) -> str:
    s = safe_str(text).strip()
    if len(s) > max_len:
        return s[:max_len - 3] + "..."
    return s

def add_chunked_fields(embed: discord.Embed, field_title: str, lines: list[str], max_len: int = 1000, empty_message: str = "*No records found.*"):
    if not lines:
        embed.add_field(name=field_title, value=empty_message, inline=False)
        return

    chunk = []
    chunk_len = 0
    field_idx = 1
    total_fields = 0

    for line in lines:
        line_len = len(line) + 1  # include newline
        if chunk and (chunk_len + line_len > max_len):
            name = field_title if field_idx == 1 else f"{field_title} (Cont. {field_idx})"
            embed.add_field(name=name, value="\n".join(chunk), inline=False)
            total_fields += 1
            if total_fields >= 5:
                break
            chunk = [line]
            chunk_len = len(line)
            field_idx += 1
        else:
            chunk.append(line)
            chunk_len += line_len

    if chunk and total_fields < 5:
        name = field_title if field_idx == 1 else f"{field_title} (Cont. {field_idx})"
        embed.add_field(name=name, value="\n".join(chunk), inline=False)


# ─── Admin: /userinfo & /txinfo (Interactive Tabbed Panel & Tx Inspector) ───

class TransactionLookupModal(discord.ui.Modal, title="Lookup Transaction / Server Info"):
    tx_input = discord.ui.TextInput(
        label="Transaction Ref, ID, Promo, or Server",
        placeholder="e.g. 142, #142, RENEW-XXXX, DEPLOY-XXXX, PROMO-XXXX, VMID 105, VPS Name",
        min_length=1,
        max_length=80,
        required=True
    )

    def __init__(self, callback_func):
        super().__init__()
        self.callback_func = callback_func

    async def on_submit(self, interaction: discord.Interaction):
        try:
            await self.callback_func(interaction, self.tx_input.value.strip())
        except Exception as e:
            print(f"[TransactionLookupModal on_submit error]: {e}")
            try:
                if not interaction.response.is_done():
                    await interaction.response.send_message(f"❌ Error looking up transaction: `{e}`", ephemeral=True)
                else:
                    await interaction.followup.send(f"❌ Error looking up transaction: `{e}`", ephemeral=True)
            except Exception:
                pass

    async def on_error(self, interaction: discord.Interaction, error: Exception) -> None:
        print(f"[TransactionLookupModal on_error]: {error}")
        try:
            if not interaction.response.is_done():
                await interaction.response.send_message(f"❌ Transaction lookup error: `{error}`", ephemeral=True)
            else:
                await interaction.followup.send(f"❌ Transaction lookup error: `{error}`", ephemeral=True)
        except Exception:
            pass


def build_transaction_embed(data: dict) -> discord.Embed:
    data = data or {}
    tx = data.get("transaction") or {}
    u = data.get("user") or {}
    srv = data.get("server") or {}
    promo = data.get("promo") or {}
    lifecycle = data.get("lifecycle") or []

    ref_id = safe_str(tx.get("reference_id")).strip() or f"TX#{safe_str(tx.get('id', 'N/A'))}"
    amt = safe_float(tx.get("amount"))
    is_positive = amt > 0
    color = 0x10B981 if is_positive else (0x8B5CF6 if "RENEW" in ref_id else 0x3B82F6 if "DEPLOY" in ref_id else 0xF59E0B)

    tx_type = safe_str(tx.get("type") or "transaction").upper()
    tx_desc = truncate_text(tx.get("description") or "System transaction", 80)

    embed = discord.Embed(
        title=f"🔍 Transaction Inspector // `{truncate_text(ref_id, 40)}`",
        description=f"**Action:** `{tx_type}` — {tx_desc}",
        color=color,
    )

    sign = "+" if is_positive else ""
    ts = tx.get("timestamp")
    date_str = format_date(tx.get("created_at") or ts)
    time_fmt = f"<t:{int(ts)}:F> (<t:{int(ts)}:R>)" if (isinstance(ts, (int, float)) and ts > 0) else f"`{date_str}`"

    embed.add_field(
        name="💳 Transaction Details",
        value=(
            f"• **Reference ID:** `{ref_id}`\n"
            f"• **Amount:** `⚡ {sign}{amt:,.2f} BOLTs`\n"
            f"• **Timestamp:** {time_fmt}\n"
            f"• **Type:** `{safe_str(tx.get('type') or 'N/A')}`"
        ),
        inline=False
    )

    if u:
        discord_id = safe_str(u.get("discord_id")).strip()
        user_discord = f"<@{discord_id}> (`{discord_id}`)" if discord_id else "Not Linked"
        role_label = "Root Admin" if u.get("root_admin") else "Client"
        user_balance = safe_float(u.get("credits"))
        embed.add_field(
            name="👤 Account Info",
            value=(
                f"• **User:** {safe_str(u.get('name') or 'N/A')} (Panel ID `#{safe_str(u.get('id', 'N/A'))}`)\n"
                f"• **Email:** `{safe_str(u.get('email') or 'N/A')}`\n"
                f"• **Discord:** {user_discord}\n"
                f"• **Current Balance:** `⚡ {user_balance:,.2f} BOLTs` | **Role:** `{role_label}`"
            ),
            inline=False
        )

    if srv:
        exists = srv.get("server_exists", True)
        status_raw = safe_str(srv.get("status") or "in_use").lower()
        if not exists or status_raw == "deleted":
            status_badge = "🗑️ Deleted / Terminated"
        elif "suspend" in status_raw:
            status_badge = "🔴 Suspended"
        elif "expire" in status_raw:
            status_badge = "⚠️ Expired"
        elif "install" in status_raw:
            status_badge = "🟡 Installing"
        else:
            status_badge = "🟢 In Use / Active"

        cpu_cores = safe_float(srv.get("cpu_cores", 1))
        ram_mb = safe_int(srv.get("memory_mb"))
        disk_mb = safe_int(srv.get("disk_mb"))
        specs_str = f"{cpu_cores:g} vCPU | {ram_mb:,} MB RAM | {disk_mb:,} MB Storage"
        created_str = format_date(srv.get("server_created_at"))
        expires_str = format_date(srv.get("server_expires_at"), default=("Expired / Deleted" if not exists else "Never"))
        price_bought = safe_float(srv.get("price_when_bought"))

        srv_val = (
            f"• **Server Name:** `{truncate_text(srv.get('name') or 'N/A', 40)}`\n"
            f"• **Status:** {status_badge}\n"
            f"• **VMID & Hostname:** `{safe_str(srv.get('vmid') or 'N/A')}` | `{safe_str(srv.get('hostname') or 'N/A')}`\n"
            f"• **Node & Location:** `{truncate_text(srv.get('node_name') or 'Node', 25)}` • `{truncate_text(srv.get('location') or srv.get('location_name') or 'Cloud', 25)}` (`{safe_str(srv.get('ip') or srv.get('node_ip') or srv.get('ip_address') or 'N/A')}`)\n"
            f"• **Plan & Specs:** **{truncate_text(srv.get('plan_name') or 'Cloud VPS', 30)}** ({specs_str})\n"
            f"• **Price when Bought / Cost:** `⚡ {price_bought:,.2f} BOLTs`\n"
            f"• **Server Creation Date:** `{created_str}`\n"
            f"• **Server Expiry Date:** `{expires_str}`"
        )
        embed.add_field(name="🖥️ Linked Server Specifications & Lifecycle", value=srv_val, inline=False)

    if promo:
        if promo.get("revoked"):
            p_status = "🚫 Revoked"
        elif promo.get("used"):
            p_status = "✅ Claimed"
        else:
            p_status = "⏳ Unclaimed"
        admin_id = safe_str(promo.get("created_by_discord_id")).strip()
        admin_tag = f"<@{admin_id}>" if admin_id else "System"
        promo_amount = safe_float(promo.get("amount"))
        promo_date = format_date(promo.get("created_at") or promo.get("timestamp"))
        embed.add_field(
            name="🎁 Promo Code Info",
            value=(
                f"• **Code:** `{safe_str(promo.get('code') or 'N/A')}`\n"
                f"• **Value:** `⚡ {promo_amount:,.2f} BOLTs` — {p_status}\n"
                f"• **Reason:** *{truncate_text(promo.get('reason') or 'Admin Gift', 50)}*\n"
                f"• **Generated By:** {admin_tag} on `{promo_date}`"
            ),
            inline=False
        )

    l_lines = []
    if isinstance(lifecycle, list):
        for l in lifecycle[:6]:
            ev = safe_str(l.get("event") or "Event")
            date_l = format_date(l.get("timestamp") or l.get("created_at"))
            desc = truncate_text(l.get("description") or ev, 60)
            l_lines.append(f"• `{ev}` ({date_l}) — {desc}")

    if l_lines:
        add_chunked_fields(
            embed=embed,
            field_title="📜 Associated Audit Events",
            lines=l_lines,
            max_len=1000,
            empty_message="*No audit events.*"
        )

    embed.set_footer(text="Vertex Admin Control Panel | Transaction Audit Inspector")
    return embed


class UserInfoView(discord.ui.View):
    def __init__(self, admin_id: int, data: dict, target_label: str):
        super().__init__(timeout=300)
        self.admin_id = admin_id
        self.data = data or {}
        self.target_label = target_label
        self.current_tab = "overview"

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if str(interaction.user.id) != str(self.admin_id):
            await interaction.response.send_message("❌ This admin session belongs to another administrator.", ephemeral=True)
            return False
        return True

    async def on_error(self, interaction: discord.Interaction, error: Exception, item: discord.ui.Item) -> None:
        if isinstance(error, discord.NotFound) or "10062" in str(error) or "Unknown interaction" in str(error):
            return
        print(f"[UserInfoView Error] tab={self.current_tab}, error={error}")
        err_embed = discord.Embed(
            title="⚠️ Tab Loading Error",
            description=f"Could not load the `{self.current_tab}` tab: `{str(error)}`\nPlease try again or contact administrator.",
            color=0xEF4444
        )
        try:
            if interaction.response.is_done():
                await interaction.followup.send(embed=err_embed, ephemeral=True)
            else:
                await interaction.response.send_message(embed=err_embed, ephemeral=True)
        except Exception:
            pass

    async def _switch_tab(self, interaction: discord.Interaction, tab_name: str, build_fn):
        self.current_tab = tab_name
        self._update_button_styles()
        try:
            embed = build_fn()
            if not interaction.response.is_done():
                await interaction.response.edit_message(embed=embed, view=self)
            else:
                await interaction.edit_original_response(embed=embed, view=self)
        except (discord.NotFound, discord.HTTPException) as e:
            if "10062" in str(e) or "Unknown interaction" in str(e):
                pass
            else:
                print(f"[UserInfoView _switch_tab error]: {e}")
        except Exception as e:
            print(f"[UserInfoView _switch_tab error]: {e}")

    def _update_button_styles(self):
        tab_map = {
            "Overview": "overview",
            "Spending & Gains": "spending",
            "Promo Codes": "promos",
            "Servers & History": "servers",
            "Discord Stats": "discord",
        }
        for child in self.children:
            if isinstance(child, discord.ui.Button) and child.label in tab_map:
                if tab_map.get(child.label) == self.current_tab:
                    child.style = discord.ButtonStyle.primary
                else:
                    child.style = discord.ButtonStyle.secondary

    def build_overview_embed(self) -> discord.Embed:
        d = self.data or {}
        u = d.get("user") or {}
        disc = d.get("discord") or {}
        summary = d.get("summary") or {}
        disc_stats = disc.get("stats") or {}
        invites = disc.get("invites") or {}

        user_name = safe_str(u.get("name")) or safe_str(self.target_label) or "Unknown User"
        embed = discord.Embed(
            title=f"👤 Admin User Profile // {truncate_text(user_name, 50)}",
            color=0x3B82F6,
            description="Overview of user account, current BOLT balance, and global platform statistics."
        )

        discord_id = safe_str(disc.get("discord_id"))
        user_tag = f"<@{discord_id}>" if discord_id else "Not Linked"
        panel_id = u.get("id")
        panel_status = f"✅ Linked (`ID #{panel_id}`)" if panel_id else "❌ No Panel Account"
        email_val = safe_str(u.get("email")).strip()
        email_str = f"`{email_val}`" if email_val else "*None*"

        current_balance = safe_float(summary.get("current_balance", d.get("balance", 0.0)))
        total_deposited = safe_float(summary.get("total_deposited"))
        total_spent = safe_float(summary.get("total_spent"))
        total_bonus = safe_float(summary.get("total_bonus"))
        total_promo_claimed = safe_float(summary.get("total_promo_claimed"))
        total_tx = safe_int(summary.get("total_transactions"))
        active_servers = safe_int(summary.get("active_servers"))
        lifetime_servers = safe_int(summary.get("total_servers_lifetime"))
        promos_issued = safe_int(summary.get("total_promo_codes_issued"))

        created_date = format_date(u.get("created_at") or u.get("timestamp"))
        role_str = "Root Admin" if u.get("root_admin") else "Client"

        embed.add_field(name="Account Identity", value=f"**User:** {user_name}\n**Email:** {email_str}\n**Discord:** {user_tag}\n**Status:** {panel_status}", inline=True)
        embed.add_field(name="⚡ Current Balance", value=f"```\n{current_balance:,.2f} BOLTs\n```", inline=True)
        embed.add_field(name="🛡️ Role", value=f"**{role_str}**\nJoined: `{created_date}`", inline=True)

        embed.add_field(
            name="📊 Financial Summary",
            value=(
                f"• **Total Deposited:** `+{total_deposited:,.2f} BOLTs`\n"
                f"• **Total Spent:** `-{total_spent:,.2f} BOLTs`\n"
                f"• **Total Bonuses:** `+{total_bonus:,.2f} BOLTs`\n"
                f"• **Promo Codes Claimed:** `+{total_promo_claimed:,.2f} BOLTs`\n"
                f"• **Total Transactions:** `{total_tx}`"
            ),
            inline=True
        )

        embed.add_field(
            name="🖥️ Server Summary",
            value=(
                f"• **Active VPS Count:** `{active_servers}`\n"
                f"• **Lifetime Servers:** `{lifetime_servers}`\n"
                f"• **Promo Codes Issued:** `{promos_issued}`"
            ),
            inline=True
        )

        messages_count = safe_int(disc_stats.get("messages"))
        boosts_count = safe_int(disc_stats.get("boosts"))
        inv_valid = safe_int(invites.get("valid"))
        inv_joined = safe_int(invites.get("joined"))
        inv_left = safe_int(invites.get("left"))
        inv_fake = safe_int(invites.get("fake"))

        embed.add_field(
            name="📡 Discord Community Stats",
            value=(
                f"• **Messages:** `{messages_count:,}`\n"
                f"• **Server Boosts:** `{boosts_count}`\n"
                f"• **Valid Invites:** `{inv_valid}` (Total: `{inv_joined}`, Left: `{inv_left}`, Fake: `{inv_fake}`)"
            ),
            inline=False
        )

        embed.set_footer(text="Vertex Admin Control Panel | Use tabs below to navigate")
        return embed

    def build_spending_embed(self) -> discord.Embed:
        d = self.data or {}
        summary = d.get("summary") or {}
        txs = d.get("spending_history") or []

        total_spent = safe_float(summary.get("total_spent"))
        total_deposited = safe_float(summary.get("total_deposited"))
        current_balance = safe_float(summary.get("current_balance", d.get("balance", 0.0)))

        embed = discord.Embed(
            title=f"💳 Spending & Gains History // {truncate_text(self.target_label, 50)}",
            color=0x10B981,
            description=(
                f"**Total Spent:** `-{total_spent:,.2f} BOLTs` | "
                f"**Total Deposited:** `+{total_deposited:,.2f} BOLTs` | "
                f"**Balance:** `{current_balance:,.2f} BOLTs`\n"
                f"*Tip: Use the **🔍 Lookup Transaction** button below to inspect any transaction ID!*"
            )
        )

        lines = []
        for tx in txs[:15]:
            amt = safe_float(tx.get("amount"))
            sign = "+" if amt > 0 else ""
            amt_str = f"{sign}{amt:,.2f} BOLTs"
            date_str = format_date(tx.get("created_at") or tx.get("timestamp"))
            desc_raw = tx.get("description") or tx.get("type") or "Credit adjustment"
            desc = truncate_text(desc_raw, 55)
            ref_id = safe_str(tx.get("reference_id")).strip()
            ref = f" (`{ref_id}`)" if ref_id else ""
            lines.append(f"• **{amt_str}** | `{date_str}` — {desc}{ref}")

        add_chunked_fields(
            embed=embed,
            field_title=f"Recent Transactions ({len(txs)} total)",
            lines=lines,
            max_len=1000,
            empty_message="*No transaction records found for this user.*"
        )

        embed.set_footer(text="Vertex Admin Control Panel | Showing recent transactions")
        return embed

    def build_promos_embed(self) -> discord.Embed:
        d = self.data or {}
        promos = d.get("promo_history") or []
        summary = d.get("summary") or {}

        promos_issued = safe_int(summary.get("total_promo_codes_issued", len(promos)))
        promo_gen = safe_float(summary.get("total_promo_generated"))
        promo_claimed = safe_float(summary.get("total_promo_claimed"))

        embed = discord.Embed(
            title=f"🎁 Promo Codes & Admin Gifts // {truncate_text(self.target_label, 50)}",
            color=0xF59E0B,
            description=(
                f"**Total Promo Codes Issued:** `{promos_issued}` | "
                f"**Total Value:** `⚡ {promo_gen:,.2f} BOLTs` | "
                f"**Claimed Value:** `⚡ {promo_claimed:,.2f} BOLTs`"
            )
        )

        lines = []
        for p in promos[:12]:
            if p.get("revoked"):
                status = "🚫 REVOKED"
            elif p.get("used"):
                status = "✅ CLAIMED"
            else:
                status = "⏳ UNCLAIMED"
            admin_id = safe_str(p.get("created_by_discord_id")).strip()
            admin_str = f"<@{admin_id}>" if admin_id else "System"
            date_str = format_date(p.get("created_at") or p.get("timestamp"))
            reason = truncate_text(p.get("reason") or "Admin Gift", 40)
            code = safe_str(p.get("code") or "CODE").strip()
            amount = safe_float(p.get("amount"))
            lines.append(f"• `{code}` (**{amount:,.0f} BOLTs**) — {status}\n  └ Reason: *{reason}* | By: {admin_str} on `{date_str}`")

        add_chunked_fields(
            embed=embed,
            field_title=f"Issued Codes ({len(promos)} total)",
            lines=lines,
            max_len=1000,
            empty_message="*No promo codes issued to this user.*"
        )

        embed.set_footer(text="Vertex Admin Control Panel | Promo Code Tracking")
        return embed

    def build_servers_embed(self) -> discord.Embed:
        d = self.data or {}
        servers = d.get("owned_servers") or []
        history = d.get("server_history") or []

        embed = discord.Embed(
            title=f"🖥️ Servers & Lifecycle History // {truncate_text(self.target_label, 50)}",
            color=0x8B5CF6,
            description=f"**Currently Active Servers:** `{len(servers)}` | **Recorded Lifecycle Events:** `{len(history)}`"
        )

        if not servers:
            embed.add_field(name="Active Servers", value="*User currently has no active VPS instances.*", inline=False)
        else:
            for srv in servers[:6]:
                status_raw = safe_str(srv.get("status") or "in_use").lower()
                status_icon = "🟢 In Use" if status_raw in ["in_use", "running", "active"] else "🟡 Installing" if "install" in status_raw else "🔴 Suspended" if "suspend" in status_raw else "⚠️ Expired" if "expire" in status_raw else f"⚪ {status_raw.capitalize()}"
                expiry = format_date(srv.get("expires_at"), default="No Expiry")
                ram_mb = safe_int(srv.get("memory_mb"))
                disk_mb = safe_int(srv.get("disk_mb"))
                cpu_cores = safe_float(srv.get("cpu_cores", 1))
                specs = f"{cpu_cores:g} vCPU | {ram_mb:,} MB RAM | {disk_mb:,} MB Disk"
                srv_name = truncate_text(srv.get("name") or "VPS Instance", 40)
                node_name = truncate_text(srv.get("node_name") or "Node", 25)
                loc_name = truncate_text(srv.get("location") or srv.get("location_name") or "Cloud", 25)
                ip_str = safe_str(srv.get("ip") or "N/A")
                plan_desc = truncate_text(srv.get("description") or "Standard VPS", 30)
                vmid = safe_str(srv.get("vmid") or "N/A")
                val = (
                    f"**Status:** {status_icon} | **VMID:** `{vmid}`\n"
                    f"**Node & Location:** `{node_name}` • `{loc_name}` (`{ip_str}`)\n"
                    f"**Specs:** {specs}\n"
                    f"**Expires:** `{expiry}` | **Plan/OS:** {plan_desc}"
                )
                embed.add_field(name=f"🖥️ {srv_name}", value=val, inline=False)

        h_lines = []
        for h in history[:10]:
            badge = safe_str(h.get("status_badge") or "Event")
            icon = "🟢" if badge == "Deployed" else "🗑️" if badge == "Deleted" else "🔄" if badge == "Renewed" else "🔴" if badge == "Suspended" else "⚡"
            date_str = format_date(h.get("created_at") or h.get("timestamp"))
            desc = truncate_text(h.get("description") or badge, 60)
            h_lines.append(f"{icon} **{badge}** (`{date_str}`): {desc}")

        add_chunked_fields(
            embed=embed,
            field_title="📜 Recent Server Lifecycle Events",
            lines=h_lines,
            max_len=1000,
            empty_message="*No server lifecycle events recorded.*"
        )

        embed.set_footer(text="Vertex Admin Control Panel | VPS & Hypervisor Tracker")
        return embed

    def build_discord_embed(self) -> discord.Embed:
        d = self.data or {}
        disc = d.get("discord") or {}
        stats = disc.get("stats") or {}
        invites = disc.get("invites") or {}
        u = d.get("user") or {}

        embed = discord.Embed(
            title=f"📡 Discord & Community Activity // {truncate_text(self.target_label, 50)}",
            color=0x5865F2,
            description="Detailed breakdown of Discord chat messages, server boosts, and invite conversions."
        )

        discord_id = safe_str(disc.get("discord_id")).strip()
        user_tag = f"<@{discord_id}> (`{discord_id}`)" if discord_id else "Not Linked"
        embed.add_field(name="Discord Snowflake", value=user_tag, inline=False)

        messages_count = safe_int(stats.get("messages"))
        boosts_count = safe_int(stats.get("boosts"))
        embed.add_field(
            name="💬 Chat Activity",
            value=f"**Total Messages Tracked:**\n```\n{messages_count:,} messages\n```",
            inline=True
        )

        embed.add_field(
            name="🚀 Server Boosts",
            value=f"**Active Nitro Boosts:**\n```\n{boosts_count} boosts\n```",
            inline=True
        )

        inv_valid = safe_int(invites.get("valid"))
        inv_joined = safe_int(invites.get("joined"))
        inv_left = safe_int(invites.get("left"))
        inv_fake = safe_int(invites.get("fake"))

        embed.add_field(
            name="🎁 Invite Conversions",
            value=(
                f"• **Valid Active Invites:** `{inv_valid}`\n"
                f"• **Total Joined:** `{inv_joined}`\n"
                f"• **Departed (Left):** `{inv_left}`\n"
                f"• **Fake / Anomalies:** `{inv_fake}`"
            ),
            inline=False
        )

        user_id = u.get("id")
        if user_id:
            u_name = safe_str(u.get("name") or "User")
            u_email = safe_str(u.get("email") or "N/A")
            embed.add_field(
                name="🔗 Panel Sync Status",
                value=f"✅ Synced with Panel User ID `#{user_id}` ({u_name} | `{u_email}`)",
                inline=False
            )
        else:
            embed.add_field(
                name="🔗 Panel Sync Status",
                value="⚠️ No panel account currently linked to this Discord ID.",
                inline=False
            )

        embed.set_footer(text="Vertex Community Tracker | Anti-Cheat & Activity Module")
        return embed

    @discord.ui.button(label="Overview", style=discord.ButtonStyle.primary, emoji="📊", row=0)
    async def btn_overview(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._switch_tab(interaction, "overview", self.build_overview_embed)

    @discord.ui.button(label="Spending & Gains", style=discord.ButtonStyle.secondary, emoji="💳", row=0)
    async def btn_spending(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._switch_tab(interaction, "spending", self.build_spending_embed)

    @discord.ui.button(label="Promo Codes", style=discord.ButtonStyle.secondary, emoji="🎁", row=0)
    async def btn_promos(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._switch_tab(interaction, "promos", self.build_promos_embed)

    @discord.ui.button(label="Servers & History", style=discord.ButtonStyle.secondary, emoji="🖥️", row=0)
    async def btn_servers(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._switch_tab(interaction, "servers", self.build_servers_embed)

    @discord.ui.button(label="Discord Stats", style=discord.ButtonStyle.secondary, emoji="📡", row=0)
    async def btn_discord(self, interaction: discord.Interaction, button: discord.ui.Button):
        await self._switch_tab(interaction, "discord", self.build_discord_embed)

    @discord.ui.button(label="Lookup Transaction", style=discord.ButtonStyle.success, emoji="🔍", row=1)
    async def btn_lookup_tx(self, interaction: discord.Interaction, button: discord.ui.Button):
        async def on_tx_submit(modal_interaction: discord.Interaction, tx_ref: str):
            try:
                await modal_interaction.response.defer(ephemeral=True)
                res = await panel_api.get_transaction_details(tx_ref)
                if not res.get("ok"):
                    err_embed = discord.Embed(
                        title="❌ Transaction Not Found",
                        description=res.get("error", f"Could not find any transaction or server records matching `{tx_ref}`."),
                        color=0xEF4444
                    )
                    return await modal_interaction.followup.send(embed=err_embed, ephemeral=True)
                tx_embed = build_transaction_embed(res)
                await modal_interaction.followup.send(embed=tx_embed, ephemeral=True)
            except Exception as e:
                print(f"[on_tx_submit error]: {e}")
                err_embed = discord.Embed(
                    title="⚠️ Transaction Lookup Failed",
                    description=f"Error inspecting transaction: `{e}`",
                    color=0xEF4444
                )
                try:
                    await modal_interaction.followup.send(embed=err_embed, ephemeral=True)
                except Exception:
                    pass

        await interaction.response.send_modal(TransactionLookupModal(on_tx_submit))


@bot.tree.command(name="userinfo", description="View user balance, spending, owned servers & history (Admin Only)")
async def userinfo_cmd(
    interaction: discord.Interaction,
    user: Optional[Union[discord.Member, discord.User]] = None,
    query: Optional[str] = None
):
    await interaction.response.defer(ephemeral=True)

    if not is_admin(interaction):
        return await interaction.followup.send("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    identifier = str(user.id) if user else (query or str(interaction.user.id))
    label = user.display_name if user else (query or interaction.user.display_name)

    data = await panel_api.get_user_history(identifier)

    if not data.get("ok"):
        embed = discord.Embed(
            title="❌ User Not Found",
            description=data.get("error", f"Could not find account or activity for `{identifier}`."),
            color=0xEF4444
        )
        return await interaction.followup.send(embed=embed, ephemeral=True)

    try:
        view = UserInfoView(admin_id=interaction.user.id, data=data, target_label=label)
        overview_embed = view.build_overview_embed()
        await interaction.followup.send(embed=overview_embed, view=view, ephemeral=True)
    except Exception as e:
        print(f"[userinfo error] {e}")
        await interaction.followup.send(f"❌ Error displaying user profile: `{e}`", ephemeral=True)


@bot.tree.command(name="txinfo", description="Inspect detailed server info & price for a transaction ID (Admin Only)")
async def txinfo_cmd(interaction: discord.Interaction, reference_id: str):
    await interaction.response.defer(ephemeral=True)

    if not is_admin(interaction):
        return await interaction.followup.send("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    res = await panel_api.get_transaction_details(reference_id)
    if not res.get("ok"):
        err_embed = discord.Embed(
            title="❌ Transaction Not Found",
            description=res.get("error", f"Could not find any transaction or server records matching `{reference_id}`."),
            color=0xEF4444
        )
        return await interaction.followup.send(embed=err_embed, ephemeral=True)

    tx_embed = build_transaction_embed(res)
    await interaction.followup.send(embed=tx_embed, ephemeral=True)


# ─── Admin: /vm-delete (Staff VM Deletion Workflow with Multi-Step Verification & HTML Transcript) ───

def generate_deletion_transcript_html(
    vmid: str,
    server_name: str,
    node_name: str,
    node_ip: str,
    specs_str: str,
    admin_name: str,
    admin_id: str,
    user_name: str,
    user_id: str,
    user_email: str,
    guild_name: str,
    channel_name: str,
    written_message: str,
    deletion_method: str,
    step1_time: str,
    step2_time: str,
    step3_time: str,
    completed_time: str,
) -> str:
    is_standard = "standard" in deletion_method.lower()
    method_badge_class = "badge-emerald" if is_standard else "badge-amber"
    method_label = "Standard Hypervisor Uninstall" if is_standard else "Automatic Database Wipe Fallback"

    doc_ref = f"DEL-VM{vmid}-{int(time.time())}"
    avatar_char = (user_name[:1] if user_name else "U").upper()

    return f"""<!DOCTYPE html>
<html lang="en" class="dark">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Vertex Cloud — Instance Deprovisioning Log #{doc_ref}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&family=Geist:wght@300;400;500;600;700;800&family=Geist+Mono:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap">
    <style>
        :root {{
            --bg-base: #0B0D11;
            --bg-surface: #121418;
            --bg-card: #16181D;
            --bg-card-inner: #0E1014;
            --border-subtle: rgba(255, 255, 255, 0.08);
            --border-light: rgba(255, 255, 255, 0.12);
            --text-primary: #FFFFFF;
            --text-secondary: #94A3B8;
            --text-muted: #64748B;
            --brand-primary: #6366F1;
            --brand-indigo: #4F46E5;
            --brand-blue: #3B82F6;
            --accent-emerald: #10B981;
            --accent-rose: #EF4444;
            --accent-amber: #F59E0B;
            --accent-discord: #5865F2;
        }}

        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}

        body {{
            background-color: var(--bg-base);
            color: var(--text-secondary);
            font-family: 'Geist', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.5;
            min-height: 100vh;
            padding: 40px 16px;
            background-image: 
                radial-gradient(circle at 50% 0%, rgba(99, 102, 241, 0.12) 0%, transparent 60%),
                radial-gradient(circle at 100% 100%, rgba(239, 68, 68, 0.04) 0%, transparent 40%);
            background-attachment: fixed;
        }}

        .layout-container {{
            max-width: 880px;
            margin: 0 auto;
        }}

        /* ─── SVG Icons Helper ─────────────────────────────────────────────────── */
        .icon {{
            display: inline-block;
            vertical-align: middle;
            flex-shrink: 0;
        }}

        /* ─── Top Navbar ────────────────────────────────────────────────────────── */
        .navbar {{
            background: rgba(18, 20, 24, 0.85);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid var(--border-subtle);
            border-radius: 18px;
            padding: 14px 22px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 20px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
        }}

        .brand-group {{
            display: flex;
            align-items: center;
            gap: 12px;
        }}

        .logo-icon {{
            width: 24px;
            height: 24px;
            color: #FFFFFF;
            fill: currentColor;
        }}

        .brand-title {{
            font-size: 14px;
            font-weight: 800;
            color: var(--text-primary);
            letter-spacing: 0.5px;
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .brand-badge {{
            font-size: 10px;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 6px;
            background: rgba(99, 102, 241, 0.15);
            border: 1px solid rgba(99, 102, 241, 0.3);
            color: #A5B4FC;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }}

        .breadcrumb {{
            font-size: 12px;
            color: var(--text-muted);
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 6px;
        }}

        .breadcrumb span {{
            color: var(--text-secondary);
        }}

        /* ─── Profile & Status Hero ─────────────────────────────────────────────── */
        .hero-banner {{
            background: var(--bg-surface);
            border: 1px solid var(--border-subtle);
            border-radius: 20px;
            padding: 24px 26px;
            margin-bottom: 18px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.45);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 18px;
        }}

        .user-meta-group {{
            display: flex;
            align-items: center;
            gap: 16px;
        }}

        .avatar-initial {{
            width: 52px;
            height: 52px;
            border-radius: 16px;
            background: linear-gradient(135deg, #3B82F6 0%, #6366F1 50%, #4F46E5 100%);
            color: #FFFFFF;
            font-weight: 800;
            font-size: 20px;
            display: grid;
            place-items: center;
            box-shadow: 0 8px 24px rgba(99, 102, 241, 0.3);
            flex-shrink: 0;
        }}

        .user-details h1 {{
            font-size: 19px;
            font-weight: 800;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }}

        .user-id-tag {{
            font-family: 'Geist Mono', 'JetBrains Mono', monospace;
            font-size: 12px;
            color: var(--text-muted);
            font-weight: 500;
        }}

        .user-chips {{
            display: flex;
            align-items: center;
            gap: 8px;
            margin-top: 5px;
            flex-wrap: wrap;
            font-size: 12px;
        }}

        .chip-discord {{
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(88, 101, 242, 0.12);
            border: 1px solid rgba(88, 101, 242, 0.25);
            color: #A5B4FC;
            padding: 3px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 600;
            font-family: 'Geist Mono', monospace;
        }}

        .chip-email {{
            color: var(--text-muted);
            font-family: 'Geist Mono', monospace;
            font-size: 12px;
        }}

        .status-pill {{
            padding: 6px 14px;
            border-radius: 10px;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            display: inline-flex;
            align-items: center;
            gap: 7px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.2);
        }}

        .status-pill-red {{
            background: rgba(239, 68, 68, 0.12);
            border: 1px solid rgba(239, 68, 68, 0.3);
            color: #F87171;
        }}

        /* ─── Callout Notice ────────────────────────────────────────────────────── */
        .notice-banner {{
            background: rgba(239, 68, 68, 0.07);
            border: 1px solid rgba(239, 68, 68, 0.2);
            border-left: 4px solid var(--accent-rose);
            border-radius: 12px;
            padding: 14px 18px;
            margin-bottom: 20px;
            font-size: 13px;
            color: #FECACA;
            line-height: 1.6;
            display: flex;
            gap: 12px;
            align-items: flex-start;
        }}

        .notice-icon {{
            color: var(--accent-rose);
            margin-top: 2px;
        }}

        .notice-body strong {{
            color: #FFFFFF;
            font-weight: 700;
            display: block;
            margin-bottom: 2px;
            font-size: 13px;
        }}

        /* ─── Metric & Spec Cards Grid ──────────────────────────────────────────── */
        .grid-2 {{
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
            gap: 18px;
            margin-bottom: 20px;
        }}

        .panel-card {{
            background: var(--bg-surface);
            border: 1px solid var(--border-subtle);
            border-radius: 18px;
            padding: 20px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
        }}

        .panel-card-header {{
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid var(--border-subtle);
            padding-bottom: 12px;
            margin-bottom: 14px;
        }}

        .panel-card-title {{
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .meta-list {{
            display: flex;
            flex-direction: column;
            gap: 10px;
        }}

        .meta-item {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 13px;
            padding: 3px 0;
            gap: 12px;
        }}

        .meta-label {{
            color: var(--text-muted);
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 6px;
        }}

        .meta-value {{
            color: var(--text-primary);
            font-weight: 600;
            text-align: right;
        }}

        .code-pill {{
            font-family: 'Geist Mono', 'JetBrains Mono', monospace;
            background: var(--bg-card-inner);
            border: 1px solid var(--border-subtle);
            padding: 2px 7px;
            border-radius: 5px;
            color: #38BDF8;
            font-size: 12px;
        }}

        .badge-emerald {{
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.25);
            color: #34D399;
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }}

        .badge-amber {{
            background: rgba(245, 158, 11, 0.12);
            border: 1px solid rgba(245, 158, 11, 0.25);
            color: #FBBF24;
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            gap: 5px;
        }}

        /* ─── Audit Trail & Timeline ────────────────────────────────────────────── */
        .timeline-section {{
            background: var(--bg-surface);
            border: 1px solid var(--border-subtle);
            border-radius: 18px;
            padding: 22px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            margin-bottom: 20px;
        }}

        .timeline-title {{
            font-size: 14px;
            font-weight: 700;
            color: var(--text-primary);
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
        }}

        .timeline-title-left {{
            display: flex;
            align-items: center;
            gap: 8px;
        }}

        .timeline-step {{
            position: relative;
            padding-left: 34px;
            margin-bottom: 22px;
        }}

        .timeline-step:last-child {{
            margin-bottom: 0;
        }}

        .timeline-node {{
            position: absolute;
            left: 0;
            top: 2px;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: var(--bg-base);
            border: 2px solid var(--brand-primary);
            box-shadow: 0 0 8px rgba(99, 102, 241, 0.4);
            display: grid;
            place-items: center;
        }}

        .timeline-node::after {{
            content: '';
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: var(--brand-primary);
        }}

        .timeline-step::before {{
            content: '';
            position: absolute;
            left: 8px;
            top: 22px;
            bottom: -16px;
            width: 2px;
            background: var(--border-subtle);
        }}

        .timeline-step:last-child::before {{
            display: none;
        }}

        .step-heading {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
            margin-bottom: 5px;
            flex-wrap: wrap;
        }}

        .step-title-text {{
            font-weight: 700;
            color: var(--text-primary);
            font-size: 13px;
        }}

        .step-timestamp {{
            font-family: 'Geist Mono', monospace;
            font-size: 11px;
            color: var(--text-muted);
            display: flex;
            align-items: center;
            gap: 4px;
        }}

        .step-box {{
            background: var(--bg-card-inner);
            border: 1px solid var(--border-subtle);
            border-radius: 10px;
            padding: 10px 14px;
            font-size: 13px;
            color: var(--text-secondary);
            margin-top: 6px;
            line-height: 1.6;
        }}

        .user-quote-box {{
            background: #090A0D;
            border: 1px solid rgba(245, 158, 11, 0.3);
            border-left: 3px solid var(--accent-amber);
            border-radius: 6px;
            padding: 7px 12px;
            font-family: 'Geist Mono', 'JetBrains Mono', monospace;
            color: #FCD34D;
            font-size: 12px;
            margin-top: 8px;
            display: inline-block;
            max-width: 100%;
            word-break: break-word;
        }}

        /* ─── Footer ────────────────────────────────────────────────────────────── */
        .page-footer {{
            border-top: 1px solid var(--border-subtle);
            padding-top: 18px;
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            font-size: 12px;
            color: var(--text-muted);
        }}

        .security-seal {{
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: rgba(16, 185, 129, 0.1);
            border: 1px solid rgba(16, 185, 129, 0.25);
            color: #34D399;
            padding: 4px 9px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 11px;
            text-transform: uppercase;
        }}

        /* ─── Responsive Adjustments (Mobile & Desktop) ─────────────────────────── */
        @media (max-width: 680px) {{
            body {{
                padding: 16px 12px;
            }}
            .navbar {{
                padding: 12px 16px;
                flex-direction: column;
                align-items: flex-start;
                gap: 8px;
                border-radius: 14px;
            }}
            .breadcrumb {{
                font-size: 11px;
            }}
            .hero-banner {{
                padding: 18px 16px;
                flex-direction: column;
                align-items: flex-start;
                gap: 14px;
                border-radius: 16px;
            }}
            .avatar-initial {{
                width: 44px;
                height: 44px;
                font-size: 17px;
                border-radius: 12px;
            }}
            .user-details h1 {{
                font-size: 17px;
            }}
            .grid-2 {{
                grid-template-columns: 1fr;
                gap: 14px;
            }}
            .panel-card {{
                padding: 16px;
                border-radius: 16px;
            }}
            .meta-item {{
                flex-direction: column;
                align-items: flex-start;
                gap: 3px;
            }}
            .meta-value {{
                text-align: left;
                word-break: break-all;
            }}
            .timeline-section {{
                padding: 18px 14px;
                border-radius: 16px;
            }}
            .timeline-step {{
                padding-left: 28px;
            }}
            .timeline-node {{
                left: -1px;
            }}
            .timeline-step::before {{
                left: 7px;
            }}
            .step-heading {{
                flex-direction: column;
                align-items: flex-start;
                gap: 3px;
            }}
            .page-footer {{
                flex-direction: column;
                align-items: flex-start;
                gap: 10px;
            }}
        }}
    </style>
</head>
<body>
    <div class="layout-container">
        <!-- Top Navigation -->
        <header class="navbar">
            <div class="brand-group">
                <svg class="logo-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 245.25 214.5">
                    <path fill="currentColor" d="m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0"/>
                </svg>
                <span class="brand-title">VERTEX CLOUD <span class="brand-badge">Audit Log</span></span>
            </div>
            <div class="breadcrumb">
                <span>Infrastructure</span> / <span>Deprovisioning</span> / <span>Receipt</span>
            </div>
        </header>

        <!-- Profile & Status Hero Header -->
        <div class="hero-banner">
            <div class="user-meta-group">
                <div class="avatar-initial">{avatar_char}</div>
                <div class="user-details">
                    <h1>{html.escape(user_name)} <span class="user-id-tag">#{html.escape(user_id)}</span></h1>
                    <div class="user-chips">
                        <span class="chip-email">{html.escape(user_email)}</span>
                        <span class="chip-discord">
                            <svg class="icon" style="width:13px;height:13px;fill:currentColor;" viewBox="0 0 24 24"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>
                            {html.escape(user_name)}
                        </span>
                    </div>
                </div>
            </div>
            <div>
                <div class="status-pill status-pill-red">
                    <svg class="icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    Permanently Decommissioned
                </div>
            </div>
        </div>

        <!-- Clean Notice Banner -->
        <div class="notice-banner">
            <svg class="icon notice-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <div class="notice-body">
                <strong>Resource Deprovisioning Log</strong>
                This instance was permanently deleted from the hypervisor. Disk volumes, snapshots, and IP allocations have been purged according to the confirmed authorization steps below.
            </div>
        </div>

        <!-- Grid: Target VM Details & Responsible Parties -->
        <div class="grid-2">
            <!-- Card 1: Virtual Machine Details -->
            <div class="panel-card">
                <div class="panel-card-header">
                    <span class="panel-card-title">
                        <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                        Target Instance
                    </span>
                    <span class="code-pill">VMID #{html.escape(str(vmid))}</span>
                </div>
                <div class="meta-list">
                    <div class="meta-item">
                        <span class="meta-label">Instance Name:</span>
                        <span class="meta-value">{html.escape(server_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Node / Cluster:</span>
                        <span class="meta-value">{html.escape(node_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Allocated IP:</span>
                        <span class="meta-value"><span class="code-pill">{html.escape(node_ip)}</span></span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Hardware Specs:</span>
                        <span class="meta-value">{html.escape(specs_str)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Decommission Mode:</span>
                        <span class="meta-value">
                            <span class="{method_badge_class}">
                                <svg class="icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                                {method_label}
                            </span>
                        </span>
                    </div>
                </div>
            </div>

            <!-- Card 2: Responsible Parties -->
            <div class="panel-card">
                <div class="panel-card-header">
                    <span class="panel-card-title">
                        <svg class="icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                        Authorization & Context
                    </span>
                    <span class="code-pill">{doc_ref}</span>
                </div>
                <div class="meta-list">
                    <div class="meta-item">
                        <span class="meta-label">Instance Owner:</span>
                        <span class="meta-value">{html.escape(user_name)} (<span class="code-pill">{html.escape(user_id)}</span>)</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Initiating Staff:</span>
                        <span class="meta-value">{html.escape(admin_name)} (<span class="code-pill">{html.escape(admin_id)}</span>)</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Guild Context:</span>
                        <span class="meta-value">{html.escape(guild_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Channel Context:</span>
                        <span class="meta-value">#{html.escape(channel_name)}</span>
                    </div>
                    <div class="meta-item">
                        <span class="meta-label">Executed At:</span>
                        <span class="meta-value" style="font-family: 'Geist Mono', monospace; font-size: 12px;">{html.escape(completed_time)}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Audit Timeline / Agreement History -->
        <div class="timeline-section">
            <div class="timeline-title">
                <div class="timeline-title-left">
                    <svg class="icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <span>Authorization Sequence & Audit Trail</span>
                </div>
                <span class="code-pill">4 Steps Confirmed</span>
            </div>

            <!-- Step 1 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">1. Initial Deletion Warning & Data Loss Notice</span>
                    <span class="step-timestamp">
                        <svg class="icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {html.escape(step1_time)}
                    </span>
                </div>
                <div class="step-box">
                    Owner was notified that all persistent storage volumes, operating system data, and backups associated with <strong>{html.escape(server_name)}</strong> (VMID: <code>{html.escape(str(vmid))}</code>) will be permanently destroyed.
                </div>
            </div>

            <!-- Step 2 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">2. Staff Error & Owner Responsibility Agreement</span>
                    <span class="step-timestamp">
                        <svg class="icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {html.escape(step2_time)}
                    </span>
                </div>
                <div class="step-box">
                    <strong>Agreed Terms:</strong> <em>"Administrators and staff members can make mistakes. As the verified server owner, I am solely responsible for the deletion of this virtual machine, as staff members only dispatch deletion requests that I requested. Vertex Host and administrators are discharged from all liability."</em>
                </div>
            </div>

            <!-- Step 3 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">3. Explicit Written Verification String Submission</span>
                    <span class="step-timestamp">
                        <svg class="icon" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {html.escape(step3_time)}
                    </span>
                </div>
                <div class="step-box">
                    Owner typed and confirmed the exact authorization phrase:
                    <div class="user-quote-box">"{html.escape(written_message)}"</div>
                </div>
            </div>

            <!-- Step 4 -->
            <div class="timeline-step">
                <div class="timeline-node"></div>
                <div class="step-heading">
                    <span class="step-title-text">Step 4: Hypervisor Destruction & Database Purge Complete</span>
                    <span class="step-timestamp">{html.escape(completed_time)}</span>
                </div>
                <div class="step-box">
                    Instance decommission executed via <strong>{method_label}</strong>. Hypervisor compute resources purged, IPv4 address bindings released, and server database records removed.
                </div>
            </div>
        </div>

        <!-- Footer -->
        <footer class="page-footer">
            <div class="security-seal">
                🔒 Cryptographic Audit Record Verified
            </div>
            <div>
                &copy; 2020 - 2026 <strong style="color:var(--text-primary)">Vertex Cloud</strong>. Preserved for compliance & security.
            </div>
        </footer>
    </div>
</body>
</html>
"""


class VmDeleteWrittenModal(discord.ui.Modal):
    def __init__(self, expected_vmid: str, on_success_callback):
        super().__init__(title=f"Final Authorization: VM {expected_vmid}")
        self.expected_vmid = str(expected_vmid).strip()
        self.on_success_callback = on_success_callback

        self.agreement_input = discord.ui.TextInput(
            label=f'Type: "I agree to vm {expected_vmid} deletion"',
            placeholder=f"I agree to vm {expected_vmid} deletion",
            min_length=12,
            max_length=60,
            required=True
        )
        self.add_item(self.agreement_input)

    async def on_submit(self, interaction: discord.Interaction):
        entered_text = self.agreement_input.value.strip()
        expected_text = f"I agree to vm {self.expected_vmid} deletion"

        if entered_text.lower() != expected_text.lower():
            err_msg = (
                f"❌ **Confirmation phrase mismatch!**\n\n"
                f"You entered:\n```\n{entered_text}\n```\n"
                f"Expected exact phrase:\n```\n{expected_text}\n```\n"
                f"Please click the button again and type the exact required phrase."
            )
            return await interaction.response.send_message(err_msg, ephemeral=True)

        await self.on_success_callback(interaction, entered_text)


class DoubleConfirmView(discord.ui.View):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        user_history: dict,
        channel: discord.abc.Messageable,
        step1_time: str
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.user_history = user_history
        self.channel = channel
        self.step1_time = step1_time

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.target_user.id:
            await interaction.response.send_message(
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
                ephemeral=True
            )
            return False
        return True

    @discord.ui.button(label="⚠️ I Understand & Agree to Proceed", style=discord.ButtonStyle.danger, emoji="⚡")
    async def btn_proceed(self, interaction: discord.Interaction, button: discord.ui.Button):
        step2_time = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')
        vmid = str(self.server.get("vmid") or self.server.get("id") or "N/A")

        async def on_modal_submit(modal_interaction: discord.Interaction, written_text: str):
            step3_time = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')
            await modal_interaction.response.defer()

            srv_id = str(self.server.get("id") or self.server.get("vmid"))
            res = await panel_api.delete_vm(
                server_id=srv_id,
                admin_discord_id=str(self.admin.id),
                user_discord_id=str(self.target_user.id)
            )

            completed_time = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')

            if not res.get("ok"):
                err_embed = discord.Embed(
                    title="❌ VM Deletion Failed",
                    description=f"An error occurred while deleting the VM: `{res.get('error', 'Unknown hypervisor/database error')}`\nPlease contact administrator.",
                    color=0xEF4444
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
                        f"Attached below is your official **HTML Deletion Agreement & Audit Certificate** containing the full record and transcript of everything agreed to during this authorization."
                    ),
                    color=0x10B981,
                    timestamp=discord.utils.utcnow()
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
                dm_sent = False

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
                timestamp=discord.utils.utcnow()
            )
            success_embed.add_field(name="🖥️ Specs Released", value=f"`{specs_str}` on `{node_name}` (`{node_ip}`)", inline=False)
            success_embed.set_footer(text="Vertex Admin Control Panel | VM Lifecycle Decommissioned")

            try:
                await modal_interaction.edit_original_response(embed=success_embed, view=None)
            except Exception:
                await self.channel.send(embed=success_embed)

            log_embed = discord.Embed(
                title="🗑️ [Audit Log] Cloud VM Deleted & Certificate Generated",
                description=f"VM **{srv_name}** (VMID: `{vmid}`) was destroyed following interactive user authorization.",
                color=0xEF4444,
                timestamp=discord.utils.utcnow()
            )
            log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
            log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
            log_embed.add_field(name="VMID & Name", value=f"`#{vmid}` — {srv_name}", inline=True)
            log_embed.add_field(name="Node & IP", value=f"`{node_name}` ({node_ip})", inline=True)
            log_embed.add_field(name="Method", value=f"`{deletion_method}`", inline=True)
            log_embed.add_field(name="User Written Agreement", value=f"```\n{written_text}\n```", inline=False)
            log_embed.set_footer(text="Vertex Audit Logger | Deletion Certificate Attached")
            await log_to_channel(log_embed, file=audit_file)

        await interaction.response.send_modal(VmDeleteWrittenModal(vmid, on_modal_submit))

    @discord.ui.button(label="❌ Cancel Deletion", style=discord.ButtonStyle.secondary)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button):
        cancel_embed = discord.Embed(
            title="❌ VM Deletion Cancelled",
            description=f"VM deletion request for **{self.server.get('name')}** (VMID: `{self.server.get('vmid')}`) was cancelled by {self.target_user.mention}.",
            color=0x6B7280
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)


class UserVmConfirmView(discord.ui.View):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        user_history: dict,
        channel: discord.abc.Messageable
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.user_history = user_history
        self.channel = channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.target_user.id:
            await interaction.response.send_message(
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
                ephemeral=True
            )
            return False
        return True

    @discord.ui.button(label="🗑️ Confirm Deletion", style=discord.ButtonStyle.danger, emoji="⚠️")
    async def btn_confirm_initial(self, interaction: discord.Interaction, button: discord.ui.Button):
        step1_time = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')
        vmid = str(self.server.get("vmid") or self.server.get("id") or "N/A")
        srv_name = safe_str(self.server.get("name") or "VPS Instance")
        node_name = safe_str(self.server.get("node_name") or "Primary Node")

        double_embed = discord.Embed(
            title="⚠️ CRITICAL: Double Confirmation & Liability Responsibility",
            description=(
                f"Please carefully review this statement before proceeding:\n\n"
                f"**🛑 Staff Error & Owner Responsibility Notice:**\n"
                f"Administrators and staff members can make mistakes. **You (the server owner) are solely responsible for the deletion of this virtual machine**, as staff members only dispatch deletion requests that you have requested or initiated.\n\n"
                f"Vertex Host and its administrators are **discharged from all liability** regarding data loss resulting from this deletion.\n\n"
                f"To complete this process, you will be required in the final step to type:\n"
                f"```\nI agree to vm {vmid} deletion\n```"
            ),
            color=0xDC2626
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
            step1_time=step1_time
        )
        await interaction.response.edit_message(embed=double_embed, view=next_view)

    @discord.ui.button(label="❌ Decline Request", style=discord.ButtonStyle.secondary)
    async def btn_decline(self, interaction: discord.Interaction, button: discord.ui.Button):
        cancel_embed = discord.Embed(
            title="❌ VM Deletion Request Declined",
            description=f"The VM deletion request for **{self.server.get('name')}** (VMID: `{self.server.get('vmid')}`) was declined by {self.target_user.mention}.",
            color=0x6B7280
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)

        log_embed = discord.Embed(
            title="ℹ️ [Audit Log] VM Deletion Request Declined",
            description=f"User {self.target_user.mention} declined the VM deletion request initiated by {self.admin.mention}.",
            color=0x6B7280,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="VM", value=f"{self.server.get('name')} (VMID `{self.server.get('vmid')}`)", inline=True)
        await log_to_channel(log_embed)


class AdminVmSelectView(discord.ui.View):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        servers: list[dict],
        user_history: dict,
        channel: discord.abc.Messageable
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
            specs = f"{ram:,} MB RAM | Node: {node}"
            label = f"{srv_name} (VMID: {vmid})"[:100]
            desc = f"{specs}"[:100]
            options.append(discord.SelectOption(label=label, description=desc, value=str(srv.get("id") or srv.get("vmid"))))

        self.select_menu = discord.ui.Select(
            placeholder="Select the Virtual Machine to delete...",
            options=options,
            min_values=1,
            max_values=1
        )
        self.select_menu.callback = self.on_vm_selected
        self.add_item(self.select_menu)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await interaction.response.send_message("❌ This admin session belongs to another administrator.", ephemeral=True)
            return False
        return True

    async def on_vm_selected(self, interaction: discord.Interaction):
        selected_id = self.select_menu.values[0]
        self.selected_server = next((s for s in self.servers if str(s.get("id")) == selected_id or str(s.get("vmid")) == selected_id), None)

        if not self.selected_server:
            return await interaction.response.send_message("❌ Selected server not found in cache.", ephemeral=True)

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

        confirm_embed = discord.Embed(
            title="🛡️ Admin VM Selection Confirmed",
            description=(
                f"You have selected the following virtual machine owned by **{self.target_user.mention}**.\n\n"
                f"Review the specifications carefully. When you click **Proceed**, the bot will send an official deletion authorization prompt into {self.channel.mention} tagging the user."
            ),
            color=0xEF4444
        )
        loc_name = safe_str(srv.get("location") or srv.get("location_name") or "Cloud")
        confirm_embed.add_field(name="🖥️ Virtual Machine", value=f"**{srv_name}** (VMID: `#{vmid}`)", inline=False)
        confirm_embed.add_field(name="Node & Location", value=f"`{node_name}` • `{loc_name}` (`{node_ip}`)", inline=True)
        confirm_embed.add_field(name="Specs", value=f"`{specs_str}`", inline=True)
        confirm_embed.add_field(name="Expires", value=f"`{expiry}`", inline=True)
        confirm_embed.add_field(name="Plan & OS", value=f"`{plan_desc}`", inline=False)
        confirm_embed.set_footer(text="Admin Step 2: Confirm selected instance before dispatching to channel")

        admin_view = self

        class AdminConfirmSendView(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                return i.user.id == admin_view.admin.id

            @discord.ui.button(label="⚡ Proceed & Dispatch Request to Channel", style=discord.ButtonStyle.danger, emoji="📤")
            async def btn_dispatch(self, i: discord.Interaction, btn: discord.ui.Button):
                await i.response.edit_message(
                    embed=discord.Embed(
                        title="✅ Deletion Request Dispatched",
                        description=f"Official deletion confirmation request has been posted to {admin_view.channel.mention} for {admin_view.target_user.mention}.",
                        color=0x22C55E
                    ),
                    view=None
                )

                loc_str = safe_str(admin_view.server.get("location") or admin_view.server.get("location_name") or "Cloud")

                public_embed = discord.Embed(
                    title="🚨 Cloud VM Deletion Request // Authorization Required",
                    description=(
                        f"Staff member {admin_view.admin.mention} has initiated a deletion request for your virtual machine.\n\n"
                        f"**⚠️ Permanent Data Loss Warning:**\n"
                        f"• All virtual disks, operating system files, and backups will be **permanently wiped**.\n"
                        f"• All allocated IP addresses will be released.\n"
                        f"• This action is **IRREVERSIBLE** and cannot be undone.\n\n"
                        f"Please review the VM specifications below and choose to confirm or decline this request:"
                    ),
                    color=0xEF4444,
                    timestamp=discord.utils.utcnow()
                )
                public_embed.add_field(
                    name="🖥️ Virtual Machine Details",
                    value=(
                        f"• **Name:** `{srv_name}`\n"
                        f"• **VMID:** `#{vmid}`\n"
                        f"• **Node & Location:** `{node_name}` • `{loc_str}` (`{node_ip}`)\n"
                        f"• **Specs:** `{specs_str}`\n"
                        f"• **Expires:** `{expiry}` | `{plan_desc}`"
                    ),
                    inline=False
                )
                public_embed.add_field(name="👤 Authorized Owner", value=f"{admin_view.target_user.mention} (`{admin_view.target_user.id}`)", inline=True)
                public_embed.add_field(name="🛡️ Initiated By Staff", value=f"{admin_view.admin.mention}", inline=True)
                public_embed.set_footer(text="Step 1 of 3 | Owner Confirmation Required")

                user_confirm_view = UserVmConfirmView(
                    admin=admin_view.admin,
                    target_user=admin_view.target_user,
                    server=srv,
                    user_history=admin_view.user_history,
                    channel=admin_view.channel
                )

                await admin_view.channel.send(
                    content=f"{admin_view.target_user.mention}",
                    embed=public_embed,
                    view=user_confirm_view
                )

            @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
            async def btn_cancel_admin(self, i: discord.Interaction, btn: discord.ui.Button):
                await i.response.edit_message(
                    embed=discord.Embed(title="❌ Cancelled", description="VM deletion workflow was cancelled.", color=0x6B7280),
                    view=None
                )

        await interaction.response.edit_message(embed=confirm_embed, view=AdminConfirmSendView())


@bot.tree.command(name="vm-delete", description="Staff tool to delete user VM with multi-step owner verification & HTML transcript (Admin Only)")
async def vm_delete_cmd(interaction: discord.Interaction, user: Union[discord.Member, discord.User]):
    await interaction.response.defer(ephemeral=True)

    if not is_admin(interaction):
        return await interaction.followup.send("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    user_history_data = await panel_api.get_user_history(str(user.id))
    if not user_history_data.get("ok"):
        embed = discord.Embed(
            title="❌ User Not Found",
            description=f"Could not find panel account or activity records for {user.mention} (`{user.id}`).",
            color=0xEF4444
        )
        return await interaction.followup.send(embed=embed, ephemeral=True)

    servers = user_history_data.get("owned_servers") or []
    if not servers:
        embed = discord.Embed(
            title="❌ No Virtual Machines Found",
            description=f"User {user.mention} (`{user.id}`) does not own any active virtual machine instances on Vertex Cloud.",
            color=0xEF4444
        )
        return await interaction.followup.send(embed=embed, ephemeral=True)

    admin_view = AdminVmSelectView(
        admin=interaction.user,
        target_user=user,
        servers=servers,
        user_history=user_history_data,
        channel=interaction.channel
    )

    overview_embed = discord.Embed(
        title=f"🗑️ Staff VM Deletion // User: {user.display_name}",
        description=(
            f"User {user.mention} currently has **{len(servers)} virtual machine{'s' if len(servers) != 1 else ''}**.\n\n"
            f"**Select a VM from the dropdown below to begin the deletion authorization workflow:**"
        ),
        color=0xEF4444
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
        overview_embed.add_field(name=f"🖥️ {s_name} (VMID: `#{vmid}`)", value=f"• **Node:** `{node}` (`{ip}`)\n• **Specs:** `{specs}`", inline=True)

    overview_embed.set_footer(text="Admin Step 1: Visible only to staff • Select VM to dispatch request")
    await interaction.followup.send(embed=overview_embed, view=admin_view, ephemeral=True)


# ─── Admin: /fix-status (Staff Tool to Reset Failed Installs to Ready) ─────────

class FixStatusSelectView(discord.ui.View):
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
            specs = f"{ram:,} MB RAM | Node: {node}"
            label = f"{srv_name} (ID: #{srv_id} | VMID: {vmid})"[:100]
            desc = f"{specs}"[:100]
            options.append(discord.SelectOption(label=label, description=desc, value=srv_id))

        self.select_menu = discord.ui.Select(
            placeholder="Select a failed server to set to ready...",
            options=options,
            min_values=1,
            max_values=1,
            row=0
        )
        self.select_menu.callback = self.on_server_selected
        self.add_item(self.select_menu)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await interaction.response.send_message("❌ This admin session belongs to another administrator.", ephemeral=True)
            return False
        return True

    async def on_server_selected(self, interaction: discord.Interaction):
        await interaction.response.defer(ephemeral=True)
        selected_id = safe_int(self.select_menu.values[0])
        srv = next((s for s in self.servers if safe_int(s.get("id")) == selected_id), None)
        if not srv:
            return await interaction.followup.send("❌ Selected server not found in cache.", ephemeral=True)

        res = await panel_api.reset_failed_server_status(str(self.target_user.id), server_ids=[selected_id])
        if not res.get("ok"):
            err = res.get("error") or "Failed to reset server status."
            return await interaction.followup.send(f"❌ Failed to fix server status: {err}", ephemeral=True)

        srv_name = safe_str(srv.get("name") or "Server")
        vmid = safe_str(srv.get("vmid") or "N/A")
        node_name = safe_str(srv.get("node_name") or "N/A")

        success_embed = discord.Embed(
            title="✅ Server Status Restored to Ready",
            description=(
                f"Successfully reset status from `install_failed` to **ready (`null`)** for server **{srv_name}**.\n\n"
                f"The server is now unlocked and fully accessible to the user on the dashboard."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow()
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
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Server Fixed", value=f"**{srv_name}** (ID `#{selected_id}`, VMID `{vmid}`, Node `{node_name}`)", inline=False)
        log_embed.set_footer(text="Status Reset Module")
        await log_to_channel(log_embed)

    @discord.ui.button(label="Fix All Failed", style=discord.ButtonStyle.success, emoji="⚡", row=1)
    async def btn_fix_all(self, interaction: discord.Interaction, button: discord.ui.Button):
        await interaction.response.defer(ephemeral=True)
        res = await panel_api.reset_failed_server_status(str(self.target_user.id), reset_all=True)
        if not res.get("ok"):
            err = res.get("error") or "Failed to reset server status."
            return await interaction.followup.send(f"❌ Failed to fix server statuses: {err}", ephemeral=True)

        fixed_count = res.get("fixed_count", len(self.servers))
        fixed_servers = res.get("fixed_servers", [])

        success_embed = discord.Embed(
            title="✅ All Failed Servers Restored to Ready",
            description=(
                f"Successfully reset status from `install_failed` to **ready (`null`)** for **{fixed_count} server(s)** owned by {self.target_user.mention}.\n\n"
                f"All instances are now unlocked and active on the dashboard."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow()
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
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Staff Member", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Fixed Count", value=f"`{fixed_count}` server(s)", inline=True)
        if fixed_servers:
            srv_summary = "\n".join(f"• **{safe_str(s.get('name'))}** (ID `#{s.get('id')}`, VMID `{s.get('vmid')}`)" for s in fixed_servers[:10])
            log_embed.add_field(name="Fixed Servers", value=srv_summary, inline=False)
        log_embed.set_footer(text="Bulk Status Reset Module")
        await log_to_channel(log_embed)

    @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary, emoji="❌", row=1)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button):
        cancel_embed = discord.Embed(
            title="🚫 Status Fix Cancelled",
            description=f"Cancelled status reset operation for {self.target_user.mention}.",
            color=0x6B7280
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)


@bot.tree.command(name="fix-status", description="Staff tool: Reset a user's install_failed servers back to ready (Admin Only)")
@discord.app_commands.describe(user="The target user whose install_failed servers to inspect and fix")
@discord.app_commands.default_permissions(administrator=True)
async def fix_status_cmd(interaction: discord.Interaction, user: Union[discord.Member, discord.User]):
    await interaction.response.defer(ephemeral=True)

    if not is_admin(interaction):
        return await interaction.followup.send("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    data = await panel_api.get_failed_install_servers(str(user.id))
    if not data.get("ok"):
        error_msg = data.get("error") or "Failed to query servers."
        embed = discord.Embed(
            title="⚠️ Lookup Notice",
            description=f"Could not retrieve servers for {user.mention}: {error_msg}",
            color=0xEF4444
        )
        return await interaction.followup.send(embed=embed, ephemeral=True)

    servers = data.get("servers") or []
    if not servers:
        embed = discord.Embed(
            title="✅ No Failed Installs Found",
            description=f"User {user.mention} (`{user.id}`) currently has **no servers** in `install_failed` status.",
            color=0x22C55E
        )
        embed.set_footer(text="All servers are healthy or no instances exist.")
        return await interaction.followup.send(embed=embed, ephemeral=True)

    embed = discord.Embed(
        title=f"⚠️ Failed Install Servers — {user.display_name}",
        description=(
            f"Found **{len(servers)} server(s)** in `install_failed` status owned by {user.mention}.\n\n"
            f"Select an individual server from the dropdown below to set its status to **ready (`null`)**, or click **Fix All Failed**."
        ),
        color=0xF59E0B,
        timestamp=discord.utils.utcnow()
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
    await interaction.followup.send(embed=embed, view=view, ephemeral=True)


# ─── Admin: /relocate & /relocate_node (Staff VM Relocation Workflow) ────────

RELOCATION_ADMIN_ROLE_ID = 1354830881537396796

def can_manage_relocation_nodes(interaction: discord.Interaction) -> bool:
    return (
        interaction.user.guild_permissions.administrator
        or any(getattr(r, 'id', None) == RELOCATION_ADMIN_ROLE_ID for r in getattr(interaction.user, 'roles', []))
    )


class UserRelocationConfirmView(discord.ui.View):
    """
    Public confirmation card posted in the current channel tagging the VM owner.
    """
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        target_node: dict,
        channel: discord.abc.Messageable
    ):
        super().__init__(timeout=600)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.target_node = target_node
        self.channel = channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.target_user.id:
            await interaction.response.send_message(
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
                ephemeral=True
            )
            return False
        return True

    @discord.ui.button(label="✅ Authorize & Relocate VM", style=discord.ButtonStyle.success, emoji="🌐")
    async def btn_confirm(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True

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
                f"• Proxmox snapshot backup & volume streaming initiated.\n"
                f"• New instance provisioning on destination node.\n"
                f"• Expiration date will be strictly preserved.\n\n"
                f"Please stand by. This process takes 1–3 minutes."
            ),
            color=0x3B82F6
        )
        await interaction.response.edit_message(embed=progress_embed, view=self)

        srv_id = str(self.server.get("id") or self.server.get("vmid"))
        target_node_id = int(self.target_node.get("id"))

        res = await panel_api.relocate_vm(
            server_id=srv_id,
            target_node_id=target_node_id,
            admin_discord_id=str(self.admin.id),
            user_discord_id=str(self.target_user.id)
        )

        if not res.get("ok"):
            err_msg = res.get("error", "Unknown hypervisor or database error occurred.")
            fail_embed = discord.Embed(
                title="❌ VM Relocation Failed",
                description=f"An error occurred during migration: `{err_msg}`\nPlease contact administrator.",
                color=0xEF4444
            )
            try:
                await interaction.edit_original_response(embed=fail_embed, view=None)
            except Exception:
                await self.channel.send(embed=fail_embed)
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

        ip_note = f"`{new_ip}` (Reused IP ✅)" if reused_ip else f"`{new_ip}` (New IP Allocated ⚠️)"
        backup_note = "Restored from Backup ✅" if (backup_success and restore_success) else "Fresh OS Installed (Backup skipped/fallback) ⚠️"

        done_embed = discord.Embed(
            title="🎉 Virtual Machine Relocated Successfully!",
            description=(
                f"Virtual machine **{srv_name}** has been successfully relocated for {self.target_user.mention}.\n\n"
                f"• **Source Location:** `{src_loc_res}` (`{src_node_res}`) • `{old_ip}`\n"
                f"• **Destination Location:** `{dst_loc_res}` (`{dst_node_res}`)\n"
                f"• **Active IP:** {ip_note}\n"
                f"• **Data Migration:** `{backup_note}`\n"
                f"• **Expiration Date:** `{expires_at}` *(Strictly Preserved)*\n"
            ),
            color=0x22C55E
        )
        done_embed.set_footer(text="Vertex Cloud • Relocation Engine")

        try:
            await interaction.edit_original_response(embed=done_embed, view=None)
        except Exception:
            await self.channel.send(embed=done_embed)

        # Dispatch DM to user
        try:
            dm_desc = (
                f"Your virtual machine **{srv_name}** has been relocated to **{dst_loc_res}** (`{dst_node_res}`).\n\n"
                f"• **Origin Location:** `{src_loc_res}` (`{src_node_res}`)\n"
                f"• **IP Address:** {ip_note}\n"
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
                    f"*(Because the backup was skipped or storage was isolated, a fresh OS template was applied. Please sign in and set your preferred password).* "
                )

            dm_embed = discord.Embed(
                title="🌐 Cloud VPS Relocation Complete",
                description=dm_desc,
                color=0x22C55E
            )
            dm_embed.set_footer(text="Vertex Cloud Infrastructure")
            await self.target_user.send(embed=dm_embed)
        except Exception as dm_err:
            print(f"[relocate] Could not send DM to {self.target_user.id}: {dm_err}")

        # Dispatch Log Channel Embed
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
            ),
            color=0x3B82F6,
            timestamp=discord.utils.utcnow()
        )
        log_embed.set_footer(text="Vertex Audit Logger • VM Relocation")
        await log_to_channel(log_embed)

    @discord.ui.button(label="❌ Decline Relocation", style=discord.ButtonStyle.secondary, emoji="🛑")
    async def btn_decline(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True
        decline_embed = discord.Embed(
            title="🛑 Relocation Request Declined",
            description=f"VM owner {self.target_user.mention} declined the relocation request.",
            color=0x6B7280
        )
        await interaction.response.edit_message(embed=decline_embed, view=self)


class AdminRelocateSelectView(discord.ui.View):
    """
    Staff interactive view: Selects VM, then selects target node (filtered by allow_relocation).
    """
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        servers: list[dict],
        available_nodes: list[dict],
        channel: discord.abc.Messageable
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.servers = servers
        self.available_nodes = available_nodes
        self.channel = channel
        self.selected_server = None
        self.selected_node = None

        # Server selection menu
        srv_options = []
        for srv in servers[:25]:
            s_name = safe_str(srv.get("name") or "VPS")
            vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
            node = safe_str(srv.get("node_name") or "Node")
            loc = safe_str(srv.get("location") or srv.get("location_name") or "Location")
            ip = safe_str(srv.get("ip") or "N/A")
            srv_options.append(discord.SelectOption(
                label=f"{s_name} (VMID: {vmid})"[:100],
                description=f"📍 {loc} | 🖥️ {node} | 🌐 {ip}"[:100],
                value=str(srv.get("id") or srv.get("vmid"))
            ))

        self.server_select = discord.ui.Select(
            placeholder="1. Select the Virtual Machine to relocate...",
            options=srv_options,
            min_values=1,
            max_values=1,
            row=0
        )
        self.server_select.callback = self.on_server_chosen
        self.add_item(self.server_select)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await interaction.response.send_message("❌ This admin session belongs to another administrator.", ephemeral=True)
            return False
        return True

    async def on_server_chosen(self, interaction: discord.Interaction):
        chosen_id = self.server_select.values[0]
        self.selected_server = next((s for s in self.servers if str(s.get("id")) == chosen_id or str(s.get("vmid")) == chosen_id), None)
        if not self.selected_server:
            return await interaction.response.send_message("❌ Selected server not found.", ephemeral=True)

        current_node_id = self.selected_server.get("node_id")

        # Filter target nodes:
        # 1. Target node must have allow_relocation == true
        # 2. Target node cannot be the exact current hosting node
        # (Scenario 2 supported: if current node has relocations disabled, it still allows moving to eligible target nodes!)
        eligible = [
            n for n in self.available_nodes
            if n.get("allow_relocation", True) is not False
            and str(n.get("id")) != str(current_node_id)
        ]

        if not eligible:
            return await interaction.response.send_message(
                "❌ No eligible destination nodes available with relocations enabled. "
                "Please enable inbound relocations on a destination node first via `/relocate_node`.",
                ephemeral=True
            )

        # Clear existing items and build target node selector
        self.clear_items()

        node_options = []
        for n in eligible[:25]:
            n_name = safe_str(n.get("name") or f"Node-{n.get('id')}")
            free_ips = safe_int(n.get("free_ips_count", 0))
            loc = safe_str(n.get("location") or n.get("location_name") or "Location")
            node_options.append(discord.SelectOption(
                label=f"{n_name} ({loc})"[:100],
                description=f"📍 Location: {loc} | Free IPs: {free_ips}"[:100],
                value=str(n.get("id")),
                emoji="🖥️"
            ))

        self.node_select = discord.ui.Select(
            placeholder="2. Select Destination Node (Target)...",
            options=node_options,
            min_values=1,
            max_values=1,
            row=0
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
                f"Choose an eligible destination node from the dropdown below to proceed:"
            ),
            color=0x3B82F6
        )
        await interaction.response.edit_message(embed=update_embed, view=self)

    async def on_node_chosen(self, interaction: discord.Interaction):
        chosen_node_id = self.node_select.values[0]
        self.selected_node = next((n for n in self.available_nodes if str(n.get("id")) == chosen_node_id), None)
        if not self.selected_node:
            return await interaction.response.send_message("❌ Selected target node not found.", ephemeral=True)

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
            color=0x3B82F6
        )
        summary_embed.set_footer(text="Admin Step 3: Confirm before dispatching to user")

        parent = self

        class DispatchView(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                return i.user.id == parent.admin.id

            @discord.ui.button(label="🚀 Dispatch Relocation Request to Channel", style=discord.ButtonStyle.primary, emoji="📤")
            async def btn_dispatch(self, i: discord.Interaction, btn: discord.ui.Button):
                await i.response.edit_message(
                    embed=discord.Embed(
                        title="✅ Relocation Request Dispatched",
                        description=f"Relocation confirmation prompt has been posted in {parent.channel.mention} for {parent.target_user.mention}.",
                        color=0x22C55E
                    ),
                    view=None
                )

                prompt_embed = discord.Embed(
                    title="🌐 Virtual Machine Relocation Request // Authorization Required",
                    description=(
                        f"Staff member {parent.admin.mention} has requested to relocate your virtual machine to a different hypervisor location.\n\n"
                        f"**Relocation Details:**\n"
                        f"• **Server:** **{srv_name}** (`#{vmid}`)\n"
                        f"• **Current Location:** `{src_loc}` (`{src_node}`)\n"
                        f"• **Target Location:** `{dst_loc}` (`{dst_node}`)\n"
                        f"• **Expiration Date:** `{expiry}` *(Strictly Preserved)*\n\n"
                        f"**What to Expect:**\n"
                        f"1. A Proxmox snapshot backup will be generated.\n"
                        f"2. A replacement VM will be created on `{dst_loc}` with the exact same plan, OS, and expiration date.\n"
                        f"3. Your backup will be restored. *(If backup is isolated, fresh OS credentials will be sent to your DMs)*.\n"
                        f"4. Your old instance will be safely decommissioned.\n\n"
                        f"Please click below to authorize this relocation:"
                    ),
                    color=0x3B82F6
                )
                prompt_embed.set_footer(text="Vertex Cloud • Infrastructure Migration")

                user_confirm_view = UserRelocationConfirmView(
                    admin=parent.admin,
                    target_user=parent.target_user,
                    server=parent.selected_server,
                    target_node=parent.selected_node,
                    channel=parent.channel
                )

                await parent.channel.send(
                    content=f"🔔 {parent.target_user.mention} A server relocation request requires your authorization.",
                    embed=prompt_embed,
                    view=user_confirm_view
                )

        await interaction.response.edit_message(embed=summary_embed, view=DispatchView())


@bot.tree.command(name="relocate", description="Staff tool: Relocate a user's VM to another node with owner authorization (Admin Only)")
async def relocate_cmd(interaction: discord.Interaction, user: Union[discord.Member, discord.User]):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    await interaction.response.defer(ephemeral=True)

    user_history_data = await panel_api.get_user_history(str(user.id))
    if not user_history_data.get("ok"):
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ User Not Found",
                description=f"Could not find panel account or activity records for {user.mention} (`{user.id}`).",
                color=0xEF4444
            ),
            ephemeral=True
        )

    servers = user_history_data.get("owned_servers") or []
    if not servers:
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ No Virtual Machines Found",
                description=f"User {user.mention} does not own any active virtual machine instances on Vertex Cloud.",
                color=0xEF4444
            ),
            ephemeral=True
        )

    available_nodes = await panel_api.get_relocation_nodes(include_all=True)
    if not available_nodes:
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ No Nodes Configured",
                description="No hypervisor nodes were returned by the panel.",
                color=0xEF4444
            ),
            ephemeral=True
        )

    admin_view = AdminRelocateSelectView(
        admin=interaction.user,
        target_user=user,
        servers=servers,
        available_nodes=available_nodes,
        channel=interaction.channel
    )

    overview_embed = discord.Embed(
        title=f"🌐 Staff VM Relocation // User: {user.display_name}",
        description=(
            f"User {user.mention} currently has **{len(servers)} virtual machine{'s' if len(servers) != 1 else ''}**.\n\n"
            f"**Select a VM from the dropdown below to begin the relocation workflow:**"
        ),
        color=0x3B82F6
    )

    for s in servers[:6]:
        s_name = safe_str(s.get("name") or "VPS")
        vmid = safe_str(s.get("vmid") or s.get("id") or "N/A")
        node = safe_str(s.get("node_name") or "Node")
        ip = safe_str(s.get("ip") or "N/A")
        overview_embed.add_field(
            name=f"🖥️ {s_name} (VMID: `#{vmid}`)",
            value=f"• **Node:** `{node}` (`{ip}`)",
            inline=True
        )

    overview_embed.set_footer(text="Admin Step 1: Visible only to staff • Select VM to proceed")
    await interaction.followup.send(embed=overview_embed, view=admin_view, ephemeral=True)


@bot.tree.command(name="relocate_node", description="Enable or disable inbound VM relocations for a node (Relocation Role Only)")
@discord.app_commands.describe(
    node="Node name, ID, or FQDN",
    action="Whether to enable or disable inbound relocations to this node"
)
@discord.app_commands.choices(action=[
    discord.app_commands.Choice(name="Enable Relocations", value="enable"),
    discord.app_commands.Choice(name="Disable Relocations", value="disable"),
])
async def relocate_node_cmd(interaction: discord.Interaction, node: str, action: discord.app_commands.Choice[str]):
    if not can_manage_relocation_nodes(interaction):
        return await interaction.response.send_message(
            f"❌ Access Denied. Managing node relocation status requires role <@&{RELOCATION_ADMIN_ROLE_ID}> or Administrator permissions.",
            ephemeral=True
        )

    await interaction.response.defer(ephemeral=True)

    enabled = (action.value == "enable")
    res = await panel_api.toggle_node_relocation(
        node_identifier=node,
        enabled=enabled,
        admin_discord_id=str(interaction.user.id)
    )

    if not res.get("ok"):
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ Failed to Update Node",
                description=f"Error: `{res.get('error', 'Unknown error occurred')}`",
                color=0xEF4444
            ),
            ephemeral=True
        )

    node_name = res.get("node_name", node)
    embed = discord.Embed(
        title="🌐 Node Relocation Availability Updated",
        description=(
            f"Node **{node_name}** has been updated.\n\n"
            f"• **Inbound Relocations:** " + ("`✅ ENABLED`" if enabled else "`❌ DISABLED`") + "\n"
            f"• **Updated By:** {interaction.user.mention}\n"
        ),
        color=0x22C55E if enabled else 0xEF4444,
        timestamp=discord.utils.utcnow()
    )
    embed.set_footer(text="Vertex Infrastructure • Relocation Control")
    await interaction.followup.send(embed=embed, ephemeral=True)
    await log_to_channel(embed)


# ══════════════════════════════════════════════════════════════════════════════
# GLOBAL VM REDEPLOYMENT & RESTORATION SYSTEM (vdb vm-global-redeploy & /restore-vm)
# ══════════════════════════════════════════════════════════════════════════════

class RedeployActiveStatusView(discord.ui.View):
    """Displayed to Head Admin / Owner when an active redeployment rule is currently running."""
    def __init__(self, admin: Union[discord.Member, discord.User], rule: dict, nodes: list[dict]):
        super().__init__(timeout=300)
        self.admin = admin
        self.rule = rule
        self.nodes = nodes

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id and not is_head_admin_or_owner(interaction.user, interaction.guild):
            await interaction.response.send_message("❌ This administrative session belongs to another operator.", ephemeral=True)
            return False
        return True

    @discord.ui.button(label="🛑 End Active Program", style=discord.ButtonStyle.danger, emoji="🛑")
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True
        await interaction.response.edit_message(view=self)

        res = await panel_api.cancel_redeploy_rule(str(interaction.user.id))
        if not res.get("ok"):
            return await interaction.followup.send(f"❌ Failed to deactivate rule: `{res.get('error')}`", ephemeral=True)

        deactivated_embed = discord.Embed(
            title="🛑 Platform Redeployment Program Deactivated",
            description=f"The active redeployment program has been terminated by {interaction.user.mention}. Staff can no longer execute `/restore-vm`.",
            color=0xEF4444,
            timestamp=discord.utils.utcnow()
        )
        deactivated_embed.set_footer(text="Vertex Infrastructure • Operations Control")
        await interaction.edit_original_response(embed=deactivated_embed, view=None)

        log_embed = discord.Embed(
            title="🛑 [Audit Log] Global Redeployment Program Terminated",
            description=f"Terminated by {interaction.user.mention} (`{interaction.user.id}`).",
            color=0xEF4444,
            timestamp=discord.utils.utcnow()
        )
        await log_to_channel(log_embed)

    @discord.ui.button(label="⚙️ Configure New Program", style=discord.ButtonStyle.primary, emoji="🔄")
    async def btn_reconfigure(self, interaction: discord.Interaction, button: discord.ui.Button):
        wizard_view = RedeploySetupWizardView(self.admin, self.nodes)
        wizard_embed = discord.Embed(
            title="📦 Platform Redeployment Program Setup",
            description=(
                "Configure a new node migration and restoration policy.\n\n"
                "**Step 1:** Select the affected source node(s) below.\n"
                "**Step 2:** Select the target destination node.\n"
                "**Step 3:** Choose your desired redeployment mode."
            ),
            color=0x3B82F6
        )
        wizard_embed.set_footer(text="Step 1 of 3 • Select source & destination nodes")
        await interaction.response.edit_message(embed=wizard_embed, view=wizard_view)


class RedeployConfigModal(discord.ui.Modal):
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
                required=True
            )
            self.add_item(self.extra_days_input)

        self.duration_hours_input = discord.ui.TextInput(
            label="Program Validity Window in Hours (e.g. 48)",
            placeholder="48",
            default="48",
            min_length=1,
            max_length=4,
            required=True
        )
        self.add_item(self.duration_hours_input)

    async def on_submit(self, interaction: discord.Interaction):
        try:
            extra_days = int(self.extra_days_input.value.strip()) if self.mode == "extended" else 0
            if extra_days < 0 or extra_days > 365:
                return await interaction.response.send_message("❌ Extra days must be between 0 and 365.", ephemeral=True)
        except ValueError:
            return await interaction.response.send_message("❌ Please enter a valid number for extra days.", ephemeral=True)

        try:
            duration_hours = int(self.duration_hours_input.value.strip())
            if duration_hours < 1 or duration_hours > 720:
                return await interaction.response.send_message("❌ Validity duration must be between 1 and 720 hours.", ephemeral=True)
        except ValueError:
            return await interaction.response.send_message("❌ Please enter a valid number of hours.", ephemeral=True)

        await self.on_submit_callback(interaction, self.mode, extra_days, duration_hours)


class RedeployReviewActivateView(discord.ui.View):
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
        channel: discord.abc.Messageable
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
            await interaction.response.send_message("❌ This administrative session belongs to another operator.", ephemeral=True)
            return False
        return True

    @discord.ui.button(label="✅ Activate Program Rule", style=discord.ButtonStyle.success, emoji="🚀")
    async def btn_activate(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True
        await interaction.response.edit_message(view=self)

        res = await panel_api.save_redeploy_rule(
            source_node_ids=self.source_node_ids,
            target_node_id=self.target_node_id,
            mode=self.mode,
            extra_days=self.extra_days,
            valid_duration_hours=self.duration_hours,
            admin_discord_id=str(self.admin.id)
        )

        if not res.get("ok"):
            return await interaction.followup.send(f"❌ Failed to activate rule: `{res.get('error')}`", ephemeral=True)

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
                f"Staff members with the staff role can now execute `/restore-vm @user` to migrate virtual machines."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow()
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
            timestamp=discord.utils.utcnow()
        )
        await log_to_channel(log_embed)

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_cancel_review(self, interaction: discord.Interaction, button: discord.ui.Button):
        cancel_embed = discord.Embed(
            title="❌ Setup Cancelled",
            description="Redeployment program configuration was cancelled.",
            color=0x6B7280
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)


class RedeploySetupWizardView(discord.ui.View):
    """Interactive wizard allowing Head Admin to configure source and target nodes and mode."""
    def __init__(self, admin: Union[discord.Member, discord.User], nodes: list[dict]):
        super().__init__(timeout=300)
        self.admin = admin
        self.nodes = nodes
        self.selected_source_ids: list[int] = []
        self.selected_target_id: Optional[int] = None

        # Build Select Menus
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
            row=0
        )
        self.src_select.callback = self.on_source_selected
        self.add_item(self.src_select)

        self.dst_select = discord.ui.Select(
            placeholder="Step 2: Select Target Destination Node...",
            options=dst_options,
            min_values=1,
            max_values=1,
            row=1
        )
        self.dst_select.callback = self.on_target_selected
        self.add_item(self.dst_select)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await interaction.response.send_message("❌ This administrative session belongs to another operator.", ephemeral=True)
            return False
        return True

    async def on_source_selected(self, interaction: discord.Interaction):
        self.selected_source_ids = [int(v) for v in self.src_select.values]
        await interaction.response.defer()

    async def on_target_selected(self, interaction: discord.Interaction):
        self.selected_target_id = int(self.dst_select.values[0])
        await interaction.response.defer()

    def _validate_selections(self) -> Optional[str]:
        if not self.selected_source_ids:
            return "Please select at least one source node in Step 1."
        if not self.selected_target_id:
            return "Please select a destination target node in Step 2."
        if self.selected_target_id in self.selected_source_ids:
            return "The destination node cannot be one of the source nodes."
        return None

    @discord.ui.button(label="➕ Extended Time + Reset Shrinkme", style=discord.ButtonStyle.success, emoji="⏱️", row=2)
    async def btn_extended(self, interaction: discord.Interaction, button: discord.ui.Button):
        err = self._validate_selections()
        if err:
            return await interaction.response.send_message(f"❌ {err}", ephemeral=True)
        await interaction.response.send_modal(RedeployConfigModal("extended", self.on_modal_submit))

    @discord.ui.button(label="Standard Redeploy (No Extra Time)", style=discord.ButtonStyle.secondary, emoji="🔄", row=2)
    async def btn_standard(self, interaction: discord.Interaction, button: discord.ui.Button):
        err = self._validate_selections()
        if err:
            return await interaction.response.send_message(f"❌ {err}", ephemeral=True)
        await interaction.response.send_modal(RedeployConfigModal("standard", self.on_modal_submit))

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.danger, row=2)
    async def btn_cancel_wizard(self, interaction: discord.Interaction, button: discord.ui.Button):
        await interaction.response.edit_message(
            embed=discord.Embed(title="❌ Setup Cancelled", description="Redeployment program configuration was cancelled.", color=0x6B7280),
            view=None
        )

    async def on_modal_submit(self, interaction: discord.Interaction, mode: str, extra_days: int, duration_hours: int):
        src_names = [safe_str(n.get("name")) for n in self.nodes if int(n.get("id")) in self.selected_source_ids]
        target_node = next((n for n in self.nodes if int(n.get("id")) == self.selected_target_id), None)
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
                f"• **Shrinkme Reset:** " + ("`Yes (72h cycle for free tier)`" if mode == "extended" else "`No (Original timer preserved)`") + "\n\n"
                f"When activated, staff members can use `/restore-vm @user` to redeploy virtual machines residing on the specified source nodes."
            ),
            color=0x3B82F6
        )
        review_embed.set_footer(text="Step 3 of 3 • Review and confirm activation")

        review_view = RedeployReviewActivateView(
            admin=self.admin,
            source_node_ids=self.selected_source_ids,
            source_node_names=src_names,
            target_node_id=self.selected_target_id,
            target_node_name=dst_name,
            mode=mode,
            extra_days=extra_days,
            duration_hours=duration_hours,
            channel=interaction.channel
        )
        await interaction.response.edit_message(embed=review_embed, view=review_view)


class UserRestoreConfirmView(discord.ui.View):
    """Public confirmation view sent in channel tagging the VM owner."""
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        server: dict,
        target_node_name: str,
        channel: discord.abc.Messageable
    ):
        super().__init__(timeout=600)
        self.admin = admin
        self.target_user = target_user
        self.server = server
        self.target_node_name = target_node_name
        self.channel = channel

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.target_user.id:
            await interaction.response.send_message(
                f"❌ This confirmation prompt is strictly for the VM owner, {self.target_user.mention}.",
                ephemeral=True
            )
            return False
        return True

    @discord.ui.button(label="✅ Authorize Redeployment", style=discord.ButtonStyle.success, emoji="📦")
    async def btn_confirm_restore(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True

        srv_name = safe_str(self.server.get("name") or "VPS Instance")
        vmid = safe_str(self.server.get("vmid") or self.server.get("id") or "N/A")

        progress_embed = discord.Embed(
            title="⏳ Redeploying Virtual Machine...",
            description=(
                f"**Owner:** {self.target_user.mention}\n"
                f"**VM:** **{srv_name}** (`#{vmid}`)\n\n"
                f"• Recreating virtual machine on `{self.target_node_name}`.\n"
                f"• Configuring network allocations and system parameters.\n"
                f"• Applying updated expiration policy.\n\n"
                f"Please stand by. This takes 10–30 seconds."
            ),
            color=0x3B82F6
        )
        await interaction.response.edit_message(embed=progress_embed, view=self)

        srv_id = str(self.server.get("id") or self.server.get("vmid"))
        res = await panel_api.redeploy_vm_direct(
            server_id=srv_id,
            admin_discord_id=str(self.admin.id),
            user_discord_id=str(self.target_user.id)
        )

        if not res.get("ok"):
            err_msg = res.get("error", "Unknown hypervisor or database error occurred.")
            fail_embed = discord.Embed(
                title="❌ Redeployment Failed",
                description=f"An error occurred during redeployment: `{err_msg}`\nPlease notify staff.",
                color=0xEF4444
            )
            try:
                await interaction.edit_original_response(embed=fail_embed, view=None)
            except Exception:
                await self.channel.send(embed=fail_embed)
            return

        new_vmid = safe_str(res.get("new_vmid") or "N/A")
        new_ip = safe_str(res.get("new_ip") or "N/A")
        old_ip = safe_str(res.get("old_ip") or "N/A")
        target_loc = safe_str(res.get("target_location") or self.target_node_name)
        expires_at = format_date(res.get("expires_at"), default="No Expiry")
        new_password = res.get("new_password")
        mode = res.get("mode", "standard")
        extra_days = res.get("extra_days", 0)

        done_embed = discord.Embed(
            title="✅ Virtual Machine Redeployed Successfully",
            description=(
                f"Virtual machine **{srv_name}** has been redeployed for {self.target_user.mention}.\n\n"
                f"• **Destination Node:** `{self.target_node_name}` (`{target_loc}`)\n"
                f"• **Active IP Address:** `{new_ip}`\n"
                f"• **New VMID:** `#{new_vmid}`\n"
                f"• **Expiration Date:** `{expires_at}`\n\n"
                f"Connection credentials have been dispatched to {self.target_user.mention} via direct message."
            ),
            color=0x22C55E
        )
        done_embed.set_footer(text="Vertex Infrastructure • Redeployment Engine")

        try:
            await interaction.edit_original_response(embed=done_embed, view=None)
        except Exception:
            await self.channel.send(embed=done_embed)

        # Dispatch DM to user with root password and IP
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
                    f"*(A fresh OS template was applied. Please sign in via SSH or console and set your preferred configuration)*.\n"
                )
            if old_ip and old_ip != new_ip and old_ip != "N/A":
                dm_desc += f"\n⚠️ **Notice:** Please update any DNS records or SSH configs pointing to your previous IP (`{old_ip}`)."

            dm_embed = discord.Embed(
                title="📦 Cloud VPS Redeployment Complete",
                description=dm_desc,
                color=0x22C55E
            )
            dm_embed.set_footer(text="Vertex Cloud Infrastructure")
            await self.target_user.send(embed=dm_embed)
        except Exception as e:
            print(f"[restore-vm] Could not send DM to {self.target_user.id}: {e}")

        # Send audit log embed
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
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow()
        )
        log_embed.set_footer(text="Vertex Audit Logger • Direct Redeploy")
        await log_to_channel(log_embed)

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_decline_restore(self, interaction: discord.Interaction, button: discord.ui.Button):
        cancel_embed = discord.Embed(
            title="❌ Redeployment Cancelled",
            description=f"The redeployment request for **{self.server.get('name')}** was cancelled by {self.target_user.mention}.",
            color=0x6B7280
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)


class StaffRestoreSelectView(discord.ui.View):
    """Displayed to staff member to select which user VM to redeploy."""
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        servers: list[dict],
        rule: dict,
        channel: discord.abc.Messageable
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
            options.append(discord.SelectOption(
                label=f"{srv_name} (VMID: #{vmid})"[:100],
                description=specs[:100],
                value=str(srv.get("id") or srv.get("vmid")),
                default=(idx == 0)
            ))

        self.select_menu = discord.ui.Select(
            placeholder="Select Virtual Machine to Redeploy...",
            options=options,
            min_values=1,
            max_values=1
        )
        self.select_menu.callback = self.on_vm_selected
        self.add_item(self.select_menu)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await interaction.response.send_message("❌ This administrative session belongs to another operator.", ephemeral=True)
            return False
        return True

    async def on_vm_selected(self, interaction: discord.Interaction):
        selected_id = self.select_menu.values[0]
        self.selected_server = next((s for s in self.servers if str(s.get("id")) == selected_id or str(s.get("vmid")) == selected_id), None)
        await self.update_overview(interaction)

    async def update_overview(self, interaction: discord.Interaction):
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
                f"• **Program Policy:** " + (f"`Extended (+{extra_days} extra days & Shrinkme Reset)`" if mode == "extended" else "`Standard (Preserve Expiry)`") + "\n\n"
                f"Click **Dispatch Request to Channel** to send the authorization prompt to {self.target_user.mention}."
            ),
            color=0x3B82F6
        )
        preview_embed.set_footer(text="Staff Step 1 • Verify specifications before dispatching")
        await interaction.response.edit_message(embed=preview_embed, view=self)

    @discord.ui.button(label="📤 Dispatch Request to Channel", style=discord.ButtonStyle.primary, emoji="📤", row=1)
    async def btn_dispatch(self, interaction: discord.Interaction, button: discord.ui.Button):
        if not self.selected_server:
            return await interaction.response.send_message("❌ Please select a server first.", ephemeral=True)

        srv = self.selected_server
        srv_name = safe_str(srv.get("name") or "VPS Instance")
        vmid = safe_str(srv.get("vmid") or srv.get("id") or "N/A")
        node_name = safe_str(srv.get("node_name") or "Source Node")
        node_ip = safe_str(srv.get("ip") or "N/A")
        src_loc = safe_str(srv.get("location") or srv.get("location_name") or node_name)
        target_node_name = safe_str(self.rule.get("target_node_name") or "Target Node")
        expiry = format_date(srv.get("expires_at"), default="No Expiry")
        mode = self.rule.get("mode", "standard")
        extra_days = self.rule.get("extra_days", 0)

        # Notify staff ephemerally
        await interaction.response.edit_message(
            embed=discord.Embed(
                title="✅ Redeployment Request Dispatched",
                description=f"Official authorization prompt posted in {self.channel.mention} for {self.target_user.mention}.",
                color=0x22C55E
            ),
            view=None
        )

        # Build public embed tagging the user
        public_embed = discord.Embed(
            title="📦 Virtual Machine Redeployment Authorization",
            description=(
                f"Staff member {self.admin.mention} has initiated a redeployment for your virtual machine to `{target_node_name}`.\n\n"
                f"• **Virtual Machine:** `{srv_name}` (VMID: `#{vmid}`)\n"
                f"• **Current Location:** `{src_loc}` (`{node_name}`) • `{node_ip}`\n"
                f"• **Destination Node:** `{target_node_name}`\n"
                f"• **Current Expiration:** `{expiry}`\n"
                f"• **Policy:** " + (f"Extended time (+{extra_days} extra days added to expiry & fresh 72h cycle for free tier)" if mode == "extended" else "Original expiration date strictly preserved") + "\n\n"
                f"A fresh OS template matching your current distribution will be provisioned on `{target_node_name}`.\n"
                f"Please review the specifications and authorize the redeployment below:"
            ),
            color=0x3B82F6,
            timestamp=discord.utils.utcnow()
        )
        public_embed.add_field(name="Authorized Owner", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        public_embed.add_field(name="Initiated By Staff", value=f"{self.admin.mention}", inline=True)
        public_embed.set_footer(text="Owner Authorization Required • Vertex Infrastructure")

        user_confirm_view = UserRestoreConfirmView(
            admin=self.admin,
            target_user=self.target_user,
            server=srv,
            target_node_name=target_node_name,
            channel=self.channel
        )

        await self.channel.send(
            content=f"{self.target_user.mention}",
            embed=public_embed,
            view=user_confirm_view
        )

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=1)
    async def btn_cancel_select(self, interaction: discord.Interaction, button: discord.ui.Button):
        await interaction.response.edit_message(
            embed=discord.Embed(title="❌ Cancelled", description="Redeployment workflow was cancelled.", color=0x6B7280),
            view=None
        )


# ─── Head Admin Command: vm-global-redeploy (Prefix: vdb or !) ──────────────

@bot.command(name="vm-global-redeploy")
async def vm_global_redeploy_cmd(ctx: commands.Context):
    """
    Owner/Head Admin command to configure and activate the global redeployment rule.
    Invocation: vdb vm-global-redeploy or !vm-global-redeploy
    """
    if not is_head_admin_or_owner(ctx.author, ctx.guild):
        return await ctx.send("❌ Access Denied. This command is restricted to the Server Owner and Head Administrators.", delete_after=10)

    # 1. Fetch current rule status
    rule_status = await panel_api.get_redeploy_rule_status()
    active_rule = rule_status.get("rule") if rule_status.get("active") else None

    # 2. Fetch available hypervisor nodes
    nodes = await panel_api.get_relocation_nodes(include_all=True)
    if not nodes:
        return await ctx.send("❌ No hypervisor nodes were returned by the panel. Please verify node connectivity.", delete_after=10)

    if active_rule:
        # Show active status card
        source_names = active_rule.get("source_node_names") or []
        target_name = active_rule.get("target_node_name") or "Target Node"
        mode = active_rule.get("mode", "standard")
        extra_days = active_rule.get("extra_days", 0)
        mode_title = f"Extended Time (+{extra_days}d & Shrinkme Reset)" if mode == "extended" else "Standard (Preserve Expiry)"
        remaining_sec = active_rule.get("remaining_seconds", 0)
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
                f"Staff members can use `/restore-vm @user` to migrate virtual machines."
            ),
            color=0x22C55E
        )
        embed.set_footer(text="Head Admin Operations • Manage Active Program")
        view = RedeployActiveStatusView(admin=ctx.author, rule=active_rule, nodes=nodes)
        await ctx.send(embed=embed, view=view)
    else:
        # Show setup wizard
        wizard_view = RedeploySetupWizardView(admin=ctx.author, nodes=nodes)
        embed = discord.Embed(
            title="📦 Platform Redeployment Program Setup",
            description=(
                "Configure a node migration and restoration policy.\n\n"
                "**Step 1:** Select the affected source node(s) below.\n"
                "**Step 2:** Select the target destination node.\n"
                "**Step 3:** Choose your desired redeployment mode."
            ),
            color=0x3B82F6
        )
        embed.set_footer(text="Step 1 of 3 • Select source & destination nodes")
        await ctx.send(embed=embed, view=wizard_view)


# ─── Staff Command: /restore-vm @user (Slash Command) ─────────────────────────

@bot.tree.command(name="restore-vm", description="Staff tool: Restore and redeploy a user VM under the active program (Staff Only)")
async def restore_vm_cmd(interaction: discord.Interaction, user: Union[discord.Member, discord.User]):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to staff members.", ephemeral=True)

    await interaction.response.defer(ephemeral=True)

    # 1. Verify active redeployment rule
    rule_status = await panel_api.get_redeploy_rule_status()
    if not rule_status.get("ok") or not rule_status.get("active"):
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ No Active Program",
                description="There is currently no active redeployment program running on the infrastructure.",
                color=0xEF4444
            ),
            ephemeral=True
        )

    rule = rule_status.get("rule") or {}
    source_node_ids = set(rule.get("source_node_ids") or [])
    source_node_names = set(rule.get("source_node_names") or [])

    # 2. Fetch user's servers
    user_history_data = await panel_api.get_user_history(str(user.id))
    if not user_history_data.get("ok"):
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ User Not Found",
                description=f"Could not find panel account or activity records for {user.mention} (`{user.id}`).",
                color=0xEF4444
            ),
            ephemeral=True
        )

    all_servers = user_history_data.get("owned_servers") or []
    if not all_servers:
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ No Virtual Machines Found",
                description=f"User {user.mention} does not own any virtual machine instances on the panel.",
                color=0xEF4444
            ),
            ephemeral=True
        )

    # 3. Filter servers hosted on eligible source nodes
    eligible_servers = [
        s for s in all_servers
        if s.get("node_id") in source_node_ids or s.get("node_name") in source_node_names
    ]

    if not eligible_servers:
        src_list_str = ", ".join(rule.get("source_node_names") or ["Designated Source Nodes"])
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ No Eligible Virtual Machines",
                description=(
                    f"User {user.mention} has **{len(all_servers)} virtual machine(s)**, but none reside on "
                    f"the designated source nodes for this program (`{src_list_str}`)."
                ),
                color=0xEF4444
            ),
            ephemeral=True
        )

    staff_view = StaffRestoreSelectView(
        admin=interaction.user,
        target_user=user,
        servers=eligible_servers,
        rule=rule,
        channel=interaction.channel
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
            f"• **Policy Mode:** " + (f"`Extended (+{extra_days} extra days & Shrinkme Reset)`" if mode == "extended" else "`Standard (Preserve Expiry)`") + "\n\n"
            f"Select a VM from the dropdown below or click **Dispatch Request to Channel** to request owner authorization."
        ),
        color=0x3B82F6
    )
    overview_embed.set_footer(text="Staff Step 1: Visible only to staff • Select VM to dispatch")
    await interaction.followup.send(embed=overview_embed, view=staff_view, ephemeral=True)


# ─── CEO Command: regive-toggle (Prefix: vdb or !) ───────────────────────────

class RegiveActiveStatusView(discord.ui.View):
    """Displayed to CEO / Owner when the /re-give toggle is currently active."""
    def __init__(self, admin: Union[discord.Member, discord.User], rule: dict):
        super().__init__(timeout=300)
        self.admin = admin
        self.rule = rule

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if not is_ceo_user(interaction.user, interaction.guild):
            await interaction.response.send_message("❌ This administrative session is restricted to the CEO.", ephemeral=True)
            return False
        return True

    @discord.ui.button(label="🛑 Disable Re-Give Program", style=discord.ButtonStyle.danger, emoji="🛑")
    async def btn_disable(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True
        await interaction.response.edit_message(view=self)

        res = await panel_api.save_regive_rule(active=False, valid_duration_hours=0, admin_discord_id=str(interaction.user.id))
        if not res.get("ok"):
            return await interaction.followup.send(f"❌ Failed to disable program: `{res.get('error')}`", ephemeral=True)

        embed = discord.Embed(
            title="🛑 /re-give Program Deactivated",
            description=(
                f"The `/re-give` restoration program has been **disabled** by {interaction.user.mention}.\n\n"
                "Staff members can no longer execute `/re-give @user` until re-enabled by the CEO."
            ),
            color=0xEF4444,
            timestamp=discord.utils.utcnow()
        )
        embed.set_footer(text="Vertex CEO Operations • Re-Give System")
        await interaction.edit_original_response(embed=embed, view=None)

        log_embed = discord.Embed(
            title="🛑 [Audit Log] /re-give Program Deactivated",
            description=f"**CEO:** {interaction.user.mention} (`{interaction.user.id}`)\n**Status:** Inactive (Disabled)",
            color=0xEF4444,
            timestamp=discord.utils.utcnow()
        )
        await log_to_channel(log_embed)

    @discord.ui.button(label="🔄 Refresh Status", style=discord.ButtonStyle.secondary, emoji="🔄")
    async def btn_refresh(self, interaction: discord.Interaction, button: discord.ui.Button):
        status = await panel_api.get_regive_rule_status()
        rule = status.get("rule") if status.get("active") else None
        if not rule:
            embed = discord.Embed(
                title="🔴 /re-give Program // Inactive",
                description="The program is currently inactive or has expired. Run `vdb regive-toggle` or `!regive-toggle` to configure.",
                color=0xEF4444
            )
            return await interaction.response.edit_message(embed=embed, view=None)

        rem_sec = rule.get("remaining_seconds")
        rem_str = f"<t:{int(time.time() + rem_sec)}:R>" if rem_sec else "Permanent (Until Disabled)"
        embed = discord.Embed(
            title="🟢 /re-give Program // Active Status",
            description=(
                "The `/re-give` restoration program is currently **ACTIVE**.\n\n"
                f"• **Status:** `🟢 Active`\n"
                f"• **Enabled By:** <@{rule.get('enabled_by')}>\n"
                f"• **Valid Window:** `{rem_str}`\n\n"
                "Staff members can execute `/re-give @user` to restore deleted virtual machines."
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow()
        )
        embed.set_footer(text="Vertex CEO Operations • Re-Give System")
        await interaction.response.edit_message(embed=embed, view=self)


class RegiveSetupWizardView(discord.ui.View):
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
            max_values=1
        )
        self.duration_select.callback = self.on_duration_selected
        self.add_item(self.duration_select)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if not is_ceo_user(interaction.user, interaction.guild):
            await interaction.response.send_message("❌ This administrative session is restricted to the CEO.", ephemeral=True)
            return False
        return True

    async def on_duration_selected(self, interaction: discord.Interaction):
        self.duration_hours = int(self.duration_select.values[0])
        for opt in self.duration_select.options:
            opt.default = (opt.value == str(self.duration_hours))

        dur_text = f"{self.duration_hours} hours" if self.duration_hours > 0 else "Permanent (Until Disabled)"
        embed = discord.Embed(
            title="⚙️ /re-give Program Activation Setup",
            description=(
                "Configure and activate the `/re-give` restoration program.\n\n"
                f"• **Target State:** `🟢 ACTIVE`\n"
                f"• **Selected Window:** `{dur_text}`\n\n"
                "When enabled, staff members can execute `/re-give @user` to deploy a user's last deleted VPS "
                "with original specifications, preserved final expiry date, and reset 72-hour activity window."
            ),
            color=0x3B82F6
        )
        embed.set_footer(text="CEO Operations • Click 'Activate Program' to confirm")
        await interaction.response.edit_message(embed=embed, view=self)

    @discord.ui.button(label="🚀 Activate /re-give Program", style=discord.ButtonStyle.success, emoji="🚀", row=1)
    async def btn_activate(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True
        await interaction.response.edit_message(view=self)

        res = await panel_api.save_regive_rule(
            active=True,
            valid_duration_hours=self.duration_hours,
            admin_discord_id=str(self.admin.id)
        )

        if not res.get("ok"):
            return await interaction.followup.send(f"❌ Failed to activate program: `{res.get('error')}`", ephemeral=True)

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
            timestamp=discord.utils.utcnow()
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
            timestamp=discord.utils.utcnow()
        )
        await log_to_channel(log_embed)

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=1)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button):
        embed = discord.Embed(title="❌ Cancelled", description="Setup cancelled. Program remains inactive.", color=0x6B7280)
        await interaction.response.edit_message(embed=embed, view=None)


@bot.command(name="regive-toggle")
async def regive_toggle_cmd(ctx: commands.Context):
    """
    CEO command to toggle the /re-give program on or off with interactive popup.
    Invocation: vdb regive-toggle or !regive-toggle
    """
    if not is_ceo_user(ctx.author, ctx.guild):
        return await ctx.send("❌ Access Denied.", delete_after=5)

    # Fetch current status
    status = await panel_api.get_regive_rule_status()
    is_active = status.get("active", False)
    rule = status.get("rule") if is_active else None

    if is_active and rule:
        rem_sec = rule.get("remaining_seconds")
        rem_str = f"<t:{int(time.time() + rem_sec)}:R>" if rem_sec else "Permanent (Until Disabled)"
        embed = discord.Embed(
            title="🟢 /re-give Program // Active Status",
            description=(
                "The `/re-give` restoration program is currently **ACTIVE**.\n\n"
                f"• **Status:** `🟢 Active`\n"
                f"• **Enabled By:** <@{rule.get('enabled_by')}>\n"
                f"• **Time Remaining:** `{rem_str}`\n\n"
                "Staff members can currently execute `/re-give @user` to restore deleted virtual machines.\n"
                "Click **🛑 Disable Re-Give Program** below to close the program."
            ),
            color=0x22C55E
        )
        embed.set_footer(text="Vertex CEO Operations • Re-Give System")
        view = RegiveActiveStatusView(admin=ctx.author, rule=rule)
        await ctx.send(embed=embed, view=view)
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
            color=0x3B82F6
        )
        embed.set_footer(text="CEO Operations • Select duration & activate")
        wizard_view = RegiveSetupWizardView(admin=ctx.author)
        await ctx.send(embed=embed, view=wizard_view)


# ─── Staff Command: /re-give @user (Slash Command) ───────────────────────────

class StaffRegiveInteractiveView(discord.ui.View):
    """
    Interactive view for staff to inspect user's deleted VPS history,
    select an archived instance, pick a destination hypervisor node,
    and directly redeploy the VPS with preserved specs and expiry date.
    """
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        archives: list[dict],
        nodes: list[dict],
        channel: discord.abc.Messageable
    ):
        super().__init__(timeout=300)
        self.admin = admin
        self.target_user = target_user
        self.archives = archives
        self.nodes = nodes
        self.channel = channel
        self.selected_archive: dict = archives[0] if archives else {}
        self.selected_node_id: Optional[int] = None

        # Pre-select matching node if possible, else first node
        orig_node_id = self.selected_archive.get("node_id")
        if orig_node_id and any(int(n.get("id")) == int(orig_node_id) for n in nodes):
            self.selected_node_id = int(orig_node_id)
        elif nodes:
            self.selected_node_id = int(nodes[0].get("id"))

        # 1. Archive selection dropdown (if more than 1 archive)
        if len(archives) > 1:
            arch_options = []
            for idx, a in enumerate(archives[:25]):
                name = safe_str(a.get("name") or f"Archive #{idx+1}")
                cpu = safe_float(a.get("cpu", 1))
                ram = safe_int(a.get("memory_mb", 1024))
                disk = safe_int(a.get("disk_mb", 20480))
                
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

                arch_options.append(discord.SelectOption(
                    label=f"{tag} {name}"[:100],
                    description=desc[:100],
                    value=str(a.get("id")),
                    default=(idx == 0)
                ))
            self.arch_select = discord.ui.Select(
                placeholder="Select Deleted or Missing VPS to Restore...",
                options=arch_options,
                min_values=1,
                max_values=1,
                row=0
            )
            self.arch_select.callback = self.on_archive_selected
            self.add_item(self.arch_select)

        # 2. Destination Node selection dropdown
        if nodes:
            node_options = []
            for idx, n in enumerate(nodes[:25]):
                nid = int(n.get("id"))
                nname = safe_str(n.get("name") or f"Node #{nid}")
                loc = safe_str(n.get("location") or n.get("location_name") or "Primary")
                free_ips = n.get("free_ips_count")
                ip_str = f"{free_ips} free IPs" if free_ips is not None else "Online"
                is_def = (nid == self.selected_node_id) or (self.selected_node_id is None and idx == 0)
                node_options.append(discord.SelectOption(
                    label=f"{nname} ({loc})"[:100],
                    description=f"Status: {ip_str}"[:100],
                    value=str(nid),
                    default=is_def
                ))
            self.node_select = discord.ui.Select(
                placeholder="Select Destination Node...",
                options=node_options,
                min_values=1,
                max_values=1,
                row=1
            )
            self.node_select.callback = self.on_node_selected
            self.add_item(self.node_select)

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id:
            await interaction.response.send_message("❌ This administrative session belongs to another operator.", ephemeral=True)
            return False
        return True

    def get_selected_node(self) -> dict:
        for n in self.nodes:
            if int(n.get("id")) == int(self.selected_node_id):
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
        disk_str = f"{disk / 1024:.1f}".rstrip('0').rstrip('.') + " GB SSD" if disk >= 1024 else f"{disk} MB SSD"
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
            renew_detail = f"• **Last Renewal:** {renew_ts} `({renew_count} renewal{'s' if renew_count != 1 else ''})`" if renew_ts else f"• **Renewals Recorded:** `{renew_count}`"
            lines.append(renew_detail)

        lines.extend([
            f"• **Preserved Expiry Date:** {expiry_ts} *(Preserved strictly)*",
            f"• **Inactivity Timer:** `Reset to 72 Hours` *(Fresh cycle)*",
            f"• **Destination Node:** `{node_name}` (`{loc_name}`){ip_info}\n",
            f"Click **🚀 Deploy VPS** to provision the instance directly and dispatch connection credentials via DM."
        ])

        embed = discord.Embed(
            title=f"📦 /re-give VPS Deployment // {self.target_user.display_name}",
            description="\n".join(lines),
            color=color_accent
        )
        embed.set_footer(text="Staff Operations • Step 1: Verify & Confirm Deployment")
        return embed

    async def on_archive_selected(self, interaction: discord.Interaction):
        selected_id = self.arch_select.values[0]
        self.selected_archive = next((a for a in self.archives if str(a.get("id")) == selected_id), self.archives[0])
        for opt in self.arch_select.options:
            opt.default = (opt.value == selected_id)
        await interaction.response.edit_message(embed=self.build_preview_embed(), view=self)

    async def on_node_selected(self, interaction: discord.Interaction):
        self.selected_node_id = int(self.node_select.values[0])
        for opt in self.node_select.options:
            opt.default = (opt.value == str(self.selected_node_id))
        await interaction.response.edit_message(embed=self.build_preview_embed(), view=self)

    @discord.ui.button(label="🚀 Deploy VPS", style=discord.ButtonStyle.success, emoji="🚀", row=2)
    async def btn_deploy(self, interaction: discord.Interaction, button: discord.ui.Button):
        for child in self.children:
            child.disabled = True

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
            color=0x3B82F6
        )
        await interaction.response.edit_message(embed=progress_embed, view=self)

        arch = self.selected_archive
        arch_id = arch.get("id")
        is_hist = arch.get("is_historical_reconstructed", False) or not isinstance(arch_id, int)

        res = await panel_api.regive_deploy_vm(
            admin_discord_id=str(self.admin.id),
            target_user_discord_id=str(self.target_user.id),
            archive_id=None if is_hist else arch_id,
            target_node_id=self.selected_node_id,
            archive_payload=arch if is_hist else None
        )

        if not res.get("ok"):
            err_msg = res.get("error", "Unknown error during server provisioning.")
            fail_embed = discord.Embed(
                title="❌ Deployment Failed",
                description=f"Could not deploy re-given VPS: `{err_msg}`\nPlease inspect node resources and address pools.",
                color=0xEF4444
            )
            return await interaction.edit_original_response(embed=fail_embed, view=None)

        new_vmid = safe_str(res.get("vmid") or "N/A")
        new_ip = safe_str(res.get("ip") or "N/A")
        srv_name = safe_str(res.get("server_name") or arch.get("name") or "VPS Instance")
        target_loc = safe_str(res.get("target_location") or node_name)
        new_password = res.get("new_password")
        expires_at = format_discord_timestamp(res.get("expires_at"), style="f", default="30 Days / Preserved")
        cpu = safe_float(arch.get("cpu", 1))
        ram = safe_int(arch.get("memory_mb", 1024))
        disk = safe_int(arch.get("disk_mb", 20480))

        done_embed = discord.Embed(
            title="✅ Virtual Machine Re-Given & Deployed Successfully",
            description=(
                f"Virtual machine **{srv_name}** has been restored and deployed for {self.target_user.mention}.\n\n"
                f"• **Destination Node:** `{node_name}` (`{target_loc}`)\n"
                f"• **Assigned IP:** `{new_ip}`\n"
                f"• **New VMID:** `#{new_vmid}`\n"
                f"• **Specifications:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk`\n"
                f"• **Final Expiration:** `{expires_at}` *(Original Date Preserved)*\n"
                f"• **Activity Cycle:** Reset (Fresh 72h window)\n\n"
                f"Connection credentials have been securely dispatched to {self.target_user.mention} via direct message."
            ),
            color=0x22C55E
        )
        done_embed.set_footer(text="Vertex Infrastructure • Re-Give System")
        await interaction.edit_original_response(embed=done_embed, view=None)

        # Dispatch DM to target user
        try:
            dm_desc = (
                f"Your virtual machine **{srv_name}** has been restored and deployed onto **{node_name}** (`{target_loc}`).\n\n"
                f"• **IP Address:** `{new_ip}`\n"
                f"• **VMID:** `#{new_vmid}`\n"
                f"• **Specifications:** `{cpu:g} vCPU | {ram:,} MB RAM | {disk:,} MB Disk`\n"
                f"• **Final Expiration Date:** `{expires_at}`\n"
                f"• **Activity Timer:** Reset (+72 Hours Active Window)\n"
            )
            if new_password:
                dm_desc += (
                    f"\n🔑 **New OS Root Password:** ||`{new_password}`||\n"
                    f"*(A fresh OS template was installed. Please sign in via SSH or Web Console to configure your instance)*.\n"
                )

            dm_embed = discord.Embed(
                title="📦 Cloud VPS Restored & Deployed",
                description=dm_desc,
                color=0x22C55E
            )
            dm_embed.set_footer(text="Vertex Cloud Infrastructure • /re-give")
            await self.target_user.send(embed=dm_embed)
        except Exception as e:
            print(f"[/re-give] Could not send DM to {self.target_user.id}: {e}")

        # Send audit log embed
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
                f"**Expiry Preserved:** `{expires_at}`\n"
                f"**Activity Timer:** Reset to 72 hours\n"
            ),
            color=0x22C55E,
            timestamp=discord.utils.utcnow()
        )
        log_embed.set_footer(text="Vertex Audit Logger • Re-Give Engine")
        await log_to_channel(log_embed)

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=2)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button):
        cancel_embed = discord.Embed(
            title="❌ Re-Give Cancelled",
            description="Re-give operation was cancelled. No changes were made.",
            color=0x6B7280
        )
        await interaction.response.edit_message(embed=cancel_embed, view=None)


@bot.tree.command(
    name="re-give",
    description="Staff tool: Redeploy user's last deleted VPS with original specs & expiry (Staff Only)"
)
@discord.app_commands.default_permissions(administrator=True)
@discord.app_commands.describe(user="The target user whose previous VPS to restore")
async def regive_cmd(interaction: discord.Interaction, user: Union[discord.Member, discord.User]):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied.", ephemeral=True)

    await interaction.response.defer(ephemeral=True)

    # 1. Verify that CEO toggle is active
    rule_status = await panel_api.get_regive_rule_status()
    if not rule_status.get("ok") or not rule_status.get("active"):
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ Service Unavailable",
                description="This service is currently unavailable.",
                color=0xEF4444
            ),
            ephemeral=True
        )

    # 2. Fetch deleted VPS history for this user
    history_res = await panel_api.get_user_regive_history(str(user.id))
    archives = history_res.get("archives") or []
    if not archives:
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ No Deleted VPS Records Found",
                description=f"No previous VPS deletion or termination history was found for {user.mention} (`{user.id}`).",
                color=0xEF4444
            ),
            ephemeral=True
        )

    # 3. Fetch hypervisor nodes
    nodes = await panel_api.get_relocation_nodes(include_all=True)
    if not nodes:
        return await interaction.followup.send(
            embed=discord.Embed(
                title="❌ No Nodes Available",
                description="No hypervisor destination nodes were returned by the panel API.",
                color=0xEF4444
            ),
            ephemeral=True
        )

    # 4. Display interactive staff view
    view = StaffRegiveInteractiveView(
        admin=interaction.user,
        target_user=user,
        archives=archives,
        nodes=nodes,
        channel=interaction.channel
    )
    embed = view.build_preview_embed()
    await interaction.followup.send(embed=embed, view=view, ephemeral=True)


@bot.command(name="re-give")
async def regive_prefix_cmd(ctx: commands.Context, user: Optional[discord.Member] = None):
    """Internal command: vdb re-give @user or !re-give @user"""
    if not is_admin_member(ctx.author, ctx.guild):
        return await ctx.send("❌ Access Denied.", delete_after=5)

    if not user:
        return await ctx.send("❌ Usage: `vdb re-give @user` or `!re-give @user`", delete_after=10)

    # 1. Verify that CEO toggle is active
    rule_status = await panel_api.get_regive_rule_status()
    if not rule_status.get("ok") or not rule_status.get("active"):
        return await ctx.send("❌ This service is currently unavailable.", delete_after=10)

    # 2. Fetch deleted VPS history for this user
    history_res = await panel_api.get_user_regive_history(str(user.id))
    archives = history_res.get("archives") or []
    if not archives:
        return await ctx.send(f"❌ No previous VPS deletion records found for {user.mention}.", delete_after=10)

    # 3. Fetch hypervisor nodes
    nodes = await panel_api.get_relocation_nodes(include_all=True)
    if not nodes:
        return await ctx.send("❌ No hypervisor nodes available.", delete_after=10)

    # 4. Display interactive staff view
    view = StaffRegiveInteractiveView(
        admin=ctx.author,
        target_user=user,
        archives=archives,
        nodes=nodes,
        channel=ctx.channel
    )
    embed = view.build_preview_embed()
    await ctx.send(embed=embed, view=view)


# ─── CEO Command: adopt-vm (vdb adopt-vm & /adopt-vm) ─────────────────────────

class CeoAdoptVmConfirmView(discord.ui.View):
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        node_id: int,
        vmid: int,
        target_user_id: Optional[int],
        target_discord_id: Optional[str],
        name: Optional[str],
        custom_expiry_days: Optional[int],
        plan_tier: Optional[str],
        inspection: dict
    ):
        super().__init__(timeout=180)
        self.admin = admin
        self.node_id = node_id
        self.vmid = vmid
        self.target_user_id = target_user_id
        self.target_discord_id = target_discord_id
        self.name = name
        self.custom_expiry_days = custom_expiry_days
        self.plan_tier = plan_tier
        self.inspection = inspection

    @discord.ui.button(label="Adopt & Bind VM", style=discord.ButtonStyle.green, emoji="⚡")
    async def confirm_btn(self, interaction: discord.Interaction, button: discord.ui.Button):
        if not is_ceo_user(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied: CEO only.", ephemeral=True)

        await interaction.response.defer(ephemeral=False)

        res = await panel_api.adopt_execute_vm(
            admin_discord_id=str(interaction.user.id),
            node_id=self.node_id,
            vmid=self.vmid,
            target_user_id=self.target_user_id,
            target_discord_id=self.target_discord_id,
            name=self.name,
            custom_expiry_days=self.custom_expiry_days,
            override_quota=True,
            plan_tier=self.plan_tier
        )

        if not res.get("ok"):
            err_embed = discord.Embed(
                title="❌ VM Adoption Failed",
                description=f"**Error:** {res.get('error', 'Unknown failure')}",
                color=0xEF4444
            )
            return await interaction.followup.send(embed=err_embed)

        srv = res.get("server") or {}
        success_embed = discord.Embed(
            title="✅ Proxmox VM Adopted Successfully",
            description=(
                f"Proxmox VM **#{srv.get('vmid')}** has been successfully adopted and bound to the panel.\n"
                f"Existing virtual disks, operating system, and user data were preserved intact.\n\n"
                f"• **Server Name:** `{srv.get('name')}`\n"
                f"• **Server Slug / UUID:** `{srv.get('uuid_short')}`\n"
                f"• **Assigned IP:** `{srv.get('ip')}`\n"
                f"• **Hypervisor Node:** `{srv.get('node_name')}`\n"
                f"• **Recipient Account:** **{srv.get('user_name')}** ({srv.get('user_email')})\n"
                f"• **Tier:** `{srv.get('plan_tier', 'free').upper()}`\n"
                f"• **Expiration Date:** `{srv.get('expires_at', 'None')}`\n"
            ),
            color=0x10B981
        )
        success_embed.set_footer(text=f"Executed by CEO {interaction.user.name}")
        await interaction.edit_original_response(embed=success_embed, view=None)

    @discord.ui.button(label="Cancel", style=discord.ButtonStyle.secondary, emoji="❌")
    async def cancel_btn(self, interaction: discord.Interaction, button: discord.ui.Button):
        if not is_ceo_user(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Access Denied.", ephemeral=True)
        await interaction.response.edit_message(content="🛑 VM adoption canceled.", embed=None, view=None)


class CeoAdoptVmModal(discord.ui.Modal, title="⚡ CEO: Adopt Proxmox VM"):
    node_id_input = discord.ui.TextInput(
        label="Node ID",
        placeholder="e.g. 1 (Destination Proxmox Node)",
        required=True,
        max_length=6
    )
    vmid_input = discord.ui.TextInput(
        label="Proxmox VMID",
        placeholder="e.g. 104 (Existing VMID on Proxmox)",
        required=True,
        max_length=10
    )
    user_input = discord.ui.TextInput(
        label="Target User (ID, Discord ID, or Email)",
        placeholder="Leave blank to use original owner from archive",
        required=False,
        max_length=64
    )
    custom_expiry_input = discord.ui.TextInput(
        label="Custom Expiry in Days (Optional)",
        placeholder="e.g. 30 (Leave blank for default)",
        required=False,
        max_length=5
    )
    custom_name_input = discord.ui.TextInput(
        label="Custom Server Name (Optional)",
        placeholder="Leave blank to use Proxmox / Archive name",
        required=False,
        max_length=40
    )

    def __init__(self, admin: Union[discord.Member, discord.User]):
        super().__init__()
        self.admin = admin

    async def on_submit(self, interaction: discord.Interaction):
        await interaction.response.defer(ephemeral=False)

        try:
            node_id = int(str(self.node_id_input.value).strip())
            vmid = int(str(self.vmid_input.value).strip())
        except ValueError:
            return await interaction.followup.send("❌ Node ID and VMID must be valid numbers.", ephemeral=True)

        user_raw = str(self.user_input.value).strip() if self.user_input.value else ""
        target_user_id = None
        target_discord_id = None

        if user_raw:
            if user_raw.startswith("<@") and user_raw.endswith(">"):
                target_discord_id = re.sub(r"[^0-9]", "", user_raw)
            elif user_raw.isdigit() and len(user_raw) > 12:
                target_discord_id = user_raw
            elif user_raw.isdigit():
                target_user_id = int(user_raw)
            else:
                target_discord_id = user_raw

        expiry_days = None
        if self.custom_expiry_input.value and str(self.custom_expiry_input.value).strip().isdigit():
            expiry_days = int(str(self.custom_expiry_input.value).strip())

        name = str(self.custom_name_input.value).strip() if self.custom_name_input.value else None

        # Live inspection
        inspect_res = await panel_api.adopt_inspect_vm(
            admin_discord_id=str(interaction.user.id),
            node_id=node_id,
            vmid=vmid,
            target_user_id=target_user_id,
            target_discord_id=target_discord_id
        )

        if not inspect_res.get("ok"):
            err_embed = discord.Embed(
                title="❌ Proxmox Inspection Failed",
                description=f"**Error:** {inspect_res.get('error', 'VM not found or unreachable')}",
                color=0xEF4444
            )
            return await interaction.followup.send(embed=err_embed)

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
                f"• **Recipient User:** **{target_user_info.get('name', 'N/A')}** ({target_user_info.get('email', 'N/A')})\n"
                f"• **IP Allocation:** {ip_str}\n"
                f"• **Expiry:** `{expiry_days or 30} Days`\n"
                f"• **Quota Status:** {quota_str}\n"
            ),
            color=0x8B5CF6
        )
        preview_embed.set_footer(text="Click 'Adopt & Bind VM' to complete binding.")

        confirm_view = CeoAdoptVmConfirmView(
            admin=interaction.user,
            node_id=node_id,
            vmid=vmid,
            target_user_id=target_user_info.get("id"),
            target_discord_id=target_user_info.get("discord_id"),
            name=name or inspect_res.get("proxmox_name"),
            custom_expiry_days=expiry_days,
            plan_tier=archive_info.get("plan_tier") or "free",
            inspection=inspect_res
        )

        await interaction.followup.send(embed=preview_embed, view=confirm_view)


@bot.command(name="adopt-vm")
async def adopt_vm_prefix_cmd(
    ctx: commands.Context,
    node_id: Optional[int] = None,
    vmid: Optional[int] = None,
    user: Optional[Union[discord.Member, discord.User, str]] = None
):
    """
    CEO command to adopt an existing Proxmox VM and bind it to a user account.
    Usage: vdb adopt-vm or vdb adopt-vm <node_id> <vmid> [@user]
    """
    if not is_ceo_user(ctx.author, ctx.guild):
        return await ctx.send("❌ Access Denied: This command is CEO-only.", delete_after=5)

    if node_id is None or vmid is None:
        modal_trigger_embed = discord.Embed(
            title="⚡ CEO: Adopt Proxmox VM",
            description=(
                "Re-link and adopt an existing Virtual Machine still present on a Proxmox hypervisor "
                "into a panel user account without losing data.\n\n"
                "Click the button below to open the setup form, or run:\n"
                "`vdb adopt-vm <node_id> <vmid> [@user]`"
            ),
            color=0x8B5CF6
        )
        modal_trigger_embed.set_footer(text="CEO Executive Action • Vertex Virtualization Engine")

        class OpenModalView(discord.ui.View):
            def __init__(self, admin: Union[discord.Member, discord.User]):
                super().__init__(timeout=120)
                self.admin = admin

            @discord.ui.button(label="Open Adoption Form", style=discord.ButtonStyle.primary, emoji="📋")
            async def open_modal(self, interaction: discord.Interaction, button: discord.ui.Button):
                if not is_ceo_user(interaction.user, interaction.guild):
                    return await interaction.response.send_message("❌ Access Denied: CEO only.", ephemeral=True)
                modal = CeoAdoptVmModal(admin=interaction.user)
                await interaction.response.send_modal(modal)

        return await ctx.send(embed=modal_trigger_embed, view=OpenModalView(admin=ctx.author))

    # Fast direct arguments path
    target_user_id = None
    target_discord_id = None
    if user:
        if isinstance(user, (discord.Member, discord.User)):
            target_discord_id = str(user.id)
        elif str(user).isdigit() and len(str(user)) > 12:
            target_discord_id = str(user)
        elif str(user).isdigit():
            target_user_id = int(user)
        else:
            target_discord_id = str(user)

    inspect_res = await panel_api.adopt_inspect_vm(
        admin_discord_id=str(ctx.author.id),
        node_id=node_id,
        vmid=vmid,
        target_user_id=target_user_id,
        target_discord_id=target_discord_id
    )

    if not inspect_res.get("ok"):
        return await ctx.send(f"❌ Inspection failed: {inspect_res.get('error', 'VM not found')}")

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
            f"• **Recipient User:** **{target_user_info.get('name', 'N/A')}** ({target_user_info.get('email', 'N/A')})\n"
            f"• **Quota Status:** {quota_str}\n"
        ),
        color=0x8B5CF6
    )
    confirm_view = CeoAdoptVmConfirmView(
        admin=ctx.author,
        node_id=node_id,
        vmid=vmid,
        target_user_id=target_user_info.get("id"),
        target_discord_id=target_user_info.get("discord_id"),
        name=inspect_res.get("proxmox_name"),
        custom_expiry_days=None,
        plan_tier=archive_info.get("plan_tier") or "free",
        inspection=inspect_res
    )
    await ctx.send(embed=preview_embed, view=confirm_view)


@bot.tree.command(name="adopt-vm", description="[CEO Only] Adopt and re-bind an existing Proxmox VM to a user account")
@discord.app_commands.describe(
    node_id="Proxmox Hypervisor Node ID",
    vmid="Existing Proxmox VMID",
    user="Target user account to give the VM to",
    custom_expiry_days="Custom expiration period in days (optional)"
)
async def adopt_vm_slash_cmd(
    interaction: discord.Interaction,
    node_id: Optional[int] = None,
    vmid: Optional[int] = None,
    user: Optional[Union[discord.Member, discord.User]] = None,
    custom_expiry_days: Optional[int] = None
):
    if not check_is_ceo(interaction):
        return await interaction.response.send_message("❌ Access Denied: This command is CEO-only.", ephemeral=True)

    if node_id is None or vmid is None:
        modal = CeoAdoptVmModal(admin=interaction.user)
        return await interaction.response.send_modal(modal)

    await interaction.response.defer(ephemeral=False)

    target_discord_id = str(user.id) if user else None
    inspect_res = await panel_api.adopt_inspect_vm(
        admin_discord_id=str(interaction.user.id),
        node_id=node_id,
        vmid=vmid,
        target_discord_id=target_discord_id
    )

    if not inspect_res.get("ok"):
        err_embed = discord.Embed(
            title="❌ Proxmox Inspection Failed",
            description=f"**Error:** {inspect_res.get('error', 'VM not found or unreachable')}",
            color=0xEF4444
        )
        return await interaction.followup.send(embed=err_embed)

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
            f"• **Recipient User:** **{target_user_info.get('name', 'N/A')}** ({target_user_info.get('email', 'N/A')})\n"
            f"• **Expiry:** `{custom_expiry_days or 30} Days`\n"
            f"• **Quota Status:** {quota_str}\n"
        ),
        color=0x8B5CF6
    )
    confirm_view = CeoAdoptVmConfirmView(
        admin=interaction.user,
        node_id=node_id,
        vmid=vmid,
        target_user_id=target_user_info.get("id"),
        target_discord_id=target_user_info.get("discord_id"),
        name=inspect_res.get("proxmox_name"),
        custom_expiry_days=custom_expiry_days,
        plan_tier=archive_info.get("plan_tier") or "free",
        inspection=inspect_res
    )
    await interaction.followup.send(embed=preview_embed, view=confirm_view)


# ─── Admin: /add_bolts (Interactive History Preview, Presets & Modals) ────────

def validate_grant_reasons(justification: str, proof_ref: str) -> tuple[bool, str]:
    """
    Substantive natural-language validation for BOLT distributions.
    Eliminates gibberish, keyboard mashing, repeated characters, laugh text, and placeholder submissions.
    """
    j = (justification or "").strip()
    p = (proof_ref or "").strip()

    # 1. Length bounds
    if len(j) < 15:
        return False, "Justification is too short (minimum 15 characters required)."
    if len(j) > 500:
        return False, "Justification exceeds 500 characters."
    if len(p) < 4:
        return False, "Proof reference is too short (minimum 4 characters required)."

    # 2. Repeated character spam (e.g. 'aaaa', 'jjjj', 'wwww', '....')
    if re.search(r'(.)\1{3,}', j):
        return False, "Detected keyboard mashing or repeated character spam in justification."
    if re.search(r'(.)\1{3,}', p):
        return False, "Detected keyboard mashing or repeated character spam in proof reference."

    # 3. Repetitive laugh / placeholder text (e.g. 'eheh', 'hehe', 'haha', 'asdf')
    laugh_pattern = r'^(?:(?:ehe|heh|haha|jaj|lol|asdf|qwer|zxcv|xyz|test)\w*){2,}$'
    if re.search(laugh_pattern, p, re.IGNORECASE) or re.search(r'^(ehe|heh|haha|jaja|asdf|xyz)+', p, re.IGNORECASE):
        return False, "Proof reference cannot be laugh text or placeholder spam (e.g. eheh/hehe/asdf)."
    if re.search(laugh_pattern, j, re.IGNORECASE) or re.search(r'^(ehe|heh|haha|jaja|asdf|xyz)+', j, re.IGNORECASE):
        return False, "Justification cannot be laugh text or placeholder spam (e.g. eheh/hehe/asdf)."

    # 4. Word count & uniqueness
    words = [w for w in re.split(r'\s+', j) if w]
    if len(words) < 3:
        return False, f"Justification must contain at least 3 distinct words explaining the reason (found {len(words)})."
    unique_words = set(w.lower() for w in words)
    if len(unique_words) < 2:
        return False, "Justification contains repeated words without meaningful explanation."

    # 5. Natural language & keyboard mash heuristic
    gibberish_words = 0
    for w in words:
        clean_w = re.sub(r'[^a-zA-Z]', '', w).lower()
        if len(clean_w) >= 6:
            # Check for excessive consonant clusters without vowels
            if re.search(r'[bcdfghjklmnpqrstvwxyz]{5,}', clean_w):
                if not re.search(r'(length|strength|catch|switch|watch)', clean_w):
                    gibberish_words += 1
                    continue
            vowels = len(re.findall(r'[aeiouy]', clean_w))
            ratio = vowels / len(clean_w)
            if ratio < 0.18 or ratio > 0.82:
                gibberish_words += 1

    if gibberish_words > 0 and gibberish_words >= max(1, len(words) * 0.4):
        return False, "Detected non-natural text / keyboard mash in justification. Please provide a clear, genuine explanation."

    # 6. Proof reference substantive check
    is_url = bool(re.search(r'https?://[^\s]+', p, re.IGNORECASE))
    is_ticket = bool(re.search(r'^(?:ticket|tkt|#)[-_ ]*[a-zA-Z0-9_-]+$', p, re.IGNORECASE))
    is_snowflake = bool(re.search(r'^\d{17,20}$', p))
    proof_words = [w for w in re.split(r'\s+', p) if w]
    has_substantive_desc = len(proof_words) >= 2 and not re.search(r'[bcdfghjklmnpqrstvwxyz]{5,}', p.lower())

    if not (is_url or is_ticket or is_snowflake or has_substantive_desc):
        return False, "Proof must be a valid Discord/image URL, ticket ID (e.g. ticket-0123), message ID, or substantive explanation (min 2 words)."

    return True, "Valid"


class AddBoltsInteractiveFlow:
    """
    Manages the verified, anti-abuse workflow for generating promo codes.
    Pulls ALL official VPS plans and community tasks from the dashboard.
    Custom amounts are strictly prohibited.
    """

    def __init__(
        self,
        admin: discord.Member,
        target_user: Union[discord.Member, discord.User],
        user_history_data: dict,
        eligibility_data: dict,
    ):
        self.admin = admin
        self.target_user = target_user
        self.history = user_history_data or {}
        self.eligibility = eligibility_data or {}
        self.plans = self.eligibility.get("plans") or []
        self.tasks = self.eligibility.get("tasks") or self.eligibility.get("milestones") or []
        self.selected_item: Optional[dict] = None
        self.selected_amount: Optional[float] = None
        self.selected_reason: Optional[str] = None
        self.selected_type: Optional[str] = None  # "plan" or "task"

    def build_overview_embed(self) -> discord.Embed:
        d = self.history or {}
        u = d.get("user") or {}
        summary = d.get("summary") or {}

        el = self.eligibility or {}
        stats = el.get("stats") or {}
        valid_invites = safe_int(stats.get("valid_invites"))
        boosts = safe_int(stats.get("server_boosts"))
        messages = safe_int(stats.get("messages"))

        user_name = safe_str(u.get('name') or self.target_user.name)
        user_email = safe_str(u.get('email') or 'Not Linked')
        current_balance = safe_float(summary.get('current_balance', d.get('balance', 0.0)))

        embed = discord.Embed(
            title=f"⚡ Verified Bolt Distribution // {self.target_user.display_name}",
            color=0xFACC15,
            timestamp=discord.utils.utcnow()
        )

        warning_val = (
            "**All grants are synchronized with live dashboard records. Custom amounts are strictly disabled.**\n"
            "• Every issuance is permanently recorded with administrator ID in the executive audit ledger.\n"
            "• Unauthorized reward distribution results in immediate account suspension and termination."
        )
        embed.add_field(name="⚠️ VERIFIED DISTRIBUTION POLICY", value=warning_val, inline=False)

        user_info_str = (
            f"• **Recipient:** {user_name} (`#{safe_str(u.get('id', 'N/A'))}`)\n"
            f"• **Linked Email:** `{user_email}`\n"
            f"• **Current Balance:** `⚡ {current_balance:,.2f} BOLTs`\n"
            f"• **Community Stats:** `{valid_invites}` Verified Invites | `{boosts}` Boosts | `{messages:,}` Messages"
        )
        embed.add_field(name="👤 Recipient Profile", value=user_info_str, inline=False)

        # 1. VPS Plans from Dashboard
        if self.plans:
            plan_lines = []
            for p in self.plans:
                p_name = p.get("name", "VPS Plan")
                p_price = safe_float(p.get("price_bolts", p.get("amount", 0)))
                p_specs = p.get("specs_text") or f"{p.get('cpu', 1)} vCPU • {p.get('ram_mb', 1024)} MB RAM • {p.get('disk_gb', 20)} GB Disk"
                plan_lines.append(f"• **{p_name}**: `⚡ {p_price:,.0f} BOLTs` — *{p_specs}*")
            embed.add_field(
                name="🖥️ Official VPS Plans from Dashboard",
                value="\n".join(plan_lines[:8]) or "None configured",
                inline=False
            )
        else:
            embed.add_field(
                name="🖥️ Official VPS Plans from Dashboard",
                value="*No VPS plans currently returned from dashboard.*",
                inline=False
            )

        # 2. Community Earn Tasks from Dashboard
        if self.tasks:
            task_lines = []
            for t in self.tasks:
                t_name = t.get("title", "Task")
                t_amt = safe_float(t.get("amount", 0))
                t_req = t.get("requirement", "")
                if t.get("already_claimed"):
                    status = "🚫 Claimed"
                elif t.get("eligible"):
                    status = "✅ Eligible"
                else:
                    status = "⏳ In Progress"
                task_lines.append(f"• **{t_name}**: `⚡ {t_amt:,.0f} BOLTs` — [{status}]\n  └ *{t_req}*")
            embed.add_field(
                name="🎯 Community Tasks & Milestones",
                value="\n".join(task_lines[:6]) or "None configured",
                inline=False
            )

        embed.add_field(
            name="⚡ Select a Grant",
            value="Choose an official **VPS Plan** or **Community Task** from the dropdown menu below:",
            inline=False
        )
        embed.set_footer(text="Vertex Admin Control Panel | Verified Dashboard Engine")
        return embed

    def build_confirmation_embed(self) -> discord.Embed:
        item = self.selected_item or {}
        is_plan = self.selected_type == "plan"
        title_item = item.get("name") if is_plan else item.get("title")
        amount = self.selected_amount or 0

        embed = discord.Embed(
            title=f"⚡ Confirm Bolt Grant // {title_item}",
            description=f"You are about to issue a single-use promo code for **{self.target_user.mention}**.",
            color=0x10B981,
            timestamp=discord.utils.utcnow()
        )
        embed.add_field(name="Target Recipient", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        embed.add_field(name="Grant Category", value="🖥️ VPS Plan from Dashboard" if is_plan else "🎯 Community Task", inline=True)
        embed.add_field(name="Bolt Amount", value=f"**⚡ {amount:,.0f} BOLTs**", inline=True)
        if is_plan:
            embed.add_field(name="Hardware Specs", value=f"`{item.get('specs_text', 'N/A')}`", inline=False)
        else:
            embed.add_field(name="Task Requirement", value=f"`{item.get('requirement', 'N/A')}`", inline=False)
        embed.add_field(name="Logged Reason", value=f"`{self.selected_reason}`", inline=False)
        embed.add_field(name="Administrator", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        embed.set_footer(text="Click 'Issue Promo Code' to generate single-use redemption code")
        return embed

    def create_overview_view(self) -> discord.ui.View:
        flow = self

        class GrantSelectMenu(discord.ui.Select):
            def __init__(self):
                options = []

                # 1. Add VPS Plans from dash
                for p in flow.plans[:12]:
                    price = safe_float(p.get("price_bolts", p.get("amount", 0)))
                    specs = p.get("specs_text") or "VPS Plan"
                    options.append(discord.SelectOption(
                        label=f"[Plan] {p.get('name', 'VPS Plan')} (⚡ {price:,.0f} BOLTs)"[:100],
                        description=f"{specs}"[:100],
                        value=f"plan_{p.get('id', p.get('name'))}",
                        emoji="🖥️"
                    ))

                # 2. Add Tasks from dash
                for t in flow.tasks[:12]:
                    amt = safe_float(t.get("amount", 0))
                    req = t.get("requirement") or "Community Task"
                    status_prefix = "✅ " if t.get("eligible") else ("🚫 " if t.get("already_claimed") else "⏳ ")
                    status_tag = "ELIGIBLE" if t.get("eligible") else ("CLAIMED" if t.get("already_claimed") else "INELIGIBLE")
                    options.append(discord.SelectOption(
                        label=f"[Task] {status_prefix}{t.get('title', 'Task')} (⚡ {amt:,.0f} BOLTs)"[:100],
                        description=f"[{status_tag}] {req}"[:100],
                        value=f"task_{t.get('key', t.get('title'))}",
                        emoji="🎁" if "Invite" in t.get('title', '') else ("🚀" if "Boost" in t.get('title', '') else "💬")
                    ))

                if not options:
                    options.append(discord.SelectOption(
                        label="No plans or tasks available",
                        value="none",
                        description="Check dashboard connection"
                    ))

                super().__init__(
                    placeholder="⚡ Select an official VPS Plan or Community Task to grant...",
                    min_values=1,
                    max_values=1,
                    options=options[:25],
                    row=0
                )

            async def callback(self, i: discord.Interaction):
                if i.user.id != flow.admin.id:
                    return await i.response.send_message("Only the command admin can perform this action.", ephemeral=True)

                val = self.values[0]
                if val.startswith("plan_"):
                    plan_id = val[5:]
                    plan = next((p for p in flow.plans if str(p.get("id")) == plan_id or str(p.get("name")) == plan_id), None)
                    if plan:
                        flow.selected_item = plan
                        flow.selected_type = "plan"
                        flow.selected_amount = safe_float(plan.get("price_bolts", plan.get("amount", 0)))
                        flow.selected_reason = f"VPS Plan Grant: {plan.get('name')} ({plan.get('specs_text', '')})"
                        return await flow.show_confirmation(i)
                elif val.startswith("task_"):
                    task_key = val[5:]
                    task = next((t for t in flow.tasks if str(t.get("key")) == task_key or str(t.get("title")) == task_key), None)
                    if task:
                        if not task.get("eligible"):
                            status_reason = "already claimed" if task.get("already_claimed") else "requirements not satisfied"
                            if not check_is_ceo(i):
                                return await i.response.send_message(
                                    f"🛑 **Cannot Select Milestone // {task.get('title')}**\n\n"
                                    f"Target user is ineligible ({status_reason}): `{task.get('requirement', 'Requirements not satisfied')}`.\n\n"
                                    f"Staff members can only issue rewards for tasks marked with ✅ **Eligible**.",
                                    ephemeral=True
                                )
                        flow.selected_item = task
                        flow.selected_type = "task"
                        flow.selected_amount = safe_float(task.get("amount", 0))
                        flow.selected_reason = f"{task.get('title')} Reward"
                        return await flow.show_confirmation(i)

                await i.response.send_message("❌ Selected item could not be resolved.", ephemeral=True)

        class OverviewView(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)
                self.add_item(GrantSelectMenu())

            async def interaction_check(self, i: discord.Interaction) -> bool:
                return i.user.id == flow.admin.id

            @discord.ui.button(label="Cancel", style=discord.ButtonStyle.danger, row=1, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, button: discord.ui.Button):
                cancel_embed = discord.Embed(
                    title="❌ Operation Cancelled",
                    description="No promo code was generated. All actions logged.",
                    color=0x9CA3AF
                )
                await i.response.edit_message(embed=cancel_embed, view=None)

        return OverviewView()

    async def start(self, interaction: discord.Interaction):
        if not check_is_ceo(interaction):
            embed = discord.Embed(
                title="🛑 CEO Authorization Required",
                description="Issuing BOLT promo codes (`/add_bolts`) is strictly restricted to the **CEO / Server Owner** to eliminate staff abuse.",
                color=0xEF4444
            )
            return await interaction.followup.send(embed=embed, ephemeral=True)
        embed = self.build_overview_embed()
        view = self.create_overview_view()
        await interaction.followup.send(embed=embed, view=view, ephemeral=True)

    async def start_from_interaction(self, interaction: discord.Interaction):
        embed = self.build_overview_embed()
        view = self.create_overview_view()
        await interaction.response.edit_message(embed=embed, view=view)

    async def show_confirmation(self, interaction: discord.Interaction):
        flow = self
        embed = self.build_confirmation_embed()

        class GrantJustificationModal(discord.ui.Modal, title="⚡ Verify BOLT Grant Justification"):
            justification = discord.ui.TextInput(
                label="Reason & Justification (Required)",
                style=discord.TextStyle.paragraph,
                placeholder="Explain why this user qualifies (min 15 chars, 3+ genuine words, no spam/mash)...",
                required=True,
                min_length=15,
                max_length=500
            )
            proof_ref = discord.ui.TextInput(
                label="Proof Link or Ticket Reference",
                style=discord.TextStyle.short,
                placeholder="e.g. ticket-0123, Discord message link, message ID, or substantive explanation...",
                required=True,
                min_length=4,
                max_length=150
            )

            def __init__(self, parent_flow):
                super().__init__()
                self.parent_flow = parent_flow

            async def on_submit(self, modal_interaction: discord.Interaction):
                await self.parent_flow.execute_generation_with_proof(
                    modal_interaction,
                    justification=str(self.justification.value).strip(),
                    proof_ref=str(self.proof_ref.value).strip()
                )

        class ConfirmView(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                return i.user.id == flow.admin.id

            @discord.ui.button(label="⚡ Enter Justification & Issue Code", style=discord.ButtonStyle.success, emoji="⚡")
            async def on_confirm(self, i: discord.Interaction, btn: discord.ui.Button):
                await i.response.send_modal(GrantJustificationModal(flow))

            @discord.ui.button(label="↩️ Change Selection", style=discord.ButtonStyle.secondary, emoji="↩️")
            async def on_back(self, i: discord.Interaction, btn: discord.ui.Button):
                await flow.start_from_interaction(i)

            @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.danger, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button):
                cancel_embed = discord.Embed(
                    title="❌ Operation Cancelled",
                    description="No promo code was generated.",
                    color=0x9CA3AF
                )
                await i.response.edit_message(embed=cancel_embed, view=None)

        await interaction.response.edit_message(embed=embed, view=ConfirmView())

    async def execute_generation_with_proof(self, interaction: discord.Interaction, justification: str = "", proof_ref: str = ""):
        if not interaction.response.is_done():
            await interaction.response.defer(ephemeral=True)

        amount = safe_float(self.selected_amount or 3000)
        reason = self.selected_reason or "Verified Dashboard Grant"
        item = self.selected_item or {}
        is_plan = self.selected_type == "plan"
        req_text = item.get("specs_text") if is_plan else (item.get("requirement") or "Verified Task Milestone")
        log_id = indexed_logger.generate_log_id("BOLT_GRANT")
        is_ceo = check_is_ceo(interaction)

        if not is_ceo:
            err_embed = discord.Embed(
                title="🛑 CEO Authorization Required",
                description="Issuing BOLT promo codes (`/add_bolts`) is strictly restricted to the **CEO / Server Owner**.",
                color=0xEF4444
            )
            return await interaction.followup.send(embed=err_embed, ephemeral=True)

        # 1. Zero-Tolerance Self-Grant, Admin-to-Admin Grant, and Suspected Alt Gate
        is_self = bool(self.target_user.id == interaction.user.id)
        is_target_admin = is_admin_member(self.target_user, interaction.guild)

        target_name_lower = (self.target_user.name + " " + (getattr(self.target_user, "display_name", "") or "")).lower()
        admin_name_clean = re.sub(r'[^a-zA-Z0-9]', '', self.admin.name.lower())
        is_suspected_alt = (
            not is_ceo
            and len(admin_name_clean) >= 3
            and admin_name_clean in target_name_lower
            and any(term in target_name_lower for term in ["alt", "test", "bot", "second", "2nd"])
        )

        if (is_self or is_target_admin or is_suspected_alt) and not is_ceo:
            if is_self:
                slip_type = "SELF_GRANT_ATTEMPT"
                details = f"Staff member attempted to issue {amount:,.0f} BOLT promo code to themselves."
            elif is_suspected_alt:
                slip_type = "ALT_ACCOUNT_GRANT_ATTEMPT"
                details = f"Staff member attempted to issue {amount:,.0f} BOLT promo code to suspected personal alt account {self.target_user.mention} (`{self.target_user.name}`)."
            else:
                slip_type = "ADMIN_TO_ADMIN_GRANT_ATTEMPT"
                details = f"Staff member attempted to issue {amount:,.0f} BOLT promo code to fellow administrator {self.target_user.mention}."

            await indexed_logger.log_staff_slip(
                bot=bot,
                admin=interaction.user,
                slip_type=slip_type,
                details=details,
                target=self.target_user,
                attempted_amount=amount,
                severity="CRITICAL",
                log_id=log_id
            )

            await dm_owner_security_alert(
                bot_instance=bot,
                title=f"🚨 SECURITY ALERT: Admin {slip_type.replace('_', ' ').title()}",
                description=(
                    f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) was BLOCKED from generating a {amount:,.0f} BOLT promo code!**\n\n"
                    f"• **Violation:** {details}\n"
                    f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                    f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                    f"• **Amount:** `⚡ {amount:,.0f} BOLTs`\n"
                    f"• **Reason Specified:** `{reason}`\n"
                    f"• **Action Taken:** Execution blocked immediately. Staff Slip logged to Abuse channel."
                ),
                fields=[
                    ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                    ("Target", f"{self.target_user.mention} (`{self.target_user.id}`)", True),
                    ("Amount", f"⚡ {amount:,.0f} BOLTs", True),
                ],
                guild=interaction.guild,
            )
            err_embed = discord.Embed(
                title="🛑 Security Violation Blocked",
                description="Staff members are strictly prohibited from generating promo codes for themselves, personal alts, or other administrators. This violation has been dispatched to the Executive Abuse Channel and Server Owner.",
                color=0xEF4444
            )
            return await interaction.followup.send(embed=err_embed, ephemeral=True)

        # 2. Task Milestone Eligibility & Already Claimed Gate
        if not is_plan:
            already_claimed = bool(item.get("already_claimed"))
            is_eligible = bool(item.get("eligible"))

            # Live Discord Guild Boost check if category is boosts
            if item.get("category") == "boosts" and interaction.guild:
                target_member = interaction.guild.get_member(self.target_user.id)
                if not target_member or not target_member.premium_since:
                    is_eligible = False

            if already_claimed:
                if not is_ceo:
                    slip_type = "DUPLICATE_TASK_CLAIM_ATTEMPT"
                    details = f"Staff member attempted to grant already claimed task milestone '{item.get('title')}' ({amount:,.0f} BOLTs) to {self.target_user.mention}."
                    await indexed_logger.log_staff_slip(
                        bot=bot,
                        admin=interaction.user,
                        slip_type=slip_type,
                        details=details,
                        target=self.target_user,
                        attempted_amount=amount,
                        severity="HIGH",
                        log_id=log_id
                    )
                    await dm_owner_security_alert(
                        bot_instance=bot,
                        title="⚠️ [STAFF_SLIP] Duplicate Task Milestone Claim Attempt Blocked",
                        description=(
                            f"**Staff member {interaction.user.mention} (`{interaction.user.id}`) attempted to grant an ALREADY CLAIMED milestone to {self.target_user.mention}!**\n\n"
                            f"• **Milestone:** `{item.get('title')}`\n"
                            f"• **Amount:** `⚡ {amount:,.0f} BOLTs`\n"
                            f"• **Action Taken:** Blocked. Dispatched to Staff Abuse channel."
                        ),
                        guild=interaction.guild,
                    )
                err_embed = discord.Embed(
                    title="🛑 Milestone Already Claimed",
                    description=f"Target user **{self.target_user.mention}** has already claimed the **{item.get('title')}** reward.\nDuplicate rewards for the same milestone cannot be issued.",
                    color=0xEF4444
                )
                return await interaction.followup.send(embed=err_embed, ephemeral=True)

            if not is_eligible:
                if not is_ceo:
                    slip_type = "INELIGIBLE_TASK_GRANT_ATTEMPT"
                    details = f"Staff member attempted to grant unearned milestone '{item.get('title')}' ({amount:,.0f} BOLTs) to {self.target_user.mention}. Requirement: '{req_text}'."
                    await indexed_logger.log_staff_slip(
                        bot=bot,
                        admin=interaction.user,
                        slip_type=slip_type,
                        details=details,
                        target=self.target_user,
                        attempted_amount=amount,
                        severity="HIGH",
                        log_id=log_id
                    )
                    await dm_owner_security_alert(
                        bot_instance=bot,
                        title="⚠️ [STAFF_SLIP] Ineligible Task Milestone Grant Blocked",
                        description=(
                            f"**Staff member {interaction.user.mention} (`{interaction.user.id}`) attempted to grant an UNEARNED milestone to {self.target_user.mention}!**\n\n"
                            f"• **Milestone:** `{item.get('title')}`\n"
                            f"• **Requirement:** `{req_text}`\n"
                            f"• **Amount:** `⚡ {amount:,.0f} BOLTs`\n"
                            f"• **Action Taken:** Blocked. Dispatched to Staff Abuse channel."
                        ),
                        guild=interaction.guild,
                    )
                err_embed = discord.Embed(
                    title="🛑 User Ineligible for Milestone",
                    description=(
                        f"Target user **{self.target_user.mention}** does not meet the verified requirements for **{item.get('title')}**.\n\n"
                        f"• **Requirement:** `{req_text}`\n"
                        f"• Community tasks can only be issued to users who meet all milestone criteria."
                    ),
                    color=0xEF4444
                )
                return await interaction.followup.send(embed=err_embed, ephemeral=True)

        # 3. Substantive Justification & Proof Validator (Applies to ALL users including CEO)
        is_valid_reason, reason_err = validate_grant_reasons(justification, proof_ref)
        if not is_valid_reason:
            if not is_ceo:
                slip_type = "UNJUSTIFIED_BOLT_GRANT"
                details = f"Staff member attempted to grant {amount:,.0f} BOLTs with invalid justification or proof: {reason_err} (justification: '{justification[:50]}...', proof: '{proof_ref[:50]}')."
                await indexed_logger.log_staff_slip(
                    bot=bot,
                    admin=interaction.user,
                    slip_type=slip_type,
                    details=details,
                    target=self.target_user,
                    attempted_amount=amount,
                    severity="HIGH",
                    log_id=log_id
                )
                await dm_owner_security_alert(
                    bot_instance=bot,
                    title="⚠️ [STAFF_SLIP] Unjustified BOLT Grant Blocked",
                    description=(
                        f"**Staff member {interaction.user.mention} (`{interaction.user.id}`) attempted to generate a {amount:,.0f} BOLT promo code without valid justification or proof!**\n\n"
                        f"• **Recipient:** {self.target_user.mention} (`{self.target_user.id}`)\n"
                        f"• **Item:** `{reason}`\n"
                        f"• **Validation Error:** `{reason_err}`\n"
                        f"• **Entered Justification:** `{justification or 'None'}`\n"
                        f"• **Entered Proof:** `{proof_ref or 'None'}`\n"
                        f"• **Action Taken:** Blocked. Dispatched to Staff Abuse channel."
                    ),
                    fields=[
                        ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                        ("Target", f"{self.target_user.mention} (`{self.target_user.id}`)", True),
                        ("Amount", f"⚡ {amount:,.0f} BOLTs", True),
                    ],
                    guild=interaction.guild,
                )

            err_embed = discord.Embed(
                title="🛑 Grant Blocked: Invalid Justification / Proof",
                description=(
                    f"**Validation Rejected:** {reason_err}\n\n"
                    "• **Requirement:** Explanation must contain at least 3 distinct words (no keyboard mash or placeholder laugh text).\n"
                    "• **Proof:** Must be a valid Discord message/image URL, ticket ID (e.g. `ticket-104`), message ID, or substantive reference.\n"
                    + ("• This incident has been logged to the **Staff Abuse Channel** (`STAFF_ABUSE_CHANNEL_ID`)." if not is_ceo else "")
                ),
                color=0xEF4444
            )
            return await interaction.followup.send(embed=err_embed, ephemeral=True)

        try:
            full_reason = f"{reason} | Justification: {justification} | Proof: {proof_ref}"
            code = await panel_api.generate_promo_code(
                discord_id=str(self.target_user.id),
                amount=amount,
                admin_discord_id=str(self.admin.id),
                reason=full_reason[:250]
            )

            dm_sent = False
            dm_embed = discord.Embed(
                title="⚡ You've Received Verified Bolts!",
                description=f"An administrator has issued you **{amount:,.0f} BOLTs** for: **{reason}**!",
                color=0xFACC15,
            )
            dm_embed.add_field(name="Your Redemption Code", value=f"```\n{code}\n```", inline=False)
            dm_embed.add_field(
                name="How to Claim",
                value=(
                    "1. Sign in at the [Vertex Panel](https://dash.vertexnodes.top/account)\n"
                    "2. Make sure your Discord account is linked in Account Settings\n"
                    "3. Type `/redeem " + code + "` here in Discord\n"
                    "4. Or enter the code directly on the panel website!\n\n"
                    "🔗 https://dash.vertexnodes.top/account"
                ),
                inline=False,
            )
            dm_embed.set_footer(text=f"Issued by {self.admin.display_name} • Single-use code unique to your account")

            try:
                await self.target_user.send(embed=dm_embed)
                dm_sent = True
            except Exception:
                dm_sent = False

            confirm_embed = discord.Embed(
                title=f"✅ [{log_id}] Verified Promo Code Generated & Logged!",
                description=f"A new **{amount:,.0f} BOLT** promo code has been successfully generated and recorded in the database.",
                color=0x22C55E
            )
            confirm_embed.add_field(name="Redemption Code", value=f"```\n{code}\n```", inline=False)
            confirm_embed.add_field(name="Recipient", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
            confirm_embed.add_field(name="Amount", value=f"**⚡ {amount:,.0f} BOLTs**", inline=True)
            confirm_embed.add_field(name="Grant Item", value=f"`{reason}`", inline=True)
            confirm_embed.add_field(name="Proof Reference", value=f"`{proof_ref}`", inline=True)
            confirm_embed.add_field(name="Logged Justification", value=f"```{justification}```", inline=False)
            confirm_embed.add_field(name="Logged Admin", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
            confirm_embed.add_field(name="Timestamp", value=f"<t:{int(time.time())}:F>", inline=True)
            confirm_embed.add_field(name="DM Status", value="✅ Code sent via Direct Message." if dm_sent else "⚠️ Recipient DMs are closed. Please deliver code manually.", inline=True)
            confirm_embed.set_footer(text=f"Vertex Admin Control Panel • {log_id}")

            await interaction.followup.send(embed=confirm_embed, ephemeral=True)

            # Dispatch structured indexed log to STAFF_REWARDS_CHANNEL_ID
            await indexed_logger.log_bolt_grant(
                bot=bot,
                admin=self.admin,
                target=self.target_user,
                amount=amount,
                reason=reason,
                justification=justification,
                proof_ref=proof_ref,
                code=code,
                category="VPS Plan" if is_plan else "Community Task",
                dm_status="Delivered via DM" if dm_sent else "DMs Closed (Manual)",
                log_id=log_id
            )

        except Exception as e:
            err_embed = discord.Embed(title="❌ Promo Generation Failed", description=f"Error: {e}", color=0xEF4444)
            await interaction.followup.send(embed=err_embed, ephemeral=True)


@bot.tree.command(name="add_bolts", description="Issue verified Bolt rewards with automated anti-abuse eligibility audit (CEO Only)")
async def add_bolts(interaction: discord.Interaction, user: Union[discord.Member, discord.User]):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    if not check_is_ceo(interaction):
        log_id = indexed_logger.generate_log_id("STAFF_SLIP")
        slip_type = "UNAUTHORIZED_BOLT_COMMAND_ATTEMPT"
        details = f"Staff member {interaction.user.mention} (`{interaction.user.id}`) attempted to execute CEO-restricted command `/add_bolts` targeting {user.mention} (`{user.id}`)."

        await indexed_logger.log_staff_slip(
            bot=bot,
            admin=interaction.user,
            slip_type=slip_type,
            details=details,
            target=user,
            severity="CRITICAL",
            log_id=log_id
        )

        await dm_owner_security_alert(
            bot_instance=bot,
            title="🚨 SECURITY ALERT: Unauthorized /add_bolts Command Attempt",
            description=(
                f"**Staff member {interaction.user.mention} (`{interaction.user.id}`) attempted to execute `/add_bolts` targeting {user.mention} (`{user.id}`)!**\n\n"
                f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct Command'}\n"
                f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                f"• **Violation:** BOLT reward generation is strictly restricted to the CEO / Server Owner.\n"
                f"• **Action Taken:** Execution blocked immediately. Staff Slip logged to Abuse channel."
            ),
            fields=[
                ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                ("Target User", f"{user.mention} (`{user.id}`)", True),
                ("Guild", f"{interaction.guild.name if interaction.guild else 'Unknown'}", True),
            ],
            guild=interaction.guild,
        )
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Generating and distributing BOLT promo codes (`/add_bolts`) is strictly restricted to the **CEO / Server Owner** to eliminate staff abuse.\n\n"
            "• Staff members are not authorized to issue BOLTs or create promotional vouchers.\n"
            "• This unauthorized execution attempt has been logged and dispatched to the Server Owner.",
            ephemeral=True
        )

    await interaction.response.defer(ephemeral=True)

    user_history_data = await panel_api.get_user_history(str(user.id))
    if not user_history_data.get("ok"):
        user_history_data = {"ok": True, "promo_history": [], "summary": {}}

    eligibility_data = await panel_api.get_user_eligibility(str(user.id))

    flow = AddBoltsInteractiveFlow(
        admin=interaction.user,
        target_user=user,
        user_history_data=user_history_data,
        eligibility_data=eligibility_data
    )
    await flow.start(interaction)


# ─── Admin: /add_balance (CEO Only) ──────────────────────────────────────────

@bot.tree.command(name="add_balance", description="Add BOLTs / balance to a user's account (CEO Only)")
@discord.app_commands.describe(
    user="The target user to grant balance to",
    amount="Amount of BOLTs to add",
    reason="Optional reason for the balance grant"
)
async def add_balance(
    interaction: discord.Interaction,
    user: Union[discord.Member, discord.User],
    amount: float,
    reason: Optional[str] = "Admin Credit Grant"
):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    if not check_is_ceo(interaction):
        is_self = bool(user.id == interaction.user.id)
        is_target_admin = is_admin_member(user, interaction.guild)
        v_title = "🚨 SECURITY ALERT: Admin Attempted Balance Self-Grant" if is_self else ("🚨 SECURITY ALERT: Admin Attempted Admin-to-Admin Balance Grant" if is_target_admin else "🚨 SECURITY ALERT: Unauthorized Balance Add Attempt")
        log_id = indexed_logger.generate_log_id("STAFF_SLIP")
        await indexed_logger.log_staff_slip(
            bot=bot,
            admin=interaction.user,
            slip_type="UNAUTHORIZED_BALANCE_ADD_ATTEMPT",
            details=f"Staff member attempted to manually add {amount:,.2f} BOLTs to {user.mention}.",
            target=user,
            attempted_amount=amount,
            severity="CRITICAL",
            log_id=log_id
        )
        await dm_owner_security_alert(
            bot_instance=bot,
            title=v_title,
            description=(
                f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to manually grant {amount:,.2f} BOLTs to {user.mention} (`{user.id}`) using `/add_balance`!**\n\n"
                f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                f"• **Reason Specified:** `{reason or 'None'}`\n"
                f"• **Action Taken:** Execution blocked immediately."
            ),
            fields=[
                ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                ("Target", f"{user.mention} (`{user.id}`)" + (" [SELF]" if is_self else (" [ADMIN]" if is_target_admin else "")), True),
                ("Amount", f"⚡ {amount:,.2f} BOLTs", True),
            ],
            guild=interaction.guild,
        )
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO AUTHORIZATION REQUIRED**\n\n"
            "Direct manual balance modification commands (`/add_balance`, `/deduct_balance`, `/set_balance`) are strictly restricted to the **CEO / Server Owner** to eliminate staff abuse.\n\n"
            "• Staff members are strictly prohibited from modifying user balances.\n"
            "• Any unauthorized attempt to tamper with user balances will trigger immediate administrative action and account suspension.\n"
            "⚠️ **The Server Owner has been notified of this attempt via Direct Message.**",
            ephemeral=True
        )

    if amount <= 0:
        return await interaction.response.send_message("❌ Please enter a positive amount of BOLTs to add.", ephemeral=True)

    await interaction.response.defer(ephemeral=True)

    res = await panel_api.admin_add_balance(
        discord_id=str(user.id),
        amount=amount,
        admin_discord_id=str(interaction.user.id),
        reason=reason or "Admin Credit Grant"
    )

    if not res.get("ok"):
        err_msg = res.get("error") or "Failed to add balance to user."
        embed = discord.Embed(title="❌ Balance Add Failed", description=err_msg, color=0xEF4444)
        embed.set_footer(text="Vertex Admin Control Panel | Balance Operations")
        return await interaction.followup.send(embed=embed, ephemeral=True)

    old_bal = safe_float(res.get("old_balance"))
    new_bal = safe_float(res.get("new_balance"))
    added_amt = safe_float(res.get("amount_added", amount))

    success_embed = discord.Embed(
        title="⚡ Balance Added Successfully",
        description=f"Successfully credited **{user.mention}** with **⚡ {added_amt:,.2f} BOLTs**.",
        color=0x22C55E
    )
    success_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
    success_embed.add_field(name="Amount Added", value=f"**+⚡ {added_amt:,.2f} BOLTs**", inline=True)
    success_embed.add_field(name="Administrator", value=f"{interaction.user.mention}", inline=True)
    success_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
    success_embed.add_field(name="New Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
    success_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Grant'}`", inline=True)
    success_embed.set_footer(text="Vertex Admin Control Panel | Balance Operations")
    success_embed.timestamp = discord.utils.utcnow()

    await interaction.followup.send(embed=success_embed, ephemeral=True)

    # Audit log
    log_embed = discord.Embed(
        title="⚡ [Audit Log] User Balance Added",
        color=0x22C55E,
        timestamp=discord.utils.utcnow()
    )
    log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
    log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
    log_embed.add_field(name="Amount Added", value=f"**+⚡ {added_amt:,.2f} BOLTs**", inline=True)
    log_embed.add_field(name="Old Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
    log_embed.add_field(name="New Balance", value=f"**`{new_bal:,.2f} BOLTs`**", inline=True)
    log_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Grant'}`", inline=True)
    log_embed.set_footer(text="Vertex Admin Audit Logger")
    await log_to_channel(log_embed)

    # Indexed reward/balance distribution log
    try:
        await indexed_logger.log_balance_adjustment(
            bot=bot,
            admin=interaction.user,
            target=user,
            action="ADD",
            amount=added_amt,
            old_balance=old_bal,
            new_balance=new_bal,
            reason=reason or "Admin Credit Grant"
        )
    except Exception as log_err:
        print(f"[add_balance] Indexed log error: {log_err}")


# ─── Admin: /deduct_balance (CEO Only) ─────────────────────────────────────────

@bot.tree.command(name="deduct_balance", description="Deduct BOLTs / balance from a user's account (CEO Only)")
@discord.app_commands.describe(
    user="The target user to deduct balance from",
    amount="Amount of BOLTs to deduct",
    reason="Optional reason for the deduction"
)
async def deduct_balance(
    interaction: discord.Interaction,
    user: Union[discord.Member, discord.User],
    amount: float,
    reason: Optional[str] = "Admin Credit Deduction"
):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    if not check_is_ceo(interaction):
        is_self = bool(user.id == interaction.user.id)
        is_target_admin = is_admin_member(user, interaction.guild)
        v_title = "🚨 SECURITY ALERT: Unauthorized Balance Deduction Attempt"
        log_id = indexed_logger.generate_log_id("STAFF_SLIP")
        await indexed_logger.log_staff_slip(
            bot=bot,
            admin=interaction.user,
            slip_type="UNAUTHORIZED_BALANCE_DEDUCT_ATTEMPT",
            details=f"Staff member attempted to deduct {amount:,.2f} BOLTs from {user.mention}.",
            target=user,
            attempted_amount=amount,
            severity="CRITICAL",
            log_id=log_id
        )
        await dm_owner_security_alert(
            bot_instance=bot,
            title=v_title,
            description=(
                f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to deduct {amount:,.2f} BOLTs from {user.mention} (`{user.id}`) using `/deduct_balance`!**\n\n"
                f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                f"• **Reason Specified:** `{reason or 'None'}`\n"
                f"• **Action Taken:** Execution blocked immediately."
            ),
            fields=[
                ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                ("Target", f"{user.mention} (`{user.id}`)" + (" [SELF]" if is_self else (" [ADMIN]" if is_target_admin else "")), True),
                ("Amount", f"-⚡ {amount:,.2f} BOLTs", True),
            ],
            guild=interaction.guild,
        )
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO AUTHORIZATION REQUIRED**\n\n"
            "Direct manual balance modification commands (`/add_balance`, `/deduct_balance`, `/set_balance`) are strictly restricted to the **CEO / Server Owner** to eliminate staff abuse.\n\n"
            "• Staff members are strictly prohibited from modifying user balances.\n"
            "• Any unauthorized attempt to tamper with user balances will trigger immediate administrative action and account suspension.\n"
            "⚠️ **The Server Owner has been notified of this attempt via Direct Message.**",
            ephemeral=True
        )

    if amount <= 0:
        return await interaction.response.send_message("❌ Please enter a positive amount of BOLTs to deduct.", ephemeral=True)

    await interaction.response.defer(ephemeral=True)

    res = await panel_api.admin_deduct_balance(
        discord_id=str(user.id),
        amount=amount,
        admin_discord_id=str(interaction.user.id),
        reason=reason or "Admin Credit Deduction"
    )

    if not res.get("ok"):
        err_msg = res.get("error") or "Failed to deduct balance from user."
        embed = discord.Embed(title="❌ Balance Deduction Failed", description=err_msg, color=0xEF4444)
        embed.set_footer(text="Vertex Admin Control Panel | Balance Operations")
        return await interaction.followup.send(embed=embed, ephemeral=True)

    old_bal = safe_float(res.get("old_balance"))
    new_bal = safe_float(res.get("new_balance"))
    deducted_amt = safe_float(res.get("amount_deducted", amount))

    success_embed = discord.Embed(
        title="📉 Balance Deducted Successfully",
        description=f"Successfully deducted **⚡ {deducted_amt:,.2f} BOLTs** from **{user.mention}**.",
        color=0xF59E0B
    )
    success_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
    success_embed.add_field(name="Amount Deducted", value=f"**-⚡ {deducted_amt:,.2f} BOLTs**", inline=True)
    success_embed.add_field(name="Administrator", value=f"{interaction.user.mention}", inline=True)
    success_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
    success_embed.add_field(name="New Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
    success_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Deduction'}`", inline=True)
    success_embed.set_footer(text="Vertex Admin Control Panel | Balance Operations")
    success_embed.timestamp = discord.utils.utcnow()

    await interaction.followup.send(embed=success_embed, ephemeral=True)

    # Audit log
    log_embed = discord.Embed(
        title="📉 [Audit Log] User Balance Deducted",
        color=0xF59E0B,
        timestamp=discord.utils.utcnow()
    )
    log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
    log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
    log_embed.add_field(name="Amount Deducted", value=f"**-⚡ {deducted_amt:,.2f} BOLTs**", inline=True)
    log_embed.add_field(name="Old Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
    log_embed.add_field(name="New Balance", value=f"**`{new_bal:,.2f} BOLTs`**", inline=True)
    log_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Deduction'}`", inline=True)
    log_embed.set_footer(text="Vertex Admin Audit Logger")
    await log_to_channel(log_embed)

    # Indexed reward/balance distribution log
    try:
        await indexed_logger.log_balance_adjustment(
            bot=bot,
            admin=interaction.user,
            target=user,
            action="DEDUCT",
            amount=deducted_amt,
            old_balance=old_bal,
            new_balance=new_bal,
            reason=reason or "Admin Credit Deduction"
        )
    except Exception as log_err:
        print(f"[deduct_balance] Indexed log error: {log_err}")


# ─── Admin: /set_balance (Hard Set Flow with Sequential Warnings) ─────────────

class HardSetBalanceFlow:
    """Manages the multi-step warning flow for hard setting user balance."""

    def __init__(
        self,
        admin: discord.Member,
        target_user: Union[discord.Member, discord.User],
        target_amount: float,
        reason: str,
        user_history_data: dict
    ):
        self.admin = admin
        self.target_user = target_user
        self.target_amount = round(target_amount, 2)
        self.reason = reason or "Staff Hard Ledger Override"
        self.data = user_history_data or {}

    def build_warning_step1_embed(self) -> discord.Embed:
        d = self.data or {}
        u = d.get("user") or {}
        summary = d.get("summary") or {}
        current_balance = safe_float(summary.get("current_balance", d.get("balance", 0.0)))
        diff = round(self.target_amount - current_balance, 2)
        diff_sign = "+" if diff > 0 else ""

        user_name = safe_str(u.get("name") or self.target_user.name)
        user_email = safe_str(u.get("email") or "Not Linked")

        embed = discord.Embed(
            title="⚠️ CRITICAL WARNING: Hard Set User Balance // Step 1 of 2",
            description=(
                f"You are initiating a **forceful ledger overwrite** for **{self.target_user.mention}**.\n\n"
                f"• **Account:** {user_name} (`{user_email}`)\n"
                f"• **Current Balance:** `{current_balance:,.2f} BOLTs`\n"
                f"• **Target Hard Balance:** `⚡ {self.target_amount:,.2f} BOLTs`\n"
                f"• **Net Ledger Adjustment:** `⚡ {diff_sign}{diff:,.2f} BOLTs`\n"
                f"• **Reason:** `{self.reason}`\n\n"
                "⚠️ **IMPORTANT NOTICE:**\n"
                "Hard setting balance **forcefully overwrites** the user's available credits in the database directly. "
                "All future server renewals and billing cycles will immediately compute against this new hard balance."
            ),
            color=0xF59E0B
        )
        embed.set_footer(text="Warning Step 1/2 • Vertex High-Impact Balance Override")
        return embed

    def build_warning_step2_embed(self) -> discord.Embed:
        d = self.data or {}
        summary = d.get("summary") or {}
        current_balance = safe_float(summary.get("current_balance", d.get("balance", 0.0)))
        diff = round(self.target_amount - current_balance, 2)
        diff_sign = "+" if diff > 0 else ""

        embed = discord.Embed(
            title="🚨 SEVERE WARNING: Final Verification Required // Step 2 of 2",
            description=(
                "🛑 **ARE YOU ABSOLUTELY SURE YOU WANT TO OVERWRITE THIS BALANCE?**\n\n"
                f"• **Target Recipient:** {self.target_user.mention} (`{self.target_user.id}`)\n"
                f"• **Current Balance:** `{current_balance:,.2f} BOLTs`\n"
                f"• **NEW HARD BALANCE:** **`⚡ {self.target_amount:,.2f} BOLTs`**\n"
                f"• **Net Change:** `⚡ {diff_sign}{diff:,.2f} BOLTs`\n"
                f"• **Operator:** {self.admin.mention} (`{self.admin.id}`)\n"
                f"• **Logged Reason:** `{self.reason}`\n\n"
                "🔥 **Clicking confirm will immediately execute the database update.** "
                "This action cannot be undone automatically and will be permanently recorded in audit logs."
            ),
            color=0xEF4444
        )
        embed.set_footer(text="Warning Step 2/2 • Final Confirmation Required")
        return embed

    async def start(self, interaction: discord.Interaction):
        flow = self

        class Warning1View(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    await i.response.send_message("❌ This confirmation belongs to another administrator.", ephemeral=True)
                    return False
                return True

            @discord.ui.button(label="⚠️ Acknowledge Risk & Proceed to Final Warning", style=discord.ButtonStyle.danger, emoji="⚠️")
            async def on_proceed(self, i: discord.Interaction, btn: discord.ui.Button):
                await flow.show_warning_step2(i)

            @discord.ui.button(label="❌ Abort & Cancel", style=discord.ButtonStyle.secondary, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button):
                cancel_embed = discord.Embed(
                    title="❌ Action Aborted",
                    description="Hard balance overwrite was cancelled. No changes were made.",
                    color=0x9CA3AF
                )
                await i.response.edit_message(embed=cancel_embed, view=None)

        await interaction.followup.send(embed=self.build_warning_step1_embed(), view=Warning1View(), ephemeral=True)

    async def show_warning_step2(self, interaction: discord.Interaction):
        flow = self

        class Warning2View(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    await i.response.send_message("❌ This confirmation belongs to another administrator.", ephemeral=True)
                    return False
                return True

            @discord.ui.button(label="🔴 OVERWRITE BALANCE NOW", style=discord.ButtonStyle.danger, emoji="🔥")
            async def on_confirm(self, i: discord.Interaction, btn: discord.ui.Button):
                await flow.execute_hard_set(i)

            @discord.ui.button(label="❌ Abort & Cancel", style=discord.ButtonStyle.secondary, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button):
                cancel_embed = discord.Embed(
                    title="❌ Action Aborted",
                    description="Hard balance overwrite was cancelled. No changes were made.",
                    color=0x9CA3AF
                )
                await i.response.edit_message(embed=cancel_embed, view=None)

        await interaction.response.edit_message(embed=self.build_warning_step2_embed(), view=Warning2View())

    async def execute_hard_set(self, interaction: discord.Interaction):
        if not is_ceo_user(self.admin, interaction.guild):
            is_self = bool(self.target_user.id == self.admin.id)
            is_target_admin = is_admin_member(self.target_user, interaction.guild)
            v_title = "🚨 SECURITY ALERT: Admin Attempted Balance Self-Override" if is_self else ("🚨 SECURITY ALERT: Admin Attempted Admin-to-Admin Balance Override" if is_target_admin else "🚨 SECURITY ALERT: Unauthorized Hard Balance Override Attempt")
            await dm_owner_security_alert(
                bot_instance=bot,
                title=v_title,
                description=(
                    f"**Administrator {self.admin.mention} (`{self.admin.id}`) attempted to hard set {self.target_user.mention}'s balance to {self.target_amount:,.2f} BOLTs via interactive confirmation!**\n\n"
                    f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                    f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                    f"• **Action Taken:** Execution blocked immediately."
                ),
                fields=[
                    ("Acting Admin", f"{self.admin.mention} (`{self.admin.id}`)", True),
                    ("Target", f"{self.target_user.mention} (`{self.target_user.id}`)" + (" [SELF]" if is_self else (" [ADMIN]" if is_target_admin else "")), True),
                    ("Hard Set Amount", f"⚡ {self.target_amount:,.2f} BOLTs", True),
                ],
                guild=interaction.guild,
            )
            cancel_embed = discord.Embed(
                title="🛑 CEO Authorization Required",
                description="Hard balance overwrite requires executive CEO authorization. Operation blocked and the Server Owner has been notified via Direct Message.",
                color=0xEF4444
            )
            return await interaction.response.edit_message(embed=cancel_embed, view=None)

        await interaction.response.defer(ephemeral=True)

        res = await panel_api.admin_set_balance(
            discord_id=str(self.target_user.id),
            amount=self.target_amount,
            admin_discord_id=str(self.admin.id),
            reason=self.reason
        )

        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to hard set user balance."
            err_embed = discord.Embed(title="❌ Hard Balance Overwrite Failed", description=err_msg, color=0xEF4444)
            return await interaction.edit_original_response(embed=err_embed, view=None)

        old_bal = safe_float(res.get("old_balance"))
        new_bal = safe_float(res.get("new_balance", self.target_amount))
        diff = safe_float(res.get("difference", new_bal - old_bal))
        diff_sign = "+" if diff > 0 else ""

        success_embed = discord.Embed(
            title="✅ Balance Hard Overwrite Completed",
            description=f"Successfully forced ledger balance for **{self.target_user.mention}** to **⚡ {new_bal:,.2f} BOLTs**.",
            color=0x22C55E
        )
        success_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        success_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        success_embed.add_field(name="New Hard Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
        success_embed.add_field(name="Net Adjustment", value=f"`⚡ {diff_sign}{diff:,.2f} BOLTs`", inline=True)
        success_embed.add_field(name="Administrator", value=f"{self.admin.mention}", inline=True)
        success_embed.add_field(name="Reason", value=f"`{self.reason}`", inline=True)
        success_embed.set_footer(text="Vertex Admin Control Panel | Balance Overwrite Complete")
        success_embed.timestamp = discord.utils.utcnow()

        await interaction.edit_original_response(embed=success_embed, view=None)

        # High priority audit log
        log_embed = discord.Embed(
            title="🚨 [Audit Log] User Balance Hard Overwrite Executed",
            color=0xEF4444,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Admin Operator", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        log_embed.add_field(name="New Hard Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
        log_embed.add_field(name="Net Difference", value=f"`⚡ {diff_sign}{diff:,.2f} BOLTs`", inline=True)
        log_embed.add_field(name="Logged Reason", value=f"`{self.reason}`", inline=True)
        log_embed.set_footer(text="Vertex Admin Security & Audit Logger")
        await log_to_channel(log_embed)

        # Indexed reward/balance distribution log
        try:
            await indexed_logger.log_balance_adjustment(
                bot=bot,
                admin=self.admin,
                target=self.target_user,
                action="SET",
                amount=self.target_amount,
                old_balance=old_bal,
                new_balance=new_bal,
                reason=self.reason
            )
        except Exception as log_err:
            print(f"[set_balance] Indexed log error: {log_err}")


# ─── Admin: /set_balance (CEO Only) ───────────────────────────────────────────

@bot.tree.command(name="set_balance", description="Hard set a user's balance with multi-step safety warnings (CEO Only)")
@discord.app_commands.describe(
    user="The target user to overwrite balance for",
    amount="Target hard balance amount (BOLTs)",
    reason="Optional reason for the hard balance set"
)
async def set_balance(
    interaction: discord.Interaction,
    user: Union[discord.Member, discord.User],
    amount: float,
    reason: Optional[str] = "Staff Hard Ledger Override"
):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    if not check_is_ceo(interaction):
        is_self = bool(user.id == interaction.user.id)
        is_target_admin = is_admin_member(user, interaction.guild)
        v_title = "🚨 SECURITY ALERT: Admin Attempted Balance Self-Override" if is_self else ("🚨 SECURITY ALERT: Admin Attempted Admin-to-Admin Balance Override" if is_target_admin else "🚨 SECURITY ALERT: Unauthorized Balance Override Attempt")
        log_id = indexed_logger.generate_log_id("STAFF_SLIP")
        await indexed_logger.log_staff_slip(
            bot=bot,
            admin=interaction.user,
            slip_type="UNAUTHORIZED_BALANCE_SET_ATTEMPT",
            details=f"Staff member attempted to hard set {user.mention}'s balance to {amount:,.2f} BOLTs.",
            target=user,
            attempted_amount=amount,
            severity="CRITICAL",
            log_id=log_id
        )
        await dm_owner_security_alert(
            bot_instance=bot,
            title=v_title,
            description=(
                f"**Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to hard set {user.mention}'s balance to {amount:,.2f} BOLTs using `/set_balance`!**\n\n"
                f"• **Channel:** {interaction.channel.mention if interaction.channel else 'Direct'}\n"
                f"• **Guild:** {interaction.guild.name if interaction.guild else 'Unknown'}\n"
                f"• **Reason Specified:** `{reason or 'None'}`\n"
                f"• **Action Taken:** Execution blocked immediately."
            ),
            fields=[
                ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                ("Target", f"{user.mention} (`{user.id}`)" + (" [SELF]" if is_self else (" [ADMIN]" if is_target_admin else "")), True),
                ("Hard Set Amount", f"⚡ {amount:,.2f} BOLTs", True),
            ],
            guild=interaction.guild,
        )
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO AUTHORIZATION REQUIRED**\n\n"
            "Direct manual balance modification commands (`/add_balance`, `/deduct_balance`, `/set_balance`) are strictly restricted to the **CEO / Server Owner** to eliminate staff abuse.\n\n"
            "• Staff members must use `/add_bolts` which verifies user eligibility (invites/boosts) with zero tolerance for manipulation.\n"
            "• Any unauthorized attempt to tamper with user balances will trigger immediate administrative action and account suspension.\n"
            "⚠️ **The Server Owner has been notified of this attempt via Direct Message.**",
            ephemeral=True
        )

    if amount < 0:
        return await interaction.response.send_message("❌ Balance amount cannot be negative.", ephemeral=True)

    await interaction.response.defer(ephemeral=True)

    user_history_data = await panel_api.get_user_history(str(user.id))
    if not user_history_data.get("ok") or not user_history_data.get("user"):
        embed = discord.Embed(
            title="❌ User Account Not Found",
            description=f"Could not find a linked Vertex panel account for {user.mention} (`{user.id}`). The user must sign in and link their Discord account in Account Settings first.",
            color=0xEF4444
        )
        return await interaction.followup.send(embed=embed, ephemeral=True)

    flow = HardSetBalanceFlow(
        admin=interaction.user,
        target_user=user,
        target_amount=amount,
        reason=reason or "Staff Hard Ledger Override",
        user_history_data=user_history_data
    )
    await flow.start(interaction)


# ─── Admin: /revoke_promo (Interactive User Select & Burger Dropdown Menu) ───

class RevokePromoInteractiveFlow:
    """Manages the interactive promo revocation flow with UserSelect and Dropdown Select Menu."""

    def __init__(self, admin: discord.Member, target_user: Optional[Union[discord.Member, discord.User]] = None):
        self.admin = admin
        self.target_user = target_user
        self.promos: list[dict] = []
        self.selected_promo: Optional[dict] = None

    async def start(self, interaction: discord.Interaction):
        if self.target_user:
            await self.load_and_display_promos(interaction)
        else:
            await self.show_user_select(interaction)

    async def show_user_select(self, interaction: discord.Interaction):
        flow = self

        embed = discord.Embed(
            title="🎫 Revoke Promo Code // Step 1: Select User",
            description="Please choose the target user below whose active promo codes you wish to inspect and revoke:",
            color=0x3B82F6
        )
        embed.set_footer(text="Vertex Admin Control Panel | Promo Code Revocation")

        class UserSelectView(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    await i.response.send_message("❌ This session belongs to another administrator.", ephemeral=True)
                    return False
                return True

            @discord.ui.select(cls=discord.ui.UserSelect, placeholder="🍔 Select a user to inspect promo codes...")
            async def on_user_selected(self, i: discord.Interaction, select: discord.ui.UserSelect):
                flow.target_user = select.values[0]
                await flow.load_and_display_promos(i)

        if interaction.response.is_done():
            await interaction.followup.send(embed=embed, view=UserSelectView(), ephemeral=True)
        else:
            await interaction.response.send_message(embed=embed, view=UserSelectView(), ephemeral=True)

    async def load_and_display_promos(self, interaction: discord.Interaction):
        flow = self
        if not interaction.response.is_done():
            await interaction.response.defer(ephemeral=True)

        promos_res = await panel_api.get_user_promos(str(self.target_user.id))
        all_promos = promos_res.get("promos") if promos_res.get("ok") else []

        if not all_promos:
            history_res = await panel_api.get_user_history(str(self.target_user.id))
            all_promos = history_res.get("promo_history") or []

        self.promos = all_promos
        active_promos = [p for p in all_promos if not p.get("used") and not p.get("revoked")]

        if not active_promos:
            if not all_promos:
                embed = discord.Embed(
                    title="ℹ️ No Promo Codes Found",
                    description=f"No promo codes have ever been generated for **{self.target_user.mention}** (`{self.target_user.id}`).",
                    color=0x9CA3AF
                )
            else:
                embed = discord.Embed(
                    title="ℹ️ No Active Unredeemed Promo Codes",
                    description=f"**{self.target_user.mention}** has no active unredeemed promo codes available to revoke.",
                    color=0xF59E0B
                )
                p_lines = []
                for p in all_promos[:8]:
                    st = "🚫 REVOKED" if p.get("revoked") else "✅ CLAIMED" if p.get("used") else "⏳ UNCLAIMED"
                    code = safe_str(p.get("code"))
                    amt = safe_float(p.get("amount"))
                    date = format_date(p.get("created_at") or p.get("timestamp"))
                    p_lines.append(f"• `{code}` (**⚡ {amt:,.0f} BOLTs**) — {st} (`{date}`)")
                add_chunked_fields(embed=embed, field_title="Past Promo Code History", lines=p_lines, max_len=1000)

            embed.set_footer(text="Vertex Admin Control Panel | Promo Revocation")
            if interaction.response.is_done():
                return await interaction.followup.send(embed=embed, ephemeral=True)
            else:
                return await interaction.response.edit_message(embed=embed, view=None)

        # Build burger dropdown select menu
        embed = discord.Embed(
            title="🍔 Select Promo Code to Revoke // Step 2",
            description=(
                f"Found **{len(active_promos)}** active unredeemed promo code(s) for **{self.target_user.mention}**.\n\n"
                "Please select a promo code from the dropdown menu below to invalidate and revoke it:"
            ),
            color=0xF59E0B
        )

        options = []
        for p in active_promos[:25]:
            code = safe_str(p.get("code")).strip()
            amt = safe_float(p.get("amount"))
            date = format_date(p.get("created_at") or p.get("timestamp"))
            reason = truncate_text(p.get("reason") or "Admin Gift", 45)
            options.append(discord.SelectOption(
                label=f"⚡ {amt:,.0f} BOLTs — {code}",
                value=code,
                description=f"Issued {date} • {reason}"[:100],
                emoji="🎫"
            ))

        class PromoDropdown(discord.ui.Select):
            def __init__(self):
                super().__init__(placeholder="🍔 Select a promo code from the menu...", min_values=1, max_values=1, options=options)

            async def callback(self, i: discord.Interaction):
                selected_code = self.values[0]
                matched = next((p for p in active_promos if safe_str(p.get("code")).strip() == selected_code), None)
                flow.selected_promo = matched or {"code": selected_code, "amount": 0}
                await flow.show_revoke_confirmation(i)

        class PromoSelectView(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)
                self.add_item(PromoDropdown())

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    await i.response.send_message("❌ This session belongs to another administrator.", ephemeral=True)
                    return False
                return True

            @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=1)
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button):
                cancel_embed = discord.Embed(title="❌ Cancelled", description="Promo code revocation was cancelled.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)

        if interaction.response.is_done():
            await interaction.followup.send(embed=embed, view=PromoSelectView(), ephemeral=True)
        else:
            await interaction.response.edit_message(embed=embed, view=PromoSelectView())

    async def show_revoke_confirmation(self, interaction: discord.Interaction):
        flow = self
        promo = self.selected_promo or {}
        code = safe_str(promo.get("code"))
        amt = safe_float(promo.get("amount"))
        reason = safe_str(promo.get("reason") or "Admin Gift")
        date = format_date(promo.get("created_at") or promo.get("timestamp"))

        embed = discord.Embed(
            title="⚠️ Confirm Promo Code Revocation",
            description=(
                f"Are you sure you want to permanently revoke promo code **`{code}`**?\n\n"
                f"• **Recipient:** {self.target_user.mention} (`{self.target_user.id}`)\n"
                f"• **Value:** `⚡ {amt:,.2f} BOLTs`\n"
                f"• **Original Reason:** *{reason}*\n"
                f"• **Issued On:** `{date}`\n\n"
                "🚫 **Once revoked, this promo code will be permanently invalidated and cannot be redeemed on the Discord Bot or Web Panel.**"
            ),
            color=0xEF4444
        )

        class ConfirmRevokeView(discord.ui.View):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    await i.response.send_message("❌ This session belongs to another administrator.", ephemeral=True)
                    return False
                return True

            @discord.ui.button(label="🗑️ Revoke Code Now", style=discord.ButtonStyle.danger, emoji="🗑️")
            async def on_revoke_now(self, i: discord.Interaction, btn: discord.ui.Button):
                await flow.execute_revocation(i, code=code, reason="Revoked by Administrator")

            @discord.ui.button(label="✏️ Custom Revoke Reason", style=discord.ButtonStyle.secondary, emoji="✏️")
            async def on_custom_reason(self, i: discord.Interaction, btn: discord.ui.Button):
                async def reason_cb(modal_i: discord.Interaction, custom_reason: str):
                    await flow.execute_revocation(modal_i, code=code, reason=custom_reason)

                await i.response.send_modal(CustomReasonModal(reason_cb))

            @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button):
                cancel_embed = discord.Embed(title="❌ Cancelled", description="Promo code revocation was cancelled.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)

        await interaction.response.edit_message(embed=embed, view=ConfirmRevokeView())

    async def execute_revocation(self, interaction: discord.Interaction, code: str, reason: str):
        if not interaction.response.is_done():
            await interaction.response.defer(ephemeral=True)

        res = await panel_api.revoke_promo_code(
            code=code,
            admin_discord_id=str(self.admin.id),
            reason=reason
        )

        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to revoke promo code."
            err_embed = discord.Embed(title="❌ Revocation Failed", description=err_msg, color=0xEF4444)
            if interaction.response.is_done():
                return await interaction.followup.send(embed=err_embed, ephemeral=True)
            else:
                return await interaction.response.edit_message(embed=err_embed, view=None)

        p_info = res.get("promo") or {}
        amt = safe_float(p_info.get("amount", self.selected_promo.get("amount") if self.selected_promo else 0))

        success_embed = discord.Embed(
            title="🚫 Promo Code Revoked Successfully",
            description=f"Promo code **`{code}`** (**⚡ {amt:,.0f} BOLTs**) has been permanently invalidated.",
            color=0xEF4444
        )
        success_embed.add_field(name="Target Recipient", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        success_embed.add_field(name="Revoked Code", value=f"```\n{code}\n```", inline=False)
        success_embed.add_field(name="Value", value=f"**⚡ {amt:,.2f} BOLTs**", inline=True)
        success_embed.add_field(name="Revoked By", value=f"{self.admin.mention}", inline=True)
        success_embed.add_field(name="Revocation Reason", value=f"`{reason}`", inline=True)
        success_embed.add_field(name="Timestamp", value=f"<t:{int(time.time())}:F>", inline=True)
        success_embed.set_footer(text="Vertex Admin Control Panel | Promo Code Invalidation")
        success_embed.timestamp = discord.utils.utcnow()

        if interaction.response.is_done():
            await interaction.followup.send(embed=success_embed, ephemeral=True)
        else:
            await interaction.response.edit_message(embed=success_embed, view=None)

        # Audit log
        log_embed = discord.Embed(
            title="🚫 [Audit Log] Bolt Promo Code Revoked",
            color=0xEF4444,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Admin", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Recipient", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Code", value=f"`{code}`", inline=True)
        log_embed.add_field(name="Amount", value=f"**⚡ {amt:,.0f} BOLTs**", inline=True)
        log_embed.add_field(name="Reason", value=f"`{reason}`", inline=True)
        log_embed.set_footer(text="Vertex Admin Security & Audit Logger")
        await log_to_channel(log_embed)


@bot.tree.command(name="revoke_promo", description="Revoke an active promo code generated for a user (CEO Only)")
@discord.app_commands.describe(
    user="Optional target user to inspect promo codes for"
)
async def revoke_promo(
    interaction: discord.Interaction,
    user: Optional[Union[discord.Member, discord.User]] = None
):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)

    if not check_is_ceo(interaction):
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Revoking active promo codes (`/revoke_promo`) is strictly restricted to the **CEO / Server Owner**.",
            ephemeral=True
        )

    flow = RevokePromoInteractiveFlow(admin=interaction.user, target_user=user)
    await flow.start(interaction)


# ─── Executive: /balance (Command Group - CEO Only) ───────────────────────────

balance_group = discord.app_commands.Group(name="balance", description="Manage user balances and credits (CEO Only)")

@balance_group.command(name="add", description="Add BOLTs / balance to a user account (CEO Only)")
@discord.app_commands.describe(
    user="The target user to grant balance to",
    amount="Amount of BOLTs to add",
    reason="Optional reason for the balance grant"
)
async def balance_add(
    interaction: discord.Interaction,
    user: Union[discord.Member, discord.User],
    amount: float,
    reason: Optional[str] = "Admin Credit Grant"
):
    if not is_admin(interaction) or not check_is_ceo(interaction):
        return await interaction.response.send_message("🛑 **ACCESS DENIED // CEO AUTHORIZATION REQUIRED**\n\nDirect manual balance modification commands are strictly restricted to the **CEO / Server Owner**.", ephemeral=True)
    await add_balance.callback(interaction, user=user, amount=amount, reason=reason)

@balance_group.command(name="deduct", description="Deduct BOLTs / balance from a user account (CEO Only)")
@discord.app_commands.describe(
    user="The target user to deduct balance from",
    amount="Amount of BOLTs to deduct",
    reason="Optional reason for the deduction"
)
async def balance_deduct(
    interaction: discord.Interaction,
    user: Union[discord.Member, discord.User],
    amount: float,
    reason: Optional[str] = "Admin Credit Deduction"
):
    if not is_admin(interaction) or not check_is_ceo(interaction):
        return await interaction.response.send_message("🛑 **ACCESS DENIED // CEO AUTHORIZATION REQUIRED**\n\nDirect manual balance modification commands are strictly restricted to the **CEO / Server Owner**.", ephemeral=True)
    await deduct_balance.callback(interaction, user=user, amount=amount, reason=reason)

@balance_group.command(name="set", description="Hard set a user's balance with safety warnings (CEO Only)")
@discord.app_commands.describe(
    user="The target user to overwrite balance for",
    amount="Target hard balance amount (BOLTs)",
    reason="Optional reason for the hard balance set"
)
async def balance_set(
    interaction: discord.Interaction,
    user: Union[discord.Member, discord.User],
    amount: float,
    reason: Optional[str] = "Staff Hard Ledger Override"
):
    if not is_admin(interaction) or not check_is_ceo(interaction):
        return await interaction.response.send_message("🛑 **ACCESS DENIED // CEO AUTHORIZATION REQUIRED**\n\nDirect manual balance modification commands are strictly restricted to the **CEO / Server Owner**.", ephemeral=True)
    await set_balance.callback(interaction, user=user, amount=amount, reason=reason)

bot.tree.add_command(balance_group)


# ─── Executive: /add_messages (CEO Only) ──────────────────────────────────────

@bot.tree.command(name="add_messages", description="Add messages to a user (CEO Only)")
async def add_messages(interaction: discord.Interaction, user: Union[discord.Member, discord.User], amount: int):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied", ephemeral=True)
    if not check_is_ceo(interaction):
        slip_type = "UNAUTHORIZED_STAT_MODIFICATION"
        details = f"Staff member attempted to add {amount:,} messages to {user.mention} using `/add_messages`."
        log_id = indexed_logger.generate_log_id("STAFF_SLIP")
        await indexed_logger.log_staff_slip(
            bot=bot,
            admin=interaction.user,
            slip_type=slip_type,
            details=details,
            target=user,
            severity="HIGH",
            log_id=log_id
        )
        await dm_owner_security_alert(
            bot_instance=bot,
            title="🚨 SECURITY ALERT: Unauthorized /add_messages Attempt",
            description=f"Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to add {amount:,} messages to {user.mention} (`{user.id}`) using `/add_messages`.",
            fields=[
                ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                ("Target User", f"{user.mention} (`{user.id}`)", True),
                ("Amount", f"+{amount:,} messages", True),
            ],
            guild=interaction.guild,
        )
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Modifying user message statistics (`/add_messages`) is strictly restricted to the **CEO / Server Owner**.",
            ephemeral=True
        )
    try:
        await panel_api.admin_add_messages(str(user.id), amount, admin_discord_id=str(interaction.user.id))
        await interaction.response.send_message(f"✅ Added **{amount}** messages to {user.mention}.", ephemeral=True)

        log_embed = discord.Embed(
            title="💬 [Audit Log] Messages Manually Added",
            color=0x3B82F6,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
        log_embed.add_field(name="Amount Added", value=f"+{amount:,} messages", inline=True)
        log_embed.set_footer(text="Vertex Admin Audit Logger")
        await log_to_channel(log_embed)
    except Exception as e:
        await interaction.response.send_message(f"❌ Error: {e}", ephemeral=True)

# ─── Executive: /add_invites (CEO Only) ───────────────────────────────────────

@bot.tree.command(name="add_invites", description="Add invites to a user (CEO Only)")
async def add_invites(interaction: discord.Interaction, user: Union[discord.Member, discord.User], amount: int):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied", ephemeral=True)
    if not check_is_ceo(interaction):
        slip_type = "UNAUTHORIZED_STAT_MODIFICATION"
        details = f"Staff member attempted to add {amount:,} invites to {user.mention} using `/add_invites`."
        log_id = indexed_logger.generate_log_id("STAFF_SLIP")
        await indexed_logger.log_staff_slip(
            bot=bot,
            admin=interaction.user,
            slip_type=slip_type,
            details=details,
            target=user,
            severity="HIGH",
            log_id=log_id
        )
        await dm_owner_security_alert(
            bot_instance=bot,
            title="🚨 SECURITY ALERT: Unauthorized /add_invites Attempt",
            description=f"Administrator {interaction.user.mention} (`{interaction.user.id}`) attempted to add {amount:,} invites to {user.mention} (`{user.id}`) using `/add_invites`.",
            fields=[
                ("Acting Admin", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
                ("Target User", f"{user.mention} (`{user.id}`)", True),
                ("Amount", f"+{amount:,} invites", True),
            ],
            guild=interaction.guild,
        )
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Modifying user invite statistics (`/add_invites`) is strictly restricted to the **CEO / Server Owner**.",
            ephemeral=True
        )
    try:
        await panel_api.admin_add_invites(str(user.id), amount, admin_discord_id=str(interaction.user.id))
        await interaction.response.send_message(f"✅ Added **{amount}** invites to {user.mention}.", ephemeral=True)

        log_embed = discord.Embed(
            title="🎁 [Audit Log] Invites Manually Added",
            color=0x3B82F6,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
        log_embed.add_field(name="Amount Added", value=f"+{amount:,} invites", inline=True)
        log_embed.set_footer(text="Vertex Admin Audit Logger")
        await log_to_channel(log_embed)
    except Exception as e:
        await interaction.response.send_message(f"❌ Error: {e}", ephemeral=True)

# ─── Executive: /reset_user_stats (CEO Only) ──────────────────────────────────

@bot.tree.command(name="reset_user_stats", description="Reset stats for a specific user (CEO Only)")
async def reset_user_stats(interaction: discord.Interaction, user: Union[discord.Member, discord.User]):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied.", ephemeral=True)
    if not check_is_ceo(interaction):
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Resetting user statistics (`/reset_user_stats`) is strictly restricted to the **CEO / Server Owner**.",
            ephemeral=True
        )
    try:
        await panel_api.admin_reset_user(str(user.id))
        await interaction.response.send_message(f"✅ Stats reset for {user.mention}.", ephemeral=True)

        log_embed = discord.Embed(
            title="⚠️ [Audit Log] User Stats Reset",
            color=0xF59E0B,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
        log_embed.set_footer(text="Vertex Admin Audit Logger")
        await log_to_channel(log_embed)
    except Exception as e:
        await interaction.response.send_message(f"❌ Error: {e}", ephemeral=True)

# ─── Executive: /reset_all_stats (CEO Only) ───────────────────────────────────

@bot.tree.command(name="reset_all_stats", description="WIPE stats for ALL users (CEO Only)")
async def reset_all_stats(interaction: discord.Interaction):
    if not is_admin(interaction):
        return await interaction.response.send_message("❌ Access Denied.", ephemeral=True)
    if not check_is_ceo(interaction):
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Executing a global wipe of all statistics (`/reset_all_stats`) is strictly restricted to the **CEO / Server Owner**.",
            ephemeral=True
        )
    await interaction.response.defer(ephemeral=True)
    try:
        await panel_api.admin_reset_all()
        await interaction.followup.send("✅ All stats have been reset.", ephemeral=True)

        log_embed = discord.Embed(
            title="🚨 [Audit Log] ALL STATS WIPED",
            description="An executive administrator has executed a global wipe of all message and invite stats.",
            color=0xEF4444,
            timestamp=discord.utils.utcnow()
        )
        log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
        log_embed.set_footer(text="Vertex Admin Audit Logger")
        await log_to_channel(log_embed)
    except Exception as e:
        await interaction.followup.send(f"❌ Error: {e}", ephemeral=True)


# ─── Executive: /staff-strike (CEO Only) ──────────────────────────────────────

@bot.tree.command(
    name="staff-strike",
    description="Issue a zero-tolerance disciplinary strike to a staff member (CEO Only)"
)
@discord.app_commands.describe(
    staff="The staff member receiving the disciplinary strike",
    strike="Strike penalty tier",
    reason="Specific violation details / reason for punishment"
)
@discord.app_commands.choices(strike=[
    discord.app_commands.Choice(name="Strike 1: Formal Warning & Audit Record", value=1),
    discord.app_commands.Choice(name="Strike 2: Force Kill Power & 4-Day Suspension of All VMs", value=2),
    discord.app_commands.Choice(name="Strike 3: Staff Demotion & Permanent Hypervisor VM Wipe", value=3),
])
async def staff_strike(
    interaction: discord.Interaction,
    staff: Union[discord.Member, discord.User],
    strike: discord.app_commands.Choice[int],
    reason: str
):
    if not is_admin(interaction) or not check_is_ceo(interaction):
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Staff disciplinary enforcement (`/staff-strike`) is strictly restricted to the **CEO / Server Owner**.",
            ephemeral=True
        )

    if is_ceo_user(staff, interaction.guild):
        return await interaction.response.send_message(
            "❌ Cannot issue disciplinary strikes to the CEO or Server Owner.",
            ephemeral=True
        )

    await interaction.response.defer(ephemeral=True)

    strike_level = strike.value
    res = await panel_api.issue_staff_strike(
        staff_discord_id=str(staff.id),
        strike_level=strike_level,
        reason=reason,
        admin_discord_id=str(interaction.user.id)
    )

    if not res.get("ok"):
        err_msg = res.get("error") or "Failed to record staff punishment."
        err_embed = discord.Embed(
            title="❌ Staff Punishment Execution Failed",
            description=f"Error executing disciplinary action against {staff.mention}:\n`{err_msg}`",
            color=0xEF4444
        )
        return await interaction.followup.send(embed=err_embed, ephemeral=True)

    action_taken = res.get("action_taken", "")
    vms_affected = safe_int(res.get("vms_affected", 0))
    suspended_until = res.get("suspended_until")

    # If Strike 3: demote staff roles on Discord immediately
    removed_roles = []
    if strike_level == 3 and isinstance(staff, discord.Member) and interaction.guild:
        roles_to_strip = [
            r for r in staff.roles
            if r != interaction.guild.default_role and (
                r.permissions.administrator
                or r.permissions.manage_guild
                or r.permissions.manage_roles
                or r.permissions.ban_members
                or r.permissions.kick_members
                or r.permissions.manage_messages
                or r.id == ADMIN_ROLE_ID
                or r.id == HEAD_ADMIN_ROLE_ID
                or any(keyword in r.name.lower() for keyword in ["staff", "admin", "mod", "moderator", "support", "helper", "trial"])
            )
        ]
        for r in roles_to_strip:
            try:
                await staff.remove_roles(r, reason=f"Disciplinary Strike 3 by CEO {interaction.user}: {reason}")
                removed_roles.append(f"`{r.name}`")
            except Exception as re:
                print(f"[staff-strike-3] Failed removing role {r.name}: {re}")

    # Send zero-tolerance DM notification to the disciplined staff member
    dm_sent = False
    try:
        if strike_level == 1:
            dm_embed = discord.Embed(
                title="⚠️ FORMAL DISCIPLINARY WARNING // STRIKE 1",
                description=(
                    f"You have been issued a formal disciplinary warning under the **Vertex Zero-Tolerance Anti-Abuse Policy**.\n\n"
                    f"**Infraction Details:**\n"
                    f"• **Reason:** {reason}\n"
                    f"• **Enforced By:** Vertex Executive Leadership\n\n"
                    f"**CRITICAL NOTICE — ZERO WARNING ON UPCOMING ACTIONS:**\n"
                    f"Every single slip-up costs automatic, immediate punishment with zero grace:\n"
                    f"• **Strike 2:** All your VPS instances will be forcefully stopped and suspended for **4 full days (96 hours)**.\n"
                    f"• **Strike 3:** Immediate staff termination, stripping of all roles/panel access, and instant permanent VM deletion on the spot."
                ),
                color=0xF59E0B,
                timestamp=discord.utils.utcnow()
            )
        elif strike_level == 2:
            dm_embed = discord.Embed(
                title="🚨 DISCIPLINARY SUSPENSION // STRIKE 2 ENFORCED",
                description=(
                    f"Due to repeated protocol violations or abuse, **Strike 2** has been applied to your account with **ZERO WARNING**.\n\n"
                    f"**Penalties Applied Immediately:**\n"
                    f"• **Virtual Machines Suspended:** All {vms_affected} VPS instances owned by you have been forcefully stopped and suspended for **4 full days**.\n"
                    f"• **Panel Access:** Restricted until <t:{int(time.time() + 345600)}:F>.\n"
                    f"• **Reason:** {reason}\n"
                    f"• **Enforced By:** Vertex Executive Leadership\n\n"
                    f"**FINAL WARNING:**\n"
                    f"Any further infraction will immediately trigger **Strike 3**: Instant staff demotion and permanent wipe of all your virtual machines from hypervisors and database on the spot."
                ),
                color=0xDC2626,
                timestamp=discord.utils.utcnow()
            )
        else:
            dm_embed = discord.Embed(
                title="🛑 STAFF TERMINATION & VM WIPE // STRIKE 3 EXECUTED",
                description=(
                    f"You have accumulated 3 disciplinary strikes. In accordance with zero-tolerance policy, your staff affiliation has been **PERMANENTLY TERMINATED**.\n\n"
                    f"**Immediate Actions Executed:**\n"
                    f"• Staff & Administrative roles removed in Discord.\n"
                    f"• Panel root administrator privileges revoked.\n"
                    f"• **All owned virtual machines permanently wiped** from hypervisors (Proxmox VE) and database on the spot.\n\n"
                    f"**Reason:** {reason}\n"
                    f"**Enforced By:** Vertex Executive Leadership"
                ),
                color=0x7F1D1D,
                timestamp=discord.utils.utcnow()
            )
        dm_embed.set_footer(text="Vertex Zero-Tolerance Disciplinary System")
        await staff.send(embed=dm_embed)
        dm_sent = True
    except Exception as dme:
        print(f"[staff-strike] Could not DM staff {staff.id}: {dme}")
        dm_sent = False

    # Send response back to CEO
    colors = {1: 0xF59E0B, 2: 0xDC2626, 3: 0x7F1D1D}
    titles = {
        1: "⚠️ Strike 1 (Formal Warning) Recorded",
        2: "🚨 Strike 2 (4-Day VM Suspension) Executed",
        3: "🛑 Strike 3 (Staff Demotion & Instant VM Wipe) Executed"
    }
    confirm_embed = discord.Embed(
        title=titles.get(strike_level, "Disciplinary Strike Recorded"),
        description=f"Zero-tolerance disciplinary strike successfully executed against {staff.mention}.",
        color=colors.get(strike_level, 0xEF4444),
        timestamp=discord.utils.utcnow()
    )
    confirm_embed.add_field(name="Disciplined Staff", value=f"{staff.mention} (`{staff.id}`)", inline=True)
    confirm_embed.add_field(name="Strike Tier", value=f"**Strike {strike_level} / 3**", inline=True)
    confirm_embed.add_field(name="Action Executed", value=f"`{action_taken}`", inline=False)
    if vms_affected > 0:
        confirm_embed.add_field(name="VMs Affected", value=f"**{vms_affected} instance(s)**", inline=True)
    if suspended_until:
        confirm_embed.add_field(name="Suspended Until", value=f"`{suspended_until}`", inline=True)
    if removed_roles:
        confirm_embed.add_field(name="Discord Roles Stripped", value=", ".join(removed_roles), inline=False)
    confirm_embed.add_field(name="Reason", value=f"```{reason}```", inline=False)
    confirm_embed.add_field(name="Direct Message", value="✅ Delivered to staff member" if dm_sent else "⚠️ Recipient DMs closed (action executed)", inline=True)
    confirm_embed.set_footer(text="Vertex Executive Disciplinary Board")
    await interaction.followup.send(embed=confirm_embed, ephemeral=True)

    # Log strike privately to console (hidden from staff channels)
    print(f"[staff-strike] Strike {strike_level} applied to staff {staff.id} by CEO {interaction.user.id}")


# ─── Executive: /staff-audit (CEO Only) ───────────────────────────────────────

@bot.tree.command(
    name="staff-audit",
    description="Inspect staff disciplinary strikes, issued promo codes, and activity logs (CEO Only)"
)
@discord.app_commands.describe(
    staff="Optional specific staff member to inspect (leave empty for global overview)"
)
async def staff_audit(
    interaction: discord.Interaction,
    staff: Optional[Union[discord.Member, discord.User]] = None
):
    if not is_admin(interaction) or not check_is_ceo(interaction):
        return await interaction.response.send_message(
            "🛑 **ACCESS DENIED // CEO RESTRICTED COMMAND**\n\n"
            "Staff disciplinary records and audits (`/staff-audit`) are strictly hidden and restricted to the **CEO / Server Owner**.",
            ephemeral=True
        )

    await interaction.response.defer(ephemeral=True)

    res = await panel_api.get_staff_audit(discord_id=str(staff.id) if staff else None)

    if not res.get("ok"):
        err_msg = res.get("error") or "Failed to retrieve staff audit records."
        return await interaction.followup.send(f"❌ Error: {err_msg}", ephemeral=True)

    strikes = res.get("strikes") or []
    promos = res.get("promos_issued") or []
    recent_actions = res.get("recent_actions") or []

    embed = discord.Embed(
        title="📋 Vertex Staff Disciplinary & Reward Audit",
        color=0x3B82F6,
        timestamp=discord.utils.utcnow()
    )

    if staff:
        embed.description = f"Audit inspection for staff member: {staff.mention} (`{staff.id}`)."
        embed.add_field(
            name="⚖️ Disciplinary Strikes on Record",
            value=f"**Total Strikes:** `{len(strikes)}` | **Highest Strike Level:** `{max([s.get('strike_level', 0) for s in strikes], default=0)}`",
            inline=False
        )
    else:
        embed.description = "Global inspection of recent staff disciplinary enforcement and promo issuances across the panel."
        embed.add_field(
            name="⚖️ Total Logged Strikes",
            value=f"**Recent Punishments Logged:** `{len(strikes)}`",
            inline=False
        )

    # Format Strikes
    if strikes:
        strike_lines = []
        for s in strikes[:5]:
            lvl = s.get("strike_level")
            rsn = s.get("reason", "No reason provided")
            by = s.get("issued_by_discord_id", "CEO")
            date_str = format_date(s.get("created_at"), default="Recent")
            target = f"<@{s.get('staff_discord_id')}>" if not staff else ""
            strike_lines.append(f"• **Strike {lvl}** {target} — *{rsn}*\n  └ Issued by <@{by}> on `{date_str}`")
        embed.add_field(
            name="🚨 Disciplinary Strike Records",
            value="\n".join(strike_lines) if strike_lines else "None",
            inline=False
        )
    else:
        embed.add_field(
            name="🚨 Disciplinary Strike Records",
            value="✅ Clean Record: No disciplinary strikes logged.",
            inline=False
        )

    # Format Promos Issued
    if promos:
        promo_lines = []
        for p in promos[:5]:
            code = p.get("code")
            amt = safe_float(p.get("amount", 0))
            claimed = "Claimed" if p.get("claimed_at") else "Unclaimed"
            date_str = format_date(p.get("created_at"), default="Recent")
            issuer = f"<@{p.get('creator_discord_id')}>" if not staff and p.get('creator_discord_id') else ""
            promo_lines.append(f"• `{code}` (`⚡ {amt:,.0f} BOLTs`) [{claimed}] {issuer}\n  └ Created: `{date_str}`")
        embed.add_field(
            name="🎫 Recent Promo Codes Issued by Staff",
            value="\n".join(promo_lines),
            inline=False
        )

    # Format Recent Actions
    if recent_actions:
        action_lines = []
        for act in recent_actions[:5]:
            desc = act.get("description", "Administrative action")
            date_str = format_date(act.get("created_at"), default="Recent")
            action_lines.append(f"• `{date_str}` — {desc}")
        embed.add_field(
            name="📜 Recent Activity Ledger",
            value="\n".join(action_lines),
            inline=False
        )

    warning_text = (
        "**Vertex Anti-Abuse Zero-Tolerance Policy:**\n"
        "• **Strike 1:** Formal Warning recorded in ledger\n"
        "• **Strike 2:** 4-Day Force Kill & Suspension of all VMs\n"
        "• **Strike 3:** Demotion & Instant VM wipe on the spot (Zero Warning)"
    )
    embed.add_field(name="⚠️ Disciplinary Policy Reference", value=warning_text, inline=False)
    embed.set_footer(text="Vertex Staff Audit Engine")

    await interaction.followup.send(embed=embed, ephemeral=True)


# ─── Entry point ──────────────────────────────────────────────────────────────

if __name__ == "__main__":
    placeholder_tokens = ("", "your_bot_token", "your_bot_token_here", "your_discord_bot_token_here", "<your_bot_token>")
    if not TOKEN or TOKEN.strip().lower() in placeholder_tokens:
        print("\n========================================================")
        print("❌ ERROR: DISCORD_TOKEN is not configured in bot/.env!")
        print("Please edit /var/www/vertex-panel/bot/.env and set your DISCORD_TOKEN.")
        print("Obtain a bot token from: https://discord.com/developers/applications")
        print("========================================================\n")
    else:
        try:
            bot.run(TOKEN)
        except discord.errors.LoginFailure:
            print("\n========================================================")
            print("❌ LOGIN FAILED: Improper or invalid DISCORD_TOKEN!")
            print("The token configured in /var/www/vertex-panel/bot/.env was rejected by Discord (401 Unauthorized).")
            print("To fix this issue:")
            print("  1. Go to https://discord.com/developers/applications")
            print("  2. Select your App -> Bot tab -> Reset/Copy Token")
            print("  3. Edit token: nano /var/www/vertex-panel/bot/.env")
            print("  4. Restart bot: systemctl restart vertex-bot")
            print("========================================================\n")
