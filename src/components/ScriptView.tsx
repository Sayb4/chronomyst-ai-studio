import React, { useState } from 'react';
import type { Scene } from '../../shared/types';
import { clampDuration, formatClock, wordCount } from '../../shared/utils';
import { api } from '../lib/api';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import type { ViewProps } from '../views/types';

const ENGINE_LABEL: Record<string, string> = {
  builtin: 'Built-in research writer',
  ollama: 'Ollama local LLM',
};

export const ScriptView: React.FC<ViewProps> = ({ project, health, locked, mutate, replaceProject, notify, refreshHealth, onNavigate }) => {
  const [engine, setEngine] = useState<'auto' | 'builtin' | 'ollama'>('auto');
  const [targetDuration, setTargetDuration] = useState(project.targetDurationSec);
  const [regenerating, setRegenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ollamaReady = Boolean(health?.ollama.available);
  const script = project.script;

  const updateScene = (sceneId: string, patch: Partial<Scene>) => {
    mutate((p) => {
      const scenes = p.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s));
      return {
        ...p,
        scenes,
        script: p.script ? { ...p.script, scenes, wordCount: scenes.reduce((n, s) => n + wordCount(s.narration), 0) } : p.script,
      };
    });
  };

  const regenerate = async () => {
    if (locked) return;
    if (!window.confirm('Regenerate the script? This replaces the current scenes and storyboard edits, and marks narration as needing a refresh.')) return;
    setRegenerating(true);
    setError(null);
    try {
      const res = await api.regenerateScript(project.id, { engine, durationSec: clampDuration(targetDuration) });
      replaceProject(res.project);
      notify(res.warnings?.[0] ?? `Script regenerated with ${res.project.scenes.length} scenes.`, res.warnings?.length ? 'warn' : 'success');
      refreshHealth();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Script regeneration failed';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const totalWords = project.scenes.reduce((n, s) => n + wordCount(s.narration), 0);

  return (
    <div className="script-layout">
      <div className="stack">
        <div className="panel">
          <div className="row row-between row-wrap" style={{ marginBottom: 12 }}>
            <div>
              <div className="eyebrow">Documentary script</div>
              <h3 className="panel-title" style={{ fontSize: 21, marginTop: 3 }}>Narration &amp; scene text</h3>
              <p className="panel-sub" style={{ marginBottom: 0 }}>
                {project.scenes.length} scenes · {totalWords} words · {formatClock(project.durationSec)} timeline · {script?.engine === 'ollama' ? ENGINE_LABEL.ollama : ENGINE_LABEL.builtin}
              </p>
            </div>
            <Button variant="ghost" icon="storyboard" onClick={() => onNavigate('storyboard')}>Open storyboard</Button>
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field-label" htmlFor="script-name">Production title</label>
              <input id="script-name" className="input" value={project.name} disabled={locked} onChange={(e) => mutate((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="script-subtitle">Subtitle</label>
              <input
                id="script-subtitle"
                className="input"
                value={script?.subtitle ?? ''}
                disabled={locked}
                onChange={(e) => mutate((p) => ({ ...p, script: p.script ? { ...p.script, subtitle: e.target.value } : p.script }))}
              />
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label className="field-label" htmlFor="script-logline">Logline</label>
            <textarea
              id="script-logline"
              className="textarea"
              style={{ minHeight: 62 }}
              value={script?.logline ?? ''}
              disabled={locked}
              onChange={(e) => mutate((p) => ({ ...p, script: p.script ? { ...p.script, logline: e.target.value } : p.script }))}
            />
          </div>
        </div>

        {locked && (
          <div className="notice notice-info"><Icon name="info" size={16} /><span>The project is rendering. Editing is locked until the render finishes.</span></div>
        )}

        {project.scenes.map((scene, index) => {
          const wc = wordCount(scene.narration);
          return (
            <div className="scene-edit-card" key={scene.id}>
              <div className="scene-edit-head">
                <div className="row">
                  <span className="scene-no">{index + 1}</span>
                  <div>
                    <div className="row row-sm row-wrap">
                      <span className="badge badge-gold">{scene.template}</span>
                      {scene.chapter && <span className="tiny muted">{scene.chapter}</span>}
                    </div>
                  </div>
                </div>
                <div className="row row-sm row-wrap">
                  <span className="word-count">{wc} words · {formatClock(scene.durationSec)}</span>
                  <Button size="sm" variant="outline" icon="storyboard" onClick={() => onNavigate('storyboard')}>Visuals</Button>
                </div>
              </div>

              <div className="grid-3">
                <div className="field">
                  <label className="field-label" htmlFor={`title-${scene.id}`}>Scene title</label>
                  <input id={`title-${scene.id}`} className="input input-sm" value={scene.title} disabled={locked} onChange={(e) => updateScene(scene.id, { title: e.target.value })} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor={`kicker-${scene.id}`}>Kicker</label>
                  <input id={`kicker-${scene.id}`} className="input input-sm" value={scene.kicker} disabled={locked} onChange={(e) => updateScene(scene.id, { kicker: e.target.value })} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor={`chapter-${scene.id}`}>Chapter</label>
                  <input id={`chapter-${scene.id}`} className="input input-sm" value={scene.chapter ?? ''} disabled={locked} onChange={(e) => updateScene(scene.id, { chapter: e.target.value })} />
                </div>
              </div>

              <div className="field" style={{ marginTop: 10 }}>
                <label className="field-label" htmlFor={`narration-${scene.id}`}>Narration</label>
                <textarea
                  id={`narration-${scene.id}`}
                  className="textarea"
                  style={{ minHeight: 98, fontFamily: 'var(--font-serif)', fontSize: 18, lineHeight: 1.5, color: 'var(--parchment)' }}
                  value={scene.narration}
                  disabled={locked}
                  onChange={(e) => updateScene(scene.id, { narration: e.target.value })}
                />
                <div className="field-hint">
                  Narration is spoken by Kokoro at about 2.3 words per second. After editing, generate fresh audio on the Audio tab. The scene text is also used for subtitles when Whisper is off.
                </div>
              </div>

              {scene.onScreenText && (
                <div className="notice notice-info" style={{ marginTop: 10 }}>
                  <Icon name="info" size={15} />
                  <span><strong>On-screen text:</strong> {scene.onScreenText}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <aside className="sticky-side">
        <div className="panel" style={{ padding: 18 }}>
          <h3 className="panel-title" style={{ fontSize: 17 }}><Icon name="refresh" size={18} /> Regenerate script</h3>
          <p className="panel-sub">Rewrite the script for this topic. Scene visuals, characters and maps are rebuilt from the storyboard templates.</p>
          <div className="stack-sm">
            <div className="field">
              <label className="field-label" htmlFor="regen-engine">Writing engine</label>
              <select id="regen-engine" className="select" value={engine} disabled={locked || regenerating} onChange={(e) => setEngine(e.target.value as 'auto' | 'builtin' | 'ollama')}>
                <option value="auto">Automatic (Ollama if running, else built-in)</option>
                <option value="builtin">Built-in research writer</option>
                <option value="ollama" disabled={!ollamaReady}>Ollama local LLM {ollamaReady ? '· ready' : '· not detected'}</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="regen-duration">Target duration (seconds)</label>
              <input
                id="regen-duration"
                className="input"
                type="number"
                min={30}
                max={1800}
                step={5}
                value={targetDuration}
                disabled={locked || regenerating}
                onChange={(e) => setTargetDuration(Number(e.target.value) || 0)}
                onBlur={() => setTargetDuration(clampDuration(targetDuration))}
              />
              <div className="field-hint">30 s – 30 min. Current target: {formatClock(project.targetDurationSec)}. Longer scripts add archive facts and reflection scenes.</div>
            </div>
            <Button variant="gold" icon="refresh" loading={regenerating} disabled={locked} onClick={regenerate} block>
              {regenerating ? 'Writing script…' : 'Regenerate script'}
            </Button>
            {!ollamaReady && (
              <div className="field-hint">
                Ollama is not running, so “Automatic” uses the built-in writer. Start Ollama to unlock free-form LLM writing on any topic.
              </div>
            )}
            {error && <div className="notice notice-error"><Icon name="alert" size={15} /><span>{error}</span></div>}
          </div>
        </div>

        <div className="panel" style={{ padding: 18 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Next steps</div>
          <div className="stack-sm">
            <Button variant="outline" icon="fact" onClick={() => onNavigate('research')} block>Verify facts &amp; sources</Button>
            <Button variant="outline" icon="storyboard" onClick={() => onNavigate('storyboard')} block>Design scenes in storyboard</Button>
            <Button variant="ghost" icon="audio" onClick={() => onNavigate('audio')} block>Generate narration &amp; music</Button>
          </div>
        </div>
      </aside>
    </div>
  );
};
