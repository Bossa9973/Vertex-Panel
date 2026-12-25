"""
cogs/economy_admin.py — CEO Economy, Promo & Stats Operations
(/add_bolts, /add_balance, /deduct_balance, /set_balance, /balance *, /revoke_promo,
 /add_messages, /add_invites, /reset_user_stats, /reset_all_stats)
"""
from __future__ import annotations

import re
import time
from typing import Optional, Union

import discord
from discord import app_commands
from discord.ext import commands

import config
import indexed_logger
import panel_api
from utils.formatting import (
    add_chunked_fields,
    escape_codeblock,
    format_date,
    is_valid_non_negative_amount,
    is_valid_positive_amount,
    safe_float,
    safe_int,
    safe_str,
    truncate_text,
)
from utils.permissions import check_is_ceo, enforce_ceo_with_alert, is_ceo_user, log_to_channel
from utils.views import BaseSafeModal, BaseSafeView


def validate_grant_reasons(justification: str, proof_ref: str) -> tuple[bool, str]:
    """
    Substantive natural-language validation for BOLT distributions.
    Eliminates gibberish, keyboard mashing, repeated characters, laugh text, and placeholders,
    while allowing valid Discord message URLs, ticket IDs, snowflakes, and normal English words.
    """
    j = (justification or "").strip()
    p = (proof_ref or "").strip()

    if len(j) < 15:
        return False, "Justification is too short (minimum 15 characters required)."
    if len(j) > 500:
        return False, "Justification exceeds 500 characters."
    if len(p) < 4:
        return False, "Proof reference is too short (minimum 4 characters required)."

    if re.search(r"(.)\1{3,}", j):
        return False, "Detected keyboard mashing or repeated character spam in justification."

    is_url = bool(re.search(r"https?://[^\s]+", p, re.IGNORECASE))
    is_ticket = bool(re.search(r"^(?:ticket|tkt|#)[-_ ]*[a-zA-Z0-9_-]+$", p, re.IGNORECASE))
    is_snowflake = bool(re.search(r"^\d{17,20}$", p))

    if not (is_url or is_snowflake) and re.search(r"(.)\1{3,}", p):
        return False, "Detected keyboard mashing or repeated character spam in proof reference."

    laugh_pattern = r"^(?:(?:ehe|heh|haha|jaj|lol|asdf|qwer|zxcv|xyz|test)\w*){2,}$"
    if not is_url and (re.search(laugh_pattern, p, re.IGNORECASE) or re.search(r"^(ehe|heh|haha|jaja|asdf|xyz)+$", p, re.IGNORECASE)):
        return False, "Proof reference cannot be laugh text or placeholder spam (e.g. eheh/hehe/asdf)."
    if re.search(laugh_pattern, j, re.IGNORECASE) or re.search(r"^(ehe|heh|haha|jaja|asdf|xyz)+$", j, re.IGNORECASE):
        return False, "Justification cannot be laugh text or placeholder spam (e.g. eheh/hehe/asdf)."

    words = [w for w in re.split(r"\s+", j) if w]
    if len(words) < 3:
        return False, f"Justification must contain at least 3 distinct words explaining the reason (found {len(words)})."
    if len({w.lower() for w in words}) < 2:
        return False, "Justification contains repeated words without meaningful explanation."

    gibberish_words = 0
    for w in words:
        clean_w = re.sub(r"[^a-zA-Z]", "", w).lower()
        if len(clean_w) >= 6:
            # Exclude 'y' from consonant cluster check so valid English words like 'rhythms'/'crypts' pass
            if re.search(r"[bcdfghjklmnpqrstvwxz]{5,}", clean_w):
                if not re.search(r"(length|strength|catch|switch|watch|match|postscript)", clean_w):
                    gibberish_words += 1
                    continue
            vowels = len(re.findall(r"[aeiouy]", clean_w))
            ratio = vowels / len(clean_w)
            if ratio < 0.18 or ratio > 0.82:
                gibberish_words += 1

    if gibberish_words > 0 and gibberish_words >= max(1, len(words) * 0.4):
        return False, "Detected non-natural text / keyboard mash in justification. Please provide a clear, genuine explanation."

    proof_words = [w for w in re.split(r"\s+", p) if w]
    has_substantive_desc = len(proof_words) >= 2 and not re.search(r"[bcdfghjklmnpqrstvwxz]{5,}", p.lower())

    if not (is_url or is_ticket or is_snowflake or has_substantive_desc):
        return (
            False,
            "Proof must be a valid Discord/image URL, ticket ID (e.g. ticket-0123), message ID, or substantive explanation (min 2 words).",
        )

    return True, "Valid"


# ─── /add_bolts Flow ──────────────────────────────────────────────────────────


class AddBoltsInteractiveFlow:
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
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
        self.selected_type: Optional[str] = None
        self.current_message: Optional[discord.Message] = None

    def build_overview_embed(self) -> discord.Embed:
        d = self.history or {}
        u = d.get("user") or {}
        summary = d.get("summary") or {}
        stats = (self.eligibility or {}).get("stats") or {}

        valid_invites = safe_int(stats.get("valid_invites"))
        boosts = safe_int(stats.get("server_boosts"))
        messages = safe_int(stats.get("messages"))
        user_name = safe_str(u.get("name") or self.target_user.name)
        user_email = safe_str(u.get("email") or "Not Linked")
        current_balance = safe_float(summary.get("current_balance", d.get("balance", 0.0)))

        embed = discord.Embed(
            title=f"⚡ Verified Bolt Distribution // {self.target_user.display_name}",
            color=0xFACC15,
            timestamp=discord.utils.utcnow(),
        )
        embed.add_field(
            name="⚠️ VERIFIED DISTRIBUTION POLICY",
            value=(
                "**All grants are synchronized with live dashboard records. Custom amounts are strictly disabled.**\n"
                "• Every issuance is permanently recorded with administrator ID in the executive audit ledger.\n"
                "• Unauthorized reward distribution results in immediate account suspension and termination."
            ),
            inline=False,
        )
        embed.add_field(
            name="👤 Recipient Profile",
            value=(
                f"• **Recipient:** {user_name} (`#{safe_str(u.get('id', 'N/A'))}`)\n"
                f"• **Linked Email:** `{user_email}`\n"
                f"• **Current Balance:** `⚡ {current_balance:,.2f} BOLTs`\n"
                f"• **Community Stats:** `{valid_invites}` Verified Invites | `{boosts}` Boosts | `{messages:,}` Messages"
            ),
            inline=False,
        )

        if self.plans:
            plan_lines = []
            for p in self.plans[:8]:
                p_name = p.get("name", "VPS Plan")
                p_price = safe_float(p.get("price_bolts", p.get("amount", 0)))
                p_specs = p.get("specs_text") or f"{p.get('cpu', 1)} vCPU • {p.get('ram_mb', 1024)} MB RAM • {p.get('disk_gb', 20)} GB Disk"
                plan_lines.append(f"• **{p_name}**: `⚡ {p_price:,.0f} BOLTs` — *{p_specs}*")
            add_chunked_fields(embed, "🖥️ Official VPS Plans from Dashboard", plan_lines, max_len=1000)
        else:
            embed.add_field(name="🖥️ Official VPS Plans from Dashboard", value="*No VPS plans currently returned from dashboard.*", inline=False)

        if self.tasks:
            task_lines = []
            for t in self.tasks[:6]:
                t_name = t.get("title", "Task")
                t_amt = safe_float(t.get("amount", 0))
                t_req = t.get("requirement", "")
                status = "🚫 Claimed" if t.get("already_claimed") else ("✅ Eligible" if t.get("eligible") else "⏳ In Progress")
                task_lines.append(f"• **{t_name}**: `⚡ {t_amt:,.0f} BOLTs` — [{status}]\n  └ *{t_req}*")
            add_chunked_fields(embed, "🎯 Community Tasks & Milestones", task_lines, max_len=1000)

        embed.add_field(
            name="⚡ Select a Grant",
            value="Choose an official **VPS Plan** or **Community Task** from the dropdown menu below:"
            + (" *(showing up to 12 plans & 12 tasks in menu)*" if (len(self.plans) > 12 or len(self.tasks) > 12) else ""),
            inline=False,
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
            timestamp=discord.utils.utcnow(),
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

    def create_overview_view(self) -> BaseSafeView:
        flow = self

        class GrantSelectMenu(discord.ui.Select):
            def __init__(self):
                options = []
                for p in flow.plans[:12]:
                    price = safe_float(p.get("price_bolts", p.get("amount", 0)))
                    specs = p.get("specs_text") or "VPS Plan"
                    options.append(
                        discord.SelectOption(
                            label=f"[Plan] {p.get('name', 'VPS Plan')} (⚡ {price:,.0f} BOLTs)"[:100],
                            description=f"{specs}"[:100],
                            value=f"plan_{p.get('id', p.get('name'))}",
                            emoji="🖥️",
                        )
                    )
                for t in flow.tasks[:12]:
                    amt = safe_float(t.get("amount", 0))
                    req = t.get("requirement") or "Community Task"
                    status_prefix = "✅ " if t.get("eligible") else ("🚫 " if t.get("already_claimed") else "⏳ ")
                    status_tag = "ELIGIBLE" if t.get("eligible") else ("CLAIMED" if t.get("already_claimed") else "INELIGIBLE")
                    options.append(
                        discord.SelectOption(
                            label=f"[Task] {status_prefix}{t.get('title', 'Task')} (⚡ {amt:,.0f} BOLTs)"[:100],
                            description=f"[{status_tag}] {req}"[:100],
                            value=f"task_{t.get('key', t.get('title'))}",
                            emoji="🎁" if "Invite" in t.get("title", "") else ("🚀" if "Boost" in t.get("title", "") else "💬"),
                        )
                    )

                if not options:
                    options.append(discord.SelectOption(label="No plans or tasks available", value="none", description="Check dashboard connection"))

                super().__init__(
                    placeholder="⚡ Select an official VPS Plan or Community Task to grant...",
                    min_values=1,
                    max_values=1,
                    options=options[:25],
                    row=0,
                )

            async def callback(self, i: discord.Interaction) -> None:
                if i.user.id != flow.admin.id:
                    await i.response.send_message("Only the command admin can perform this action.", ephemeral=True)
                    return

                val = self.values[0]
                if val.startswith("plan_"):
                    plan_id = val[5:]
                    plan = next((p for p in flow.plans if str(p.get("id")) == plan_id or str(p.get("name")) == plan_id), None)
                    if plan:
                        flow.selected_item = plan
                        flow.selected_type = "plan"
                        flow.selected_amount = safe_float(plan.get("price_bolts", plan.get("amount", 0)))
                        flow.selected_reason = f"VPS Plan Grant: {plan.get('name')} ({plan.get('specs_text', '')})"
                        await flow.show_confirmation(i)
                        return
                elif val.startswith("task_"):
                    task_key = val[5:]
                    task = next((t for t in flow.tasks if str(t.get("key")) == task_key or str(t.get("title")) == task_key), None)
                    if task:
                        if task.get("already_claimed"):
                            await i.response.send_message(
                                f"🛑 **{task.get('title')}** has already been claimed by {flow.target_user.mention}.",
                                ephemeral=True,
                            )
                            return
                        flow.selected_item = task
                        flow.selected_type = "task"
                        flow.selected_amount = safe_float(task.get("amount", 0))
                        flow.selected_reason = f"{task.get('title')} Reward"
                        await flow.show_confirmation(i)
                        return

                await i.response.send_message("❌ Selected item could not be resolved.", ephemeral=True)

        class OverviewView(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)
                self.add_item(GrantSelectMenu())

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    return await self.deny_interaction(i, "❌ Only the initiating operator may use this control.")
                return True

            @discord.ui.button(label="Cancel", style=discord.ButtonStyle.danger, row=1, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, button: discord.ui.Button) -> None:
                cancel_embed = discord.Embed(title="❌ Operation Cancelled", description="No promo code was generated.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)
                self.stop()

        view = OverviewView()
        view.message = self.current_message
        return view

    async def start(self, interaction: discord.Interaction) -> None:
        if not check_is_ceo(interaction):
            embed = discord.Embed(
                title="🛑 CEO Authorization Required",
                description="Issuing BOLT promo codes (`/add_bolts`) is strictly restricted to the **CEO / Server Owner**.",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return
        view = self.create_overview_view()
        msg = await interaction.followup.send(embed=self.build_overview_embed(), view=view, ephemeral=True, wait=True)
        self.current_message = msg
        view.message = msg

    async def start_from_interaction(self, interaction: discord.Interaction) -> None:
        view = self.create_overview_view()
        await interaction.response.edit_message(embed=self.build_overview_embed(), view=view)

    async def show_confirmation(self, interaction: discord.Interaction) -> None:
        flow = self
        embed = self.build_confirmation_embed()

        class GrantJustificationModal(BaseSafeModal, title="⚡ Verify BOLT Grant Justification"):
            justification = discord.ui.TextInput(
                label="Reason & Justification (Required)",
                style=discord.TextStyle.paragraph,
                placeholder="Explain why this user qualifies (min 15 chars, 3+ genuine words)...",
                required=True,
                min_length=15,
                max_length=500,
            )
            proof_ref = discord.ui.TextInput(
                label="Proof Link or Ticket Reference",
                style=discord.TextStyle.short,
                placeholder="e.g. ticket-0123, Discord message link, message ID...",
                required=True,
                min_length=4,
                max_length=150,
            )

            def __init__(self, parent_flow: AddBoltsInteractiveFlow, confirm_view: BaseSafeView):
                super().__init__()
                self.parent_flow = parent_flow
                self.confirm_view = confirm_view

            async def on_submit(self, modal_interaction: discord.Interaction) -> None:
                await self.parent_flow.execute_generation_with_proof(
                    modal_interaction,
                    justification=str(self.justification.value).strip(),
                    proof_ref=str(self.proof_ref.value).strip(),
                    confirm_view=self.confirm_view,
                )

        class ConfirmView(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)
                self._submitting = False

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    return await self.deny_interaction(i, "❌ Only the initiating operator may use this control.")
                return True

            @discord.ui.button(label="⚡ Enter Justification & Issue Code", style=discord.ButtonStyle.success, emoji="⚡")
            async def on_confirm(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                if self._submitting:
                    await i.response.send_message("⏳ Generation is already in progress.", ephemeral=True)
                    return
                await i.response.send_modal(GrantJustificationModal(flow, self))

            @discord.ui.button(label="↩️ Change Selection", style=discord.ButtonStyle.secondary, emoji="↩️")
            async def on_back(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                await flow.start_from_interaction(i)

            @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.danger, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                cancel_embed = discord.Embed(title="❌ Operation Cancelled", description="No promo code was generated.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)
                self.stop()

        cv = ConfirmView()
        cv.message = self.current_message
        await interaction.response.edit_message(embed=embed, view=cv)

    async def execute_generation_with_proof(
        self,
        interaction: discord.Interaction,
        justification: str = "",
        proof_ref: str = "",
        confirm_view: Optional[BaseSafeView] = None,
    ) -> None:
        if not interaction.response.is_done():
            await interaction.response.defer(ephemeral=True)

        amount = safe_float(self.selected_amount, 0.0)
        if amount <= 0:
            await interaction.followup.send("❌ Invalid selected grant amount (0 BOLTs). Please re-select an item.", ephemeral=True)
            return

        reason = self.selected_reason or "Verified Dashboard Grant"
        item = self.selected_item or {}
        is_plan = self.selected_type == "plan"
        log_id = indexed_logger.generate_log_id("BOLT_GRANT")

        if not check_is_ceo(interaction):
            err_embed = discord.Embed(
                title="🛑 CEO Authorization Required",
                description="Issuing BOLT promo codes (`/add_bolts`) is strictly restricted to the **CEO / Server Owner**.",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        if not is_plan and item.get("already_claimed"):
            err_embed = discord.Embed(
                title="🛑 Milestone Already Claimed",
                description=f"Target user **{self.target_user.mention}** has already claimed **{item.get('title')}**.",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        is_valid_reason, reason_err = validate_grant_reasons(justification, proof_ref)
        if not is_valid_reason:
            err_embed = discord.Embed(
                title="🛑 Grant Blocked: Invalid Justification / Proof",
                description=(
                    f"**Validation Rejected:** {reason_err}\n\n"
                    "• **Requirement:** Explanation must contain at least 3 distinct words (no keyboard mash or placeholder laugh text).\n"
                    "• **Proof:** Must be a valid Discord message/image URL, ticket ID (e.g. `ticket-104`), message ID, or substantive reference."
                ),
                color=0xEF4444,
            )
            await interaction.followup.send(embed=err_embed, ephemeral=True)
            return

        if confirm_view is not None:
            confirm_view.disable_all()
            if confirm_view.message is not None:
                try:
                    await confirm_view.message.edit(view=confirm_view)
                except Exception:
                    pass

        try:
            full_reason = f"{reason} | Justification: {justification} | Proof: {proof_ref}"
            code = await panel_api.generate_promo_code(
                discord_id=str(self.target_user.id),
                amount=int(round(amount)),
                admin_discord_id=str(self.admin.id),
                reason=full_reason[:250],
            )

            account_url = f"{config.PANEL_PUBLIC_URL}/account"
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
                    f"1. Sign in at the [Vertex Panel]({account_url})\n"
                    "2. Make sure your Discord account is linked in Account Settings\n"
                    f"3. Type `/redeem {code}` here in Discord\n"
                    "4. Or enter the code directly on the panel website!\n\n"
                    f"🔗 {account_url}"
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
                color=0x22C55E,
            )
            confirm_embed.add_field(name="Redemption Code", value=f"```\n{code}\n```", inline=False)
            confirm_embed.add_field(name="Recipient", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
            confirm_embed.add_field(name="Amount", value=f"**⚡ {amount:,.0f} BOLTs**", inline=True)
            confirm_embed.add_field(name="Grant Item", value=f"`{reason}`", inline=True)
            confirm_embed.add_field(name="Proof Reference", value=f"`{proof_ref}`", inline=True)
            confirm_embed.add_field(name="Logged Justification", value=f"```{escape_codeblock(justification)}```", inline=False)
            confirm_embed.add_field(name="Logged Admin", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
            confirm_embed.add_field(name="Timestamp", value=f"<t:{int(time.time())}:F>", inline=True)
            confirm_embed.add_field(
                name="DM Status",
                value="✅ Code sent via Direct Message." if dm_sent else "⚠️ Recipient DMs are closed. Please deliver code manually.",
                inline=True,
            )
            confirm_embed.set_footer(text=f"Vertex Admin Control Panel • {log_id}")

            await interaction.followup.send(embed=confirm_embed, ephemeral=True)

            await indexed_logger.log_bolt_grant(
                bot=interaction.client,
                admin=self.admin,
                target=self.target_user,
                amount=amount,
                reason=reason,
                justification=justification,
                proof_ref=proof_ref,
                code=code,
                category="VPS Plan" if is_plan else "Community Task",
                dm_status="Delivered via DM" if dm_sent else "DMs Closed (Manual)",
                log_id=log_id,
            )
            if confirm_view is not None:
                confirm_view.stop()

        except Exception as e:
            if confirm_view is not None:
                for child in confirm_view.children:
                    if hasattr(child, "disabled"):
                        child.disabled = False
                if confirm_view.message is not None:
                    try:
                        await confirm_view.message.edit(view=confirm_view)
                    except Exception:
                        pass
            err_embed = discord.Embed(title="❌ Promo Generation Failed", description=f"Error: {e}", color=0xEF4444)
            await interaction.followup.send(embed=err_embed, ephemeral=True)


# ─── /set_balance Hard Set Flow ───────────────────────────────────────────────


class HardSetBalanceFlow:
    def __init__(
        self,
        admin: Union[discord.Member, discord.User],
        target_user: Union[discord.Member, discord.User],
        target_amount: float,
        reason: str,
        user_history_data: dict,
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
            color=0xF59E0B,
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
            color=0xEF4444,
        )
        embed.set_footer(text="Warning Step 2/2 • Final Confirmation Required")
        return embed

    async def start(self, interaction: discord.Interaction) -> None:
        flow = self

        class Warning1View(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    return await self.deny_interaction(i, "❌ This confirmation belongs to another administrator.")
                return True

            @discord.ui.button(label="⚠️ Acknowledge Risk & Proceed to Final Warning", style=discord.ButtonStyle.danger, emoji="⚠️")
            async def on_proceed(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                await flow.show_warning_step2(i, self.message)
                self.stop()

            @discord.ui.button(label="❌ Abort & Cancel", style=discord.ButtonStyle.secondary, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                cancel_embed = discord.Embed(title="❌ Action Aborted", description="Hard balance overwrite was cancelled.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)
                self.stop()

        v1 = Warning1View()
        v1.message = await interaction.followup.send(embed=self.build_warning_step1_embed(), view=v1, ephemeral=True, wait=True)

    async def show_warning_step2(self, interaction: discord.Interaction, msg: Optional[discord.Message]) -> None:
        flow = self

        class Warning2View(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)
                self.message = msg

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    return await self.deny_interaction(i, "❌ This confirmation belongs to another administrator.")
                return True

            @discord.ui.button(label="🔴 OVERWRITE BALANCE NOW", style=discord.ButtonStyle.danger, emoji="🔥")
            async def on_confirm(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                self.disable_all()
                await i.response.edit_message(view=self)
                await flow.execute_hard_set(i)
                self.stop()

            @discord.ui.button(label="❌ Abort & Cancel", style=discord.ButtonStyle.secondary, emoji="✖️")
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                cancel_embed = discord.Embed(title="❌ Action Aborted", description="Hard balance overwrite was cancelled.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)
                self.stop()

        await interaction.response.edit_message(embed=self.build_warning_step2_embed(), view=Warning2View())

    async def execute_hard_set(self, interaction: discord.Interaction) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/set_balance (confirm)",
            slip_type="UNAUTHORIZED_BALANCE_SET_ATTEMPT",
            target=self.target_user,
            attempted_amount=self.target_amount,
        ):
            return

        res = await panel_api.admin_set_balance(
            discord_id=str(self.target_user.id),
            amount=self.target_amount,
            admin_discord_id=str(self.admin.id),
            reason=self.reason,
        )

        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to hard set user balance."
            err_embed = discord.Embed(title="❌ Hard Balance Overwrite Failed", description=err_msg, color=0xEF4444)
            await interaction.edit_original_response(embed=err_embed, view=None)
            return

        old_bal = safe_float(res.get("old_balance"))
        new_bal = safe_float(res.get("new_balance", self.target_amount))
        diff = safe_float(res.get("difference", new_bal - old_bal))
        diff_sign = "+" if diff > 0 else ""

        success_embed = discord.Embed(
            title="✅ Balance Hard Overwrite Completed",
            description=f"Successfully forced ledger balance for **{self.target_user.mention}** to **⚡ {new_bal:,.2f} BOLTs**.",
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        success_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        success_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        success_embed.add_field(name="New Hard Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
        success_embed.add_field(name="Net Adjustment", value=f"`⚡ {diff_sign}{diff:,.2f} BOLTs`", inline=True)
        success_embed.add_field(name="Administrator", value=f"{self.admin.mention}", inline=True)
        success_embed.add_field(name="Reason", value=f"`{self.reason}`", inline=True)
        success_embed.set_footer(text="Vertex Admin Control Panel | Balance Overwrite Complete")

        await interaction.edit_original_response(embed=success_embed, view=None)

        log_embed = discord.Embed(
            title="🚨 [Audit Log] User Balance Hard Overwrite Executed",
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.add_field(name="Admin Operator", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        log_embed.add_field(name="New Hard Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
        log_embed.add_field(name="Net Difference", value=f"`⚡ {diff_sign}{diff:,.2f} BOLTs`", inline=True)
        log_embed.add_field(name="Logged Reason", value=f"`{self.reason}`", inline=True)
        log_embed.set_footer(text="Vertex Admin Security & Audit Logger")
        await log_to_channel(interaction.client, log_embed)

        try:
            await indexed_logger.log_balance_adjustment(
                bot=interaction.client,
                admin=self.admin,
                target=self.target_user,
                action="SET",
                amount=self.target_amount,
                old_balance=old_bal,
                new_balance=new_bal,
                reason=self.reason,
            )
        except Exception as log_err:
            print(f"[set_balance] Indexed log error: {log_err}")


# ─── /revoke_promo Flow ───────────────────────────────────────────────────────


class CustomReasonModal(BaseSafeModal, title="✏️ Custom Promo Revocation Reason"):
    reason_input = discord.ui.TextInput(
        label="Revocation Reason",
        placeholder="e.g. Issued by mistake / Policy violation",
        min_length=3,
        max_length=200,
        required=True,
    )

    def __init__(self, on_submit_callback):
        super().__init__()
        self.on_submit_callback = on_submit_callback

    async def on_submit(self, interaction: discord.Interaction) -> None:
        await self.on_submit_callback(interaction, self.reason_input.value.strip())


class RevokePromoInteractiveFlow:
    def __init__(self, admin: Union[discord.Member, discord.User], target_user: Optional[Union[discord.Member, discord.User]] = None):
        self.admin = admin
        self.target_user = target_user
        self.promos: list[dict] = []
        self.selected_promo: Optional[dict] = None
        self.prompt_message: Optional[discord.Message] = None

    async def start(self, interaction: discord.Interaction) -> None:
        if self.target_user:
            await self.load_and_display_promos(interaction, from_component=False)
        else:
            await self.show_user_select(interaction)

    async def show_user_select(self, interaction: discord.Interaction) -> None:
        flow = self
        embed = discord.Embed(
            title="🎫 Revoke Promo Code // Step 1: Select User",
            description="Please choose the target user below whose active promo codes you wish to inspect and revoke:",
            color=0x3B82F6,
        )
        embed.set_footer(text="Vertex Admin Control Panel | Promo Code Revocation")

        class UserSelectView(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    return await self.deny_interaction(i, "❌ This session belongs to another administrator.")
                return True

            @discord.ui.select(cls=discord.ui.UserSelect, placeholder="🍔 Select a user to inspect promo codes...")
            async def on_user_selected(self, i: discord.Interaction, select: discord.ui.UserSelect) -> None:
                flow.target_user = select.values[0]
                await flow.load_and_display_promos(i, from_component=True)
                self.stop()

        view = UserSelectView()
        await interaction.response.send_message(embed=embed, view=view, ephemeral=True)
        try:
            self.prompt_message = await interaction.original_response()
            view.message = self.prompt_message
        except Exception:
            pass

    async def load_and_display_promos(self, interaction: discord.Interaction, from_component: bool) -> None:
        flow = self
        if from_component:
            await interaction.response.defer()
        elif not interaction.response.is_done():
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
                    color=0x9CA3AF,
                )
            else:
                embed = discord.Embed(
                    title="ℹ️ No Active Unredeemed Promo Codes",
                    description=f"**{self.target_user.mention}** has no active unredeemed promo codes available to revoke.",
                    color=0xF59E0B,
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
            await interaction.edit_original_response(embed=embed, view=None)
            return

        embed = discord.Embed(
            title="🍔 Select Promo Code to Revoke // Step 2",
            description=(
                f"Found **{len(active_promos)}** active unredeemed promo code(s) for **{self.target_user.mention}**.\n\n"
                "Please select a promo code from the dropdown menu below to invalidate and revoke it:"
                + (f"\n*(Showing first 25 of {len(active_promos)} codes)*" if len(active_promos) > 25 else "")
            ),
            color=0xF59E0B,
        )

        options = []
        for p in active_promos[:25]:
            code = safe_str(p.get("code")).strip()
            amt = safe_float(p.get("amount"))
            date = format_date(p.get("created_at") or p.get("timestamp"))
            reason = truncate_text(p.get("reason") or "Admin Gift", 45)
            options.append(
                discord.SelectOption(
                    label=f"⚡ {amt:,.0f} BOLTs — {code}"[:100],
                    value=code,
                    description=f"Issued {date} • {reason}"[:100],
                    emoji="🎫",
                )
            )

        class PromoDropdown(discord.ui.Select):
            def __init__(self):
                super().__init__(placeholder="🍔 Select a promo code from the menu...", min_values=1, max_values=1, options=options)

            async def callback(self, i: discord.Interaction) -> None:
                selected_code = self.values[0]
                matched = next((p for p in active_promos if safe_str(p.get("code")).strip() == selected_code), None)
                flow.selected_promo = matched or {"code": selected_code, "amount": 0}
                await flow.show_revoke_confirmation(i)

        class PromoSelectView(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)
                self.add_item(PromoDropdown())

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    return await self.deny_interaction(i, "❌ This session belongs to another administrator.")
                return True

            @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary, row=1)
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                cancel_embed = discord.Embed(title="❌ Cancelled", description="Promo code revocation was cancelled.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)
                self.stop()

        pv = PromoSelectView()
        self.prompt_message = await interaction.edit_original_response(embed=embed, view=pv)
        pv.message = self.prompt_message

    async def show_revoke_confirmation(self, interaction: discord.Interaction) -> None:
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
            color=0xEF4444,
        )

        class ConfirmRevokeView(BaseSafeView):
            def __init__(self):
                super().__init__(timeout=180)

            async def interaction_check(self, i: discord.Interaction) -> bool:
                if i.user.id != flow.admin.id:
                    return await self.deny_interaction(i, "❌ This session belongs to another administrator.")
                return True

            @discord.ui.button(label="🗑️ Revoke Code Now", style=discord.ButtonStyle.danger, emoji="🗑️")
            async def on_revoke_now(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                self.disable_all()
                await i.response.edit_message(view=self)
                await flow.execute_revocation(i, code=code, reason="Revoked by Administrator", confirm_view=self)

            @discord.ui.button(label="✏️ Custom Revoke Reason", style=discord.ButtonStyle.secondary, emoji="✏️")
            async def on_custom_reason(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                async def reason_cb(modal_i: discord.Interaction, custom_reason: str) -> None:
                    await modal_i.response.defer(ephemeral=True)
                    self.disable_all()
                    if self.message is not None:
                        try:
                            await self.message.edit(view=self)
                        except Exception:
                            pass
                    await flow.execute_revocation(modal_i, code=code, reason=custom_reason, confirm_view=self, from_modal=True)

                await i.response.send_modal(CustomReasonModal(reason_cb))

            @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
            async def on_cancel(self, i: discord.Interaction, btn: discord.ui.Button) -> None:
                cancel_embed = discord.Embed(title="❌ Cancelled", description="Promo code revocation was cancelled.", color=0x9CA3AF)
                await i.response.edit_message(embed=cancel_embed, view=None)
                self.stop()

        crv = ConfirmRevokeView()
        crv.message = self.prompt_message
        await interaction.response.edit_message(embed=embed, view=crv)

    async def execute_revocation(
        self,
        interaction: discord.Interaction,
        code: str,
        reason: str,
        confirm_view: Optional[BaseSafeView] = None,
        from_modal: bool = False,
    ) -> None:
        res = await panel_api.revoke_promo_code(
            code=code,
            admin_discord_id=str(self.admin.id),
            reason=reason,
        )

        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to revoke promo code."
            err_embed = discord.Embed(title="❌ Revocation Failed", description=err_msg, color=0xEF4444)
            if confirm_view is not None:
                for child in confirm_view.children:
                    if hasattr(child, "disabled"):
                        child.disabled = False
                if confirm_view.message is not None:
                    try:
                        await confirm_view.message.edit(view=confirm_view)
                    except Exception:
                        pass
            if from_modal:
                await interaction.followup.send(embed=err_embed, ephemeral=True)
            else:
                await interaction.edit_original_response(embed=err_embed, view=confirm_view)
            return

        p_info = res.get("promo") or {}
        amt = safe_float(p_info.get("amount", self.selected_promo.get("amount") if self.selected_promo else 0))

        success_embed = discord.Embed(
            title="🚫 Promo Code Revoked Successfully",
            description=f"Promo code **`{code}`** (**⚡ {amt:,.0f} BOLTs**) has been permanently invalidated.",
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        success_embed.add_field(name="Target Recipient", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        success_embed.add_field(name="Revoked Code", value=f"```\n{code}\n```", inline=False)
        success_embed.add_field(name="Value", value=f"**⚡ {amt:,.2f} BOLTs**", inline=True)
        success_embed.add_field(name="Revoked By", value=f"{self.admin.mention}", inline=True)
        success_embed.add_field(name="Revocation Reason", value=f"`{reason}`", inline=True)
        success_embed.add_field(name="Timestamp", value=f"<t:{int(time.time())}:F>", inline=True)
        success_embed.set_footer(text="Vertex Admin Control Panel | Promo Code Invalidation")

        if from_modal:
            if self.prompt_message is not None:
                try:
                    await self.prompt_message.edit(embed=success_embed, view=None)
                except Exception:
                    pass
            await interaction.followup.send(embed=success_embed, ephemeral=True)
        else:
            await interaction.edit_original_response(embed=success_embed, view=None)

        if confirm_view is not None:
            confirm_view.stop()

        log_embed = discord.Embed(
            title="🚫 [Audit Log] Bolt Promo Code Revoked",
            color=0xEF4444,
            timestamp=discord.utils.utcnow(),
        )
        log_embed.add_field(name="Admin", value=f"{self.admin.mention} (`{self.admin.id}`)", inline=True)
        log_embed.add_field(name="Recipient", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
        log_embed.add_field(name="Code", value=f"`{code}`", inline=True)
        log_embed.add_field(name="Amount", value=f"**⚡ {amt:,.0f} BOLTs**", inline=True)
        log_embed.add_field(name="Reason", value=f"`{reason}`", inline=True)
        log_embed.set_footer(text="Vertex Admin Security & Audit Logger")
        await log_to_channel(interaction.client, log_embed)


# ─── Confirmation View for /reset_user_stats & /reset_all_stats ───────────────


class ResetStatsConfirmView(BaseSafeView):
    def __init__(self, admin: Union[discord.Member, discord.User], target_user: Optional[Union[discord.Member, discord.User]] = None):
        super().__init__(timeout=120)
        self.admin = admin
        self.target_user = target_user

    async def interaction_check(self, interaction: discord.Interaction) -> bool:
        if interaction.user.id != self.admin.id or not is_ceo_user(interaction.user, interaction.guild):
            return await self.deny_interaction(interaction, "❌ Only the initiating CEO may confirm this wipe.")
        return True

    @discord.ui.button(label="⚠️ Confirm Permanent Reset", style=discord.ButtonStyle.danger, emoji="🗑️")
    async def btn_confirm(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        self.disable_all()
        await interaction.response.edit_message(view=self)
        try:
            if self.target_user is not None:
                await panel_api.admin_reset_user(str(self.target_user.id))
                await interaction.edit_original_response(
                    embed=discord.Embed(
                        title="✅ User Stats Reset",
                        description=f"All Discord message and invite statistics for {self.target_user.mention} have been reset.",
                        color=0xF59E0B,
                    ),
                    view=None,
                )
                log_embed = discord.Embed(title="⚠️ [Audit Log] User Stats Reset", color=0xF59E0B, timestamp=discord.utils.utcnow())
                log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
                log_embed.add_field(name="Target User", value=f"{self.target_user.mention} (`{self.target_user.id}`)", inline=True)
                await log_to_channel(interaction.client, log_embed)
            else:
                await panel_api.admin_reset_all()
                await interaction.edit_original_response(
                    embed=discord.Embed(
                        title="🚨 Global Stats Wiped",
                        description="All user message and invite statistics across the entire platform have been reset.",
                        color=0xEF4444,
                    ),
                    view=None,
                )
                log_embed = discord.Embed(
                    title="🚨 [Audit Log] ALL STATS WIPED",
                    description="An executive administrator executed a global wipe of all message and invite stats.",
                    color=0xEF4444,
                    timestamp=discord.utils.utcnow(),
                )
                log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
                await log_to_channel(interaction.client, log_embed)
        except Exception as e:
            await interaction.edit_original_response(
                embed=discord.Embed(title="❌ Reset Failed", description=f"Error: `{e}`", color=0xEF4444),
                view=None,
            )
        self.stop()

    @discord.ui.button(label="❌ Cancel", style=discord.ButtonStyle.secondary)
    async def btn_cancel(self, interaction: discord.Interaction, button: discord.ui.Button) -> None:
        await interaction.response.edit_message(
            embed=discord.Embed(title="❌ Cancelled", description="Stats reset cancelled. No data was modified.", color=0x6B7280),
            view=None,
        )
        self.stop()


# ─── Cog ──────────────────────────────────────────────────────────────────────


class EconomyAdminCog(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot

    async def _run_add_balance(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: float,
        reason: Optional[str],
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/add_balance",
            slip_type="UNAUTHORIZED_BALANCE_ADD_ATTEMPT",
            target=user,
            attempted_amount=amount if is_valid_non_negative_amount(amount) else None,
        ):
            return

        if not is_valid_positive_amount(amount):
            await interaction.response.send_message("❌ Please enter a valid, finite positive amount of BOLTs to add.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        res = await panel_api.admin_add_balance(
            discord_id=str(user.id),
            amount=amount,
            admin_discord_id=str(interaction.user.id),
            reason=reason or "Admin Credit Grant",
        )
        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to add balance to user."
            await interaction.followup.send(embed=discord.Embed(title="❌ Balance Add Failed", description=err_msg, color=0xEF4444), ephemeral=True)
            return

        old_bal = safe_float(res.get("old_balance"))
        new_bal = safe_float(res.get("new_balance"))
        added_amt = safe_float(res.get("amount_added", amount))

        success_embed = discord.Embed(
            title="⚡ Balance Added Successfully",
            description=f"Successfully credited **{user.mention}** with **⚡ {added_amt:,.2f} BOLTs**.",
            color=0x22C55E,
            timestamp=discord.utils.utcnow(),
        )
        success_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
        success_embed.add_field(name="Amount Added", value=f"**+⚡ {added_amt:,.2f} BOLTs**", inline=True)
        success_embed.add_field(name="Administrator", value=f"{interaction.user.mention}", inline=True)
        success_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        success_embed.add_field(name="New Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
        success_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Grant'}`", inline=True)
        success_embed.set_footer(text="Vertex Admin Control Panel | Balance Operations")
        await interaction.followup.send(embed=success_embed, ephemeral=True)

        log_embed = discord.Embed(title="⚡ [Audit Log] User Balance Added", color=0x22C55E, timestamp=discord.utils.utcnow())
        log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
        log_embed.add_field(name="Amount Added", value=f"**+⚡ {added_amt:,.2f} BOLTs**", inline=True)
        log_embed.add_field(name="Old Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        log_embed.add_field(name="New Balance", value=f"**`{new_bal:,.2f} BOLTs`**", inline=True)
        log_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Grant'}`", inline=True)
        await log_to_channel(self.bot, log_embed)

        try:
            await indexed_logger.log_balance_adjustment(
                bot=self.bot,
                admin=interaction.user,
                target=user,
                action="ADD",
                amount=added_amt,
                old_balance=old_bal,
                new_balance=new_bal,
                reason=reason or "Admin Credit Grant",
            )
        except Exception as log_err:
            print(f"[add_balance] Indexed log error: {log_err}")

    async def _run_deduct_balance(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: float,
        reason: Optional[str],
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/deduct_balance",
            slip_type="UNAUTHORIZED_BALANCE_DEDUCT_ATTEMPT",
            target=user,
            attempted_amount=amount if is_valid_non_negative_amount(amount) else None,
        ):
            return

        if not is_valid_positive_amount(amount):
            await interaction.response.send_message("❌ Please enter a valid, finite positive amount of BOLTs to deduct.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        res = await panel_api.admin_deduct_balance(
            discord_id=str(user.id),
            amount=amount,
            admin_discord_id=str(interaction.user.id),
            reason=reason or "Admin Credit Deduction",
        )
        if not res.get("ok"):
            err_msg = res.get("error") or "Failed to deduct balance from user."
            await interaction.followup.send(embed=discord.Embed(title="❌ Balance Deduction Failed", description=err_msg, color=0xEF4444), ephemeral=True)
            return

        old_bal = safe_float(res.get("old_balance"))
        new_bal = safe_float(res.get("new_balance"))
        deducted_amt = safe_float(res.get("amount_deducted", amount))

        success_embed = discord.Embed(
            title="📉 Balance Deducted Successfully",
            description=f"Successfully deducted **⚡ {deducted_amt:,.2f} BOLTs** from **{user.mention}**.",
            color=0xF59E0B,
            timestamp=discord.utils.utcnow(),
        )
        success_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
        success_embed.add_field(name="Amount Deducted", value=f"**-⚡ {deducted_amt:,.2f} BOLTs**", inline=True)
        success_embed.add_field(name="Administrator", value=f"{interaction.user.mention}", inline=True)
        success_embed.add_field(name="Previous Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        success_embed.add_field(name="New Balance", value=f"**`⚡ {new_bal:,.2f} BOLTs`**", inline=True)
        success_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Deduction'}`", inline=True)
        success_embed.set_footer(text="Vertex Admin Control Panel | Balance Operations")
        await interaction.followup.send(embed=success_embed, ephemeral=True)

        log_embed = discord.Embed(title="📉 [Audit Log] User Balance Deducted", color=0xF59E0B, timestamp=discord.utils.utcnow())
        log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
        log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
        log_embed.add_field(name="Amount Deducted", value=f"**-⚡ {deducted_amt:,.2f} BOLTs**", inline=True)
        log_embed.add_field(name="Old Balance", value=f"`{old_bal:,.2f} BOLTs`", inline=True)
        log_embed.add_field(name="New Balance", value=f"**`{new_bal:,.2f} BOLTs`**", inline=True)
        log_embed.add_field(name="Reason", value=f"`{reason or 'Admin Credit Deduction'}`", inline=True)
        await log_to_channel(self.bot, log_embed)

        try:
            await indexed_logger.log_balance_adjustment(
                bot=self.bot,
                admin=interaction.user,
                target=user,
                action="DEDUCT",
                amount=deducted_amt,
                old_balance=old_bal,
                new_balance=new_bal,
                reason=reason or "Admin Credit Deduction",
            )
        except Exception as log_err:
            print(f"[deduct_balance] Indexed log error: {log_err}")

    async def _run_set_balance(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: float,
        reason: Optional[str],
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/set_balance",
            slip_type="UNAUTHORIZED_BALANCE_SET_ATTEMPT",
            target=user,
            attempted_amount=amount if is_valid_non_negative_amount(amount) else None,
        ):
            return

        if not is_valid_non_negative_amount(amount):
            await interaction.response.send_message("❌ Balance amount must be a valid finite non-negative number.", ephemeral=True)
            return

        await interaction.response.defer(ephemeral=True)
        user_history_data = await panel_api.get_user_history(str(user.id))
        if not user_history_data.get("ok") or not user_history_data.get("user"):
            embed = discord.Embed(
                title="❌ User Account Not Found",
                description=f"Could not find a linked Vertex panel account for {user.mention} (`{user.id}`).",
                color=0xEF4444,
            )
            await interaction.followup.send(embed=embed, ephemeral=True)
            return

        flow = HardSetBalanceFlow(
            admin=interaction.user,
            target_user=user,
            target_amount=amount,
            reason=reason or "Staff Hard Ledger Override",
            user_history_data=user_history_data,
        )
        await flow.start(interaction)

    @app_commands.command(name="add_bolts", description="Issue verified Bolt rewards with automated anti-abuse eligibility audit (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def add_bolts(self, interaction: discord.Interaction, user: Union[discord.Member, discord.User]) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/add_bolts",
            slip_type="UNAUTHORIZED_BOLT_COMMAND_ATTEMPT",
            target=user,
        ):
            return

        await interaction.response.defer(ephemeral=True)
        user_history_data = await panel_api.get_user_history(str(user.id))
        if not user_history_data.get("ok"):
            user_history_data = {"ok": True, "promo_history": [], "summary": {}}

        eligibility_data = await panel_api.get_user_eligibility(str(user.id))
        if eligibility_data.get("ok") is False:
            await interaction.followup.send(
                embed=discord.Embed(
                    title="⚠️ Eligibility Lookup Failed",
                    description=f"Could not load dashboard eligibility data: `{eligibility_data.get('error', 'API error')}`",
                    color=0xEF4444,
                ),
                ephemeral=True,
            )
            return

        flow = AddBoltsInteractiveFlow(
            admin=interaction.user,
            target_user=user,
            user_history_data=user_history_data,
            eligibility_data=eligibility_data,
        )
        await flow.start(interaction)

    @app_commands.command(name="add_balance", description="Add BOLTs / balance to a user's account (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(user="Target user", amount="Amount of BOLTs to add (> 0)", reason="Optional reason")
    async def add_balance(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[float, 0.01, 1_000_000_000.0],
        reason: Optional[str] = "Admin Credit Grant",
    ) -> None:
        await self._run_add_balance(interaction, user, amount, reason)

    @app_commands.command(name="deduct_balance", description="Deduct BOLTs / balance from a user's account (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(user="Target user", amount="Amount of BOLTs to deduct (> 0)", reason="Optional reason")
    async def deduct_balance(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[float, 0.01, 1_000_000_000.0],
        reason: Optional[str] = "Admin Credit Deduction",
    ) -> None:
        await self._run_deduct_balance(interaction, user, amount, reason)

    @app_commands.command(name="set_balance", description="Hard set a user's balance with multi-step safety warnings (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(user="Target user", amount="Target hard balance (>= 0)", reason="Optional reason")
    async def set_balance(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[float, 0.0, 1_000_000_000.0],
        reason: Optional[str] = "Staff Hard Ledger Override",
    ) -> None:
        await self._run_set_balance(interaction, user, amount, reason)

    balance_group = app_commands.Group(
        name="balance",
        description="Manage user balances and credits (CEO Only)",
        guild_only=True,
        default_permissions=discord.Permissions(administrator=True),
    )

    @balance_group.command(name="add", description="Add BOLTs / balance to a user account (CEO Only)")
    async def balance_add(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[float, 0.01, 1_000_000_000.0],
        reason: Optional[str] = "Admin Credit Grant",
    ) -> None:
        await self._run_add_balance(interaction, user, amount, reason)

    @balance_group.command(name="deduct", description="Deduct BOLTs / balance from a user account (CEO Only)")
    async def balance_deduct(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[float, 0.01, 1_000_000_000.0],
        reason: Optional[str] = "Admin Credit Deduction",
    ) -> None:
        await self._run_deduct_balance(interaction, user, amount, reason)

    @balance_group.command(name="set", description="Hard set a user's balance with safety warnings (CEO Only)")
    async def balance_set(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[float, 0.0, 1_000_000_000.0],
        reason: Optional[str] = "Staff Hard Ledger Override",
    ) -> None:
        await self._run_set_balance(interaction, user, amount, reason)

    @app_commands.command(name="revoke_promo", description="Revoke an active promo code generated for a user (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(user="Optional target user to inspect promo codes for")
    async def revoke_promo(
        self,
        interaction: discord.Interaction,
        user: Optional[Union[discord.Member, discord.User]] = None,
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/revoke_promo",
            slip_type="UNAUTHORIZED_PROMO_REVOKE_ATTEMPT",
            target=user,
        ):
            return
        flow = RevokePromoInteractiveFlow(admin=interaction.user, target_user=user)
        await flow.start(interaction)

    @app_commands.command(name="add_messages", description="Add messages to a user (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def add_messages(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[int, 1, 1_000_000],
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/add_messages",
            slip_type="UNAUTHORIZED_STAT_MODIFICATION",
            target=user,
            details=f"Attempted to add {amount:,} messages to {user.mention} using `/add_messages`.",
        ):
            return

        await interaction.response.defer(ephemeral=True)
        try:
            await panel_api.admin_add_messages(str(user.id), amount, admin_discord_id=str(interaction.user.id))
            await interaction.followup.send(f"✅ Added **{amount:,}** messages to {user.mention}.", ephemeral=True)

            log_embed = discord.Embed(title="💬 [Audit Log] Messages Manually Added", color=0x3B82F6, timestamp=discord.utils.utcnow())
            log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
            log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
            log_embed.add_field(name="Amount Added", value=f"+{amount:,} messages", inline=True)
            await log_to_channel(self.bot, log_embed)
        except Exception as e:
            await interaction.followup.send(f"❌ Error adding messages: `{e}`", ephemeral=True)

    @app_commands.command(name="add_invites", description="Add invites to a user (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def add_invites(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        amount: app_commands.Range[int, 1, 100_000],
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/add_invites",
            slip_type="UNAUTHORIZED_STAT_MODIFICATION",
            target=user,
            details=f"Attempted to add {amount:,} invites to {user.mention} using `/add_invites`.",
        ):
            return

        await interaction.response.defer(ephemeral=True)
        try:
            await panel_api.admin_add_invites(str(user.id), amount, admin_discord_id=str(interaction.user.id))
            await interaction.followup.send(f"✅ Added **{amount:,}** invites to {user.mention}.", ephemeral=True)

            log_embed = discord.Embed(title="🎁 [Audit Log] Invites Manually Added", color=0x3B82F6, timestamp=discord.utils.utcnow())
            log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
            log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
            log_embed.add_field(name="Amount Added", value=f"+{amount:,} invites", inline=True)
            await log_to_channel(self.bot, log_embed)
        except Exception as e:
            await interaction.followup.send(f"❌ Error adding invites: `{e}`", ephemeral=True)

    @app_commands.command(name="set_boosts", description="Set a user's exact active boosts (and optional claimable boosts) (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    @app_commands.describe(
        user="Target Discord user",
        active_boosts="Exact live active boost count (0-255, supports 2 -> 1 downgrades)",
        claimable_boosts="Optional: also set Earn BOLTs claimable boost count",
    )
    async def set_boosts(
        self,
        interaction: discord.Interaction,
        user: Union[discord.Member, discord.User],
        active_boosts: app_commands.Range[int, 0, 255],
        claimable_boosts: Optional[app_commands.Range[int, 0, 100_000]] = None,
    ) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/set_boosts",
            slip_type="UNAUTHORIZED_STAT_MODIFICATION",
            target=user,
            details=(
                f"Attempted to set active_boosts={active_boosts}"
                + (f", claimable_boosts={claimable_boosts}" if claimable_boosts is not None else "")
                + f" for {user.mention} using `/set_boosts`."
            ),
        ):
            return

        await interaction.response.defer(ephemeral=True)
        try:
            res = await panel_api.admin_set_boosts(
                str(user.id),
                active_boosts=active_boosts,
                claimable_boosts=claimable_boosts,
                admin_discord_id=str(interaction.user.id),
            )
            if not res.get("ok"):
                await interaction.followup.send(
                    f"❌ Failed to update boosts: `{res.get('message') or res.get('error') or 'unknown error'}`",
                    ephemeral=True,
                )
                return

            extra = f" | claimable boosts: **{claimable_boosts:,}**" if claimable_boosts is not None else ""
            await interaction.followup.send(
                f"✅ Updated {user.mention} — active boosts: **{active_boosts}**{extra}.",
                ephemeral=True,
            )

            log_embed = discord.Embed(title="🚀 [Audit Log] Boost Count Manually Set", color=0x3B82F6, timestamp=discord.utils.utcnow())
            log_embed.add_field(name="Admin", value=f"{interaction.user.mention} (`{interaction.user.id}`)", inline=True)
            log_embed.add_field(name="Target User", value=f"{user.mention} (`{user.id}`)", inline=True)
            log_embed.add_field(name="Active Boosts", value=f"`{active_boosts}`", inline=True)
            if claimable_boosts is not None:
                log_embed.add_field(name="Claimable Boosts", value=f"`{claimable_boosts:,}`", inline=True)
            await log_to_channel(self.bot, log_embed)
        except Exception as e:
            await interaction.followup.send(f"❌ Error setting boosts: `{e}`", ephemeral=True)

    @app_commands.command(name="reset_user_stats", description="Reset stats for a specific user (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def reset_user_stats(self, interaction: discord.Interaction, user: Union[discord.Member, discord.User]) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/reset_user_stats",
            slip_type="UNAUTHORIZED_STAT_WIPE",
            target=user,
        ):
            return

        view = ResetStatsConfirmView(admin=interaction.user, target_user=user)
        embed = discord.Embed(
            title="⚠️ Confirm User Stats Reset",
            description=f"Are you sure you want to permanently reset all tracked messages and invites for {user.mention} (`{user.id}`)?",
            color=0xF59E0B,
        )
        await interaction.response.send_message(embed=embed, view=view, ephemeral=True)
        try:
            view.message = await interaction.original_response()
        except Exception:
            pass

    @app_commands.command(name="reset_all_stats", description="WIPE stats for ALL users (CEO Only)")
    @app_commands.guild_only()
    @app_commands.default_permissions(administrator=True)
    async def reset_all_stats(self, interaction: discord.Interaction) -> None:
        if not await enforce_ceo_with_alert(
            interaction,
            action_name="/reset_all_stats",
            slip_type="UNAUTHORIZED_GLOBAL_STAT_WIPE",
        ):
            return

        view = ResetStatsConfirmView(admin=interaction.user, target_user=None)
        embed = discord.Embed(
            title="🚨 CRITICAL WARNING: Global Stats Wipe",
            description="Are you **absolutely sure** you want to permanently wipe message and invite stats for **ALL** users across the platform?",
            color=0xEF4444,
        )
        await interaction.response.send_message(embed=embed, view=view, ephemeral=True)
        try:
            view.message = await interaction.original_response()
        except Exception:
            pass


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(EconomyAdminCog(bot))
