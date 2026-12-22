import React, { useState } from 'react';
import type { FactCheckItem, SourceReference, Verdict } from '../../shared/types';
import { formatDate } from '../../shared/utils';
import { api } from '../lib/api';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import type { ViewProps } from '../views/types';

const VERDICT_META: Record<Verdict, { label: string; badge: 'ok' | 'warn' | 'blue' | 'bad'; icon: 'check' | 'alert' | 'info' | 'close' }> = {
  supported: { label: 'Supported', badge: 'ok', icon: 'check' },
  'partly-supported': { label: 'Partly supported', badge: 'warn', icon: 'alert' },
  uncertain: { label: 'Uncertain', badge: 'blue', icon: 'info' },
  unsupported: { label: 'Not supported', badge: 'bad', icon: 'close' },
};

const SOURCE_TYPE_LABEL: Record<string, string> = {
  encyclopedia: 'Encyclopedia',
  book: 'Book',
  museum: 'Museum',
  journal: 'Journal',
  archive: 'Archive',
  web: 'Web reference',
};

export const ResearchView: React.FC<ViewProps> = ({ project, health, replaceProject, notify, onNavigate }) => {
  const [running, setRunning] = useState(false);
  const [useOllama, setUseOllama] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const research = project.research;
  const ollamaReady = Boolean(health?.ollama.available);

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      // Make sure the server checks the latest narration edits, not an older autosave.
      await api.saveProject(project.id, project);
      const res = await api.research(project.id, useOllama && ollamaReady);
      replaceProject(res.project);
      const r = res.project.research;
      notify(r ? `Fact-check complete: ${r.supportedCount} of ${r.totalCount} checks supported or partly supported.` : 'Fact-check complete.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fact-check failed';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setRunning(false);
    }
  };

  const sourceById = new Map<string, SourceReference>((research?.sources ?? []).map((s) => [s.id, s]));
  const counts = research
    ? research.factChecks.reduce<Record<Verdict, number>>((acc, fc) => ({ ...acc, [fc.verdict]: (acc[fc.verdict] ?? 0) + 1 }), {
        supported: 0,
        'partly-supported': 0,
        uncertain: 0,
        unsupported: 0,
      })
    : null;

  return (
    <div className="research-grid">
      <div className="stack">
        <div className="panel">
          <div className="row row-between row-wrap" style={{ marginBottom: 10 }}>
            <div>
              <div className="eyebrow">Historical fact-check</div>
              <h3 className="panel-title" style={{ fontSize: 21, marginTop: 3 }}>Claims, verdicts &amp; sources</h3>
              <p className="panel-sub" style={{ marginBottom: 0 }}>
                {research
                  ? `Checked ${formatDate(research.checkedAt)} · engine: ${research.engine === 'ollama' ? 'Ollama + built-in source base' : 'built-in source base'}`
                  : 'No fact-check is stored for this production yet.'}
              </p>
            </div>
            <Button variant="gold" icon="refresh" loading={running} onClick={run}>
              {running ? 'Cross-checking…' : research ? 'Re-run fact-check' : 'Run fact-check'}
            </Button>
          </div>

          <div className="row row-wrap" style={{ marginBottom: 4 }}>
            <label className="checkbox" title={ollamaReady ? 'Ollama can re-word claims before they are checked' : 'Ollama is not running; the source base is used directly'}>
              <input type="checkbox" checked={useOllama && ollamaReady} disabled={!ollamaReady || running} onChange={(e) => setUseOllama(e.target.checked)} />
              Use Ollama when available {ollamaReady ? '(running)' : '(not detected)'}
            </label>
          </div>
          {error && <div className="notice notice-error" style={{ marginTop: 10 }}><Icon name="alert" size={15} /><span>{error}</span></div>}
          {research?.warnings && research.warnings.length > 0 && (
            <div className="notice notice-warn" style={{ marginTop: 10 }}>
              <Icon name="alert" size={15} />
              <div>{research.warnings.map((w, i) => <div key={i}>{w}</div>)}</div>
            </div>
          )}
        </div>

        {!research ? (
          <div className="empty-state">
            <Icon name="fact" size={30} style={{ color: 'var(--gold)', marginBottom: 8 }} />
            <div>Run a fact-check to see which claims in this script are supported by reference sources, which are partly supported, and which are legend or uncertain.</div>
          </div>
        ) : (
          <>
            <div className="panel">
              <div className="panel-title" style={{ fontSize: 18 }}><Icon name="info" size={18} /> Research summary</div>
              <p style={{ margin: '6px 0 0', lineHeight: 1.65, color: '#c4d0df', fontSize: 13.5 }}>{research.summary}</p>
              {counts && (
                <div className="fact-summary">
                  <div className="stat-card"><div className="stat-label">Supported</div><div className="stat-value" style={{ color: '#a5e0bb' }}>{counts.supported}</div></div>
                  <div className="stat-card"><div className="stat-label">Partly</div><div className="stat-value" style={{ color: '#f0cc8c' }}>{counts['partly-supported']}</div></div>
                  <div className="stat-card"><div className="stat-label">Uncertain</div><div className="stat-value" style={{ color: '#a9d1f4' }}>{counts.uncertain}</div></div>
                  <div className="stat-card"><div className="stat-label">Not supported</div><div className="stat-value" style={{ color: '#f1a69d' }}>{counts.unsupported}</div></div>
                </div>
              )}
            </div>

            <div className="stack">
              {research.factChecks.map((fc: FactCheckItem, index: number) => {
                const meta = VERDICT_META[fc.verdict] ?? VERDICT_META.uncertain;
                return (
                  <div className="fact-card" key={fc.id}>
                    <div className="fact-card-head">
                      <span className="fact-scene">Check {String(index + 1).padStart(2, '0')}{fc.sceneTitle ? ` · ${fc.sceneTitle}` : ''}</span>
                      <span className={`badge badge-${meta.badge}`}><Icon name={meta.icon} size={12} /> {meta.label}</span>
                    </div>
                    <div className="fact-claim">“{fc.claim}”</div>
                    <div className="fact-explain">{fc.explanation}</div>
                    {fc.sourceIds.length > 0 && (
                      <div className="fact-sources">
                        {fc.sourceIds.map((sid) => {
                          const s = sourceById.get(sid);
                          if (!s) return null;
                          return (
                            <a key={sid} className="fact-source-link" href={s.url} target="_blank" rel="noreferrer" title={`${s.publisher}${s.year ? ` · ${s.year}` : ''}`}>
                              <Icon name="external" size={11} />
                              {s.title.length > 44 ? `${s.title.slice(0, 42)}…` : s.title}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {research.facts.length > 0 && (
              <div className="panel">
                <div className="panel-title" style={{ fontSize: 18 }}><Icon name="script" size={18} /> Verified research notes</div>
                <p className="panel-sub">The factual building blocks behind the script. Each note links to its reference(s).</p>
                <div className="stack-sm">
                  {research.facts.map((fact) => (
                    <div className="row row-top" key={fact.id} style={{ gap: 10 }}>
                      <span style={{ color: 'var(--gold)', marginTop: 5 }}><Icon name="check" size={14} /></span>
                      <div>
                        <div style={{ fontSize: 13, lineHeight: 1.6, color: '#c9d4e2' }}>{fact.text}</div>
                        <div className="row row-sm row-wrap" style={{ marginTop: 4 }}>
                          {fact.sourceIds.map((sid) => {
                            const s = sourceById.get(sid);
                            if (!s) return null;
                            return (
                              <a key={sid} className="fact-source-link" href={s.url} target="_blank" rel="noreferrer">
                                <Icon name="external" size={11} />{s.publisher}{s.year ? `, ${s.year}` : ''}
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <aside className="sticky-side">
        <div className="panel" style={{ padding: 18 }}>
          <h3 className="panel-title" style={{ fontSize: 17 }}><Icon name="external" size={17} /> Sources ({research?.sources.length ?? 0})</h3>
          <p className="panel-sub">Every source opens in a new tab. Links point to public encyclopedias, museums, archives and publications.</p>
          {research && research.sources.length > 0 ? (
            <div className="source-list">
              {research.sources.map((s, i) => (
                <a key={s.id} className="source-row" href={s.url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                  <span className="source-no">{i + 1}</span>
                  <span className="grow">
                    <span className="source-title" style={{ display: 'block' }}>{s.title}</span>
                    <span className="source-meta" style={{ display: 'block' }}>{SOURCE_TYPE_LABEL[s.type] ?? s.type} · {s.publisher}{s.year ? ` · ${s.year}` : ''}</span>
                    {s.note && <span className="tiny muted" style={{ display: 'block', marginTop: 3, lineHeight: 1.45 }}>{s.note}</span>}
                    <span className="tiny" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4, color: 'var(--gold-light)' }}><Icon name="external" size={11} /> Open source</span>
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <div className="small muted">No sources are stored yet. Run the fact-check to build the reference list.</div>
          )}
        </div>

        <div className="panel" style={{ padding: 18 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>How verification works</div>
          <div className="small muted" style={{ lineHeight: 1.65 }}>
            Claims are split from the narration and compared with the curated source base. Verdicts are conservative: legend, popular embellishment and disputed details are marked partly supported, uncertain or not supported. Always read the linked sources before publishing.
          </div>
          <div className="stack-sm" style={{ marginTop: 12 }}>
            <Button variant="outline" icon="script" onClick={() => onNavigate('script')} block>Back to script</Button>
            <Button variant="ghost" icon="storyboard" onClick={() => onNavigate('storyboard')} block>Open storyboard</Button>
          </div>
        </div>
      </aside>
    </div>
  );
};
