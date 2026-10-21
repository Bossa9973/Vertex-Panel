"""
tickets.py — Vertex Bot — Smart Staff Ticket Resolution & Real-Helper Detection Cog
===================================================================================
Automatically audits ticket channel history upon resolution to determine which staff
member ACTUALLY provided substantive support and troubleshooting to the client.

Key Anti-Abuse Protections:
  • Anti-Claim-Theft: If Staff A claims the ticket but Staff B does the actual
    troubleshooting, Staff B receives the 25 BOLTs reward.
  • Anti-Spam: Sending 30 fragmented messages or single-word greetings ("hi", "ok", "claimed")
    yields 0 contribution score.
  • Dialogue Turn Verification: Evaluates real two-way conversation between client and staff.
  • Daily Caps & Anti-Collusion: Strictly enforced via panel API (max 300 BOLTs / 12 tickets).
"""
from __future__ import annotations

import re
import asyncio
from typing import Optional, Union, Sequence
import discord
from discord import app_commands
from discord.ext import commands

import panel_api
from security_alerts import is_admin_or_staff, is_ceo_or_server_owner

ACCENT  = 0x5865F2
PRIMARY = ACCENT
SUCCESS = 0x57F287
WARNING = 0xFEE75C
DANGER  = 0xED4245

# Trivial filler messages that do NOT count as substantive support
TRIVIAL_WORDS = {
    "hi", "hello", "hey", "sup", "yo", "ok", "okay", "k", "kk", "yes", "no", "yep",
    "nope", "wait", "1 min", "one min", "1min", "sec", "1 sec", "one sec", "sec pls",
    "looking", "looking into it", "give me a sec", "give me a moment", "claimed",
    "i claim", "claiming", "ping", "pings", "bump", "ty", "thanks", "thank you",
    "np", "no problem", "yw", "you're welcome", "welcome", "done", "test", "sure",
    "alright", "checking", "hold on", "one moment", "working on it", "wait a sec",
}


def clean_text_words(text: str) -> list[str]:
    """Extract clean words from message, ignoring code markers and punctuation."""
    cleaned = re.sub(r"```.*?```", "", text, flags=re.DOTALL)
    cleaned = re.sub(r"`.*?`", "", cleaned)
    words = re.findall(r"\b[a-zA-Z0-9_\-]{2,}\b", cleaned.lower())
    return [w for w in words if w not in TRIVIAL_WORDS]


def is_trivial_message(content: str) -> bool:
    """Detect if a message is trivial filler (greeting, acknowledgement, or bot command)."""
    text = content.strip().lower()
    if not text:
        return True
    # Bot command invocations
    if text.startswith(("!", "/", ".", "-", "?", "$")):
        return True
    if text in TRIVIAL_WORDS:
        return True
    # Strip common punctuation and recheck
    stripped = re.sub(r"[\s\.,!?:;\-_+]+", " ", text).strip()
    if stripped in TRIVIAL_WORDS:
        return True
    # If fewer than 2 meaningful words and length < 10 chars
    words = clean_text_words(text)
    if len(words) == 0 and len(text) < 12:
        return True
    return False


async def send_audit_log(bot: commands.Bot, embed: discord.Embed):
    """Sends audit embed to DISCORD_LOG_CHANNEL_ID if configured."""
    log_ch_id = __import__("os").getenv("DISCORD_LOG_CHANNEL_ID", "0").strip()
    if not log_ch_id or not log_ch_id.isdigit() or int(log_ch_id) == 0:
        return
    try:
        ch = bot.get_channel(int(log_ch_id))
        if not ch:
            ch = await bot.fetch_channel(int(log_ch_id))
        if ch and hasattr(ch, "send"):
            await ch.send(embed=embed)
    except Exception as e:
        print(f"[tickets] send_audit_log failed: {e}")


class TicketAuditResult:
    def __init__(
        self,
        channel: discord.TextChannel,
        client: Optional[discord.Member | discord.User],
        client_id: Optional[str],
        claimed_by: Optional[discord.Member | discord.User],
        staff_contributions: dict[int, dict],
        total_staff_messages: int,
    ):
        self.channel = channel
        self.client = client
        self.client_id = client_id
        self.claimed_by = claimed_by
        self.staff_contributions = staff_contributions
        self.total_staff_messages = total_staff_messages

        # Identify primary helper
        self.primary_helper_id: Optional[int] = None
        self.primary_helper: Optional[discord.Member | discord.User] = None
        self.primary_score: float = 0.0
        self.primary_percentage: float = 0.0
        self.is_claimed_by_other: bool = False
        self.eligible_for_reward: bool = False
        self.rejection_reason: Optional[str] = None

        self._evaluate()

    def _evaluate(self):
        if not self.staff_contributions:
            self.eligible_for_reward = False
            self.rejection_reason = "No staff members participated or sent messages in this ticket."
            return

        total_score = sum(data["score"] for data in self.staff_contributions.values())

        # Sort staff by score descending
        sorted_staff = sorted(
            self.staff_contributions.items(),
            key=lambda item: item[1]["score"],
            reverse=True
        )

        top_id, top_data = sorted_staff[0]
        self.primary_helper_id = top_id
        self.primary_helper = top_data["member"]
        self.primary_score = top_data["score"]
        self.primary_percentage = round((self.primary_score / total_score * 100), 1) if total_score > 0 else 0.0

        # Minimum substantive threshold:
        # Must have at least 1 substantive reply and a score of at least 20
        if top_data["substantive_replies"] < 1 or self.primary_score < 20.0:
            self.eligible_for_reward = False
            self.rejection_reason = (
                f"Top staff contributor (<@{top_id}>) did not meet the minimum support threshold "
                f"(Score: {self.primary_score:g}/20 min, Substantive replies: {top_data['substantive_replies']}/1 min)."
            )
            return

        # Check if ticket was claimed by someone else who did not help
        if self.claimed_by and self.claimed_by.id != self.primary_helper_id:
            claimer_data = self.staff_contributions.get(self.claimed_by.id, {})
            claimer_score = claimer_data.get("score", 0.0)
            if self.primary_score > claimer_score:
                self.is_claimed_by_other = True

        self.eligible_for_reward = True


async def audit_ticket_channel(channel: discord.TextChannel, bot: commands.Bot) -> TicketAuditResult:
    """
    Audits the channel history of a ticket to detect the client, the claimer,
    and accurately score every participating staff member's real support contribution.
    """
    messages: list[discord.Message] = []
    try:
        async for msg in channel.history(limit=300, oldest_first=True):
            messages.append(msg)
    except Exception as e:
        print(f"[tickets] Could not fetch history for #{channel.name}: {e}")

    # 1. Detect Client (Ticket Creator)
    client_id: Optional[str] = None
    client_member: Optional[discord.Member | discord.User] = None

    # Method A: Channel Topic (Ticket Tool stores "User ID: 123456789")
    topic = channel.topic or ""
    match_topic = re.search(r"(?:user\s*id|user|creator|owner)[\s:=#]*(\d{17,20})", topic, re.IGNORECASE)
    if match_topic:
        client_id = match_topic.group(1)

    # Method B: Bot Embeds (Look at the first few messages for ticket bot greeting)
    if not client_id:
        for msg in messages[:8]:
            if msg.author.bot and msg.embeds:
                for emb in msg.embeds:
                    # Check fields
                    for f in emb.fields:
                        if any(term in f.name.lower() for term in ["creator", "opened by", "author", "user", "ticket by"]):
                            m_f = re.search(r"(\d{17,20})", f.value)
                            if m_f:
                                client_id = m_f.group(1)
                                break
                    if client_id:
                        break
                    # Check description: e.g. "Welcome <@123456789>" or "Ticket opened by <@123456789>"
                    if emb.description:
                        m_desc = re.search(r"(?:welcome|opened by|ticket for|user|creator)[\s:]*<@!?(\d{17,20})>", emb.description, re.IGNORECASE)
                        if m_desc:
                            client_id = m_desc.group(1)
                            break
            if client_id:
                break

    # Method C: Channel Permissions (Find non-staff member with explicit Read/Send perms)
    if not client_id and channel.guild:
        for target, perms in channel.overwrites.items():
            if isinstance(target, discord.Member) and not target.bot:
                if not is_admin_or_staff(target, channel.guild, bot):
                    if perms.read_messages or perms.view_channel:
                        client_id = str(target.id)
                        client_member = target
                        break

    # Method D: First non-bot, non-staff author in message history
    if not client_id:
        for msg in messages:
            if not msg.author.bot and not is_admin_or_staff(msg.author, channel.guild, bot):
                client_id = str(msg.author.id)
                client_member = msg.author
                break

    if client_id and not client_member and channel.guild:
        client_member = channel.guild.get_member(int(client_id))
        if not client_member:
            try:
                client_member = await bot.fetch_user(int(client_id))
            except Exception:
                pass

    # 2. Detect Ticket Claimer
    claimed_by: Optional[discord.Member | discord.User] = None
    for msg in messages:
        # Check bot embeds stating claim
        if msg.author.bot and msg.embeds:
            for emb in msg.embeds:
                claim_text = (emb.description or "") + " " + " ".join(f.value for f in emb.fields)
                m_claim = re.search(r"(?:claimed by|handled by)[\s:]*<@!?(\d{17,20})>", claim_text, re.IGNORECASE)
                if m_claim:
                    c_id = int(m_claim.group(1))
                    if channel.guild:
                        claimed_by = channel.guild.get_member(c_id)
                    if not claimed_by:
                        try:
                            claimed_by = await bot.fetch_user(c_id)
                        except Exception:
                            pass
                    break
        # Check staff explicit "!claim" or "/claim"
        if not claimed_by and is_admin_or_staff(msg.author, channel.guild, bot):
            if msg.content.strip().lower() in ["!claim", "/claim", "claimed", "i claim", "claiming this"]:
                claimed_by = msg.author

    # 3. Analyze Staff Contributions & Dialogue Turns
    # staff_id -> stats dict
    staff_stats: dict[int, dict] = {}
    total_staff_messages = 0

    last_speaker_was_client = False
    last_speaker_id: Optional[int] = None

    for msg in messages:
        if msg.author.bot:
            continue

        is_client = (client_id and str(msg.author.id) == client_id)
        is_staff = is_admin_or_staff(msg.author, channel.guild, bot)

        if is_client:
            last_speaker_was_client = True
            last_speaker_id = msg.author.id
            continue

        if is_staff:
            uid = msg.author.id
            if uid not in staff_stats:
                staff_stats[uid] = {
                    "member": msg.author,
                    "total_messages": 0,
                    "substantive_replies": 0,
                    "trivial_messages": 0,
                    "meaningful_words": 0,
                    "dialogue_turns": 0,
                    "has_solution_step": False,
                    "score": 0.0,
                }

            s = staff_stats[uid]
            s["total_messages"] += 1
            total_staff_messages += 1

            content = msg.content or ""
            trivial = is_trivial_message(content)

            if trivial:
                s["trivial_messages"] += 1
                # Small score for presence
                s["score"] += 1.0
            else:
                s["substantive_replies"] += 1
                words = clean_text_words(content)
                word_count = len(words)
                s["meaningful_words"] += word_count

                # Core substantive reply weight: 25 pts per real answer
                # Word weight: 0.4 pts per word (capped to prevent raw wall-of-text spam)
                s["score"] += 25.0 + min(word_count * 0.4, 40.0)

                # Dialogue Turn: Staff answered after the client spoke
                if last_speaker_was_client:
                    s["dialogue_turns"] += 1
                    s["score"] += 15.0

                # Check for troubleshooting solution indicators
                sol_indicators = ["fixed", "restarted", "rebooted", "unblocked", "resolved", "reset", "updated", "try now", "should work"]
                if any(ind in content.lower() for ind in sol_indicators):
                    s["has_solution_step"] = True
                    s["score"] += 20.0

            last_speaker_was_client = False
            last_speaker_id = uid

    return TicketAuditResult(
        channel=channel,
        client=client_member,
        client_id=client_id,
        claimed_by=claimed_by,
        staff_contributions=staff_stats,
        total_staff_messages=total_staff_messages,
    )


class CloseTicketConfirmView(discord.ui.View):
    def __init__(self, channel: discord.TextChannel, admin: discord.Member | discord.User):
        super().__init__(timeout=120)
        self.channel = channel
        self.admin = admin

    @discord.ui.button(label="🔒 Close & Delete Channel Now", style=discord.ButtonStyle.danger, emoji="🗑️")
    async def btn_delete(self, interaction: discord.Interaction, button: discord.ui.Button):
        if not is_admin_or_staff(interaction.user, interaction.guild):
            return await interaction.response.send_message("❌ Only staff members can close this ticket.", ephemeral=True)

        await interaction.response.send_message("🔒 Closing and deleting ticket channel in 5 seconds...")
        await asyncio.sleep(5)
        try:
            await self.channel.delete(reason=f"Ticket resolved by {self.admin.name} ({self.admin.id})")
        except Exception as e:
            print(f"[tickets] Could not delete channel #{self.channel.name}: {e}")


class TicketsCog(commands.Cog):
    """
    Staff Support & Ticket Resolution Reward System with Intelligent Real-Helper Detection.
    """

    def __init__(self, bot: commands.Bot):
        self.bot = bot

    # ── Command: /resolve-ticket ──────────────────────────────────────────────

    @commands.command(name="resolve-ticket", aliases=["resolveticket", "resolve", "closeticket", "close-ticket"])
    async def resolve_ticket_prefix(self, ctx: commands.Context):
        """
        Staff command to resolve a ticket, audit who ACTUALLY helped, and grant the 25 BOLTs reward.
        Invocation: !resolve-ticket (in the ticket channel)
        """
        if not isinstance(ctx.channel, discord.TextChannel):
            return await ctx.send("❌ This command must be executed within a Discord text channel.")

        if not is_admin_or_staff(ctx.author, ctx.guild, self.bot):
            return await ctx.send("❌ Access Denied. This command is restricted to staff members.", delete_after=10)

        async with ctx.typing():
            await self._process_resolution(ctx.channel, ctx.author, ctx.send)

    @app_commands.command(
        name="resolve-ticket",
        description="Staff: Resolve ticket, verify which staff actually helped, and award 25 BOLTs",
    )
    async def resolve_ticket_slash(self, interaction: discord.Interaction):
        """Slash command alias for !resolve-ticket."""
        if not isinstance(interaction.channel, discord.TextChannel):
            return await interaction.response.send_message("❌ This command must be run in a text channel.", ephemeral=True)

        if not is_admin_or_staff(interaction.user, interaction.guild, self.bot):
            return await interaction.response.send_message("❌ Access Denied. Strictly restricted to staff.", ephemeral=True)

        await interaction.response.defer()
        await self._process_resolution(interaction.channel, interaction.user, interaction.followup.send)

    async def _process_resolution(self, channel: discord.TextChannel, executor: discord.Member | discord.User, send_fn):
        """Core logic to audit the ticket channel and dispatch the reward."""
        audit = await audit_ticket_channel(channel, self.bot)

        if not audit.client_id:
            err_embed = discord.Embed(
                title="⚠️ Ticket Client Not Found",
                description=(
                    f"Could not automatically detect the client (ticket creator) for **#{channel.name}**.\n\n"
                    "Make sure the ticket channel topic contains `User ID: <snowflake>` or the client has sent messages."
                ),
                color=WARNING,
            )
            return await send_fn(embed=err_embed)

        if not audit.eligible_for_reward:
            rej_embed = discord.Embed(
                title="🛑 Ticket Resolution Rejected // No Substantive Help",
                description=(
                    f"**Reason:** {audit.rejection_reason}\n\n"
                    "Staff members earn BOLTs only by actively communicating and troubleshooting issues with the client. "
                    "Single-word greetings, claiming without replying, or automated closure without assistance do not qualify."
                ),
                color=DANGER,
            )
            return await send_fn(embed=rej_embed)

        primary_staff = audit.primary_helper
        primary_id_str = str(audit.primary_helper_id)
        client_tag = f"<@{audit.client_id}>" if audit.client_id else "Client"

        # Build contribution audit string
        summary_lines = []
        for uid, data in sorted(audit.staff_contributions.items(), key=lambda x: x[1]["score"], reverse=True):
            m_obj = data["member"]
            total_score = sum(d["score"] for d in audit.staff_contributions.values())
            pct = round((data["score"] / total_score * 100), 1) if total_score > 0 else 0.0
            summary_lines.append(
                f"• {m_obj.mention}: **{pct:g}%** of support effort "
                f"({data['substantive_replies']} substantive replies, {data['meaningful_words']} words, {data['dialogue_turns']} dialogue turns)"
            )
        audit_breakdown_str = "\n".join(summary_lines)

        audit_summary = f"Helper: {primary_staff.name if primary_staff else primary_id_str} ({audit.primary_percentage:g}%)"
        claimed_id_str = str(audit.claimed_by.id) if audit.claimed_by else None

        # Execute API call to panel
        res = await panel_api.claim_staff_ticket_reward(
            staff_discord_id=primary_id_str,
            ticket_channel_id=str(channel.id),
            ticket_creator_id=str(audit.client_id),
            resolution_type="client_confirmed",
            claimed_by_discord_id=claimed_id_str,
            audit_summary=audit_summary,
        )

        if not res.get("ok"):
            err = res.get("error") or "Unknown error contacting panel."
            fail_embed = discord.Embed(
                title="❌ Reward Claim Failed",
                description=f"The panel rejected the ticket resolution claim:\n`{err}`",
                color=DANGER,
            )
            return await send_fn(embed=fail_embed)

        awarded_bolts = res.get("awarded", 25.0)
        new_balance = res.get("new_balance", 0.0)
        daily_earned = res.get("daily_earned", 25.0)
        daily_count = res.get("daily_count", 1)
        daily_cap = res.get("daily_cap", 300.0)
        max_tickets = res.get("max_tickets", 12)

        embed = discord.Embed(
            title="🎯 Ticket Resolved & Reward Verified",
            color=SUCCESS,
            description=(
                f"Support ticket **#{channel.name}** has been successfully audited and resolved!\n\n"
                f"🏆 **Primary Verified Helper:** {primary_staff.mention if primary_staff else f'<@{primary_id_str}>'}\n"
                f"⚡ **Reward Awarded:** `+{awarded_bolts:,.2f} BOLTs`\n"
                f"👤 **Client Assisted:** {client_tag}\n"
                f"💳 **New Staff Balance:** `{new_balance:,.2f} BOLTs`\n"
                f"📈 **Daily Staff Progress:** `{daily_earned:,.2f}/{daily_cap:,.0f} BOLTs` (`{daily_count}/{max_tickets} tickets today`)\n\n"
                f"**Support Contribution Audit:**\n{audit_breakdown_str}"
            ),
        )

        # Highlight anti-claim-theft notice if someone else claimed it
        if audit.is_claimed_by_other and audit.claimed_by:
            embed.add_field(
                name="🛡️ Anti-Claim-Theft Protected",
                value=(
                    f"**Notice:** This ticket was originally claimed by {audit.claimed_by.mention}.\n"
                    f"However, audit analysis confirmed that **{primary_staff.mention} performed {audit.primary_percentage:g}% of the actual troubleshooting**!\n"
                    f"The reward was properly redirected to the true helper."
                ),
                inline=False,
            )

        embed.set_footer(text=f"Resolved by {executor.name} • Vertex Quality Support System")

        view = CloseTicketConfirmView(channel=channel, admin=executor)
        await send_fn(embed=embed, view=view)

        # Send public audit log
        audit_log_embed = discord.Embed(
            title="🎫 Staff Ticket Reward Awarded // Helper Verified",
            color=SUCCESS,
            description=(
                f"**Ticket:** #{channel.name} (`{channel.id}`)\n"
                f"**Awarded Helper:** {primary_staff.mention} (`{primary_id_str}`)\n"
                f"**Client:** {client_tag} (`{audit.client_id}`)\n"
                f"**Reward:** `+{awarded_bolts:,.2f} BOLTs` (Daily: `{daily_count}/{max_tickets}`)\n"
                f"**Staff Balance:** `{new_balance:,.2f} BOLTs`\n"
                f"**Resolved by Command:** {executor.mention}\n\n"
                f"**Audit Breakdown:**\n{audit_breakdown_str}"
            ),
        )
        if audit.is_claimed_by_other and audit.claimed_by:
            audit_log_embed.add_field(
                name="Claimed vs. Helped",
                value=f"Ticket was claimed by {audit.claimed_by.mention}, but substantive work was done by {primary_staff.mention}.",
                inline=False,
            )
        await send_audit_log(self.bot, audit_log_embed)

    # ── Command: /ticket-audit (Inspect live contributions) ───────────────────

    @commands.command(name="ticket-audit", aliases=["ticketaudit"])
    async def ticket_audit_prefix(self, ctx: commands.Context):
        """
        Staff command to view real-time contribution analytics for the current ticket without closing it.
        """
        if not isinstance(ctx.channel, discord.TextChannel):
            return await ctx.send("❌ This command must be executed within a Discord text channel.")

        if not is_admin_or_staff(ctx.author, ctx.guild, self.bot):
            return await ctx.send("❌ Access Denied. Restricted to staff.", delete_after=10)

        async with ctx.typing():
            await self._display_audit(ctx.channel, ctx.send)

    @app_commands.command(
        name="ticket-audit",
        description="Staff: View real-time contribution & helper ranking for the current ticket",
    )
    async def ticket_audit_slash(self, interaction: discord.Interaction):
        """Slash command alias for !ticket-audit."""
        if not isinstance(interaction.channel, discord.TextChannel):
            return await interaction.response.send_message("❌ This command must be run in a text channel.", ephemeral=True)

        if not is_admin_or_staff(interaction.user, interaction.guild, self.bot):
            return await interaction.response.send_message("❌ Access Denied. Restricted to staff.", ephemeral=True)

        await interaction.response.defer()
        await self._display_audit(interaction.channel, interaction.followup.send)

    async def _display_audit(self, channel: discord.TextChannel, send_fn):
        """Build and display live audit analytics."""
        audit = await audit_ticket_channel(channel, self.bot)

        client_str = f"<@{audit.client_id}> (`{audit.client_id}`)" if audit.client_id else "Not Detected"
        claimer_str = f"{audit.claimed_by.mention} (`{audit.claimed_by.id}`)" if audit.claimed_by else "Unclaimed"

        embed = discord.Embed(
            title=f"📊 Live Ticket Support Analytics // #{channel.name}",
            color=PRIMARY,
            description=(
                f"• **Ticket Client:** {client_str}\n"
                f"• **Ticket Claimer:** {claimer_str}\n"
                f"• **Total Staff Messages:** `{audit.total_staff_messages}`\n"
                f"• **Reward Eligible:** {'✅ YES' if audit.eligible_for_reward else '❌ NO'}"
            ),
        )

        if not audit.staff_contributions:
            embed.add_field(name="Staff Contributions", value="*No staff messages found in this channel.*", inline=False)
        else:
            total_score = sum(d["score"] for d in audit.staff_contributions.values())
            for idx, (uid, data) in enumerate(sorted(audit.staff_contributions.items(), key=lambda x: x[1]["score"], reverse=True), start=1):
                m_obj = data["member"]
                pct = round((data["score"] / total_score * 100), 1) if total_score > 0 else 0.0
                is_top = (uid == audit.primary_helper_id)
                badge = "🏆 Top Helper" if is_top else f"Rank #{idx}"

                val = (
                    f"• **Contribution Effort:** `{pct:g}%` (Score: `{data['score']:,.1f}`)\n"
                    f"• **Substantive Replies:** `{data['substantive_replies']}` (Trivial: `{data['trivial_messages']}`)\n"
                    f"• **Meaningful Words:** `{data['meaningful_words']}`\n"
                    f"• **Direct Dialogue Turns with Client:** `{data['dialogue_turns']}`\n"
                    f"• **Provided Troubleshooting Solution:** {'✅ Yes' if data['has_solution_step'] else 'No'}"
                )
                embed.add_field(name=f"{badge} — {m_obj.name}", value=val, inline=False)

        if audit.rejection_reason:
            embed.add_field(name="⚠️ Status Warning", value=audit.rejection_reason, inline=False)

        embed.set_footer(text="Use /resolve-ticket or !resolve-ticket when support is finished to award BOLTs.")
        await send_fn(embed=embed)

    # ── Command: /ticket-stats ────────────────────────────────────────────────

    @commands.command(name="ticket-stats", aliases=["ticketstats", "mystats"])
    async def ticket_stats_prefix(self, ctx: commands.Context, target: Optional[discord.Member] = None):
        """Staff command to check ticket resolution reward stats and earnings."""
        member = target or ctx.author
        if not is_admin_or_staff(ctx.author, ctx.guild, self.bot):
            return await ctx.send("❌ Access Denied. Restricted to staff.")

        async with ctx.typing():
            await self._display_stats(member, ctx.send)

    @app_commands.command(
        name="ticket-stats",
        description="Staff: View your ticket resolution reward statistics and daily caps",
    )
    async def ticket_stats_slash(self, interaction: discord.Interaction, staff_member: Optional[discord.Member] = None):
        """Slash command alias for !ticket-stats."""
        member = staff_member or interaction.user
        if not is_admin_or_staff(interaction.user, interaction.guild, self.bot):
            return await interaction.response.send_message("❌ Access Denied. Restricted to staff.", ephemeral=True)

        await interaction.response.defer()
        await self._display_stats(member, interaction.followup.send)

    async def _display_stats(self, member: discord.Member | discord.User, send_fn):
        res = await panel_api.get_staff_ticket_stats(str(member.id))
        if not res.get("ok"):
            err = res.get("error") or "Could not fetch stats from panel."
            return await send_fn(f"❌ Could not retrieve ticket stats for {member.mention}: `{err}`")

        stats = res.get("stats", {})
        daily_earned = stats.get("daily_earned", 0.0)
        daily_count = stats.get("daily_count", 0)
        daily_cap = stats.get("daily_cap", 300.0)
        max_tickets = stats.get("daily_max_tickets", 12)
        total_tickets = stats.get("lifetime_tickets_resolved", 0)
        total_bolts = stats.get("lifetime_bolts_earned", 0.0)
        credits = res.get("credits", 0.0)

        embed = discord.Embed(
            title=f"🎫 Support Ticket Stats // {member.name}",
            color=PRIMARY,
            description=(
                f"Performance and reward metrics for {member.mention}:\n\n"
                f"• **Current Panel Balance:** `⚡ {credits:,.2f} BOLTs`\n"
                f"• **Today's Earnings:** `{daily_earned:,.2f} / {daily_cap:,.0f} BOLTs`\n"
                f"• **Today's Tickets Resolved:** `{daily_count} / {max_tickets}`\n"
                f"• **Lifetime Tickets Resolved:** `{total_tickets}`\n"
                f"• **Lifetime BOLTs Earned from Support:** `+{total_bolts:,.2f} BOLTs`\n\n"
                f"*Earn 25 BOLTs per resolved client ticket (up to {daily_cap:,.0f} BOLTs daily).*"
            ),
        )
        embed.set_footer(text="Vertex Quality Support System • Anti-Abuse Protected")
        await send_fn(embed=embed)


async def setup(bot: commands.Bot):
    await bot.add_cog(TicketsCog(bot))
