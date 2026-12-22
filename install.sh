#!/usr/bin/env bash
# ChronoMyst AI Studio - Linux / macOS installer.
# Usage: bash install.sh
# Installs Node dependencies, the Remotion Chrome Headless Shell, the Python
# speech stack (.venv) and the free Kokoro TTS model files.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

echo
echo "  ChronoMyst AI Studio - installer"
echo "  History has secrets. We uncover them."
echo

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js 20+ and npm are required. Install them from https://nodejs.org and run this script again." >&2
  exit 1
fi
NODE_MAJOR="$(node -p 'Number(process.versions.node.split(".")[0])')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Node.js 20 or newer is required. Found $(node --version)." >&2
  exit 1
fi
echo "Node.js $(node --version), npm $(npm --version)"

echo
echo "[1/4] Installing Node dependencies (npm ci) ..."
npm ci

echo
echo "[2/4] Downloading the Remotion browser for MP4 rendering ..."
npm run browser:ensure

echo
echo "[3/4] Installing the local speech stack (.venv: Kokoro TTS + faster-whisper) ..."
bash scripts/setup-ai.sh

echo
echo "[4/4] Checking FFmpeg ..."
if [ -x node_modules/ffmpeg-static/ffmpeg ]; then
  echo "FFmpeg (ffmpeg-static) is ready."
else
  echo "WARNING: node_modules/ffmpeg-static/ffmpeg was not found. Rendering needs it; try 'npm ci' again." >&2
fi

chmod +x start-chronomyst.sh start-kokoro.sh scripts/setup-ai.sh 2>/dev/null || true

echo
echo "Installation complete."
echo
echo "To start the studio: bash start-chronomyst.sh"
echo "Then open http://localhost:3000 in your browser."
echo
echo "Optional local LLM (free): install Ollama from https://ollama.com, then run:"
echo "  ollama pull qwen2.5:7b"
echo "ChronoMyst detects Ollama automatically. Without it, the built-in research writer is used."
echo
echo "Linux note: MP4 rendering uses Chromium and needs system libraries such as libnss3,"
echo "libnspr4, libatk-bridge2.0-0, libgtk-3-0, libgbm1 and libasound2. See README.md > Troubleshooting."
