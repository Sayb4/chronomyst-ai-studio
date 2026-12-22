import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { HealthInfo, Project, ProjectSummary } from '../shared/types';
import { formatClock } from '../shared/utils';
import { api } from './lib/api';
import { audioFreshness, renderIsActive, renderStatusBadge, renderStatusLabel } from './lib/status';
import { Button } from './components/Button';
import { Icon, type IconName } from './components/Icon';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { SettingsModal } from './components/SettingsModal';
import { LandingView } from './components/LandingView';
import { BatchView } from './components/BatchView';
import { OverviewView } from './views/OverviewView';
import { ScriptView } from './components/ScriptView';
import { ResearchView } from './components/ResearchView';
import { StoryboardView } from './components/StoryboardView';
import { CharactersView } from './components/CharactersView';
import { AudioView } from './components/AudioView';
import { RenderView } from './components/RenderView';
import { ThumbnailView } from './components/ThumbnailView';
import type { AppView, Notify, NotifyKind, ViewProps, WorkspaceTab } from './views/types';

interface TopicInfo {
  id: string;
  title: string;
  era: string;
  subtitle: string;
  minutes: number;
}

interface Toast {
  id: number;
  message: string;
  kind: NotifyKind;
}

const TABS: { key: WorkspaceTab; label: string; icon: IconName }[] = [
  { key: 'overview', label: 'Overview', icon: 'overview' },
  { key: 'script', label: 'Script', icon: 'script' },
  { key: 'research', label: 'Fact-check', icon: 'fact' },
  { key: 'storyboard', label: 'Storyboard', icon: 'storyboard' },
  { key: 'characters', label: 'Characters', icon: 'characters' },
  { key: 'audio', label: 'Audio', icon: 'audio' },
  { key: 'render', label: 'Render', icon: 'render' },
  { key: 'thumbnail', label: 'Thumbnail', icon: 'thumbnail' },
];

type SaveState = 'saved' | 'saving' | 'unsaved' | 'error';

export const App: React.FC = () => {
  const [view, setView] = useState<AppView>('dashboard');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [topics, setTopics] = useState<TopicInfo[]>([]);
  const [project, setProject] = useState<Project | null>(null);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingProject, setLoadingProject] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [saveRequest, setSaveRequest] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>('saved');

  const projectRef = useRef<Project | null>(null);
  projectRef.current = project;
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const pendingRef = useRef(false);
  const saveTokenRef = useRef(0);
  const lastRenderStatusRef = useRef<string>('idle');
  const toastIdRef = useRef(0);

  const notify = useCallback<Notify>((message, kind = 'info') => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), kind === 'error' ? 10000 : 6000);
  }, []);

  const refreshHealth = useCallback(async (force = false) => {
    try {
      const info = await api.health(force);
      setHealth(info);
    } catch {
      // The server may be restarting; keep the last known status.
    }
  }, []);

  const refreshProjectsQuiet = useCallback(async () => {
    try {
      const res = await api.projects();
      setProjects(res.projects);
    } catch {
      // Ignore transient refresh errors.
    }
  }, []);

  // Initial load: health, projects and curated topics. Resume the last open project if it still exists.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [projRes, knowRes] = await Promise.all([
          api.projects(),
          api.knowledge().catch(() => ({ topics: [] as TopicInfo[] })),
        ]);
        if (cancelled) return;
        setProjects(projRes.projects);
        setTopics(knowRes.topics);
        const last = localStorage.getItem('chronomyst.lastProject');
        if (last && projRes.projects.some((p) => p.id === last)) {
          try {
            const loaded = await api.project(last);
            if (cancelled) return;
            lastRenderStatusRef.current = loaded.project.render.status;
            setProject(loaded.project);
            setCurrentProjectId(last);
            setView('workspace');
            if (loaded.recovered) notify('This project was recovered from its automatic backup after an interrupted save.', 'warn');
          } catch {
            // If the saved project can no longer be opened, stay on the dashboard.
          }
        }
      } catch (err) {
        if (!cancelled) setBootError(err instanceof Error ? err.message : 'Could not reach the ChronoMyst local server.');
      } finally {
        if (!cancelled) {
          setLoading(false);
          void refreshHealth(false);
        }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  // Debounced autosave. saveRequest increments on every local edit.
  useEffect(() => {
    if (saveRequest === 0) return;
    const current = projectRef.current;
    if (!current) return;
    const token = saveTokenRef.current;
    const snapshot = current;
    const timer = window.setTimeout(async () => {
      if (token !== saveTokenRef.current) return;
      if (savingRef.current) {
        pendingRef.current = true;
        return;
      }
      savingRef.current = true;
      setSaveState('saving');
      try {
        const res = await api.saveProject(snapshot.id, snapshot);
        if (token === saveTokenRef.current) {
          dirtyRef.current = pendingRef.current;
          setProject((cur) =>
            cur && cur.id === snapshot.id
              ? { ...cur, updatedAt: res.project.updatedAt, durationSec: res.project.durationSec, render: res.project.render }
              : cur,
          );
          setSaveState(pendingRef.current ? 'unsaved' : 'saved');
          void refreshProjectsQuiet();
        }
      } catch (err) {
        if (token === saveTokenRef.current) {
          dirtyRef.current = true;
          setSaveState('error');
          notify(err instanceof Error ? `Autosave failed: ${err.message}` : 'Autosave failed. Check the local server.', 'error');
        }
      } finally {
        savingRef.current = false;
        if (pendingRef.current) {
          pendingRef.current = false;
          if (token === saveTokenRef.current) setSaveRequest((c) => c + 1);
        }
      }
    }, 700);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveRequest]);

  // Poll the server while a render is active so progress, logs and the finished MP4 update live.
  useEffect(() => {
    if (!project) return;
    const id = project.id;
    const status = project.render.status;
    if (!renderIsActive(status)) return;
    let stopped = false;
    const timer = window.setInterval(async () => {
      try {
        const res = await api.project(id);
        if (stopped) return;
        const next = res.project;
        const prevStatus = lastRenderStatusRef.current;
        lastRenderStatusRef.current = next.render.status;
        setProject((cur) => (cur && cur.id === id ? next : cur));
        if (!renderIsActive(next.render.status)) {
          window.clearInterval(timer);
          if (next.render.status === 'done') notify('Render complete. The finished MP4 is ready on the Render tab.', 'success');
          else if (next.render.status === 'error') notify(`Render failed: ${next.render.error ?? 'unknown error'}`, 'error');
          void refreshProjectsQuiet();
          void refreshHealth();
        } else if (prevStatus !== next.render.status) {
          void refreshProjectsQuiet();
        }
      } catch {
        // Transient poll failure; the next tick retries.
      }
    }, 1000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [project?.id, project?.render.status, notify, refreshHealth, refreshProjectsQuiet]);

  const mutate = useCallback((updater: (p: Project) => Project) => {
    setProject((prev) => (prev ? updater(prev) : prev));
    dirtyRef.current = true;
    setSaveState('unsaved');
    setSaveRequest((c) => c + 1);
  }, []);

  const replaceProject = useCallback((next: Project) => {
    saveTokenRef.current += 1;
    dirtyRef.current = false;
    pendingRef.current = false;
    lastRenderStatusRef.current = next.render.status;
    setProject(next);
    setSaveRequest(0);
    setSaveState('saved');
    void refreshProjectsQuiet();
  }, [refreshProjectsQuiet]);

  const flushSave = useCallback(async () => {
    const current = projectRef.current;
    if (!current || !dirtyRef.current) return;
    try {
      await api.saveProject(current.id, current);
      dirtyRef.current = false;
      setSaveState('saved');
    } catch (err) {
      notify(err instanceof Error ? `Could not save changes: ${err.message}` : 'Could not save changes.', 'error');
    }
  }, [notify]);

  const handleNavigate = useCallback((tab: WorkspaceTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openProjectById = async (id: string) => {
    if (loadingProject && currentProjectId === id) return;
    await flushSave();
    saveTokenRef.current += 1;
    dirtyRef.current = false;
    pendingRef.current = false;
    setSettingsOpen(false);
    setView('workspace');
    setCurrentProjectId(id);
    setActiveTab('overview');
    setProject(null);
    setLoadingProject(true);
    try {
      const res = await api.project(id);
      lastRenderStatusRef.current = res.project.render.status;
      setProject(res.project);
      setSaveRequest(0);
      setSaveState('saved');
      localStorage.setItem('chronomyst.lastProject', id);
      if (res.recovered) notify('This project was recovered from its automatic backup after an interrupted save. Review the latest edits.', 'warn');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not open the production';
      notify(msg, 'error');
      setView('dashboard');
      setCurrentProjectId(null);
      await refreshProjectsQuiet();
    } finally {
      setLoadingProject(false);
    }
  };

  const goHome = async () => {
    await flushSave();
    saveTokenRef.current += 1;
    dirtyRef.current = false;
    pendingRef.current = false;
    setView('dashboard');
    setCurrentProjectId(null);
    setProject(null);
    setActiveTab('overview');
    setLoadingProject(false);
    localStorage.removeItem('chronomyst.lastProject');
    await refreshProjectsQuiet();
    window.scrollTo({ top: 0 });
  };

  const openBatch = async () => {
    await flushSave();
    saveTokenRef.current += 1;
    dirtyRef.current = false;
    pendingRef.current = false;
    setView('batch');
    setCurrentProjectId(null);
    setProject(null);
    setActiveTab('overview');
    setLoadingProject(false);
    localStorage.removeItem('chronomyst.lastProject');
    window.scrollTo({ top: 0 });
  };

  const handleCreated = (created: Project) => {
    saveTokenRef.current += 1;
    dirtyRef.current = false;
    pendingRef.current = false;
    lastRenderStatusRef.current = created.render.status;
    setProject(created);
    setCurrentProjectId(created.id);
    setActiveTab('overview');
    setView('workspace');
    setSaveRequest(0);
    setSaveState('saved');
    localStorage.setItem('chronomyst.lastProject', created.id);
    void refreshProjectsQuiet();
    const words = created.scenes.reduce((n, s) => n + s.narration.trim().split(/\s+/).filter(Boolean).length, 0);
    notify(`Production created: ${created.scenes.length} scenes, ${words} narration words. Review the script next.`, 'success');
    window.scrollTo({ top: 0 });
  };

  const handleDelete = async (id: string, name: string, isDemo?: boolean) => {
    if (isDemo) return;
    if (!window.confirm(`Delete “${name}” permanently? Its scenes and rendered files will be removed.`)) return;
    try {
      await api.deleteProject(id);
      notify(`Deleted “${name}”.`, 'info');
      if (projectRef.current?.id === id) {
        saveTokenRef.current += 1;
        dirtyRef.current = false;
        pendingRef.current = false;
        setProject(null);
        setCurrentProjectId(null);
        setView('dashboard');
        setActiveTab('overview');
        localStorage.removeItem('chronomyst.lastProject');
      }
      await refreshProjectsQuiet();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete the production', 'error');
    }
  };

  const duplicateCurrent = async () => {
    const current = projectRef.current;
    if (!current) return;
    await flushSave();
    try {
      const res = await api.duplicateProject(current.id);
      notify(`Duplicated as “${res.project.name}”. Narration will be generated for the copy when you render.`, 'success');
      await refreshProjectsQuiet();
      await openProjectById(res.project.id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not duplicate the production', 'error');
    }
  };

  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const demoSummary = projects.find((p) => p.isDemo);
  const locked = project ? renderIsActive(project.render.status) : false;
  const fresh = project ? audioFreshness(project) : null;

  let content: React.ReactNode;
  if (loading) {
    content = (
      <div className="container">
        <div className="loading-block">
          <Icon name="loader" size={28} className="spin" style={{ color: 'var(--gold)' }} />
          <div><strong className="display" style={{ fontSize: 19, color: 'var(--parchment)', display: 'block', marginBottom: 4 }}>Opening ChronoMyst AI Studio</strong>Loading your productions and local services…</div>
        </div>
      </div>
    );
  } else if (bootError) {
    content = (
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="panel" style={{ marginTop: 40, textAlign: 'center', padding: 32 }}>
          <Icon name="alert" size={34} style={{ color: 'var(--bad)', marginBottom: 10 }} />
          <h2 className="display" style={{ fontSize: 24, color: 'var(--parchment)' }}>The local studio server is not answering</h2>
          <p className="muted">{bootError}</p>
          <p className="small muted">Start the studio with <code>start-chronomyst.bat</code> on Windows, or run <code>npm run dev</code> in the project folder. Then retry.</p>
          <Button variant="gold" icon="refresh" onClick={() => window.location.reload()}>Retry connection</Button>
        </div>
      </div>
    );
  } else if (view === 'dashboard') {
    content = (
      <LandingView
        projects={projects}
        health={health}
        topics={topics}
        demoSummary={demoSummary}
        onOpenProject={(id) => { void openProjectById(id); }}
        onCreated={handleCreated}
      />
    );
  } else if (view === 'batch') {
    content = (
      <div className="container">
        <div className="eyebrow">ChronoMyst studio</div>
        <h1 className="display" style={{ fontSize: 32, fontWeight: 600, margin: '6px 0 6px' }}>Batch production</h1>
        <p className="muted" style={{ marginBottom: 18, maxWidth: 780, lineHeight: 1.6 }}>
          Produce several historical mysteries in one run. Each topic becomes its own saved project with a sourced script, fact-check, storyboard, narration, subtitles, original music and — optionally — a finished MP4.
        </p>
        <BatchView health={health} notify={notify} onOpenProject={(id) => { void openProjectById(id); }} refreshProjects={() => { void refreshProjectsQuiet(); }} />
      </div>
    );
  } else if (!project || loadingProject) {
    content = (
      <div className="container">
        <div className="loading-block">
          <Icon name="loader" size={26} className="spin" style={{ color: 'var(--gold)' }} />
          <span>Loading production…</span>
        </div>
      </div>
    );
  } else {
    const viewProps: ViewProps = {
      project,
      health,
      locked,
      mutate,
      replaceProject,
      notify,
      refreshHealth,
      onNavigate: handleNavigate,
    };
    let tabBody: React.ReactNode;
    switch (activeTab) {
      case 'script':
        tabBody = <ScriptView {...viewProps} />;
        break;
      case 'research':
        tabBody = <ResearchView {...viewProps} />;
        break;
      case 'storyboard':
        tabBody = <StoryboardView {...viewProps} />;
        break;
      case 'characters':
        tabBody = <CharactersView {...viewProps} />;
        break;
      case 'audio':
        tabBody = <AudioView {...viewProps} />;
        break;
      case 'render':
        tabBody = <RenderView {...viewProps} />;
        break;
      case 'thumbnail':
        tabBody = <ThumbnailView {...viewProps} />;
        break;
      case 'overview':
      default:
        tabBody = <OverviewView {...viewProps} />;
    }

    const activeRender = renderIsActive(project.render.status);
    const audioNeedsAttention = Boolean(fresh && !fresh.fresh);
    const renderNeedsAttention = project.render.status === 'error' || activeRender;

    content = (
      <div className="container">
        <div className="project-header">
          <div className="grow">
            <div className="eyebrow">{project.isDemo ? 'ChronoMyst demo film · validated production pipeline' : 'Production workspace'}</div>
            <h1 className="project-title">{project.name}</h1>
            <div className="project-meta">
              <span className="badge badge-gold">{project.format === '9:16' ? 'Shorts 9:16' : 'Long-form 16:9'}</span>
              <span className="badge badge-muted">{project.width}×{project.height} · {project.fps} FPS · {formatClock(project.durationSec)}</span>
              <span className={`badge badge-${renderStatusBadge(project.render.status)}`}>
                {activeRender && <Icon name="loader" size={11} className="spin" />}
                {renderStatusLabel(project.render.status)}{activeRender ? ` ${Math.round(project.render.progress * 100)}%` : ''}
              </span>
              {fresh && (
                <span className={`badge ${fresh.fresh ? 'badge-ok' : 'badge-warn'}`}>{fresh.fresh ? 'Audio in sync' : 'Audio needs refresh'}</span>
              )}
              <span className={`autosave ${saveState === 'saving' ? 'saving' : ''}`}>
                {saveState === 'saving' && <><Icon name="loader" size={12} className="spin" /> Saving…</>}
                {saveState === 'unsaved' && <>● Unsaved changes</>}
                {saveState === 'error' && <>⚠ Autosave failed</>}
                {saveState === 'saved' && <><Icon name="check" size={12} /> Autosaved</>}
              </span>
            </div>
          </div>
          <div className="row row-sm row-wrap">
            <Button size="sm" variant="outline" icon="copy" onClick={() => { void duplicateCurrent(); }} disabled={locked || loadingProject}>Duplicate</Button>
            {!project.isDemo && (
              <Button size="sm" variant="danger" icon="trash" onClick={() => { void handleDelete(project.id, project.name, project.isDemo); }} disabled={locked}>Delete</Button>
            )}
          </div>
        </div>

        <div className="tabs" role="tablist" aria-label="Production stages">
          {TABS.map((t) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              key={t.key}
              className={`tab ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => handleNavigate(t.key)}
            >
              <Icon name={t.icon} size={15} />
              {t.label}
              {t.key === 'audio' && audioNeedsAttention && <span className="tab-dot" title="Audio needs a refresh" />}
              {t.key === 'render' && renderNeedsAttention && <span className="tab-dot" style={{ background: activeRender ? 'var(--gold)' : 'var(--bad)' }} />}
            </button>
          ))}
        </div>

        {tabBody}
      </div>
    );
  }

  return (
    <div className="app">
      <TopBar health={health} onHome={() => { void goHome(); }} onOpenSettings={() => setSettingsOpen(true)} />
      <div className="app-body">
        <Sidebar
          projects={projects}
          currentProjectId={currentProjectId}
          view={view}
          onSelectProject={(id) => { void openProjectById(id); }}
          onNewProduction={() => {
            void goHome().then(() => {
              window.setTimeout(() => document.getElementById('new-production')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
            });
          }}
          onOpenBatch={() => { void openBatch(); }}
          onDeleteProject={(s) => { void handleDelete(s.id, s.name, s.isDemo); }}
        />
        <main className="main">{content}</main>
      </div>

      <SettingsModal
        open={settingsOpen}
        health={health}
        onClose={closeSettings}
        onSaved={(force) => { void refreshHealth(force ?? true); }}
        notify={notify}
      />

      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind === 'info' ? '' : t.kind}`}>
            <Icon name={t.kind === 'error' || t.kind === 'warn' ? 'alert' : t.kind === 'success' ? 'check' : 'info'} size={16} />
            <span className="grow">{t.message}</span>
            <button type="button" onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))} aria-label="Dismiss notification"><Icon name="close" size={14} /></button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
