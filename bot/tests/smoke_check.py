"""
Offline smoke check for Vertex Panel Discord bot.
Verifies config, utils, panel_api, templates, and all 20 cogs load cleanly into
main.LumenHelper with zero duplicate slash or prefix command registrations.
"""
from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path
from unittest.mock import AsyncMock

BOT_DIR = Path(__file__).resolve().parent.parent
if str(BOT_DIR) not in sys.path:
    sys.path.insert(0, str(BOT_DIR))

os.environ.setdefault("DISCORD_TOKEN", "test_dummy_token")
os.environ.setdefault("BOT_API_SECRET", "test_dummy_secret")
os.environ.setdefault("PANEL_URL", "http://127.0.0.1:8000")
os.environ.setdefault("PANEL_PUBLIC_URL", "https://dash.vertexnodes.top")

import main  # noqa: E402


async def run_smoke() -> None:
    bot = main.LumenHelper()
    # Prevent background tasks' wait_until_ready() from raising in offline smoke mode
    bot.wait_until_ready = AsyncMock(return_value=None)
    try:
        await bot.setup_hook()
        loaded_cogs = sorted(bot.cogs.keys())
        slash_cmds = [cmd.qualified_name for cmd in bot.tree.walk_commands()]
        prefix_cmds = [cmd.name for cmd in bot.commands]

        assert len(loaded_cogs) == len(main.COGS_TO_LOAD), (
            f"Expected {len(main.COGS_TO_LOAD)} cogs, got {len(loaded_cogs)}: {loaded_cogs}"
        )
        assert len(slash_cmds) == len(set(slash_cmds)), (
            f"Duplicate slash commands detected: {slash_cmds}"
        )
        assert len(prefix_cmds) == len(set(prefix_cmds)), (
            f"Duplicate prefix commands detected: {prefix_cmds}"
        )

        print(
            f"SMOKE OK: {len(loaded_cogs)} cogs loaded, "
            f"{len(slash_cmds)} slash commands, {len(prefix_cmds)} prefix commands."
        )
    finally:
        await bot.close()


if __name__ == "__main__":
    asyncio.run(run_smoke())
