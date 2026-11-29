#!/usr/bin/env python3
"""Prepare all CoAnimator audio assets on D:\\Downloads\\Vertex-Panel\\coanimator-project (v2 surgical cut):
1. Slice vo_final_p1.mp3 & vo_final_p2.mp3 into 38 beat-synced cue clips (cue_01..cue_38.mp3)
   locked to the audited & surgically trimmed 583.0s video timeline.
2. Map & clean all word-level timestamps (merging split hyphens/dots/apostrophes) -> data/captions.json.
3. Keep 4 subtle dark-tech UI micro-SFX -> assets/sfx/*.mp3.
4. Build seamlessly looped, voice-ducked BGM (583.0s, -20dB under speech, -12dB in pauses/intro/outro)
   -> assets/audio/bgm_ducked.mp3.
5. Export master timing manifest -> data/timeline_plan.json.
"""
import json
import math
import subprocess
import wave
from pathlib import Path

import numpy as np

ROOT = Path(r"D:\Downloads\Vertex-Panel")
PROJ = ROOT / "coanimator-project"
VOICE_DIR = PROJ / "assets" / "voice"
SFX_DIR = PROJ / "assets" / "sfx"
AUDIO_DIR = PROJ / "assets" / "audio"
DATA_DIR = PROJ / "data"

for d in (VOICE_DIR, SFX_DIR, AUDIO_DIR, DATA_DIR):
    d.mkdir(parents=True, exist_ok=True)

P1_MP3 = ROOT / "raw" / "vo_final_p1.mp3"
P2_MP3 = ROOT / "raw" / "vo_final_p2.mp3"
BGM_MP3 = ROOT / "raw" / "bgm_dark_tech.mp3"
ASR_JSON = ROOT / "transcript" / "vo_final_asr.json"

TOTAL_DURATION = 578.0

# Clean continuous video mapping — ONLY 9 purposeful cuts across the entire 9m38s video
# (0 cuts inside DigitalPlat, 0 cuts from Domain Active -> Tunnel -> Launch, 0 cuts in Route1->Route2, 0 cuts after Sign-In).
VIDEO_SEGMENTS = [
    # --- INTRO & VERTEX SETUP (0:00 -> 2:07) ---
    (0.0,   35.2,  0.0,   0.0,   "intro",        0, "Overview & Plans"),
    (35.2,  41.2,  9.2,   15.2,  "dashboard",    1, "Deploy VPS"),
    (41.2,  48.2,  15.2,  21.8,  "plans_p1",     1, "Choose VPS Plan"),
    (48.2,  57.9,  21.8,  26.8,  "plans_kvm",    1, "Choose VPS Plan"),
    (57.9,  67.3,  26.8,  35.5,  "plans_med",    1, "Choose VPS Plan"),
    (67.3,  81.2,  35.5,  49.4,  "node_in1",     2, "OS & Datacenter"),
    (81.2,  90.8,  49.4,  55.2,  "os_deb13",     2, "OS & Datacenter"),
    (90.8,  99.8,  55.2,  59.6,  "apps_ptero",   3, "Select Pterodactyl"),
    (99.8,  109.2, 59.6,  64.5,  "apps_bot",     3, "Select Pterodactyl"),
    (109.2, 113.5, 64.5,  68.0,  "apps_click",   3, "Select Pterodactyl"),
    (113.5, 127.0, 68.0,  78.5,  "apps_cfg",     3, "Select Pterodactyl"),

    # --- DIGITALPLAT (127.0 -> 197.0): 100% CONTINUOUS (vid 78.5 -> 156.5, ZERO cuts!) ---
    (127.0, 134.5, 78.5,  86.0,  "dp_home",      4, "Free DigitalPlat Domain"),
    (134.5, 141.0, 86.0,  92.5,  "dp_login",     4, "Free DigitalPlat Domain"),
    (141.0, 153.0, 92.5,  104.5, "dp_menu",      4, "Free DigitalPlat Domain"),
    (153.0, 168.0, 104.5, 119.5, "dp_dpdns",     4, "Free DigitalPlat Domain"),
    (168.0, 182.0, 119.5, 139.0, "dp_type",      4, "Free DigitalPlat Domain"),
    (182.0, 197.0, 139.0, 156.5, "dp_extns",     4, "Free DigitalPlat Domain"),

    # --- CLOUDFLARE DNS & VERIFY (197.0 -> 280.0): only skips 6s blank spinner 192.5..198.5 ---
    (197.0, 224.0, 163.2, 192.5, "cf_add",       5, "Cloudflare DNS Setup"),
    (224.0, 280.0, 198.5, 260.5, "cf_dns",       5, "Cloudflare DNS Setup"),

    # --- DOMAIN ACTIVE -> TUNNEL -> VERTEX -> LAUNCH (280.0 -> 403.6) ---
    (280.0, 286.9, 263.2, 270.1, "cf_wait",      5, "Cloudflare DNS Setup"),
    # Cut 04:51.11-04:57.83 propagation wait (270.10..276.83), then 107s 100% CONTINUOUS (276.83..384.0)!
    (286.9, 293.0, 276.83,282.93,"cf_protected", 5, "Cloudflare DNS Setup"),
    (293.0, 317.1, 282.93,307.0, "cf_tunnel",    6, "Cloudflare Tunnel"),
    (317.1, 341.1, 307.0, 331.0, "cf_copy",      6, "Cloudflare Tunnel"),
    (341.1, 352.6, 331.0, 342.5, "vx_paste",     7, "Configure & Launch VPS"),
    (352.6, 378.6, 342.5, 359.0, "vx_domains",   7, "Configure & Launch VPS"),
    (378.6, 403.6, 359.0, 384.0, "vx_launch",    7, "Configure & Launch VPS"),

    # --- PANEL READY -> SETUP GUIDE -> ROUTES (403.6 -> 503.1) ---
    (403.6, 417.6, 389.5, 403.5, "vx_ready",     7, "Configure & Launch VPS"),
    # Skips 8.5s static pause (403.5..412.0), then 71.5s 100% CONTINUOUS (412.0..483.5)!
    (417.6, 438.6, 412.0, 422.5, "vx_guide",     8, "Add Tunnel Routes"),
    (438.6, 456.4, 422.5, 440.3, "cf_connected", 8, "Add Tunnel Routes"),
    (456.4, 476.4, 440.3, 456.8, "cf_route1",    8, "Add Tunnel Routes"),
    (476.4, 503.1, 456.8, 483.5, "cf_route2",    8, "Add Tunnel Routes"),

    # --- PTERODACTYL LOGIN & LIVE NODE (503.1 -> 564.2) ---
    (503.1, 506.4, 493.5, 496.8, "ptero_open",   9, "Login & Live Node"),
    # Skips 2.6s white flash (496.8..499.4), then continuous Login -> Copy Password -> Return
    (506.4, 517.2, 499.4, 510.2, "ptero_form",   9, "Login & Live Node"),
    # Skips 4.0s Chrome email autofill fumble (510.2..514.2), then 52.3s 100% CONTINUOUS to end!
    (517.2, 542.2, 514.2, 539.2, "ptero_live",   9, "Login & Live Node"),
    (542.2, 546.5, 539.2, 543.5, "ptero_set",    9, "Login & Live Node"),
    (546.5, 553.2, 543.5, 555.5, "ptero_type",   9, "Login & Live Node"),
    (553.2, 564.2, 555.5, 566.5, "ptero_saved",  9, "Login & Live Node"),

    # Outro CTA
    (564.2, 578.0, 566.5, 566.5, "outro",        0, "Vertex Nodes"),
]

# 38 Beat-Aligned Voice Cues: (id, part, srcStart, srcEnd, tlStart, label)
VOICE_CUES = [
    ("cue_01", "part1", 0.00,  11.15,  0.40,  "Intro hook"),
    ("cue_02", "part1", 12.00, 34.60,  12.10, "Free vs Paid plans"),
    ("cue_03", "part1", 35.15, 40.75,  35.40, "Dashboard Deploy VPS"),
    ("cue_04", "part1", 41.30, 47.90,  41.40, "Browse plans"),
    ("cue_05", "part1", 48.20, 57.60,  48.30, "Recommend KVM Enterprise"),
    ("cue_06", "part1", 57.95, 67.00,  58.05, "Pick VPS Medium"),
    ("cue_07", "part1", 67.85, 81.20,  67.70, "Pick India IN-1 node"),
    ("cue_08", "part1", 81.45, 90.80,  81.45, "Pick Debian 13 debloated"),
    ("cue_09", "part1", 91.85, 100.80, 91.05, "Apps tab Pterodactyl"),
    ("cue_10", "part1", 101.65,110.40, 100.10,"Discord bot shoutout"),
    ("cue_11", "part1", 110.65,114.70, 109.30,"Click Pterodactyl"),
    ("cue_12", "part1", 115.65,128.90, 113.70,"Need domain + CF key"),
    ("cue_13", "part1", 129.25,133.20, 127.40,"DigitalPlat Register"),
    ("cue_14", "part1", 133.55,143.60, 135.20,"DigitalPlat Login + Domains"),
    ("cue_15", "part1", 143.90,157.60, 153.20,"Switch .us.kg to .dpdns.org"),
    ("cue_16", "part1", 157.95,168.30, 168.40,"Type myfirstpanel"),
    ("cue_17", "part1", 168.85,182.80, 182.20,"External nameservers"),
    ("cue_18", "part1", 183.35,194.90, 198.00,"Cloudflare Add domain"),
    ("cue_19", "part1", 194.90,199.70, 225.50,"Cloudflare Free $0 plan"),
    ("cue_20", "part1", 199.90,208.30, 232.80,"Continue to activation"),
    ("cue_21", "part1", 208.90,221.70, 245.50,"Copy NS1 and NS2"),
    ("cue_22", "part1", 221.85,234.00, 265.80,"Verify with GitHub"),
    ("cue_23", "part1", 234.30,245.55, 280.40,"Protected by Cloudflare"),
    ("cue_24", "part2", 0.00,  17.40,  293.20,"Create CF Tunnel"),
    ("cue_25", "part2", 17.80, 34.25,  317.20,"Debian 64-bit copy cmd"),
    ("cue_26", "part2", 35.10, 47.00,  341.30,"Paste token into Vertex"),
    ("cue_27", "part2", 47.30, 72.75,  353.60,"Enter Panel & Wings domains"),
    ("cue_28", "part2", 73.50, 88.60,  379.60,"Credentials & Launch"),
    ("cue_29", "part2", 88.90, 94.60,  396.20,"Installing Pterodactyl"),
    ("cue_30", "part2", 94.85, 105.20, 403.90,"Your Panel is Ready"),
    ("cue_31", "part2", 105.70,132.40, 417.60,"Setup guide HTTP not HTTPS"),
    ("cue_32", "part2", 132.80,149.55, 444.60,"Tunnel connected & Add route"),
    ("cue_33", "part2", 149.85,169.95, 461.60,"Route 1 panel -> :80"),
    ("cue_34", "part2", 170.10,195.15, 482.00,"Route 2 wings -> :8080"),
    ("cue_35", "part2", 195.40,207.80, 507.40,"Copy creds & sign in"),
    ("cue_36", "part2", 208.10,226.90, 521.00,"Live HTTPS & green heart"),
    ("cue_37", "part2", 227.15,247.80, 542.40,"Rename node yourcoolnodename"),
    ("cue_38", "part2", 248.00,260.12, 564.90,"Outro CTA"),
]

WORD_FIXES = {
    "pterodactyl": "Pterodactyl",
    "pterodactyl.": "Pterodactyl.",
    "pterodactyl,": "Pterodactyl,",
    "Teradactyl": "Pterodactyl",
    "Teradactyl,": "Pterodactyl,",
    "Teradactyl.": "Pterodactyl.",
    "teradactyl": "Pterodactyl",
    "CloudFlare": "Cloudflare",
    "CloudFlare.": "Cloudflare.",
    "CloudFlare,": "Cloudflare,",
    "CloudFlare's": "Cloudflare's",
    "bolts": "BOLTs",
    "bolts,": "BOLTs,",
    "bolts.": "BOLTs.",
    "IN1,": "IN-1,",
    "IN1": "IN-1",
    ".dpedns.org": ".dpdns.org",
    ".dpedns.org.": ".dpdns.org.",
    "dpedns.org": "dpdns.org",
    "MyFirstPanel.DPDNS.org": "myfirstpanel.dpdns.org",
    ".ns1": "NS1",
    ".ns2.": "NS2.",
    "de-bloated,": "debloated,",
    "de-bloated.": "debloated.",
}


def slice_voice_clips():
    print("=== 1. Slicing 38 beat-aligned voiceover clips ===", flush=True)
    for old in VOICE_DIR.glob("cue_*.mp3"):
        old.unlink()
    clips_meta = []
    for cid, part, s, e, tl_start, label in VOICE_CUES:
        src = P1_MP3 if part == "part1" else P2_MP3
        dur = round(e - s, 3)
        out_mp3 = VOICE_DIR / f"{cid}.mp3"
        af = f"afade=t=in:st=0:d=0.015,afade=t=out:st={max(0.02, dur - 0.02):.3f}:d=0.02"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-ss", f"{s:.3f}", "-t", f"{dur:.3f}",
                "-i", str(src),
                "-af", af,
                "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                str(out_mp3),
            ],
            check=True,
        )
        real_dur = float(
            subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration",
                 "-of", "default=noprint_wrappers=1:nokey=1", str(out_mp3)],
                text=True,
            ).strip()
        )
        clips_meta.append({
            "id": cid,
            "part": part,
            "srcStart": s,
            "srcEnd": e,
            "startTime": tl_start,
            "duration": round(real_dur, 3),
            "file": f"assets/voice/{cid}.mp3",
            "label": label,
        })
    # Verify zero voice overlap
    for i in range(len(clips_meta) - 1):
        end_i = clips_meta[i]["startTime"] + clips_meta[i]["duration"]
        st_next = clips_meta[i + 1]["startTime"]
        if end_i > st_next:
            print(f"  WARNING overlap {clips_meta[i]['id']} ({end_i:.2f}) > {clips_meta[i+1]['id']} ({st_next:.2f})")
    print(f"  Sliced {len(clips_meta)} voice cues cleanly", flush=True)
    return clips_meta


def build_captions(clips_meta):
    print("=== 2. Building timeline-synced captions.json ===", flush=True)
    asr = json.loads(ASR_JSON.read_text(encoding="utf-8"))
    words_out = []
    for c in clips_meta:
        part_words = asr[c["part"]]["words"]
        s, e = c["srcStart"], c["srcEnd"]
        tl0 = c["startTime"]
        for w in part_words:
            mid = 0.5 * (w["start"] + w["end"])
            if s - 0.03 <= mid <= e + 0.03:
                txt = WORD_FIXES.get(w["word"], w["word"])
                ws = round(tl0 + max(0.0, w["start"] - s), 3)
                we = round(tl0 + max(0.05, w["end"] - s), 3)
                if we <= ws:
                    we = round(ws + 0.08, 3)
                words_out.append({"w": txt, "s": ws, "e": we})

    # Clean multi-word phrasing quirks + split hyphens/dots/apostrophes
    merged = []
    i = 0
    while i < len(words_out):
        if i + 2 < len(words_out):
            t3 = " ".join(words_out[j]["w"].lower().strip(".,") for j in range(i, i + 3))
            if t3 == "my first panel":
                punct = "," if words_out[i + 2]["w"].endswith(",") else ("." if words_out[i + 2]["w"].endswith(".") else "")
                merged.append({"w": "myfirstpanel" + punct, "s": words_out[i]["s"], "e": words_out[i + 2]["e"]})
                i += 3
                continue
        if i + 3 < len(words_out):
            t4 = " ".join(words_out[j]["w"].lower().strip(".,") for j in range(i, i + 4))
            if t4 == "your cool node name":
                merged.append({"w": "yourcoolnodename", "s": words_out[i]["s"], "e": words_out[i + 3]["e"]})
                i += 4
                continue
        if i + 1 < len(words_out):
            t2 = " ".join(words_out[j]["w"].lower().strip(".,") for j in range(i, i + 2))
            if t2 == "cloud flare":
                merged.append({"w": "Cloudflare", "s": words_out[i]["s"], "e": words_out[i + 1]["e"]})
                i += 2
                continue
        cur_w = words_out[i]
        if merged and (cur_w["w"].startswith("-") or cur_w["w"].startswith(".") or cur_w["w"].startswith("'")):
            merged[-1]["w"] += cur_w["w"]
            merged[-1]["e"] = max(merged[-1]["e"], cur_w["e"])
        else:
            merged.append(dict(cur_w))
        i += 1

    groups = []
    cur = []
    for w in merged:
        if cur:
            gap = w["s"] - cur[-1]["e"]
            prev_end_sent = cur[-1]["w"].endswith((".", "?", "!"))
            cur_chars = sum(len(x["w"]) + 1 for x in cur)
            if gap > 0.55 or prev_end_sent or len(cur) >= 7 or (cur_chars + len(w["w"]) > 44):
                groups.append({"s": cur[0]["s"], "e": round(cur[-1]["e"] + 0.16, 3), "words": cur})
                cur = []
        cur.append(w)
    if cur:
        groups.append({"s": cur[0]["s"], "e": round(cur[-1]["e"] + 0.20, 3), "words": cur})

    for idx in range(len(groups) - 1):
        if groups[idx]["e"] > groups[idx + 1]["s"] - 0.03:
            groups[idx]["e"] = round(groups[idx + 1]["s"] - 0.03, 3)

    (DATA_DIR / "captions.json").write_text(
        json.dumps({"groups": groups}, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    print(f"  Built {len(groups)} caption groups ({len(merged)} cleaned words)", flush=True)


def write_wav_to_mp3(samples: np.ndarray, sr: int, out_mp3: Path):
    wav_tmp = out_mp3.with_suffix(".wav")
    pcm = np.clip(samples * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(str(wav_tmp), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(wav_tmp),
         "-c:a", "libmp3lame", "-b:a", "192k", "-ar", str(sr), "-ac", "2", str(out_mp3)],
        check=True,
    )
    wav_tmp.unlink(missing_ok=True)


def build_ducked_bgm(clips_meta):
    print(f"=== 3. Building looped & voice-ducked BGM ({TOTAL_DURATION}s) ===", flush=True)
    sr = 48000
    tmp_raw = AUDIO_DIR / "_bgm_src.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(BGM_MP3),
         "-acodec", "pcm_s16le", "-ar", str(sr), "-ac", "2", str(tmp_raw)],
        check=True,
    )
    with wave.open(str(tmp_raw), "rb") as wf:
        raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float32) / 32768.0
    tmp_raw.unlink(missing_ok=True)

    loop_len = len(raw) - int(sr * 6.0)
    xfade = int(sr * 4.0)
    target_n = int(sr * TOTAL_DURATION)
    out = np.zeros((target_n, 2), dtype=np.float32)

    pos = 0
    first = True
    while pos < target_n:
        chunk = raw[:loop_len].copy()
        if not first:
            ramp = np.linspace(0.0, 1.0, xfade, dtype=np.float32)[:, None]
            chunk[:xfade] *= ramp
            ov = min(xfade, min(pos, target_n))
            out[pos - ov:pos] *= np.linspace(1.0, 0.0, ov, dtype=np.float32)[:, None]
            pos -= ov
        take = min(len(chunk), target_n - pos)
        out[pos:pos + take] += chunk[:take]
        pos += take
        first = False

    ctrl_sr = 100
    n_ctrl = int(math.ceil(TOTAL_DURATION * ctrl_sr))
    gain = np.full(n_ctrl, 0.25, dtype=np.float32)
    for c in clips_meta:
        i0 = max(0, int((c["startTime"] - 0.15) * ctrl_sr))
        i1 = min(n_ctrl, int((c["startTime"] + c["duration"] + 0.25) * ctrl_sr))
        gain[i0:i1] = 0.10

    klen = int(0.45 * ctrl_sr)
    if klen % 2 == 0:
        klen += 1
    kern = np.hanning(klen).astype(np.float32)
    kern /= kern.sum()
    gain_smooth = np.convolve(np.pad(gain, klen // 2, mode="edge"), kern, mode="valid")[:n_ctrl]

    fi = int(1.2 * ctrl_sr)
    fo = int(3.0 * ctrl_sr)
    gain_smooth[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)
    gain_smooth[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)

    idx = np.linspace(0, n_ctrl - 1, target_n, dtype=np.float32)
    env_audio = np.interp(idx, np.arange(n_ctrl, dtype=np.float32), gain_smooth)[:, None]
    out *= env_audio

    out_mp3 = AUDIO_DIR / "bgm_ducked.mp3"
    write_wav_to_mp3(out, sr, out_mp3)
    print(f"  Built ducked BGM -> {out_mp3} ({TOTAL_DURATION}s)", flush=True)


def main():
    clips_meta = slice_voice_clips()
    build_captions(clips_meta)
    build_ducked_bgm(clips_meta)

    plan = {
        "totalDuration": TOTAL_DURATION,
        "fps": 30,
        "videoSegments": [
            {
                "tlStart": a, "tlEnd": b,
                "vidStart": c, "vidEnd": d,
                "chapter": ch, "step": st, "title": ti,
            }
            for (a, b, c, d, ch, st, ti) in VIDEO_SEGMENTS
        ],
        "voiceCues": clips_meta,
    }
    (DATA_DIR / "timeline_plan.json").write_text(json.dumps(plan, indent=2), encoding="utf-8")
    print(f"\nALL SURGICAL AUDIO & TIMING DATA READY ({TOTAL_DURATION}s)", flush=True)


if __name__ == "__main__":
    main()
