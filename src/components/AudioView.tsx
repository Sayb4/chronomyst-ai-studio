import React, { useEffect, useState } from 'react';
import type { SfxKind } from '../../shared/types';
import { formatClock } from '../../shared/utils';
import { api } from '../lib/api';
import { audioFreshness, voiceOptions } from '../lib/status';
import { Button } from './Button';
import { Icon } from './Icon';
import type { ViewProps } from '../views/types';

const SFX_LABEL: Record<SfxKind, string> = {
  whoosh: 'Whoosh',
  boom: 'Deep boom',
  shimmer: 'Shimmer',
  pulse: 'Low pulse',
  page: 'Page turn',
  chime: 'Chime',
  storm: 'Storm swell',
};

export const AudioView: React.FC<ViewProps> = ({ project, health, locked, replaceProject, notify, onNavigate }) => {
  const [voice, setVoice] = useState(project.audio.voice);
  const [speed, setSpeed] = useState(project.audio.speed || 0.9);
  const [useWhisper, setUseWhisper] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [aligning, setAligning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);

  useEffect(() => {
    setVoice(project.audio.voice);
    setSpeed(project.audio.speed || 0.9);
    setError(null);
    setWarnings([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const fresh = audioFreshness(project);
  const audio = project.audio;
  const kokoroReady = Boolean(health?.kokoro.available);
  const whisperReady = Boolean(health?.whisper.available);
  const whisperConfigured = health?.settings.whisperBackend !== 'none';
  const voices = [...new Set([voice, ...voiceOptions(health)])];
  const clipByScene = new Map(audio.narration.map((c) => [c.sceneId, c]));
  const totalSpeech = audio.narration.reduce((n, c) => n + c.durationSec, 0);
  const totalWords = project.scenes.reduce((n, s) => n + s.narration.trim().split(/\s+/).filter(Boolean).length, 0);

  const generate = async () => {
    if (locked) return;
    setGenerating(true);
    setError(null);
    setWarnings([]);
    try {
      // Persist any pending scene or narration edits first so Kokoro speaks the latest script.
      await api.saveProject(project.id, project);
      const res = await api.generateAudio(project.id, { voice, speed, useWhisper: useWhisper && whisperReady && whisperConfigured });
      replaceProject(res.project);
      setWarnings(res.warnings ?? []);
      notify(
        res.warnings?.length
          ? `Audio generated with ${res.project.audio.narration.length} narration clips. ${res.warnings[0]}`
          : `Narration, music, sound effects and ${res.project.audio.subtitles.length} subtitle cues are ready.`,
        res.warnings?.length ? 'warn' : 'success',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Audio generation failed';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const align = async () => {
    if (locked) return;
    setAligning(true);
    setError(null);
    try {
      await api.saveProject(project.id, project);
      const res = await api.alignSubtitles(project.id);
      replaceProject(res.project);
      notify(`Subtitles realigned (${res.project.audio.subtitleMethod === 'whisper' ? 'Whisper word timings' : 'script-synchronized timings'}).`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Subtitle alignment failed';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setAligning(false);
    }
  };

  const busy = generating || aligning;

  return (
    <div className="stack">
      {locked && (
        <div className="notice notice-info"><Icon name="info" size={16} /><span>The project is rendering. Audio settings are locked until the render finishes.</span></div>
      )}

      {!fresh.fresh && (
        <div className="notice notice-warn">
          <Icon name="alert" size={16} />
          <div>
            <strong>{audio.narration.length ? 'Narration needs a refresh' : 'Narration and music are not generated yet'}</strong>
            {fresh.reasons.map((r, i) => <div key={i}>{r}</div>)}
            <div style={{ marginTop: 4 }}>Generate audio before rendering. The renderer can also generate it automatically.</div>
          </div>
        </div>
      )}
      {fresh.fresh && (
        <div className="notice notice-ok">
          <Icon name="check" size={16} />
          <span>Audio is in sync with the script: {audio.narration.length} narration clips, {audio.subtitles.length} subtitle cues, original music and {audio.sfx.length} sound effects.</span>
        </div>
      )}

      {audio.narrationError && (
        <div className="notice notice-error">
          <Icon name="alert" size={16} />
          <div>
            <strong>Kokoro narration did not run</strong>
            <div>{audio.narrationError}</div>
            <div style={{ marginTop: 4 }}>Start the local Kokoro server (<code>start-kokoro.bat</code> on Windows, or <code>.venv/bin/python tools/kokoro_server.py</code>) and press Generate again. All settings and edits are kept.</div>
          </div>
        </div>
      )}
      {error && <div className="notice notice-error"><Icon name="alert" size={16} /><span>{error}</span></div>}
      {warnings.length > 0 && (
        <div className="notice notice-warn">
          <Icon name="alert" size={16} />
          <div>{warnings.map((w, i) => <div key={i}>{w}</div>)}</div>
        </div>
      )}

      <div className="audio-grid">
        <div className="stack">
          <div className="panel">
            <div className="row row-between row-wrap" style={{ marginBottom: 10 }}>
              <div>
                <div className="eyebrow">Voice-over</div>
                <h3 className="panel-title" style={{ fontSize: 20, marginTop: 3 }}><Icon name="audio" size={19} /> Narration clips</h3>
                <p className="panel-sub" style={{ marginBottom: 0 }}>
                  {audio.narration.length
                    ? `${formatClock(totalSpeech)} of speech · voice ${audio.voice} · ${audio.narrationEngine === 'kokoro' ? 'Kokoro-82M (local)' : 'not generated'} · ${(totalWords / Math.max(0.1, totalSpeech || 1)).toFixed(2)} words/sec`
                    : 'No narration clips yet. Generate them with the local Kokoro voice.'}
                </p>
              </div>
              <span className="badge badge-gold">{audio.narration.length}/{project.scenes.length} clips</span>
            </div>

            {project.scenes.length === 0 ? (
              <div className="empty-state">No scenes yet.</div>
            ) : (
              <div className="stack-sm">
                {project.scenes.map((scene, i) => {
                  const clip = clipByScene.get(scene.id);
                  return (
                    <div className="audio-clip" key={scene.id}>
                      <span className="clip-no">{i + 1}</span>
                      <div className="grow">
                        <div className="row row-between row-wrap" style={{ gap: 6 }}>
                          <span className="audio-clip-title">{scene.title}</span>
                          <span className="audio-clip-meta">{clip ? `${clip.durationSec.toFixed(2)} s · scene ${scene.durationSec.toFixed(1)} s` : `scene ${scene.durationSec.toFixed(1)} s`}</span>
                        </div>
                        {clip ? (
                          <audio controls preload="metadata" src={clip.file} style={{ marginTop: 6 }}>
                            Your browser cannot play this audio clip.
                          </audio>
                        ) : (
                          <div className="audio-clip-meta" style={{ marginTop: 4, color: 'var(--warn)' }}>No narration clip. Generate narration after editing the script.</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="row row-between row-wrap" style={{ marginBottom: 10 }}>
              <div>
                <div className="eyebrow">Score &amp; sound design</div>
                <h3 className="panel-title" style={{ fontSize: 20, marginTop: 3 }}><Icon name="volume" size={19} /> Background music &amp; effects</h3>
              </div>
              <span className="badge badge-blue">Original · no third-party samples</span>
            </div>
            {audio.music ? (
              <>
                <div className="row row-between row-wrap" style={{ marginBottom: 8 }}>
                  <div>
                    <div className="audio-clip-title">{audio.music.title}</div>
                    <div className="audio-clip-meta">{audio.music.mood} · {formatClock(audio.music.durationSec)} · mixed at {Math.round(audio.music.volume * 100)}% under narration</div>
                  </div>
                  <span className="badge badge-ok">{audio.music.license}</span>
                </div>
                <audio controls preload="metadata" src={audio.music.file} style={{ width: '100%', height: 36, accentColor: '#d6a64a' }}>
                  Your browser cannot play the music track.
                </audio>
              </>
            ) : (
              <div className="audio-clip-meta" style={{ marginBottom: 10 }}>No music has been generated yet. The score is synthesized locally and automatically matches the film length.</div>
            )}

            <hr className="divider" />
            <div className="row row-between row-wrap" style={{ marginBottom: 8 }}>
              <span className="field-label">Sound effect cues ({audio.sfx.length})</span>
              <span className="tiny muted">Cue files are synthesized locally as WAV.</span>
            </div>
            {audio.sfx.length === 0 ? (
              <div className="audio-clip-meta">No sound effect cues yet.</div>
            ) : (
              <div className="stack-sm">
                {audio.sfx.slice(0, 16).map((cue) => (
                  <div className="audio-clip" key={cue.id} style={{ padding: '7px 10px' }}>
                    <span className="cue-time" style={{ width: 44 }}>{formatClock(cue.atSec)}</span>
                    <span className="audio-clip-title grow">{SFX_LABEL[cue.kind] ?? cue.kind}</span>
                    <span className="audio-clip-meta">{Math.round(cue.volume * 100)}%</span>
                    <audio controls preload="none" src={cue.file} style={{ width: 190, height: 30 }} />
                  </div>
                ))}
                {audio.sfx.length > 16 && <div className="tiny muted">Showing the first 16 of {audio.sfx.length} cues.</div>}
              </div>
            )}
          </div>
        </div>

        <aside className="sticky-side">
          <div className="panel" style={{ padding: 18 }}>
            <h3 className="panel-title" style={{ fontSize: 17 }}><Icon name="spark" size={18} /> Generate audio</h3>
            <p className="panel-sub">Kokoro speaks each scene, the score and sound effects are synthesized, and Whisper aligns subtitles to the real audio.</p>
            <div className="stack-sm">
              <div className="field">
                <label className="field-label" htmlFor="audio-voice">Kokoro voice</label>
                <select id="audio-voice" className="select" value={voice} disabled={locked || busy} onChange={(e) => setVoice(e.target.value)}>
                  {voices.map((v) => (
                    <option key={v} value={v}>{v}{['bm_george', 'am_michael', 'am_onyx', 'bm_lewis'].includes(v) ? ' · deep documentary' : ''}</option>
                  ))}
                </select>
                <div className="field-hint">Deep male documentary voices: <code>bm_george</code>, <code>am_michael</code>, <code>am_onyx</code>. Female voices include <code>af_heart</code> and <code>bf_emma</code>.</div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="audio-speed">Narration speed · {speed.toFixed(2)}×</label>
                <input id="audio-speed" className="range" type="range" min={0.7} max={1.3} step={0.01} value={speed} disabled={locked || busy} onChange={(e) => setSpeed(Number(e.target.value))} />
                <div className="field-hint">0.90× is a measured documentary pace. Slower speech gives a heavier tone; faster speech (up to 1.30×) fits more narration into a short runtime.</div>
              </div>
              <label className="checkbox">
                <input type="checkbox" checked={useWhisper && whisperReady && whisperConfigured} disabled={locked || busy || !whisperReady || !whisperConfigured} onChange={(e) => setUseWhisper(e.target.checked)} />
                Whisper word-level subtitle alignment {whisperReady && whisperConfigured ? '(faster-whisper ready)' : '(unavailable — timed script fallback)'}
              </label>
              <div className="field-hint">Whisper transcribes each clip locally and highlights words as they are spoken. Without Whisper, cues are timed from the real clip durations.</div>
              <Button variant="gold" icon="audio" loading={generating} disabled={locked || aligning || project.scenes.length === 0} onClick={generate} block>
                {generating ? 'Synthesizing narration, music & subtitles…' : audio.narration.length ? 'Regenerate all audio' : 'Generate narration & music'}
              </Button>
              {!kokoroReady && (
                <div className="notice notice-warn"><Icon name="alert" size={15} /><span>Kokoro is not reachable at {health?.settings.kokoroUrl ?? 'the configured URL'}. Start the local Kokoro server first.</span></div>
              )}
              {generating && <div className="field-hint">Kokoro takes a few seconds per scene on CPU. Keep this tab open; the studio updates when each step finishes.</div>}
            </div>
          </div>

          <div className="panel" style={{ padding: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Subtitle timing</div>
            <div className="row row-between" style={{ marginBottom: 8 }}>
              <span className="small muted">Cues</span>
              <span className="small"><strong>{audio.subtitles.length}</strong></span>
            </div>
            <div className="row row-between" style={{ marginBottom: 8 }}>
              <span className="small muted">Method</span>
              <span className={`badge ${audio.subtitleMethod === 'whisper' ? 'badge-ok' : 'badge-muted'}`}>{audio.subtitleMethod === 'whisper' ? 'Whisper word timings' : 'Timed script'}</span>
            </div>
            <div className="row row-between" style={{ marginBottom: 12 }}>
              <span className="small muted">Whisper</span>
              <span className={`badge ${whisperReady ? 'badge-ok' : 'badge-warn'}`}>{whisperReady ? 'Ready' : 'Not installed'}</span>
            </div>
            <Button variant="outline" icon="refresh" loading={aligning} disabled={locked || busy || audio.narration.length === 0} onClick={align} block>
              {aligning ? 'Aligning subtitles…' : 'Realign subtitles only'}
            </Button>
            <div className="field-hint" style={{ marginTop: 8 }}>Re-runs Whisper on the existing narration clips without re-synthesizing speech.</div>
          </div>

          <div className="panel" style={{ padding: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Next</div>
            <div className="stack-sm">
              <Button variant={fresh.fresh ? 'gold' : 'outline'} icon="render" onClick={() => onNavigate('render')} block>Open render studio</Button>
              <Button variant="outline" icon="storyboard" onClick={() => onNavigate('storyboard')} block>Back to storyboard</Button>
            </div>
          </div>
        </aside>
      </div>

      <div className="panel">
        <div className="row row-between row-wrap" style={{ marginBottom: 10 }}>
          <div>
            <h3 className="panel-title" style={{ fontSize: 19 }}><Icon name="script" size={18} /> Subtitle cues</h3>
            <p className="panel-sub" style={{ marginBottom: 0 }}>These cues are burned into the film as animated, word-highlighted subtitles on the timeline.</p>
          </div>
          <span className="badge badge-gold">{audio.subtitles.length} cues</span>
        </div>
        {audio.subtitles.length === 0 ? (
          <div className="empty-state">No subtitle cues yet. Generate audio to build them.</div>
        ) : (
          <div className="cue-list" style={{ maxHeight: 320 }}>
            {audio.subtitles.map((cue) => (
              <div className="cue-row" key={cue.id}>
                <span className="cue-time">{formatClock(cue.startSec)}–{formatClock(cue.endSec)}</span>
                <span>{cue.text}{cue.words && cue.words.length > 0 ? <span className="tiny muted"> · {cue.words.length} word timings</span> : null}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
