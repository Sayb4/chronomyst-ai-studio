import React, { useEffect, useRef, useState } from 'react';
import type { GlMode } from '../../shared/types';
import { formatBytes, formatDate } from '../../shared/utils';
import { api } from '../lib/api';
import { audioFreshness, renderIsActive, renderStatusBadge, renderStatusLabel } from '../lib/status';
import { Button } from './Button';
import { Icon } from './Icon';
import type { ViewProps } from '../views/types';

const GL_OPTIONS: { value: GlMode; label: string; note: string }[] = [
  { value: 'auto', label: 'Auto — let Chromium choose', note: 'Uses the best backend Chromium detects. Good default on most systems.' },
  { value: 'angle', label: 'ANGLE — Windows AMD / GPU preferred', note: 'Uses Direct3D through ANGLE. Recommended for AMD and NVIDIA GPUs on Windows.' },
  { value: 'swangle', label: 'SwiftShader on ANGLE — CPU fallback', note: 'Software rendering for unstable drivers or no GPU. Slower but very reliable.' },
  { value: 'vulkan', label: 'Vulkan — where supported', note: 'Uses Vulkan when the GPU driver exposes it.' },
  { value: 'swiftshader', label: 'SwiftShader — CPU fallback', note: 'Pure software GL backend.' },
];

export const RenderView: React.FC<ViewProps> = ({ project, health, replaceProject, notify, refreshHealth, onNavigate }) => {
  const settings = health?.settings;
  const [gl, setGl] = useState<GlMode>(project.render.gl as GlMode || settings?.defaultGl || 'auto');
  const [concurrency, setConcurrency] = useState<number>(project.render.concurrency || settings?.defaultConcurrency || 1);
  const [force, setForce] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    setGl((project.render.gl as GlMode) || settings?.defaultGl || 'auto');
    setConcurrency(project.render.concurrency || settings?.defaultConcurrency || 1);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const active = renderIsActive(project.render.status);
  const fresh = audioFreshness(project);
  const pct = Math.round((project.render.progress || 0) * 100);
  const logs = project.render.logs ?? [];
  const done = project.render.status === 'done' && Boolean(project.render.outputUrl);
  const failed = project.render.status === 'error';

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs.length]);

  const startRender = async () => {
    if (active) return;
    setStarting(true);
    setError(null);
    try {
      // Persist the latest storyboard, characters and script edits before the renderer snapshots the project.
      await api.saveProject(project.id, project);
      const res = await api.render(project.id, { gl, concurrency, force });
      replaceProject(res.project);
      notify(res.alreadyRunning ? 'A render is already running for this production.' : 'Render queued. Progress and logs update live.', 'success');
      refreshHealth();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not start the render';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setStarting(false);
    }
  };

  const glNote = GL_OPTIONS.find((g) => g.value === gl)?.note;

  return (
    <div className="stack">
      {failed && (
        <div className="notice notice-error">
          <Icon name="alert" size={16} />
          <div>
            <strong>Render failed</strong>
            <div>{project.render.error || 'The renderer stopped before writing the MP4.'}</div>
            <div style={{ marginTop: 4 }}>Try a different renderer backend: <strong>ANGLE</strong> for an AMD GPU on Windows, or <strong>SwiftShader on ANGLE</strong> for CPU rendering. Check that Kokoro and FFmpeg are available in Settings.</div>
          </div>
        </div>
      )}
      {error && <div className="notice notice-error"><Icon name="alert" size={16} /><span>{error}</span></div>}

      <div className="render-grid">
        <div className="stack">
          <div className="panel">
            <div className="row row-between row-wrap" style={{ marginBottom: 12 }}>
              <div>
                <div className="eyebrow">Final output</div>
                <h3 className="panel-title" style={{ fontSize: 21, marginTop: 3 }}><Icon name="render" size={20} /> MP4 render</h3>
                <p className="panel-sub" style={{ marginBottom: 0 }}>
                  {project.format === '9:16' ? 'YouTube Shorts · 1080×1920 (9:16)' : 'YouTube long-form · 1920×1080 (16:9)'} · {project.fps} FPS · H.264 video + AAC audio
                </p>
              </div>
              <span className={`badge badge-${renderStatusBadge(project.render.status)}`}>
                {active && <Icon name="loader" size={12} className="spin" />}
                {renderStatusLabel(project.render.status)}{active ? ` · ${pct}%` : ''}
              </span>
            </div>

            <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div className="progress-fill" style={{ width: `${Math.max(active || done ? 2 : 0, Math.min(100, pct))}%` }} />
            </div>
            <div className="row row-between row-wrap" style={{ marginTop: 8 }}>
              <span className="small muted">
                {active
                  ? project.render.status === 'preparing-audio'
                    ? 'Checking and refreshing narration, subtitles and music…'
                    : project.render.status === 'bundling'
                      ? 'Bundling the Remotion film…'
                      : project.render.status === 'encoding'
                        ? 'Encoding the MP4 with FFmpeg…'
                        : 'Rendering frames in headless Chromium…'
                  : done
                    ? 'Render complete. The finished MP4 is ready to play and download.'
                    : 'Ready to render.'}
              </span>
              <span className="small gold"><strong>{pct}%</strong></span>
            </div>

            {!fresh.fresh && !active && (
              <div className="notice notice-warn" style={{ marginTop: 12 }}>
                <Icon name="alert" size={16} />
                <div>
                  <strong>The renderer will refresh stale audio first.</strong>
                  <div>{fresh.reasons[0]}</div>
                  <div style={{ marginTop: 4 }}>This needs the local Kokoro server. You can also refresh audio yourself on the Audio tab before rendering.</div>
                </div>
              </div>
            )}
            {!health?.kokoro.available && !active && (
              <div className="notice notice-warn" style={{ marginTop: 12 }}>
                <Icon name="alert" size={16} />
                <span>Kokoro is not reachable right now{health?.kokoro.detail ? ` (${health.kokoro.detail})` : ''}. Start <code>start-kokoro.bat</code> (Windows) or <code>.venv/bin/python tools/kokoro_server.py</code> before rendering, unless the audio is already fresh.</span>
              </div>
            )}

            {logs.length > 0 && (
              <>
                <div className="row row-between" style={{ marginTop: 14, marginBottom: 6 }}>
                  <span className="field-label">Render log</span>
                  <span className="tiny muted">last {Math.min(logs.length, 120)} lines</span>
                </div>
                <pre className="log-box" ref={logRef}>{logs.slice(-120).join('\n')}</pre>
              </>
            )}
          </div>

          {done && project.render.outputUrl && (
            <div className="panel" style={{ padding: 16 }}>
              <div className="row row-between row-wrap" style={{ marginBottom: 10 }}>
                <h3 className="panel-title" style={{ fontSize: 19, margin: 0 }}><Icon name="film" size={19} /> Finished film</h3>
                <a className="btn btn-gold btn-sm" href={project.render.outputUrl} download={`${project.id}.mp4`}><Icon name="download" size={14} /> Download MP4</a>
              </div>
              <div className="video-result">
                <video controls preload="metadata" poster={project.thumbnail?.imageUrl} src={project.render.outputUrl}>
                  Your browser cannot play this MP4. Use the download button above.
                </video>
                <div className="result-meta">
                  <span><strong>Resolution:</strong> {project.width}×{project.height}</span>
                  <span><strong>Frame rate:</strong> {project.fps} FPS</span>
                  <span><strong>Timeline:</strong> {project.durationSec.toFixed(1)} s</span>
                  <span><strong>File size:</strong> {formatBytes(project.render.sizeBytes)}</span>
                  <span><strong>Backend:</strong> {project.render.gl || 'auto'}</span>
                  <span><strong>Concurrency:</strong> {project.render.concurrency ?? concurrency}</span>
                  <span><strong>Completed:</strong> {formatDate(project.render.completedAt)}</span>
                </div>
              </div>
              <div className="row row-wrap row-sm" style={{ marginTop: 12 }}>
                <Button variant="outline" icon="thumbnail" onClick={() => onNavigate('thumbnail')}>Create a thumbnail</Button>
                <Button variant="ghost" icon="play" onClick={() => onNavigate('overview')}>Open overview</Button>
              </div>
            </div>
          )}

          {done && !project.render.outputUrl && (
            <div className="notice notice-warn"><Icon name="alert" size={16} /><span>The render finished but no video URL was stored. Render again.</span></div>
          )}
        </div>

        <aside className="sticky-side">
          <div className="panel" style={{ padding: 18 }}>
            <h3 className="panel-title" style={{ fontSize: 17 }}><Icon name="render" size={18} /> Render settings</h3>
            <p className="panel-sub">The film is bundled with Remotion, rendered frame by frame in a local headless Chromium, and encoded with FFmpeg.</p>
            <div className="stack-sm">
              <div className="field">
                <label className="field-label" htmlFor="render-gl">Renderer backend (GL)</label>
                <select id="render-gl" className="select" value={gl} disabled={active || starting} onChange={(e) => setGl(e.target.value as GlMode)}>
                  {GL_OPTIONS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select>
                <div className="field-hint">{glNote}</div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="render-concurrency">Parallel browser tabs · {concurrency}</label>
                <input id="render-concurrency" className="range" type="range" min={1} max={8} step={1} value={Math.min(8, Math.max(1, concurrency))} disabled={active || starting} onChange={(e) => setConcurrency(Number(e.target.value))} />
                <div className="field-hint">More tabs render faster if the CPU has free cores and you have enough RAM. On an 8 GB machine, keep this at 1–2. Each frame is rendered deterministically, so output is identical.</div>
              </div>
              <label className="checkbox">
                <input type="checkbox" checked={force} disabled={active || starting} onChange={(e) => setForce(e.target.checked)} />
                Re-render even if a finished MP4 already exists
              </label>
              <Button variant="gold" icon="render" loading={starting} disabled={active || starting || project.scenes.length === 0} onClick={startRender} block size="lg">
                {active ? `Rendering… ${pct}%` : done ? 'Render again' : 'Render MP4'}
              </Button>
              {active && <div className="field-hint">Keep this page open. Progress updates automatically; you can keep editing other productions, but this production stays locked until the render ends.</div>}
              {project.scenes.length === 0 && <div className="notice notice-warn"><Icon name="alert" size={15} /><span>Add scenes to the storyboard before rendering.</span></div>}
            </div>
          </div>

          <div className="panel" style={{ padding: 18 }}>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Output path</div>
            <code className="code-line">data/projects/{project.id}/renders/film.mp4</code>
            <div className="field-hint" style={{ marginTop: 8 }}>The file also plays at <code>{project.render.outputUrl ? `/media/projects/${project.id}/renders/film.mp4` : `/media/projects/${project.id}/renders/film.mp4`}</code>.</div>
            <hr className="divider" />
            <div className="field-hint">
              <strong>AMD GPU / CPU tips</strong>
              <div style={{ marginTop: 4 }}>· Windows + AMD GPU: pick <strong>ANGLE</strong>.</div>
              <div>· Driver error or black frames: pick <strong>SwiftShader on ANGLE</strong> (CPU).</div>
              <div>· Low memory: use 1 parallel tab.</div>
              <div>· Rendering time grows with duration and resolution; a 60 s film takes a few minutes on a small CPU.</div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
