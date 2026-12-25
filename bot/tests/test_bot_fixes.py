"""
Offline regression test suite for Vertex Panel Discord bot fixes.
Run via: python3 -m unittest discover -s bot/tests -p "test_*.py" -v
"""
from __future__ import annotations

import asyncio
import math
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import discord

BOT_DIR = Path(__file__).resolve().parent.parent
if str(BOT_DIR) not in sys.path:
    sys.path.insert(0, str(BOT_DIR))

os.environ.setdefault("DISCORD_TOKEN", "test_dummy_token")
os.environ.setdefault("BOT_API_SECRET", "test_dummy_secret")
os.environ.setdefault("PANEL_URL", "http://127.0.0.1:8000")

import config  # noqa: E402
import security_alerts  # noqa: E402
from utils import formatting, permissions  # noqa: E402
from cogs import (  # noqa: E402
    abuse,
    background_tasks,
    booster_abuse,
    economy_admin,
    fix_status,
    purge,
    relocate,
    tickets,
    tracker,
    vm_delete,
)
import main  # noqa: E402


def _fake_role(role_id: int, name: str):
    return SimpleNamespace(id=role_id, name=name)


def _fake_guild(owner_id: int = 999):
    guild = MagicMock(spec=discord.Guild)
    guild.id = 12345
    guild.owner_id = owner_id
    guild.get_member.return_value = None
    return guild


def _fake_member(user_id: int, roles: list | None = None, admin_perm: bool = False, guild=None):
    g = guild or _fake_guild()
    member = MagicMock(spec=discord.Member)
    member.id = user_id
    member.roles = roles or []
    member.guild_permissions = SimpleNamespace(administrator=admin_perm)
    member.guild = g
    member.bot = False
    member.name = f"user-{user_id}"
    member.mention = f"<@{user_id}>"
    g.get_member.return_value = member
    return member


class TestConfigAndPermissions(unittest.TestCase):
    def test_is_admin_dm_safe_and_no_role_name_escalation(self):
        # DM context (guild is None, user is not discord.Member) must safely return False
        dm_interaction = SimpleNamespace(guild=None, user=SimpleNamespace(id=123))
        self.assertFalse(permissions.is_admin(dm_interaction))
        self.assertFalse(permissions.can_manage_relocation_nodes(dm_interaction))

        # Arbitrary user holding a spoofed role named "CEO Staff Moderator" must NOT gain privileges
        spoofed_role = _fake_role(888888888, "CEO Staff Moderator Admin")
        non_member = _fake_member(424242, roles=[spoofed_role], admin_perm=False)
        guild = _fake_guild(owner_id=999)
        self.assertFalse(security_alerts.is_ceo_or_server_owner(non_member, guild))
        self.assertFalse(security_alerts.is_admin_or_staff(non_member, guild))

    def test_parse_bool_and_int_malformed_safety(self):
        with patch.dict(os.environ, {"TEST_BAD_INT": "not-a-number", "TEST_BOOL": "false"}):
            self.assertEqual(config.parse_int("TEST_BAD_INT", 42), 42)
            self.assertFalse(config.parse_bool("TEST_BOOL", True))

    def test_staff_vs_admin_permission_tiers(self):
        guild = _fake_guild(owner_id=999)
        staff_role = _fake_role(555001, "Support")
        admin_role = _fake_role(555002, "Admin")
        head_admin_role = _fake_role(555003, "Head Admin")

        staff_member = _fake_member(201, roles=[staff_role], admin_perm=False, guild=guild)
        admin_member = _fake_member(202, roles=[admin_role], admin_perm=False, guild=guild)
        head_member = _fake_member(203, roles=[head_admin_role], admin_perm=False, guild=guild)

        with patch.object(config, "STAFF_ROLE_ID", 555001), patch.object(
            config, "ADMIN_ROLE_ID", 555002
        ), patch.object(config, "HEAD_ADMIN_ROLE_ID", 555003):
            staff_inter = SimpleNamespace(guild=guild, user=staff_member, client=None)
            admin_inter = SimpleNamespace(guild=guild, user=admin_member, client=None)
            head_inter = SimpleNamespace(guild=guild, user=head_member, client=None)

            self.assertTrue(permissions.is_staff_or_admin(staff_inter))
            self.assertFalse(permissions.is_admin(staff_inter))
            self.assertTrue(permissions.is_admin(admin_inter))
            self.assertTrue(permissions.is_admin(head_inter))


class TestSlashVisibilityAndAbuseGuard(unittest.IsolatedAsyncioTestCase):
    async def test_staff_and_admin_commands_visible_with_manage_messages(self):
        bot = main.LumenHelper()
        bot.wait_until_ready = AsyncMock(return_value=None)
        try:
            await bot.setup_hook()
            cmd_map = {c.name: c for c in bot.tree.get_commands()}

            staff_visible_cmds = [
                "fix-status",
                "userinfo",
                "txinfo",
                "restore-vm",
                "re-give",
                "vm-delete",
                "relocate",
                "relocate_node",
                "listabuse",
                "listabusers",
                "punish_all_abusers",
                "suspend",
                "unsuspend",
                "abusers",
                "backup",
                "purge-inactive",
                "set_log_channel",
                "resolve-ticket",
                "ticket-audit",
                "ticket-stats",
            ]
            for name in staff_visible_cmds:
                cmd = cmd_map[name]
                self.assertIsNotNone(cmd.default_permissions, f"/{name} missing default_permissions")
                self.assertTrue(cmd.default_permissions.manage_messages, f"/{name} should allow manage_messages")
                self.assertFalse(cmd.default_permissions.administrator, f"/{name} must NOT require administrator")

            ceo_only_cmds = ["add_bolts", "2x", "adopt-vm", "staff-strike", "list-ba", "secure-ba", "activity-grace"]
            for name in ceo_only_cmds:
                cmd = cmd_map[name]
                self.assertIsNotNone(cmd.default_permissions, f"/{name} missing default_permissions")
                self.assertTrue(cmd.default_permissions.administrator, f"/{name} should require administrator")
        finally:
            await bot.close()

    async def test_abuse_slash_permission_check_does_not_await_bool(self):
        cog = abuse.Abuse(MagicMock())
        guild = _fake_guild(owner_id=999)
        plain_user = _fake_member(301, roles=[], admin_perm=False, guild=guild)
        interaction = MagicMock()
        interaction.guild = guild
        interaction.user = plain_user
        interaction.response = MagicMock()
        interaction.response.send_message = AsyncMock()

        await cog.abusers_cmd.callback(cog, interaction)
        interaction.response.send_message.assert_awaited_once()
        self.assertIn("Admin privileges required", interaction.response.send_message.call_args.args[0])


class TestFormattingAndValidation(unittest.TestCase):
    def test_format_discord_timestamp_and_non_finite_guards(self):
        out = formatting.format_discord_timestamp("2026-01-15T12:00:00Z")
        self.assertIn("<t:", out)
        self.assertIn(":R>", out)
        self.assertEqual(formatting.format_discord_timestamp("no expiry"), "N/A")

        self.assertFalse(formatting.is_valid_positive_amount(float("nan")))
        self.assertFalse(formatting.is_valid_positive_amount(float("inf")))
        self.assertFalse(formatting.is_valid_positive_amount(0.0))
        self.assertTrue(formatting.is_valid_positive_amount(25.5))
        self.assertTrue(formatting.is_valid_non_negative_amount(0.0))
        self.assertEqual(formatting.safe_float(float("nan"), 1.0), 1.0)

    def test_add_chunked_fields_respects_discord_limits(self):
        embed = discord.Embed(title="Test")
        lines = [f"Entry {i}: " + ("x" * 120) for i in range(25)]
        formatting.add_chunked_fields(embed, "Records", lines, max_len=500, max_fields=6)
        self.assertGreater(len(embed.fields), 1)
        self.assertLessEqual(len(embed.fields), 6)
        for field in embed.fields:
            self.assertLessEqual(len(field.value), 500)

    def test_validate_grant_reasons_allows_y_words_and_urls(self):
        # Normal English words containing 'y' (rhythms/system/crypts) & valid URL proof
        ok, msg = economy_admin.validate_grant_reasons(
            "Compensating user for system rhythms downtime incident",
            "https://discord.com/channels/123456/789012/345678",
        )
        self.assertTrue(ok, f"Expected valid grant reason, got: {msg}")

        # Keyboard mash still rejected
        ok_bad, _ = economy_admin.validate_grant_reasons(
            "asdfghjkl qwertzuiop zxcvbnm",
            "ticket-123",
        )
        self.assertFalse(ok_bad)


class TestTicketScoring(unittest.TestCase):
    def test_code_blocks_and_attachments_score_as_substantive(self):
        code_reply = "Try running:\n```bash\nsystemctl restart nginx\nsystemctl status nginx\n```"
        self.assertFalse(tickets.is_trivial_message(code_reply, has_attachments=False))
        words = tickets.clean_text_words(code_reply)
        self.assertIn("systemctl", words)
        self.assertIn("nginx", words)

        # Attachment-only or short message + screenshot attachment is substantive
        self.assertFalse(tickets.is_trivial_message("see log", has_attachments=True))
        # Plain "hi" without attachment remains trivial
        self.assertTrue(tickets.is_trivial_message("hi", has_attachments=False))


class TestTrackerFixes(unittest.IsolatedAsyncioTestCase):
    async def test_dm_message_blocked_and_buffer_rollback_on_api_failure(self):
        bot = MagicMock()
        cog = tracker.Tracker(bot)

        # DM message (guild is None) must NOT increment _message_buffer
        dm_msg = SimpleNamespace(
            author=SimpleNamespace(id=111, bot=False),
            guild=None,
            channel=SimpleNamespace(id=222),
            content="farming messages in DM",
        )
        await cog.on_message(dm_msg)
        self.assertEqual(cog._message_buffer, {})

        # Guild message gets buffered and restored if add_message fails
        cog._message_buffer["111"] = 5
        with patch.object(tracker.panel_api, "add_message", new=AsyncMock(return_value=False)):
            had_failures = await cog._flush_messages()
        self.assertTrue(had_failures)
        self.assertEqual(cog._message_buffer.get("111"), 5)


class TestBackgroundTasksFixes(unittest.IsolatedAsyncioTestCase):
    async def test_ptero_dm_not_marked_sent_when_dm_fails(self):
        bot = MagicMock()
        user_mock = MagicMock()
        user_mock.send = AsyncMock(side_effect=RuntimeError("DM delivery failed"))
        bot.get_user.return_value = user_mock

        cog = background_tasks.BackgroundTasks(bot)
        # Do not auto-start loops during test; cancel safely in case __init__ didn't start them
        queue_item = {
            "id": 77,
            "discord_id": "123456789012345678",
            "status": "complete",
            "panel_fqdn": "panel.example.com",
        }
        with patch.object(
            background_tasks.panel_api,
            "poll_pterodactyl_dm_queue",
            new=AsyncMock(return_value=[queue_item]),
        ), patch.object(
            background_tasks.panel_api,
            "mark_pterodactyl_dm_sent",
            new=AsyncMock(return_value=True),
        ) as mark_mock:
            await cog.pterodactyl_dm_task()
            mark_mock.assert_not_called()


class TestBoosterAndVmAndPurgeFixes(unittest.IsolatedAsyncioTestCase):
    async def test_punish_confirm_modal_rejects_mismatch(self):
        bot = MagicMock()
        admin = SimpleNamespace(id=1, mention="<@1>")
        abuser = {"discord_id": "999", "user_id": 5, "discord_username": "alice", "name": "Alice"}
        modal = booster_abuse.PunishConfirmModal(abuser=abuser, admin=admin, bot=bot)
        modal.target_input._value = "wrong_user"

        interaction = MagicMock()
        interaction.response = MagicMock()
        interaction.response.send_message = AsyncMock()
        await modal.on_submit(interaction)

        interaction.response.send_message.assert_awaited_once()
        sent_text = interaction.response.send_message.call_args.args[0]
        self.assertIn("mismatch", sent_text.lower())

    async def test_spoofed_booster_role_name_grants_no_immunity(self):
        guild = MagicMock()
        guild.premium_subscriber_role = SimpleNamespace(id=777, name="Nitro Booster")
        spoofed_role = SimpleNamespace(id=111, name="Fake Server Booster")
        member = SimpleNamespace(
            id=555,
            premium_since=None,
            roles=[spoofed_role],
        )
        guild.get_member.return_value = member
        bot = MagicMock()
        bot.guilds = [guild]

        is_boosting, _, had_err = await booster_abuse._check_user_active_booster(bot, "555")
        self.assertFalse(is_boosting)
        self.assertFalse(had_err)

    async def test_vm_delete_modal_title_limit(self):
        modal = vm_delete.VmDeleteWrittenModal("123456789012345678901234567890", AsyncMock())
        self.assertLessEqual(len(modal.title), 45)

    async def test_vm_delete_dispatch_and_modal_defer_before_rest(self):
        call_order: list[str] = []
        admin = SimpleNamespace(id=1, mention="<@1>", display_name="Admin")
        target = SimpleNamespace(id=2, mention="<@2>", display_name="Target")
        channel = MagicMock()
        channel.mention = "#general"
        channel.send = AsyncMock(side_effect=lambda **kw: call_order.append("channel.send") or SimpleNamespace(id=99))

        admin_select_view = SimpleNamespace(
            admin=admin,
            target_user=target,
            channel=channel,
            user_history={"user": {"email": "u@example.com"}},
            selected_server={"id": 10, "vmid": 100, "name": "VM1", "node_name": "DE-1"},
        )
        dispatch_view = vm_delete.AdminConfirmSendView(admin_select_view)
        interaction = MagicMock()
        interaction.response = MagicMock()
        interaction.response.defer = AsyncMock(side_effect=lambda **kw: call_order.append("defer"))
        interaction.edit_original_response = AsyncMock(side_effect=lambda **kw: call_order.append("edit_original"))
        interaction.followup = MagicMock()
        interaction.followup.send = AsyncMock()

        await dispatch_view.btn_dispatch.callback(interaction)
        self.assertEqual(call_order[:2], ["defer", "channel.send"])

        modal_order: list[str] = []
        double_view = vm_delete.DoubleConfirmView(
            admin=admin,
            target_user=target,
            server={"id": 10, "vmid": 100, "name": "VM1", "node_name": "DE-1"},
            user_history={"user": {"email": "u@example.com"}},
            channel=channel,
            step1_time="2026-01-01 00:00:00 UTC",
            prompt_message=MagicMock(edit=AsyncMock(side_effect=lambda **kw: modal_order.append("message.edit"))),
        )
        btn_interaction = MagicMock()
        btn_interaction.guild = SimpleNamespace(name="TestGuild")
        btn_interaction.channel = SimpleNamespace(name="vm-delete")
        btn_interaction.response = MagicMock()
        captured_modal = {}
        btn_interaction.response.send_modal = AsyncMock(side_effect=lambda m: captured_modal.setdefault("modal", m))
        await double_view.btn_proceed.callback(btn_interaction)

        modal_interaction = MagicMock()
        modal_interaction.response = MagicMock()
        modal_interaction.response.defer = AsyncMock(side_effect=lambda **kw: modal_order.append("modal.defer"))
        modal_interaction.edit_original_response = AsyncMock()
        with patch.object(vm_delete.panel_api, "delete_vm", new=AsyncMock(return_value={"ok": False, "error": "test"})):
            await captured_modal["modal"].on_success_callback(modal_interaction, "I agree to vm 100 deletion")
        self.assertEqual(modal_order[:2], ["modal.defer", "message.edit"])

    async def test_relocate_strict_allow_relocation_filter(self):
        # String "0" or False must NOT pass strict allow_relocation == True check
        admin = SimpleNamespace(id=1, mention="<@1>")
        target = SimpleNamespace(id=2, mention="<@2>")
        channel = SimpleNamespace(mention="#test")
        nodes = [
            {"id": 1, "name": "SrcNode", "allow_relocation": True},
            {"id": 2, "name": "DisabledNode", "allow_relocation": False},
            {"id": 3, "name": "TruthyStringZero", "allow_relocation": "0"},
            {"id": 4, "name": "TargetNode", "allow_relocation": True, "free_ips_count": 3},
        ]
        servers = [{"id": 10, "vmid": 100, "name": "TestVM", "node_id": 1, "memory_mb": 2048}]
        view = relocate.AdminRelocateSelectView(admin, target, servers, nodes, channel)
        view.server_select._values = ["10"]

        interaction = MagicMock()
        interaction.response = MagicMock()
        interaction.response.edit_message = AsyncMock()
        interaction.response.send_message = AsyncMock()

        await view.on_server_chosen(interaction)
        # Only node id 4 ("TargetNode") should be selectable
        self.assertEqual([opt.value for opt in view.node_select.options], ["4"])

    async def test_purge_persistent_custom_id_and_atomic_save(self):
        session = {
            "session_id": "sess_test_1",
            "current_page": 0,
            "servers": {"1": {"name": "s1", "vmid": 101, "confirmed": False, "deleted": False}},
            "status": "active",
        }
        view = purge.AdminDashboardView(session)
        custom_ids = [item.custom_id for item in view.children if hasattr(item, "custom_id")]
        self.assertIn("purge_dash:prev:sess_test_1", custom_ids)
        self.assertIn("purge_dash:next:sess_test_1", custom_ids)
        self.assertIn("purge_dash:refresh:sess_test_1", custom_ids)
        self.assertIn("purge_dash:delete:sess_test_1", custom_ids)
        self.assertIn("purge_dash:cancel:sess_test_1", custom_ids)

        # Atomic JSON save test
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_file = os.path.join(tmpdir, "purge_sessions.json")
            with patch.object(purge, "DATA_FILE", tmp_file):
                cog = purge.Purge(MagicMock())
                cog.sessions = {"sess_test_1": session}
                await cog.save_state()
                self.assertTrue(os.path.exists(tmp_file))


class TestMultiBoostTracking(unittest.IsolatedAsyncioTestCase):
    def test_parse_boost_message_count(self):
        self.assertEqual(tracker.parse_boost_message_count(SimpleNamespace(content="")), 1)
        self.assertEqual(tracker.parse_boost_message_count(SimpleNamespace(content="1")), 1)
        self.assertEqual(tracker.parse_boost_message_count(SimpleNamespace(content="2")), 2)
        self.assertEqual(tracker.parse_boost_message_count(SimpleNamespace(content=" 3 ")), 3)
        self.assertEqual(tracker.parse_boost_message_count(SimpleNamespace(content="not-a-num")), 1)
        self.assertEqual(tracker.parse_boost_message_count(SimpleNamespace(content="999")), 255)

    async def test_boost_system_message_cancels_fallback_and_sends_exact_count(self):
        bot = MagicMock()
        bot.dispatch = MagicMock()
        cog = tracker.Tracker(bot)

        guild = SimpleNamespace(id=1, premium_subscription_count=10)
        before = SimpleNamespace(id=123, bot=False, premium_since=None, guild=guild)
        after = SimpleNamespace(id=123, bot=False, premium_since="2026-12-25T07:00:00Z", guild=guild)
        msg = SimpleNamespace(
            id=9001,
            type=discord.MessageType.premium_guild_subscription,
            content="2",
            author=after,
            guild=guild,
            channel=SimpleNamespace(id=999),
        )

        add_mock = AsyncMock(return_value={"ok": True, "total_real_boosts": 2})
        status_mock = AsyncMock(return_value={"ok": True})
        with patch.object(tracker, "BOOST_FALLBACK_DELAY_SECONDS", 0.2), patch.object(
            tracker.panel_api, "add_boost", new=add_mock
        ), patch.object(tracker.panel_api, "update_booster_status", new=status_mock):
            await cog.on_member_update(before, after)
            await cog._handle_boost_system_message(msg)
            # Duplicate replay of the same message ID must be ignored
            await cog._handle_boost_system_message(msg)
            await asyncio.sleep(0.3)

        add_mock.assert_awaited_once_with("123", guild_boost_count=10, count=2, message_id="9001")

    async def test_late_system_message_after_fallback_sends_delta_only(self):
        bot = MagicMock()
        bot.dispatch = MagicMock()
        cog = tracker.Tracker(bot)

        guild = SimpleNamespace(id=1, premium_subscription_count=5)
        before = SimpleNamespace(id=456, bot=False, premium_since=None, guild=guild)
        after = SimpleNamespace(id=456, bot=False, premium_since="2026-12-25T07:00:00Z", guild=guild)
        msg = SimpleNamespace(
            id=9002,
            type=discord.MessageType.premium_guild_tier_1,
            content="2",
            author=after,
            guild=guild,
            channel=SimpleNamespace(id=999),
        )

        add_mock = AsyncMock(return_value={"ok": True})
        status_mock = AsyncMock(return_value={"ok": True})
        with patch.object(tracker, "BOOST_FALLBACK_DELAY_SECONDS", 0.01), patch.object(
            tracker.panel_api, "add_boost", new=add_mock
        ), patch.object(tracker.panel_api, "update_booster_status", new=status_mock):
            await cog.on_member_update(before, after)
            await asyncio.sleep(0.05)
            await cog._handle_boost_system_message(msg)

        self.assertEqual(add_mock.await_count, 2)
        first_call = add_mock.await_args_list[0].kwargs
        second_call = add_mock.await_args_list[1].kwargs
        self.assertEqual(first_call["count"], 1)
        self.assertEqual(second_call["count"], 1)
        self.assertEqual(second_call["message_id"], "9002")

    async def test_second_boost_with_existing_premium_since_is_counted(self):
        bot = MagicMock()
        bot.dispatch = MagicMock()
        cog = tracker.Tracker(bot)

        guild = SimpleNamespace(id=1, premium_subscription_count=12)
        member = SimpleNamespace(id=789, bot=False, premium_since="2026-12-20T00:00:00Z", guild=guild)
        msg = SimpleNamespace(
            id=9003,
            type=discord.MessageType.premium_guild_subscription,
            content="",
            author=member,
            guild=guild,
            channel=SimpleNamespace(id=config.IGNORED_CHANNEL_IDS[0] if config.IGNORED_CHANNEL_IDS else 555),
        )

        add_mock = AsyncMock(return_value={"ok": True})
        status_mock = AsyncMock(return_value={"ok": True})
        with patch.object(tracker.panel_api, "add_boost", new=add_mock), patch.object(
            tracker.panel_api, "update_booster_status", new=status_mock
        ):
            await cog.on_message(msg)
            await asyncio.gather(*list(cog._bg_tasks), return_exceptions=True)

        add_mock.assert_awaited_once_with("789", guild_boost_count=12, count=1, message_id="9003")

    async def test_scan_guild_boost_history_counts_only_current_streak(self):
        import datetime

        now = datetime.datetime.now(datetime.timezone.utc)
        m1 = SimpleNamespace(id=111, bot=False, premium_since=now - datetime.timedelta(days=5))
        m2 = SimpleNamespace(id=222, bot=False, premium_since=now - datetime.timedelta(days=2))
        m3 = SimpleNamespace(id=333, bot=False, premium_since=now - datetime.timedelta(days=1))

        messages = [
            # m1 boosted twice during current streak (1 + 1 = 2)
            SimpleNamespace(type=discord.MessageType.premium_guild_subscription, content="", author=m1, created_at=now - datetime.timedelta(days=1)),
            SimpleNamespace(type=discord.MessageType.premium_guild_tier_1, content="", author=m1, created_at=now - datetime.timedelta(days=5)),
            # m1 old message before current premium_since (must be ignored)
            SimpleNamespace(type=discord.MessageType.premium_guild_subscription, content="2", author=m1, created_at=now - datetime.timedelta(days=30)),
            # m2 boosted 2 at once during current streak
            SimpleNamespace(type=discord.MessageType.premium_guild_subscription, content="2", author=m2, created_at=now - datetime.timedelta(days=2)),
            # normal chat message (ignored)
            SimpleNamespace(type=discord.MessageType.default, content="5", author=m3, created_at=now),
        ]

        class FakeChannel:
            async def history(self, limit=1000, oldest_first=False):
                for m in messages:
                    yield m

        guild = SimpleNamespace(id=99, premium_subscribers=[m1, m2, m3], system_channel=FakeChannel())
        counts = await background_tasks.scan_guild_boost_history(guild, days=90, limit=1000)
        self.assertEqual(counts, {"111": 2, "222": 2, "333": 1})


if __name__ == "__main__":
    unittest.main()
