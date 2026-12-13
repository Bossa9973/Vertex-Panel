"""
config.py — Centralized configuration and runtime settings for Vertex Panel Bot
===============================================================================
Reads environment variables once safely, tolerates malformed numeric values with
clear warnings, and persists runtime overrides (such as /set_log_channel) in
bot/data/bot_settings.json so settings survive restarts across all modules.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

BOT_DIR = Path(__file__).resolve().parent
DATA_DIR = BOT_DIR / "data"
SETTINGS_FILE = DATA_DIR / "bot_settings.json"

load_dotenv(BOT_DIR / ".env")


def parse_int(env_name: str, default: int = 0) -> int:
    raw = os.getenv(env_name, "").strip()
    if not raw:
        return default
    try:
        return int(raw)
    except ValueError:
        print(f"[config] WARNING: Invalid integer for {env_name}={raw!r}; using {default}.")
        return default


def parse_int_set(env_name: str, default_csv: str = "") -> set[int]:
    raw = os.getenv(env_name, default_csv).strip()
    result: set[int] = set()
    if not raw:
        return result
    for part in raw.split(","):
        p = part.strip()
        if not p:
            continue
        if p.isdigit():
            result.add(int(p))
        else:
            print(f"[config] WARNING: Ignoring non-numeric ID {p!r} in {env_name}.")
    return result


def parse_bool(env_name: str, default: bool = True) -> bool:
    raw = os.getenv(env_name, "").strip().lower()
    if not raw:
        return default
    return raw in ("1", "true", "yes", "on")


# ─── Core Discord & Panel Credentials ─────────────────────────────────────────

DISCORD_TOKEN: Optional[str] = os.getenv("DISCORD_TOKEN")
DISCORD_GUILD_ID: int = parse_int("DISCORD_GUILD_ID", 0)

PANEL_URL: str = os.getenv("PANEL_URL", "http://localhost:8000").strip().rstrip("/")
PANEL_PUBLIC_URL: str = os.getenv("PANEL_PUBLIC_URL", "https://dash.vertexnodes.top").strip().rstrip("/")
PANEL_SSL_VERIFY: bool = parse_bool("PANEL_SSL_VERIFY", True)
BOT_API_SECRET: str = os.getenv("BOT_API_SECRET", "")

# ─── Role & Privilege IDs ─────────────────────────────────────────────────────

PRIMARY_CEO_IDS: set[int] = {1276619530310778891}

ADMIN_ROLE_ID: int = parse_int("DISCORD_ADMIN_ROLE_ID", 1354830877149888744)
HEAD_ADMIN_ROLE_ID: int = parse_int("DISCORD_HEAD_ADMIN_ROLE_ID", 0)
STAFF_ROLE_ID: int = parse_int("DISCORD_STAFF_ROLE_ID", 0)
RELOCATION_ADMIN_ROLE_ID: int = parse_int("RELOCATION_ADMIN_ROLE_ID", 1354830881537396796)
CEO_ROLE_ID: int = parse_int("CEO_ROLE_ID", 0)


def get_ceo_user_ids() -> set[int]:
    ids = set(PRIMARY_CEO_IDS)
    ids.update(parse_int_set("CEO_USER_IDS"))
    single = parse_int("CEO_DISCORD_ID", 0)
    if single > 0:
        ids.add(single)
    return ids


# ─── Channels & Tracking ──────────────────────────────────────────────────────

IGNORED_CHANNEL_IDS: set[int] = parse_int_set("IGNORED_CHANNEL_IDS", "1502564847597125643")
SHOWCASE_CHANNEL_ID: int = parse_int("SHOWCASE_CHANNEL_ID", 0)
DEPLOYMENTS_CHANNEL_ID: int = parse_int("DEPLOYMENTS_CHANNEL_ID", 0)
STAFF_ABUSE_CHANNEL_ID: int = parse_int("STAFF_ABUSE_CHANNEL_ID", 0)
STAFF_REWARDS_CHANNEL_ID: int = parse_int("STAFF_REWARDS_CHANNEL_ID", 0)
REWARD_DISTRIBUTION_CHANNEL_ID: int = parse_int("REWARD_DISTRIBUTION_CHANNEL_ID", 0)


def _load_runtime_settings() -> dict:
    try:
        if SETTINGS_FILE.exists():
            with SETTINGS_FILE.open("r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    return data
    except Exception as e:
        print(f"[config] Failed to load {SETTINGS_FILE}: {e}")
    return {}


def _save_runtime_settings(data: dict) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    tmp_file = SETTINGS_FILE.with_suffix(".json.tmp")
    with tmp_file.open("w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    os.replace(tmp_file, SETTINGS_FILE)


_runtime_settings: dict = _load_runtime_settings()


def get_log_channel_id() -> int:
    """Return active audit log channel ID (runtime override takes precedence over env)."""
    override = _runtime_settings.get("log_channel_id")
    if isinstance(override, int) and override > 0:
        return override
    if isinstance(override, str) and override.isdigit() and int(override) > 0:
        return int(override)
    return parse_int("DISCORD_LOG_CHANNEL_ID", 0)


def set_log_channel_id(channel_id: int) -> None:
    """Persist runtime override for DISCORD_LOG_CHANNEL_ID across restarts."""
    _runtime_settings["log_channel_id"] = int(channel_id)
    os.environ["DISCORD_LOG_CHANNEL_ID"] = str(int(channel_id))
    _save_runtime_settings(_runtime_settings)


def get_channel_id(env_var_name: str, fallback_var_name: str = "DISCORD_LOG_CHANNEL_ID") -> int:
    """Resolve channel ID from env or runtime log override."""
    if env_var_name == "DISCORD_LOG_CHANNEL_ID":
        return get_log_channel_id()
    val = parse_int(env_var_name, 0)
    if val > 0:
        return val
    if fallback_var_name == "DISCORD_LOG_CHANNEL_ID":
        return get_log_channel_id()
    return parse_int(fallback_var_name, 0)
