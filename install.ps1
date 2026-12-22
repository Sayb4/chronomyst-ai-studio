Write-Host "Installing ChronoMyst AI Studio..."
npm install
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Installation complete."
