#!/usr/bin/env bash
# Starts the local Kokoro TTS server (http://127.0.0.1:8880).
# Keep this terminal open while generating narration. Press Ctrl+C to stop.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if [ ! -x ".venv/bin/python" ]; then
  echo "The Python speech stack is not installed yet. Run: bash install.sh" >&2
  exit 1
fi
if [ ! -f "tools/models/kokoro-v1.0.onnx" ]; then
  echo "The Kokoro model files are missing. Run: bash scripts/setup-ai.sh" >&2
  exit 1
fi

echo "Starting ChronoMyst Kokoro TTS on http://127.0.0.1:8880 ..."
exec .venv/bin/python tools/kokoro_server.py
