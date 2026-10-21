from __future__ import annotations

import discord
from discord.ext import commands
import datetime
import panel_api

# Channels to ignore for message counting (e.g. bot-spam, announcements)
IGNORED_CHANNEL_IDS = {
    int(x.strip())
    for x in __import__('os').getenv("IGNORED_CHANNEL_IDS", "1502564847597125643").split(",")
    if x.strip().isdigit()
}

# Set to your showcase channel ID in .env, e.g. SHOWCASE_CHANNEL_ID=123456789
SHOWCASE_CHANNEL_ID = int(__import__('os').getenv("SHOWCASE_CHANNEL_ID", "0"))


class Tracker(commands.Cog):
    def __init__(self, bot: commands.Bot):
        self.bot = bot
        # guild_id → { invite_code: {"uses": int, "inviter": User/Member, "inviter_id": str, "max_uses": int} }
        self.invites: dict[int, dict[str, dict]] = {}
        # guild_id → { invite_code: {"inviter": User/Member, "inviter_id": str, "timestamp": float} }
        self._deleted_invites: dict[int, dict[str, dict]] = {}
        # user_id → message count buffer
        self._message_buffer: dict[str, int] = {}
        self._flush_task: asyncio.Task | None = None

    async def cog_load(self):
        import asyncio
        self._flush_task = asyncio.create_task(self._periodic_flush())

    async def cog_unload(self):
        if self._flush_task:
            self._flush_task.cancel()
        await self._flush_messages()

    async def _periodic_flush(self):
        import asyncio
        while True:
            try:
                await asyncio.sleep(30.0)
                await self._flush_messages()
            except asyncio.CancelledError:
                break
            except Exception as e:
                print(f"[tracker] Message buffer flush error: {e}")

    async def _flush_messages(self):
        if not self._message_buffer:
            return
        buffer = self._message_buffer
        self._message_buffer = {}

        for user_id, count in buffer.items():
            try:
                await panel_api.add_message(user_id, amount=count)
            except Exception as e:
                print(f"[tracker] Failed to flush {count} messages for {user_id}: {e}")

    # ── Invite cache: populate on ready ────────────────────────────────────────

    @commands.Cog.listener()
    async def on_ready(self):
        for guild in self.bot.guilds:
            await self._cache_guild_invites(guild)

    async def _cache_guild_invites(self, guild: discord.Guild):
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
            print(f"[tracker] Cached {len(invites)} invites with metadata for {guild.name}")

            # Persist invite codes to panel DB asynchronously in one bulk request
            to_sync = [
                {"code": inv.code, "inviter_discord_id": str(inv.inviter.id)}
                for inv in invites
                if inv.inviter
            ]
            if to_sync:
                import asyncio
                asyncio.create_task(panel_api.track_invites_bulk(to_sync))
        except discord.Forbidden:
            print(f"[tracker] Missing Manage Guild permission in {guild.name} — invite tracking disabled.")
        except Exception as e:
            print(f"[tracker] Failed to cache invites for {guild.name}: {e}")

    # ── Invite events ──────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_invite_create(self, invite: discord.Invite):
        if invite.guild.id not in self.invites:
            self.invites[invite.guild.id] = {}
        self.invites[invite.guild.id][invite.code] = {
            "uses": invite.uses or 0,
            "inviter": invite.inviter,
            "inviter_id": str(invite.inviter.id) if invite.inviter else None,
            "max_uses": invite.max_uses or 0,
        }
        if invite.inviter:
            import asyncio
            asyncio.create_task(panel_api.track_invite_create(invite.code, str(invite.inviter.id)))

    @commands.Cog.listener()
    async def on_invite_delete(self, invite: discord.Invite):
        import time
        guild_id = invite.guild.id
        guild_invites = self.invites.get(guild_id, {})
        cached_info = guild_invites.pop(invite.code, None)

        # Buffer recently deleted invite for 30s to resolve single-use joins and race conditions
        inviter = invite.inviter or (cached_info.get("inviter") if cached_info else None)
        inviter_id = str(inviter.id) if inviter else (cached_info.get("inviter_id") if cached_info else None)

        if guild_id not in self._deleted_invites:
            self._deleted_invites[guild_id] = {}

        now = time.time()
        self._deleted_invites[guild_id][invite.code] = {
            "inviter": inviter,
            "inviter_id": inviter_id,
            "timestamp": now,
        }

        # Prune old deleted invites older than 60 seconds
        for code, data in list(self._deleted_invites[guild_id].items()):
            if now - data["timestamp"] > 60.0:
                self._deleted_invites[guild_id].pop(code, None)

    # ── Member join — detect which invite was used ─────────────────────────────

    @commands.Cog.listener()
    async def on_member_join(self, member: discord.Member):
        import time
        guild = member.guild
        used_inviter = None
        used_code = None

        try:
            new_invites = await guild.invites()
            old_invites = self.invites.get(guild.id, {})
            new_invites_dict = {inv.code: inv for inv in new_invites}

            # 1. Standard detection: did an existing invite increment its use count?
            for inv in new_invites:
                old_data = old_invites.get(inv.code)
                old_uses = old_data["uses"] if isinstance(old_data, dict) else (old_data or 0)
                if (inv.uses or 0) > old_uses:
                    used_inviter = inv.inviter
                    used_code = inv.code
                    break

            # 2. Single-use invite recovery:
            # Discord automatically deletes max_uses=1 invites upon use, removing them from guild.invites().
            # If no invite incremented, inspect invites that were in old_invites but missing from new_invites.
            if not used_inviter:
                missing_codes = set(old_invites.keys()) - set(new_invites_dict.keys())
                if missing_codes:
                    for code in missing_codes:
                        old_data = old_invites.get(code)
                        if isinstance(old_data, dict):
                            max_u = old_data.get("max_uses", 0)
                            cur_u = old_data.get("uses", 0)
                            # Single-use (max_uses=1) or last use consumed, or exactly 1 invite disappeared
                            if max_u == 1 or (max_u > 0 and cur_u == max_u - 1) or len(missing_codes) == 1:
                                used_inviter = old_data.get("inviter")
                                used_code = code
                                print(f"[tracker] Recovered single-use invite '{code}' consumed by {member} (creator: {used_inviter})")
                                break

            # 3. Buffer check: if on_invite_delete fired milliseconds before on_member_join
            if not used_inviter and guild.id in self._deleted_invites:
                now = time.time()
                for code, data in list(self._deleted_invites[guild.id].items()):
                    if now - data["timestamp"] <= 20.0 and data.get("inviter"):
                        used_inviter = data["inviter"]
                        used_code = code
                        print(f"[tracker] Matched join of {member} with recently deleted invite '{code}' (creator: {used_inviter})")
                        self._deleted_invites[guild.id].pop(code, None)
                        break

            # Refresh cache with newest invite snapshot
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
            pass  # Can't track invites without Manage Guild
        except Exception as e:
            print(f"[tracker] on_member_join invite check failed: {e}")

        if used_inviter:
            # Anti-Abuse 1: Self-Invite Prevention
            # If a user attempts to invite themselves (or an alt created on the same account), reject attribution immediately
            inviter_id_int = getattr(used_inviter, "id", None)
            if inviter_id_int and inviter_id_int == member.id:
                print(f"[tracker] Blocked self-invite: Member {member} ({member.id}) tried to claim rewards for inviting themselves.")
                return

            account_age = datetime.datetime.now(datetime.timezone.utc) - member.created_at
            is_fake = account_age.days < 90  # accounts < 90 days old = suspect
            import asyncio

            async def _process_join():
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

            asyncio.create_task(_process_join())
            print(f"[tracker] {member} joined via {used_inviter} (code={used_code}, fake={is_fake})")

    # ── Member leave ───────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_member_remove(self, member: discord.Member):
        import asyncio
        asyncio.create_task(panel_api.update_invited_user_status(str(member.id), "left"))
        # Notify panel of boost removal only if they were actually boosting
        if member.premium_since is not None:
            still_boosting = any(
                g.get_member(member.id) and g.get_member(member.id).premium_since is not None
                for g in self.bot.guilds if g.id != member.guild.id
            )
            if not still_boosting:
                asyncio.create_task(panel_api.update_booster_status(str(member.id), is_boosting=False))

    # ── Message counting (In-memory buffered) ──────────────────────────────────
    @commands.Cog.listener()
    async def on_message(self, message: discord.Message):
        if message.author.bot:
            return
        if message.channel.id in IGNORED_CHANNEL_IDS:
            return

        uid = str(message.author.id)
        self._message_buffer[uid] = self._message_buffer.get(uid, 0) + 1

    # ── Boost tracking ────────────────────────────────────────────────────────

    @commands.Cog.listener()
    async def on_member_update(self, before: discord.Member, after: discord.Member):
        import asyncio
        # Fires when a member starts boosting (premium_since goes from None → datetime)
        if before.premium_since is None and after.premium_since is not None:
            async def _process_boost():
                try:
                    res = await panel_api.add_boost(
                        str(after.id),
                        guild_boost_count=after.guild.premium_subscription_count if after.guild else None,
                    )
                    self.bot.dispatch("boost_reward", after, res)
                except Exception as ex:
                    print(f"[tracker] _process_boost error: {ex}")

            asyncio.create_task(_process_boost())
            asyncio.create_task(panel_api.update_booster_status(str(after.id), is_boosting=True))
            print(f"[tracker] {after} boosted the server.")

        # Fires when a member stops boosting (premium_since goes from datetime → None)
        elif before.premium_since is not None and after.premium_since is None:
            asyncio.create_task(panel_api.update_booster_status(str(after.id), is_boosting=False))
            print(f"[tracker] {after} removed their server boost.")


async def setup(bot: commands.Bot):
    await bot.add_cog(Tracker(bot))

