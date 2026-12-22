@echo off
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"
if errorlevel 1 (
  echo.
  echo Installation failed. Read the messages above, fix the problem, then run install.bat again.
  pause
  exit /b 1
)
echo.
pause
