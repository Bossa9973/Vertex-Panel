#!/usr/bin/env python3
"""Build the native CoAnimator v2 project (v4: Dark-Mode CapitalSP Poster Remix —
Agency FB Bold chamfered condensed type, hollow outlines, Mistral electric-blue
brush overlays, organic ink corner slashes, official Vertex + Pterodactyl + Discord SVGs,
4 unified kinetic poster intro beats with ZERO Free-vs-Paid split, and 583.0s surgical cut)."""
import json
import subprocess
from pathlib import Path

ROOT = Path(r"D:\Downloads\Vertex-Panel")
PROJ = ROOT / "coanimator-project"
DATA_DIR = PROJ / "data"
TIMELINES_DIR = PROJ / "timelines"
BLUR_JSON = ROOT / "transcript" / "blur_tracks_clean.json"

TIMELINES_DIR.mkdir(parents=True, exist_ok=True)
DATA_DIR.mkdir(parents=True, exist_ok=True)

CALLOUTS = [
    {"s": 48.8,  "e": 57.5,  "badge": "RECOMMENDED", "text": "KVM Enterprise · 5,000 BOLTs · 10 Cores · 64 GB RAM"},
    {"s": 58.6,  "e": 66.8,  "badge": "SELECTED",    "text": "VPS Medium · 3,000 BOLTs · 8 Cores · 32 GB RAM"},
    {"s": 73.0,  "e": 81.0,  "badge": "NODE",        "text": "IN-1 (India) · Most Popular Location"},
    {"s": 82.0,  "e": 90.0,  "badge": "OS",          "text": "Debian 13 (Trixie) · Lightweight & Debloated"},
    {"s": 127.6, "e": 135.0, "badge": "FREE DOMAIN", "text": "domain.digitalplat.org"},
    {"s": 153.6, "e": 166.6, "badge": "USE SUFFIX",  "text": ".dpdns.org  (.us.kg paused for free tier)"},
    {"s": 168.8, "e": 179.5, "badge": "DOMAIN",      "text": "myfirstpanel.dpdns.org"},
    {"s": 183.0, "e": 195.8, "badge": "DELEGATION",  "text": "External nameservers -> Cloudflare DNS"},
    {"s": 198.2, "e": 210.0, "badge": "DNS + SSL",   "text": "dash.cloudflare.com  ·  Free $0 Plan"},
    {"s": 294.0, "e": 310.5, "badge": "TUNNEL",      "text": "Networking -> Tunnels -> Create Tunnel (pterodactyl)"},
    {"s": 318.2, "e": 333.5, "badge": "COPY CMD",    "text": "Debian 64-bit -> Install as service (auto-extracts token)"},
    {"s": 353.8, "e": 365.8, "badge": "PANEL FQDN",  "text": "panel.myfirstpanel.dpdns.org"},
    {"s": 366.2, "e": 378.0, "badge": "WINGS FQDN",  "text": "wings.myfirstpanel.dpdns.org"},
    {"s": 427.0, "e": 440.0, "badge": "IMPORTANT",   "text": "Use HTTP (never HTTPS) for both Tunnel Service URLs"},
    {"s": 461.8, "e": 480.0, "badge": "ROUTE 1",     "text": "panel.myfirstpanel.dpdns.org  ->  http://localhost:80"},
    {"s": 482.5, "e": 502.5, "badge": "ROUTE 2",     "text": "wings.myfirstpanel.dpdns.org  ->  http://localhost:8080"},
    {"s": 522.0, "e": 539.5, "badge": "LIVE HTTPS",  "text": "https://panel.myfirstpanel.dpdns.org  ·  Wings Online"},
]

SFX_EVENTS = [
    (0.15,   "sfx_glass_rise", 0.50, "Beat 1: Vertex VPS"),
    (8.85,   "sfx_card_pop",   0.42, "Zero terminal slash"),
    (11.95,  "sfx_glass_rise", 0.45, "Beat 2: Free & Paid Plans"),
    (18.85,  "sfx_card_pop",   0.44, "Beat 3: Earn BOLTs"),
    (23.85,  "sfx_card_pop",   0.44, "Beat 4: 13GB -> 64GB"),
    (31.20,  "sfx_done_chime", 0.44, "1-Click Pterodactyl"),
    (35.10,  "sfx_glass_rise", 0.42, "Enter live dashboard"),
    (67.30,  "sfx_step_tick",  0.34, "Step 02 OS & Node"),
    (90.80,  "sfx_step_tick",  0.34, "Step 03 Apps"),
    (127.00, "sfx_step_tick",  0.34, "Step 04 DigitalPlat"),
    (197.00, "sfx_step_tick",  0.34, "Step 05 Cloudflare DNS"),
    (286.90, "sfx_done_chime", 0.38, "Domain Protected"),
    (293.00, "sfx_step_tick",  0.34, "Step 06 Cloudflare Tunnel"),
    (341.10, "sfx_step_tick",  0.34, "Step 07 Configure & Launch"),
    (403.60, "sfx_done_chime", 0.42, "Panel Ready"),
    (417.60, "sfx_step_tick",  0.34, "Step 08 Tunnel Routes"),
    (503.10, "sfx_step_tick",  0.34, "Step 09 Login & Live Node"),
    (529.00, "sfx_done_chime", 0.48, "Green Heart Online"),
    (564.20, "sfx_glass_rise", 0.48, "Outro"),
]


def probe_dur(path: Path) -> float:
    return round(float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        text=True,
    ).strip()), 3)


def atomic_write(path: Path, content: str):
    tmp = path.with_name(f".{path.name}.tmp")
    tmp.write_text(content, encoding="utf-8")
    tmp.replace(path)


def build_json_files(plan: dict):
    dur = plan["totalDuration"]
    fps = plan["fps"]

    project_json = {
        "id": "vertex-pterodactyl-tutorial",
        "name": "Vertex Nodes — Pterodactyl VPS Setup",
        "duration": dur,
        "fps": fps,
        "width": 1920,
        "height": 1080,
        "videoFile": "index.html",
        "schemaVersion": 2,
        "activeTimelineId": "main",
        "timelines": [
            {
                "id": "main",
                "name": "Main Cut",
                "file": "timelines/main.json",
                "animation": "index.html",
            }
        ],
    }
    atomic_write(PROJ / "project.json", json.dumps(project_json, indent=2, ensure_ascii=False))

    voice_clips = []
    for i, vc in enumerate(plan["voiceCues"], 1):
        voice_clips.append({
            "id": f"clip-voice-{i:02d}",
            "name": f"{i:02d} {vc['label']}",
            "src": vc["file"],
            "startTime": vc["startTime"],
            "duration": vc["duration"],
            "sourceDuration": vc["duration"],
            "volume": 1.0,
            "trimIn": 0,
            "muted": False,
        })

    bgm_dur = probe_dur(PROJ / "assets" / "audio" / "bgm_ducked.mp3")
    bgm_clips = [{
        "id": "clip-bgm-main",
        "name": "Dark Tech BGM (Ducked)",
        "src": "assets/audio/bgm_ducked.mp3",
        "startTime": 0,
        "duration": min(dur, bgm_dur),
        "sourceDuration": bgm_dur,
        "volume": 1.0,
        "trimIn": 0,
        "muted": False,
    }]

    sfx_durs = {
        name: probe_dur(PROJ / "assets" / "sfx" / f"{name}.mp3")
        for name in ("sfx_glass_rise", "sfx_card_pop", "sfx_step_tick", "sfx_done_chime")
    }
    sfx_clips = []
    for idx, (st, sfx_name, vol, label) in enumerate(SFX_EVENTS, 1):
        sd = sfx_durs[sfx_name]
        sfx_clips.append({
            "id": f"clip-sfx-{idx:02d}",
            "name": label,
            "src": f"assets/sfx/{sfx_name}.mp3",
            "startTime": st,
            "duration": sd,
            "sourceDuration": sd,
            "volume": vol,
            "trimIn": 0,
            "muted": False,
        })

    timeline = {
        "version": 1,
        "duration": dur,
        "fps": fps,
        "animationStart": 0,
        "animationDuration": dur,
        "tracks": [
            {
                "id": "track-video",
                "name": "Animation",
                "type": "video",
                "color": "#444",
                "clips": [],
                "muted": False,
                "volume": 1,
                "locked": True,
            },
            {
                "id": "track-audio-1",
                "name": f"Voiceover ({len(voice_clips)} Cues)",
                "type": "audio",
                "color": "#00B4CC",
                "clips": voice_clips,
                "muted": False,
                "volume": 1,
                "locked": False,
                "solo": False,
            },
            {
                "id": "track-audio-2",
                "name": "BGM (Ducked)",
                "type": "audio",
                "color": "#7C3AED",
                "clips": bgm_clips,
                "muted": False,
                "volume": 1,
                "locked": False,
                "solo": False,
            },
            {
                "id": "track-audio-3",
                "name": "UI Micro-SFX",
                "type": "audio",
                "color": "#10B981",
                "clips": sfx_clips,
                "muted": False,
                "volume": 0.72,
                "locked": False,
                "solo": False,
            },
        ],
    }

    atomic_write(TIMELINES_DIR / "main.json", json.dumps(timeline, indent=2, ensure_ascii=False))
    mirror = dict(timeline)
    mirror["_mirrorOf"] = "main"
    atomic_write(PROJ / "timeline.json", json.dumps(mirror, indent=2, ensure_ascii=False))
    print(f"Wrote project.json, timelines/main.json, timeline.json ({len(voice_clips)} voice, {len(sfx_clips)} sfx)")


def build_scene_data(plan: dict):
    captions = json.loads((DATA_DIR / "captions.json").read_text(encoding="utf-8"))
    blurs = json.loads(BLUR_JSON.read_text(encoding="utf-8"))

    bundle = {
        "totalDuration": plan["totalDuration"],
        "fps": plan["fps"],
        "videoSegments": plan["videoSegments"],
        "captions": captions["groups"],
        "callouts": CALLOUTS,
        "blurTracks": blurs,
    }
    js = "window.__SCENE_DATA = " + json.dumps(bundle, separators=(",", ":"), ensure_ascii=False) + ";\n"
    atomic_write(DATA_DIR / "scene-data.js", js)
    print(f"Wrote data/scene-data.js ({len(js)//1024} KB, {len(blurs)} stabilized blur tracks)")


VERTEX_LOGO_PATH = (
    "m9.164 19.504 41.027-.035c5.563-.008 16.586-.36 21.66.191 "
    "2.993 4.883 8.012 16.746 10.778 22.567l25.086 53.34 8.629 18.25"
    "c1.562 3.351 4.015 9.035 5.773 12.07 8.57.164 18.934.62 27.29-.508 "
    "4.398-.598 9.769-15.317 11.566-19.258l13.425-29.246c1.942-4.184 "
    "3.895-9.008 6.036-13.023 6.039-.473 15.566-.145 21.918-.137l36.91.027"
    "c-7.653 16.188-14.82 32.664-22.446 48.785-1.152 2.778-4.566 10.387-6.207 12.653"
    "-4.093.492-11.168.261-15.445.246l-26.574-.114c-5.285-.019-14.778-1.41-17.598 3.782"
    "-2.734 5.031-5.066 10.754-7.36 16.054l-15.058 34.008c-1.765 3.95-5.816 13.711-7.887 17.035"
    "-1.425.133-2.878.18-4.308.172-9.137-.05-18.363.153-27.488-.074-3.106-5.809-5.79-12.16-8.48-18.2"
    "l-11.122-24.683-43.676-95.96c-1.547-3.368-16.988-37.067-16.968-37.65Zm0 0"
)

PTERO_ICON_PATH = (
    "M15.236 3.775a8.404 8.404 0 0 0-.535.004c-.576 0-1.573.103-2.201.234"
    "-1.834.367-4.348 1.65-5.5 2.855-1.362 1.415-1.362 1.755 0 .917"
    " 1.074-.708 4.663-2.227 5.187-2.227.157 0 .287.106.287.264 0 .13.524-.132"
    " 1.153-.604.628-.445 1.363-.969 1.625-1.152.334-.197.372-.275-.016-.291z"
    "m1.262 2.449c-.475.01-.894.041-1.143.094-1.676.34-3.457 1.388-5.29 3.117"
    "-.97.917-1.782 1.571-1.782 1.414 0-.157.104-.367.262-.445.419-.262"
    " 2.698-3.56 2.54-3.692-.209-.236-3.902 1.57-5.605 2.723-1.99 1.362-4.19"
    " 3.746-4.95 5.422-.34.707-.575 1.336-.523 1.389.053.026.89-.525 1.86-1.258"
    ".969-.734 1.833-1.257 1.912-1.178.078.079-.42.732-1.127 1.44-.707.733"
    "-1.206 1.31-1.127 1.31.078 0 1.152-.42 2.357-.943l2.174-.916.395.601"
    "c1.283 1.991 3.325 2.882 6.547 2.803 1.729-.026 2.096.028 2.986.656"
    ".55.367 1.153.68 1.336.68.184 0 .393.183.498.393.079.21.418.394.733.394"
    ".524-.026.55-.053.158-.289-.262-.13-.473-.394-.473-.55 0-.158.21-.444"
    ".473-.628.419-.314.419-.34 0-.367-.236 0-.525.105-.604.262-.288.471-1.1"
    ".261-1.545-.367-.393-.629-.393-.655.577-.97l.968-.314-1.832-.89"
    "c-.995-.472-2.044-.865-2.306-.865-.42 0-.47-.13-.313-.864.603-2.829"
    " 3.325-4.794 8.46-6.103C23.133 8.02 24 7.733 24 7.628c0-.288-4.166-1.23"
    "-6.026-1.361a14.798 14.798 0 0 0-1.476-.043Zm-12.354 5.36c.157 0 .159.156"
    "-.05.392-.184.236-.394.341-.446.29-.183-.184.182-.683.496-.683zm13.07"
    " 6.023a.535.535 0 0 0-.417.264c-.079.13-.054.261.103.261.131 0 .342-.13"
    ".42-.261.079-.157.052-.264-.105-.264zm-2.827.787c-.577 0-.628.052-.34"
    ".393.183.21.628.392.968.392.577 0 .628-.052.34-.392-.183-.21-.628-.393"
    "-.968-.393z"
)

DISCORD_ICON_PATH = (
    "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371"
    "c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0"
    "-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 "
    "19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277"
    "C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561"
    "c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276"
    "c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057"
    "c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277"
    "c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105"
    "c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095"
    "c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 "
    "12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067"
    "c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286"
    "c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552"
    "c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286z"
    "M8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 "
    "1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189z"
    "m7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 "
    "1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"
)

STAGE_HTML = (r"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Vertex Nodes — Pterodactyl VPS Setup</title>
<style>
  @font-face {
    font-family: 'AgencyDisplay';
    src: url('assets/fonts/AGENCYB.TTF') format('truetype');
    font-weight: 700;
    font-style: normal;
    font-display: block;
  }
  @font-face {
    font-family: 'BrushAccent';
    src: url('assets/fonts/MISTRAL.TTF') format('truetype');
    font-weight: 400;
    font-style: normal;
    font-display: block;
  }
  @font-face {
    font-family: 'Geist';
    src: url('assets/fonts/geist-latin.woff2') format('woff2');
    font-weight: 100 900;
    font-style: normal;
    font-display: block;
  }
  @font-face {
    font-family: 'Geist Mono';
    src: url('assets/fonts/geist-mono-latin.woff2') format('woff2');
    font-weight: 100 900;
    font-style: normal;
    font-display: block;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #06070a;
    font-family: 'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    color: #ffffff;
    -webkit-font-smoothing: antialiased;
    user-select: none;
  }

  #viewport {
    width: 100vw;
    height: 100vh;
    position: relative;
    overflow: hidden;
    background: #06070a;
  }

  #stage {
    position: absolute;
    left: 0;
    top: 0;
    background: #06070a;
    overflow: hidden;
    transform-origin: top left;
  }

  /* Layer 1: Source Screen Recording + Cross-Dissolve Outgoing Buffer */
  #videoWrap {
    position: absolute;
    inset: 0;
    overflow: hidden;
    background: #06070a;
  }
  #srcVideo, #srcVideoOut {
    position: absolute;
    left: 0;
    top: 0;
    width: 1920px;
    height: 1080px;
    object-fit: cover;
    transform-origin: center center;
    will-change: transform, filter, opacity;
  }
  #videoOutWrap {
    position: absolute;
    inset: 0;
    display: none;
    pointer-events: none;
    z-index: 18;
    overflow: hidden;
  }

  /* Layer 2: Clean Feathered CapCut-Style Gaussian Privacy Blurs (solid interior!) */
  #blurLayer, #blurLayerOut {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 15;
  }
  .tracked-blur {
    position: absolute;
    display: none;
    border-radius: 14px;
    background: rgba(6, 9, 16, 0.34);
    backdrop-filter: blur(26px);
    -webkit-backdrop-filter: blur(26px);
    mask-image: radial-gradient(ellipse 118% 120% at 50% 50%, #000 84%, transparent 100%);
    -webkit-mask-image: radial-gradient(ellipse 118% 120% at 50% 50%, #000 84%, transparent 100%);
  }

  /* Dark-Mode 2K Poster Canvas */
  .poster-canvas {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #06070a;
    pointer-events: none;
    overflow: hidden;
  }
  .poster-bg-img {
    position: absolute;
    inset: 0;
    width: 1920px;
    height: 1080px;
    object-fit: cover;
    transform-origin: center center;
    will-change: transform;
    z-index: 0;
  }
  /* Gentle center contrast scrim so white & blue type pops over bg_poster.jpg */
  .poster-canvas::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(960px 560px at 50% 48%, rgba(4, 6, 12, 0.42) 0%, rgba(4, 6, 12, 0.14) 65%, transparent 100%);
    pointer-events: none;
    z-index: 1;
  }

  /* Subtle top-left Vertex logo stamp on posters */
  .poster-corner-brand {
    position: absolute;
    top: 38px;
    left: 48px;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 9px 22px 9px 16px;
    border-radius: 999px;
    background: rgba(6, 7, 10, 0.86);
    border: 1.5px solid rgba(0, 85, 255, 0.65);
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55);
  }
  .poster-corner-name {
    font-family: 'AgencyDisplay', sans-serif;
    font-size: 32px;
    letter-spacing: 0.06em;
    color: #ffffff;
    text-transform: uppercase;
  }
  .poster-corner-name span { color: #3b82ff; }

  /* Layer 3: Intro Poster Beats (0.0s - 35.4s) */
  #introOverlay { z-index: 30; }

  .beat-scene {
    position: absolute;
    inset: 0;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-bottom: 58px;
  }

  /* Signature CapitalSP Typography Lockup: Solid White Condensed + Hollow Outlined + Electric-Blue Brush Overlay */
  .cap-lockup {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    line-height: 0.86;
    margin-bottom: 42px;
  }
  .cap-solid {
    font-family: 'AgencyDisplay', Impact, sans-serif;
    font-size: 276px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: #ffffff;
    text-transform: uppercase;
    text-shadow: 0 14px 48px rgba(0, 0, 0, 0.65);
  }
  .cap-hollow-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
    margin-left: 14px;
  }
  .cap-hollow {
    font-family: 'AgencyDisplay', Impact, sans-serif;
    font-size: 276px;
    font-weight: 700;
    letter-spacing: -0.015em;
    color: transparent;
    -webkit-text-stroke: 4px rgba(255, 255, 255, 0.90);
    text-transform: uppercase;
  }
  .cap-brush {
    position: absolute;
    left: 50%;
    top: 52%;
    transform: translate(-50%, -50%) rotate(-9deg);
    font-family: 'BrushAccent', cursive;
    font-size: 228px;
    font-weight: 400;
    color: #0055ff;
    white-space: nowrap;
    text-shadow: 0 8px 34px rgba(0, 85, 255, 0.52);
    pointer-events: none;
  }

  /* Thin Electric-Blue Outlined Pill (exact DISCORD.GG / CAPITALSP aesthetic) */
  .cap-pill {
    display: inline-flex;
    align-items: center;
    gap: 16px;
    padding: 15px 40px;
    border-radius: 999px;
    border: 2.5px solid #0055ff;
    background: rgba(6, 8, 14, 0.82);
    box-shadow: 0 10px 34px rgba(0, 0, 0, 0.55);
    font-family: 'Geist', sans-serif;
    font-size: 23px;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #ffffff;
  }
  .cap-pill .blue { color: #1e70ff; }
  .cap-pill .slash {
    color: rgba(255, 255, 255, 0.36);
    font-weight: 400;
    margin: 0 2px;
  }
  .cap-pill .cmd-wrap {
    position: relative;
    font-family: 'Geist Mono', monospace;
    font-size: 22px;
    letter-spacing: 0.04em;
    text-transform: none;
    color: rgba(255, 255, 255, 0.44);
    padding: 0 6px;
  }
  .cap-pill .cmd-strike {
    position: absolute;
    left: -6px;
    right: -6px;
    top: 50%;
    height: 4px;
    background: #0055ff;
    transform-origin: left center;
    border-radius: 2px;
  }

  /* Beat 1 Pterodactyl Wing Watermark behind/beside lockup */
  .ptero-crest {
    display: inline-flex;
    align-items: center;
    gap: 18px;
    margin-bottom: 18px;
  }
  .ptero-eyebrow {
    font-family: 'AgencyDisplay', sans-serif;
    font-size: 46px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.78);
  }
  .ptero-eyebrow span { color: #1e70ff; }

  /* Beat 4: Kinetic 13GB -> 64GB Counter Poster */
  .ram-hero-row {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 28px;
    line-height: 0.86;
    margin-bottom: 26px;
  }
  .ram-num {
    font-family: 'AgencyDisplay', Impact, sans-serif;
    font-size: 292px;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: -0.02em;
    min-width: 470px;
    text-align: right;
  }
  .ram-tier-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }
  .ram-tier-hollow {
    font-family: 'AgencyDisplay', Impact, sans-serif;
    font-size: 248px;
    font-weight: 700;
    color: transparent;
    -webkit-text-stroke: 4px rgba(255, 255, 255, 0.88);
    text-transform: uppercase;
    letter-spacing: -0.01em;
  }
  .ram-brush {
    position: absolute;
    left: 46%;
    top: 54%;
    transform: translate(-50%, -50%) rotate(-8deg);
    font-family: 'BrushAccent', cursive;
    font-size: 204px;
    color: #0055ff;
    white-space: nowrap;
    text-shadow: 0 8px 34px rgba(0, 85, 255, 0.56);
  }

  /* Raw Painted Progress Slash (NOT a generic SaaS progress bar!) */
  .ram-bar-shell {
    width: 980px;
    margin-bottom: 34px;
  }
  .ram-bar-labels {
    display: flex;
    justify-content: space-between;
    font-family: 'AgencyDisplay', sans-serif;
    font-size: 32px;
    letter-spacing: 0.10em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.62);
    margin-bottom: 10px;
  }
  .ram-bar-labels .hi { color: #ffffff; }
  .ram-bar-track {
    position: relative;
    width: 100%;
    height: 10px;
    background: rgba(255, 255, 255, 0.14);
    transform: skewX(-18deg);
    overflow: hidden;
  }
  .ram-bar-fill {
    height: 100%;
    width: 0%;
    background: #0055ff;
    box-shadow: 0 0 24px rgba(0, 85, 255, 0.85);
  }

  /* Layer 4: Minimal CapitalSP-Style Step HUD (Top-Center) */
  #stepHud {
    position: absolute;
    top: 16px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 25;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 7px 22px 7px 14px;
    border-radius: 999px;
    background: rgba(6, 8, 14, 0.86);
    border: 1.5px solid #0055ff;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    opacity: 0;
    pointer-events: none;
  }
  .step-num {
    font-family: 'AgencyDisplay', sans-serif;
    font-size: 20px;
    letter-spacing: 0.08em;
    color: #1e70ff;
  }
  .step-sep {
    color: rgba(255, 255, 255, 0.28);
    font-weight: 700;
  }
  .step-label {
    font-family: 'Geist', sans-serif;
    font-size: 15px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #ffffff;
  }

  /* Layer 5: Clean Monospace Callout Bar */
  #calloutChip {
    position: absolute;
    bottom: 108px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 26;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 9px 24px 9px 14px;
    border-radius: 999px;
    background: rgba(6, 8, 14, 0.90);
    border: 1.5px solid #0055ff;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    opacity: 0;
    pointer-events: none;
  }
  .callout-badge {
    font-family: 'AgencyDisplay', sans-serif;
    font-size: 19px;
    letter-spacing: 0.10em;
    color: #1e70ff;
    white-space: nowrap;
  }
  .callout-text {
    font-family: 'Geist Mono', monospace;
    font-size: 17px;
    font-weight: 600;
    color: #ffffff;
    white-space: nowrap;
  }

  /* Layer 6: Clean Creator Captions */
  #captionWrap {
    position: absolute;
    bottom: 28px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 40;
    max-width: 1240px;
    pointer-events: none;
    opacity: 0;
  }
  #captionPill {
    display: inline-flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0 9px;
    padding: 12px 26px;
    border-radius: 12px;
    background: rgba(5, 7, 12, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.12);
    font-size: 29px;
    font-weight: 700;
    line-height: 1.28;
    letter-spacing: -0.015em;
  }
  .cap-w { color: rgba(255, 255, 255, 0.65); }
  .cap-w.spoken { color: #ffffff; }
  .cap-w.active { color: #2b75ff; }

  /* Layer 7: Dark-Mode CapitalSP Outro */
  #outroOverlay {
    z-index: 35;
    opacity: 0;
  }
  .outro-wrap {
    position: relative;
    z-index: 4;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-bottom: 42px;
  }

  /* Standalone preview bar */
  #standaloneBar {
    position: fixed;
    left: 16px;
    right: 16px;
    bottom: 12px;
    z-index: 999;
    display: none;
    align-items: center;
    gap: 12px;
    padding: 8px 14px;
    border-radius: 12px;
    background: rgba(6, 8, 14, 0.92);
    border: 1.5px solid #0055ff;
    font-family: 'Geist Mono', monospace;
    font-size: 13px;
  }
  #standaloneBar input[type="range"] { flex: 1; accent-color: #0055ff; }
  #standaloneBar button {
    padding: 5px 12px;
    border-radius: 8px;
    border: none;
    background: #0055ff;
    color: #fff;
    cursor: pointer;
    font-family: inherit;
  }
</style>
</head>
<body>
<div id="viewport">
  <div id="stage" style="width:1920px;height:1080px;">
    <!-- 1. Raw 1080p60 screen recording + outgoing dissolve buffer -->
    <div id="videoWrap">
      <video id="srcVideo" src="assets/pterodactylfinal.mp4" muted playsinline preload="auto"></video>
    </div>

    <!-- 2. Stabilized Clean Gaussian Privacy Blurs (incoming video) -->
    <div id="blurLayer"></div>

    <!-- Outgoing video + blur dissolve layer for smooth jump-cut transitions -->
    <div id="videoOutWrap">
      <video id="srcVideoOut" src="assets/pterodactylfinal.mp4" muted playsinline preload="auto"></video>
      <div id="blurLayerOut"></div>
    </div>

    <!-- 3. Dark-Mode 2K Poster Intro (4 Unified Kinetic Poster Beats, 0.0s - 35.4s) -->
    <div id="introOverlay" class="poster-canvas">
      <img id="introBgImg" class="poster-bg-img" src="assets/bg_poster.jpg" alt="" />

      <!-- Official Vertex Logo Corner Stamp -->
      <div class="poster-corner-brand" id="introBrand">
        <svg width="42" height="37" viewBox="0 0 245.25 214.5" fill="none">
          <path fill="#0055ff" d="__VERTEX_LOGO_PATH__"/>
        </svg>
        <div class="poster-corner-name">Vertex <span>Nodes</span></div>
      </div>

      <!-- BEAT 1 (0.0s - 11.8s): VERTEX [VPS] + PTERODACTYL + ZERO TERMINAL -->
      <div class="beat-scene" id="beat1">
        <div class="ptero-crest" id="b1Crest">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="#10539F"><path d="__PTERO_ICON_PATH__"/></svg>
          <div class="ptero-eyebrow">Pterodactyl Panel <span>+ Wings</span></div>
        </div>
        <div class="cap-lockup" id="b1Lockup">
          <span class="cap-solid">VERTEX</span>
          <span class="cap-hollow-wrap">
            <span class="cap-hollow">VPS</span>
            <span class="cap-brush" id="b1Brush">Ptero</span>
          </span>
        </div>
        <div class="cap-pill" id="b1Pill">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="#ffffff"><path d="__PTERO_ICON_PATH__"/></svg>
          <span class="cmd-wrap">$ ssh root@vps<span class="cmd-strike" id="b1Strike"></span></span>
          <span class="slash">/</span>
          <span>ZERO <span class="blue">TERMINAL</span></span>
        </div>
      </div>

      <!-- BEAT 2 (11.8s - 18.8s): UNIFIED FREE & PAID [VPS] (NO VS SPLIT!) -->
      <div class="beat-scene" id="beat2" style="opacity:0;display:none;">
        <div class="ptero-crest" id="b2Crest">
          <svg width="44" height="38" viewBox="0 0 245.25 214.5" fill="none"><path fill="#0055ff" d="__VERTEX_LOGO_PATH__"/></svg>
          <div class="ptero-eyebrow">Same Vertex <span>Lineup</span></div>
        </div>
        <div class="cap-lockup" id="b2Lockup">
          <span class="cap-solid">FREE &amp; PAID</span>
          <span class="cap-hollow-wrap">
            <span class="cap-hollow">VPS</span>
            <span class="cap-brush" id="b2Brush">Plans</span>
          </span>
        </div>
        <div class="cap-pill" id="b2Pill">
          <svg width="24" height="21" viewBox="0 0 245.25 214.5" fill="none"><path fill="#1e70ff" d="__VERTEX_LOGO_PATH__"/></svg>
          <span>VERTEX NODES</span>
          <span class="slash">/</span>
          <span class="blue">ONE-CLICK CLOUD VPS</span>
        </div>
      </div>

      <!-- BEAT 3 (18.8s - 23.8s): EARN [BOLTS] + INVITE FRIENDS / BOOST DISCORD -->
      <div class="beat-scene" id="beat3" style="opacity:0;display:none;">
        <div class="ptero-crest" id="b3Crest">
          <svg width="44" height="38" viewBox="0 0 245.25 214.5" fill="none"><path fill="#0055ff" d="__VERTEX_LOGO_PATH__"/></svg>
          <div class="ptero-eyebrow">Community <span>Rewards</span></div>
        </div>
        <div class="cap-lockup" id="b3Lockup">
          <span class="cap-solid">EARN</span>
          <span class="cap-hollow-wrap">
            <span class="cap-hollow">BOLTS</span>
            <span class="cap-brush" id="b3Brush">Free</span>
          </span>
        </div>
        <div class="cap-pill" id="b3Pill">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="#1e70ff"><path d="__DISCORD_ICON_PATH__"/></svg>
          <span>INVITE FRIENDS</span>
          <span class="slash">/</span>
          <span class="blue">BOOST OUR DISCORD</span>
        </div>
      </div>

      <!-- BEAT 4 (23.8s - 35.2s): 13GB -> 64GB KINETIC COUNTER + 1-CLICK PTERODACTYL -->
      <div class="beat-scene" id="beat4" style="opacity:0;display:none;">
        <div class="ram-hero-row" id="b4CounterRow">
          <span class="ram-num" id="b4RamNum">13GB</span>
          <span class="ram-tier-wrap">
            <span class="ram-tier-hollow" id="b4TierWord">NANO</span>
            <span class="ram-brush" id="b4Brush">RAM</span>
          </span>
        </div>

        <div class="ram-bar-shell" id="b4BarShell">
          <div class="ram-bar-labels">
            <span class="hi">VPS NANO · 13GB</span>
            <span id="b4EntLabel">ENTERPRISE · 64GB</span>
          </div>
          <div class="ram-bar-track">
            <div class="ram-bar-fill" id="b4BarFill"></div>
          </div>
        </div>

        <div class="cap-pill" id="b4Pill">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="#1e70ff"><path d="__PTERO_ICON_PATH__"/></svg>
          <span>1-CLICK PTERODACTYL</span>
          <span class="slash">/</span>
          <span class="blue">EVERY PLAN</span>
        </div>
      </div>
    </div>

    <!-- 4. Minimal Step HUD -->
    <div id="stepHud">
      <span class="step-num" id="stepNum">01 / 09</span>
      <span class="step-sep">|</span>
      <span class="step-label" id="stepLabel">Deploy VPS</span>
    </div>

    <!-- 5. Clean Monospace Callout Bar -->
    <div id="calloutChip">
      <span class="callout-badge" id="calloutBadge">DOMAIN</span>
      <span class="callout-text" id="calloutText">myfirstpanel.dpdns.org</span>
    </div>

    <!-- 6. Clean Creator Captions -->
    <div id="captionWrap">
      <div id="captionPill"></div>
    </div>

    <!-- 7. Dark-Mode 2K Poster Outro -->
    <div id="outroOverlay" class="poster-canvas">
      <img id="outroBgImg" class="poster-bg-img" src="assets/bg_poster.jpg" alt="" />

      <div class="outro-wrap" id="outroCard">
        <div class="ptero-crest" style="margin-bottom:20px;">
          <svg width="56" height="49" viewBox="0 0 245.25 214.5" fill="none"><path fill="#0055ff" d="__VERTEX_LOGO_PATH__"/></svg>
          <svg width="52" height="52" viewBox="0 0 24 24" fill="#ffffff" opacity="0.9"><path d="__PTERO_ICON_PATH__"/></svg>
        </div>
        <div class="cap-lockup" style="margin-bottom:44px;">
          <span class="cap-solid">VERTEX</span>
          <span class="cap-hollow-wrap">
            <span class="cap-hollow">NODES</span>
            <span class="cap-brush" style="font-size:210px;">Live</span>
          </span>
        </div>
        <div class="cap-pill">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="#1e70ff"><path d="__DISCORD_ICON_PATH__"/></svg>
          <span>LINK IN DESCRIPTION</span>
          <span class="slash">/</span>
          <span class="blue">JOIN OUR DISCORD</span>
        </div>
      </div>
    </div>
  </div>
</div>

<div id="standaloneBar">
  <button id="playBtn">Play</button>
  <input id="scrub" type="range" min="0" max="583" step="0.05" value="0" />
  <span id="timeTxt">00:00.0 / 09:43.0</span>
</div>

<script src="data/scene-data.js"></script>
<script>
(() => {
  const DATA = window.__SCENE_DATA;
  const DURATION = DATA.totalDuration;
  const SEGMENTS = DATA.videoSegments;
  const CAPTIONS = DATA.captions;
  const CALLOUTS = DATA.callouts;
  const BLUR_TRACKS = DATA.blurTracks || {};

  const stage = document.getElementById('stage');
  const video = document.getElementById('srcVideo');
  const videoOutWrap = document.getElementById('videoOutWrap');
  const videoOut = document.getElementById('srcVideoOut');
  const blurLayer = document.getElementById('blurLayer');
  const blurLayerOut = document.getElementById('blurLayerOut');

  const introOverlay = document.getElementById('introOverlay');
  const introBgImg = document.getElementById('introBgImg');
  const introBrand = document.getElementById('introBrand');

  const beat1 = document.getElementById('beat1');
  const b1Crest = document.getElementById('b1Crest');
  const b1Lockup = document.getElementById('b1Lockup');
  const b1Brush = document.getElementById('b1Brush');
  const b1Pill = document.getElementById('b1Pill');
  const b1Strike = document.getElementById('b1Strike');

  const beat2 = document.getElementById('beat2');
  const b2Crest = document.getElementById('b2Crest');
  const b2Lockup = document.getElementById('b2Lockup');
  const b2Brush = document.getElementById('b2Brush');
  const b2Pill = document.getElementById('b2Pill');

  const beat3 = document.getElementById('beat3');
  const b3Crest = document.getElementById('b3Crest');
  const b3Lockup = document.getElementById('b3Lockup');
  const b3Brush = document.getElementById('b3Brush');
  const b3Pill = document.getElementById('b3Pill');

  const beat4 = document.getElementById('beat4');
  const b4CounterRow = document.getElementById('b4CounterRow');
  const b4RamNum = document.getElementById('b4RamNum');
  const b4TierWord = document.getElementById('b4TierWord');
  const b4BarShell = document.getElementById('b4BarShell');
  const b4BarFill = document.getElementById('b4BarFill');
  const b4EntLabel = document.getElementById('b4EntLabel');
  const b4Pill = document.getElementById('b4Pill');

  const stepHud = document.getElementById('stepHud');
  const stepNum = document.getElementById('stepNum');
  const stepLabel = document.getElementById('stepLabel');

  const calloutChip = document.getElementById('calloutChip');
  const calloutBadge = document.getElementById('calloutBadge');
  const calloutText = document.getElementById('calloutText');

  const captionWrap = document.getElementById('captionWrap');
  const captionPill = document.getElementById('captionPill');

  const outroOverlay = document.getElementById('outroOverlay');
  const outroBgImg = document.getElementById('outroBgImg');
  const outroCard = document.getElementById('outroCard');

  const CUT_TRANSITION_DUR = 0.36;
  const CUTS = [];
  for (let i = 1; i < SEGMENTS.length; i++) {
    const prev = SEGMENTS[i - 1];
    const cur = SEGMENTS[i];
    if (prev.step > 0 && cur.step > 0 && Math.abs(cur.vidStart - prev.vidEnd) > 0.25) {
      CUTS.push({ t: cur.tlStart, outVidTime: prev.vidEnd, dur: CUT_TRANSITION_DUR });
    }
  }

  function createBlurPool(container) {
    const map = {};
    for (const key of Object.keys(BLUR_TRACKS)) {
      const el = document.createElement('div');
      el.className = 'tracked-blur';
      el.dataset.track = key;
      container.appendChild(el);
      map[key] = el;
    }
    return map;
  }
  const blurEls = createBlurPool(blurLayer);
  const blurElsOut = createBlurPool(blurLayerOut);

  function fitStage() {
    const vw = window.innerWidth || 1920;
    const vh = window.innerHeight || 1080;
    const s = Math.min(vw / 1920, vh / 1080);
    const ox = Math.round((vw - 1920 * s) / 2);
    const oy = Math.round((vh - 1080 * s) / 2);
    stage.style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const invLerp = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a), 0, 1));
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  const easeInOut = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  function mapTimelineToVideo(t) {
    const tc = clamp(t, 0, DURATION);
    for (let i = 0; i < SEGMENTS.length; i++) {
      const seg = SEGMENTS[i];
      if (tc < seg.tlEnd || i === SEGMENTS.length - 1) {
        const span = Math.max(0.001, seg.tlEnd - seg.tlStart);
        const frac = clamp((tc - seg.tlStart) / span, 0, 1);
        const vt = seg.vidStart + frac * (seg.vidEnd - seg.vidStart);
        const rate = (seg.vidEnd - seg.vidStart) / span;
        return { vidTime: vt, rate, seg };
      }
    }
    return { vidTime: 0, rate: 0, seg: SEGMENTS[0] };
  }

  function getActiveCut(t) {
    for (let i = 0; i < CUTS.length; i++) {
      const c = CUTS[i];
      if (t >= c.t && t < c.t + c.dur) return c;
    }
    return null;
  }

  function getUpcomingCut(t) {
    for (let i = 0; i < CUTS.length; i++) {
      const c = CUTS[i];
      if (c.t > t && (c.t - t) <= 1.5) return c;
    }
    return null;
  }

  function updateTrackedBlurs(elsMap, vidTime, inTutorial) {
    for (const key of Object.keys(BLUR_TRACKS)) {
      const el = elsMap[key];
      if (!inTutorial) {
        el.style.display = 'none';
        continue;
      }
      const kfs = BLUR_TRACKS[key];
      if (!kfs || !kfs.length || vidTime < kfs[0].t - 0.12 || vidTime > kfs[kfs.length - 1].t + 0.12) {
        el.style.display = 'none';
        continue;
      }
      let lo = 0, hi = kfs.length - 1;
      while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (kfs[mid].t <= vidTime) lo = mid; else hi = mid;
      }
      const a = kfs[lo];
      const b = kfs[hi];
      let box = null;
      if (!a.off && !b.off && (b.t - a.t) <= 4.5) {
        const u = b.t > a.t ? clamp((vidTime - a.t) / (b.t - a.t), 0, 1) : 0;
        box = {
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u,
          w: a.w + (b.w - a.w) * u,
          h: a.h + (b.h - a.h) * u,
        };
      } else if (!a.off && Math.abs(vidTime - a.t) <= 0.22) {
        box = a;
      } else if (!b.off && Math.abs(vidTime - b.t) <= 0.22) {
        box = b;
      }

      if (!box) {
        el.style.display = 'none';
      } else {
        el.style.display = 'block';
        el.style.left = `${box.x.toFixed(1)}px`;
        el.style.top = `${box.y.toFixed(1)}px`;
        el.style.width = `${box.w.toFixed(1)}px`;
        el.style.height = `${box.h.toFixed(1)}px`;
      }
    }
  }

  function applyReveal(el, p, dy = 24, scaleFrom = 0.96) {
    const e = easeOut(p);
    el.style.opacity = e.toFixed(4);
    el.style.transform = `translateY(${((1 - e) * dy).toFixed(1)}px) scale(${(scaleFrom + (1 - scaleFrom) * e).toFixed(4)})`;
  }

  function applyBrushSlash(el, p) {
    const e = easeOut(p);
    el.style.opacity = e.toFixed(4);
    el.style.transform = `translate(-50%, -50%) rotate(${(-14 + 5 * e).toFixed(2)}deg) scale(${(1.16 - 0.16 * e).toFixed(4)})`;
  }

  function sceneWindow(el, t, s, e) {
    const fi = easeOut(invLerp(t, s, s + 0.35));
    const fo = 1 - easeInOut(invLerp(t, e - 0.35, e));
    const op = fi * fo;
    el.style.display = op > 0.005 ? 'flex' : 'none';
    el.style.opacity = op.toFixed(4);
    return op > 0.005;
  }

  function updateIntro(t) {
    if (t >= 35.6) {
      introOverlay.style.display = 'none';
      return 0;
    }
    introOverlay.style.display = 'flex';
    const outFade = 1 - easeInOut(invLerp(t, 34.7, 35.5));
    introOverlay.style.opacity = outFade.toFixed(4);
    const bgDrift = 1 + 0.04 * invLerp(t, 0.0, 35.5);
    introBgImg.style.transform = `scale(${bgDrift.toFixed(4)})`;
    applyReveal(introBrand, invLerp(t, 0.05, 0.55), 10, 0.98);

    // BEAT 1 (0.0 -> 11.9s): VERTEX [VPS / Ptero] + ZERO TERMINAL
    if (sceneWindow(beat1, t, 0.0, 11.95)) {
      applyReveal(b1Crest, invLerp(t, 2.8, 3.45), 18, 0.96);
      applyReveal(b1Lockup, invLerp(t, 0.2, 0.85), 34, 0.94);
      applyBrushSlash(b1Brush, invLerp(t, 4.6, 5.3));
      applyReveal(b1Pill, invLerp(t, 8.3, 8.95), 22, 0.96);
      const sp = easeOut(invLerp(t, 8.95, 9.55));
      b1Strike.style.transform = `scaleX(${sp.toFixed(4)})`;
    }

    // BEAT 2 (11.8 -> 18.9s): FREE & PAID [VPS / Plans] (Unified!)
    if (sceneWindow(beat2, t, 11.75, 19.0)) {
      applyReveal(b2Crest, invLerp(t, 12.0, 12.6), 16, 0.96);
      applyReveal(b2Lockup, invLerp(t, 14.5, 15.2), 34, 0.94);
      applyBrushSlash(b2Brush, invLerp(t, 15.5, 16.2));
      applyReveal(b2Pill, invLerp(t, 16.2, 16.9), 20, 0.96);
    }

    // BEAT 3 (18.8 -> 23.9s): EARN [BOLTS / Free] + INVITE FRIENDS / BOOST DISCORD
    if (sceneWindow(beat3, t, 18.75, 24.0)) {
      applyReveal(b3Crest, invLerp(t, 18.9, 19.4), 16, 0.96);
      applyReveal(b3Lockup, invLerp(t, 18.95, 19.55), 34, 0.94);
      applyBrushSlash(b3Brush, invLerp(t, 19.6, 20.2));
      applyReveal(b3Pill, invLerp(t, 20.3, 21.0), 20, 0.96);
    }

    // BEAT 4 (23.8 -> 35.5s): 13GB -> 64GB KINETIC COUNTER + 1-CLICK PTERODACTYL
    if (sceneWindow(beat4, t, 23.75, 35.5)) {
      applyReveal(b4CounterRow, invLerp(t, 23.85, 24.45), 30, 0.95);
      applyReveal(b4BarShell, invLerp(t, 24.0, 24.6), 20, 0.97);
      const ramP = easeInOut(invLerp(t, 24.4, 29.8));
      const gb = Math.round(13 + ramP * (64 - 13));
      b4RamNum.textContent = `${gb}GB`;
      b4TierWord.textContent = ramP < 0.55 ? 'NANO' : 'ENTERPRISE';
      b4BarFill.style.width = `${(10 + ramP * 90).toFixed(2)}%`;
      b4EntLabel.classList.toggle('hi', ramP >= 0.55);
      // "and all of them support one-click Pterodactyl" (31.2s)
      applyReveal(b4Pill, invLerp(t, 31.1, 31.75), 22, 0.95);
    }

    return outFade;
  }

  const OUTRO_START = DURATION - 13.8; // 564.2s
  function updateOutro(t) {
    if (t < OUTRO_START - 0.3) {
      outroOverlay.style.display = 'none';
      return 0;
    }
    outroOverlay.style.display = 'flex';
    const p = easeInOut(invLerp(t, OUTRO_START - 0.1, OUTRO_START + 0.8));
    outroOverlay.style.opacity = p.toFixed(4);
    const bgDrift = 1 + 0.035 * invLerp(t, OUTRO_START, DURATION);
    outroBgImg.style.transform = `scale(${bgDrift.toFixed(4)})`;
    applyReveal(outroCard, invLerp(t, OUTRO_START + 0.1, OUTRO_START + 1.0), 26, 0.96);
    return p;
  }

  function updateStepHud(t, seg) {
    if (!seg || seg.step <= 0 || t < 35.3 || t > OUTRO_START - 0.3) {
      stepHud.style.opacity = '0';
      return;
    }
    const fadeIn = easeOut(invLerp(t, 35.3, 35.9));
    const fadeOut = 1 - easeOut(invLerp(t, OUTRO_START - 0.9, OUTRO_START - 0.3));
    stepHud.style.opacity = (fadeIn * fadeOut).toFixed(4);
    const numStr = `${String(seg.step).padStart(2, '0')} / 09`;
    if (stepNum.textContent !== numStr) stepNum.textContent = numStr;
    if (stepLabel.textContent !== seg.title) stepLabel.textContent = seg.title;
  }

  function updateCallout(t) {
    let active = null;
    for (let i = 0; i < CALLOUTS.length; i++) {
      const c = CALLOUTS[i];
      if (t >= c.s && t <= c.e) { active = c; break; }
    }
    if (!active) {
      calloutChip.style.opacity = '0';
      return;
    }
    const fi = easeOut(invLerp(t, active.s, active.s + 0.32));
    const fo = 1 - easeOut(invLerp(t, active.e - 0.32, active.e));
    calloutChip.style.opacity = (fi * fo).toFixed(4);
    calloutChip.style.transform = `translateX(-50%) translateY(${((1 - fi) * 12).toFixed(1)}px)`;
    if (calloutBadge.textContent !== active.badge) calloutBadge.textContent = active.badge;
    if (calloutText.textContent !== active.text) calloutText.textContent = active.text;
  }

  let lastCapIdx = -1;
  function updateCaptions(t) {
    let idx = -1;
    for (let i = 0; i < CAPTIONS.length; i++) {
      const g = CAPTIONS[i];
      if (t >= g.s - 0.04 && t <= g.e) { idx = i; break; }
    }
    if (idx === -1) {
      captionWrap.style.opacity = '0';
      return;
    }
    const g = CAPTIONS[idx];
    const fi = easeOut(invLerp(t, g.s - 0.04, g.s + 0.14));
    const fo = 1 - easeOut(invLerp(t, g.e - 0.14, g.e));
    captionWrap.style.opacity = (fi * fo).toFixed(4);

    if (idx !== lastCapIdx) {
      lastCapIdx = idx;
      captionPill.innerHTML = '';
      for (const w of g.words) {
        const sp = document.createElement('span');
        sp.className = 'cap-w';
        sp.textContent = w.w;
        captionPill.appendChild(sp);
      }
    }
    const spans = captionPill.children;
    for (let i = 0; i < g.words.length; i++) {
      const w = g.words[i];
      const isAct = t >= w.s - 0.03 && t <= w.e + 0.06;
      const isSpoken = t > w.e + 0.06;
      spans[i].className = isAct ? 'cap-w active' : (isSpoken ? 'cap-w spoken' : 'cap-w');
    }
  }

  let curTime = 0;
  let playing = false;
  let playbackRate = 1.0;
  let rafId = null;
  let lastWall = 0;

  function applyState(t, syncVideoNow = true) {
    curTime = clamp(Number(t) || 0, 0, DURATION);
    const { vidTime, rate, seg } = mapTimelineToVideo(curTime);
    const activeCut = getActiveCut(curTime);

    video.dataset.kcDesiredTime = String(vidTime.toFixed(4));
    video.dataset.kcSourceFps = '60';

    if (syncVideoNow && video.readyState >= 1) {
      if (!playing) {
        if (!video.paused) video.pause();
        if (Math.abs(video.currentTime - vidTime) > 0.012) {
          try { video.currentTime = vidTime; } catch (_) {}
        }
      } else {
        if (rate <= 0.01) {
          if (!video.paused) video.pause();
          if (Math.abs(video.currentTime - vidTime) > 0.03) {
            try { video.currentTime = vidTime; } catch (_) {}
          }
        } else {
          const targetRate = clamp(rate * playbackRate, 0.25, 4.0);
          if (Math.abs(video.playbackRate - targetRate) > 0.03) video.playbackRate = targetRate;
          if (Math.abs(video.currentTime - vidTime) > 0.22) {
            try { video.currentTime = vidTime; } catch (_) {}
          }
          if (video.paused) video.play().catch(() => {});
        }
      }
      if (videoOut.readyState >= 1) {
        if (!videoOut.paused) videoOut.pause();
        const parkTarget = activeCut ? activeCut.outVidTime : (getUpcomingCut(curTime)?.outVidTime ?? null);
        if (parkTarget != null && Math.abs(videoOut.currentTime - parkTarget) > 0.015) {
          try { videoOut.currentTime = parkTarget; } catch (_) {}
        }
      }
    }

    const introAmt = updateIntro(curTime);
    const outroAmt = updateOutro(curTime);
    const dimAmt = Math.max(introAmt, outroAmt);
    const inTutorial = curTime >= 35.0 && curTime <= OUTRO_START + 0.1;

    if (dimAmt > 0.005) {
      const br = (1 - 0.78 * dimAmt).toFixed(3);
      const gr = (dimAmt).toFixed(3);
      const bl = (10 * dimAmt).toFixed(2);
      const sc = (1 + 0.02 * dimAmt).toFixed(4);
      video.style.filter = `grayscale(${gr}) brightness(${br}) blur(${bl}px)`;
      video.style.transform = `scale(${sc})`;
      videoOutWrap.style.display = 'none';
    } else if (activeCut && inTutorial) {
      const u = easeInOut(invLerp(curTime, activeCut.t, activeCut.t + activeCut.dur));
      const inBlur = (1.0 * (1 - u)).toFixed(2);
      const inScale = (1 + 0.008 * (1 - u)).toFixed(4);
      video.style.filter = `blur(${inBlur}px)`;
      video.style.transform = `scale(${inScale})`;

      const outBlur = (1.5 * u).toFixed(2);
      const outScale = (1 + 0.008 * u).toFixed(4);
      videoOutWrap.style.display = 'block';
      videoOutWrap.style.opacity = (1 - u).toFixed(4);
      videoOutWrap.style.transform = `scale(${outScale})`;
      videoOut.style.filter = `blur(${outBlur}px)`;
      updateTrackedBlurs(blurElsOut, activeCut.outVidTime, true);
    } else {
      video.style.filter = 'none';
      video.style.transform = 'none';
      videoOutWrap.style.display = 'none';
    }

    updateTrackedBlurs(blurEls, vidTime, inTutorial);
    updateStepHud(curTime, seg);
    updateCallout(curTime);
    updateCaptions(curTime);
    updateStandaloneUi();
  }

  function tick(now) {
    if (!playing) return;
    const dt = Math.min(0.1, (now - lastWall) / 1000) * playbackRate;
    lastWall = now;
    curTime += dt;
    if (curTime >= DURATION) {
      curTime = DURATION;
      playing = false;
      video.pause();
      applyState(curTime, true);
      return;
    }
    applyState(curTime, true);
    rafId = requestAnimationFrame(tick);
  }

  function waitForVideoSeek(vidEl, targetSec) {
    return new Promise((resolve) => {
      if (vidEl.readyState < 1) {
        vidEl.addEventListener('loadedmetadata', () => waitForVideoSeek(vidEl, targetSec).then(resolve), { once: true });
        return;
      }
      if (!vidEl.paused) vidEl.pause();
      if (Math.abs(vidEl.currentTime - targetSec) <= 0.008 && vidEl.readyState >= 2) {
        requestAnimationFrame(() => resolve());
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        requestAnimationFrame(() => resolve());
      };
      const timer = setTimeout(done, 1500);
      vidEl.addEventListener('seeked', done, { once: true });
      try { vidEl.currentTime = targetSec; } catch (_) { done(); }
    });
  }

  window.__kcControl = {
    seek(t) { applyState(t, true); },
    seekAndPause(t) {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      video.pause();
      videoOut.pause();
      applyState(t, true);
    },
    play() {
      if (playing) return;
      playing = true;
      lastWall = performance.now();
      applyState(curTime, true);
      rafId = requestAnimationFrame(tick);
    },
    pause() {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      video.pause();
      videoOut.pause();
      applyState(curTime, true);
    },
    hoverPreview(tOrNull) {
      if (tOrNull == null) return;
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      video.pause();
      videoOut.pause();
      applyState(tOrNull, true);
    },
    getTime() { return curTime; },
    getDuration() { return DURATION; },
    isPlaying() { return playing; },
    setRate(r) { playbackRate = clamp(Number(r) || 1, 0.25, 4); },
    async renderFrame(t) {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      const tc = clamp(Number(t) || 0, 0, DURATION);
      const { vidTime } = mapTimelineToVideo(tc);
      const activeCut = getActiveCut(tc);
      applyState(tc, false);
      await Promise.all([
        waitForVideoSeek(video, vidTime),
        activeCut ? waitForVideoSeek(videoOut, activeCut.outVidTime) : Promise.resolve(),
      ]);
      applyState(tc, false);
    },
  };

  const params = new URLSearchParams(location.search);
  const embedded = params.get('kcembed') === '1' || params.get('kcui') === '0';
  const bar = document.getElementById('standaloneBar');
  const playBtn = document.getElementById('playBtn');
  const scrub = document.getElementById('scrub');
  const timeTxt = document.getElementById('timeTxt');

  function fmt(sec) {
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(1).padStart(4, '0');
    return `${String(m).padStart(2, '0')}:${s}`;
  }
  function updateStandaloneUi() {
    if (embedded) return;
    scrub.value = curTime.toFixed(2);
    timeTxt.textContent = `${fmt(curTime)} / ${fmt(DURATION)}`;
    playBtn.textContent = playing ? 'Pause' : 'Play';
  }
  if (!embedded) {
    bar.style.display = 'flex';
    scrub.max = String(DURATION);
    playBtn.addEventListener('click', () => (playing ? window.__kcControl.pause() : window.__kcControl.play()));
    scrub.addEventListener('input', () => window.__kcControl.seekAndPause(Number(scrub.value)));
  }

  video.addEventListener('loadedmetadata', () => applyState(curTime, true));
  applyState(0, true);
})();
</script>
</body>
</html>
"""
.replace("__VERTEX_LOGO_PATH__", VERTEX_LOGO_PATH)
.replace("__PTERO_ICON_PATH__", PTERO_ICON_PATH)
.replace("__DISCORD_ICON_PATH__", DISCORD_ICON_PATH)
)


def main():
    plan = json.loads((DATA_DIR / "timeline_plan.json").read_text(encoding="utf-8"))
    build_json_files(plan)
    build_scene_data(plan)
    atomic_write(PROJ / "index.html", STAGE_HTML)
    print(f"Wrote v4 Dark-Mode CapitalSP CoAnimator stage -> {PROJ / 'index.html'}")


if __name__ == "__main__":
    main()
