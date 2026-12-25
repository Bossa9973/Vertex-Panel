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
from collections import deque
import datetime
import time

import discord
from discord.ext import commands

import config
import panel_api

BOOST_MESSAGE_TYPES: frozenset[discord.MessageType] = frozenset({
    discord.MessageType.premium_guild_subscription,
    discord.MessageType.premium_guild_tier_1,
    discord.MessageType.premium_guild_tier_2,
    discord.MessageType.premium_guild_tier_3,
})

BOOST_FALLBACK_DELAY_SECONDS = 4.0
BOOST_DEDUP_WINDOW_SECONDS = 15.0


def parse_boost_message_count(message: discord.Message) -> int:
    """Parse how many boosts a Discord boost system message represents (default 1)."""
    raw = (getattr(message, "content", None) or "").strip()
    if raw.isdigit():
        return max(1, min(255, int(raw)))
    return 1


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
        # Boost deduplication state between on_message (system msg) and on_member_update
        self._pending_boost_tasks: dict[str, asyncio.Task] = {}
        self._recent_msg_boost_ts: dict[str, float] = {}
        self._recent_member_update_boost_ts: dict[str, float] = {}
        self._seen_boost_msg_ids: deque[str] = deque(maxlen=500)
        self._seen_boost_msg_set: set[str] = set()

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
        for t in list(self._pending_boost_tasks.values()):
            t.cancel()
        if self._pending_boost_tasks:
            await asyncio.gather(*self._pending_boost_tasks.values(), return_exceptions=True)
        self._pending_boost_tasks.clear()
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

    # ── Message counting & boost system messages ───────────────────────────────

    def _mark_boost_msg_seen(self, message_id: str) -> bool:
        """Return True if this message_id is new, False if already processed."""
        if message_id in self._seen_boost_msg_set:
            return False
        if len(self._seen_boost_msg_ids) == self._seen_boost_msg_ids.maxlen:
            oldest = self._seen_boost_msg_ids.popleft()
            self._seen_boost_msg_set.discard(oldest)
        self._seen_boost_msg_ids.append(message_id)
        self._seen_boost_msg_set.add(message_id)
        return True

    async def _handle_boost_system_message(self, message: discord.Message) -> None:
        uid = str(message.author.id)
        msg_id = str(message.id)
        if not self._mark_boost_msg_seen(msg_id):
            return

        count = parse_boost_message_count(message)
        now = time.monotonic()
        self._recent_msg_boost_ts[uid] = now

        # Cancel any pending on_member_update fallback so the 1st boost isn't double-counted
        pending = self._pending_boost_tasks.pop(uid, None)
        if pending and not pending.done():
            pending.cancel()

        # If a late system message arrives after the fallback already sent +1, only send the delta
        fallback_ts = self._recent_member_update_boost_ts.get(uid)
        delta = count
        if fallback_ts is not None and (now - fallback_ts) <= BOOST_DEDUP_WINDOW_SECONDS:
            self._recent_member_update_boost_ts.pop(uid, None)
            delta = max(0, count - 1)

        if delta <= 0:
            print(f"[tracker] Deduped boost system message {msg_id} for {message.author} (already counted via member_update).")
            return

        try:
            res = await panel_api.add_boost(
                uid,
                guild_boost_count=message.guild.premium_subscription_count if message.guild else None,
                count=delta,
                message_id=msg_id,
            )
            self.bot.dispatch("boost_reward", message.author, res)
        except Exception as ex:
            print(f"[tracker] _handle_boost_system_message error: {ex}")
        await panel_api.update_booster_status(uid, is_boosting=True)
        print(f"[tracker] {message.author} boosted the server (+{delta}, msg_count={count}, msg={msg_id}).")

    @commands.Cog.listener()
    async def on_message(self, message: discord.Message) -> None:
        if message.author.bot or not message.guild:
            return
        # Handle official Discord boost system messages even if system_channel is ignored for chat counting
        if getattr(message, "type", None) in BOOST_MESSAGE_TYPES:
            self._spawn_task(self._handle_boost_system_message(message))
            return
        if message.channel.id in config.IGNORED_CHANNEL_IDS:
            return

        uid = str(message.author.id)
        self._message_buffer[uid] = self._message_buffer.get(uid, 0) + 1

    # ── Boost tracking (fallback + unboost detection) ──────────────────────────

    @commands.Cog.listener()
    async def on_member_update(self, before: discord.Member, after: discord.Member) -> None:
        if after.bot:
            return
        if before.premium_since is None and after.premium_since is not None:
            uid = str(after.id)
            self._spawn_task(panel_api.update_booster_status(uid, is_boosting=True))

            # Wait briefly for Discord's boost system message (which carries multi-boost count).
            # If no system message arrives (e.g. system_channel disabled), fall back to +1.
            existing_pending = self._pending_boost_tasks.pop(uid, None)
            if existing_pending and not existing_pending.done():
                existing_pending.cancel()

            async def _fallback_boost() -> None:
                try:
                    await asyncio.sleep(BOOST_FALLBACK_DELAY_SECONDS)
                    msg_ts = self._recent_msg_boost_ts.get(uid)
                    if msg_ts is not None and (time.monotonic() - msg_ts) <= BOOST_DEDUP_WINDOW_SECONDS:
                        return
                    self._recent_member_update_boost_ts[uid] = time.monotonic()
                    res = await panel_api.add_boost(
                        uid,
                        guild_boost_count=after.guild.premium_subscription_count if after.guild else None,
                        count=1,
                    )
                    self.bot.dispatch("boost_reward", after, res)
                    print(f"[tracker] {after} boosted the server (member_update fallback +1).")
                except asyncio.CancelledError:
                    return
                except Exception as ex:
                    print(f"[tracker] _fallback_boost error: {ex}")
                finally:
                    if self._pending_boost_tasks.get(uid) is asyncio.current_task():
                        self._pending_boost_tasks.pop(uid, None)

            task = self._spawn_task(_fallback_boost())
            self._pending_boost_tasks[uid] = task

        elif before.premium_since is not None and after.premium_since is None:
            uid = str(after.id)
            pending = self._pending_boost_tasks.pop(uid, None)
            if pending and not pending.done():
                pending.cancel()
            self._spawn_task(panel_api.update_booster_status(uid, is_boosting=False))
            print(f"[tracker] {after} removed their server boost.")


async def setup(bot: commands.Bot) -> None:
    await bot.add_cog(Tracker(bot))
