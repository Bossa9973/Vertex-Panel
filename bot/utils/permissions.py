"""
utils/permissions.py — Unified, DM-safe permission checks & audit logging helpers
"""
from __future__ import annotations

from typing import Optional, Union
import discord
from discord.ext import commands

import config
import indexed_logger
from security_alerts import (
    dm_owner_security_alert,
    is_admin_or_staff,
    is_ceo_or_server_owner,
)


def is_admin(interaction: discord.Interaction) -> bool:
    """Check if the interaction user is an Admin, Head Admin, Guild Owner, or CEO (DM-safe)."""
    if interaction.guild is None or not isinstance(interaction.user, discord.Member):
        return False
    if is_ceo_or_server_owner(interaction.user, interaction.guild):
        return True
    if interaction.user.id == interaction.guild.owner_id:
        return True
    if interaction.user.guild_permissions.administrator:
        return True
    admin_role_ids = {rid for rid in (config.ADMIN_ROLE_ID, config.HEAD_ADMIN_ROLE_ID) if rid}
    return any(
        getattr(r, "id", None) in admin_role_ids
        for r in getattr(interaction.user, "roles", [])
    )


def is_staff_or_admin(
    interaction: discord.Interaction,
    bot_instance: Optional[commands.Bot] = None,
) -> bool:
    """Check if the interaction user holds Staff, Admin, Head Admin, or CEO privileges (DM-safe)."""
    if interaction.guild is None:
        return False
    if is_admin(interaction):
        return True
    return is_admin_member(
        interaction.user,
        interaction.guild,
        bot_instance or getattr(interaction, "client", None),
    )


def is_head_admin_or_owner(
    user: Union[discord.Member, discord.User],
    guild: Optional[discord.Guild] = None,
) -> bool:
    """Check if the user is CEO/Owner, Guild Owner, Administrator, or Head Admin."""
    if is_ceo_or_server_owner(user, guild):
        return True
    if guild and user.id == guild.owner_id:
        return True
    if isinstance(user, discord.Member):
        if user.guild_permissions.administrator:
            return True
        if config.HEAD_ADMIN_ROLE_ID and any(
            getattr(r, "id", None) == config.HEAD_ADMIN_ROLE_ID
            for r in getattr(user, "roles", [])
        ):
            return True
    return False


def is_ceo_user(
    user: Union[discord.Member, discord.User],
    guild: Optional[discord.Guild] = None,
) -> bool:
    return is_ceo_or_server_owner(user, guild)


def check_is_ceo(interaction: discord.Interaction) -> bool:
    return is_ceo_or_server_owner(interaction.user, interaction.guild)


def is_admin_member(
    user: Union[discord.Member, discord.User],
    guild: Optional[discord.Guild] = None,
    bot_instance: Optional[commands.Bot] = None,
) -> bool:
    return is_admin_or_staff(user, guild, bot_instance)


def can_manage_relocation_nodes(interaction: discord.Interaction) -> bool:
    """Check if user can toggle inbound VM relocations for nodes (DM-safe)."""
    if interaction.guild is None or not isinstance(interaction.user, discord.Member):
        return False
    if is_ceo_or_server_owner(interaction.user, interaction.guild):
        return True
    if interaction.user.guild_permissions.administrator:
        return True
    return any(
        getattr(r, "id", None) == config.RELOCATION_ADMIN_ROLE_ID
        for r in getattr(interaction.user, "roles", [])
    )


async def log_to_channel(
    bot: discord.Client,
    embed: discord.Embed,
    file: Optional[discord.File] = None,
) -> bool:
    """Send an audit log embed (and optional file) to the configured log channel."""
    ch_id = config.get_log_channel_id()
    if not ch_id:
        return False
    try:
        channel = bot.get_channel(ch_id) or await bot.fetch_channel(ch_id)
        if channel and hasattr(channel, "send"):
            if file:
                await channel.send(embed=embed, file=file)
            else:
                await channel.send(embed=embed)
            return True
    except Exception as e:
        print(f"[log_channel] Failed to send log to channel {ch_id}: {e}")
    return False


async def enforce_ceo_with_alert(
    interaction: discord.Interaction,
    action_name: str,
    slip_type: str,
    target: Optional[discord.User | discord.Member] = None,
    attempted_amount: Optional[float] = None,
    details: Optional[str] = None,
) -> bool:
    """
    Verify CEO status. If denied, respond immediately (avoiding Discord's 3s timeout)
    and then dispatch staff slip log + owner security alert DM.
    Returns True if authorized, False if blocked.
    """
    if check_is_ceo(interaction):
        return True

    if not interaction.response.is_done():
        await interaction.response.send_message(
            f"🚫 **Access Denied:** `{action_name}` is strictly restricted to the **CEO / Server Owner**.\n"
            "⚠️ This unauthorized attempt has been logged and reported.",
            ephemeral=True,
        )
    else:
        await interaction.followup.send(
            f"🚫 **Access Denied:** `{action_name}` is strictly restricted to the **CEO / Server Owner**.\n"
            "⚠️ This unauthorized attempt has been logged and reported.",
            ephemeral=True,
        )

    slip_details = details or f"Non-CEO user `{interaction.user}` attempted `{action_name}`."
    try:
        await indexed_logger.log_staff_slip(
            interaction.client,
            admin=interaction.user,
            slip_type=slip_type,
            details=slip_details,
            target=target,
            attempted_amount=attempted_amount,
            severity="CRITICAL",
        )
    except Exception as e:
        print(f"[permissions] log_staff_slip failed: {e}")

    alert_fields = [
        ("👤 Actor", f"{interaction.user.mention} (`{interaction.user.id}`)", True),
        ("⚙️ Command", f"`{action_name}`", True),
    ]
    if target is not None:
        alert_fields.append(("🎯 Target", f"{target.mention} (`{target.id}`)", True))
    if attempted_amount is not None:
        alert_fields.append(("⚡ Attempted Amount", f"`{attempted_amount:,.2f}`", True))

    try:
        await dm_owner_security_alert(
            interaction.client,
            title=f"🚨 Unauthorized CEO Command Attempt: {action_name}",
            description=slip_details,
            fields=alert_fields,
            guild=interaction.guild,
        )
    except Exception as e:
        print(f"[permissions] dm_owner_security_alert failed: {e}")

    return False
