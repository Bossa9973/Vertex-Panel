"""
security_alerts.py — Vertex Security Guard & Owner Alert Dispatcher
===================================================================
Handles immediate DM alerts to the Server Owner / CEO whenever an admin attempts to:
  1. Boost-protect their own VM or another admin's VM
  2. Grant BOLTs / balance to themselves or another admin
  3. Grant messages / invites to themselves or another admin
  4. Perform unauthorized administrative balance overrides
"""
from __future__ import annotations

from typing import Optional, Union, Sequence
import discord
from discord.ext import commands

import config

PRIMARY_CEO_IDS = config.PRIMARY_CEO_IDS


def get_owner_and_ceo_ids(
    guild: Optional[discord.Guild] = None,
    bot_instance: Optional[commands.Bot] = None,
) -> set[int]:
    """Collect all known CEO and Server Owner Discord user IDs."""
    ids = config.get_ceo_user_ids()

    if guild and guild.owner_id:
        ids.add(int(guild.owner_id))

    if bot_instance:
        for g in getattr(bot_instance, "guilds", []):
            if g.owner_id:
                ids.add(int(g.owner_id))

    return ids


def is_ceo_or_server_owner(
    user: Union[discord.Member, discord.User],
    guild: Optional[discord.Guild] = None,
) -> bool:
    """
    Strictly verify if the user is the Server Owner or CEO.
    Checks configured CEO user IDs, guild owner ID, and configured CEO_ROLE_ID.
    (Does NOT trust arbitrary role names.)
    """
    if user.id in config.get_ceo_user_ids():
        return True

    if guild and guild.owner_id and user.id == guild.owner_id:
        return True

    if config.CEO_ROLE_ID and isinstance(user, discord.Member):
        if any(getattr(role, "id", None) == config.CEO_ROLE_ID for role in getattr(user, "roles", [])):
            return True

    return False


def _member_has_admin_or_staff_perms(member: discord.Member) -> bool:
    if member.guild and member.guild.owner_id and member.id == member.guild.owner_id:
        return True
    if member.guild_permissions.administrator:
        return True

    allowed_roles = {
        rid
        for rid in (
            config.ADMIN_ROLE_ID,
            config.HEAD_ADMIN_ROLE_ID,
            config.STAFF_ROLE_ID,
            config.CEO_ROLE_ID,
        )
        if rid
    }
    if not allowed_roles:
        return False
    return any(getattr(r, "id", None) in allowed_roles for r in getattr(member, "roles", []))


def is_admin_or_staff(
    user: Union[discord.Member, discord.User],
    guild: Optional[discord.Guild] = None,
    bot_instance: Optional[commands.Bot] = None,
) -> bool:
    """
    Check if the user holds administrative or staff roles via verified IDs
    or Discord administrator permission (never via substring role names).
    """
    if is_ceo_or_server_owner(user, guild):
        return True

    if isinstance(user, discord.Member):
        return _member_has_admin_or_staff_perms(user)

    search_guilds = [guild] if guild else (getattr(bot_instance, "guilds", []) if bot_instance else [])
    for g in search_guilds:
        if not g:
            continue
        if g.owner_id and user.id == g.owner_id:
            return True
        member = g.get_member(user.id)
        if member and _member_has_admin_or_staff_perms(member):
            return True

    return False


async def dm_owner_security_alert(
    bot_instance: commands.Bot,
    title: str,
    description: str,
    fields: Optional[Sequence[tuple[str, str, bool]]] = None,
    guild: Optional[discord.Guild] = None,
    color: int = 0xED4245,
) -> bool:
    """
    Directly DMs the Server Owner / CEO with a high-priority security alert.
    Also forwards the alert to the audit log channel if configured.
    """
    embed = discord.Embed(
        title=title[:256],
        description=description[:4096],
        color=color,
        timestamp=discord.utils.utcnow(),
    )
    if fields:
        for name, value, inline in list(fields)[:25]:
            embed.add_field(name=str(name)[:256], value=str(value)[:1024], inline=inline)
    embed.set_footer(text="Vertex Host // Anti-Abuse Security Dispatcher")

    owner_ids = get_owner_and_ceo_ids(guild=guild, bot_instance=bot_instance)
    sent_any = False

    for oid in owner_ids:
        try:
            owner_user = bot_instance.get_user(oid) or await bot_instance.fetch_user(oid)
            if owner_user:
                await owner_user.send(embed=embed)
                sent_any = True
                print(f"[security_alerts] Dispatched security alert DM to owner {oid} ({owner_user.name})")
        except Exception as e:
            print(f"[security_alerts] Could not send DM to owner {oid}: {e}")

    log_ch_id = config.get_log_channel_id()
    if log_ch_id:
        try:
            ch = bot_instance.get_channel(log_ch_id) or await bot_instance.fetch_channel(log_ch_id)
            if ch and hasattr(ch, "send"):
                await ch.send(embed=embed)
        except Exception as e:
            print(f"[security_alerts] Failed to log security alert to channel {log_ch_id}: {e}")

    return sent_any
