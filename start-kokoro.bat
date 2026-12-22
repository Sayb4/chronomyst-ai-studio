@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo The Python speech stack is not installed yet.
  echo Run install.bat first.
  pause
  exit /b 1
)
if not exist "tools\models\kokoro-v1.0.onnx" (
  echo The Kokoro model files are missing.
  echo Run: powershell -ExecutionPolicy Bypass -File scripts\setup-ai.ps1
  pause
  exit /b 1
)
echo Starting ChronoMyst Kokoro TTS on http://127.0.0.1:8880 ...
echo Keep this window open while you generate narration. Press Ctrl+C to stop.
".venv\Scripts\python.exe" tools\kokoro_server.py
pause
