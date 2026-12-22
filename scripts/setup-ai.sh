#!/usr/bin/env bash
# ChronoMyst AI Studio - download the local AI speech models and install the Python stack.
# Usage: bash scripts/setup-ai.sh [--skip-models] [--skip-venv]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
SKIP_MODELS=0
SKIP_VENV=0
for arg in "$@"; do
  case "$arg" in
    --skip-models) SKIP_MODELS=1 ;;
    --skip-venv) SKIP_VENV=1 ;;
    *) echo "Unknown option: $arg" >&2; exit 2 ;;
  esac
done

echo
echo "== ChronoMyst local AI setup =="
echo "Project folder: $ROOT"

if [ "$SKIP_VENV" -eq 0 ]; then
  if [ ! -x ".venv/bin/python" ]; then
    PY="${PYTHON_BIN:-python3}"
    if ! command -v "$PY" >/dev/null 2>&1; then
      echo "Python 3.10+ was not found. Install python3 and python3-venv, then run this script again." >&2
      exit 1
    fi
    echo "Creating Python virtual environment in .venv ..."
    "$PY" -m venv .venv
  fi
  echo "Installing Python packages (Kokoro TTS + faster-whisper) ..."
  .venv/bin/python -m pip install --upgrade pip
  .venv/bin/python -m pip install -r tools/requirements.txt
  .venv/bin/python -c "import kokoro_onnx, faster_whisper, soundfile; print('Python stack OK')"
fi

fetch_model() {
  local name="$1" url="$2" dest="tools/models/$1"
  if [ -f "$dest" ] && [ "$(wc -c < "$dest")" -gt 5000000 ]; then
    echo "$name already downloaded - skipping."
    return 0
  fi
  echo "Downloading $name ..."
  mkdir -p tools/models
  if command -v curl >/dev/null 2>&1; then
    curl -L --fail --retry 3 --retry-delay 2 -o "$dest.part" "$url" && mv "$dest.part" "$dest"
  elif command -v wget >/dev/null 2>&1; then
    wget -O "$dest.part" "$url" && mv "$dest.part" "$dest"
  else
    echo "curl or wget is required to download $name from $url" >&2
    return 1
  fi
}

if [ "$SKIP_MODELS" -eq 0 ]; then
  fetch_model "kokoro-v1.0.onnx" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"
  fetch_model "voices-v1.0.bin" "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"
  echo "Kokoro models are ready in tools/models."
fi

echo
echo "Local AI setup complete."
echo "Whisper downloads its small model on first use (about 75 MB for 'tiny')."
echo "Next: run bash start-chronomyst.sh (or 'npm run dev' plus bash start-kokoro.sh)."
