"""
indexed_logger.py — Multi-Channel Indexed Searchable Logger for Vertex Panel Bot
================================================================================
Provides standardized, searchable audit logging with:
  - Deterministic indexed log IDs: e.g. [LOG-20261105-8F2A]
  - Explicit category tags: [BOLT_GRANT], [STAFF_SLIP], [ABUSE], [SECURITY], [EXEC_STRIKE]
  - Searchable backticked IDs for Discord search filtering (from: / has: / `id`)
  - Smart channel routing to:
      1. STAFF_REWARDS_CHANNEL_ID (Promo codes, reward distribution, payouts)
      2. STAFF_ABUSE_CHANNEL_ID (Staff slips, unjustified bolt attempts, self-grants)
      3. DISCORD_LOG_CHANNEL_ID (General administrative logs, server actions)
"""

import os
import random
import datetime
from typing import Optional, List, Tuple
import discord

def generate_log_id(category: str = "AUDIT") -> str:
    """Generate a unique formatted log index: LOG-YYYYMMDD-XXXX."""
    now = datetime.datetime.now(datetime.timezone.utc)
    date_str = now.strftime("%Y%m%d")
    hex_suffix = f"{random.randint(0, 0xFFFF):04X}"
    return f"LOG-{date_str}-{hex_suffix}"

def get_channel_id(env_var_name: str, fallback_var_name: str = "DISCORD_LOG_CHANNEL_ID") -> int:
    val = os.getenv(env_var_name, "").strip()
    if val and val.isdigit() and int(val) > 0:
        return int(val)
    fallback = os.getenv(fallback_var_name, "").strip()
    if fallback and fallback.isdigit() and int(fallback) > 0:
        return int(fallback)
    return 0

async def _send_to_channel(bot: discord.Client, channel_id: int, embed: discord.Embed) -> bool:
    if not bot or not channel_id:
        return False
    try:
        channel = bot.get_channel(channel_id)
        if not channel:
            channel = await bot.fetch_channel(channel_id)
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
    log_id: Optional[str] = None
) -> bool:
    """Dispatch verified promo code generation to STAFF_REWARDS_CHANNEL_ID."""
    if not log_id:
        log_id = generate_log_id("BOLT_GRANT")

    channel_id = get_channel_id("STAFF_REWARDS_CHANNEL_ID", "DISCORD_LOG_CHANNEL_ID")

    embed = discord.Embed(
        title=f"⚡ [BOLT_GRANT] [{log_id}] Verified Promo Code Issued",
        color=0x22C55E,
        timestamp=discord.utils.utcnow()
    )
    embed.add_field(name="🏷️ Log Index", value=f"`{log_id}` • `[BOLT_GRANT]`", inline=True)
    embed.add_field(name="👤 Administrator", value=f"{admin.mention} (`{admin.id}`)", inline=True)
    embed.add_field(name="🎯 Recipient", value=f"{target.mention} (`{target.id}`)", inline=True)
    embed.add_field(name="⚡ Amount Granted", value=f"**⚡ {amount:,.0f} BOLTs**", inline=True)
    embed.add_field(name="📦 Category", value=f"`{category}`", inline=True)
    embed.add_field(name="📋 Reason", value=f"`{reason}`", inline=True)
    embed.add_field(name="📝 Justification", value=f"```{justification[:500]}```", inline=False)
    embed.add_field(name="🔗 Proof / Ticket", value=f"`{proof_ref}`", inline=True)
    embed.add_field(name="🎟️ Promo Code", value=f"`{code}`", inline=True)
    embed.add_field(name="📬 Delivery", value=f"`{dm_status}`", inline=True)
    embed.set_footer(text=f"Vertex Admin Audit Ledger • {log_id}")

    return await _send_to_channel(bot, channel_id, embed)

async def log_staff_slip(
    bot: discord.Client,
    admin: discord.User | discord.Member,
    slip_type: str,
    details: str,
    target: Optional[discord.User | discord.Member] = None,
    attempted_amount: Optional[float] = None,
    severity: str = "HIGH",
    log_id: Optional[str] = None
) -> bool:
    """Dispatch staff slip, cheating attempt, or missing justification to STAFF_ABUSE_CHANNEL_ID."""
    if not log_id:
        log_id = generate_log_id("STAFF_SLIP")

    channel_id = get_channel_id("STAFF_ABUSE_CHANNEL_ID", "DISCORD_LOG_CHANNEL_ID")
    color = 0xED4245 if severity == "CRITICAL" else 0xFF5722

    embed = discord.Embed(
        title=f"🚨 [STAFF_SLIP] [{log_id}] Staff Slip / Bypass Attempt Blocked",
        description=f"Staff member {admin.mention} (`{admin.id}`) was blocked by security policy:\n**{details}**",
        color=color,
        timestamp=discord.utils.utcnow()
    )
    embed.add_field(name="🏷️ Log Index", value=f"`{log_id}` • `[STAFF_SLIP]`", inline=True)
    embed.add_field(name="👤 Staff Operator", value=f"{admin.mention} (`{admin.id}`)", inline=True)
    embed.add_field(name="⚠️ Slip Classification", value=f"`{slip_type}` [{severity}]", inline=True)

    if target:
        embed.add_field(name="🎯 Target User", value=f"{target.mention} (`{target.id}`)", inline=True)
    if attempted_amount:
        embed.add_field(name="⚡ Attempted Amount", value=f"**⚡ {attempted_amount:,.0f} BOLTs**", inline=True)

    embed.add_field(name="🛑 Action Enforced", value="`EXECUTION BLOCKED` • `REPUTATION PENALTY LOGGED`", inline=False)
    embed.set_footer(text=f"Vertex Anti-Abuse Sentinel • {log_id}")

    return await _send_to_channel(bot, channel_id, embed)
