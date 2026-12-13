"""
main.py — Vertex Panel Discord Bot Entrypoint (LumenHelper)
============================================================
Loads all modular cogs, initializes slash command syncing cleanly (without
duplicate guild/global syncing or reconnect rate-limit storms), handles both
slash (`on_tree_error`) and prefix (`on_command_error`) errors, and closes the
shared panel HTTP client on shutdown.
"""
from __future__ import annotations

import asyncio
import discord
from discord.app_commands import AppCommandError, TransformerError
from discord.ext import commands

import config
import panel_api
from security_alerts import is_ceo_or_server_owner

COGS_TO_LOAD = [
    "cogs.tracker",
    "cogs.panel",
    "cogs.backup",
    "cogs.abuse",
    "cogs.purge",
    "cogs.booster_abuse",
    "cogs.event_2x",
    "cogs.tickets",
    "cogs.activity_grace",
    "cogs.background_tasks",
    "cogs.public",
    "cogs.admin_inspect",
    "cogs.vm_delete",
    "cogs.fix_status",
    "cogs.relocate",
    "cogs.redeploy",
    "cogs.regive",
    "cogs.adopt_vm",
    "cogs.economy_admin",
    "cogs.staff_discipline",
]

_VDB_ALIASES = {
    "listba": "list-ba",
    "punishba": "punish-ba",
    "secureba": "secure-ba",
    "syncba": "sync-ba",
}


def _get_command_prefixes(bot_instance: commands.Bot, message: discord.Message) -> list[str]:
    prefixes = ["!", "?"]
    raw = message.content or ""
    if raw[:4].lower() == "vdb ":
        # Match the exact casing + whitespace of the leading "vdb..." prefix
        stripped_len = len(raw) - len(raw[3:].lstrip())
        prefixes.insert(0, raw[:stripped_len])
    elif raw[:3].lower() == "vdb":
        prefixes.insert(0, raw[:3])
    return prefixes


class LumenHelper(commands.Bot):
    def __init__(self) -> None:
        intents = discord.Intents.default()
        intents.members = True
        intents.message_content = True
        intents.invites = True
        super().__init__(
            command_prefix=_get_command_prefixes,
            intents=intents,
            chunk_guilds_at_startup=False,
        )
        self._commands_synced = False
        self._chunk_task: asyncio.Task | None = None
        self.add_command(sync_commands_prefix)

    async def get_context(self, message: discord.Message, *, cls=commands.Context):
        ctx = await super().get_context(message, cls=cls)
        if ctx.valid is False and ctx.invoked_with:
            canonical = _VDB_ALIASES.get(ctx.invoked_with.lower())
            if canonical:
                cmd = self.get_command(canonical)
                if cmd is not None:
                    ctx.command = cmd
                    ctx.invoked_with = canonical
        return ctx

    async def setup_hook(self) -> None:
        for ext in COGS_TO_LOAD:
            try:
                await self.load_extension(ext)
            except Exception as e:
                print(f"[main] Failed to load extension {ext}: {e}")
                raise
        print(f"[main] Loaded {len(COGS_TO_LOAD)} cogs.")

    async def on_ready(self) -> None:
        print(f"Logged in as {self.user.name} ({self.user.id})")

        if not self._commands_synced:
            try:
                guild_id = config.DISCORD_GUILD_ID
                if guild_id:
                    guild_obj = discord.Object(id=guild_id)
                    self.tree.copy_global_to(guild=guild_obj)
                    await self.tree.sync(guild=guild_obj)
                    print(f"[main] Slash commands synced to guild {guild_id}.")
                else:
                    await self.tree.sync()
                    print("[main] Slash commands synced globally.")
                self._commands_synced = True
            except Exception as e:
                print(f"[main] Command sync error: {e}")

        if self._chunk_task is None or self._chunk_task.done():
            self._chunk_task = asyncio.create_task(self._chunk_guilds_bg())

    async def _chunk_guilds_bg(self) -> None:
        for guild in list(self.guilds):
            try:
                if not guild.chunked:
                    await guild.chunk()
                print(
                    f"[main] Guild {guild.name} ({guild.id}) chunked: "
                    f"{len(guild.members)} members, {len(guild.premium_subscribers)} boosters."
                )
            except Exception as e:
                print(f"[main] Guild chunk error on {guild.name}: {e}")

    async def close(self) -> None:
        if self._chunk_task and not self._chunk_task.done():
            self._chunk_task.cancel()
        try:
            await panel_api.close_client()
        except Exception as e:
            print(f"[main] Error closing panel_api client: {e}")
        await super().close()


@commands.command(name="sync")
async def sync_commands_prefix(ctx: commands.Context, mode: str = "") -> None:
    """CEO-only prefix command to force-sync slash commands (!sync or !sync clear-global)."""
    if not is_ceo_or_server_owner(ctx.author, ctx.guild):
        await ctx.send("❌ Access Denied. `!sync` is strictly restricted to the CEO / Server Owner.", delete_after=10)
        return

    active_bot: LumenHelper = ctx.bot
    mode_clean = (mode or "").strip().lower()
    guild_id = config.DISCORD_GUILD_ID or (ctx.guild.id if ctx.guild else 0)
    cleared_msg = ""

    if mode_clean in ("clear-global", "clearglobal", "clear_global"):
        app_id = active_bot.application_id or (active_bot.user.id if active_bot.user else None)
        if not app_id:
            await ctx.send("❌ Cannot clear global commands: application ID unavailable.")
            return
        await active_bot.http.bulk_upsert_global_commands(app_id, [])
        cleared_msg = " Cleared stale global commands."

    if guild_id:
        guild_obj = discord.Object(id=guild_id)
        active_bot.tree.copy_global_to(guild=guild_obj)
        synced = await active_bot.tree.sync(guild=guild_obj)
        active_bot._commands_synced = True
        await ctx.send(f"✅ Synced **{len(synced)}** slash command(s) to guild `{guild_id}`.{cleared_msg}")
    else:
        synced = await active_bot.tree.sync()
        active_bot._commands_synced = True
        await ctx.send(f"✅ Synced **{len(synced)}** global slash command(s).{cleared_msg}")


bot = LumenHelper()


@bot.tree.error
async def on_tree_error(interaction: discord.Interaction, error: AppCommandError) -> None:
    err_str = str(error)
    if "10062" in err_str or "Unknown interaction" in err_str:
        print(f"[tree_error] Interaction expired (10062): {error}")
        return

    print(f"[tree_error] Command error: {error}")
    if isinstance(error, TransformerError):
        err_msg = "Could not resolve the specified user or argument. Please pick a valid member or value."
    else:
        err_msg = err_str

    embed = discord.Embed(
        title="❌ Command Error",
        description=err_msg[:3900],
        color=0xEF4444,
    )
    embed.set_footer(text="Vertex Panel | Command System")

    try:
        if interaction.response.is_done():
            await interaction.followup.send(embed=embed, ephemeral=True)
        else:
            await interaction.response.send_message(embed=embed, ephemeral=True)
    except Exception as e:
        print(f"[tree_error] Failed to send error embed: {e}")


@bot.event
async def on_command_error(ctx: commands.Context, error: commands.CommandError) -> None:
    if isinstance(error, commands.CommandNotFound):
        return
    if isinstance(error, commands.MissingRequiredArgument):
        await ctx.send(f"❌ Missing argument `{error.param.name}` for `{ctx.prefix}{ctx.invoked_with}`.", delete_after=12)
        return
    if isinstance(error, (commands.BadArgument, commands.MemberNotFound, commands.UserNotFound)):
        await ctx.send(f"❌ Invalid argument: `{error}`", delete_after=12)
        return
    if isinstance(error, commands.NoPrivateMessage):
        await ctx.send("❌ This command cannot be used in Direct Messages.", delete_after=10)
        return
    if isinstance(error, commands.CheckFailure):
        await ctx.send("❌ Access Denied.", delete_after=8)
        return

    print(f"[command_error] {ctx.command}: {error}")
    await ctx.send(f"❌ Command failed: `{error}`", delete_after=12)


if __name__ == "__main__":
    token = config.DISCORD_TOKEN
    env_path = config.BOT_DIR / ".env"
    placeholder_tokens = ("", "your_bot_token", "your_bot_token_here", "your_discord_bot_token_here", "<your_bot_token>")
    if not token or token.strip().lower() in placeholder_tokens:
        print("\n========================================================")
        print("❌ ERROR: DISCORD_TOKEN is not configured in bot/.env!")
        print(f"Please edit {env_path} and set your DISCORD_TOKEN.")
        print("Obtain a bot token from: https://discord.com/developers/applications")
        print("========================================================\n")
    else:
        try:
            bot.run(token)
        except discord.errors.LoginFailure:
            print("\n========================================================")
            print("❌ LOGIN FAILED: Improper or invalid DISCORD_TOKEN!")
            print(f"The token configured in {env_path} was rejected by Discord (401 Unauthorized).")
            print("To fix this issue:")
            print("  1. Go to https://discord.com/developers/applications")
            print("  2. Select your App -> Bot tab -> Reset/Copy Token")
            print(f"  3. Edit token: nano {env_path}")
            print("  4. Restart bot: systemctl restart vertex-bot")
            print("========================================================\n")
