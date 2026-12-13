"""
cogs/admin_inspect.py — Admin Inspection & Audit Config (/set_log_channel, /userinfo, /txinfo)
"""
from __future__ import annotations

from typing import Optional, Union
import discord
from discord import app_commands
from discord.ext import commands

import config
import panel_api
from utils.formatting import add_chunked_fields, format_date, safe_float, safe_int, safe_str, truncate_text
from utils.permissions import is_admin, is_staff_or_admin, log_to_channel
from utils.views import BaseSafeModal, BaseSafeView


class TransactionLookupModal(BaseSafeModal, title="Lookup Transaction / Server Info"):
    tx_input = discord.ui.TextInput(
        label="Transaction Ref, ID, Promo, or Server",
        placeholder="e.g. 142, #142, RENEW-XXXX, DEPLOY-XXXX, PROMO-XXXX, VMID 105, VPS Name",
        min_length=1,
        max_length=80,
        required=True,
    )

    def __init__(self, callback_func):
        super().__init__()
        self.callback_func = callback_func

    async def on_submit(self, interaction: discord.Interaction) -> None:
        await self.callback_func(interaction, self.tx_input.value.strip())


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
        inline=False,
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
            inline=False,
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
            inline=False,
        )

    l_lines = []
    if isinstance(lifecycle, list):
        for item in lifecycle[:6]:
            ev = safe_str(item.get("event") or "Event")
            date_l = format_date(item.get("timestamp") or item.get("created_at"))
            desc = truncate_text(item.get("description") or ev, 60)
            l_lines.append(f"• `{ev}` ({date_l}) — {desc}")

    if l_lines:
        add_chunked_fields(
            embed=embed,
            field_title="📜 Associated Audit Events",
            lines=l_lines,
            max_len=1000,
            empty_message="*No audit events.*",
        )

    embed.set_footer(text="Vertex Admin Control Panel | Transaction Audit Inspector")
    return embed


class UserInfoView(BaseSafeView):
    def __init__(self, admin_id: int, data: dict, target_label: str):
        super().__init__(timeout=300)
        self.admin_id = admin_id
        self.data = data or {}
        self.target_label = target_label
        self.current_tab = "overview"

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if str(interaction.user.id) != str(self.admin_id):
            return await self.deny_interaction(interaction, "❌ This admin session belongs to another administrator.")
        return True

    async def _switch_tab(self, interaction: discord.Interaction, tab_name: str, build_fn) -> None:
        self.current_tab = tab_name
        self._update_button_styles()
        embed = build_fn()
        if not interaction.response.is_done():
            await interaction.response.edit_message(embed=embed, view=self)
        else:
            await interaction.edit_original_response(embed=embed, view=self)

    def _update_button_styles(self) -> None:
        tab_map = {
            "Overview": "overview",
            "Spending & Gains": "spending",
            "Promo Codes": "promos",
            "Servers & History": "servers",
            "Discord Stats": "discord",
        }
        for child in self.children:
            if isinstance(child, discord.ui.Button) and child.label in tab_map:
                child.style = (
                    discord.ButtonStyle.primary
                    if tab_map.get(child.label) == self.current_tab
                    else discord.ButtonStyle.secondary
                )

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
            description="Overview of user account, current BOLT balance, and global platform statistics.",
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

        embed.add_field(
            name="Account Identity",
            value=f"**User:** {user_name}\n**Email:** {email_str}\n**Discord:** {user_tag}\n**Status:** {panel_status}",
            inline=True,
        )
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
            inline=True,
        )
        embed.add_field(
            name="🖥️ Server Summary",
            value=(
                f"• **Active VPS Count:** `{active_servers}`\n"
                f"• **Lifetime Servers:** `{lifetime_servers}`\n"
                f"• **Promo Codes Issued:** `{promos_issued}`"
            ),
            inline=True,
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
            inline=False,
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
                "*Tip: Use the **🔍 Lookup Transaction** button below to inspect any transaction ID!*"
            ),
        )

        lines = []
        for tx in txs[:15]:
            amt = safe_float(tx.get("amount"))
            sign = "+" if amt > 0 else ""
            date_str = format_date(tx.get("created_at") or tx.get("timestamp"))
            desc = truncate_text(tx.get("description") or tx.get("type") or "Credit adjustment", 55)
            ref_id = safe_str(tx.get("reference_id")).strip()
            ref = f" (`{ref_id}`)" if ref_id else ""
            lines.append(f"• **{sign}{amt:,.2f} BOLTs** | `{date_str}` — {desc}{ref}")

        add_chunked_fields(
            embed=embed,
            field_title=f"Recent Transactions ({len(txs)} total)",
            lines=lines,
            max_len=1000,
            empty_message="*No transaction records found for this user.*",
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
            ),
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
            empty_message="*No promo codes issued to this user.*",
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
            description=f"**Currently Active Servers:** `{len(servers)}` | **Recorded Lifecycle Events:** `{len(history)}`",
        )

        if not servers:
            embed.add_field(name="Active Servers", value="*User currently has no active VPS instances.*", inline=False)
        else:
            for srv in servers[:6]:
                status_raw = safe_str(srv.get("status") or "in_use").lower()
                status_icon = (
                    "🟢 In Use"
                    if status_raw in ["in_use", "running", "active"]
                    else "🟡 Installing"
                    if "install" in status_raw
                    else "🔴 Suspended"
                    if "suspend" in status_raw
                    else "⚠️ Expired"
                    if "expire" in status_raw
                    else f"⚪ {status_raw.capitalize()}"
                )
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
            empty_message="*No server lifecycle events recorded.*",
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
            description="Detailed breakdown of Discord chat messages, server boosts, and invite conversions.",
        )

        discord_id = safe_str(disc.get("discord_id")).strip()
        user_tag = f"<@{discord_id}> (`{discord_id}`)" if discord_id else "Not Linked"
        embed.add_field(name="Discord Snowflake", value=user_tag, inline=False)

        messages_count = safe_int(stats.get("messages"))
        boosts_count = safe_int(stats.get("boosts"))
        embed.add_field(name="💬 Chat Activity", value=f"**Total Messages Tracked:**\n```\n{messages_count:,} messages\n```", inline=True)
        embed.add_field(name="🚀 Server Boosts", value=f"**Active Nitro Boosts:**\n```\n{boosts_count} boosts\n```", inline=True)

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
            inline=False,
        )

        user_id = u.get("id")
        if user_id:
            u_name = safe_str(u.get("name") or "User")
            u_email = safe_str(u.get("email") or "N/A")
            embed.add_field(
                name="🔗 Panel Sync Status",
                value=f"✅ Synced with Panel User ID `#{user_id}` ({u_name} | `{u_email}`)",
                inline=False,
            )
        else:
            embed.add_field(
                name="🔗 Panel Sync Status",
                value="⚠️ No panel account currently linked to this Discord ID.",
                inline=False,
            )
        embed.set_footer(text="Vertex Community Tracker | Anti-Cheat & Activity Module")
        return embed

    @discord.ui.button(label="Overview", style=discord.ButtonStyle.primary, emoji="📊", row=0)
    async def btn_overview(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._switch_tab(interaction, "overview", self.build_overview_embed)

    @discord.ui.button(label="Spending & Gains", style=discord.ButtonStyle.secondary, emoji="💳", row=0)
    async def btn_spending(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._switch_tab(interaction, "spending", self.build_spending_embed)

    @discord.ui.button(label="Promo Codes", style=discord.ButtonStyle.secondary, emoji="🎁", row=0)
    async def btn_promos(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._switch_tab(interaction, "promos", self.build_promos_embed)

    @discord.ui.button(label="Servers & History", style=discord.ButtonStyle.secondary, emoji="🖥️", row=0)
    async def btn_servers(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._switch_tab(interaction, "servers", self.build_servers_embed)

    @discord.ui.button(label="Discord Stats", style=discord.ButtonStyle.secondary, emoji="📡", row=0)
    async def btn_discord(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await self._switch_tab(interaction, "discord", self.build_discord_embed)

    @discord.ui.button(label="Lookup Transaction", style=discord.ButtonStyle.success, emoji="🔍", row=1)
    async def btn_lookup_tx(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        async def on_tx_submit(modal_interaction: discord.Interaction, tx_ref: str) -> None:
            await modal_interaction.response.defer(ephemeral=True)
            res = await panel_api.get_transaction_details(tx_ref)
            if not res.get("ok"):
                err_embed = discord.Embed(
                    title="❌ Transaction Not Found",
                    description=res.get("error", f"Could not find any transaction or server records matching `{tx_ref}`."),
                    color=0xEF4444,
                )
                await modal_interaction.followup.send(embed=err_embed, ephemeral=True)
                return
            await modal_interaction.followup.send(embed=build_transaction_embed(res), ephemeral=True)

        await interaction.response.send_modal(TransactionLookupModal(on_tx_submit))


class AdminInspectCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @app_commands.command(name="set_log_channel", description="Set the Discord channel for admin audit & action logs (Admin Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def set_log_channel(self, interaction: discord.Interaction, channel: discord.TextChannel) -> None:
        if not is_admin(interaction):
            await interaction.response.send_message("❌ Access Denied. This command is restricted to administrators.", ephemeral=True)
            return

        config.set_log_channel_id(channel.id)

        embed = discord.Embed(
            title="📋 Audit Log Channel Configured",
            description=(
                f"Admin action logs and promo code audit events will now be dispatched to {channel.mention} (`{channel.id}`).\n"
                "*Saved persistently across bot restarts.*"
            ),
            color=0x22C55E,
        )
        embed.set_footer(text="Vertex Admin Control Panel | Logging System")
        await interaction.response.send_message(embed=embed, ephemeral=True)

        test_embed = discord.Embed(
            title="📋 Vertex Audit Logging Channel Initialized",
            description=f"This channel has been designated as the active audit logging channel by {interaction.user.mention}.",
            color=0x3B82F6,
            timestamp=discord.utils.utcnow(),
        )
        test_embed.set_footer(text="Vertex Audit Logger")
        await log_to_channel(self.bot, test_embed)

    @app_commands.command(name="userinfo", description="View user balance, spending, owned servers & history (Staff / Admin)")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def userinfo_cmd(
        self,
        interaction: discord.Interaction,
        user: Optional[Union[discord.Member, discord.User]] = None,
        query: Optional[str] = None,
    ) -> None:
        if not is_staff_or_admin(interaction, self.bot):
            await interaction.response.send_message("❌ Access Denied. This command is restricted to staff and administrators.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        identifier = str(user.id) if user else (query.strip() if query else str(interaction.user.id))
        label = user.display_name if user else (query.strip() if query else interaction.user.display_name)

        data = await panel_api.get_user_history(identifier)
        if not data.get("ok"):
            embed = discord.Embed(
                title="❌ User Not Found",
                description=data.get("error", f"Could not find account or activity for `{identifier}`."),
                color=0xEF4444,
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        view = UserInfoView(admin_id=interaction.user.id, data=data, target_label=label)
        view.message = await interaction.followup.send(embed=view.build_overview_embed(), view=view, ephemeral=True, wait=True)

    @app_commands.command(name="txinfo", description="Inspect detailed server info & price for a transaction ID (Staff / Admin)")
    @app_commands.guild_only()
    @app_commands.default_permissions(manage_messages=True)
    async def txinfo_cmd(self, interaction: discord.Interaction, reference_id: str) -> None:
        if not is_staff_or_admin(interaction, self.bot):
            await interaction.response.send_message("❌ Access Denied. This command is restricted to staff and administrators.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        res = await panel_api.get_transaction_details(reference_id)
        if not res.get("ok"):
            err_embed = discord.Embed(
                title="❌ Transaction Not Found",
                description=res.get("error", f"Could not find any transaction or server records matching `{reference_id}`."),
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        await interaction.followup.send(embed=build_transaction_embed(res), ephemeral=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(AdminInspectCog(bot))
