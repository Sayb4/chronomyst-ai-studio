# ChronoMyst AI Studio - Windows installer.
# Right-click install.bat and choose Run, or run:
#   powershell -ExecutionPolicy Bypass -File install.ps1
# What it does:
#   1. Checks Node.js 20+ and npm
#   2. Installs the exact Node dependencies from package-lock.json (npm ci)
#   3. Downloads the Remotion Chrome Headless Shell used for MP4 rendering
#   4. Creates .venv, installs Kokoro TTS + faster-whisper, downloads Kokoro models
# No paid APIs, subscriptions or accounts are needed.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host ""
Write-Host "  ChronoMyst AI Studio - installer" -ForegroundColor Yellow
Write-Host "  History has secrets. We uncover them." -ForegroundColor DarkYellow
Write-Host ""

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js was not found. Install Node.js 20 LTS or newer from https://nodejs.org and run install.bat again."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "npm was not found. Reinstall Node.js 20 LTS or newer from https://nodejs.org."
}
$nodeMajor = [int]((& node -p "process.versions.node.split('.')[0]"))
if ($nodeMajor -lt 20) {
  throw "Node.js 20 or newer is required. Found $(& node --version)."
}
Write-Host "Node.js $(& node --version), npm $(& npm --version)"

Write-Host ""
Write-Host "[1/4] Installing Node dependencies (npm ci) ..." -ForegroundColor Cyan
& npm ci
if ($LASTEXITCODE -ne 0) { throw "npm ci failed. Check the messages above (internet connection, disk space)." }

Write-Host ""
Write-Host "[2/4] Downloading the Remotion browser for MP4 rendering ..." -ForegroundColor Cyan
& npm run browser:ensure
if ($LASTEXITCODE -ne 0) { throw "Could not download the Remotion Chrome Headless Shell. Retry 'npm run browser:ensure'." }

Write-Host ""
Write-Host "[3/4] Installing the local speech stack (.venv: Kokoro TTS + faster-whisper) ..." -ForegroundColor Cyan
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "scripts\setup-ai.ps1")
if ($LASTEXITCODE -ne 0) { throw "The Python AI setup failed. Check the messages above, then run scripts\setup-ai.ps1 again." }

Write-Host ""
Write-Host "[4/4] Checking FFmpeg ..." -ForegroundColor Cyan
$ffmpeg = Join-Path $PSScriptRoot "node_modules\ffmpeg-static\ffmpeg.exe"
if (Test-Path $ffmpeg) {
  Write-Host "FFmpeg (ffmpeg-static) is ready."
} else {
  Write-Warning "ffmpeg-static binary was not found. Rendering needs it; try 'npm ci' again."
}
