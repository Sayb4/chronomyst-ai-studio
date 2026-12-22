@echo off
setlocal
cd /d "%~dp0"
if not exist "node_modules" (
  echo Dependencies are not installed yet.
  echo Run install.bat first.
  pause
  exit /b 1
)

rem Start the local Kokoro TTS server in its own window when it is installed.
if exist ".venv\Scripts\python.exe" if exist "tools\models\kokoro-v1.0.onnx" (
  start "ChronoMyst Kokoro TTS" cmd /k ".venv\Scripts\python.exe tools\kokoro_server.py"
) else (
  echo Note: Kokoro TTS is not installed. You can still write scripts and edit scenes,
  echo but narration generation needs install.bat and scripts\setup-ai.ps1.
)

rem Open the studio in the default browser after the dev server has started.
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 6; Start-Process 'http://localhost:3000'"

echo Starting ChronoMyst AI Studio...
echo Studio: http://localhost:3000   API: http://127.0.0.1:8787
echo Press Ctrl+C to stop the studio (close the Kokoro window separately).
call npm run dev
pause
