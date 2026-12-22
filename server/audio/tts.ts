import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { FFMPEG_PATH, TMP_DIR } from '../config';

export interface KokoroProbe {
  available: boolean;
  voices: string[];
  detail: string;
}

let probeCache: { url: string; at: number; result: KokoroProbe } | null = null;

export function clearKokoroProbeCache(): void {
  probeCache = null;
}

export async function probeKokoro(url: string, force = false): Promise<KokoroProbe> {
  if (!force && probeCache && probeCache.url === url && Date.now() - probeCache.at < 4000) return probeCache.result;
  let result: KokoroProbe;
  try {
    const res = await fetch(`${url}/v1/audio/voices`, { signal: AbortSignal.timeout(1800) });
    if (!res.ok) {
      result = { available: false, voices: [], detail: `Kokoro HTTP ${res.status}` };
    } else {
      const data = (await res.json()) as unknown;
      let voices: string[] = [];
      if (Array.isArray(data)) {
        voices = data.map((v) => (typeof v === 'string' ? v : String((v as { id?: string; name?: string }).id || (v as { name?: string }).name || ''))).filter(Boolean);
      } else if (data && typeof data === 'object') {
        const raw = (data as { voices?: unknown; default_voice?: string }).voices;
        if (Array.isArray(raw)) {
          voices = raw
            .map((v) => (typeof v === 'string' ? v : String((v as { id?: string; name?: string }).id || (v as { name?: string }).name || '')))
            .filter(Boolean);
        }
      }
      result = { available: true, voices, detail: voices.length ? `${voices.length} voices ready` : 'Kokoro server is running' };
    }
  } catch (err) {
    result = {
      available: false,
      voices: [],
      detail: `Kokoro is not reachable at ${url}. Start it with tools/kokoro_server.py or Kokoro-FastAPI. (${err instanceof Error ? err.message : 'network error'})`,
    };
  }
  probeCache = { url, at: Date.now(), result };
  return result;
}

export interface SynthesizeOptions {
  url: string;
  text: string;
  voice: string;
  speed: number;
}

/**
 * Calls a local Kokoro server through the OpenAI-compatible /v1/audio/speech
 * endpoint. Works with tools/kokoro_server.py and Kokoro-FastAPI. No API key,
 * no cloud calls.
 */
export async function synthesizeKokoro(opts: SynthesizeOptions): Promise<Buffer> {
  const text = opts.text.replace(/\s+/g, ' ').trim();
  if (!text) throw new Error('Cannot synthesize empty narration');
  let res: Response;
  try {
    res = await fetch(`${opts.url}/v1/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'kokoro',
        input: text,
        voice: opts.voice || 'bm_george',
        speed: opts.speed || 0.9,
        response_format: 'wav',
      }),
      signal: AbortSignal.timeout(600_000),
    });
  } catch (err) {
    throw new Error(`Could not reach Kokoro at ${opts.url}: ${err instanceof Error ? err.message : 'network error'}`);
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Kokoro synthesis failed (HTTP ${res.status}): ${body.slice(0, 300)}`);
  }
  const raw = Buffer.from(await res.arrayBuffer());
  if (raw.length < 100) throw new Error('Kokoro returned an empty audio response');
  if (raw.toString('ascii', 0, 4) === 'RIFF') return raw;

  // Some Kokoro servers return MP3 even when WAV is requested. Convert via local FFmpeg.
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const stamp = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const inFile = path.join(TMP_DIR, `tts-${stamp}.audio`);
  const outFile = path.join(TMP_DIR, `tts-${stamp}.wav`);
  fs.writeFileSync(inFile, raw);
  try {
    execFileSync(
      FFMPEG_PATH,
      ['-y', '-loglevel', 'error', '-i', inFile, '-ac', '1', '-ar', '24000', '-c:a', 'pcm_s16le', outFile],
      { timeout: 120_000, stdio: 'pipe' },
    );
    const wav = fs.readFileSync(outFile);
    if (wav.toString('ascii', 0, 4) !== 'RIFF') throw new Error('FFmpeg conversion did not produce WAV');
    return wav;
  } catch (err) {
    throw new Error(`Kokoro returned a non-WAV response and conversion failed: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    for (const f of [inFile, outFile]) {
      try {
        fs.unlinkSync(f);
      } catch {
        // ignore
      }
    }
  }
}

export function describeKokoroSetup(settings: { kokoroUrl: string }): string {
  return `Kokoro TTS is not running at ${settings.kokoroUrl}. Start the local server: run start-kokoro.bat on Windows (or ".venv/bin/python tools/kokoro_server.py" on Linux/macOS), wait for "Kokoro ready", then try again.`;
}

export const TEMP_DIR = os.tmpdir();
