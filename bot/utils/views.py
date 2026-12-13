"""
utils/views.py — Safe base Discord UI Views & Modals with timeout, error, and rollback handling
"""
from __future__ import annotations

import traceback
from typing import Optional
import discord


class BaseSafeView(discord.ui.View):
    """
    Standard View providing:
      - Automatic button/select disablement on timeout (`on_timeout`)
      - Safe `on_error` reporting to the user ephemerally
      - Explicit `deny_interaction()` helper so failed `interaction_check` never causes silent failures
      - `disable_all()` / `restore_states()` helpers for safe async API rollback
    """

    def __init__(self, *, timeout: Optional[float] = 300.0):
        super().__init__(timeout=timeout)
        self.message: Optional[discord.Message] = None

    def snapshot_disabled_states(self) -> list[bool]:
        return [getattr(child, "disabled", False) for child in self.children]

    def disable_all(self) -> None:
        for child in self.children:
            if hasattr(child, "disabled"):
                child.disabled = True

    def restore_disabled_states(self, states: list[bool]) -> None:
        for child, was_disabled in zip(self.children, states):
            if hasattr(child, "disabled"):
                child.disabled = was_disabled

    async def deny_interaction(
        self,
        interaction: discord.Interaction,
        reason: str = "⛔ You are not authorized to use this control.",
    ) -> bool:
        try:
            if not interaction.response.is_done():
                await interaction.response.send_message(reason, ephemeral=True)
            else:
                await interaction.followup.send(reason, ephemeral=True)
        except Exception:
            pass
        return False

    async def on_timeout(self) -> None:
        self.disable_all()
        if self.message is not None:
            try:
                await self.message.edit(view=self)
            except Exception:
                pass

    async def on_error(
        self,
        interaction: discord.Interaction,
        error: Exception,
        item: discord.ui.Item,
    ) -> None:
        print(f"[{self.__class__.__name__} on_error] item={item}: {error}")
        traceback.print_exc()
        msg = f"❌ An unexpected error occurred: `{type(error).__name__}: {error}`"[:1900]
        try:
            if not interaction.response.is_done():
                await interaction.response.send_message(msg, ephemeral=True)
            else:
                await interaction.followup.send(msg, ephemeral=True)
        except Exception:
            pass


class BaseSafeModal(discord.ui.Modal):
    """Standard Modal with explicit ephemeral error feedback."""

    async def on_error(self, interaction: discord.Interaction, error: Exception) -> None:
        print(f"[{self.__class__.__name__} on_error]: {error}")
        traceback.print_exc()
        msg = f"❌ Failed to process form submission: `{type(error).__name__}: {error}`"[:1900]
        try:
            if not interaction.response.is_done():
                await interaction.response.send_message(msg, ephemeral=True)
            else:
                await interaction.followup.send(msg, ephemeral=True)
        except Exception:
            pass
