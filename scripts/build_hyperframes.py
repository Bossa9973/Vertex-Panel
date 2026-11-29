#!/usr/bin/env python3
"""Generate the modular HyperFrames project in video-project/ from transcript/vo_words.json.

Produces:
  - video-project/index.html (root timeline with tracks: video scenes, graphics, captions, audio)
  - video-project/compositions/scene-01..08.html (each with coordinate-locked privacy blurs + camera zooms)
  - video-project/compositions/overlays.html (step HUD pill + copyable URL callout badges)
  - video-project/compositions/captions.html (clean, non-sloppy word-synced captions)
"""
import html
import json
from pathlib import Path

ROOT = Path(r"d:\Downloads\Vertex-Panel")
VP = ROOT / "video-project"
COMP = VP / "compositions"
VO_OFFSET = 0.4  # 0.4s breath before narration begins


def fmt(n: float) -> str:
    return f"{n:.3f}".rstrip("0").rstrip(".") or "0"


def find_word_time(words, phrase: str, after: float = 0.0) -> float:
    tokens = [t.strip(".,?!").lower() for t in phrase.split()]
    n = len(tokens)
    for i in range(len(words) - n + 1):
        if words[i]["start"] < after:
            continue
        window = [words[i + j]["word"].strip(".,?!").lower() for j in range(n)]
        if window == tokens:
            return words[i]["start"] + VO_OFFSET
    raise ValueError(f"Phrase not found after {after}s: {phrase!r}")


def build_caption_groups(words):
    """Group aligned words into calm, balanced 4-7 word phrases (<=46 chars), breaking on punctuation."""
    groups = []
    buf = []
    char_len = 0

    def flush():
        nonlocal buf, char_len
        if not buf:
            return
        groups.append({
            "start": round(buf[0]["start"] + VO_OFFSET, 3),
            "end": round(buf[-1]["end"] + VO_OFFSET, 3),
            "words": [
                {
                    "word": w["word"],
                    "start": round(w["start"] + VO_OFFSET, 3),
                    "end": round(w["end"] + VO_OFFSET, 3),
                }
                for w in buf
            ],
        })
        buf = []
        char_len = 0

    for i, w in enumerate(words):
        txt = w["word"]
        # Flush before this word if there's a long natural pause (>0.55s)
        if buf and (w["start"] - buf[-1]["end"]) > 0.55:
            flush()
        # Flush if adding this word would exceed 7 words or 46 chars (and buffer has >= 3 words)
        if buf and (len(buf) >= 7 or (char_len + len(txt) + 1 > 46 and len(buf) >= 3)):
            flush()
        buf.append(w)
        char_len += len(txt) + (1 if len(buf) > 1 else 0)
        # Flush cleanly on sentence-ending punctuation, or comma once we have >= 4 words
        if txt.endswith((".", "!", "?")) or (txt.endswith(",") and len(buf) >= 4):
            flush()
    flush()

    # Smooth small inter-group gaps (<0.35s) so caption pill doesn't flicker between clauses,
    # and enforce zero overlap.
    for i in range(len(groups) - 1):
        gap = groups[i + 1]["start"] - groups[i]["end"]
        if 0 < gap < 0.32:
            groups[i]["end"] = round(groups[i + 1]["start"] - 0.015, 3)
        elif gap <= 0:
            groups[i]["end"] = round(groups[i + 1]["start"] - 0.015, 3)
    if groups:
        groups[-1]["end"] = round(groups[-1]["end"] + 0.35, 3)
    return groups


def render_scene_html(scene_id: str, title: str, scene_dur: float, clips: list, zooms: list):
    """Build a HyperFrames sub-composition with coordinate-locked video clips, privacy blurs, and zooms."""
    video_els = []
    blur_els = []
    t_cursor = 0.0

    for idx, c in enumerate(clips):
        dur = round(c["dur"], 3)
        src_s = c["src_s"]
        src_e = c["src_e"]
        rate = round((src_e - src_s) / dur, 4)
        # Keep rate strictly within HyperFrames render-safe bounds (0.25..4.5)
        rate = max(0.35, min(4.5, rate))
        vid_id = f"{scene_id}-v{idx}"
        video_els.append(
            f'          <video id="{vid_id}" class="clip" src="assets/raw.mp4" '
            f'data-start="{fmt(t_cursor)}" data-duration="{fmt(dur)}" '
            f'data-media-start="{fmt(src_s)}" data-playback-rate="{fmt(rate)}" '
            f'muted playsinline preload="auto"></video>'
        )

        # Map each privacy blur from raw video seconds -> local scene timeline seconds!
        for b_idx, b in enumerate(c.get("blurs", [])):
            bs_raw = max(src_s, b.get("raw_s", src_s))
            be_raw = min(src_e, b.get("raw_e", src_e))
            if be_raw <= bs_raw:
                continue
            loc_s = round(t_cursor + (bs_raw - src_s) / rate, 3)
            loc_d = round((be_raw - bs_raw) / rate, 3)
            if loc_s + loc_d > t_cursor + dur:
                loc_d = round((t_cursor + dur) - loc_s, 3)
            if loc_d <= 0.03:
                continue
            tone = " light" if b.get("light") else ""
            blur_id = f"{scene_id}-b{idx}-{b_idx}"
            blur_els.append(
                f'          <div id="{blur_id}" class="clip privacy-blur{tone}" '
                f'data-start="{fmt(loc_s)}" data-duration="{fmt(loc_d)}" '
                f'style="left:{b["x"]}%;top:{b["y"]}%;width:{b["w"]}%;height:{b["h"]}%;"></div>'
            )

        t_cursor = round(t_cursor + dur, 3)

    # Build smooth camera zoom keyframes on .camera-stage (which wraps BOTH video & blurs!)
    zoom_js_lines = [f'          const cam = document.getElementById("{scene_id}-cam");']
    zoom_js_lines.append("          tl.set(cam, { scale: 1, xPercent: 0, yPercent: 0 }, 0);")
    for z in zooms:
        zt = max(0.0, min(scene_dur - 0.5, z["t"]))
        zd = z.get("dur", 0.65)
        hold = z.get("hold", 3.5)
        out_t = min(scene_dur - 0.4, zt + zd + hold)
        zoom_js_lines.append(
            f'          tl.to(cam, {{ scale: {z["scale"]}, xPercent: {z["xp"]}, yPercent: {z["yp"]}, '
            f'duration: {zd}, ease: "power2.inOut" }}, {fmt(zt)});'
        )
        if z.get("reset", True) and out_t > zt + zd:
            zoom_js_lines.append(
                f'          tl.to(cam, {{ scale: 1, xPercent: 0, yPercent: 0, '
                f'duration: 0.6, ease: "power2.inOut" }}, {fmt(out_t)});'
            )

    videos_html = "\n".join(video_els)
    blurs_html = "\n".join(blur_els)
    zooms_js = "\n".join(zoom_js_lines)

    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>{html.escape(title)}</title>
  </head>
  <body>
    <template>
      <style>
        #root {{
          position: absolute;
          inset: 0;
          background: #05070c;
          overflow: hidden;
        }}
        .camera-stage {{
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          transform-origin: 50% 50%;
        }}
        .camera-stage video {{
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }}
        .privacy-blur {{
          position: absolute;
          backdrop-filter: blur(24px) saturate(0.75);
          -webkit-backdrop-filter: blur(24px) saturate(0.75);
          background: rgba(10, 14, 22, 0.45);
          border-radius: 8px;
          pointer-events: none;
          z-index: 5;
        }}
        .privacy-blur.light {{
          background: rgba(241, 245, 249, 0.55);
        }}
      </style>

      <div id="root" data-composition-id="{scene_id}" data-width="1920" data-height="1080">
        <div id="{scene_id}-cam" class="camera-stage">
{videos_html}
{blurs_html}
        </div>
      </div>

      <script>
        (function () {{
          const tl = gsap.timeline({{ paused: true }});
{zooms_js}
          window.__timelines["{scene_id}"] = tl;
        }})();
      </script>
    </template>
  </body>
</html>
"""


def render_overlays_html(total_dur: float, chapters: list, callouts: list) -> str:
    chap_divs = []
    chap_js = []
    for i, ch in enumerate(chapters):
        cid = f"ov-ch-{i}"
        chap_divs.append(
            f'        <div id="{cid}" class="step-pill">'
            f'<span class="step-num">{html.escape(ch["num"])}</span>'
            f'<span class="step-sep"></span>'
            f'<span class="step-label">{html.escape(ch["label"])}</span>'
            f"</div>"
        )
        t_in = ch["start"]
        t_out = max(t_in + 0.5, ch["end"] - 0.35)
        chap_js.append(
            f'          tl.fromTo("#{cid}", {{ opacity: 0, y: -12 }}, '
            f'{{ opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }}, {fmt(t_in)});'
        )
        chap_js.append(
            f'          tl.to("#{cid}", {{ opacity: 0, y: -8, duration: 0.3, ease: "power2.in" }}, {fmt(t_out)});'
        )

    call_divs = []
    call_js = []
    for i, co in enumerate(callouts):
        cid = f"ov-co-{i}"
        accent = " green" if co.get("green") else ""
        call_divs.append(
            f'        <div id="{cid}" class="callout-badge{accent}">'
            f'<span class="callout-tag">{html.escape(co["tag"])}</span>'
            f'<span class="callout-val">{html.escape(co["val"])}</span>'
            f"</div>"
        )
        call_js.append(
            f'          tl.fromTo("#{cid}", {{ opacity: 0, y: 14, scale: 0.96 }}, '
            f'{{ opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "power3.out" }}, {fmt(co["start"])});'
        )
        call_js.append(
            f'          tl.to("#{cid}", {{ opacity: 0, y: 8, duration: 0.3, ease: "power2.in" }}, {fmt(co["end"])});'
        )

    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Vertex Step HUD &amp; Callouts</title>
  </head>
  <body>
    <template>
      <style>
        #root {{
          position: absolute;
          inset: 0;
          pointer-events: none;
          font-family: "GeistLocal", sans-serif;
        }}
        .step-pill {{
          position: absolute;
          left: 96px;
          top: 56px;
          display: inline-flex;
          align-items: center;
          gap: 12px;
          padding: 10px 18px;
          border-radius: 12px;
          background: rgba(9, 12, 20, 0.88);
          border: 1px solid rgba(50, 145, 255, 0.34);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
          backdrop-filter: blur(14px);
          opacity: 0;
        }}
        .step-num {{
          font-family: "GeistMonoLocal", monospace;
          font-size: 18px;
          font-weight: 700;
          color: #60a5fa;
          letter-spacing: 0.06em;
        }}
        .step-sep {{
          width: 1px;
          height: 20px;
          background: rgba(255, 255, 255, 0.2);
          display: inline-block;
        }}
        .step-label {{
          font-size: 22px;
          font-weight: 600;
          color: #ffffff;
          letter-spacing: -0.01em;
        }}
        .callout-badge {{
          position: absolute;
          right: 96px;
          bottom: 168px;
          display: inline-flex;
          flex-direction: column;
          gap: 5px;
          padding: 16px 26px;
          border-radius: 14px;
          background: rgba(9, 12, 20, 0.94);
          border: 1px solid rgba(50, 145, 255, 0.45);
          box-shadow: 0 18px 48px rgba(0, 0, 0, 0.58);
          opacity: 0;
        }}
        .callout-badge.green {{
          border-color: rgba(34, 197, 94, 0.55);
        }}
        .callout-tag {{
          font-family: "GeistMonoLocal", monospace;
          font-size: 15px;
          font-weight: 600;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #60a5fa;
        }}
        .callout-badge.green .callout-tag {{
          color: #4ade80;
        }}
        .callout-val {{
          font-family: "GeistMonoLocal", monospace;
          font-size: 28px;
          font-weight: 600;
          color: #ffffff;
          letter-spacing: -0.01em;
        }}
      </style>

      <div id="root" data-composition-id="overlays" data-width="1920" data-height="1080">
{chr(10).join(chap_divs)}
{chr(10).join(call_divs)}
      </div>

      <script>
        (function () {{
          const tl = gsap.timeline({{ paused: true }});
{chr(10).join(chap_js)}
{chr(10).join(call_js)}
          tl.set("#root", {{}}, {fmt(total_dur)});
          window.__timelines["overlays"] = tl;
        }})();
      </script>
    </template>
  </body>
</html>
"""


def render_captions_html(total_dur: float, groups: list) -> str:
    """Clean, non-sloppy captions inside bottom title-safe zone (zero heavy-overlay blur risk)."""
    compact = [
        [g["start"], g["end"], [[w["word"], w["start"]] for w in g["words"]]]
        for g in groups
    ]
    data_json = json.dumps(compact, ensure_ascii=False, separators=(",", ":"))

    return f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Captions</title>
  </head>
  <body>
    <template>
      <style>
        #root {{
          position: absolute;
          inset: 0;
          pointer-events: none;
          font-family: "GeistLocal", sans-serif;
        }}
        #cap-stage {{
          position: absolute;
          left: 192px;
          right: 192px;
          bottom: 68px;
          display: flex;
          justify-content: center;
          align-items: flex-end;
        }}
        .cap-group {{
          display: none;
          opacity: 0;
          flex-wrap: wrap;
          justify-content: center;
          align-items: baseline;
          gap: 0 9px;
          max-width: 1120px;
          padding: 13px 26px;
          border-radius: 14px;
          background: rgba(8, 11, 18, 0.92);
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow: 0 12px 34px rgba(0, 0, 0, 0.52);
          text-align: center;
        }}
        .cw {{
          font-size: 30px;
          font-weight: 600;
          line-height: 1.32;
          letter-spacing: -0.015em;
          color: rgba(255, 255, 255, 0.62);
        }}
      </style>

      <div id="root" data-composition-id="captions" data-width="1920" data-height="1080">
        <div id="cap-stage"></div>
      </div>

      <script>
        (function () {{
          const GROUPS = {data_json};
          const stage = document.getElementById("cap-stage");
          const tl = gsap.timeline({{ paused: true }});
          for (let gi = 0; gi < GROUPS.length; gi++) {{
            const [gStart, gEnd, words] = GROUPS[gi];
            const div = document.createElement("div");
            div.id = "cg-" + gi;
            div.className = "cap-group";
            for (let wi = 0; wi < words.length; wi++) {{
              const span = document.createElement("span");
              span.id = "cw-" + gi + "-" + wi;
              span.className = "cw";
              span.textContent = words[wi][0];
              div.appendChild(span);
              tl.to(span, {{ color: "#ffffff", duration: 0.08, ease: "none" }}, words[wi][1]);
            }}
            stage.appendChild(div);
            tl.set(div, {{ display: "flex", opacity: 1 }}, gStart);
            tl.set(div, {{ display: "none", opacity: 0 }}, gEnd);
          }}
          tl.set("#root", {{}}, {fmt(total_dur)});
          window.__timelines["captions"] = tl;
        }})();
      </script>
    </template>
  </body>
</html>
"""


def main():
    vo = json.loads((ROOT / "transcript" / "vo_words.json").read_text(encoding="utf-8"))
    words = vo["words"]
    vo_dur = vo["total_duration"]
    total_dur = round(VO_OFFSET + vo_dur + 3.0, 2)  # ~349.3s with clean 3s outro hold

    # Exact voiceover cue points (in timeline seconds!)
    t_s01 = 0.0
    t_earn = find_word_time(words, "click on Earn", 10.0)
    t_back_cloud = find_word_time(words, "head back to Cloud", 32.0)

    t_s02 = find_word_time(words, "Okay so now pick", 42.0)
    t_os = find_word_time(words, "on the OS screen", 55.0)
    t_apps = find_word_time(words, "open the Apps tab", 66.0)

    t_s03 = find_word_time(words, "Head over to DigitalPlat", 90.0)
    t_dp_signed = find_word_time(words, "Once you're signed in", 95.0)
    t_dp_deleg = find_word_time(words, "Now inside this popup", 112.0)

    t_s04 = find_word_time(words, "open your Cloudflare dashboard", 124.0)
    t_cf_ns = find_word_time(words, "Cloudflare gives you two", 138.0)
    t_cf_check = find_word_time(words, "Click Check nameservers", 150.0)

    t_s05 = find_word_time(words, "now we need to create", 162.0)
    t_tun_create = find_word_time(words, "hit Create a Tunnel", 170.0)
    t_tun_deb = find_word_time(words, "On the next screen", 178.0)

    t_s06 = find_word_time(words, "go back to the deploy", 196.0)
    t_cred = find_word_time(words, "set your server credentials", 212.0)
    t_review = find_word_time(words, "on the review screen", 217.0)
    t_ready = find_word_time(words, "Once all the checks", 226.0)

    t_s07 = find_word_time(words, "before you log in", 234.0)
    t_tun_open = find_word_time(words, "Click Continue open your", 242.0)
    t_route1 = find_word_time(words, "for the first route", 250.0)
    t_route2 = find_word_time(words, "for the second route", 274.0)

    t_s08 = find_word_time(words, "head back to Vertex", 296.0)
    t_signin = find_word_time(words, "Sign in and you're", 306.0)
    t_admin = find_word_time(words, "Click the Admin gear", 312.0)
    t_outro_start = find_word_time(words, "You can grab your free", 326.0)

    print("Key VO Cue Timestamps:")
    for label, val in [
        ("S01 Dashboard", t_s01), ("Earn BOLTs", t_earn), ("Deploy click", t_back_cloud),
        ("S02 Plan/OS/Apps", t_s02), ("OS screen", t_os), ("Apps tab", t_apps),
        ("S03 DigitalPlat", t_s03), ("DP Signed in", t_dp_signed), ("DP Delegation", t_dp_deleg),
        ("S04 Cloudflare", t_s04), ("CF Nameservers", t_cf_ns), ("CF Check NS", t_cf_check),
        ("S05 Tunnel", t_s05), ("Create Tunnel", t_tun_create), ("Debian 64-bit", t_tun_deb),
        ("S06 Deploy VPS", t_s06), ("Credentials", t_cred), ("Review", t_review), ("Panel Ready", t_ready),
        ("S07 Routes", t_s07), ("Open Tunnel", t_tun_open), ("Route 1", t_route1), ("Route 2", t_route2),
        ("S08 Live Panel", t_s08), ("Sign In", t_signin), ("Admin/Nodes", t_admin), ("Outro CTA", t_outro_start),
    ]:
        print(f"  {label:18s}: {val:6.2f}s")

    # Reusable privacy blur presets (in % of 1920x1080 raw frame!)
    VTX_CEO_TOP = {"x": 76.5, "y": 1.0, "w": 6.5, "h": 3.8}
    VTX_ADMIN_LOGIN = {"x": 35.2, "y": 68.5, "w": 13.5, "h": 3.2}
    VTX_READY_EMAIL = {"x": 35.0, "y": 48.5, "w": 12.2, "h": 3.1}
    VTX_READY_PASS = {"x": 35.0, "y": 55.9, "w": 14.8, "h": 3.1}
    DP_TOP_NAME = {"x": 81.5, "y": 0.0, "w": 16.5, "h": 4.6, "light": True}
    CF_BOTTOM_URL = {"x": 0.0, "y": 96.4, "w": 36.0, "h": 3.6}

    scenes = [
        {
            "id": "scene-01-dashboard",
            "title": "01 - Vertex Dashboard & Free BOLTs",
            "start": t_s01,
            "end": t_s02,
            "clips": [
                {"dur": t_earn - t_s01, "src_s": 0.0, "src_e": 11.2, "blurs": [VTX_CEO_TOP]},
                {"dur": t_back_cloud - t_earn, "src_s": 12.2, "src_e": 24.4, "blurs": [VTX_CEO_TOP]},
                {"dur": t_s02 - t_back_cloud, "src_s": 24.5, "src_e": 29.5, "blurs": [VTX_CEO_TOP]},
            ],
            "zooms": [
                {"t": (t_back_cloud - t_s01) + 0.4, "scale": 1.08, "xp": -3, "yp": 2, "hold": 2.4},
            ],
        },
        {
            "id": "scene-02-deploy",
            "title": "02 - Plan, OS & Pterodactyl App",
            "start": t_s02,
            "end": t_s03,
            "clips": [
                {"dur": t_os - t_s02, "src_s": 29.6, "src_e": 46.8, "blurs": [VTX_CEO_TOP]},
                {"dur": t_apps - t_os, "src_s": 47.5, "src_e": 58.6, "blurs": [VTX_CEO_TOP]},
                {
                    "dur": t_s03 - t_apps,
                    "src_s": 59.5,
                    "src_e": 98.5,
                    "blurs": [
                        VTX_CEO_TOP,
                        {**VTX_ADMIN_LOGIN, "raw_s": 86.0, "raw_e": 98.5},
                    ],
                },
            ],
            "zooms": [
                {"t": (t_apps - t_s02) + 1.2, "scale": 1.12, "xp": 0, "yp": 4, "hold": 5.0},
            ],
        },
        {
            "id": "scene-03-digitalplat",
            "title": "03 - Free DigitalPlat Domain",
            "start": t_s03,
            "end": t_s04,
            "clips": [
                # Skips 109..121.5 login screen completely!
                {"dur": t_dp_signed - t_s03, "src_s": 100.0, "src_e": 108.5, "blurs": []},
                {
                    "dur": t_dp_deleg - t_dp_signed,
                    "src_s": 122.0,
                    "src_e": 163.5,
                    "blurs": [
                        DP_TOP_NAME,
                        {"x": 19.0, "y": 71.0, "w": 24.0, "h": 7.0, "raw_s": 152.0, "raw_e": 158.0, "light": True},
                    ],
                },
                {
                    "dur": t_s04 - t_dp_deleg,
                    "src_s": 164.0,
                    "src_e": 188.0,
                    "blurs": [DP_TOP_NAME],
                },
            ],
            "zooms": [
                {"t": (t_dp_deleg - t_s03) + 1.0, "scale": 1.14, "xp": 2, "yp": -2, "hold": 5.0},
            ],
        },
        {
            "id": "scene-04-cloudflare",
            "title": "04 - Connect Domain to Cloudflare",
            "start": t_s04,
            "end": t_s05,
            "clips": [
                # Skips 190..199.5 personal domains table completely!
                {"dur": t_cf_ns - t_s04, "src_s": 199.8, "src_e": 239.0, "blurs": [CF_BOTTOM_URL]},
                {"dur": t_cf_check - t_cf_ns, "src_s": 240.0, "src_e": 257.5, "blurs": [DP_TOP_NAME]},
                # Skips 258..263.5 DigitalPlat personal Owner page!
                {"dur": t_s05 - t_cf_check, "src_s": 264.0, "src_e": 283.5, "blurs": [CF_BOTTOM_URL]},
            ],
            "zooms": [
                {"t": (t_cf_check - t_s04) + 5.5, "scale": 1.12, "xp": 6, "yp": 5, "hold": 4.0},
            ],
        },
        {
            "id": "scene-05-tunnel",
            "title": "05 - Create Cloudflare Tunnel",
            "start": t_s05,
            "end": t_s06,
            "clips": [
                {
                    "dur": t_tun_create - t_s05,
                    "src_s": 288.5,
                    "src_e": 292.5,
                    "blurs": [
                        {"x": 36.0, "y": 0.0, "w": 28.0, "h": 30.0},  # personal domains above
                        CF_BOTTOM_URL,
                        {"x": 15.0, "y": 19.0, "w": 55.0, "h": 78.0, "raw_s": 290.5, "raw_e": 292.5},  # existing tunnels
                    ],
                },
                {
                    "dur": t_tun_deb - t_tun_create,
                    "src_s": 295.0,
                    "src_e": 313.0,
                    "blurs": [
                        # Blur Tunnel name autofill dropdown (pterotest, de, pterotest22)
                        {"x": 45.5, "y": 24.5, "w": 11.5, "h": 13.5, "raw_s": 297.0, "raw_e": 307.0},
                        CF_BOTTOM_URL,
                    ],
                },
                {
                    "dur": t_s06 - t_tun_deb,
                    "src_s": 314.0,
                    "src_e": 337.0,
                    "blurs": [
                        # Blur Tunnel ID & token portion inside Install as service / manual
                        {"x": 16.0, "y": 3.5, "w": 43.0, "h": 5.5, "raw_s": 314.0, "raw_e": 329.0},
                        {"x": 37.5, "y": 76.5, "w": 21.5, "h": 6.5, "raw_s": 321.0, "raw_e": 337.0},
                        {"x": 36.0, "y": 88.5, "w": 23.0, "h": 6.5, "raw_s": 321.0, "raw_e": 337.0},
                    ],
                },
            ],
            "zooms": [
                {"t": (t_tun_deb - t_s05) + 4.0, "scale": 1.12, "xp": 6, "yp": -6, "hold": 5.0},
            ],
        },
        {
            "id": "scene-06-launch",
            "title": "06 - Deploy VPS & Panel Ready",
            "start": t_s06,
            "end": t_s07,
            "clips": [
                # Skips 338..353 huge Chrome password autofill dropdown completely!
                {
                    "dur": t_cred - t_s06,
                    "src_s": 353.5,
                    "src_e": 373.0,
                    "blurs": [VTX_CEO_TOP, VTX_ADMIN_LOGIN],
                },
                {"dur": t_review - t_cred, "src_s": 374.0, "src_e": 382.5, "blurs": [VTX_CEO_TOP]},
                {"dur": t_ready - t_review, "src_s": 383.5, "src_e": 393.5, "blurs": [VTX_CEO_TOP]},
                {
                    "dur": t_s07 - t_ready,
                    "src_s": 394.5,
                    "src_e": 408.0,
                    "blurs": [VTX_READY_EMAIL, VTX_READY_PASS],
                },
            ],
            "zooms": [
                {"t": (t_ready - t_s06) + 0.5, "scale": 1.1, "xp": 0, "yp": 6, "hold": 5.0},
            ],
        },
        {
            "id": "scene-07-routes",
            "title": "07 - Cloudflare Tunnel Routes",
            "start": t_s07,
            "end": t_s08,
            "clips": [
                {
                    "dur": t_tun_open - t_s07,
                    "src_s": 409.5,
                    "src_e": 414.5,
                    "blurs": [{"x": 37.5, "y": 42.0, "w": 21.0, "h": 19.0}],
                },
                {
                    # Skips 415..422 other tunnels list!
                    "dur": t_route1 - t_tun_open,
                    "src_s": 422.5,
                    "src_e": 431.5,
                    "blurs": [
                        {"x": 40.5, "y": 35.0, "w": 8.0, "h": 4.2, "raw_s": 422.5, "raw_e": 429.0},  # Origin IP!
                        {"x": 15.0, "y": 35.0, "w": 17.5, "h": 4.2, "raw_s": 422.5, "raw_e": 429.0},  # Replica ID
                        {"x": 85.5, "y": 24.0, "w": 13.5, "h": 5.5, "raw_s": 422.5, "raw_e": 429.0},  # Tunnel ID
                    ],
                },
                {
                    # Route 1 part A (panel + domain — blurs subdomain autofill!)
                    "dur": (t_route2 - t_route1) * 0.48,
                    "src_s": 445.0,
                    "src_e": 463.0,
                    "blurs": [
                        {"x": 37.5, "y": 29.0, "w": 10.5, "h": 23.0, "raw_s": 452.0, "raw_e": 460.0},
                    ],
                },
                {
                    # Route 1 part B (http://localhost:80 -> Add route! Skips 463..474 Vertex hop)
                    "dur": (t_route2 - t_route1) * 0.52,
                    "src_s": 474.5,
                    "src_e": 496.0,
                    "blurs": [
                        # Blur Chrome Service URL autofill dropdown when it pops open
                        {"x": 50.5, "y": 49.5, "w": 15.2, "h": 32.0, "raw_s": 477.5, "raw_e": 486.0},
                    ],
                },
                {
                    # Route 2 (node + domain + http://localhost:8080 -> Add route!)
                    "dur": t_s08 - t_route2,
                    "src_s": 499.0,
                    "src_e": 527.5,
                    "blurs": [
                        # Blur foxpump.best default + subdomain autofill popup during 502..510
                        {"x": 37.5, "y": 29.0, "w": 10.5, "h": 10.5, "raw_s": 502.0, "raw_e": 510.0},
                        {"x": 45.8, "y": 25.0, "w": 12.0, "h": 4.2, "raw_s": 500.0, "raw_e": 510.0},
                        {"x": 33.2, "y": 36.2, "w": 12.0, "h": 4.5, "raw_s": 500.0, "raw_e": 510.0},
                    ],
                },
            ],
            "zooms": [
                {"t": 0.4, "scale": 1.14, "xp": 8, "yp": -8, "hold": 3.5},
            ],
        },
        {
            "id": "scene-08-panel",
            "title": "08 - Live Pterodactyl Panel & Wings",
            "start": t_s08,
            "end": total_dur,
            "clips": [
                {
                    "dur": t_signin - t_s08,
                    "src_s": 530.0,
                    "src_e": 543.0,
                    "blurs": [VTX_READY_EMAIL, VTX_READY_PASS],
                },
                {
                    # Clean Pterodactyl login — skips 551..556 autofill & 561..563.5 Save Password popup!
                    "dur": (t_admin - t_signin) * 0.45,
                    "src_s": 548.0,
                    "src_e": 550.5,
                    "blurs": [],
                },
                {
                    "dur": (t_admin - t_signin) * 0.55,
                    "src_s": 557.2,
                    "src_e": 560.4,
                    "blurs": [
                        # Track raw recorder's zoom-in (557.2..559.1) and zoom-out (559.0..560.4)
                        {"x": 40.8, "y": 34.8, "w": 25.8, "h": 6.8, "raw_s": 557.2, "raw_e": 559.1, "light": True},
                        {"x": 46.5, "y": 26.5, "w": 18.0, "h": 4.8, "raw_s": 559.0, "raw_e": 560.4, "light": True},
                    ],
                },
                {
                    # Live Panel -> Admin -> Nodes -> Green Heart -> Node Overview/Settings (skips 586..591 config.yml token!)
                    "dur": t_outro_start - t_admin,
                    "src_s": 564.5,
                    "src_e": 585.0,
                    "blurs": [],
                },
                {
                    # Clean Node Overview & System Overview behind Outro CTA!
                    "dur": total_dur - t_outro_start,
                    "src_s": 592.0,
                    "src_e": 601.5,
                    "blurs": [],
                },
            ],
            "zooms": [
                {"t": (t_admin - t_s08) + 4.5, "scale": 1.14, "xp": 10, "yp": 8, "hold": 4.5},
            ],
        },
    ]

    # Write each scene sub-composition
    COMP.mkdir(parents=True, exist_ok=True)
    host_scene_divs = []
    for s in scenes:
        dur = round(s["end"] - s["start"], 3)
        # Ensure sum of clip durations equals scene duration cleanly
        clip_sum = sum(c["dur"] for c in s["clips"])
        diff = round(dur - clip_sum, 3)
        if abs(diff) > 0.001:
            s["clips"][-1]["dur"] = round(s["clips"][-1]["dur"] + diff, 3)

        html_out = render_scene_html(s["id"], s["title"], dur, s["clips"], s["zooms"])
        (COMP / f'{s["id"]}.html').write_text(html_out, encoding="utf-8")
        host_scene_divs.append(
            f'      <div id="host-{s["id"]}" data-composition-id="{s["id"]}" '
            f'data-composition-src="compositions/{s["id"]}.html" '
            f'data-track-kind="video" data-track-index="0" '
            f'data-start="{fmt(s["start"])}" data-duration="{fmt(dur)}" '
            f'data-width="1920" data-height="1080"></div>'
        )

    # Chapter HUD + Copyable Technical Callout Badges
    chapters = [
        {"num": "01", "label": "Vertex Dashboard & Free BOLTs", "start": 7.2, "end": t_s02},
        {"num": "02", "label": "Plan, OS & 1-Click Pterodactyl", "start": t_s02, "end": t_s03},
        {"num": "03", "label": "Claim Free .dpdns.org Domain", "start": t_s03, "end": t_s04},
        {"num": "04", "label": "Connect Domain to Cloudflare", "start": t_s04, "end": t_s05},
        {"num": "05", "label": "Create Cloudflare Tunnel", "start": t_s05, "end": t_s06},
        {"num": "06", "label": "Paste Token & Deploy VPS", "start": t_s06, "end": t_s07},
        {"num": "07", "label": "Add Panel & Wings Routes", "start": t_s07, "end": t_s08},
        {"num": "08", "label": "Live Panel & Online Wings Node", "start": t_s08, "end": t_outro_start},
    ]

    t_dp_url = find_word_time(words, "yourcooldomain.dpdns.org", 95.0)
    t_panel_dom = find_word_time(words, "panel.yourdomain", 200.0)
    t_r1_url = find_word_time(words, "http://localhost:80", 252.0)
    t_r2_url = find_word_time(words, "http://localhost:8080", 276.0)
    t_green = find_word_time(words, "green heart", 314.0)

    callouts = [
        {"tag": "Free Domain Example", "val": "yourcooldomain.dpdns.org", "start": t_dp_url - 0.3, "end": t_dp_url + 6.0},
        {"tag": "Panel & Wings Subdomains", "val": "panel.*  ·  node.*", "start": t_panel_dom - 0.3, "end": t_panel_dom + 6.5},
        {"tag": "Route 1 · Subdomain: panel", "val": "http://localhost:80", "start": t_r1_url - 0.5, "end": t_r1_url + 7.5},
        {"tag": "Route 2 · Subdomain: node", "val": "http://localhost:8080", "start": t_r2_url - 0.5, "end": t_r2_url + 7.5},
        {"tag": "Wings Daemon Status", "val": "Online · HTTPS Ready", "start": t_green - 0.3, "end": t_outro_start - 0.5, "green": True},
    ]

    (COMP / "overlays.html").write_text(render_overlays_html(total_dur, chapters, callouts), encoding="utf-8")

    # Non-sloppy Captions
    cap_groups = build_caption_groups(words)
    (COMP / "captions.html").write_text(render_captions_html(total_dur, cap_groups), encoding="utf-8")
    print(f"Generated {len(cap_groups)} clean caption phrases.")

    # Optional BGM detection (if user drops raw/bgm.mp3 or assets/bgm.mp3)
    bgm_tag = ""
    if (VP / "assets" / "bgm.mp3").exists():
        bgm_tag = (
            f'\n      <audio id="bgm-audio" src="assets/bgm.mp3" '
            f'data-start="0" data-duration="{fmt(total_dur)}" data-volume="0.14" '
            f'data-track-index="4"></audio>'
        )

    outro_dur = round(total_dur - t_outro_start, 3)

    # Root standalone index.html
    index_html = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <title>Vertex Nodes — Pterodactyl Panel + Wings Setup</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      @font-face {{
        font-family: "GeistLocal";
        src: url("fonts/geist-latin.woff2") format("woff2");
        font-weight: 100 900;
        font-style: normal;
      }}
      @font-face {{
        font-family: "GeistMonoLocal";
        src: url("fonts/geist-mono-latin.woff2") format("woff2");
        font-weight: 100 900;
        font-style: normal;
      }}
      * {{
        box-sizing: border-box;
      }}
      html,
      body {{
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #05070c;
        color: #ffffff;
        font-family: "GeistLocal", sans-serif;
        overflow: hidden;
      }}
      #root {{
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }}
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="vertex-ptero-tutorial"
      data-start="0"
      data-width="1920"
      data-height="1080"
      data-duration="{fmt(total_dur)}"
    >
      <!-- Track 0: Edited Screen Recording Scenes (with coordinate-locked privacy blurs & zooms) -->
{chr(10).join(host_scene_divs)}

      <!-- Track 1: Branded Intro, Step HUD / URL Callouts, Outro CTA -->
      <div
        id="host-intro-badge"
        data-composition-id="intro-badge"
        data-composition-src="compositions/intro-badge.html"
        data-track-kind="graphics"
        data-track-index="1"
        data-start="0"
        data-duration="7.0"
        data-width="1920"
        data-height="1080"
      ></div>
      <div
        id="host-overlays"
        data-composition-id="overlays"
        data-composition-src="compositions/overlays.html"
        data-track-kind="graphics"
        data-track-index="1"
        data-start="0"
        data-duration="{fmt(total_dur)}"
        data-width="1920"
        data-height="1080"
      ></div>
      <div
        id="host-outro-cta"
        data-composition-id="outro-cta"
        data-composition-src="compositions/outro-cta.html"
        data-track-kind="graphics"
        data-track-index="1"
        data-start="{fmt(t_outro_start)}"
        data-duration="{fmt(outro_dur)}"
        data-width="1920"
        data-height="1080"
      ></div>

      <!-- Track 2: Word-Synced Captions -->
      <div
        id="host-captions"
        data-composition-id="captions"
        data-composition-src="compositions/captions.html"
        data-track-kind="captions"
        data-track-index="2"
        data-start="0"
        data-duration="{fmt(total_dur)}"
        data-width="1920"
        data-height="1080"
      ></div>

      <!-- Track 3: ElevenLabs Voiceover -->
      <audio
        id="voiceover-audio"
        src="assets/voiceover.mp3"
        data-start="{fmt(VO_OFFSET)}"
        data-duration="{fmt(vo_dur)}"
        data-track-index="3"
      ></audio>{bgm_tag}
    </div>

    <script>
      const tl = gsap.timeline({{ paused: true }});
      tl.set("#root", {{}}, {fmt(total_dur)});
      window.__timelines["vertex-ptero-tutorial"] = tl;
    </script>
  </body>
</html>
"""
    (VP / "index.html").write_text(index_html, encoding="utf-8")
    print(f"Built HyperFrames project -> {VP / 'index.html'} (duration: {total_dur}s)")


if __name__ == "__main__":
    main()
