import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BatchJob, FormatId, GlMode, HealthInfo } from '../../shared/types';
import { FORMATS, MAX_DURATION_SEC, MIN_DURATION_SEC } from '../../shared/types';
import { clampDuration, formatClock, formatDate } from '../../shared/utils';
import { api } from '../lib/api';
import { voiceOptions } from '../lib/status';
import { Button } from './Button';
import { Icon } from './Icon';
import type { Notify } from '../views/types';

interface BatchViewProps {
  health: HealthInfo | null;
  notify: Notify;
  onOpenProject: (id: string) => void;
  refreshProjects: () => void;
}

const ITEM_STATUS: Record<string, { label: string; badge: 'muted' | 'warn' | 'blue' | 'ok' | 'bad' | 'gold' }> = {
  queued: { label: 'Queued', badge: 'muted' },
  generating: { label: 'Writing script', badge: 'warn' },
  audio: { label: 'Generating audio', badge: 'warn' },
  rendering: { label: 'Rendering MP4', badge: 'warn' },
  done: { label: 'Done', badge: 'ok' },
  error: { label: 'Error', badge: 'bad' },
  skipped: { label: 'Skipped', badge: 'muted' },
};

const JOB_STATUS: Record<string, { label: string; badge: 'muted' | 'warn' | 'ok' | 'bad' | 'blue' }> = {
  queued: { label: 'Queued', badge: 'muted' },
  running: { label: 'Running', badge: 'warn' },
  done: { label: 'Finished', badge: 'ok' },
  error: { label: 'Finished with errors', badge: 'bad' },
};

function parseTopics(input: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input.split(/\r?\n|;|,(?![^()]*\))/)) {
    const t = raw.trim().replace(/^[-*•\d.\s]+/, '').trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out.slice(0, 8);
}

export const BatchView: React.FC<BatchViewProps> = ({ health, notify, onOpenProject, refreshProjects }) => {
  const [topicsText, setTopicsText] = useState('');
  const [format, setFormat] = useState<FormatId>('16:9');
  const [duration, setDuration] = useState(60);
  const [render, setRender] = useState(true);
  const [gl, setGl] = useState<GlMode>('auto');
  const [voice, setVoice] = useState(health?.settings.defaultVoice || 'bm_george');
  const [speed, setSpeed] = useState(health?.settings.defaultSpeed || 0.9);
  const [jobs, setJobs] = useState<BatchJob[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const previousStatuses = useRef<Map<string, string>>(new Map());
  const settingsApplied = useRef(false);

  const topics = useMemo(() => parseTopics(topicsText), [topicsText]);
  const voices = [...new Set([voice, ...voiceOptions(health)])];

  useEffect(() => {
    if (!settingsApplied.current && health?.settings) {
      settingsApplied.current = true;
      setGl(health.settings.defaultGl || 'auto');
      setVoice(health.settings.defaultVoice || 'bm_george');
      setSpeed(health.settings.defaultSpeed || 0.9);
    }
  }, [health?.settings]);

  const loadJobs = async (silent = false) => {
    try {
      const res = await api.batches();
      // Notify when a job finishes while this view is open.
      for (const job of res.jobs) {
        const prev = previousStatuses.current.get(job.id);
        if (prev && prev !== job.status && (job.status === 'done' || job.status === 'error') && !silent) {
          notify(
            job.status === 'done' ? 'Batch production finished. All items are ready.' : 'Batch production finished with one or more errors.',
            job.status === 'done' ? 'success' : 'warn',
          );
          refreshProjects();
        }
        previousStatuses.current.set(job.id, job.status);
      }
      setJobs(res.jobs);
    } catch (err) {
      if (!silent) setError(err instanceof Error ? err.message : 'Could not load batch jobs');
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    void loadJobs(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const anyActive = jobs.some((j) => j.status === 'queued' || j.status === 'running');

  useEffect(() => {
    if (!anyActive) return;
    const timer = window.setInterval(() => { void loadJobs(false); }, 1800);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anyActive]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topics.length === 0) {
      setError('Add at least one historical topic. Put one topic on each line.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createBatch({
        topics,
        format,
        durationSec: clampDuration(duration),
        voice,
        speed,
        gl,
        concurrency: health?.settings.defaultConcurrency ?? 1,
        render,
      });
      previousStatuses.current.set(res.job.id, res.job.status);
      setJobs((prev) => [res.job, ...prev.filter((j) => j.id !== res.job.id)]);
      setExpanded((prev) => ({ ...prev, [res.job.id]: true }));
      setTopicsText('');
      notify(`Batch started with ${res.job.items.length} topic${res.job.items.length === 1 ? '' : 's'}. Jobs run one after another; you can keep working.`, 'success');
      refreshProjects();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not start the batch';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="stack">
      <div className="notice notice-info">
        <Icon name="info" size={16} />
        <span>Batch production writes a script, fact-check and storyboard for every topic, generates narration, music and subtitles, and — when “Render MP4” is on — renders each film automatically. Items run in order and reuse the same renderer. Up to 8 topics per batch.</span>
      </div>

      <div className="batch-grid">
        <form className="panel" onSubmit={submit}>
          <div className="eyebrow">Queue</div>
          <h3 className="panel-title" style={{ fontSize: 21, marginTop: 3 }}><Icon name="batch" size={20} /> New batch production</h3>
          <p className="panel-sub">List the historical mysteries to produce. One per line, or separate with commas or semicolons.</p>
          <div className="stack-sm">
            <div className="field">
              <label className="field-label" htmlFor="batch-topics">Topics ({topics.length}/8)</label>
              <textarea
                id="batch-topics"
                className="textarea"
                style={{ minHeight: 128, fontFamily: 'var(--font-serif)', fontSize: 17, lineHeight: 1.5, color: 'var(--parchment)' }}
                value={topicsText}
                onChange={(e) => setTopicsText(e.target.value)}
                placeholder={'The Mary Celeste\nThe Roanoke Colony\nThe Princes in the Tower'}
              />
              <div className="field-hint">Curated topics use the built-in sourced dossiers. Other topics use the open-research template (or Ollama when running).</div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="field-label" htmlFor="batch-format">Format</label>
                <select id="batch-format" className="select" value={format} onChange={(e) => setFormat(e.target.value as FormatId)}>
                  <option value="16:9">16:9 · 1920×1080 long-form</option>
                  <option value="9:16">9:16 · 1080×1920 Shorts</option>
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="batch-duration">Duration per film (seconds)</label>
                <input
                  id="batch-duration"
                  className="input"
                  type="number"
                  min={MIN_DURATION_SEC}
                  max={MAX_DURATION_SEC}
                  step={5}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) || 0)}
                  onBlur={() => setDuration(clampDuration(duration))}
                />
                <div className="field-hint">30 s – 30 min · currently {formatClock(clampDuration(duration))} · {FORMATS[format].width}×{FORMATS[format].height}</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="field-label" htmlFor="batch-voice">Kokoro voice</label>
                <select id="batch-voice" className="select" value={voice} onChange={(e) => setVoice(e.target.value)}>
                  {voices.map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="batch-speed">Narration speed · {speed.toFixed(2)}×</label>
                <input id="batch-speed" className="range" type="range" min={0.7} max={1.3} step={0.01} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
              </div>
            </div>

            <div className="grid-2">
              <div className="field">
                <label className="field-label" htmlFor="batch-gl">Renderer backend</label>
                <select id="batch-gl" className="select" value={gl} onChange={(e) => setGl(e.target.value as GlMode)}>
                  <option value="auto">Auto</option>
                  <option value="angle">ANGLE — AMD / GPU</option>
                  <option value="swangle">SwiftShader on ANGLE — CPU</option>
                  <option value="vulkan">Vulkan</option>
                  <option value="swiftshader">SwiftShader — CPU</option>
                </select>
              </div>
              <div className="field">
                <span className="field-label">Steps</span>
                <label className="checkbox" style={{ paddingTop: 8 }}>
                  <input type="checkbox" checked={render} onChange={(e) => setRender(e.target.checked)} />
                  Render MP4 for each film (needs Kokoro + FFmpeg)
                </label>
              </div>
            </div>

            {!health?.kokoro.available && render && (
              <div className="notice notice-warn"><Icon name="alert" size={15} /><span>Kokoro is not reachable right now. Turn off “Render MP4” to only build scripts and storyboards, or start Kokoro before the batch reaches the audio step.</span></div>
            )}
            {error && <div className="notice notice-error"><Icon name="alert" size={15} /><span>{error}</span></div>}

            <Button type="submit" variant="gold" size="lg" icon="batch" loading={submitting} disabled={submitting || (anyActive && jobs.some((j) => j.status === 'running' && j.items.some((i) => i.status === 'rendering')))} block>
              {submitting ? 'Starting batch…' : `Start batch${topics.length ? ` · ${topics.length} film${topics.length === 1 ? '' : 's'}` : ''}`}
            </Button>
            {anyActive && <div className="field-hint">A batch is running. New batches are queued and start automatically after it finishes.</div>}
          </div>
        </form>

        <div className="stack">
          <div className="row row-between row-wrap">
            <div>
              <div className="eyebrow">History</div>
              <h3 className="display" style={{ fontSize: 21, fontWeight: 600, margin: '3px 0 0' }}>Batch jobs</h3>
            </div>
            <Button size="sm" variant="outline" icon="refresh" onClick={() => { void loadJobs(false); refreshProjects(); }}>Refresh</Button>
          </div>

          {loadingJobs ? (
            <div className="panel"><div className="loading-block"><Icon name="loader" size={22} className="spin" /><span>Loading batch jobs…</span></div></div>
          ) : jobs.length === 0 ? (
            <div className="empty-state">
              <Icon name="batch" size={30} style={{ color: 'var(--gold)', marginBottom: 8 }} />
              <div>No batch jobs yet. Add topics on the left and start your first batch.</div>
            </div>
          ) : (
            jobs.map((job) => {
              const js = JOB_STATUS[job.status] ?? JOB_STATUS.queued;
              const open = expanded[job.id] !== false;
              const doneItems = job.items.filter((i) => i.status === 'done').length;
              return (
                <div className="batch-job" key={job.id}>
                  <div className="row row-between row-wrap" style={{ gap: 8 }}>
                    <div>
                      <div className="row row-sm row-wrap">
                        <span className={`badge badge-${js.badge}`}>{job.status === 'running' && <Icon name="loader" size={11} className="spin" />}{js.label}</span>
                        <span className="badge badge-gold">{doneItems}/{job.items.length} done</span>
                      </div>
                      <div className="audio-clip-title" style={{ marginTop: 6 }}>{job.items.map((i) => i.topic).slice(0, 2).join(' · ')}{job.items.length > 2 ? ` · +${job.items.length - 2} more` : ''}</div>
                      <div className="audio-clip-meta">Started {formatDate(job.createdAt)} · {job.options.format} · {formatClock(job.options.durationSec)} each · voice {job.options.voice} · {job.options.render ? 'render MP4' : 'no render'} · {job.options.gl}</div>
                    </div>
                    <Button size="sm" variant="outline" icon={open ? 'up' : 'down'} onClick={() => setExpanded((prev) => ({ ...prev, [job.id]: !open }))}>{open ? 'Hide items' : 'Show items'}</Button>
                  </div>

                  {open && (
                    <div className="stack-sm" style={{ marginTop: 12 }}>
                      {job.items.map((item, idx) => {
                        const meta = ITEM_STATUS[item.status] ?? ITEM_STATUS.queued;
                        return (
                          <div className="batch-item" key={item.id}>
                            <span className="clip-no" style={{ width: 26, height: 26, borderRadius: 8, display: 'grid', placeItems: 'center', background: 'rgba(214,166,74,0.1)', color: 'var(--gold-light)', fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{idx + 1}</span>
                            <div className="grow" style={{ minWidth: 160 }}>
                              <div className="batch-item-title">{item.title || item.topic}</div>
                              <div className="batch-item-sub">{item.error ? item.error : `${item.topic}${item.projectId ? ` · project ${item.projectId}` : ''}`}</div>
                            </div>
                            <span className={`badge badge-${meta.badge}`}>{item.status === 'rendering' || item.status === 'generating' || item.status === 'audio' ? <Icon name="loader" size={11} className="spin" /> : null}{meta.label}{item.status === 'rendering' ? ` ${Math.round(item.progress * 100)}%` : ''}</span>
                            {item.status === 'rendering' && (
                              <div className="batch-item-progress"><i style={{ width: `${Math.max(3, Math.round(item.progress * 100))}%` }} /></div>
                            )}
                            {item.projectId && (
                              <Button size="sm" variant="outline" icon="storyboard" onClick={() => onOpenProject(item.projectId!)}>Open</Button>
                            )}
                            {item.videoUrl && (
                              <a className="btn btn-gold btn-sm" href={item.videoUrl} target="_blank" rel="noreferrer" download><Icon name="download" size={13} /> MP4</a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
