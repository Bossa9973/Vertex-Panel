# AI Video Editor Setup Notes

## Machine & Environment (Windows)
- **Drive space:** `C:` has 0 GB free; `D:` has ~73 GB free. Keep all Python installs, uv caches, WhisperX venv, and model downloads on `D:\.cache\video-editor\`:
  - `UV_PYTHON_INSTALL_DIR=D:\.cache\video-editor\uv-python`
  - `UV_CACHE_DIR=D:\.cache\video-editor\uv-cache`
  - `HF_HOME=D:\.cache\video-editor\hf`
  - `TORCH_HOME=D:\.cache\video-editor\torch`
  - `TMP` / `TEMP=D:\.cache\video-editor\tmp`
  - WhisperX venv: `D:\.cache\video-editor\whisperx-venv` (`Scripts\python.exe`)
- **Shell:** Use Git Bash at `C:\Program Files\Git\bin\bash.exe` (never WSL — `bash` on default PATH points to `C:\WINDOWS\system32\bash.exe`).
- **Tool paths:**
  - `ffmpeg`: `C:\Users\User\AppData\Local\Microsoft\WinGet\Links\ffmpeg.exe` (v9.0.2)
  - `ffprobe`: `C:\Users\User\AppData\Local\Microsoft\WinGet\Links\ffprobe.exe` (v9.0.2)
  - `uv`: `C:\Users\User\.local\bin\uv.exe` (v0.12.5, not on default PATH)
  - `git`: `C:\Program Files\Git\cmd\git.exe` (v2.51.2)
  - `node`: `C:\Program Files\nodejs\node.exe` (v24.14.0)
- **GPU:** AMD Radeon RX 6600 (no NVIDIA GPU → run WhisperX on CPU `int8`).
- **Required Windows env vars in every script:** `PYTHONUTF8=1` and `HF_HUB_DISABLE_SYMLINKS=1`.
- **Write permissions:** Confirmed writable in `d:\Downloads\Vertex-Panel` (Controlled Folder Access not blocking).

## Folder Layout
- `raw/` — raw talking-head clip(s)
- `transcript/` — `words.json`, `cuts.json`, extracted WAV
- `scripts/` — transcription and editing scripts
- `vendor/` — cloned connectors (e.g. `vendor/premiere-mcp`)

## Finish App
- **Final Phase Lite** (running locally at `http://127.0.0.1:4848/` on `D:\Downloads\Vertex-Panel`).
- No NLE connector needed. Render `./cut.mp4` (H.264/AAC, `-fps_mode passthrough`) — Final Phase Lite automatically detects and displays `.mp4` renders in the project folder.
