# ChronoMyst AI Studio

**History has secrets. We uncover them.**

ChronoMyst is a complete, local, free 2D animation studio for historical-mystery documentary videos. Give it a historical topic. It writes a sourced script, checks historical claims, builds a scene-by-scene storyboard, draws cast and environments in SVG, animates maps, generates deep narration and word-synced subtitles, composes original music and sound effects, previews the film live, and renders a finished MP4.

No paid APIs. No subscriptions. No generation credits. No accounts. Everything runs on your computer.

- **Demo film:** [The Lost Library of Alexandria (60 s, 1080p)](data/projects/demo-library-alexandria/renders/film.mp4)
- **Demo thumbnail:** [thumbnail](data/projects/demo-library-alexandria/thumbnail.jpg) (see the Thumbnail tab)
- **Brand:** midnight navy, antique gold, parchment. Cinematic 2D historical-mystery style.

---

## Contents

1. [What is included](#what-is-included)
2. [Video formats](#video-formats)
3. [Requirements](#requirements)
4. [Windows installation](#windows-installation)
5. [Linux and macOS installation](#linux-and-macos-installation)
6. [Starting the studio](#starting-the-studio)
7. [Local AI backends](#local-ai-backends)
8. [Using ChronoMyst](#using-chronomyst)
9. [Rendering and AMD GPU / CPU options](#rendering-and-amd-gpu--cpu-options)
10. [The 60-second demo film](#the-60-second-demo-film)
11. [Batch production](#batch-production)
12. [Projects, autosave and recovery](#projects-autosave-and-recovery)
13. [Command-line scripts and environment](#command-line-scripts-and-environment)
14. [Troubleshooting](#troubleshooting)
15. [Project structure](#project-structure)
16. [Licensing and asset notes](#licensing-and-asset-notes)
17. [Known limits and honesty notes](#known-limits-and-honesty-notes)

---

## What is included

| Feature | How it works |
| --- | --- |
| Historical topic input | Landing page with curated example topics, format cards and duration (30 s ‚Äì 30 min). |
| Script generation with free/local AI | Optional **Ollama** local LLM (auto-detected on `127.0.0.1:11434`), or the built-in research writer. Both are free. |
| Historical fact-checking and sources | Every project has a research dossier: claims marked verified / needs review / disputed / unverified, with source references and links. |
| Automatic storyboard | The script becomes timed scenes with templates (`title`, `narrative`, `character`, `map`, `evidence`, `quote`, `timeline`, `finale`). |
| Procedural 2D characters | SVG paper-cut puppets built in code: pose, expression (neutral, stern, curious, worried, amazed, afraid, determined, serene), facing, walk motion, blinking, mouth movement. |
| Reusable character designs | The project cast and a shared character library. Save a custom design and use it in any project. |
| Animated historical maps | Three map regions (Eastern Mediterranean, North Atlantic, British Isles), graticule, cloud/sea motion, animated routes, markers, labels and timeline events. |
| Cinematic camera and parallax | Camera moves (push-in, pull-out, pan-left/right, tilt-up, drift, cradle) with layered foreground, midground and background. |
| Atmosphere | Time of day, weather, lightning, fog banks, particles (dust, embers, mist, stars, sand), rain, vignette, film grain and light sweeps. |
| Deep documentary narration | Local **Kokoro-82M** neural TTS in a local server with 50+ voices. Default voice: `bm_george`. |
| Synced animated subtitles | **Whisper** (faster-whisper) aligns words to the narration, then the film highlights words as they are spoken. Without Whisper, timed script captions are used. |
| Music and sound effects | Original music and SFX are synthesized locally in Node (no third-party samples) and mixed into the film. |
| Timeline and scene editor | Storyboard tab: live preview, scene inspector, template, durations, transitions, camera, environment, characters, map events, drag-and-drop reorder, add/duplicate/delete scenes. |
| Live video preview | The same Remotion composition powers both the `@remotion/player` preview and the MP4 renderer, so preview and render match. |
| Automatic MP4 render | Remotion + headless Chromium + FFmpeg (H.264 / AAC, `yuv420p`) in the background with live progress, logs, and download. |
| Thumbnail creator | Built-in 1920√ó1080 / 1080√ó1920 thumbnail studio: three layouts, title text, accent, character, editable art, save and PNG download. |
| Saving and recovery | Autosave, atomic project writes, `.bak` backups, automatic recovery, duplicate and delete. |
| Batch production | Queue up to 8 topics in the UI (12 through the API). Each gets a script, fact-check, storyboard, optional audio and optional MP4. |

## Video formats

- **YouTube long-form:** 1920 √ó 1080, 16:9
- **YouTube Shorts:** 1080 √ó 1920, 9:16
- **Frame rate:** 30 FPS
- **Duration:** configurable from 30 seconds to 30 minutes (1800 s). The s÷XßzÕıÔnúÖ™ÏrÎSÖÎh¢V•≠Êù ∂ßNäﬁi€azjﬁi€h¢Z.∂õ≠âŸﬁ"é”Ã`¯ûï€-vã≠°˜ÏzﬁπÛBuntime; voices file from the `kokoro-onnx` model release. Local inference only.
- **faster-whisper / CTranslate2 / Whisper models:** MIT-licensed code and OpenAI Whisper model weights (MIT). Models are downloaded on first use.
- **Fonts:** Cinzel, Cormorant Garamond and Inter via `@fontsource` packages ‚Äî SIL Open Font License 1.1. Bundled locally; no external font calls at runtime.
- **Map data:** Natural Earth 1:110m land (public domain) via `world-atlas` / `topojson-client`; rendered with `d3-geo`.
- **Music and sound effects:** generated procedurally by code in this repository. They are original works with no third-party samples.
- **Curated historical text and fact-check dossiers:** original summaries compiled for this studio, with source references to Wikipedia, Encyclopaedia Britannica and World History Encyclopedia. Always check the linked sources and your own references before publishing.
- **Ollama models:** each model has its own license (for example Qwen2.5 is Apache-2.0; others vary). Check the model card before publishing output.
- **No paid APIs, subscriptions, credits, telemetry or accounts** are part of ChronoMyst.

## Known limits and honesty notes

- **Curated fact-checking** covers five historical cases in detail. For any other topic, the studio writes an honest research-framework script and gives encyclopedia search links; it does not claim facts were verified. Use the Script and Fact-check tabs to review before publishing.
- **Ollama is optional.** Without it, scripts come from the built-in research writer. The built-in writer does not call any external AI service.
- **Narration language** is English (Kokoro `en-us`/multi-language voices; Whisper is set to English alignment).
- **Batch items run one at a time** to keep CPU and memory use predictable.
- **Tested environment for this build:** Linux CPU-only (no GPU), Node 24, Python 3.12, Chromium Headless Shell 158, Remotion 4.0.551. Windows scripts and the AMD GPU (`angle`) path follow the same code paths and Remotion options, but they were not run on Windows/AMD hardware in this build environment. If `angle` or `auto` fails on your GPU, use `swangle` (CPU).
- **Thumbnails** are drawn in the browser with Canvas; the exported PNG matches the Thumbnail tab preview, not a frame from the film.
- The built-in HTTP API listens on localhost; do not expose it to untrusted networks. It has no authentication because it is designed as a personal local studio.
