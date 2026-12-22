# Setup script for ChronoMyst AI Studio
Write-Host 'Setting up ChronoMyst AI Studio...'
Write-Host 'Installing dependencies...'

# Install dependencies
& npm install

# Build project
& npm run build

Write-Host 'Setup complete!'
