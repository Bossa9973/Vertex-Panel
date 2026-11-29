#!/usr/bin/env python3
"""Render ./cut.mp4 from transcript/cuts.json using a single ffmpeg trim/atrim/concat filtergraph.

Matches raw clip frame rate, size, and orientation. Snaps every cut point to whole frames.
Uses -fps_mode passthrough (never -r), then ffprobes the output to verify frame count and duration.
"""
import argparse
import json
import os
import subprocess
import sys
from fractions import Fraction
from pathlib import Path

os.environ["PYTHONUTF8"] = "1"
os.environ["HF_HUB_DISABLE_SYMLINKS"] = "1"


def find_raw_clip(raw_dir: Path) -> Path:
    exts = {".mp4", ".mov", ".mkv", ".webm", ".m4v", ".avi"}
    clips = sorted(
        [p for p in raw_dir.iterdir() if p.is_file() and p.suffix.lower() in exts]
    )
    if not clips:
        raise FileNotFoundError(f"No video files found in {raw_dir}")
    return clips[0]


def ffprobe_json(path: Path) -> dict:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v", "error",
            "-show_format",
            "-show_streams",
            "-count_packets",
            "-of", "json",
            str(path),
        ],
        text=True,
    )
    return json.loads(out)


def parse_fps(stream: dict) -> Fraction:
    rate = stream.get("avg_frame_rate") or stream.get("r_frame_rate")
    if not rate or rate == "0/0":
        rate = stream.get("r_frame_rate", "30/1")
    return Fraction(rate)


def snap_frame(sec: float, fps: Fraction) -> int:
    return max(0, round(sec * float(fps)))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("clip", nargs="?", help="Path to raw clip (default: first clip in raw/)")
    parser.add_argument("--cuts", default="transcript/cuts.json", help="Path to cuts.json")
    parser.add_argument("--out", default="cut.mp4", help="Output MP4 path")
    args = parser.parse_args()

    root = Path.cwd()
    raw_path = Path(args.clip).resolve() if args.clip else find_raw_clip(root / "raw").resolve()
    cuts_path = (root / args.cuts).resolve()
    out_path = (root / args.out).resolve()

    info = ffprobe_json(raw_path)
    vstream = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    astream = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    if not vstream:
        raise RuntimeError(f"No video stream in {raw_path}")

    fps = parse_fps(vstream)
    fps_float = float(fps)
    raw_duration = float(info["format"]["duration"])
    total_raw_frames = int(round(raw_duration * fps_float))
    width = int(vstream["width"])
    height = int(vstream["height"])
    rotation = 0
    for sd in vstream.get("side_data_list", []):
        if "rotation" in sd:
            rotation = int(sd["rotation"])
    if "tags" in vstream and "rotate" in vstream["tags"]:
        rotation = int(vstream["tags"]["rotate"])

    print(
        f"Raw: {raw_path.name} | {width}x{height} (rotation={rotation}) | "
        f"fps={fps} ({fps_float:.3f}) | duration={raw_duration:.3f}s | audio={'yes' if astream else 'no'}"
    )

    cuts_data = json.loads(cuts_path.read_text(encoding="utf-8"))
    raw_segments = cuts_data.get("segments", [])
    if not raw_segments:
        raise ValueError("cuts.json has no segments")

    snapped = []
    prev_end_f = 0
    for idx, seg in enumerate(raw_segments):
        sf = snap_frame(float(seg["start"]), fps)
        ef = snap_frame(float(seg["end"]), fps)
        if sf < prev_end_f:
            sf = prev_end_f
        if ef > total_raw_frames:
            ef = total_raw_frames
        if ef <= sf:
            raise ValueError(f"Segment {idx} collapses after frame snapping: {seg}")
        prev_end_f = ef
        snapped.append((sf, ef, seg.get("text", "")))

    filter_parts = []
    concat_inputs = []
    expected_frames = 0
    for i, (sf, ef, _) in enumerate(snapped):
        start_s = sf / fps_float
        end_s = ef / fps_float
        expected_frames += ef - sf
        filter_parts.append(f"[0:v]trim=start_frame={sf}:end_frame={ef},setpts=PTS-STARTPTS[v{i}]")
        if astream:
            filter_parts.append(
                f"[0:a]atrim=start={start_s:.6f}:end={end_s:.6f},asetpts=PTS-STARTPTS[a{i}]"
            )
            concat_inputs.append(f"[v{i}][a{i}]")
        else:
            concat_inputs.append(f"[v{i}]")

    n = len(snapped)
    if astream:
        filter_parts.append(f"{''.join(concat_inputs)}concat=n={n}:v=1:a=1[vout][aout]")
    else:
        filter_parts.append(f"{''.join(concat_inputs)}concat=n={n}:v=1:a=0[vout]")

    fg_path = root / "transcript" / "filtergraph.txt"
    fg_path.parent.mkdir(parents=True, exist_ok=True)
    fg_path.write_text(";\n".join(filter_parts) + "\n", encoding="utf-8")

    cmd = [
        "ffmpeg", "-y",
        "-i", str(raw_path),
        "-filter_complex_script", str(fg_path),
        "-map", "[vout]",
    ]
    if astream:
        cmd += ["-map", "[aout]"]
    cmd += [
        "-fps_mode", "passthrough",
        "-c:v", "libx264",
        "-crf", "18",
        "-preset", "medium",
        "-pix_fmt", "yuv420p",
    ]
    if astream:
        cmd += ["-c:a", "aac", "-b:a", "192k"]
    cmd += ["-movflags", "+faststart", str(out_path)]

    print(f"Rendering {n} segments ({expected_frames} frames, {expected_frames / fps_float:.3f}s) -> {out_path.name}...")
    subprocess.run(cmd, check=True)

    # Verify output with ffprobe
    out_info = ffprobe_json(out_path)
    out_v = next(s for s in out_info["streams"] if s["codec_type"] == "video")
    out_frames = int(out_v.get("nb_read_packets") or out_v.get("nb_frames") or 0)
    out_dur = float(out_info["format"]["duration"])
    expected_dur = expected_frames / fps_float

    print("\n=== VERIFICATION ===")
    print(f"Segments kept : {n}")
    for i, (sf, ef, txt) in enumerate(snapped, 1):
        print(f"  {i:02d}. frames {sf}-{ef} ({ef - sf} f / {(ef - sf) / fps_float:.3f}s)  {txt[:60]}")
    print(f"Expected total: {expected_frames} frames ({expected_dur:.3f}s)")
    print(f"Actual output : {out_frames} frames ({out_dur:.3f}s) | {out_v['width']}x{out_v['height']} | fps={parse_fps(out_v)}")
    frame_diff = out_frames - expected_frames
    dur_diff = abs(out_dur - expected_dur)
    print(f"Delta         : {frame_diff:+d} frames, {dur_diff:.3f}s")
    if abs(frame_diff) > 2:
        print("WARNING: frame count drift exceeds 2 frames!", file=sys.stderr)
        sys.exit(2)


if __name__ == "__main__":
    main()
