"""
cogs/tracker.py — Message, Invite & Boost Activity Tracker
==========================================================
Fixes applied:
  - Blocks DM message-farming exploit (requires message.guild)
  - Ignores bot accounts on join/leave/update
  - Atomic message-buffer snapshot with re-queue rollback & backoff on panel outage
  - Per-guild asyncio.Lock around invite snapshots to eliminate join race conditions
  - Safe cog_load/cog_unload task tracking & cleanup
"""
from __future__ import annotations

import asyncio
import datetime
import time

import discord
from discord.ext import commands

import config
import panel_api


class Tracker(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot
        self.invites: dict[int, dict[str, dict]] = {}
        self._deleted_invites: dict[int, dict[str, dict]] = {}
        self._message_buffer: dict[str, int] = {}
        self._flush_task: asyncio.Task | None = None
        self._flush_lock = asyncio.Lock()
        self._guild_locks: dict[int, asyncio.Lock] = {}
        self._bg_tasks: set[asyncio.Task] = set()

    def _get_guild_lock(self, guild_id: int) -> asyncio.Lock:
        lock = self._guild_locks.get(guild_id)
        if lock is None:
            lock = asyncio.Lock()
            self._guild_locks[guild_id] = lock
        return lock

    def _spawn_task(self, coro) -> asyncio.Task:
        task = asyncio.create_task(coro)
        self._bg_tasks.add(task)
        task.add_done_callback(self._bg_tasks.discard)
        return task

    async def cog_load(self) -> None:
        self._flush_task = asyncio.create_task(self._periodic_flush())
        if self.bot.is_ready():
            for guild in self.bot.guilds:
                await self._cache_guild_invites(guild)

    async def cog_unload(self) -> None:
        if self._flush_task:
            self._flush_task.cancel()
            try:
                await self._flush_task
            except asyncio.CancelledError:
                pass
        for t in list(self._bg_tasks):
            t.cancel()
        if self._bg_tasks:
            await asyncio.gather(*self._bg_tasks, return_exceptions=True)
        await self._flush_messages()

    async def _periodic_flush(self) -> None:
        backoff = 30.0
        while True:
            try:
                await asyncio.sleep(backoff)
                had_failures = await self._flush_messages()
                backoff = min(120.0, backoff * 2) if had_failures else 30.0
            except asyncio.CancelledError:
                break
            except Exception as e:
                print(f"[tracker] Message buffer flush error: {e}")
                backoff = min(120.0, backoff * 2)

    async def _flush_messages(self) -> bool:
        """Flush buffered message counts; re-queue failed entries so counts are never lost."""
        async with self._flush_lock:
            if not self._message_buffer:
                return False
            snapshot = self._message_buffer
            self._message_buffer = {}

        failed: dict[str, int] = {}
        sem = asyncio.Semaphore(8)

        async def _flush_one(user_id: str, count: int) -> None:
            async with sem:
                try:
                    ok = await panel_api.add_message(user_id, amount=count)
                    if not ok:
                        failed[user_id] = failed.get(user_id, 0) + count
                except Exception as e:
                    print(f"[tracker] Failed to flush {count} messages for {user_id}: {e}")
                    failed[user_id] = failed.get(user_id, 0) + count

        await asyncio.gather(*(_flush_one(uid, cnt) for uid, cnt in snapshot.items()))

        if failed:
            for user_id, count in failed.items():
                self._message_buffer[user_id] = self._message_buffer.get(user_id, 0) + count
            return True
        return False

    # ── Invite cache ───────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_ready(self) -> None:
        for guild in self.bot.guilds:
            if guild.id not in self.invites:
                self._spawn_task(self._cache_guild_invites(guild))

    async def _cache_guild_invites(self, guild: discord.Guild) -> None:
        async with self._get_guild_lock(guild.id):
            try:
                invites = await guild.invites()
                self.invites[guild.id] = {
                    inv.code: {
                        "uses": inv.uses or 0,
                        "inviter": inv.inviter,
                        "inviter_id": str(inv.inviter.id) if inv.inviter else None,
                        "max_uses": inv.max_uses or 0,
                    }
                    for inv in invites
                }
                print(f"[tracker] Cached {len(invites)} invites for {guild.name}")

                to_sync = [
                    {"code": inv.code, "inviter_discord_id": str(inv.inviter.id)}
                    for inv in invites
                    if inv.inviter
                ]
                if to_sync:
                    self._spawn_task(panel_api.track_invites_bulk(to_sync))
            except discord.Forbidden:
                print(f"[tracker] Missing Manage Guild permission in {guild.name} — invite tracking disabled.")
            except Exception as e:
                print(f"[tracker] Failed to cache invites for {guild.name}: {e}")

    # ── Invite events ──────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_invite_create(self, invite: discord.Invite) -> None:
        if not invite.guild:
            return
        async with self._get_guild_lock(invite.guild.id):
            if invite.guild.id not in self.invites:
                self.invites[invite.guild.id] = {}
            self.invites[invite.guild.id][invite.code] = {
                "uses": invite.uses or 0,
                "inviter": invite.inviter,
                "inviter_id": str(invite.inviter.id) if invite.inviter else None,
                "max_uses": invite.max_uses or 0,
            }
        if invite.inviter:
            self._spawn_task(panel_api.track_invite_create(invite.code, str(invite.inviter.id)))

    @commands.Cog.listener()
    async def on_invite_delete(self, invite: discord.Invite) -> None:
        if not invite.guild:
            return
        guild_id = invite.guild.id
        async with self._get_guild_lock(guild_id):
            guild_invites = self.invites.get(guild_id, {})
            cached_info = guild_invites.pop(invite.code, None)

            inviter = invite.inviter or (cached_info.get("inviter") if cached_info else None)
            inviter_id = str(inviter.id) if inviter else (cached_info.get("inviter_id") if cached_info else None)
            max_uses = cached_info.get("max_uses", 0) if cached_info else (invite.max_uses or 0)
            uses = cached_info.get("uses", 0) if cached_info else (invite.uses or 0)

            if guild_id not in self._deleted_invites:
                self._deleted_invites[guild_id] = {}

            now = time.time()
            self._deleted_invites[guild_id][invite.code] = {
                "inviter": inviter,
                "inviter_id": inviter_id,
                "max_uses": max_uses,
                "uses": uses,
                "timestamp": now,
            }

            for code, data in list(self._deleted_invites[guild_id].items()):
                if now - data["timestamp"] > 60.0:
                    self._deleted_invites[guild_id].pop(code, None)

    # ── Member join ────────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_member_join(self, member: discord.Member) -> None:
        if member.bot:
            return
        guild = member.guild
        used_inviter = None
        used_code = None

        async with self._get_guild_lock(guild.id):
            try:
                new_invites = await guild.invites()
                old_invites = self.invites.get(guild.id, {})
                new_invites_dict = {inv.code: inv for inv in new_invites}

                # 1. Standard increment detection
                for inv in new_invites:
                    old_data = old_invites.get(inv.code)
                    old_uses = old_data["uses"] if isinstance(old_data, dict) else (old_data or 0)
                    if (inv.uses or 0) > old_uses:
                        used_inviter = inv.inviter
                        used_code = inv.code
                        break

                # 2. Single-use / max-use consumed invite recovery
                if not used_inviter:
                    missing_codes = set(old_invites.keys()) - set(new_invites_dict.keys())
                    for code in missing_codes:
                        old_data = old_invites.get(code)
                        if isinstance(old_data, dict):
                            max_u = old_data.get("max_uses", 0)
                            cur_u = old_data.get("uses", 0)
                            if max_u == 1 or (max_u > 0 and cur_u == max_u - 1):
                                used_inviter = old_data.get("inviter")
                                used_code = code
                                print(f"[tracker] Recovered consumed invite '{code}' for {member} (creator: {used_inviter})")
                                break

                # 3. Recently deleted single-use/exhausted invite buffer
                if not used_inviter and guild.id in self._deleted_invites:
                    now = time.time()
                    for code, data in list(self._deleted_invites[guild.id].items()):
                        max_u = data.get("max_uses", 0)
                        cur_u = data.get("uses", 0)
                        is_exhaustible = (max_u == 1) or (max_u > 0 and cur_u == max_u - 1)
                        if is_exhaustible and now - data["timestamp"] <= 15.0 and data.get("inviter"):
                            used_inviter = data["inviter"]
                            used_code = code
                            self._deleted_invites[guild.id].pop(code, None)
                            break

                self.invites[guild.id] = {
                    inv.code: {
                        "uses": inv.uses or 0,
                        "inviter": inv.inviter,
                        "inviter_id": str(inv.inviter.id) if inv.inviter else None,
                        "max_uses": inv.max_uses or 0,
                    }
                    for inv in new_invites
                }

            except discord.Forbidden:
                print(f"[tracker] Missing Manage Guild permission in {guild.name} on member join.")
            except Exception as e:
                print(f"[tracker] on_member_join invite check failed: {e}")

        if used_inviter:
            inviter_id_int = getattr(used_inviter, "id", None)
            if inviter_id_int and inviter_id_int == member.id:
                print(f"[tracker] Blocked self-invite: {member} ({member.id})")
                return

            account_age = datetime.datetime.now(datetime.timezone.utc) - member.created_at
            is_fake = account_age.days < 90

            async def _process_join() -> None:
                try:
                    res = await panel_api.add_invited_user(
                        discord_id=str(member.id),
                        inviter_id=str(used_inviter.id),
                        is_fake=is_fake,
                        guild_member_count=member.guild.member_count if member.guild else None,
                    )
                    self.bot.dispatch("invite_reward", member, used_inviter, res, is_fake)
                except Exception as ex:
                    print(f"[tracker] _process_join error: {ex}")

            self._spawn_task(_process_join())
            print(f"[tracker] {member} joined via {used_inviter} (code={used_code}, fake={is_fake})")

    # ── Member leave ───────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_member_remove(self, member: discord.Member) -> None:
        if member.bot:
            return
        self._spawn_task(panel_api.update_invited_user_status(str(member.id), "left"))
        self._spawn_task(panel_api.update_booster_status(str(member.id), is_boosting=False, left_server=True))

    # ── Message counting ───────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_message(self, message: discord.Message) -> None:
        if message.author.bot or not message.guild:
            return
        if message.channel.id in config.IGNORED_CHANNEL_IDS:
            return

        uid = str(message.author.id)
        self._message_buffer[uid] = self._message_buffer.get(uid, 0) + 1

    # ── Boost tracking ─────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_member_update(self, before: discord.Member, after: discord.Member) -> None:
        if after.bot:
            return
        if before.premium_since is None and after.premium_since is not None:
            async def _process_boost() -> None:
                try:
                    res = await panel_api.add_boost(
                        str(after.id),
                        guild_boost_count=after.guild.premium_subscription_count if after.guild else None,
                    )
                    self.bot.dispatch("boost_reward", after, res)
                except Exception as ex:
                    print(f"[tracker] _process_boost error: {ex}")

            self._spawn_task(_process_boost())
            self._spawn_task(panel_api.update_booster_status(str(after.id), is_boosting=True))
            print(f"[tracker] {after} boosted the server.")

        elif before.premium_since is not None and after.premium_since is None:
            self._spawn_task(panel_api.update_booster_status(str(after.id), is_boosting=False))
            print(f"[tracker] {after} removed their server boost.")


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(Tracker(bot))
