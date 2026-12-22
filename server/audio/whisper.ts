import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Cue, CueWord, StudioSettings } from '../../shared/types';
import { PYTHON_BIN, ROOT, WHISPER_SCRIPT } from '../config';
import { round2, uid } from '../../shared/utils';

const execFileAsync = promisify(execFile);

export interface WhisperAvailability {
  available: boolean;
  detail: string;
}

let availabilityCache: { key: string; at: number; value: WhisperAvailability } | null = null;

export async function checkWhisper(settings: StudioSettings, force = false): Promise<WhisperAvailability> {
  const key = `${PYTHON_BIN}|${settings.whisperBackend}`;
  if (!force && availabilityCache && availabilityCache.key === key && Date.now() - availabilityCache.at < 30_000) {
    return availabilityCache.value;
  }
  let value: WhisperAvailability;
  if (settings.whisperBackend === 'none') {
    value = { available: false, detail: 'Whisper alignment is disabled in Settings.' };
  } else {
    try {
      const { stdout } = await execFileAsync(PYTHON_BIN, [WHISPER_SCRIPT, '--check'], {
        cwd: ROOT,
        timeout: 25_000,
        maxBuffer: 1024 * 1024,
      });
      const line = stdout.trim().split('\n').filter(Boolean).pop() || '';
      value = { available: line.startsWith('OK'), detail: line.replace(/^OK\s*/, '') || 'faster-whisper is installed' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      value = {
        available: false,
        detail: `faster-whisper is not installed for ${PYTHON_BIN}. Run install scripts or "pip install faster-whisper". (${msg.split('\n')[0].slice(0, 160)})`,
      };
    }
  }
  availabilityCache = { key, at: Date.now(), value };
  return value;
}

interface RawWhisperWord {
  word?: string;
  start?: number;
  end?: number;
}
interface RawWhisperSegment {
  start?: number;
  end?: number;
  text?: string;
  words?: RawWhisperWord[];
}

function segmentsToCues(segments: RawWhisperSegment[], maxWords = 8): Cue[] {
  const cues: Cue[] = [];
  for (const seg of segments) {
    const rawWords: CueWord[] = (seg.words ?? [])
      .map((w) => ({
        word: String(w.word ?? '').trim(),
        startSec: round2(Number(w.start) || 0),
        endSec: round2(Number(w.end) || Number(w.start) || 0),
      }))
      .filter((w) => w.word.length > 0);
    // Whisper splits numbers and contractions into sub-word tokens ("2" + ",000").
    // Merge leading-punctuation tokens into the previous word so captions read naturally.
    const words: CueWord[] = [];
    for (const w of rawWords) {
      const prev = words[words.length - 1];
      if (prev && /^[,.;:!?%)\]}'’]+/.test(w.word) && w.word.length <= 4) {
        prev.word = `${prev.word}${w.word}`;
        prev.endSec = Math.max(prev.endSec, w.endSec);
      } else {
        words.push({ ...w });
      }
    }
    if (words.length === 0) {
      const text = String(seg.text ?? '').trim();
      if (text && Number.isFinite(seg.start) && Number.isFinite(seg.end)) {
        cues.push({ id: uid('cue'), sceneId: '', startSec: round2(Number(seg.start)), endSec: round2(Number(seg.end)), text });
      }
      continue;
    }
    // Group words into 4-8 word caption chunks, splitting at sentence punctuation where possible.
    let current: CueWord[] = [];
    const flush = () => {
      if (!current.length) return;
      const text = current.map((w) => w.word).join(' ').replace(/\s+([,.!?;:])/g, '$1').replace(/\s+/g, ' ').trim();
      const startSec = current[0].startSec;
      const endSec = Math.max(round2(current[current.length - 1].endSec), round2(startSec + 0.35));
      if (text) cues.push({ id: uid('cue'), sceneId: '', startSec, endSec, text, words: current });
      current = [];
    };
    for (const w of words) {
      current.push(w);
      const endsSentence = /[.!?…]["”']?$/.test(w.word);
      if ((current.length >= maxWords) || (endsSentence && current.length >= 4)) flush();
    }
    flush();
  }
  return cues;
}

/**
 * Run local faster-whisper on the aligned narration track and return caption
 * cues with real word-level timestamps. Returns null when Whisper is not
 * available or returns nothing usable.
 */
export async function alignWithWhisper(wavPath: string, settings: StudioSettings): Promise<Cue[] | null> {
  const key = `${PYTHON_BIN}|${settings.whisperBackend}`;
  const availability = await checkWhisper(settings);
  if (!availability.available) return null;
  const model = process.env.WHISPER_MODEL || 'tiny';
  const { stdout } = await execFileAsync(PYTHON_BIN, [WHISPER_SCRIPT, wavPath, model], {
    cwd: ROOT,
    timeout: 900_000,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, WHISPER_MODEL: model },
  });
  let raw: RawWhisperSegment[];
  try {
    const trimmed = stdout.trim();
    const start = trimmed.indexOf('[');
    const end = trimmed.lastIndexOf(']');
    raw = JSON.parse(start >= 0 ? trimmed.slice(start, end + 1) : trimmed) as RawWhisperSegment[];
  } catch {
    return null;
  }
  const cues = segmentsToCues(Array.isArray(raw) ? raw : [], 8);
  return cues.length ? cues : null;
}
