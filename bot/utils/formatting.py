"""
utils/formatting.py — Safe numeric, timestamp, text, and Discord embed formatting helpers
"""
from __future__ import annotations

from datetime import datetime, timezone
import math
import time
import discord


def safe_float(v, default: float = 0.0) -> float:
    if v is None:
        return default
    try:
        val = float(v)
        return val if math.isfinite(val) else default
    except (ValueError, TypeError):
        return default


def safe_int(v, default: int = 0) -> int:
    if v is None:
        return default
    try:
        val = float(v)
        return int(val) if math.isfinite(val) else default
    except (ValueError, TypeError):
        return default


def safe_str(v, default: str = "") -> str:
    if v is None:
        return default
    return str(v)


def is_valid_positive_amount(amount: float) -> bool:
    return isinstance(amount, (int, float)) and math.isfinite(amount) and amount > 0


def is_valid_non_negative_amount(amount: float) -> bool:
    return isinstance(amount, (int, float)) and math.isfinite(amount) and amount >= 0


def format_bolt_amount(v) -> str:
    val = safe_float(v)
    sign = "+" if val > 0 else ""
    return f"{sign}{val:,.2f} BOLTs"


def format_date(dt_val, default: str = "N/A") -> str:
    if not dt_val:
        return default
    if isinstance(dt_val, (int, float)):
        try:
            return time.strftime("%Y-%m-%d", time.gmtime(dt_val))
        except Exception:
            return default
    s = str(dt_val).strip()
    return s[:10] if len(s) >= 10 else (s or default)


def format_discord_timestamp(dt_val, style: str = "f", default: str = "N/A", relative: bool = True) -> str:
    """Format an ISO date string or numeric timestamp as a Discord dynamic timestamp <t:epoch:style>."""
    if dt_val is None or dt_val == "":
        return default

    epoch: int | None = None
    if isinstance(dt_val, (int, float)):
        if math.isfinite(dt_val) and dt_val > 0:
            epoch = int(dt_val)
    elif isinstance(dt_val, str):
        s = dt_val.strip()
        if not s or s.lower() in ("n/a", "none", "null", "unknown", "no expiry"):
            return default
        if s.isdigit():
            epoch = int(s)
        else:
            dt: datetime | None = None
            try:
                dt = datetime.fromisoformat(s.replace("Z", "+00:00"))
            except ValueError:
                for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
                    try:
                        dt = datetime.strptime(s[: len(fmt) + 2].strip(), fmt)
                        break
                    except ValueError:
                        continue
            if dt is not None:
                if dt.tzinfo is None:
                    dt = dt.replace(tzinfo=timezone.utc)
                epoch = int(dt.timestamp())
            else:
                return s

    if epoch is not None and epoch > 0:
        if relative and style in ("f", "F", "d", "D"):
            return f"<t:{epoch}:{style}> (<t:{epoch}:R>)"
        return f"<t:{epoch}:{style}>"
    return str(dt_val) or default


def truncate_text(text: str, max_len: int = 60) -> str:
    s = safe_str(text).strip()
    if max_len < 4:
        return s[:max_len]
    if len(s) > max_len:
        return s[: max_len - 3] + "..."
    return s


def escape_codeblock(text: str) -> str:
    """Prevent triple backticks in user/error text from breaking Discord code blocks."""
    return safe_str(text).replace("```", "``\u200b`")


def add_chunked_fields(
    embed: discord.Embed,
    field_title: str,
    lines: list[str],
    max_len: int = 1000,
    empty_message: str = "*No records found.*",
    max_fields: int = 5,
) -> None:
    """Safely add lines to an embed without exceeding Discord's 1024-char field or 25-field limits."""
    safe_cap = min(max_len, 1024)
    if not lines:
        if len(embed.fields) < 25:
            embed.add_field(name=field_title[:256], value=empty_message[:safe_cap], inline=False)
        return

    chunk: list[str] = []
    chunk_len = 0
    field_idx = 1
    added = 0

    for raw_line in lines:
        line = truncate_text(raw_line, safe_cap) if len(raw_line) > safe_cap else raw_line
        line_len = len(line) + (1 if chunk else 0)
        if chunk and (chunk_len + line_len > safe_cap):
            if len(embed.fields) >= 25 or added >= max_fields:
                break
            name = field_title if field_idx == 1 else f"{field_title} (Cont. {field_idx})"
            embed.add_field(name=name[:256], value="\n".join(chunk), inline=False)
            added += 1
            field_idx += 1
            chunk = [line]
            chunk_len = len(line)
        else:
            chunk.append(line)
            chunk_len += line_len

    if chunk and added < max_fields and len(embed.fields) < 25:
        name = field_title if field_idx == 1 else f"{field_title} (Cont. {field_idx})"
        embed.add_field(name=name[:256], value="\n".join(chunk), inline=False)
