import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import type {
  CameraMove,
  CharacterPose,
  EnvironmentId,
  Expression,
  MapConfig,
  MapMarker,
  MapRegionId,
  ParticleKind,
  Scene,
  SceneTemplate,
  SfxKind,
  SymbolKind,
  TimeOfDay,
} from '../../shared/types';
import { sceneTimings, totalDuration, uid, wordCount } from '../../shared/utils';
import { ChronoFilm } from '../remotion/ChronoFilm';
import { CharacterRig } from '../remotion/Characters';
import { Button } from './Button';
import { Icon } from './Icon';
import type { ViewProps } from '../views/types';

const TEMPLATES: { value: SceneTemplate; label: string }[] = [
  { value: 'title', label: 'Title card' },
  { value: 'narrative', label: 'Narrative scene' },
  { value: 'map', label: 'Animated map' },
  { value: 'character', label: 'Character portrait' },
  { value: 'evidence', label: 'Evidence / artifact' },
  { value: 'quote', label: 'Quote' },
  { value: 'timeline', label: 'Timeline' },
  { value: 'finale', label: 'Finale / call to action' },
];
const ENVS: { value: EnvironmentId; label: string }[] = [
  { value: 'library', label: 'Library' },
  { value: 'desert', label: 'Desert' },
  { value: 'temple', label: 'Temple' },
  { value: 'sea', label: 'Open sea' },
  { value: 'city', label: 'City' },
  { value: 'catacomb', label: 'Catacomb' },
  { value: 'study', label: 'Study' },
  { value: 'harbor', label: 'Harbor' },
  { value: 'forest', label: 'Forest' },
];
const TIMES: { value: TimeOfDay; label: string }[] = [
  { value: 'dawn', label: 'Dawn' },
  { value: 'day', label: 'Day' },
  { value: 'dusk', label: 'Dusk' },
  { value: 'night', label: 'Night' },
];
const CAMERAS: { value: CameraMove; label: string }[] = [
  { value: 'push-in', label: 'Push in' },
  { value: 'pull-out', label: 'Pull out' },
  { value: 'pan-left', label: 'Pan left' },
  { value: 'pan-right', label: 'Pan right' },
  { value: 'crane-up', label: 'Crane up' },
  { value: 'orbit', label: 'Orbit' },
  { value: 'static', label: 'Static' },
];
const PARTICLES: { value: ParticleKind; label: string }[] = [
  { value: 'dust', label: 'Dust motes' },
  { value: 'embers', label: 'Embers' },
  { value: 'mist', label: 'Mist' },
  { value: 'stars', label: 'Stars' },
  { value: 'sand', label: 'Sand' },
  { value: 'none', label: 'None' },
];
const POSES: { value: CharacterPose; label: string }[] = [
  { value: 'stand', label: 'Standing' },
  { value: 'walk', label: 'Walking' },
  { value: 'point', label: 'Pointing' },
  { value: 'read', label: 'Reading a scroll' },
  { value: 'torch', label: 'Holding a torch' },
  { value: 'think', label: 'Thinking' },
];
const EXPRESSIONS: { value: Expression; label: string }[] = [
  { value: 'neutral', label: 'Neutral' },
  { value: 'curious', label: 'Curious' },
  { value: 'worried', label: 'Worried' },
  { value: 'stern', label: 'Stern' },
  { value: 'amazed', label: 'Amazed' },
  { value: 'sorrowful', label: 'Sorrowful' },
];
const REGIONS: { value: MapRegionId; label: string }[] = [
  { value: 'mediterranean', label: 'Mediterranean' },
  { value: 'egypt', label: 'Egypt' },
  { value: 'north-atlantic', label: 'North Atlantic' },
  { value: 'british-isles', label: 'British Isles' },
  { value: 'europe', label: 'Europe' },
  { value: 'near-east', label: 'Near East' },
  { value: 'americas', label: 'Americas' },
  { value: 'world', label: 'World' },
];
const SYMBOLS: { value: SymbolKind | ''; label: string }[] = [
  { value: '', label: 'None (use template default)' },
  { value: 'scroll', label: 'Scroll' },
  { value: 'amphora', label: 'Amphora' },
  { value: 'tablet', label: 'Tablet' },
  { value: 'compass', label: 'Compass' },
  { value: 'skull', label: 'Skull' },
  { value: 'letter', label: 'Letter' },
  { value: 'crown', label: 'Crown' },
  { value: 'astrolabe', label: 'Astrolabe' },
  { value: 'sundial', label: 'Sundial' },
];
const SFX: { value: SfxKind | ''; label: string }[] = [
  { value: '', label: 'Default for scene' },
  { value: 'whoosh', label: 'Whoosh' },
  { value: 'boom', label: 'Deep boom' },
  { value: 'shimmer', label: 'Shimmer' },
  { value: 'page', label: 'Page turn' },
  { value: 'pulse', label: 'Low pulse' },
  { value: 'chime', label: 'Chime' },
  { value: 'storm', label: 'Storm swell' },
];
const TRANSITIONS: { value: Scene['transition']; label: string }[] = [
  { value: 'fade', label: 'Fade' },
  { value: 'dip-to-black', label: 'Dip to black' },
  { value: 'wipe', label: 'Light wipe' },
];
const MARKER_KINDS: { value: NonNullable<MapMarker['kind']>; label: string }[] = [
  { value: 'city', label: 'City' },
  { value: 'event', label: 'Event' },
  { value: 'clue', label: 'Clue' },
  { value: 'origin', label: 'Origin' },
  { value: 'destination', label: 'Destination' },
];

function newScene(): Scene {
  return {
    id: uid('sc'),
    template: 'narrative',
    chapter: 'Chapter',
    title: 'New scene',
    kicker: 'A new clue',
    narration: '',
    durationSec: 5,
    transition: 'fade',
    sfx: 'whoosh',
    visual: {
      environment: 'study',
      timeOfDay: 'dusk',
      camera: 'push-in',
      particles: 'dust',
      fog: 0.25,
      characterIds: [],
      expression: 'neutral',
      characterPose: 'stand',
      characterX: 0.72,
      accent: '#d6a64a',
      preferredSide: 'left',
    },
  };
}

function blankMap(scene: Scene): MapConfig {
  return {
    region: scene.visual.map?.region ?? 'world',
    markers: scene.visual.map?.markers ?? [],
    routes: scene.visual.map?.routes ?? [],
    title: scene.visual.map?.title ?? scene.title,
    showGraticule: scene.visual.map?.showGraticule !== false,
  };
}

const Field: React.FC<{ label: string; children: React.ReactNode; hint?: string }> = ({ label, children, hint }) => (
  <div className="field">
    <span className="field-label">{label}</span>
    {children}
    {hint && <span className="field-hint">{hint}</span>}
  </div>
);

export const StoryboardView: React.FC<ViewProps> = ({ project, locked, mutate, notify, onNavigate }) => {
  const playerRef = useRef<PlayerRef>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const scenes = project.scenes;
  const safeIndex = Math.max(0, Math.min(selectedIndex, scenes.length - 1));
  const selected = scenes[safeIndex];
  const timings = useMemo(() => sceneTimings(scenes), [scenes]);
  const totalSec = totalDuration(scenes);
  const maxDur = Math.max(2, ...scenes.map((s) => s.durationSec));

  useEffect(() => {
    if (selectedIndex > scenes.length - 1) setSelectedIndex(Math.max(0, scenes.length - 1));
  }, [scenes.length, selectedIndex]);

  const timingsRef = useRef(timings);
  timingsRef.current = timings;

  useEffect(() => {
    const t = timingsRef.current[safeIndex];
    if (t && playerRef.current) {
      // Seek slightly inside the scene so the fade-in from black has already opened.
      const offset = Math.min(Math.round(0.95 * project.fps), Math.max(0, Math.round((t.endFrame - t.startFrame) * 0.35)));
      playerRef.current.seekTo(Math.min(Math.max(t.startFrame, t.endFrame - 1), t.startFrame + offset));
    }
    // Only seek when the chosen scene changes, not on every text edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, safeIndex, project.format]);

  if (!selected) {
    return (
      <div className="empty-state">
        <Icon name="storyboard" size={30} style={{ color: 'var(--gold)', marginBottom: 8 }} />
        <div style={{ marginBottom: 12 }}>This production has no scenes yet. Regenerate the script to build a storyboard.</div>
        <Button variant="gold" icon="script" onClick={() => onNavigate('script')}>Open script</Button>
      </div>
    );
  }

  const updateScene = (patch: Partial<Scene>, extra?: (p: typeof project) => Partial<typeof project>) => {
    if (locked) return;
    mutate((p) => {
      const nextScenes = p.scenes.map((s, i) => (i === safeIndex ? { ...s, ...patch } : s));
      return {
        ...p,
        ...(extra ? extra(p) : {}),
        scenes: nextScenes,
        durationSec: totalDuration(nextScenes),
        script: p.script ? { ...p.script, scenes: nextScenes, wordCount: nextScenes.reduce((n, s) => n + wordCount(s.narration), 0) } : p.script,
      };
    });
  };

  const updateVisual = (patch: Partial<Scene['visual']>) => {
    updateScene({ visual: { ...selected.visual, ...patch } });
  };

  const updateMap = (updater: (map: MapConfig) => MapConfig) => {
    updateVisual({ map: updater(blankMap(selected)) });
  };

  const setTemplate = (template: SceneTemplate) => {
    if (template === 'map' && !selected.visual.map) {
      updateScene({
        template,
        visual: {
          ...selected.visual,
          map: {
            region: 'world',
            markers: [{ id: uid('mk'), label: selected.title.slice(0, 26) || 'Key place', lat: 24, lng: 18, kind: 'event' }],
            routes: [],
            title: selected.title,
            showGraticule: true,
          },
        },
      });
      return;
    }
    updateScene({ template });
  };

  const toggleCharacter = (cid: string) => {
    const ids = selected.visual.characterIds;
    if (ids.includes(cid)) {
      updateVisual({ characterIds: ids.filter((x) => x !== cid) });
    } else {
      if (ids.length >= 4) {
        notify('A scene can show up to 4 characters at once.', 'warn');
        return;
      }
      updateVisual({ characterIds: [...ids, cid] });
    }
  };

  const addSceneAfter = () => {
    if (locked) return;
    const fresh = newScene();
    fresh.chapter = selected.chapter || 'Chapter';
    mutate((p) => {
      const arr = [...p.scenes];
      arr.splice(safeIndex + 1, 0, fresh);
      return { ...p, scenes: arr, durationSec: totalDuration(arr), script: p.script ? { ...p.script, scenes: arr } : p.script };
    });
    setSelectedIndex(safeIndex + 1);
  };

  const duplicateScene = () => {
    if (locked) return;
    const copy: Scene = JSON.parse(JSON.stringify(selected));
    copy.id = uid('sc');
    copy.title = `${selected.title} (copy)`;
    mutate((p) => {
      const arr = [...p.scenes];
      arr.splice(safeIndex + 1, 0, copy);
      return { ...p, scenes: arr, durationSec: totalDuration(arr), script: p.script ? { ...p.script, scenes: arr } : p.script };
    });
    setSelectedIndex(safeIndex + 1);
  };

  const deleteScene = () => {
    if (locked || scenes.length <= 1) return;
    if (!window.confirm(`Delete scene “${selected.title}”?`)) return;
    mutate((p) => {
      const arr = p.scenes.filter((_, i) => i !== safeIndex);
      return { ...p, scenes: arr, durationSec: totalDuration(arr), script: p.script ? { ...p.script, scenes: arr, wordCount: arr.reduce((n, s) => n + wordCount(s.narration), 0) } : p.script };
    });
    setSelectedIndex(Math.max(0, safeIndex - 1));
  };

  const moveScene = (from: number, to: number) => {
    if (locked || from === to || from < 0 || to < 0 || from >= scenes.length || to >= scenes.length) return;
    const movedId = scenes[from].id;
    mutate((p) => {
      const arr = [...p.scenes];
      const [item] = arr.splice(from, 1);
      arr.splice(to, 0, item);
      return { ...p, scenes: arr, durationSec: totalDuration(arr), script: p.script ? { ...p.script, scenes: arr } : p.script };
    });
    setSelectedIndex(to);
    const nextIndex = scenes.findIndex((s) => s.id === movedId);
    if (nextIndex >= 0) setSelectedIndex(to);
  };

  const shiftScene = (dir: -1 | 1) => moveScene(safeIndex, safeIndex + dir);

  const playScene = () => {
    const t = timings[safeIndex];
    if (!t || !playerRef.current) return;
    playerRef.current.seekTo(t.startFrame);
    playerRef.current.play();
  };

  const showMap = selected.template === 'map' || Boolean(selected.visual.map);
  const map = blankMap(selected);
  const activeChars = project.characters.filter((c) => selected.visual.characterIds.includes(c.id));

  return (
    <>
      {locked && (
        <div className="notice notice-info" style={{ marginBottom: 14 }}>
          <Icon name="info" size={16} />
          <span>The project is rendering. Editing is locked until the render finishes.</span>
        </div>
      )}
      <div className="storyboard-grid">
        <div className="preview-column">
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className={`player-frame ${project.format === '9:16' ? 'vertical' : 'horizontal'}`}>
              <Player
                key={`${project.id}-${project.format}`}
                ref={playerRef}
                component={ChronoFilm}
                inputProps={{ project, mediaBase: '/media' }}
                durationInFrames={Math.max(1, Math.round(totalSec * project.fps))}
                fps={project.fps}
                compositionWidth={project.width}
                compositionHeight={project.height}
                controls
                clickToPlay
                doubleClickToFullscreen
                spaceKeyToPlayOrPause
                acknowledgeRemotionLicense
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          </div>

          <div className="preview-caption">
            <div className="row row-wrap row-sm">
              <span className="badge badge-gold">Live Remotion preview</span>
              <span>{project.width}×{project.height} · {project.fps} FPS · {totalSec.toFixed(1)} s timeline</span>
            </div>
            <div className="row row-sm row-wrap">
              <Button size="sm" variant="ghost" icon="play" onClick={playScene}>Play scene {safeIndex + 1}</Button>
              <Button size="sm" variant="outline" icon="close" onClick={() => playerRef.current?.pause()}>Pause</Button>
            </div>
          </div>

          {selected.narration.trim() === '' && (
            <div className="notice notice-warn">
              <Icon name="alert" size={16} />
              <span>This scene has no narration yet. Add narration in the Script tab or the Scene text section so the voice-over and subtitles have words to speak.</span>
            </div>
          )}
        </div>

        <div className="panel inspector">
          <div className="row row-between row-wrap" style={{ marginBottom: 6 }}>
            <div>
              <div className="eyebrow">Scene {String(safeIndex + 1).padStart(2, '0')} of {String(scenes.length).padStart(2, '0')}</div>
              <div className="row row-sm" style={{ marginTop: 3 }}>
                <span className="badge badge-gold">{selected.template}</span>
                <span className="tiny muted">{selected.durationSec.toFixed(1)} s · {wordCount(selected.narration)} words</span>
              </div>
            </div>
            <div className="row row-sm">
              <Button size="sm" variant="outline" icon="up" disabled={locked || safeIndex === 0} onClick={() => shiftScene(-1)} title="Move scene earlier" />
              <Button size="sm" variant="outline" icon="down" disabled={locked || safeIndex === scenes.length - 1} onClick={() => shiftScene(1)} title="Move scene later" />
              <Button size="sm" variant="outline" icon="copy" disabled={locked} onClick={duplicateScene} title="Duplicate scene" />
              <Button size="sm" variant="danger" icon="trash" disabled={locked || scenes.length <= 1} onClick={deleteScene} title="Delete scene" />
            </div>
          </div>

          <div className="inspector-section">
            <h4 className="inspector-section-title">Scene setup</h4>
            <div className="stack-sm">
              <div className="grid-2">
                <Field label="Template">
                  <select className="select select-sm" value={selected.template} disabled={locked} onChange={(e) => setTemplate(e.target.value as SceneTemplate)}>
                    {TEMPLATES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </Field>
                <Field label={`Duration · ${selected.durationSec.toFixed(1)} s`}>
                  <input className="range" type="range" min={2} max={24} step={0.5} value={selected.durationSec} disabled={locked} onChange={(e) => updateScene({ durationSec: Number(e.target.value) })} />
                </Field>
              </div>
              <Field label="Scene title">
                <input className="input input-sm" value={selected.title} disabled={locked} onChange={(e) => updateScene({ title: e.target.value })} />
              </Field>
              <div className="grid-2">
                <Field label="Kicker">
                  <input className="input input-sm" value={selected.kicker} disabled={locked} onChange={(e) => updateScene({ kicker: e.target.value })} />
                </Field>
                <Field label="Chapter label">
                  <input className="input input-sm" value={selected.chapter ?? ''} disabled={locked} onChange={(e) => updateScene({ chapter: e.target.value || undefined })} />
                </Field>
              </div>
              <div className="grid-2">
                <Field label="Transition in">
                  <select className="select select-sm" value={selected.transition} disabled={locked} onChange={(e) => updateScene({ transition: e.target.value as Scene['transition'] })}>
                    {TRANSITIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </Field>
                <Field label="Sound effect at cut">
                  <select className="select select-sm" value={selected.sfx ?? ''} disabled={locked} onChange={(e) => updateScene({ sfx: (e.target.value || undefined) as SfxKind | undefined })}>
                    {SFX.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </Field>
              </div>
              <Field label="Narration text">
                <textarea className="textarea" style={{ minHeight: 86, fontFamily: 'var(--font-serif)', fontSize: 16, lineHeight: 1.5, color: 'var(--parchment)' }} value={selected.narration} disabled={locked} onChange={(e) => updateScene({ narration: e.target.value })} />
              </Field>
              <Field label="On-screen text (optional)">
                <input className="input input-sm" value={selected.onScreenText ?? ''} disabled={locked} onChange={(e) => updateScene({ onScreenText: e.target.value || undefined })} placeholder="Short caption shown inside the scene" />
              </Field>
              <Field label="Attribution (quote scenes)">
                <input className="input input-sm" value={selected.attribution ?? ''} disabled={locked} onChange={(e) => updateScene({ attribution: e.target.value || undefined })} placeholder="— Historian, work" />
              </Field>
            </div>
          </div>

          <div className="inspector-section">
            <h4 className="inspector-section-title">Environment, camera &amp; atmosphere</h4>
            <div className="grid-2">
              <Field label="Environment">
                <select className="select select-sm" value={selected.visual.environment} disabled={locked} onChange={(e) => updateVisual({ environment: e.target.value as EnvironmentId })}>
                  {ENVS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Time of day">
                <select className="select select-sm" value={selected.visual.timeOfDay} disabled={locked} onChange={(e) => updateVisual({ timeOfDay: e.target.value as TimeOfDay })}>
                  {TIMES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Camera movement">
                <select className="select select-sm" value={selected.visual.camera} disabled={locked} onChange={(e) => updateVisual({ camera: e.target.value as CameraMove })}>
                  {CAMERAS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Particles">
                <select className="select select-sm" value={selected.visual.particles} disabled={locked} onChange={(e) => updateVisual({ particles: e.target.value as ParticleKind })}>
                  {PARTICLES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Layout side for text">
                <select className="select select-sm" value={selected.visual.preferredSide ?? 'left'} disabled={locked} onChange={(e) => updateVisual({ preferredSide: e.target.value as 'left' | 'right' | 'center' })}>
                  <option value="left">Text on the left</option>
                  <option value="right">Text on the right</option>
                  <option value="center">Centered</option>
                </select>
              </Field>
              <Field label="Artifact symbol">
                <select className="select select-sm" value={selected.visual.symbol ?? ''} disabled={locked} onChange={(e) => updateVisual({ symbol: (e.target.value || undefined) as SymbolKind | undefined })}>
                  {SYMBOLS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
            </div>
            <div className="grid-2" style={{ marginTop: 10 }}>
              <Field label={`Fog density · ${Math.round(selected.visual.fog * 100)}%`}>
                <input className="range" type="range" min={0} max={0.9} step={0.05} value={selected.visual.fog} disabled={locked} onChange={(e) => updateVisual({ fog: Number(e.target.value) })} />
              </Field>
              <Field label="Lighting accent">
                <input type="color" value={selected.visual.accent ?? '#d6a64a'} disabled={locked} onChange={(e) => updateVisual({ accent: e.target.value })} />
              </Field>
            </div>
            {['sea', 'harbor', 'forest'].includes(selected.visual.environment) && (
              <div style={{ marginTop: 10 }}>
                <Field label="Weather">
                  <select className="select select-sm" value={selected.visual.weather ?? 'clear'} disabled={locked} onChange={(e) => updateVisual({ weather: e.target.value === 'clear' ? undefined : (e.target.value as 'storm' | 'wind' | 'rain') })}>
                    <option value="clear">Clear</option>
                    <option value="storm">Storm</option>
                    <option value="wind">Wind</option>
                    <option value="rain">Rain</option>
                  </select>
                </Field>
              </div>
            )}
          </div>

          <div className="inspector-section">
            <h4 className="inspector-section-title">Characters in this scene</h4>
            <div className="char-toggle-grid">
              {project.characters.map((c) => {
                const on = selected.visual.characterIds.includes(c.id);
                return (
                  <button type="button" key={c.id} className={`char-toggle ${on ? 'on' : ''}`} disabled={locked} onClick={() => toggleCharacter(c.id)} title={`${c.name} — ${c.role}`}>
                <span className={`status-dot ${on ? 'on' : ''}`} style={{ width: 6, height: 6 }} />
                    {c.name}
                  </button>
                );
              })}
            </div>
            {project.characters.length === 0 && <div className="field-hint">No characters are attached to this production yet. Create or assign them in the Character lab.</div>}
            {activeChars.length > 0 && (
              <>
                <div className="grid-2" style={{ marginTop: 10 }}>
                  <Field label="Pose">
                    <select className="select select-sm" value={selected.visual.characterPose ?? 'stand'} disabled={locked} onChange={(e) => updateVisual({ characterPose: e.target.value as CharacterPose })}>
                      {POSES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Facial expression">
                    <select className="select select-sm" value={selected.visual.expression ?? 'neutral'} disabled={locked} onChange={(e) => updateVisual({ expression: e.target.value as Expression })}>
                      {EXPRESSIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </Field>
                </div>
                <div style={{ marginTop: 10 }}>
                  <Field label={`Character position · ${Math.round((selected.visual.characterX ?? 0.72) * 100)}% from left`}>
                    <input className="range" type="range" min={0.18} max={0.86} step={0.02} value={selected.visual.characterX ?? 0.72} disabled={locked} onChange={(e) => updateVisual({ characterX: Number(e.target.value) })} />
                  </Field>
                </div>
                <div className="row row-wrap" style={{ marginTop: 10 }}>
                  {activeChars.slice(0, 4).map((c, i) => (
                    <div key={c.id} title={`${c.name} — ${c.role}`} style={{ width: 74, height: 102, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--line-soft)', background: 'radial-gradient(ellipse at 50% 32%, #27486b, #0c1c33 66%, #060e1b)' }}>
                      <CharacterRig character={c} pose={selected.visual.characterPose ?? 'stand'} expression={selected.visual.expression ?? 'neutral'} time={i * 0.9 + 0.5} animate={false} />
                    </div>
                  ))}
                  <Button size="sm" variant="outline" icon="characters" onClick={() => onNavigate('characters')}>Edit designs</Button>
                </div>
              </>
            )}
          </div>

          {showMap && (
            <div className="inspector-section">
              <h4 className="inspector-section-title">Animated map</h4>
              <div className="grid-2">
                <Field label="Map region">
                  <select className="select select-sm" value={map.region} disabled={locked} onChange={(e) => updateMap((m) => ({ ...m, region: e.target.value as MapRegionId }))}>
                    {REGIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </Field>
                <Field label="Map title">
                  <input className="input input-sm" value={map.title ?? ''} disabled={locked} onChange={(e) => updateMap((m) => ({ ...m, title: e.target.value }))} />
                </Field>
              </div>
              <label className="checkbox" style={{ marginTop: 8 }}>
                <input type="checkbox" checked={map.showGraticule !== false} disabled={locked} onChange={(e) => updateMap((m) => ({ ...m, showGraticule: e.target.checked }))} />
                Show latitude / longitude grid
              </label>
              <div className="field-hint" style={{ marginTop: 6 }}>
                {map.routes.length > 0 ? `${map.routes.length} route${map.routes.length === 1 ? '' : 's'} will draw on across the map automatically.` : 'No route is defined for this map yet; markers appear in sequence instead.'}
              </div>

              <div className="stack-sm" style={{ marginTop: 10 }}>
                {map.markers.map((marker, mi) => (
                  <div key={marker.id} style={{ border: '1px solid var(--line-soft)', borderRadius: 10, padding: 9, background: 'rgba(6,17,33,0.45)' }}>
                    <div className="row row-sm row-wrap" style={{ marginBottom: 6 }}>
                      <span className="scene-no" style={{ width: 22, height: 22, fontSize: 11 }}>{mi + 1}</span>
                      <input className="input input-sm grow" style={{ minWidth: 120 }} value={marker.label} disabled={locked} placeholder="Place label" onChange={(e) => updateMap((m) => ({ ...m, markers: m.markers.map((x) => x.id === marker.id ? { ...x, label: e.target.value } : x) }))} />
                      <button type="button" className="btn btn-danger btn-sm btn-icon" disabled={locked} title="Remove marker" onClick={() => updateMap((m) => ({ ...m, markers: m.markers.filter((x) => x.id !== marker.id) }))}><Icon name="trash" size={13} /></button>
                    </div>
                    <div className="grid-3" style={{ gap: 6 }}>
                      <input className="input input-sm" type="number" step={0.5} min={-85} max={85} value={marker.lat} disabled={locked} title="Latitude" onChange={(e) => updateMap((m) => ({ ...m, markers: m.markers.map((x) => x.id === marker.id ? { ...x, lat: Math.max(-85, Math.min(85, Number(e.target.value) || 0)) } : x) }))} />
                      <input className="input input-sm" type="number" step={0.5} min={-180} max={180} value={marker.lng} disabled={locked} title="Longitude" onChange={(e) => updateMap((m) => ({ ...m, markers: m.markers.map((x) => x.id === marker.id ? { ...x, lng: Math.max(-180, Math.min(180, Number(e.target.value) || 0)) } : x) }))} />
                      <select className="select select-sm" value={marker.kind ?? 'city'} disabled={locked} onChange={(e) => updateMap((m) => ({ ...m, markers: m.markers.map((x) => x.id === marker.id ? { ...x, kind: e.target.value as MapMarker['kind'] } : x) }))}>
                        {MARKER_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                      </select>
                    </div>
                    <div className="tiny muted" style={{ marginTop: 4 }}>Latitude {marker.lat.toFixed(1)}°, longitude {marker.lng.toFixed(1)}°</div>
                  </div>
                ))}
              </div>
              <Button
                size="sm"
                variant="ghost"
                icon="plus"
                disabled={locked || map.markers.length >= 20}
                onClick={() => updateMap((m) => ({ ...m, markers: [...m.markers, { id: uid('mk'), label: 'New place', lat: 24, lng: 18, kind: 'city' }] }))}
                className=""
              >
                <span style={{ marginLeft: 0 }}>Add map marker</span>
              </Button>
              {!selected.visual.map && (
                <div className="notice notice-info" style={{ marginTop: 10 }}>
                  <Icon name="info" size={15} />
                  <span>This scene is not a map template, so its map data is kept for later. Switch the template to <strong>Animated map</strong> to show it.</span>
                </div>
              )}
            </div>
          )}

          {selected.template === 'timeline' && (
            <div className="inspector-section">
              <h4 className="inspector-section-title">Timeline events</h4>
              <div className="stack-sm">
                {(selected.timelineItems ?? []).map((item, ti) => (
                  <div className="row row-sm" key={ti}>
                    <input className="input input-sm" style={{ width: 92 }} value={item.year} disabled={locked} placeholder="Year" onChange={(e) => {
                      const arr = [...(selected.timelineItems ?? [])];
                      arr[ti] = { ...arr[ti], year: e.target.value };
                      updateScene({ timelineItems: arr });
                    }} />
                    <input className="input input-sm grow" value={item.label} disabled={locked} placeholder="What happened" onChange={(e) => {
                      const arr = [...(selected.timelineItems ?? [])];
                      arr[ti] = { ...arr[ti], label: e.target.value };
                      updateScene({ timelineItems: arr });
                    }} />
                    <button type="button" className="btn btn-danger btn-sm btn-icon" disabled={locked} onClick={() => updateScene({ timelineItems: (selected.timelineItems ?? []).filter((_, i) => i !== ti) })}><Icon name="trash" size={13} /></button>
                  </div>
                ))}
                <Button size="sm" variant="ghost" icon="plus" disabled={locked || (selected.timelineItems?.length ?? 0) >= 8} onClick={() => updateScene({ timelineItems: [...(selected.timelineItems ?? []), { year: '000', label: 'New event' }] })}>Add event</Button>
              </div>
            </div>
          )}

          <div className="inspector-section">
            <h4 className="inspector-section-title">Scene actions</h4>
            <div className="row row-wrap row-sm">
              <Button size="sm" variant="gold" icon="plus" disabled={locked} onClick={addSceneAfter}>Add scene after</Button>
              <Button size="sm" variant="outline" icon="copy" disabled={locked} onClick={duplicateScene}>Duplicate</Button>
              <Button size="sm" variant="outline" icon="up" disabled={locked || safeIndex === 0} onClick={() => shiftScene(-1)}>Move earlier</Button>
              <Button size="sm" variant="outline" icon="down" disabled={locked || safeIndex === scenes.length - 1} onClick={() => shiftScene(1)}>Move later</Button>
            </div>
          </div>
        </div>
      </div>

      <div className="timeline-wrap">
        <div className="timeline-head">
          <div>
            <div className="eyebrow">Video timeline</div>
            <div className="small muted">Click a scene to preview it. Drag scenes to reorder — all timings, audio and subtitles follow the new order.</div>
          </div>
          <div className="row row-sm row-wrap">
            <span className="badge badge-muted">{scenes.length} scenes</span>
            <span className="badge badge-gold">{totalSec.toFixed(1)} s total</span>
            <Button size="sm" variant="ghost" icon="plus" disabled={locked} onClick={addSceneAfter}>Add scene</Button>
          </div>
        </div>
        <div className="timeline">
          {timings.map((t, i) => {
            const s = t.scene;
            return (
              <button
                type="button"
                key={s.id}
                className={`timeline-scene ${i === safeIndex ? 'active' : ''} ${dragIndex === i ? 'dragging' : ''} ${overIndex === i && dragIndex !== null && dragIndex !== i ? 'drag-over' : ''}`}
                onClick={() => setSelectedIndex(i)}
                draggable={!locked}
                onDragStart={(e) => {
                  if (locked) return;
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', String(i));
                  setDragIndex(i);
                }}
                onDragOver={(e) => {
                  if (dragIndex === null || locked) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setOverIndex(i);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = Number(e.dataTransfer.getData('text/plain'));
                  setDragIndex(null);
                  setOverIndex(null);
                  if (Number.isInteger(from) && from !== i) moveScene(from, i);
                }}
                onDragEnd={() => { setDragIndex(null); setOverIndex(null); }}
                title={`${s.title} — drag to reorder`}
              >
                <div className="t-top">
                  <span>{String(i + 1).padStart(2, '0')} · {s.transition}</span>
                  <span>{s.durationSec.toFixed(1)}s</span>
                </div>
                <div className="t-title">{s.title}</div>
                <div className="t-meta">
                  <span>{TEMPLATES.find((x) => x.value === s.template)?.label ?? s.template}</span>
                  <span>{s.visual.camera}</span>
                </div>
                <span className="t-bar" style={{ width: `${Math.max(8, (s.durationSec / maxDur) * 100)}%` }} />
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
