import React from 'react';
import { formatBytes, formatClock, formatDate, wordCount } from '../../shared/utils';
import { audioFreshness, renderIsActive, renderStatusBadge, renderStatusLabel } from '../lib/status';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import type { ViewProps, WorkspaceTab } from './types';

interface Step {
  key: WorkspaceTab;
  icon: 'script' | 'fact' | 'storyboard' | 'audio' | 'render' | 'thumbnail';
  title: string;
  state: 'done' | 'stale' | 'pending' | 'active';
  desc: string;
}

export const OverviewView: React.FC<ViewProps> = ({ project, onNavigate }) => {
  const fresh = audioFreshness(project);
  const research = project.research;
  const renderActive = renderIsActive(project.render.status);
  const hasVideo = project.render.status === 'done' && Boolean(project.render.outputUrl);
  const words = project.scenes.reduce((n, s) => n + wordCount(s.narration), 0);
  const totalNarrationSec = project.audio.narration.reduce((n, c) => n + c.durationSec, 0);
  const chars = project.characters;

  const steps: Step[] = [
    {
      key: 'script',
      icon: 'script',
      title: 'Script & research dossier',
      state: project.scenes.length ? 'done' : 'pending',
      desc: project.script
        ? `${project.scenes.length} scenes · ${words} narration words · written by ${project.script.engine === 'ollama' ? `Ollama${project.script.model ? ` (${project.script.model})` : ''}` : 'the built-in research writer'}`
        : 'No script has been written yet.',
    },
    {
      key: 'research',
      icon: 'fact',
      title: 'Fact-check & sources',
      state: research ? (research.factChecks.length ? 'done' : 'stale') : 'pending',
      desc: research
        ? `${research.supportedCount} of ${research.totalCount} checks supported or partly supported · ${research.sources.length} references · checked ${formatDate(research.checkedAt)}`
        : 'No fact-check has run yet.',
    },
    {
      key: 'storyboard',
      icon: 'storyboard',
      title: 'Storyboard, characters & maps',
      state: project.scenes.length ? 'done' : 'pending',
      desc: `${project.scenes.length} animated scenes · ${chars.length} procedural characters · ${project.scenes.filter((s) => s.visual.map).length} map scene(s)`,
    },
    {
      key: 'audio',
      icon: 'audio',
      title: 'Narration, subtitles, music & SFX',
      state: fresh.fresh ? 'done' : project.audio.narration.length ? 'stale' : 'pending',
      desc: fresh.fresh
        ? `${project.audio.narration.length} Kokoro clips (${formatClock(totalNarrationSec)} speech) · ${project.audio.subtitles.length} subtitle cues via ${project.audio.subtitleMethod === 'whisper' ? 'Whisper' : 'timed script'} · original score`
        : fresh.reasons[0] ?? 'Audio has not been generated yet.',
    },
    {
      key: 'render',
      icon: 'render',
      title: 'MP4 render',
      state: renderActive ? 'active' : hasVideo ? 'done' : project.render.status === 'error' ? 'stale' : 'pending',
      desc: renderActive
        ? `${renderStatusLabel(project.render.status)} — ${Math.round(project.render.progress * 100)}%`
        : hasVideo
          ? `Rendered ${formatDate(project.render.completedAt)} · ${project.width}×${project.height} · ${formatBytes(project.render.sizeBytes)}${project.render.gl && project.render.gl !== 'auto' ? ` · ${project.render.gl}` : ''}`
          : project.render.status === 'error'
            ? project.render.error ?? 'The last render failed.'
            : 'Not rendered yet. The renderer creates the MP4 with FFmpeg.',
    },
    {
      key: 'thumbnail',
      icon: 'thumbnail',
      title: 'Thumbnail',
      state: project.thumbnail ? 'done' : 'pending',
      desc: project.thumbnail ? `Saved “${project.thumbnail.title}” (${project.thumbnail.layout}) on ${formatDate(project.thumbnail.savedAt)}` : 'No saved thumbnail yet. Design one in the Thumbnail studio.',
    },
  ];

  return (
    <div className="stack">
      {project.warnings && project.warnings.length > 0 && (
        <div className="notice notice-warn">
          <Icon name="alert" size={16} />
          <div>
            <strong>Notes from the writer</strong>
            {project.warnings.map((w, i) => <div key={i}>{w}</div>)}
          </div>
        </div>
      )}

      <div className="overview-grid">
        <div className="stat-card">
          <div className="stat-label">Timeline length</div>
          <div className="stat-value">{formatClock(project.durationSec)}</div>
          <div className="stat-note">Target {formatClock(project.targetDurationSec)} · {project.width}×{project.height} · {project.fps} FPS</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Scenes</div>
          <div className="stat-value">{project.scenes.length}</div>
          <div className="stat-note">{chars.length} characters · {project.scenes.filter((s) => s.template === 'map').length} map scene(s)</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Narration</div>
          <div className="stat-value">{words} words</div>
          <div className="stat-note">
            {project.audio.narration.length ? `${formatClock(totalNarrationSec)} of speech · voice ${project.audio.voice}` : 'Narration not generated yet'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Fact-check</div>
          <div className="stat-value">{research ? `${research.supportedCount}/${research.totalCount}` : '—'}</div>
          <div className="stat-note">{research ? `supported or partly supported · ${research.sources.length} sources` : 'No research check yet'}</div>
        </div>
      </div>

      <div className="overview-main">
        <div className="panel" style={{ padding: 18 }}>
          <div className="row row-between row-wrap" style={{ marginBottom: 12 }}>
            <div>
              <div className="eyebrow">Finished film</div>
              <h3 className="display" style={{ margin: '3px 0 0', fontSize: 20, fontWeight: 600 }}>{project.name}</h3>
            </div>
            {project.render.status !== 'idle' && (
              <span className={`badge badge-${renderStatusBadge(project.render.status)}`}>
                {renderActive && <Icon name="loader" size={12} className="spin" />}
                {renderStatusLabel(project.render.status)}{renderActive ? ` · ${Math.round(project.render.progress * 100)}%` : ''}
              </span>
            )}
          </div>

          {hasVideo ? (
            <div className="hero-film-card">
              <video controls preload="metadata" poster={project.thumbnail?.imageUrl} src={project.render.outputUrl} style={{ width: '100%', display: 'block', maxHeight: '62vh', background: '#000' }}>
                Your browser cannot play this MP4. Download it from the Render tab.
              </video>
            </div>
          ) : (
            <div className="hero-film-card">
              {project.thumbnail ? (
                <img src={project.thumbnail.imageUrl} alt="Saved thumbnail for this production" />
              ) : (
                <div className="hero-film-placeholder">
                  <Icon name="film" size={34} />
                  <div>
                    <strong className="display" style={{ fontSize: 18, color: 'var(--parchment)', display: 'block', marginBottom: 4 }}>No film rendered yet</strong>
                    Generate the narration and music, then render the MP4 in the studio.
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="row row-wrap" style={{ marginTop: 14 }}>
            {hasVideo && (
              <>
                <a className="btn btn-gold" href={project.render.outputUrl} download={`${project.id}.mp4`}><Icon name="download" size={16} /> Download MP4</a>
                <Button variant="outline" icon="render" onClick={() => onNavigate('render')}>Re-render / options</Button>
              </>
            )}
            {!hasVideo && (
              <>
                {!fresh.fresh && <Button variant="gold" icon="audio" onClick={() => onNavigate('audio')}>{project.audio.narration.length ? 'Refresh narration & music' : 'Generate narration & music'}</Button>}
                <Button variant={fresh.fresh ? 'gold' : 'outline'} icon="render" onClick={() => onNavigate('render')}>{fresh.fresh ? 'Render MP4' : 'Open render settings'}</Button>
                <Button variant="outline" icon="thumbnail" onClick={() => onNavigate('thumbnail')}>Thumbnail studio</Button>
              </>
            )}
          </div>
        </div>

        <div className="stack">
          <div className="panel" style={{ padding: 18 }}>
            <div className="panel-title" style={{ fontSize: 17 }}><Icon name="info" size={18} /> Production brief</div>
            <p className="serif" style={{ fontSize: 19, lineHeight: 1.45, color: 'var(--parchment)', margin: '6px 0 10px' }}>{project.script?.logline || project.tagline}</p>
            <div className="stack-sm">
              <div className="row row-between"><span className="small muted">Topic</span><span className="small" style={{ textAlign: 'right' }}>{project.topic}</span></div>
              <div className="row row-between"><span className="small muted">Era</span><span className="small" style={{ textAlign: 'right' }}>{project.era || '—'}</span></div>
              <div className="row row-between"><span className="small muted">Format</span><span className="small">{project.format === '9:16' ? 'YouTube Shorts · 1080×1920' : 'YouTube long-form · 1920×1080'}</span></div>
              <div className="row row-between"><span className="small muted">Saved</span><span className="small">{formatDate(project.updatedAt)}</span></div>
            </div>
          </div>

          {research && (
            <div className="panel" style={{ padding: 18 }}>
              <div className="row row-between" style={{ marginBottom: 10 }}>
                <div className="panel-title" style={{ fontSize: 17, margin: 0 }}><Icon name="fact" size={18} /> Key sources</div>
                <Button size="sm" variant="outline" onClick={() => onNavigate('research')}>Open fact-check</Button>
              </div>
              <div className="source-list">
                {research.sources.slice(0, 4).map((s, i) => (
                  <a key={s.id} className="source-row" href={s.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                    <span className="source-no">{i + 1}</span>
                    <span>
                      <span className="source-title" style={{ display: 'block' }}>{s.title}</span>
                      <span className="source-meta" style={{ display: 'block' }}>{s.publisher}{s.year ? ` · ${s.year}` : ''}</span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <h3 className="panel-title"><Icon name="overview" size={19} /> Pipeline checklist</h3>
        <p className="panel-sub">Each stage saves automatically. You can move back and forth at any time; edits mark dependent audio and renders as needing a refresh.</p>
        <div className="pipeline">
          {steps.map((step) => (
            <div key={step.key} className={`pipeline-step ${step.state === 'done' ? 'done' : step.state === 'stale' ? 'stale' : ''}`}>
              <span className="step-icon"><Icon name={step.icon} size={19} /></span>
              <div className="step-body">
                <div className="step-title">
                  {step.title}
                  {step.state === 'done' && <span className="badge badge-ok">Ready</span>}
                  {step.state === 'active' && <span className="badge badge-warn"><Icon name="loader" size={11} className="spin" /> In progress</span>}
                  {step.state === 'stale' && <span className="badge badge-warn">Needs refresh</span>}
                  {step.state === 'pending' && <span className="badge badge-muted">Not started</span>}
                </div>
                <div className="step-desc">{step.desc}</div>
              </div>
              <Button size="sm" variant={step.state === 'done' ? 'outline' : 'ghost'} onClick={() => onNavigate(step.key)}>
                {step.state === 'pending' || step.state === 'stale' ? 'Start' : 'Open'}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
