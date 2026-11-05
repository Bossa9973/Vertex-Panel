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

import os
from typing import Optional, Union, Sequence
import discord
from discord.ext import commands

PRIMARY_CEO_IDS = {1276619530310778891}


def get_owner_and_ceo_ids(
    guild: Optional[discord.Guild] = None,
    bot_instance: Optional[commands.Bot] = None
) -> set[int]:
    """Collect all known CEO and Server Owner Discord user IDs."""
    ids = set(PRIMARY_CEO_IDS)

    # 1. Check CEO_USER_IDS (comma-separated)
    env_ceo_ids = os.getenv("CEO_USER_IDS", "").strip()
    if env_ceo_ids:
        for piece in env_ceo_ids.split(","):
            p = piece.strip()
            if p.isdigit():
                ids.add(int(p))

    env_ceo = os.getenv("CEO_DISCORD_ID", "").strip()
    if env_ceo and env_ceo.isdigit():
        ids.add(int(env_ceo))

    if guild and guild.owner_id:
        ids.add(int(guild.owner_id))

    if bot_instance:
        for g in getattr(bot_instance, "guilds", []):
            if g.owner_id:
                ids.add(int(g.owner_id))

    return ids


def is_ceo_or_server_owner(
    user: Union[discord.Member, discord.User],
    guild: Optional[discord.Guild] = None
) -> bool:
    """
    Strictly verify if the user is the Server Owner or CEO.
    Checks PRIMARY_CEO_IDS, CEO_USER_IDS, CEO_DISCORD_ID, guild owner,
    configured CEO_ROLE_ID, and role name matches.
    """
    if user.id in PRIMARY_CEO_IDS:
        return True

    # 1. Comma-separated CEO_USER_IDS
    env_ceo_ids = os.getenv("CEO_USER_IDS", "").strip()
    if env_ceo_ids:
        for piece in env_ceo_ids.split(","):
            p = piece.strip()
            if p.isdigit() and int(p) == user.id:
                return True

    env_ceo = os.getenv("CEO_DISCORD_ID", "").strip()
    if env_ceo and str(user.id) == env_ceo:
        return True

    if guild and user.id == guild.owner_id:
        return True

    # 2. Check CEO_ROLE_ID and member roles
    ceo_role_id = int(os.getenv("CEO_ROLE_ID", "0") or "0")

    roles = getattr(user, "roles", [])
    if roles:
        for role in roles:
            if ceo_role_id and getattr(role, "id", None) == ceo_role_id:
                return True
            role_name = getattr(role, "name", "").strip().lower()
            if any(term in role_name for term in ["ceo", "server owner", "founder"]):
                return True

    return False


def is_admin_or_staff(
    user: Union[discord.Member, discord.User],
    guild: Optional[discord.Guild] = None,
    bot_instance: Optional[commands.Bot] = None
) -> bool:
    """Check if the user holds administrative or staff roles."""
    if is_ceo_or_server_owner(user, guild):
        return True

    admin_role_id = int(os.getenv("DISCORD_ADMIN_ROLE_ID", "0"))
    head_admin_role_id = int(os.getenv("DISCORD_HEAD_ADMIN_ROLE_ID", "0"))

    if isinstance(user, discord.Member):
        if user.guild_permissions.administrator:
            return True
        for r in getattr(user, "roles", []):
            if admin_role_id and r.id == admin_role_id:
                return True
            if head_admin_role_id and r.id == head_admin_role_id:
                return True
            rname = getattr(r, "name", "").lower()
            if any(term in rname for term in ["admin", "staff", "mod", "management"]):
                return True

    search_guilds = [guild] if guild else (getattr(bot_instance, "guilds", []) if bot_instance else [])
    for g in search_guilds:
        if not g:
            continue
        if user.id == g.owner_id:
            return True
        m = g.get_member(user.id)
        if m:
            if m.guild_permissions.administrator:
                return True
            for r in getattr(m, "roles", []):
                if admin_role_id and r.id == admin_role_id:
                    return True
                if head_admin_role_id and r.id == head_admin_role_id:
                    return True
                rname = getattr(r, "name", "").lower()
                if any(term in rname for term in ["admin", "staff", "mod", "management"]):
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
        title=title,
        description=description,
        color=color,
        timestamp=discord.utils.utcnow()
    )
    if fields:
        for name, value, inline in fields:
            embed.add_field(name=name, value=value, inline=inline)
    embed.set_footer(text="Vertex Host // Anti-Abuse Security Dispatcher")

    owner_ids = get_owner_and_ceo_ids(guild=guild, bot_instance=bot_instance)
    sent_any = False

    for oid in owner_ids:
        try:
            owner_user = bot_instance.get_user(oid)
            if not owner_user:
                owner_user = await bot_instance.fetch_user(oid)
            if owner_user:
                await owner_user.send(embed=embed)
                sent_any = True
                print(f"[security_alerts] Successfully dispatched security alert DM to owner {oid} ({owner_user.name})")
        except Exception as e:
            print(f"[security_alerts] Could not send DM to owner {oid}: {e}")

    # Forward to audit channel
    log_ch_id = os.getenv("DISCORD_LOG_CHANNEL_ID", "0").strip()
    if log_ch_id and log_ch_id.isdigit() and int(log_ch_id) != 0:
        try:
            ch = bot_instance.get_channel(int(log_ch_id))
            if not ch:
                ch = await bot_instance.fetch_channel(int(log_ch_id))
            if ch and hasattr(ch, "send"):
                await ch.send(embed=embed)
        except Exception as e:
            print(f"[security_alerts] Failed to log security alert to channel {log_ch_id}: {e}")

    return sent_any
