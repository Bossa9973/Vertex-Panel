#!/usr/bin/env python3
"""Extract 16 kHz mono WAV and transcribe with WhisperX large-v3 + word-level alignment."""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

# Windows safety & D: drive caches (C: has 0 GB free)
os.environ["PYTHONUTF8"] = "1"
os.environ["HF_HUB_DISABLE_SYMLINKS"] = "1"
os.environ.setdefault("HF_HOME", r"D:\.cache\video-editor\hf")
os.environ.setdefault("TORCH_HOME", r"D:\.cache\video-editor\torch")
os.environ.setdefault("TEMP", r"D:\.cache\video-editor\tmp")
os.environ.setdefault("TMP", r"D:\.cache\video-editor\tmp")

for d in (os.environ["HF_HOME"], os.environ["TORCH_HOME"], os.environ["TEMP"]):
    Path(d).mkdir(parents=True, exist_ok=True)


def find_raw_clip(raw_dir: Path) -> Path:
    exts = {".mp4", ".mov", ".mkv", ".webm", ".m4v", ".avi"}
    clips = sorted(
        [p for p in raw_dir.iterdir() if p.is_file() and p.suffix.lower() in exts]
    )
    if not clips:
        raise FileNotFoundError(f"No video files found in {raw_dir}")
    if len(clips) > 1:
        print(f"Multiple clips in {raw_dir}, using first: {clips[0].name}", file=sys.stderr)
    return clips[0]


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def extract_wav(src: Path, wav_path: Path) -> None:
    wav_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y",
        "-i", str(src),
        "-vn",
        "-acodec", "pcm_s16le",
        "-ar", "16000",
        "-ac", "1",
        str(wav_path),
    ]
    subprocess.run(cmd, check=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("clip", nargs="?", help="Path to raw video (default: first clip in raw/)")
    parser.add_argument("--out", default="transcript/words.json", help="Output JSON path")
    parser.add_argument("--wav", default="transcript/audio.wav", help="Extracted 16 kHz mono WAV path")
    parser.add_argument("--model", default="large-v3", help="WhisperX model name (e.g. large-v3, small.en)")
    parser.add_argument("--compute-type", default=None, help="Override compute type (e.g. int8, float32, float16)")
    parser.add_argument("--language", default=None, help="Optional ISO language code (auto-detect if omitted)")
    parser.add_argument("--force", action="store_true", help="Re-transcribe even if words.json matches source")
    args = parser.parse_args()

    root = Path.cwd()
    raw_path = Path(args.clip) if args.clip else find_raw_clip(root / "raw")
    raw_path = raw_path.resolve()
    out_path = (root / args.out).resolve()
    wav_path = (root / args.wav).resolve()

    stat = raw_path.stat()
    sig = {"name": raw_path.name, "size": stat.st_size, "mtime": int(stat.st_mtime)}

    if out_path.exists() and not args.force:
        try:
            existing = json.loads(out_path.read_text(encoding="utf-8"))
            if existing.get("source") == sig:
                print(f"Already transcribed {raw_path.name} -> {out_path} (skipping).")
                return
        except Exception:
            pass

    print(f"Extracting 16 kHz mono WAV from {raw_path.name}...")
    extract_wav(raw_path, wav_path)

    import torch
    import whisperx

    device = "cuda" if torch.cuda.is_available() else "cpu"
    compute_type = args.compute_type or ("float16" if device == "cuda" else "int8")
    batch_size = 16 if device == "cuda" else 2

    def run_whisper(dev: str, ctype: str, bsize: int):
        print(f"Loading WhisperX {args.model} on {dev} ({ctype})...", flush=True)
        model = whisperx.load_model(args.model, dev, compute_type=ctype, language=args.language)
        audio = whisperx.load_audio(str(wav_path))
        print("Transcribing...", flush=True)
        result = model.transcribe(audio, batch_size=bsize)
        lang = result["language"]
        print(f"Detected language: {lang}. Aligning word timestamps...", flush=True)
        align_model, metadata = whisperx.load_align_model(language_code=lang, device=dev)
        aligned = whisperx.align(
            result["segments"],
            align_model,
            metadata,
            audio,
            dev,
            return_char_alignments=False,
        )
        return lang, aligned

    try:
        lang, aligned = run_whisper(device, compute_type, batch_size)
    except Exception as exc:
        if device == "cuda":
            print(f"CUDA failed ({exc}); falling back to CPU float32...", file=sys.stderr)
            lang, aligned = run_whisper("cpu", "float32", 1)
        elif compute_type != "float32":
            print(f"CPU {compute_type} failed ({exc}); falling back to CPU float32...", file=sys.stderr)
            lang, aligned = run_whisper("cpu", "float32", 1)
        else:
            raise

    words = []
    segments = []
    for seg in aligned.get("segments", []):
        seg_words = []
        for w in seg.get("words", []):
            entry = {
                "word": w.get("word", ""),
                "start": w.get("start"),
                "end": w.get("end"),
                "score": w.get("score"),
            }
            seg_words.append(entry)
            words.append(entry)
        segments.append(
            {
                "start": seg.get("start"),
                "end": seg.get("end"),
                "text": seg.get("text", "").strip(),
                "words": seg_words,
            }
        )

    payload = {
        "source": sig,
        "duration": probe_duration(raw_path),
        "language": lang,
        "word_count": len(words),
        "segments": segments,
        "words": words,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Saved {len(words)} words across {len(segments)} segments -> {out_path}")


if __name__ == "__main__":
    main()
