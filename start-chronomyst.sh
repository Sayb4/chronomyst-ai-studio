#!/usr/bin/env bash
# Starts the ChronoMyst AI Studio dev server (API on 8787 + web app on 3000).
# Starts the local Kokoro TTS server too when it is installed. Press Ctrl+C to stop.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if [ ! -d "node_modules" ]; then
  echo "Dependencies are not installed yet. Run: bash install.sh" >&2
  exit 1
fi

mkdir -p data/logs
KOKORO_PID=""
if [ -x ".venv/bin/python" ] && [ -f "tools/models/kokoro-v1.0.onnx" ]; then
  if ! curl -fsS --max-time 2 http://127.0.0.1:8880/health >/dev/null 2>&1; then
    .venv/bin/python tools/kokoro_server.py > data/logs/kokoro.log 2>&1 &
    KOKORO_PID=$!
    echo "Kokoro TTS started (pid $KOKORO_PID, log: data/logs/kokoro.log)"
  else
    echo "Kokoro TTS is already running on http://127.0.0.1:8880"
  fi
else
  echo "Note: Kokoro TTS is not installed. Narration generation needs install.sh / scripts/setup-ai.sh."
fi

cleanup() {
  if [ -n "$KOKORO_PID" ]; then
    kill "$KOKORO_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

(
  sleep 5
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open http://localhost:3000 >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open http://localhost:3000 >/dev/null 2>&1 || true
  fi
) &

echo "Starting ChronoMyst AI Studio..."
echo "Studio: http://localhost:3000   API: http://127.0.0.1:8787"
npm run dev
