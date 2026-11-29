#!/usr/bin/env python3
"""Transcribe vo_final_p1.mp3 and vo_final_p2.mp3 with faster-whisper (base.en int8)
to capture exact spoken word & sentence timestamps for beat-accurate slicing."""
import json
import os
from pathlib import Path

os.environ["PYTHONUTF8"] = "1"
os.environ["HF_HUB_DISABLE_SYMLINKS"] = "1"
os.environ["HF_HOME"] = r"D:\.cache\video-editor\hf"
os.environ["TORCH_HOME"] = r"D:\.cache\video-editor\torch"
os.environ["TEMP"] = r"D:\.cache\video-editor\tmp"
os.environ["TMP"] = r"D:\.cache\video-editor\tmp"

from faster_whisper import WhisperModel

ROOT = Path(r"D:\Downloads\Vertex-Panel")

def transcribe_one(model, path: Path):
    segments, info = model.transcribe(
        str(path),
        language="en",
        beam_size=3,
        word_timestamps=True,
        vad_filter=False,
    )
    out_segs = []
    out_words = []
    for seg in segments:
        words = []
        for w in (seg.words or []):
            item = {
                "word": w.word.strip(),
                "start": round(float(w.start), 3),
                "end": round(float(w.end), 3),
            }
            words.append(item)
            out_words.append(item)
        out_segs.append({
            "id": seg.id,
            "start": round(float(seg.start), 3),
            "end": round(float(seg.end), 3),
            "text": seg.text.strip(),
            "words": words,
        })
        print(f"  [{seg.start:6.2f} -> {seg.end:6.2f}] {seg.text.strip()}", flush=True)
    return {"duration": round(float(info.duration), 3), "segments": out_segs, "words": out_words}

def main():
    print("Loading faster-whisper base.en (int8 CPU)...", flush=True)
    model = WhisperModel("base.en", device="cpu", compute_type="int8", cpu_threads=4)
    print("\n=== PART 1 ===", flush=True)
    p1 = transcribe_one(model, ROOT / "raw" / "vo_final_p1.mp3")
    print("\n=== PART 2 ===", flush=True)
    p2 = transcribe_one(model, ROOT / "raw" / "vo_final_p2.mp3")

    out = ROOT / "transcript" / "vo_final_asr.json"
    out.write_text(json.dumps({"part1": p1, "part2": p2}, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nSaved ASR -> {out} (p1={len(p1['words'])}w/{p1['duration']}s, p2={len(p2['words'])}w/{p2['duration']}s)", flush=True)

if __name__ == "__main__":
    main()
