# ChronoMyst AI Studio

A local-first AI video production studio. Create historical documentary videos with script editing, fact-checking, storyboarding, character management, audio generation (Kokoro TTS), and video rendering (FFmpeg).

## Features

- **Script Editing** with autosave
- **Fact-Checking** with AI verification
- **Storyboard** with multiple visual templates (Title, Map, Evidence, etc.)
- **Character Management** with portraits and voice assignment
- **Audio Generation** using Kokoro TTS (local, no API keys)
- **Video Rendering** with FFmpeg (H.264/AAC)
- **Thumbnail Generation**
- **Batch Processing** for multiple projects

## Requirements

- Node.js 18+
- Python 3.10+
- FFmpeg
- Kokoro TTS (optional, for audio generation)
- Whisper (optional, for transcription)

## Quick Start

### Linux / macOS
```bash
chmod +x install.sh start-chronomyst.sh start-kokoro.sh
./install.sh
./start-kokoro.sh  # Start Kokoro TTS (port 8880)
./start-chronomyst.sh  # Start app (ports 3000 + 8787)
```

### Windows
```bat
install.bat
start-kokoro.bat
start-chronomyst.bat
```

## Architecture

- **Frontend**: React + Vite + TypeScript
- **Backend**: Express + TypeScript
- **AI**: Local only (Kokoro TTS, Whisper, Ollama optional)
- **Rendering**: Remotion + FFmpeg
- **Storage**: Local JSON files

## License

MIT
