#!/usr/bin/env python3
"""Chunked wav2vec2 forced word-level alignment of Part 1 & Part 2 ElevenLabs VO.

Aligns each ~12-20s paragraph window individually (~80 MB peak RAM, ~12s total runtime),
using exact clean display tokens paired with pronunciation text for wav2vec2.
"""
import json
import os
import re
import subprocess
from pathlib import Path

os.environ["PYTHONUTF8"] = "1"
os.environ["HF_HUB_DISABLE_SYMLINKS"] = "1"
os.environ["HF_HOME"] = r"D:\.cache\video-editor\hf"
os.environ["TORCH_HOME"] = r"D:\.cache\video-editor\torch"
os.environ["NLTK_DATA"] = r"D:\.cache\video-editor\nltk_data"
os.environ["TEMP"] = r"D:\.cache\video-editor\tmp"
os.environ["TMP"] = r"D:\.cache\video-editor\tmp"
Path(os.environ["NLTK_DATA"]).mkdir(parents=True, exist_ok=True)

import whisperx

# (start_s, end_s, clean_display_text) — tight ~10-22s windows matching the uploaded VO
PART1_CHUNKS = [
    (0.0, 14.5, "Hey guys, welcome back to Vertex Nodes. So today I'm going to show you how to set up a Pterodactyl panel on your Vertex VPS. This works on our free plans and our paid plans, and you won't have to touch a terminal at all."),
    (14.5, 29.5, "Okay, so let's start here on the dashboard. Now, if you want to get a free VPS first, click on Earn BOLTs at the top. You can invite a few friends or boost our Discord server to collect BOLTs and claim a plan."),
    (29.5, 44.5, "VPS Nano starts at 13 gigs of RAM and 3 cores. And if you're already on a paid plan, you're good to go. Both follow the exact same setup. All right, so head back to Cloud Instances and click Deploy VPS."),
    (44.5, 60.0, "Okay, so now pick your plan. You've got everything from VPS Nano at 1,000 BOLTs a month, up to VPS Enterprise with 16 cores and 96 gigs of RAM. Pick whichever one fits your servers and click Next."),
    (60.0, 70.5, "Um, on the OS screen, you can choose Debian or Ubuntu. I'm going with Debian here. Pick the data center closest to you, and then hit Next."),
    (70.5, 84.5, "All right, now open the Apps tab and turn on Pterodactyl Panel plus Wings. Once you flip that on, Vertex installs Pterodactyl, Wings, and a Cloudflare Tunnel on your server for you."),
    (84.5, 96.0, "Below that, Vertex asks for a Cloudflare Tunnel token, plus two domains, one for your panel and one for Wings. So let's grab a free domain first."),
    (96.0, 117.0, "Head over to DigitalPlat and click Register a domain. Once you're signed in, go to Domains, click Add domain, and pick Create a DigitalPlat domain. Type whatever name you want, I'm using yourcooldomain.dpdns.org here. Check availability and click Register."),
    (117.0, 128.5, "Now inside this popup, change Delegation Mode over to External nameservers. Keep this tab open, because we're going to grab two nameservers from Cloudflare next."),
    (128.5, 143.5, "All right, so open your Cloudflare dashboard on a free account. Click Add a domain, type in that exact same domain, and hit Continue. Scroll down, pick the free zero-dollar plan, and click through to the activation page."),
    (143.5, 164.6, "Cloudflare gives you two nameservers right here. Copy the first one and paste it into DigitalPlat, then copy the second one and paste it underneath it. Click Register, confirm, and head back to Cloudflare. Click Check nameservers, give it about a minute, refresh, and yeah, your domain should show up as Active."),
]

PART2_CHUNKS = [
    (0.0, 17.8, "Okay, so now we need to create the tunnel so Cloudflare connects to your VPS over HTTPS with no open ports. In Cloudflare's left menu, click Networking, open Tunnels, and hit Create a Tunnel. Name it something like pterodactyl and click Create."),
    (17.8, 34.8, "On the next screen, pick Debian, 64-bit, um, scroll down to the Install as service command and click Copy. You can paste that whole command right into the dashboard. It has its own, well, I mean it will extract the token on its own."),
    (34.8, 50.2, "All right, now let's go back to the deploy screen and paste it into the Cloudflare Tunnel Token box. Next, type your Panel Domain as panel.yourdomain, and your Wings Domain as node.yourdomain."),
    (50.2, 59.5, "Hit Next, set your server credentials, check over your summary on the review screen, and click Launch Instance."),
    (59.5, 72.5, "So, now simply give Vertex a minute or two to provision the VM and install Pterodactyl. Once all the checks turn green, your panel link and login details show up right here on screen."),
    (72.5, 90.0, "Okay, so before you log in, switch back to that Cloudflare Tunnel tab. Look at the bottom and you'll see Tunnel connected. Vertex already linked it during setup. Click Continue, open your tunnel, go to Routes, and now we're adding two routes."),
    (90.0, 112.8, "All right, so for the first route, click Add a route and pick Published application. Type panel for the subdomain, choose your domain from the dropdown, and set the Service URL to http://localhost:80, matching what you see on screen. Click Add route."),
    (112.8, 136.5, "And now for the second route, click Add a route again and pick Published application. Type node for the subdomain, pick your same domain, and set the Service URL to http://localhost:8080. Click Add route, and yeah, you're done with Cloudflare."),
    (136.5, 151.0, "Okay, so now head back to Vertex, copy your admin email and password, and click Open Panel. Sign in, and you're in. Your Pterodactyl panel is live over HTTPS."),
    (151.0, 165.0, "Click the Admin gear icon in the top right, open Nodes, and look at that green heart. Wings is online and talking to your panel, so you're ready to spin up a Minecraft server or a Discord bot."),
    (165.0, 180.6, "You can grab your free or paid VPS on Vertex Nodes using the link in the description. And if you run into any issues, or want to earn free BOLTs, hop into our Discord and we'll help you out. Thanks for watching, and I'll see you in the next one."),
]

# Map special display words -> spoken pronunciation for wav2vec2, then collapse back to clean display token!
PRON_MAP = {
    "yourcooldomain.dpdns.org": "your cool domain dot d p d n s dot org",
    "panel.yourdomain,": "panel dot your domain,",
    "node.yourdomain.": "node dot your domain.",
    "http://localhost:80,": "h t t p colon slash slash localhost colon eighty,",
    "http://localhost:8080.": "h t t p colon slash slash localhost colon eight oh eight oh.",
    "1,000": "one thousand",
    "64-bit,": "sixty four bit,",
    "zero-dollar": "zero dollar",
    "13": "thirteen",
    "16": "sixteen",
    "96": "ninety six",
    "3": "three",
    "Pterodactyl": "terodactyl",
    "Pterodactyl,": "terodactyl,",
    "Pterodactyl.": "terodactyl.",
    "pterodactyl": "terodactyl",
    "HTTPS": "h t t p s",
    "HTTPS.": "h t t p s.",
    "VPS": "v p s",
    "VPS.": "v p s.",
    "OS": "o s",
    "VM": "v m",
    "URL": "u r l",
}


def probe_dur(p: Path) -> float:
    return float(
        subprocess.check_output(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(p)],
            text=True,
        ).strip()
    )


def align_chunks(mp3_path: Path, chunks, dur: float, offset: float, align_model, metadata, root: Path):
    wav = root / "transcript" / f"{mp3_path.stem}.wav"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(mp3_path), "-acodec", "pcm_s16le", "-ar", "16000", "-ac", "1", str(wav)],
        check=True,
    )
    audio = whisperx.load_audio(str(wav))
    all_words = []
    chunk_summaries = []

    for idx, (s, e, display_text) in enumerate(chunks):
        e_clamped = min(e, dur)
        display_tokens = display_text.split()
        pron_tokens = []
        token_spans = []
        for tok in display_tokens:
            expanded = PRON_MAP.get(tok, tok).split()
            token_spans.append((tok, len(pron_tokens), len(pron_tokens) + len(expanded)))
            pron_tokens.extend(expanded)

        pron_text = " ".join(pron_tokens)
        res = whisperx.align(
            [{"start": s, "end": e_clamped, "text": pron_text}],
            align_model,
            metadata,
            audio,
            "cpu",
            return_char_alignments=False,
        )
        raw_w = [w for seg in res["segments"] for w in seg.get("words", [])]
        # Collapse expanded pronunciation words back to clean display tokens
        chunk_words = []
        fallbacks = 0
        for tok, i0, i1 in token_spans:
            slice_w = [w for w in raw_w[i0:i1] if "start" in w and "end" in w]
            if slice_w:
                ws = round(slice_w[0]["start"] + offset, 3)
                we = round(slice_w[-1]["end"] + offset, 3)
                chunk_words.append({"word": tok, "start": ws, "end": we})
            else:
                fallbacks += 1
                prev_end = chunk_words[-1]["end"] if chunk_words else round(s + offset, 3)
                chunk_words.append({"word": tok, "start": prev_end, "end": round(prev_end + 0.25, 3)})

        all_words.extend(chunk_words)
        chunk_summaries.append({
            "chunk": idx,
            "start": chunk_words[0]["start"],
            "end": chunk_words[-1]["end"],
            "fallbacks": fallbacks,
            "text": display_text,
        })
        print(f"  chunk {idx:02d}: {chunk_words[0]['start']:6.2f}s -> {chunk_words[-1]['end']:6.2f}s ({len(chunk_words)}w, fb={fallbacks}, raw={len(raw_w)}/{len(pron_tokens)})", flush=True)
        import gc; gc.collect()

    return all_words, chunk_summaries


def main():
    root = Path(r"d:\Downloads\Vertex-Panel")
    p1 = root / "raw" / "vo_part1.mp3"
    p2 = root / "raw" / "vo_part2.mp3"
    d1 = probe_dur(p1)
    d2 = probe_dur(p2)
    gap = 0.7

    print("Loading cached wav2vec2 align model...", flush=True)
    align_model, metadata = whisperx.load_align_model(language_code="en", device="cpu")

    print("Aligning Part 1...", flush=True)
    w1, c1 = align_chunks(p1, PART1_CHUNKS, d1, 0.0, align_model, metadata, root)
    print("Aligning Part 2...", flush=True)
    w2, c2 = align_chunks(p2, PART2_CHUNKS, d2, d1 + gap, align_model, metadata, root)

    out = root / "transcript" / "vo_words.json"
    out.write_text(
        json.dumps(
            {
                "part1_duration": round(d1, 3),
                "gap": gap,
                "part2_duration": round(d2, 3),
                "total_duration": round(d1 + gap + d2, 3),
                "word_count": len(w1) + len(w2),
                "chunks": c1 + c2,
                "words": w1 + w2,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(f"DONE! Saved {len(w1) + len(w2)} aligned words -> {out}", flush=True)


if __name__ == "__main__":
    main()
