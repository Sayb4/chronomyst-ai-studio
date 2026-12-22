#!/usr/bin/env python3
"""Local Whisper transcription helper for ChronoMyst AI Studio.

Usage:
  python tools/whisper_transcribe.py --check
  python tools/whisper_transcribe.py <audio file> <model size>

Prints one JSON array of segments (with word timestamps) to stdout.
Uses faster-whisper, which runs locally on CPU (int8) or CUDA.
"""
from __future__ import annotations

import json
import os
import sys


def emit_error(msg: str) -> None:
    print(json.dumps({"error": msg}))
    sys.exit(1)


def main() -> None:
    if len(sys.argv) >= 2 and sys.argv[1] == "--check":
        try:
            import faster_whisper  # noqa: F401
            import ctranslate2  # noqa: F401
            version = getattr(faster_whisper, "__version__", "installed")
            print(f"OK faster-whisper {version}")
            return
        except Exception as exc:  # pragma: no cover
            print(f"NO faster-whisper is not importable: {exc}")
            return

    if len(sys.argv) < 2:
        emit_error("audio path required")
        return
    audio_path = sys.argv[1]
    model_size = sys.argv[2] if len(sys.argv) > 2 else os.getenv("WHISPER_MODEL", "tiny")
    if not os.path.exists(audio_path):
        emit_error(f"audio file not found: {audio_path}")
        return

    try:
        from faster_whisper import WhisperModel
    except Exception as exc:
        emit_error(f"faster-whisper is not installed: {exc}")
        return

    def load_wav_16k_mono(path: str):
        """Decode a WAV file with soundfile and resample it to 16 kHz mono.

        Passing a float32 numpy array to faster-whisper bypasses its PyAV audio
        decoder, which keeps the pipeline independent of the installed PyAV version.
        """
        import numpy as np
        import soundfile as sf

        data, sr = sf.read(path, dtype="float32", always_2d=True)
        mono = data.mean(axis=1)
        if sr != 16000 and len(mono) > 0:
            n = max(1, int(round(len(mono) * 16000 / sr)))
            old_x = np.linspace(0.0, 1.0, len(mono), endpoint=False)
            new_x = np.linspace(0.0, 1.0, n, endpoint=False)
            mono = np.interp(new_x, old_x, mono).astype(np.float32)
        return mono

    device = os.getenv("WHISPER_DEVICE", "auto")
    compute_type = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
    download_root = os.getenv("WHISPER_DOWNLOAD_ROOT") or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tools", "models", "whisper")
    os.makedirs(download_root, exist_ok=True)
    try:
        model = WhisperModel(model_size, device=device, compute_type=compute_type, download_root=download_root)
        if audio_path.lower().endswith(".wav"):
            audio_input = load_wav_16k_mono(audio_path)
        else:
            audio_input = audio_path
        segments_iter, info = model.transcribe(
            audio_input,
            language="en",
            word_timestamps=True,
            vad_filter=True,
            beam_size=1,
            condition_on_previous_text=False,
        )
        out = []
        for seg in segments_iter:
            words = []
            for w in (seg.words or []):
                words.append({"word": w.word, "start": float(w.start), "end": float(w.end)})
            out.append({"start": float(seg.start), "end": float(seg.end), "text": seg.text.strip(), "words": words})
        print(json.dumps(out, ensure_ascii=False))
    except Exception as exc:
        emit_error(f"Whisper transcription failed: {exc}")


if __name__ == "__main__":
    main()
