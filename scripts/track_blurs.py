#!/usr/bin/env python3
"""Multi-scale NCC motion tracker for CapCut-style tracked privacy blurs.

Tracks each sensitive UI anchor across camera zooms, pans, and scrolling in
D:\\Downloads\\pterodactylfinal.mp4, outputting frame-accurate keyframes
[sourceTime, x, y, w, h] in 1920x1080 pixels plus visual QC frames.
"""
import json
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.signal import fftconvolve

VIDEO = Path(r"D:\Downloads\pterodactylfinal.mp4")
WORK = Path(r"D:\.cache\video-editor\track_tmp")
OUT_JSON = Path(r"D:\Downloads\Vertex-Panel\transcript\blur_tracks.json")
QC_DIR = Path(r"D:\Downloads\Vertex-Panel\transcript\final_frames\blur_qc")

WORK.mkdir(parents=True, exist_ok=True)
QC_DIR.mkdir(parents=True, exist_ok=True)

DS = 2  # downsample factor (1920x1080 -> 960x540 for fast exact NCC)


def extract_window(name: str, start: float, end: float, fps: float) -> list[tuple[float, Path]]:
    wdir = WORK / name
    if wdir.exists():
        for f in wdir.glob("*.jpg"):
            f.unlink()
    wdir.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-ss", f"{start:.3f}", "-to", f"{end:.3f}",
            "-i", str(VIDEO),
            "-vf", f"fps={fps},scale={1920//DS}:{1080//DS}",
            "-q:v", "3",
            str(wdir / "f_%05d.jpg"),
        ],
        check=True,
    )
    files = sorted(wdir.glob("f_*.jpg"))
    return [(round(start + i / fps, 3), p) for i, p in enumerate(files)]


def load_gray(path: Path) -> np.ndarray:
    im = Image.open(path).convert("L")
    return np.asarray(im, dtype=np.float32) / 255.0


def load_seed_patch(seed_t: float, box: tuple[int, int, int, int]) -> np.ndarray:
    """Extract 1920x1080 seed frame and crop anchor box (x, y, w, h)."""
    p = WORK / f"seed_{int(seed_t*10)}.jpg"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", f"{seed_t:.3f}", "-i", str(VIDEO),
         "-frames:v", "1", "-q:v", "2", str(p)],
        check=True,
    )
    im = Image.open(p).convert("L")
    x, y, w, h = box
    crop = im.crop((x, y, x + w, y + h))
    return np.asarray(crop, dtype=np.float32) / 255.0


def ncc_match(img: np.ndarray, tpl: np.ndarray) -> tuple[float, int, int]:
    """Fast exact zero-mean Normalized Cross-Correlation via FFT."""
    th, tw = tpl.shape
    ih, iw = img.shape
    if th >= ih or tw >= iw or th < 6 or tw < 6:
        return -1.0, 0, 0

    t_mean = tpl.mean()
    t_zero = tpl - t_mean
    t_norm = float(np.sqrt(np.sum(t_zero * t_zero)))
    if t_norm < 1e-5:
        return -1.0, 0, 0

    # Cross-correlation using flipped template
    corr = fftconvolve(img, t_zero[::-1, ::-1], mode="valid")
    ones = np.ones((th, tw), dtype=np.float32)
    win_sum = fftconvolve(img, ones, mode="valid")
    win_sq = fftconvolve(img * img, ones, mode="valid")
    n = float(th * tw)
    win_var = np.maximum(win_sq - (win_sum * win_sum) / n, 1e-6)
    ncc = corr / (t_norm * np.sqrt(win_var))

    idx = int(np.argmax(ncc))
    y, x = divmod(idx, ncc.shape[1])
    return float(ncc[y, x]), int(x), int(y)


def resize_tpl(tpl_full: np.ndarray, scale: float) -> np.ndarray:
    h, w = tpl_full.shape
    nw = max(8, int(round(w * scale / DS)))
    nh = max(8, int(round(h * scale / DS)))
    im = Image.fromarray(np.clip(tpl_full * 255.0, 0, 255).astype(np.uint8))
    im = im.resize((nw, nh), Image.Resampling.BILINEAR)
    return np.asarray(im, dtype=np.float32) / 255.0


def track_target(
    target_id: str,
    seed_t: float,
    anchor_box: tuple[int, int, int, int],
    blur_rel: tuple[int, int, int, int],  # (dx, dy, bw, bh) relative to anchor_box at 1.0x
    windows: list[tuple[str, float, float, float]],  # (win_name, start, end, fps)
    scales_coarse: list[float],
    min_score: float = 0.62,
    pad: int = 8,
):
    print(f"\n=== Tracking {target_id} (seed={seed_t}s) ===", flush=True)
    tpl_full = load_seed_patch(seed_t, anchor_box)
    ax0, ay0, aw0, ah0 = anchor_box
    dx, dy, bw0, bh0 = blur_rel

    # Pre-cache coarse templates
    tpl_cache = {s: resize_tpl(tpl_full, s) for s in scales_coarse}

    keyframes = []
    qc_samples = []

    for wname, ws, we, fps in windows:
        frames = extract_window(f"{target_id}_{wname}", ws, we, fps)
        prev_scale = None
        hits = 0
        for fi, (t, fpath) in enumerate(frames):
            img = load_gray(fpath)
            # Search coarse scales (or focused neighborhood if locked on previous frame)
            if prev_scale is not None:
                cand = sorted(set([
                    round(max(0.85, min(2.4, prev_scale + d)), 2)
                    for d in (-0.12, -0.06, -0.03, 0.0, 0.03, 0.06, 0.12)
                ]))
            else:
                cand = scales_coarse

            best_score, best_x, best_y, best_s = -1.0, 0, 0, 1.0
            for s in cand:
                tpl = tpl_cache.get(s)
                if tpl is None:
                    tpl = resize_tpl(tpl_full, s)
                    tpl_cache[s] = tpl
                sc, mx, my = ncc_match(img, tpl)
                if sc > best_score:
                    best_score, best_x, best_y, best_s = sc, mx, my, s

            # If local search lost lock, retry full coarse scale sweep once
            if best_score < min_score and prev_scale is not None:
                for s in scales_coarse:
                    tpl = tpl_cache[s]
                    sc, mx, my = ncc_match(img, tpl)
                    if sc > best_score:
                        best_score, best_x, best_y, best_s = sc, mx, my, s

            if best_score >= min_score:
                # Fine scale refine around best_s (+/- 0.02)
                for ds in (-0.02, 0.02):
                    s2 = round(best_s + ds, 2)
                    if s2 < 0.8 or s2 > 2.5:
                        continue
                    tpl = tpl_cache.get(s2)
                    if tpl is None:
                        tpl = resize_tpl(tpl_full, s2)
                        tpl_cache[s2] = tpl
                    sc, mx, my = ncc_match(img, tpl)
                    if sc > best_score:
                        best_score, best_x, best_y, best_s = sc, mx, my, s2

                prev_scale = best_s
                hits += 1
                # Map anchor (best_x*DS, best_y*DS) + scaled blur_rel back to 1920x1080
                bx = best_x * DS + dx * best_s - pad
                by = best_y * DS + dy * best_s - pad
                bw = bw0 * best_s + pad * 2
                bh = bh0 * best_s + pad * 2
                keyframes.append({
                    "t": t,
                    "x": round(bx, 1),
                    "y": round(by, 1),
                    "w": round(bw, 1),
                    "h": round(bh, 1),
                    "s": round(best_s, 2),
                    "score": round(best_score, 3),
                })
                # Save representative QC frames (start, peak zoom, mid, end)
                if fi in (1, len(frames) // 3, len(frames) // 2, (2 * len(frames)) // 3, len(frames) - 2):
                    qc_samples.append((t, fpath, (bx, by, bw, bh), best_s, best_score))
            else:
                prev_scale = None
                keyframes.append({"t": t, "off": True, "score": round(best_score, 3)})

        print(f"  window {wname} [{ws}..{we}s]: {hits}/{len(frames)} frames locked", flush=True)

    # Render QC montage for visual verification
    if qc_samples:
        tiles = []
        for t, fpath, (bx, by, bw, bh), sc_val, score in qc_samples[:6]:
            im = Image.open(fpath).convert("RGB")
            dr = ImageDraw.Draw(im)
            dr.rectangle(
                [bx / DS, by / DS, (bx + bw) / DS, (by + bh) / DS],
                outline=(0, 255, 120), width=3
            )
            dr.rectangle([4, 4, 340, 32], fill=(0, 0, 0))
            dr.text((10, 10), f"{target_id} t={t:.1f}s scale={sc_val:.2f} ncc={score:.2f}", fill=(255, 255, 0))
            tiles.append(im)
        cols = min(3, len(tiles))
        rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * (1920 // DS), rows * (1080 // DS)), (10, 10, 10))
        for idx, tile in enumerate(tiles):
            r, c = divmod(idx, cols)
            sheet.paste(tile, (c * (1920 // DS), r * (1080 // DS)))
        sheet.save(QC_DIR / f"qc_{target_id}.jpg", quality=85)

    return keyframes


def main():
    coarse = [0.95, 1.0, 1.12, 1.25, 1.4, 1.55, 1.7, 1.85, 2.0, 2.15]
    tracks = {}

    # 1. Cloudflare top-left personal Gmail ("Mitkovilian80@gma...")
    # Seed 272s: Cloudflare orange icon + email text is at x=12..225, y=8..44
    tracks["cf_email"] = track_target(
        target_id="cf_email",
        seed_t=272.0,
        anchor_box=(10, 8, 220, 42),
        blur_rel=(58, 4, 165, 32),  # blur only the email text, keep Cloudflare logo visible!
        windows=[
            ("w1", 162.5, 231.0, 5.0),
            ("w2", 262.5, 331.5, 5.0),
            ("w3", 422.5, 483.0, 5.0),
        ],
        scales_coarse=coarse,
        min_score=0.65,
        pad=6,
    )

    # 2. Cloudflare Overview right-sidebar API Zone ID & Account ID
    # Seed 272s: API block heading + Zone ID + Account ID at x=1535..1855, y=575..735
    tracks["cf_api_ids"] = track_target(
        target_id="cf_api_ids",
        seed_t=272.0,
        anchor_box=(1535, 575, 320, 160),
        blur_rel=(5, 40, 295, 112),
        windows=[("w1", 266.0, 284.5, 5.0)],
        scales_coarse=coarse,
        min_score=0.60,
        pad=6,
    )

    # 3. Cloudflare Create Tunnel -> Tunnel ID box
    # Seed 309s: "Tunnel ID" heading + input box at x=790..1360, y=268..352
    tracks["cf_tunnel_id_create"] = track_target(
        target_id="cf_tunnel_id_create",
        seed_t=309.0,
        anchor_box=(790, 268, 570, 84),
        blur_rel=(12, 34, 420, 40),
        windows=[
            ("w1", 306.5, 331.5, 10.0),
            ("w2", 422.5, 427.6, 10.0),
        ],
        scales_coarse=coarse,
        min_score=0.60,
        pad=8,
    )

    # 4. Cloudflare Tunnel Overview -> Replica ID + Origin IP + Private IP row
    # Seed 434s: Replicas table header + row at x=290..1040, y=315..410
    # Anchor on "Replicas" header + "Replica ID ... Origin IP" row; blur both Replica ID and Origin IP!
    tracks["cf_origin_ip"] = track_target(
        target_id="cf_origin_ip",
        seed_t=434.0,
        anchor_box=(290, 315, 720, 95),
        blur_rel=(500, 48, 165, 36),  # Origin IP (51.162.178.213)
        windows=[("w1", 432.0, 438.6, 10.0)],
        scales_coarse=coarse,
        min_score=0.58,
        pad=10,
    )
    tracks["cf_replica_id"] = track_target(
        target_id="cf_replica_id",
        seed_t=434.0,
        anchor_box=(290, 315, 720, 95),
        blur_rel=(8, 48, 305, 36),  # Replica ID (70f2809f-...)
        windows=[("w1", 432.0, 438.6, 10.0)],
        scales_coarse=coarse,
        min_score=0.58,
        pad=10,
    )

    # 5. Cloudflare Tunnel Overview right sidebar -> Tunnel details -> Tunnel ID
    # Seed 434s: Tunnel details card at x=1640..1875, y=155..345
    tracks["cf_tunnel_id_sidebar"] = track_target(
        target_id="cf_tunnel_id_sidebar",
        seed_t=434.0,
        anchor_box=(1640, 155, 235, 190),
        blur_rel=(12, 108, 215, 48),
        windows=[("w1", 432.0, 438.6, 10.0)],
        scales_coarse=coarse,
        min_score=0.58,
        pad=8,
    )

    # 6. Cloudflare bottom-left browser URL hover preview (shows Account ID in URL at 283.5-290.8s)
    tracks["cf_hover_url"] = [
        {"t": 283.5, "x": 0.0, "y": 1046.0, "w": 560.0, "h": 34.0, "s": 1.0, "score": 1.0},
        {"t": 290.8, "x": 0.0, "y": 1046.0, "w": 560.0, "h": 34.0, "s": 1.0, "score": 1.0},
        {"t": 290.9, "off": True, "score": 0.0},
    ]

    OUT_JSON.write_text(json.dumps(tracks, indent=2), encoding="utf-8")
    print(f"\nSaved all motion-tracked blur keyframes -> {OUT_JSON}", flush=True)


if __name__ == "__main__":
    main()
