import React, { useMemo, useState } from 'react';
import type { FormatId, HealthInfo, Project, ProjectSummary } from '../../shared/types';
import { FORMATS, MAX_DURATION_SEC, MIN_DURATION_SEC } from '../../shared/types';
import { clampDuration, formatClock, formatDate } from '../../shared/utils';
import { api } from '../lib/api';
import { Button } from './Button';
import { Icon } from './Icon';
import { BrandMark } from './TopBar';

interface TopicInfo {
  id: string;
  title: string;
  era: string;
  subtitle: string;
  minutes: number;
}

interface LandingViewProps {
  projects: ProjectSummary[];
  health: HealthInfo | null;
  topics: TopicInfo[];
  demoSummary?: ProjectSummary;
  onOpenProject: (id: string) => void;
  onCreated: (project: Project) => void;
}

const AstrolabeArt: React.FC = () => (
  <svg viewBox="0 0 420 420" style={{ position: 'absolute', top: -46, right: -52, width: '82%', maxWidth: 430, opacity: 0.92, zIndex: 1 }} aria-hidden="true">
    <defs>
      <radialGradient id="astroGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#d6a64a" stopOpacity="0.34" />
        <stop offset="70%" stopColor="#d6a64a" stopOpacity="0.04" />
        <stop offset="100%" stopColor="#d6a64a" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="210" cy="210" r="200" fill="url(#astroGlow)" />
    {[188, 164, 142, 112, 74].map((r, i) => (
      <circle key={r} cx="210" cy="210" r={r} fill="none" stroke="#d6a64a" strokeWidth={i === 0 ? 1.6 : 0.8} opacity={0.55 - i * 0.05} strokeDasharray={i === 2 ? '3 7' : undefined} />
    ))}
    {Array.from({ length: 36 }).map((_, i) => {
      const a = (i * 10 * Math.PI) / 180;
      const r1 = i % 3 === 0 ? 164 : 176;
      return <line key={i} x1={210 + Math.sin(a) * r1} y1={210 - Math.cos(a) * r1} x2={210 + Math.sin(a) * 188} y2={210 - Math.cos(a) * 188} stroke="#d6a64a" strokeWidth={i % 3 === 0 ? 1.3 : 0.7} opacity="0.65" />;
    })}
    <g transform="translate(210 210)">
      <path d="M0 -150 L26 -32 L150 0 L26 32 L0 150 L-26 32 L-150 0 L-26 -32 Z" fill="rgba(214,166,74,0.1)" stroke="#e6c072" strokeWidth="1.3" />
      <path d="M0 -150 L0 150 M-150 0 L150 0" stroke="#d6a64a" strokeWidth="0.8" opacity="0.6" />
      <circle r="52" fill="rgba(9,22,40,0.72)" stroke="#d6a64a" strokeWidth="1.3" />
      <circle r="7" fill="#f0d79b" />
      <path d="M-20 0 A20 20 0 0 1 20 0" fill="none" stroke="#f0d79b" strokeWidth="1.5" />
      <line x1="0" y1="0" x2="0" y2="-20" stroke="#f0d79b" strokeWidth="1.5" />
      <line x1="0" y1="0" x2="11" y2="8" stroke="#f0d79b" strokeWidth="1.5" />
    </g>
    <circle cx="210" cy="210" r="200" fill="none" stroke="#d6a64a" strokeWidth="0.7" opacity="0.35" />
  </svg>
);

export const LandingView: React.FC<LandingViewProps> = ({ projects, health, topics, demoSummary, onOpenProject, onCreated }) => {
  const [topic, setTopic] = useState('');
  const [format, setFormat] = useState<FormatId>('16:9');
  const [duration, setDuration] = useState(60);
  const [engine, setEngine] = useState<'auto' | 'builtin' | 'ollama'>('auto');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ollamaReady = Boolean(health?.ollama.available);
  const curatedTitles = useMemo(() => {
    const wanted = ['The Lost Library of Alexandria', 'The Mary Celeste', 'The Roanoke Colony', 'The Princes in the Tower', 'The Antikythera Mechanism'];
    const byTitle = new Map(topics.map((t) => [t.title, t]));
    return wanted.map((w) => byTitle.get(w) ?? { id: w, title: w, era: '', subtitle: '', minutes: 0 });
  }, [topics]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = topic.trim();
    if (clean.length < 3) {
      setError('Enter a historical topic, or pick one of the curated mysteries.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await api.createProject({ topic: clean, format, durationSec: clampDuration(duration), engine });
      onCreated(result.project);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the production');
    } finally {
      setSubmitting(false);
    }
  };

  const durationPresets = [
    { label: '30 s', value: 30 },
    { label: '60 s', value: 60 },
    { label: '3 min', value: 180 },
    { label: '10 min', value: 600 },
    { label: '30 min', value: 1800 },
  ];

  return (
    <div className="container">
      <section className="landing-hero">
        <div>
          <div className="eyebrow">ChronoMyst AI Studio · Local historical documentary production</div>
          <h1 className="hero-kicker">Uncover what time buried.</h1>
          <p className="hero-tagline">History has secrets. We uncover them.</p>
          <p className="hero-copy">
            Turn a historical mystery into a finished, narrated, cinematic 2D documentary — script, sourced fact-check, storyboard, characters, animated maps, narration, subtitles, music and MP4. Everything runs on your own computer, with no paid APIs and no generation credits.
          </p>
          <div className="hero-badges">
            <span>React · Remotion · SVG · GSAP</span>
            <span>Kokoro TTS · Whisper · FFmpeg</span>
            <span>16:9 &amp; 9:16 · 30 FPS</span>
            <span>Offline-first</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <AstrolabeArt />
          <div style={{ position: 'relative', zIndex: 2, maxWidth: 360 }}>
            <div className="eyebrow" style={{ color: 'var(--gold-light)' }}>Now in production</div>
            <div className="serif" style={{ fontSize: 29, lineHeight: 1.15, fontWeight: 600, color: 'var(--parchment)', margin: '6px 0 6px' }}>
              The Lost Library of Alexandria
            </div>
            <div style={{ fontSize: 12.5, color: '#b7c5d8', lineHeight: 1.55 }}>
              A 60-second historical mystery film, generated end-to-end by the ChronoMyst pipeline.
            </div>
          </div>
        </div>
      </section>

      <div className="panel form-panel" id="new-production">
        <div className="row row-between row-wrap" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="panel-title"><Icon name="spark" size={20} /> Start a new production</h2>
            <p className="panel-sub" style={{ marginBottom: 0 }}>Enter a historical mystery, unsolved event or ancient civilization. The local writer builds a sourced script and scene-by-scene storyboard.</p>
          </div>
          {demoSummary && (
            <Button variant="ghost" icon="play" onClick={() => onOpenProject(demoSummary.id)}>
              Open the 60-second demo film
            </Button>
          )}
        </div>

        <form onSubmit={submit} className="stack">
          <div className="field">
            <label className="field-label" htmlFor="topic-input">Historical topic</label>
            <div className="row">
              <input
                id="topic-input"
                className="input"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. The Lost Library of Alexandria"
                maxLength={160}
                autoComplete="off"
                style={{ fontSize: 15, padding: '13px 14px' }}
              />
              <Button type="submit" variant="gold" size="lg" icon={submitting ? undefined : 'spark'} loading={submitting}>
                {submitting ? 'Researching & writing…' : 'Create production'}
              </Button>
            </div>
            <div className="field-hint">Curated topics include a complete sourced dossier. Any other topic gets an honest open-research script — or an Ollama-written one when a local LLM is running.</div>
          </div>

          <div className="topic-chips">
            {curatedTitles.map((t, i) => (
              <button type="button" key={t.title} className={`chip ${topic === t.title ? 'active' : ''}`} onClick={() => setTopic(t.title)} title={t.era || undefined}>
                <Icon name={i === 0 ? 'spark' : 'clock'} size={13} />
                {t.title}
                {i === 0 && <span className="badge badge-gold" style={{ padding: '1px 6px', fontSize: 9 }}>Demo</span>}
              </button>
            ))}
          </div>

          <div className="grid-2">
            <div className="field">
              <span className="field-label">Video format</span>
              <div className="format-choice">
                {(['16:9', '9:16'] as FormatId[]).map((f) => (
                  <button type="button" key={f} className={`format-card ${format === f ? 'active' : ''}`} onClick={() => setFormat(f)}>
                    <span className="format-name">
                      <Icon name="film" size={15} />
                      {FORMATS[f].label}
                    </span>
                    <span className="format-meta">{FORMATS[f].width} × {FORMATS[f].height} · {FORMATS[f].ratio} · 30 FPS</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="duration-input">Target duration · 30 s to 30 min</label>
              <div className="duration-row">
                <input
                  id="duration-input"
                  className="input"
                  type="number"
                  min={MIN_DURATION_SEC}
                  max={MAX_DURATION_SEC}
                  step={5}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) || 0)}
                  onBlur={() => setDuration(clampDuration(duration))}
                />
                <span className="small muted">seconds · {formatClock(clampDuration(duration))}</span>
              </div>
              <div className="row row-sm row-wrap" style={{ marginTop: 3 }}>
                {durationPresets.map((p) => (
                  <button type="button" key={p.value} className={`chip ${clampDuration(duration) === p.value ? 'active' : ''}`} onClick={() => setDuration(p.value)} style={{ padding: '5px 10px', fontSize: 11.5 }}>
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label className="field-label" htmlFor="engine-select">Script writing engine</label>
              <select id="engine-select" className="select" value={engine} onChange={(e) => setEngine(e.target.value as 'auto' | 'builtin' | 'ollama')}>
                <option value="auto">Automatic — use Ollama when available, else built-in writer</option>
                <option value="builtin">Built-in research writer (fully offline)</option>
                <option value="ollama" disabled={!ollamaReady}>Ollama local LLM {ollamaReady ? (health?.ollama.models?.[0] ? `· ${health.ollama.models[0]}` : '· ready') : '· not detected'}</option>
              </select>
              <div className="field-hint">
                {ollamaReady
                  ? `Ollama is running locally${health?.ollama.models?.length ? ` with ${health.ollama.models.length} model(s)` : ''}. Writing never uses a paid API.`
                  : 'Ollama is not detected. The built-in research writer still produces sourced scripts. Install Ollama (free) to write scripts on any topic with a local LLM.'}
              </div>
            </div>
            <div className="field">
              <span className="field-label">Production pipeline</span>
              <div className="row row-wrap" style={{ gap: 6, paddingTop: 4 }}>
                {['Script', 'Fact-check', 'Storyboard', 'Kokoro narration', 'Whisper subtitles', 'Music & SFX', 'Remotion MP4'].map((s, i) => (
                  <React.Fragment key={s}>
                    <span className="badge badge-muted">{s}</span>
                    {i < 6 && <span className="muted" style={{ fontSize: 10 }}>→</span>}
                  </React.Fragment>
                ))}
              </div>
              <div className="field-hint">Audio and MP4 are generated on demand inside the studio after you review and edit the script.</div>
            </div>
          </div>

          {error && (
            <div className="notice notice-error"><Icon name="alert" size={16} /><span>{error}</span></div>
          )}
        </form>
      </div>

      <div className="recent-head">
        <div>
          <div className="eyebrow">Your studio</div>
          <h2>Recent productions</h2>
        </div>
        <span className="small muted">{projects.length} saved project{projects.length === 1 ? '' : 's'} · autosaved to <code>data/projects</code></span>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <Icon name="film" size={28} style={{ color: 'var(--gold)', marginBottom: 8 }} />
          <div>No productions yet. Pick a curated mystery above and press <strong>Create production</strong>.</div>
        </div>
      ) : (
        <div className="project-grid">
          {projects.map((p) => (
            <button type="button" key={p.id} className="project-card" onClick={() => onOpenProject(p.id)}>
              <div className="project-thumb">
                {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt="" loading="lazy" /> : <span>{p.format === '9:16' ? '9:16' : <BrandMark />}</span>}
              </div>
              <div className="row row-between row-top" style={{ gap: 8 }}>
                <div className="project-card-name">{p.name}</div>
                {p.isDemo && <span className="badge badge-gold" style={{ flexShrink: 0 }}>Demo</span>}
              </div>
              <div className="project-card-meta">
                <span>{p.format === '9:16' ? 'Shorts 9:16' : 'Long-form 16:9'}</span>
                <span>·</span>
                <span>{formatClock(p.durationSec)}</span>
                <span>·</span>
                <span>{p.sceneCount} scenes</span>
              </div>
              <div className="row row-between row-wrap">
                <span className={`badge ${p.status === 'rendered' ? 'badge-ok' : p.status === 'rendering' ? 'badge-warn' : p.status === 'error' ? 'badge-bad' : 'badge-muted'}`}>
                  {p.status === 'rendered' ? 'MP4 rendered' : p.status === 'rendering' ? `Rendering ${Math.round(p.renderProgress * 100)}%` : p.status === 'error' ? 'Render failed' : p.audioReady ? 'Audio ready' : 'Draft'}
                </span>
                <span className="tiny muted">Edited {formatDate(p.updatedAt)}</span>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="landing-foot">
        <span><Icon name="check" size={14} /> No accounts, no subscriptions, no generation credits</span>
        <span><Icon name="check" size={14} /> Kokoro narration runs locally</span>
        <span><Icon name="check" size={14} /> Original procedural music and sound effects</span>
        <span><Icon name="check" size={14} /> Windows, Linux and macOS</span>
      </div>
    </div>
  );
};
