import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate, slugify } from '../../shared/utils';
import { api } from '../lib/api';
import { renderThumbnail, type ThumbLayout } from '../lib/thumbnail';
import { Button } from './Button';
import { Icon } from './Icon';
import type { ViewProps } from '../views/types';

const LAYOUTS: { value: ThumbLayout; label: string; note: string }[] = [
  { value: 'cinematic', label: 'Cinematic', note: 'Big title and astrolabe emblem — a classic documentary poster.' },
  { value: 'map', label: 'Map', note: 'An ancient chart with a glowing route and compass rose.' },
  { value: 'portrait', label: 'Portrait', note: 'A procedural character hero with a golden halo.' },
];

const KICKERS = ["History's Greatest Mystery", 'An Unsolved Historical Mystery', 'A ChronoMyst Investigation', 'Lost to History'];
const ACCENTS = ['#d6a64a', '#e8b25c', '#c8744e', '#7db4e6', '#8fbfae', '#c98ccf', '#f2e7d0'];

export const ThumbnailView: React.FC<ViewProps> = ({ project, replaceProject, notify }) => {
  const defaultCharId = project.characters[0]?.id ?? '';
  const [title, setTitle] = useState(project.thumbnail?.title || project.name);
  const [kicker, setKicker] = useState(project.thumbnail?.kicker || KICKERS[0]);
  const [layout, setLayout] = useState<ThumbLayout>((project.thumbnail?.layout as ThumbLayout) || 'cinematic');
  const [accent, setAccent] = useState(project.thumbnail?.accent || '#d6a64a');
  const [characterId, setCharacterId] = useState(defaultCharId);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const firstRender = useRef(true);

  // Reset the editor when the production changes.
  useEffect(() => {
    setTitle(project.thumbnail?.title || project.name);
    setKicker(project.thumbnail?.kicker || KICKERS[0]);
    setLayout((project.thumbnail?.layout as ThumbLayout) || 'cinematic');
    setAccent(project.thumbnail?.accent || '#d6a64a');
    setCharacterId(project.characters[0]?.id ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const character = useMemo(
    () => project.characters.find((c) => c.id === characterId) ?? project.characters[0],
    [project.characters, characterId],
  );

  const width = project.width;
  const height = project.height;

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    const timer = window.setTimeout(async () => {
      try {
        const url = await renderThumbnail({
          title: title.trim() || project.name,
          kicker,
          layout,
          accent,
          width,
          height,
          character: layout === 'portrait' ? character : undefined,
        });
        if (!cancelled) {
          setDataUrl(url);
          setRenderError(null);
        }
      } catch (err) {
        if (!cancelled) setRenderError(err instanceof Error ? err.message : 'Could not draw the thumbnail');
      } finally {
        if (!cancelled) setRendering(false);
        firstRender.current = false;
      }
    }, firstRender.current ? 30 : 160);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, kicker, layout, accent, characterId, width, height, project.id, project.name]);

  const save = async () => {
    if (!dataUrl) return;
    setSaving(true);
    try {
      const res = await api.saveThumbnail(project.id, dataUrl, {
        title: title.trim() || project.name,
        kicker,
        layout,
        accent,
      });
      replaceProject(res.project);
      notify('Thumbnail saved to the production. It is used as the film poster and overview image.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save the thumbnail', 'error');
    } finally {
      setSaving(false);
    }
  };

  const download = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${slugify(project.name)}-thumbnail.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    notify('Thumbnail PNG downloaded.', 'info');
  };

  return (
    <div className="thumb-layout">
      <div className="stack">
        <div className="thumb-preview">
          {dataUrl ? (
            <img src={dataUrl} alt={`Thumbnail preview for ${project.name}`} />
          ) : (
            <div className="thumb-empty">
              <Icon name="thumbnail" size={32} style={{ color: 'var(--gold)', marginBottom: 8 }} />
              <div>{renderError || 'Drawing the thumbnail preview…'}</div>
            </div>
          )}
        </div>
        {renderError && <div className="notice notice-error"><Icon name="alert" size={16} /><span>{renderError}</span></div>}
        <div className="row row-between row-wrap">
          <div className="row row-wrap row-sm">
            <span className="badge badge-gold">{width} × {height} PNG</span>
            <span className="badge badge-muted">{layout} layout</span>
            {rendering && <span className="badge badge-warn"><Icon name="loader" size={11} className="spin" /> Drawing…</span>}
          </div>
          <div className="row row-wrap row-sm">
            <Button variant="gold" icon="save" loading={saving} disabled={!dataUrl || rendering || saving} onClick={save}>
              {saving ? 'Saving…' : 'Save thumbnail to project'}
            </Button>
            <Button variant="outline" icon="download" disabled={!dataUrl || rendering} onClick={download}>
              Download PNG
            </Button>
          </div>
        </div>
        <div className="field-hint">
          Use the 16:9 thumbnail for YouTube long-form. For Shorts (9:16), set the production format to 9:16 in the storyboard/script step — the creator renders at 1080 × 1920 so the cover fills the vertical player.
        </div>
      </div>

      <aside className="sticky-side">
        <div className="panel" style={{ padding: 18 }}>
          <h3 className="panel-title" style={{ fontSize: 17 }}><Icon name="thumbnail" size={18} /> Thumbnail designer</h3>
          <p className="panel-sub">Drawn in your browser with the same brand fonts, palette and procedural character rig as the film.</p>
          <div className="stack-sm">
            <div className="field">
              <label className="field-label" htmlFor="thumb-title">Headline</label>
              <input id="thumb-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} />
              <div className="field-hint">Short, bold headlines read best at small sizes. The canvas auto-fits up to 4–5 lines.</div>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="thumb-kicker">Kicker</label>
              <input id="thumb-kicker" className="input" value={kicker} onChange={(e) => setKicker(e.target.value)} maxLength={60} />
              <div className="row row-sm row-wrap" style={{ marginTop: 3 }}>
                {KICKERS.map((k) => (
                  <button type="button" key={k} className={`chip ${kicker === k ? 'active' : ''}`} style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => setKicker(k)}>{k}</button>
                ))}
              </div>
            </div>
            <div className="field">
              <span className="field-label">Layout</span>
              <div className="thumb-layouts">
                {LAYOUTS.map((l) => (
                  <button type="button" key={l.value} className={`thumb-layout-btn ${layout === l.value ? 'active' : ''}`} onClick={() => setLayout(l.value)}>
                    {l.label}
                  </button>
                ))}
              </div>
              <div className="field-hint">{LAYOUTS.find((l) => l.value === layout)?.note}</div>
            </div>
            {layout === 'portrait' && (
              <div className="field">
                <label className="field-label" htmlFor="thumb-char">Portrait character</label>
                {project.characters.length > 0 ? (
                  <select id="thumb-char" className="select" value={character?.id ?? ''} onChange={(e) => setCharacterId(e.target.value)}>
                    {project.characters.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.role}</option>)}
                  </select>
                ) : (
                  <div className="notice notice-warn"><Icon name="alert" size={15} /><span>This production has no characters. The portrait layout will show the backdrop and headline only.</span></div>
                )}
              </div>
            )}
            <div className="field">
              <span className="field-label">Accent colour</span>
              <div className="row row-sm row-wrap">
                <div className="swatches">
                  {ACCENTS.map((c) => (
                    <button type="button" key={c} className={`swatch ${accent.toLowerCase() === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setAccent(c)} aria-label={`Accent ${c}`} />
                  ))}
                </div>
                <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} style={{ width: 48, height: 30 }} aria-label="Custom accent colour" />
              </div>
            </div>
          </div>
        </div>

        <div className="panel" style={{ padding: 18 }}>
          <div className="eyebrow" style={{ marginBottom: 8 }}>Saved thumbnail</div>
          {project.thumbnail ? (
            <>
              <div className="row row-wrap" style={{ gap: 10, marginBottom: 10 }}>
                <img src={project.thumbnail.imageUrl} alt="Saved thumbnail" style={{ width: 116, borderRadius: 7, border: '1px solid var(--line-soft)', display: 'block' }} />
                <div className="grow" style={{ minWidth: 150 }}>
                  <div className="audio-clip-title">{project.thumbnail.title}</div>
                  <div className="audio-clip-meta">{project.thumbnail.kicker}</div>
                  <div className="audio-clip-meta">{project.thumbnail.layout} · {project.thumbnail.width}×{project.thumbnail.height} · {formatDate(project.thumbnail.savedAt)}</div>
                </div>
              </div>
              <div className="row row-sm row-wrap">
                <a className="btn btn-outline btn-sm" href={project.thumbnail.imageUrl} target="_blank" rel="noreferrer"><Icon name="external" size={13} /> Open saved PNG</a>
                <a className="btn btn-outline btn-sm" href={project.thumbnail.imageUrl} download={`${slugify(project.name)}-thumbnail.png`}><Icon name="download" size={13} /> Download saved</a>
              </div>
            </>
          ) : (
            <div className="field-hint">Nothing saved yet. Design the thumbnail and press “Save thumbnail to project” — it becomes the poster of the film and the image shown in the studio library.</div>
          )}
        </div>
      </aside>
    </div>
  );
};
