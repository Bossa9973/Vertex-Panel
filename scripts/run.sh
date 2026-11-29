#!/usr/bin/env bash
set -euo pipefail

export PYTHONUTF8=1
export HF_HUB_DISABLE_SYMLINKS=1
export UV_PYTHON_INSTALL_DIR="D:/.cache/video-editor/uv-python"
export UV_CACHE_DIR="D:/.cache/video-editor/uv-cache"
export HF_HOME="D:/.cache/video-editor/hf"
export TORCH_HOME="D:/.cache/video-editor/torch"
export TEMP="D:/.cache/video-editor/tmp"
export TMP="D:/.cache/video-editor/tmp"

VENV_PY="D:/.cache/video-editor/whisperx-venv/Scripts/python.exe"

case "${1:-}" in
  transcribe)
    shift
    "$VENV_PY" scripts/transcribe.py "$@"
    ;;
  render)
    shift
    "$VENV_PY" scripts/render_cut.py "$@"
    ;;
  *)
    echo "Usage: scripts/run.sh {transcribe|render} [args...]" >&2
    exit 1
    ;;
esac
