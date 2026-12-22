# ChronoMyst AI Studio - download the local AI speech models and install the Python stack.
# Usage (from the project folder):
#   powershell -ExecutionPolicy Bypass -File scripts\setup-ai.ps1
# Optional switches:
#   -SkipModels   do not download the Kokoro model files
#   -SkipVenv     do not create .venv / install Python packages
param(
  [switch]$SkipModels,
  [switch]$SkipVenv
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host ""
Write-Host "== ChronoMyst local AI setup ==" -ForegroundColor Yellow
Write-Host "Project folder: $Root"

if (-not $SkipVenv) {
  if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "Creating Python virtual environment in .venv ..."
    $created = $false
    if (Get-Command py -ErrorAction SilentlyContinue) {
      & py -3 -m venv .venv
      if ($LASTEXITCODE -eq 0) { $created = $true }
    }
    if (-not $created) {
      if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
        throw "Python 3.10+ was not found. Install it from https://www.python.org/downloads/ (tick 'Add python.exe to PATH') and run this script again."
      }
      & python -m venv .venv
      if ($LASTEXITCODE -ne 0) { throw "Could not create the .venv virtual environment." }
    }
  }
  $py = Join-Path $Root ".venv\Scripts\python.exe"
  Write-Host "Installing Python packages (Kokoro TTS + faster-whisper) ..."
  & $py -m pip install --upgrade pip
  & $py -m pip install -r tools\requirements.txt
  if ($LASTEXITCODE -ne 0) { throw "pip install failed. Check your internet connection and Python version (3.10-3.12 recommended)." }
  & $py -c "import kokoro_onnx, faster_whisper, soundfile; print('Python stack OK')"
  if ($LASTEXITCODE -ne 0) { throw "Python packages installed but could not be imported." }
}

if (-not $SkipModels) {
  New-Item -ItemType Directory -Force -Path "tools\models" | Out-Null
  $models = [ordered]@{
    "kokoro-v1.0.onnx" = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"
    "voices-v1.0.bin"  = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"
  }
  foreach ($name in $models.Keys) {
    $dest = Join-Path $Root "tools\models\$name"
    if ((Test-Path $dest) -and ((Get-Item $dest).Length -gt 5MB)) {
      Write-Host "$name already downloaded - skipping."
      continue
    }
    $url = $models[$name]
    Write-Host "Downloading $name ..."
    $ok = $false
    if (Get-Command curl.exe -ErrorAction SilentlyContinue) {
      & curl.exe -L --fail --retry 3 --retry-delay 2 -o $dest $url
      $ok = ($LASTEXITCODE -eq 0)
    }
    if (-not $ok) {
      try {
        Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing
        $ok = $true
      } catch {
        $ok = $false
      }
    }
    if (-not $ok -or -not (Test-Path $dest) -or ((Get-Item $dest).Length -lt 5MB)) {
      throw "Could not download $name. Check your internet connection or download it manually from $url into tools\models\."
    }
  }
  Write-Host "Kokoro models are ready in tools\models."
}

Write-Host ""
Write-Host "Local AI setup complete." -ForegroundColor Green
Write-Host "Whisper downloads its small model on first use (about 75 MB for 'tiny')."
Write-Host "Next: run start-chronomyst.bat (or 'npm run dev' plus start-kokoro.bat)."
