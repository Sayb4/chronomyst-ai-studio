#!/usr/bin/env python3
"""ChronoMyst local Kokoro TTS server.

A tiny, free, OpenAI-compatible speech endpoint backed by Kokoro-82M ONNX.
No API key, no cloud calls, no accounts. Works on CPU (and uses ONNX Runtime
wheels available for your platform).

Endpoints:
  GET  /health
  GET  /v1/audio/voices
  POST /v1/audio/speech   {model, input, voice, speed, response_format}

Run:
  .venv/bin/python tools/kokoro_server.py          (Linux / macOS)
  .venv\\Scripts\\python.exe tools\\kokoro_server.py  (Windows)
"""
from __future__ import annotations

import io
import os
import threading
import time
from typing import Optional

import numpy as np
import soundfile as sf
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_PATH = os.getenv("KOKORO_MODEL_PATH", os.path.join(ROOT, "tools", "models", "kokoro-v1.0.onnx"))
VOICES_PATH = os.getenv("KOKORO_VOICES_PATH", os.path.join(ROOT, "tools", "models", "voices-v1.0.bin"))
PORT = int(os.getenv("KOKORO_PORT", "8880"))
HOST = os.getenv("KOKORO_HOST", "127.0.0.1")
DEFAULT_VOICE = os.getenv("KOKORO_DEFAULT_VOICE", "bm_george")

if not os.path.exists(MODEL_PATH):
    raise SystemExit(
        f"Kokoro model not found at {MODEL_PATH}.\nRun scripts/setup-ai.ps1 (Windows) or scripts/setup-ai.sh (Linux/macOS) to download it."
    )
if not os.path.exists(VOICES_PATH):
    raise SystemExit(f"Kokoro voices file not found at {VOICES_PATH}.")

print(f"[kokoro] loading model {MODEL_PATH} ...", flush=True)
from kokoro_onnx import Kokoro  # noqa: E402

kokoro = Kokoro(MODEL_PATH, VOICES_PATH)
_lock = threading.Lock()
_raw_voices = kokoro.get_voices()
VOICES = [str(v) for v in _raw_voices] if _raw_voices is not None else []


def _voice_ok(voice: str) -> bool:
    if not VOICES:
        return True
    # Kokoro-FastAPI style mixes like "af_sky+af_bella" are supported by splitting.
    parts = [p.strip() for p in voice.split("+") if p.strip()]
    return bool(parts) and all(p in VOICES for p in parts)


def _synthesize(text: str, voice: str, speed: float) -> tuple[np.ndarray, int]:
    """Synthesize one voice; for '+' mixes, average two voices (simple blend)."""
    parts = [p.strip() for p in voice.split("+") if p.strip()]
    if not parts:
        parts = [DEFAULT_VOICE]
    results = []
    sr = 24000
    for part in parts[:2]:
        samples, sr = kokoro.create(
            text,
            voice=part,
            speed=float(speed),
            lang="en-us",
            trim=True,
            sentence_pause=0.22,
            clause_pause=0.08,
        )
        results.append(np.asarray(samples, dtype=np.float32))
    if len(results) == 1:
        out = results[0]
    else:
        n = min(len(r) for r in results)
        out = (results[0][:n] + results[1][:n]) * 0.5
    # Gentle silence padding and peak normalisation.
    pad = np.zeros(int(sr * 0.08), dtype=np.float32)
    out = np.concatenate([pad, out, pad])
    peak = float(np.max(np.abs(out))) if out.size else 0.0
    if peak > 0.97:
        out = out * (0.97 / peak)
    return out.astype(np.float32), int(sr)


class SpeechRequest(BaseModel):
    model: str = "kokoro"
    input: str = Field(min_length=1)
    voice: str = DEFAULT_VOICE
    speed: float = 0.9
    response_format: str = "wav"
    lang: Optional[str] = "en-us"


app = FastAPI(title="ChronoMyst Local Kokoro TTS", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "engine": "kokoro-onnx", "voices": len(VOICES), "default_voice": DEFAULT_VOICE}


@app.get("/v1/audio/voices")
def list_voices() -> dict:
    return {"voices": [{"id": v, "name": v} for v in VOICES], "default_voice": DEFAULT_VOICE}


@app.post("/v1/audio/speech")
def speech(req: SpeechRequest) -> Response:
    text = " ".join(req.input.split()).strip()
    if not text:
        raise HTTPException(status_code=400, detail="input must not be empty")
    if len(text) > 8000:
        raise HTTPException(status_code=413, detail="Scene narration is too long for one request (max 8000 characters). Split the scene.")
    voice = (req.voice or DEFAULT_VOICE).strip()
    if not _voice_ok(voice):
        raise HTTPException(status_code=400, detail=f"Voice '{voice}' is not available. Choose one of: {', '.join(VOICES[:12])} ...")
    speed = max(0.55, min(1.5, float(req.speed or 0.9)))
    started = time.time()
    try:
        with _lock:
            samples, sr = _synthesize(text, voice, speed)
        buf = io.BytesIO()
        sf.write(buf, samples, sr, format="WAV", subtype="PCM_16")
        data = buf.getvalue()
    except Exception as exc:  # surface a useful message to the studio
        raise HTTPException(status_code=500, detail=f"Kokoro synthesis error: {exc}") from exc
    duration = len(samples) / float(sr)
    print(f"[kokoro] {voice} {duration:.1f}s audio in {time.time() - started:.1f}s", flush=True)
    return Response(
        content=data,
        media_type="audio/wav",
        headers={
            "Content-Disposition": 'inline; filename="chronomyst-speech.wav"',
            "X-Audio-Duration": f"{duration:.3f}",
        },
    )


if __name__ == "__main__":
    print(f"[kokoro] ready — {len(VOICES)} voices — listening on http://{HOST}:{PORT}", flush=True)
    uvicorn.run(app, host=HOST, port=PORT, log_level="warning")
