#!/usr/bin/env python3
"""Stabilize and filter privacy blurs down to ONLY the 3 required targets:
1. cf_email       — Cloudflare top-left personal Gmail (Mitkovilian80@gma...)
2. cf_origin_ip   — Cloudflare Tunnel Origin IP (51.162.178.213) & Private IP (10.0.0.48)
3. chrome_autofill — Chrome personal email autofill popup at Pterodactyl login (511-514s)

Applies deadband static-lock (0.00px jitter whenever camera is still) + Gaussian
trajectory smoothing across real zooms/pans so blurs glide smoothly like CapCut.
"""
import json
from pathlib import Path

import numpy as np

IN_JSON = Path(r"D:\Downloads\Vertex-Panel\transcript\blur_tracks.json")
OUT_JSON = Path(r"D:\Downloads\Vertex-Panel\transcript\blur_tracks_clean.json")


def stabilize_track(kfs: list[dict], min_score: float, valid_ranges: list[tuple[float, float]],
                    dx_s=0.0, dy_s=0.0, dw_s=0.0, dh_s=0.0,
                    static_tol_px=7.0, static_tol_scale=0.05, smooth_sigma=1.6):
    # 1. Filter valid ranges & minimum score
    filtered = []
    for k in kfs:
        t = k["t"]
        in_rng = any(a <= t <= b for a, b in valid_ranges)
        if k.get("off") or not in_rng or k.get("score", 0) < min_score or k.get("score", 0) > 1.02:
            filtered.append({"t": t, "off": True})
        else:
            s = k.get("s", 1.0)
            filtered.append({
                "t": t,
                "x": k["x"] + dx_s * s,
                "y": k["y"] + dy_s * s,
                "w": k["w"] + dw_s * s,
                "h": k["h"] + dh_s * s,
                "s": s,
                "score": k["score"],
            })

    # 2. Bridge single-frame dropouts (<= 0.45s gap inside a valid range)
    for i in range(1, len(filtered) - 1):
        if filtered[i].get("off") and not filtered[i - 1].get("off") and not filtered[i + 1].get("off"):
            if filtered[i + 1]["t"] - filtered[i - 1]["t"] <= 0.45:
                a, b = filtered[i - 1], filtered[i + 1]
                filtered[i] = {
                    "t": filtered[i]["t"],
                    "x": 0.5 * (a["x"] + b["x"]),
                    "y": 0.5 * (a["y"] + b["y"]),
                    "w": 0.5 * (a["w"] + b["w"]),
                    "h": 0.5 * (a["h"] + b["h"]),
                    "s": 0.5 * (a["s"] + b["s"]),
                    "score": 0.5 * (a["score"] + b["score"]),
                }

    # 3. Split into contiguous ON runs, apply static deadband lock + Gaussian smoothing
    out = []
    i = 0
    n = len(filtered)
    while i < n:
        if filtered[i].get("off"):
            out.append({"t": filtered[i]["t"], "off": True})
            i += 1
            continue
        j = i
        while j < n and not filtered[j].get("off") and (j == i or filtered[j]["t"] - filtered[j - 1]["t"] <= 0.45):
            j += 1
        run = filtered[i:j]

        # Drop isolated 1-frame blips
        if len(run) < 2:
            for item in run:
                out.append({"t": item["t"], "off": True})
            i = j
            continue

        xs = np.array([r["x"] for r in run], dtype=np.float64)
        ys = np.array([r["y"] for r in run], dtype=np.float64)
        ws = np.array([r["w"] for r in run], dtype=np.float64)
        hs = np.array([r["h"] for r in run], dtype=np.float64)
        ss = np.array([r["s"] for r in run], dtype=np.float64)

        # Gaussian smooth trajectory first to kill discrete integer quantization noise
        if len(run) >= 3:
            rad = min(4, len(run) // 2)
            kx = np.arange(-rad, rad + 1, dtype=np.float64)
            kern = np.exp(-0.5 * (kx / smooth_sigma) ** 2)
            kern /= kern.sum()
            def gs(arr):
                return np.convolve(np.pad(arr, rad, mode="edge"), kern, mode="valid")
            xs, ys, ws, hs, ss = gs(xs), gs(ys), gs(ws), gs(hs), gs(ss)

        # Deadband static-lock: group sub-runs where x,y stay within static_tol_px
        # and scale within static_tol_scale, locking them to exact cluster median (0.00px jitter!)
        a_idx = 0
        while a_idx < len(run):
            b_idx = a_idx + 1
            while b_idx < len(run):
                sub_x = xs[a_idx:b_idx + 1]
                sub_y = ys[a_idx:b_idx + 1]
                sub_s = ss[a_idx:b_idx + 1]
                if (sub_x.max() - sub_x.min() <= static_tol_px
                        and sub_y.max() - sub_y.min() <= static_tol_px
                        and sub_s.max() - sub_s.min() <= static_tol_scale):
                    b_idx += 1
                else:
                    break
            if b_idx - a_idx >= 3:
                xs[a_idx:b_idx] = float(np.median(xs[a_idx:b_idx]))
                ys[a_idx:b_idx] = float(np.median(ys[a_idx:b_idx]))
                ws[a_idx:b_idx] = float(np.median(ws[a_idx:b_idx]))
                hs[a_idx:b_idx] = float(np.median(hs[a_idx:b_idx]))
                ss[a_idx:b_idx] = float(np.median(ss[a_idx:b_idx]))
                a_idx = b_idx
            else:
                a_idx += 1

        for k_idx, r in enumerate(run):
            out.append({
                "t": round(r["t"], 3),
                "x": round(float(xs[k_idx]), 1),
                "y": round(float(ys[k_idx]), 1),
                "w": round(float(ws[k_idx]), 1),
                "h": round(float(hs[k_idx]), 1),
                "s": round(float(ss[k_idx]), 2),
            })
        i = j

    # Compress redundant OFF entries (keep boundary OFF entries only)
    compact = []
    for idx, item in enumerate(out):
        if item.get("off"):
            prev_on = idx > 0 and not out[idx - 1].get("off")
            next_on = idx + 1 < len(out) and not out[idx + 1].get("off")
            if prev_on or next_on:
                compact.append(item)
        else:
            compact.append(item)
    return compact


def main():
    raw = json.loads(IN_JSON.read_text(encoding="utf-8"))

    # 1. Cloudflare top-left personal Gmail (Mitkovilian80@gma...)
    #    Locked tightly over text only (keeps Cloudflare orange logo clean!)
    cf_email = stabilize_track(
        raw["cf_email"],
        min_score=0.72,
        valid_ranges=[(163.5, 231.0), (263.0, 330.8), (423.0, 483.8)],
        dx_s=0.0, dy_s=-1.0, dw_s=6.0, dh_s=4.0,
        static_tol_px=8.0, static_tol_scale=0.06, smooth_sigma=1.8,
    )

    # 2. Cloudflare Tunnel Overview -> Origin IP (51.162.178.213) + Private IP (10.0.0.48)
    #    Hand-verified pixel bounding boxes through the fast mouse zoom-in (436.0 -> 437.5)
    #    with zero Gaussian lag and generous padding covering both columns until modal covers row.
    cf_origin_ip = [
        {"t": 432.3, "off": True},
        {"t": 432.4, "x": 768.0, "y": 365.0, "w": 244.0, "h": 66.0, "s": 1.0},
        {"t": 436.0, "x": 768.0, "y": 365.0, "w": 244.0, "h": 66.0, "s": 1.0},
        {"t": 436.2, "x": 768.0, "y": 346.0, "w": 266.0, "h": 72.0, "s": 1.06},
        {"t": 436.3, "x": 776.0, "y": 332.0, "w": 276.0, "h": 74.0, "s": 1.12},
        {"t": 436.4, "x": 792.0, "y": 310.0, "w": 296.0, "h": 78.0, "s": 1.22},
        {"t": 436.6, "x": 832.0, "y": 264.0, "w": 324.0, "h": 84.0, "s": 1.35},
        {"t": 436.8, "x": 854.0, "y": 240.0, "w": 344.0, "h": 86.0, "s": 1.43},
        {"t": 437.0, "x": 862.0, "y": 226.0, "w": 352.0, "h": 88.0, "s": 1.47},
        {"t": 437.2, "x": 868.0, "y": 222.0, "w": 360.0, "h": 88.0, "s": 1.50},
        {"t": 437.55, "x": 868.0, "y": 222.0, "w": 360.0, "h": 88.0, "s": 1.50},
        {"t": 437.65, "off": True},
    ]

    # 3. Chrome personal email autofill dropdown at Pterodactyl login (510.8s - 514.6s)
    #    Verified on full-res gridded frame grid_autofill_5128.jpg:
    #    Dropdown sits cleanly at x=1004..1242, y=306..422 (camera is completely still!)
    chrome_autofill = [
        {"t": 510.6, "off": True},
        {"t": 510.8, "x": 1002.0, "y": 304.0, "w": 244.0, "h": 120.0, "s": 1.0},
        {"t": 513.8, "x": 1002.0, "y": 304.0, "w": 244.0, "h": 120.0, "s": 1.0},
        {"t": 513.95, "off": True},
    ]

    clean = {
        "cf_email": cf_email,
        "cf_origin_ip": cf_origin_ip,
        "chrome_autofill": chrome_autofill,
    }
    OUT_JSON.write_text(json.dumps(clean, indent=2), encoding="utf-8")

    for k, v in clean.items():
        on_pts = [x for x in v if not x.get("off")]
        uniq_xy = len(set((x["x"], x["y"]) for x in on_pts))
        print(f"  {k:16s}: {len(on_pts):3d} active keyframes ({uniq_xy} unique positions after static-lock)")
    print(f"Saved stabilized 3-target blur tracks -> {OUT_JSON}")


if __name__ == "__main__":
    main()
