"""
indexed_logger.py — Multi-Channel Indexed Searchable Logger for Vertex Panel Bot
================================================================================
Provides standardized, searchable audit logging with:
  - Deterministic indexed log IDs: e.g. [LOG-20261105-8F2A]
  - Explicit category tags: [REWARD_DIST], [BALANCE_ADJUST], [DEPLOY], [STAFF_SLIP]
  - Smart channel routing via config.get_channel_id (respects /set_log_channel)
"""
from __future__ import annotations

import datetime
import random
from typing import Optional
import discord

import config
from utils.formatting import escape_codeblock, truncate_text


def generate_log_id(category: str = "AUDIT") -> str:
    """Generate a unique formatted log index: LOG-YYYYMMDD-XXXX."""
    now = datetime.datetime.now(datetime.timezone.utc)
    date_str = now.strftime("%Y%m%d")
    hex_suffix = f"{random.randint(0, 0xFFFF):04X}"
    return f"LOG-{date_str}-{hex_suffix}"


def get_channel_id(env_var_name: str, fallback_var_name: str = "DISCORD_LOG_CHANNEL_ID") -> int:
    return config.get_channel_id(env_var_name, fallback_var_name)


async def _send_to_channel(bot: discord.Client, channel_id: int, embed: discord.Embed) -> bool:
    if not bot or not channel_id:
        return False
    try:
        channel = bot.get_channel(channel_id) or await bot.fetch_channel(channel_id)
        if channel and hasattr(channel, "send"):
            await channel.send(embed=embed)
            return True
    except Exception as e:
        print(f"[indexed_logger] Failed to send embed to {channel_id}: {e}")
    return False


async def log_bolt_grant(
    bot: discord.Client,
    admin: discord.User | discord.Member,
    target: discord.User | discord.Member,
    amount: float,
    reason: str,
    justification: str,
    proof_ref: str,
    code: str,
    category: str = "VPS Plan",
    dm_status: str = "Delivered",
    log_id: Optional[str] = None,
) -> bool:
    """Dispatch verified promo code generation to REWARD_DISTRIBUTION_CHANNEL_ID (fallback: STAFF_REWARDS_CHANNEL_ID)."""
    if not log_id:
        log_id = generate_log_id("REWARD_DIST")

    channel_id = get_channel_id("REWARD_DISTRIBUTION_CHANNEL_ID", "STAFF_REWARDS_CHANNEL_ID")
    if not channel_id:
        channel_id = get_channel_id("DISCORD_LOG_CHANNEL_ID")

    safe_just = escape_codeblock(truncate_text(justification, 500))

    embed = discord.Embed(
        title=f"⚡ [REWARD_DIST] [{log_id}] Verified Promo Code Issued",
        color=0x22C55E,
        timestamp=discord.utils.utcnow(),
    )
    embed.add_field(name="🏷️ Log Index", value=f"`{log_id}` • `[REWARD_DIST]`", inline=True)
    embed.add_field(name="👤 Administrator", value=f"{admin.mention} (`{admin.id}`)", inline=True)
    embed.add_field(name="🎯 Recipient", value=f"{target.mention} (`{target.id}`)", inline=True)
    embed.add_field(name="⚡ Amount Granted", value=f"**⚡ {amount:,.0f} BOLTs**", inline=True)
    embed.add_field(name="📦 Category", value=f"`{truncate_text(category, 100)}`", inline=True)
    embed.add_field(name="📋 Reason", value=f"`{truncate_text(reason, 100)}`", inline=True)
    embed.add_field(name="📝 Justification", value=f"```{safe_just}```", inline=False)
    embed.add_field(name="🔗 Proof / Ticket", value=f"`{truncate_text(proof_ref, 200)}`", inline=True)
    embed.add_field(name="🎟️ Promo Code", value=f"`{code}`", inline=True)
    embed.add_field(name="📬 Delivery", value=f"`{dm_status}`", inline=True)
    embed.set_footer(text=f"Vertex Reward Distribution Ledger • {log_id}")

    return await _send_to_channel(bot, channel_id, embed)


async def log_balance_adjustment(
    bot: discord.Client,
    admin: discord.User | discord.Member,
    target: discord.User | discord.Member,
    action: str,  # "ADD", "DEDUCT", or "SET"
    amount: float,
    old_balance: float,
    new_balance: float,
    reason: str,
    log_id: Optional[str] = None,
) -> bool:
    """Dispatch manual balance modification to REWARD_DISTRIBUTION_CHANNEL_ID."""
    if not log_id:
        log_id = generate_log_id("BALANCE_ADJUST")

    channel_id = get_channel_id("REWARD_DISTRIBUTION_CHANNEL_ID", "STAFF_REWARDS_CHANNEL_ID")
    if not channel_id:
        channel_id = get_channel_id("DISCORD_LOG_CHANNEL_ID")

    act = action.upper()
    if act == "ADD":
        color = 0x22C55E
        action_text = f"+⚡ {amount:,.2f} BOLTs Credited"
    elif act == "DEDUCT":
        color = 0xF59E0B
        action_text = f"-⚡ {amount:,.2f} BOLTs Deducted"
    else:
        color = 0x8B5CF6
        action_text = f"⚡ Hard Overwrite to {amount:,.2f} BOLTs"

    embed = discord.Embed(
        title=f"⚡ [BALANCE_ADJUST] [{log_id}] Manual Balance {action.capitalize()}",
        color=color,
        timestamp=discord.utils.utcnow(),
    )
    embed.add_field(name="🏷️ Log Index", value=f"`{log_id}` • `[BALANCE_ADJUST]`", inline=True)
    embed.add_field(name="👤 Executive Admin", value=f"{admin.mention} (`{admin.id}`)", inline=True)
    embed.add_field(name="🎯 Recipient", value=f"{target.mention} (`{target.id}`)", inline=True)
    embed.add_field(name="⚡ Modification", value=f"**{action_text}**", inline=True)
    embed.add_field(name="📊 Balance Shift", value=f"`{old_balance:,.2f}` ➔ `⚡ {new_balance:,.2f}`", inline=True)
    embed.add_field(name="📋 Reason Specified", value=f"`{truncate_text(reason, 200)}`", inline=True)
    embed.set_footer(text=f"Vertex Executive Balance Ledger • {log_id}")

    return await _send_to_channel(bot, channel_id, embed)


async def log_deployment(
    bot: discord.Client,
    discord_id: str,
    panel_fqdn: str,
    admin_email: str,
    wings_fqdn: str,
    deploy_id: str,
    status: str = "complete",
    error_msg: Optional[str] = None,
    log_id: Optional[str] = None,
) -> bool:
    """Dispatch server / pterodactyl deployment log to DEPLOYMENTS_CHANNEL_ID."""
    if not log_id:
        log_id = generate_log_id("DEPLOY")

    channel_id = get_channel_id("DEPLOYMENTS_CHANNEL_ID", "DISCORD_LOG_CHANNEL_ID")
    is_success = status == "complete"
    color = 0x5865F2 if is_success else 0xEF4444

    embed = discord.Embed(
        title=f"{'🚀' if is_success else '❌'} [DEPLOY] [{log_id}] VPS Deployment {status.capitalize()}",
        description=f"Automated deployment event for user `<@{discord_id}>` (`{discord_id}`).",
        color=color,
        timestamp=discord.utils.utcnow(),
    )
    embed.add_field(name="🏷️ Log Index", value=f"`{log_id}` • `[DEPLOY]`", inline=True)
    embed.add_field(name="👤 Recipient", value=f"<@{discord_id}> (`{discord_id}`)", inline=True)
    embed.add_field(name="🆔 Deploy ID", value=f"`{deploy_id}`", inline=True)

    if is_success:
        fqdn = (panel_fqdn or "").strip()
        if fqdn and not fqdn.startswith(("http://", "https://")):
            panel_url = f"https://{fqdn}"
        else:
            panel_url = fqdn or "N/A"
        embed.add_field(name="🌐 Panel URL", value=panel_url, inline=False)
        embed.add_field(name="📧 Admin Email", value=f"`{admin_email or 'N/A'}`", inline=True)
        embed.add_field(name="⚡ Wings FQDN", value=f"`{wings_fqdn or 'N/A'}`", inline=True)
    else:
        safe_err = escape_codeblock(truncate_text(error_msg or "Unknown error", 500))
        embed.add_field(name="❌ Error Details", value=f"```{safe_err}```", inline=False)

    embed.set_footer(text=f"Vertex Deployments Sentinel • {log_id}")
    return await _send_to_channel(bot, channel_id, embed)


async def log_staff_slip(
    bot: discord.Client,
    admin: discord.User | discord.Member,
    slip_type: str,
    details: str,
    target: Optional[discord.User | discord.Member] = None,
    attempted_amount: Optional[float] = None,
    severity: str = "HIGH",
    log_id: Optional[str] = None,
) -> bool:
    """Dispatch staff slip, cheating attempt, or missing justification to STAFF_ABUSE_CHANNEL_ID."""
    if not log_id:
        log_id = generate_log_id("STAFF_SLIP")

    channel_id = get_channel_id("STAFF_ABUSE_CHANNEL_ID", "DISCORD_LOG_CHANNEL_ID")
    color = 0xED4245 if severity == "CRITICAL" else 0xFF5722

    embed = discord.Embed(
        title=f"🚨 [STAFF_SLIP] [{log_id}] Staff Slip / Bypass Attempt Blocked",
        description=f"Staff member {admin.mention} (`{admin.id}`) was blocked by security policy:\n**{truncate_text(details, 1000)}**",
        color=color,
        timestamp=discord.utils.utcnow(),
    )
    embed.add_field(name="🏷️ Log Index", value=f"`{log_id}` • `[STAFF_SLIP]`", inline=True)
    embed.add_field(name="👤 Staff Operator", value=f"{admin.mention} (`{admin.id}`)", inline=True)
    embed.add_field(name="⚠️ Slip Classification", value=f"`{slip_type}` [{severity}]", inline=True)

    if target:
        embed.add_field(name="🎯 Target User", value=f"{target.mention} (`{target.id}`)", inline=True)
    if attempted_amount is not None:
        embed.add_field(name="⚡ Attempted Amount", value=f"**⚡ {attempted_amount:,.0f} BOLTs**", inline=True)

    embed.add_field(name="🛑 Action Enforced", value="`EXECUTION BLOCKED` • `REPUTATION PENALTY LOGGED`", inline=False)
    embed.set_footer(text=f"Vertex Anti-Abuse Sentinel • {log_id}")

    return await _send_to_channel(bot, channel_id, embed)
