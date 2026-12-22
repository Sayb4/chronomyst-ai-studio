import React from 'react';
import type { ProjectSummary } from '../../shared/types';
import { formatClock } from '../../shared/utils';
import type { AppView } from '../views/types';
import { Icon } from './Icon';

interface SidebarProps {
  projects: ProjectSummary[];
  currentProjectId: string | null;
  view: AppView;
  onSelectProject: (id: string) => void;
  onNewProduction: () => void;
  onOpenBatch: () => void;
  onDeleteProject: (summary: ProjectSummary) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ projects, currentProjectId, view, onSelectProject, onNewProduction, onOpenBatch, onDeleteProject }) => {
  return (
    <aside className="sidebar">
      <button type="button" className="sidebar-new" onClick={onNewProduction}>
        <Icon name="plus" size={17} />
        New production
      </button>
      <div className="sidebar-section">
        <button type="button" className={`sidebar-btn ${view === 'batch' ? 'active' : ''}`} onClick={onOpenBatch}>
          <Icon name="batch" size={17} />
          Batch production
          <span className="count">Queue</span>
        </button>
        <button type="button" className={`sidebar-btn ${view === 'dashboard' && !currentProjectId ? 'active' : ''}`} onClick={onNewProduction}>
          <Icon name="overview" size={17} />
          All productions
        </button>
      </div>
      <div className="sidebar-section">
        <div className="sidebar-title">
          <span>Productions</span>
          <span>{projects.length}</span>
        </div>
        {projects.length === 0 ? (
          <div className="sidebar-foot" style={{ marginTop: 0 }}>No productions yet. Start with the 60-second demo or create a new topic.</div>
        ) : (
          <div className="project-list">
            {projects.map((p) => (
              <div key={p.id} style={{ position: 'relative' }}>
                <button
                  type="button"
                  className={`project-item ${view === 'workspace' && p.id === currentProjectId ? 'active' : ''}`}
                  onClick={() => onSelectProject(p.id)}
                  title={p.name}
                >
                  <span className="project-item-thumb">
                    {p.thumbnailUrl ? <img src={p.thumbnailUrl} alt="" /> : p.format === '9:16' ? '9:16' : '✦'}
                  </span>
                  <span className="project-item-body">
                    <span className="project-item-name">{p.name}</span>
                    <span className="project-item-meta">
                      <span>{formatClock(p.durationSec)}</span>
                      <span>·</span>
                      <span>{p.format}</span>
                      {p.isDemo && <span className="badge badge-gold" style={{ padding: '1px 6px', fontSize: 9 }}>Demo</span>}
                      {p.status === 'rendering' && <span className="badge badge-warn" style={{ padding: '1px 6px', fontSize: 9 }}>{Math.round(p.renderProgress * 100)}%</span>}
                      {p.status === 'rendered' && <span style={{ color: 'var(--ok)' }}>●</span>}
                    </span>
                  </span>
                </button>
                {!p.isDemo && (
                  <button
                    type="button"
                    className="project-item-delete"
                    title="Delete production"
                    style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)' }}
                    onClick={(e) => { e.stopPropagation(); onDeleteProject(p); }}
                  >
                    <Icon name="trash" size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="sidebar-foot">
        <strong>Local-first studio.</strong> No accounts, no subscriptions, no generation credits. Everything runs on your machine.
      </div>
    </aside>
  );
};
