import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  CharacterAccessory,
  CharacterDesign,
  CharacterOutfit,
  CharacterPose,
  Expression,
  HairStyle,
} from '../../shared/types';
import {
  CHARACTER_ACCESSORIES,
  CHARACTER_OUTFITS,
  CHARACTER_POSES,
  EXPRESSIONS,
  HAIR_STYLES,
} from '../../shared/types';
import { uid } from '../../shared/utils';
import { api } from '../lib/api';
import { CharacterRig } from '../remotion/Characters';
import { Button } from './Button';
import { Icon } from './Icon';
import type { ViewProps } from '../views/types';

type Selection = { kind: 'project'; id: string } | { kind: 'library'; id: string } | { kind: 'new' };

const SKIN_TONES = ['#f0c9a5', '#e3b18a', '#d3a17c', '#b98462', '#96674a', '#7a4f36'];
const HAIR_COLORS = ['#2a1d17', '#3a2a22', '#5a3c28', '#7a5a3a', '#b9a488', '#8c8c8c', '#1d1a1a'];
const OUTFIT_COLORS = ['#243b5a', '#3d2b4f', '#5a2e2e', '#2f4a3b', '#6b4f2a', '#2c2f36', '#7a6a52', '#1f3c52'];
const TRIM_COLORS = ['#c9a250', '#d8b25a', '#b8c4d0', '#a33c3c', '#8fbfae', '#e6dcc3'];

function randomFrom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomVariant(base: CharacterDesign): CharacterDesign {
  return {
    ...base,
    skinTone: randomFrom(SKIN_TONES),
    hairColor: randomFrom(HAIR_COLORS),
    hairStyle: randomFrom(HAIR_STYLES.filter((h) => h !== 'bald')) as HairStyle,
    outfit: randomFrom(CHARACTER_OUTFITS) as CharacterOutfit,
    outfitColor: randomFrom(OUTFIT_COLORS),
    trimColor: randomFrom(TRIM_COLORS),
    accessory: randomFrom(CHARACTER_ACCESSORIES) as CharacterAccessory,
    beard: Math.random() > 0.55,
    seed: Math.floor(Math.random() * 9000) + 100,
  };
}

function newCharacterDraft(projectId: string): CharacterDesign {
  return randomVariant({
    id: uid('char_custom'),
    name: 'New character',
    role: 'Historical figure',
    era: 'Historical era',
    bio: '',
    skinTone: '#d3a17c',
    hairColor: '#3a2a22',
    hairStyle: 'short',
    outfit: 'robe',
    outfitColor: '#243b5a',
    trimColor: '#c9a250',
    accessory: 'none',
    beard: false,
    seed: 42,
    custom: true,
    projectId,
  });
}

const titleCase = (s: string) => s.replace(/(^|[\s-])\w/g, (m) => m.toUpperCase()).replace(/-/g, ' ');

export const CharactersView: React.FC<ViewProps> = ({ project, locked, mutate, notify, onNavigate }) => {
  const [library, setLibrary] = useState<CharacterDesign[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [selection, setSelection] = useState<Selection>(() => project.characters[0] ? { kind: 'project', id: project.characters[0].id } : { kind: 'new' });
  const [draft, setDraft] = useState<CharacterDesign | null>(null);
  const [pose, setPose] = useState<CharacterPose>('stand');
  const [expression, setExpression] = useState<Expression>('neutral');
  const [facing, setFacing] = useState<'left' | 'right' | 'center'>('center');
  const [playing, setPlaying] = useState(true);
  const [clock, setClock] = useState(0);
  const [busy, setBusy] = useState(false);
  const clockRef = useRef(0);

  const loadLibrary = async () => {
    try {
      const res = await api.library();
      setLibrary(res.characters);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load the character library', 'error');
    } finally {
      setLibraryLoading(false);
    }
  };

  useEffect(() => {
    void loadLibrary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the active production changes, select one of its characters.
  useEffect(() => {
    setSelection(project.characters[0] ? { kind: 'project', id: project.characters[0].id } : { kind: 'new' });
    setDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  // Animation clock for the character stage.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      clockRef.current += dt;
      setClock(clockRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const projectChar = selection.kind === 'project' ? project.characters.find((c) => c.id === selection.id) ?? null : null;
  const libraryChar = selection.kind === 'library' ? library.find((c) => c.id === selection.id) ?? null : null;
  const working = selection.kind === 'project' ? projectChar : draft;

  // If a render or refresh removes the selected project character, recover gracefully.
  useEffect(() => {
    if (selection.kind === 'project' && !projectChar) {
      const first = project.characters[0];
      if (first) setSelection({ kind: 'project', id: first.id });
      else {
        setSelection({ kind: 'new' });
        setDraft(newCharacterDraft(project.id));
      }
    }
  }, [selection.kind, selection.kind === 'project' ? selection.id : '', projectChar, project.characters, project.id]);

  const selectProject = (id: string) => {
    setSelection({ kind: 'project', id });
    setDraft(null);
  };
  const selectLibrary = (c: CharacterDesign) => {
    setSelection({ kind: 'library', id: c.id });
    setDraft({ ...c, projectId: undefined });
  };
  const startNew = () => {
    setSelection({ kind: 'new' });
    setDraft(newCharacterDraft(project.id));
  };

  const updateWorking = (patch: Partial<CharacterDesign>) => {
    if (locked || !working) return;
    if (selection.kind === 'project') {
      mutate((p) => ({ ...p, characters: p.characters.map((c) => c.id === selection.id ? { ...c, ...patch } : c) }));
    } else {
      setDraft((d) => (d ? { ...d, ...patch } : d));
    }
  };

  const addDraftToProject = () => {
    if (!draft || locked) return;
    const cleanName = draft.name.trim() || 'Unnamed character';
    const created: CharacterDesign = {
      ...draft,
      name: cleanName,
      id: uid('char_custom'),
      projectId: project.id,
      custom: true,
    };
    mutate((p) => ({ ...p, characters: [...p.characters, created] }));
    setSelection({ kind: 'project', id: created.id });
    setDraft(null);
    notify(`“${created.name}” was added to this production.`, 'success');
  };

  const saveLibrary = async () => {
    if (!draft || busy) return;
    setBusy(true);
    try {
      const isExistingCustom = selection.kind === 'library' && Boolean(libraryChar?.custom);
      const payload: Partial<CharacterDesign> & { name: string } = {
        ...draft,
        name: draft.name.trim() || 'Unnamed character',
        projectId: undefined,
      };
      // Only an existing custom library character keeps its id. Project characters,
      // new drafts and built-in library designs are saved as fresh reusable copies.
      if (!isExistingCustom) {
        delete payload.id;
        delete payload.custom;
      }
      const res = await api.saveLibraryCharacter(payload);
      setLibrary(res.characters);
      setSelection({ kind: 'library', id: res.character.id });
      setDraft({ ...res.character, projectId: undefined });
      notify(isExistingCustom ? `Saved “${res.character.name}” in the library.` : `Saved “${res.character.name}” as a reusable library character.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save the character', 'error');
    } finally {
      setBusy(false);
    }
  };

  const deleteLibrary = async (c: CharacterDesign) => {
    if (!c.custom) return;
    if (!window.confirm(`Remove “${c.name}” from the character library? Productions that already use it keep their copy.`)) return;
    try {
      const res = await api.deleteLibraryCharacter(c.id);
      setLibrary(res.characters);
      if (selection.kind === 'library' && selection.id === c.id) {
        const first = project.characters[0];
        if (first) selectProject(first.id);
        else startNew();
      }
      notify(`Removed “${c.name}” from the library.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete the character', 'error');
    }
  };

  const removeFromProject = () => {
    if (!projectChar || locked) return;
    if (project.characters.length <= 1) {
      notify('A production needs at least one character. Add another before removing this one.', 'warn');
      return;
    }
    if (!window.confirm(`Remove “${projectChar.name}” from this production? Scenes that use this character will no longer show them.`)) return;
    const id = projectChar.id;
    const nextChars = project.characters.filter((c) => c.id !== id);
    mutate((p) => ({
      ...p,
      characters: nextChars,
      scenes: p.scenes.map((s) => ({ ...s, visual: { ...s.visual, characterIds: s.visual.characterIds.filter((x) => x !== id) } })),
    }));
    setSelection(nextChars[0] ? { kind: 'project', id: nextChars[0].id } : { kind: 'new' });
    if (!nextChars.length) setDraft(newCharacterDraft(project.id));
    notify(`“${projectChar.name}” was removed from the production.`, 'info');
  };

  const libraryById = useMemo(() => new Map(library.map((c) => [c.id, c])), [library]);

  return (
    <div className="chars-layout">
      <div className="panel" style={{ padding: 16 }}>
        <div className="library-head">
          <div>
            <div className="eyebrow">Cast</div>
            <div className="display" style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>In this production</div>
          </div>
          <span className="badge badge-gold">{project.characters.length}</span>
        </div>
        <div className="char-list" style={{ maxHeight: '34vh' }}>
          {project.characters.map((c) => (
            <button type="button" key={c.id} className={`char-item ${selection.kind === 'project' && selection.id === c.id ? 'active' : ''}`} onClick={() => selectProject(c.id)}>
              <span className="char-mini"><CharacterRig character={c} pose="stand" expression="neutral" time={0.6} animate={false} /></span>
              <span className="grow">
                <span className="char-item-name" style={{ display: 'block' }}>{c.name}</span>
                <span className="char-item-role" style={{ display: 'block' }}>{c.role}</span>
              </span>
            </button>
          ))}
        </div>
        <Button size="sm" variant="ghost" icon="plus" onClick={startNew} disabled={locked} block className="">Create new character</Button>

        <hr className="divider" />

        <div className="library-head">
          <div>
            <div className="eyebrow">Reusable designs</div>
            <div className="display" style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>Character library</div>
          </div>
          <span className="badge badge-blue">{(libraryChar ? draft : null) && selection.kind === 'library' ? 'Editing' : `${library.length}`}</span>
        </div>
        {libraryLoading ? (
          <div className="small muted">Loading library…</div>
        ) : (
          <div className="char-list" style={{ maxHeight: '34vh' }}>
            {library.map((c) => (
              <div key={c.id} className="row row-sm" style={{ gap: 4 }}>
                <button type="button" className={`char-item grow ${selection.kind === 'library' && selection.id === c.id ? 'active' : ''}`} onClick={() => selectLibrary(c)} style={{ flex: 1 }}>
                  <span className="char-mini"><CharacterRig character={c} pose="stand" expression="neutral" time={0.6} animate={false} /></span>
                  <span className="grow">
                    <span className="char-item-name" style={{ display: 'block' }}>{c.name}</span>
                    <span className="char-item-role" style={{ display: 'block' }}>{c.era || c.role}{c.custom ? ' · custom' : ''}</span>
                  </span>
                </button>
                {c.custom && (
                  <button type="button" className="btn btn-danger btn-sm btn-icon" title="Delete custom library character" onClick={() => deleteLibrary(c)}>
                    <Icon name="trash" size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="field-hint" style={{ marginTop: 8 }}>Library designs can be reused in every production. Built-in designs are read-only; save a copy to make them yours.</div>
      </div>

      <div>
        <div className="char-stage">
          {working ? (
            <>
              <div className="char-stage-tag">
                <span className="badge badge-gold">{selection.kind === 'new' ? 'New design' : libraryChar && !projectChar && selection.kind === 'library' ? 'Library preview' : 'In production'}</span>
              </div>
              <div className="char-full">
                <CharacterRig character={working} pose={pose} expression={expression} facing={facing} time={playing ? clock + 0.8 : 0.8} animate={playing} />
              </div>
            </>
          ) : (
            <div className="thumb-empty">Select a character, or create a new one, to preview the procedural rig.</div>
          )}
        </div>
        <div className="char-controls">
          <div className="row row-sm row-wrap" style={{ justifyContent: 'center' }}>
            {CHARACTER_POSES.map((p) => (
              <button type="button" key={p} className={`chip ${pose === p ? 'active' : ''}`} onClick={() => setPose(p)} style={{ padding: '6px 10px', fontSize: 11.5 }}>
                {titleCase(p)}
              </button>
            ))}
          </div>
          <div className="row row-sm row-wrap" style={{ justifyContent: 'center' }}>
            <select className="select select-sm" style={{ width: 'auto' }} value={expression} onChange={(e) => setExpression(e.target.value as Expression)} aria-label="Preview expression">
              {EXPRESSIONS.map((e) => <option key={e} value={e}>{titleCase(e)} expression</option>)}
            </select>
            <select className="select select-sm" style={{ width: 'auto' }} value={facing} onChange={(e) => setFacing(e.target.value as 'left' | 'right' | 'center')} aria-label="Preview facing">
              <option value="center">Facing viewer</option>
              <option value="right">Facing right</option>
              <option value="left">Facing left</option>
            </select>
            <Button size="sm" variant={playing ? 'ghost' : 'gold'} icon={playing ? 'close' : 'play'} onClick={() => setPlaying((v) => !v)}>{playing ? 'Pause motion' : 'Play motion'}</Button>
            <Button size="sm" variant="outline" icon="refresh" onClick={() => setClock((c) => c)} title="Blinks, breathing and walk cycles run continuously">Motion preview</Button>
          </div>
        </div>
        <div className="preview-caption" style={{ justifyContent: 'center', marginTop: 10 }}>
          <span>Pose, expression and facing previews use the same procedural SVG rig as the film.</span>
        </div>
      </div>

      <div className="panel chars-editor" style={{ padding: 18 }}>
        {!working ? (
          <div className="empty-state">No character selected.</div>
        ) : (
          <>
            <div className="row row-between row-wrap" style={{ marginBottom: 8 }}>
              <div>
                <div className="eyebrow">Character design</div>
                <div className="display" style={{ fontSize: 18, fontWeight: 600, marginTop: 2 }}>{working.name || 'Unnamed character'}</div>
              </div>
              {projectChar && selection.kind === 'project' && <span className="badge badge-ok">Autosaved</span>}
              {selection.kind === 'library' && <span className={`badge ${libraryChar?.custom ? 'badge-blue' : 'badge-muted'}`}>{libraryChar?.custom ? 'Custom library' : 'Built-in library'}</span>}
              {selection.kind === 'new' && <span className="badge badge-warn">Not saved yet</span>}
            </div>

            {selection.kind !== 'project' && (
              <div className="notice notice-info" style={{ marginBottom: 12 }}>
                <Icon name="info" size={15} />
                <span>{selection.kind === 'new' ? 'This design is only a draft. Add it to the production or save it to the library.' : libraryChar?.custom ? 'Changes are saved only when you press “Save changes to library”.' : 'Built-in designs are read-only. Saving creates a custom copy in your library.'}</span>
              </div>
            )}

            <div className="stack-sm">
              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="char-name">Name</label>
                  <input id="char-name" className="input input-sm" value={working.name} disabled={locked} onChange={(e) => updateWorking({ name: e.target.value })} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="char-role">Role</label>
                  <input id="char-role" className="input input-sm" value={working.role} disabled={locked} onChange={(e) => updateWorking({ role: e.target.value })} />
                </div>
              </div>
              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="char-era">Era</label>
                  <input id="char-era" className="input input-sm" value={working.era} disabled={locked} onChange={(e) => updateWorking({ era: e.target.value })} />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="char-seed">Seed · {working.seed}</label>
                  <input id="char-seed" className="input input-sm" type="number" value={working.seed} disabled={locked} onChange={(e) => updateWorking({ seed: Math.round(Number(e.target.value) || 0) })} />
                </div>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="char-bio">Historical note</label>
                <textarea id="char-bio" className="textarea" style={{ minHeight: 58 }} value={working.bio ?? ''} disabled={locked} onChange={(e) => updateWorking({ bio: e.target.value })} placeholder="One or two lines about who this person was." />
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="char-hair">Hair style</label>
                  <select id="char-hair" className="select select-sm" value={working.hairStyle} disabled={locked} onChange={(e) => updateWorking({ hairStyle: e.target.value as HairStyle })}>
                    {HAIR_STYLES.map((h) => <option key={h} value={h}>{titleCase(h)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="char-accessory">Accessory</label>
                  <select id="char-accessory" className="select select-sm" value={working.accessory} disabled={locked} onChange={(e) => updateWorking({ accessory: e.target.value as CharacterAccessory })}>
                    {CHARACTER_ACCESSORIES.map((a) => <option key={a} value={a}>{titleCase(a)}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="char-outfit">Outfit</label>
                  <select id="char-outfit" className="select select-sm" value={working.outfit} disabled={locked} onChange={(e) => updateWorking({ outfit: e.target.value as CharacterOutfit })}>
                    {CHARACTER_OUTFITS.map((o) => <option key={o} value={o}>{titleCase(o)}</option>)}
                  </select>
                </div>
                <div className="field">
                  <span className="field-label">Beard</span>
                  <label className="checkbox" style={{ paddingTop: 5 }}>
                    <input type="checkbox" checked={working.beard} disabled={locked} onChange={(e) => updateWorking({ beard: e.target.checked })} />
                    {working.beard ? 'Has a beard' : 'Clean-shaven'}
                  </label>
                </div>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="field-label" htmlFor="char-skin">Skin tone</label>
                  <div className="row row-sm">
                    <input id="char-skin" type="color" value={working.skinTone} disabled={locked} onChange={(e) => updateWorking({ skinTone: e.target.value })} style={{ width: 54, flexShrink: 0 }} />
                    <div className="swatches">
                      {SKIN_TONES.map((c) => <button type="button" key={c} className={`swatch ${working.skinTone.toLowerCase() === c ? 'active' : ''}`} style={{ background: c }} disabled={locked} onClick={() => updateWorking({ skinTone: c })} aria-label={`Skin tone ${c}`} />)}
                    </div>
                  </div>
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="char-haircolor">Hair colour</label>
                  <div className="row row-sm">
                    <input id="char-haircolor" type="color" value={working.hairColor} disabled={locked} onChange={(e) => updateWorking({ hairColor: e.target.value })} style={{ width: 54, flexShrink: 0 }} />
                    <div className="swatches">
                      {HAIR_COLORS.map((c) => <button type="button" key={c} className={`swatch ${working.hairColor.toLowerCase() === c ? 'active' : ''}`} style={{ background: c }} disabled={locked} onClick={() => updateWorking({ hairColor: c })} aria-label={`Hair colour ${c}`} />)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="char-outfitcolor">Outfit colours</label>
                <div className="row row-sm row-wrap">
                  <input id="char-outfitcolor" type="color" value={working.outfitColor} disabled={locked} onChange={(e) => updateWorking({ outfitColor: e.target.value })} style={{ width: 58 }} title="Main outfit colour" />
                  <input type="color" value={working.trimColor} disabled={locked} onChange={(e) => updateWorking({ trimColor: e.target.value })} style={{ width: 58 }} title="Trim colour" />
                  <div className="swatches">
                    {OUTFIT_COLORS.map((c) => <button type="button" key={c} className={`swatch ${working.outfitColor.toLowerCase() === c ? 'active' : ''}`} style={{ background: c }} disabled={locked} onClick={() => updateWorking({ outfitColor: c })} aria-label={`Outfit colour ${c}`} />)}
                  </div>
                </div>
              </div>

              <Button variant="ghost" icon="spark" disabled={locked} onClick={() => updateWorking(randomVariant(working))} block>
                Generate procedural variant
              </Button>

              <hr className="divider" style={{ margin: '6px 0' }} />

              {selection.kind === 'project' && (
                <>
                  <div className="notice notice-ok">
                    <Icon name="check" size={15} />
                    <span>In production. Design changes autosave with the project.</span>
                  </div>
                  <div className="row row-wrap row-sm">
                    <Button variant="outline" icon="save" onClick={saveLibrary} loading={busy} disabled={locked} className="grow">Save copy to library</Button>
                    <Button variant="danger" icon="trash" onClick={removeFromProject} disabled={locked}>Remove</Button>
                  </div>
                </>
              )}
              {selection.kind !== 'project' && (
                <>
                  <Button variant="gold" icon="plus" onClick={addDraftToProject} disabled={locked || !draft} block>
                    Add to this production
                  </Button>
                  <Button variant="outline" icon="save" onClick={saveLibrary} loading={busy} disabled={!draft} block>
                    {selection.kind === 'library' && libraryChar?.custom ? 'Save changes to library' : 'Save to library'}
                  </Button>
                </>
              )}
              {projectChar && libraryById.has(projectChar.id) && selection.kind === 'project' && (
                <div className="field-hint">This production uses a character with the same id as a library design. Saving a copy creates a new reusable library entry.</div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
