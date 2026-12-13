"""
cogs/staff_discipline.py — CEO Staff Disciplinary Strikes & Audit (/staff-strike, /staff-audit)
"""
from __future__ import annotations

import time
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from utils.formatting import add_chunked_fields, escape_codeblock, format_date, format_discord_timestamp, safe_float, safe_int, truncate_text
from utils.permissions import enforce_ceo_with_alert, is_ceo_user


class StaffDisciplineCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    @app_commands.command(
        name="staff-strike",
        description="Issue a zero-tolerance disciplinary strike to a staff member (CEO Only)",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(
        staff="The staff member receiving the disciplinary strike",
        strike="Strike penalty tier",
        reason="Specific violation details / reason for punishment",
    )
    @app_commands.choices(
        strike=[
            app_commands.Choice(name="Strike 1: Formal Warning & Audit Record", value=1),
            app_commands.Choice(name="Strike 2: Force Kill Power & 4-Day Suspension of All VMs", value=2),
            app_commands.Choice(name="Strike 3: Staff Demotion & Permanent Hypervisor VM Wipe", value=3),
        ]
    )
    async def staff_strike(
        self,
        interaction: discord.Interaction,
        staff: Union[discord.Member, discord.User],
        strike: app_commands.Choice[int],
        reason: str,
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/staff-strike",
            slip_type="UNAUTHORIZED_STAFF_STRIKE_ATTEMPT",
            target=staff,
        ):
            return

        if is_ceo_user(staff, interaction.guild):
            await interaction.response.send_message("❌ Cannot issue disciplinary strikes to the CEO or Server Owner.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        strike_level = strike.value
        res = await panel_api.issue_staff_strike(
            staff_discord_id=str(staff.id),
            strike_level=strike_level,
            reason=reason,
            admin_discord_id=str(interaction.user.id),
        )

        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to record staff punishment."
            err_embed = discord.Embed(
                title="❌ Staff Punishment Execution Failed",
                description=f"Error executing disciplinary action against {staff.mention}:\n`{err_msg}`",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        action_taken = res.get("action_taken", "")
        vms_affected = safe_int(res.get("vms_affected", 0))
        suspended_until = res.get("suspended_until")

        removed_roles: list[str] = []
        if strike_level == 3 and isinstance(staff, discord.Member) and interaction.guild:
            roles_to_strip = [
                r
                for r in staff.roles
                if r != interaction.guild.default_role
                and (
                    r.permissions.administrator
                    or r.permissions.manage_guild
                    or r.permissions.manage_channels
                    or r.permissions.kick_members
                    or r.permissions.ban_members
                    or r.permissions.manage_messages
                    or any(k in r.name.lower() for k in ["admin", "staff", "mod", "support", "helper", "team", "manager", "management"])
                )
            ]
            if roles_to_strip:
                strike_reason = f"Disciplinary Strike 3 by CEO {interaction.user}: {reason}"
                try:
                    await staff.remove_roles(*roles_to_strip, reason=strike_reason)
                    removed_roles = [f"`{r.name}`" for r in roles_to_strip]
                except Exception:
                    for r in roles_to_strip:
                        try:
                            await staff.remove_roles(r, reason=strike_reason)
                            removed_roles.append(f"`{r.name}`")
                        except Exception as re_err:
                            print(f"[staff-strike-3] Failed removing role {r.name}: {re_err}")

        dm_sent = False
        try:
            if strike_level == 1:
                dm_embed = discord.Embed(
                    title="⚠️ FORMAL DISCIPLINARY WARNING // STRIKE 1",
                    description=(
                        "You have been issued a formal disciplinary warning under the **Vertex Zero-Tolerance Anti-Abuse Policy**.\n\n"
                        "**Infraction Details:**\n"
                        f"• **Reason:** {reason}\n"
                        "• **Enforced By:** Vertex Executive Leadership\n\n"
                        "**CRITICAL NOTICE — ZERO WARNING ON UPCOMING ACTIONS:**\n"
                        "Every single slip-up costs automatic, immediate punishment with zero grace:\n"
                        "• **Strike 2:** All your VPS instances will be forcefully stopped and suspended for **4 full days (96 hours)**.\n"
                        "• **Strike 3:** Immediate staff termination, stripping of all roles/panel access, and instant permanent VM deletion on the spot."
                    ),
                    color=0xF59E0B,
                    timestamp=discord.utils.utcnow(),
                )
            elif strike_level == 2:
                until_str = (
                    format_discord_timestamp(suspended_until, style="F", default=f"<t:{int(time.time() + 345600)}:F>", relative=False)
                    if suspended_until
                    else f"<t:{int(time.time() + 345600)}:F>"
                )
                dm_embed = discord.Embed(
                    title="🚨 DISCIPLINARY SUSPENSION // STRIKE 2 ENFORCED",
                    description=(
                        "Due to repeated protocol violations or abuse, **Strike 2** has been applied to your account with **ZERO WARNING**.\n\n"
                        "**Penalties Applied Immediately:**\n"
                        f"• **Virtual Machines Suspended:** All {vms_affected} VPS instances owned by you have been forcefully stopped and suspended for **4 full days**.\n"
                        f"• **Panel Access:** Restricted until {until_str}.\n"
                        f"• **Reason:** {reason}\n"
                        "• **Enforced By:** Vertex Executive Leadership\n\n"
                        "**FINAL WARNING:**\n"
                        "Any further infraction will immediately trigger **Strike 3**: Instant staff demotion and permanent wipe of all your virtual machines from hypervisors and database on the spot."
                    ),
                    color=0xDC2626,
                    timestamp=discord.utils.utcnow(),
                )
            else:
                dm_embed = discord.Embed(
                    title="🛑 STAFF TERMINATION & VM WIPE // STRIKE 3 EXECUTED",
                    description=(
                        "You have accumulated 3 disciplinary strikes. In accordance with zero-tolerance policy, your staff affiliation has been **PERMANENTLY TERMINATED**.\n\n"
                        "**Immediate Actions Executed:**\n"
                        "• Staff & Administrative roles removed in Discord.\n"
                        "• Panel root administrator privileges revoked.\n"
                        "• **All owned virtual machines permanently wiped** from hypervisors (Proxmox VE) and database on the spot.\n\n"
                        f"**Reason:** {reason}\n"
                        "**Enforced By:** Vertex Executive Leadership"
                    ),
                    color=0x7F1D1D,
                    timestamp=discord.utils.utcnow(),
                )
            dm_embed.set_footer(text="Vertex Zero-Tolerance Disciplinary System")
            await staff.send(embed=dm_embed)
            dm_sent = True
        except Exception as dme:
            print(f"[staff-strike] Could not DM staff {staff.id}: {dme}")

        colors = {1: 0xF59E0B, 2: 0xDC2626, 3: 0x7F1D1D}
        titles = {
            1: "⚠️ Strike 1 (Formal Warning) Recorded",
            2: "🚨 Strike 2 (4-Day VM Suspension) Executed",
            3: "🛑 Strike 3 (Staff Demotion & Instant VM Wipe) Executed",
        }
        confirm_embed = discord.Embed(
            title=titles.get(strike_level, "Disciplinary Strike Recorded"),
            description=f"Zero-tolerance disciplinary strike successfully executed against {staff.mention}.",
            color=colors.get(strike_level, 0xEF4444),
            timestamp=discord.utils.utcnow(),
        )
        confirm_embed.add_field(name="Disciplined Staff", value=f"{staff.mention} (`{staff.id}`)", inline=True)
        confirm_embed.add_field(name="Strike Tier", value=f"**Strike {strike_level} / 3**", inline=True)
        confirm_embed.add_field(name="Action Executed", value=f"`{action_taken}`", inline=False)
        if vms_affected > 0:
            confirm_embed.add_field(name="VMs Affected", value=f"**{vms_affected} instance(s)**", inline=True)
        if suspended_until:
            confirm_embed.add_field(name="Suspended Until", value=format_discord_timestamp(suspended_until, style="f", default=str(suspended_until)), inline=True)
        if removed_roles:
            confirm_embed.add_field(name="Discord Roles Stripped", value=truncate_text(", ".join(removed_roles), 1000), inline=False)
        confirm_embed.add_field(name="Reason", value=f"```{escape_codeblock(truncate_text(reason, 900))}```", inline=False)
        confirm_embed.add_field(name="Direct Message", value="✅ Delivered to staff member" if dm_sent else "⚠️ Recipient DMs closed (action executed)", inline=True)
        confirm_embed.set_footer(text="Vertex Executive Disciplinary Board")
        await interaction.followup.send(embed=confirm_embed, ephemeral=True)

    @app_commands.command(
        name="staff-audit",
        description="Inspect staff disciplinary strikes, issued promo codes, and activity logs (CEO Only)",
    )
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(staff="Optional specific staff member to inspect (leave empty for global overview)")
    async def staff_audit(
        self,
        interaction: discord.Interaction,
        staff: Optional[Union[discord.Member, discord.User]] = None,
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/staff-audit",
            slip_type="UNAUTHORIZED_STAFF_AUDIT_ATTEMPT",
            target=staff,
        ):
            return

        await interaction.response.defer(ephemeral=True)
        res = await panel_api.get_staff_audit(discord_id=str(staff.id) if staff else None)
        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to retrieve staff audit records."
            await interaction.followup.send(f"❌ Error: {err_msg}", ephemeral=True)
            return

        strikes = res.get("strikes") or []
        promos = res.get("promos_issued") or []
        recent_actions = res.get("recent_actions") or []

        embed = discord.Embed(
            title="📋 Vertex Staff Disciplinary & Reward Audit",
            color=0x3B82F6,
            timestamp=discord.utils.utcnow(),
        )

        if staff:
            embed.description = f"Audit inspection for staff member: {staff.mention} (`{staff.id}`)."
            embed.add_field(
                name="⚖️ Disciplinary Strikes on Record",
                value=f"**Total Strikes:** `{len(strikes)}` | **Highest Strike Level:** `{max([s.get('strike_level', 0) for s in strikes], default=0)}`",
                inline=False,
            )
        else:
            embed.description = "Global inspection of recent staff disciplinary enforcement and promo issuances across the panel."
            embed.add_field(name="⚖️ Total Logged Strikes", value=f"**Recent Punishments Logged:** `{len(strikes)}`", inline=False)

        strike_lines = []
        for s in strikes[:5]:
            lvl = s.get("strike_level")
            rsn = truncate_text(s.get("reason") or "No reason provided", 110)
            by_raw = str(s.get("issued_by_discord_id") or "").strip()
            by_str = f"<@{by_raw}>" if by_raw.isdigit() else "`CEO`"
            date_str = format_date(s.get("created_at"), default="Recent")
            target_id = str(s.get("staff_discord_id") or "").strip()
            target_str = f"<@{target_id}>" if (not staff and target_id.isdigit()) else ""
            strike_lines.append(f"• **Strike {lvl}** {target_str} — *{rsn}*\n  └ Issued by {by_str} on `{date_str}`")

        add_chunked_fields(
            embed,
            "🚨 Disciplinary Strike Records",
            strike_lines,
            max_len=1000,
            empty_message="✅ Clean Record: No disciplinary strikes logged.",
        )

        if promos:
            promo_lines = []
            for p in promos[:5]:
                code = p.get("code")
                amt = safe_float(p.get("amount", 0))
                if p.get("revoked"):
                    status_label = "Revoked"
                elif p.get("claimed_at") or p.get("used"):
                    status_label = "Claimed"
                else:
                    status_label = "Unclaimed"
                date_str = format_date(p.get("created_at"), default="Recent")
                creator_id = str(p.get("creator_discord_id") or "").strip()
                issuer = f"<@{creator_id}>" if (not staff and creator_id.isdigit()) else ""
                promo_lines.append(f"• `{code}` (`⚡ {amt:,.0f} BOLTs`) [{status_label}] {issuer}\n  └ Created: `{date_str}`")
            add_chunked_fields(embed, "🎫 Recent Promo Codes Issued by Staff", promo_lines, max_len=1000)

        if recent_actions:
            action_lines = []
            for act in recent_actions[:5]:
                desc = truncate_text(act.get("description") or "Administrative action", 120)
                date_str = format_date(act.get("created_at"), default="Recent")
                action_lines.append(f"• `{date_str}` — {desc}")
            add_chunked_fields(embed, "📜 Recent Activity Ledger", action_lines, max_len=1000)

        embed.add_field(
            name="⚠️ Disciplinary Policy Reference",
            value=(
                "**Vertex Anti-Abuse Zero-Tolerance Policy:**\n"
                "• **Strike 1:** Formal Warning recorded in ledger\n"
                "• **Strike 2:** 4-Day Force Kill & Suspension of all VMs\n"
                "• **Strike 3:** Demotion & Instant VM wipe on the spot (Zero Warning)"
            ),
            inline=False,
        )
        embed.set_footer(text="Vertex Staff Audit Engine")
        await interaction.followup.send(embed=embed, ephemeral=True)


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(StaffDisciplineCog(bot))
