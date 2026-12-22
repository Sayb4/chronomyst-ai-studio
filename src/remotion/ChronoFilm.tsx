import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Cue, Project } from '../../shared/types';
import { buildTimedCues, clamp, sceneTimings } from '../../shared/utils';
import '../fonts';
import './film.css';
import { SceneRenderer } from './SceneRenderer';
import { FONT_DISPLAY, FONT_SANS, GOLD, GOLD_LIGHT, PARCHMENT, clampNum, rgba, tween } from './SceneParts';

export interface ChronoFilmProps {
  project: Project;
  /** Base URL for media files (e.g. "/media" in the Player, absolute URL for Remotion renders). */
  mediaBase?: string;
  [key: string]: unknown;
}

function resolveMediaUrl(mediaBase: string, file: string): string {
  if (/^https?:\/\//i.test(file) || file.startsWith('data:')) return file;
  // Stored media paths are site-absolute, e.g. "/media/projects/<id>/audio/clip.wav".
  // Re-base them onto mediaBase (which already ends with "/media") for the renderer's absolute origin.
  const suffix = file.startsWith('/media/') ? file.slice('/media'.length) : file.startsWith('/') ? file : `/${file}`;
  const base = mediaBase.replace(/\/+$/, '');
  return `${base}${suffix}`;
}

const SubtitleBar: React.FC<{ cue: Cue; currentSec: number; vertical: boolean; width: number }> = ({ cue, currentSec, vertical, width }) => {
  const local = currentSec - cue.startSec;
  const p = tween(local / 0.16, 0, 1, 'power2.out');
  const exit = 1 - tween((currentSec - (cue.endSec - 0.07)) / 0.07, 0, 1, 'power1.in') * 0.65;
  const words = cue.words && cue.words.length > 0 ? cue.words : null;
  const activeWordIndex = words ? words.findIndex((w) => currentSec >= w.startSec - 0.03 && currentSec <= w.endSec + 0.03) : -1;
  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: vertical ? 132 : 46,
        width: 'fit-content',
        maxWidth: vertical ? width * 0.925 : Math.min(1380, width * 0.8),
        transform: `translateX(-50%) translateY(${tween(p, 16, 0, 'power2.out')}px) scale(${tween(p, 0.985, 1, 'power2.out')})`,
        opacity: clampNum(p * exit, 0, 1),
        zIndex: 40,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: vertical ? 16 : 18,
          background: 'rgba(4, 10, 20, 0.8)',
          border: `1px solid ${rgba(GOLD, 0.34)}`,
          borderRadius: 12,
          boxShadow: '0 12px 44px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05)',
          padding: vertical ? '17px 26px 18px 22px' : '14px 30px 15px 26px',
        }}
      >
        <span style={{ width: 4, alignSelf: 'stretch', background: `linear-gradient(180deg, ${GOLD}, ${rgba(GOLD, 0.25)})`, borderRadius: 3, flexShrink: 0 }} />
        <div
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 600,
            fontSize: vertical ? 40 : 35,
            lineHeight: 1.28,
            letterSpacing: '0.004em',
            color: PARCHMENT,
            textAlign: 'center',
            textShadow: '0 2px 10px rgba(0,0,0,0.65)',
          }}
        >
          {words
            ? words.map((w, i) => {
                const spoken = activeWordIndex >= 0 && i === activeWordIndex;
                const passed = activeWordIndex >= 0 && i < activeWordIndex;
                return (
                  <span
                    key={`${w.word}-${i}`}
                    style={{
                      display: 'inline-block',
                      marginRight: '0.26em',
                      color: spoken ? '#ffe4a8' : passed ? '#f4ead6' : PARCHMENT,
                      transform: spoken ? 'translateY(-1px)' : undefined,
                      textShadow: spoken ? '0 0 18px rgba(240,199,122,0.55)' : undefined,
                    }}
                  >
                    {w.word}
                  </span>
                );
              })
            : cue.text}
        </div>
      </div>
    </div>
  );
};

const BrandHud: React.FC<{ project: Project; sceneLabel?: string; sceneNumber: number; total: number; vertical: boolean; width: number }> = ({ project, sceneLabel, sceneNumber, total, vertical, width }) => {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 35, pointerEvents: 'none' }}>
      {/* Top-left brand lockup */}
      <div style={{ position: 'absolute', left: vertical ? 44 : 58, top: vertical ? 50 : 40, display: 'flex', alignItems: 'center', gap: vertical ? 12 : 15, opacity: 0.92 }}>
        <svg width={vertical ? 30 : 34} height={vertical ? 30 : 34} viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="15" fill="none" stroke={GOLD} strokeWidth="1.6" opacity="0.8" />
          <path d="M 18 4 L 22 14 L 32 18 L 22 22 L 18 32 L 14 22 L 4 18 L 14 14 Z" fill="rgba(214,166,74,0.18)" stroke={GOLD} strokeWidth="1.4" />
          <circle cx="18" cy="18" r="4.2" fill={GOLD} />
          <line x1="18" y1="0" x2="18" y2="6" stroke={GOLD} strokeWidth="1.6" />
        </svg>
        <div>
          <div className="film-display" style={{ fontSize: vertical ? 23 : 26, fontWeight: 600, letterSpacing: '0.28em', color: PARCHMENT, lineHeight: 1.1, transform: 'translateX(0.14em)' }}>
            CHRONOMYST
          </div>
          <div style={{ height: 1, width: '100%', background: `linear-gradient(90deg, ${GOLD}, transparent)`, marginTop: 7, opacity: 0.65 }} />
        </div>
      </div>
      {/* Top-right case info */}
      <div style={{ position: 'absolute', right: vertical ? 44 : 58, top: vertical ? 56 : 46, textAlign: 'right', opacity: 0.78 }}>
        <div className="film-sans" style={{ fontSize: vertical ? 15 : 16, fontWeight: 600, letterSpacing: '0.22em', textTransform: 'uppercase', color: GOLD_LIGHT }}>
          {sceneLabel || project.brand.ratingLabel || 'Historical Documentary'}
        </div>
        <div className="film-sans" style={{ fontSize: vertical ? 14 : 15, fontWeight: 500, letterSpacing: '0.18em', color: 'rgba(243,232,210,0.72)', marginTop: 6 }}>
          {String(sceneNumber).padStart(2, '0')} / {String(Math.max(1, total)).padStart(2, '0')}
        </div>
      </div>
      {/* Thin cinematic inner frame */}
      <div style={{ position: 'absolute', inset: vertical ? 20 : 22, border: `1px solid ${rgba(GOLD, 0.14)}`, borderRadius: 3 }} />
      <div style={{ position: 'absolute', right: vertical ? 36 : 52, bottom: vertical ? 34 : 26, width: width * 0.16, height: 1.5, background: `linear-gradient(90deg, transparent, ${rgba(GOLD, 0.55)})` }} />
    </div>
  );
};

/**
 * The main ChronoMyst film composition. It is used by:
 *  - @remotion/player for live preview inside the studio
 *  - @remotion/renderer for automatic MP4 rendering
 */
export const ChronoFilm: React.FC<ChronoFilmProps> = ({ project, mediaBase = '/media' }) => {
  const frame = useCurrentFrame();
  const config = useVideoConfig();
  const W = config.width || project.width || 1920;
  const H = config.height || project.height || 1080;
  const fps = config.fps || project.fps || 30;
  const vertical = H > W;
  const timings = useMemo(() => sceneTimings(project.scenes), [project.scenes]);
  const totalDuration = Math.max(0.1, timings.length ? timings[timings.length - 1].endSec : project.durationSec || 1);
  const currentSec = clamp(frame / fps, 0, Math.max(0, totalDuration - 0.0001));
  const active = timings.find((t) => frame >= t.startFrame && frame < t.endFrame) ?? timings[timings.length - 1];
  const scene = active?.scene;
  const localFrame = active ? Math.max(0, frame - active.startFrame) : 0;
  const localSec = active ? Math.max(0, (frame - active.startFrame) / fps) : 0;
  const sceneDur = scene ? Math.max(0.5, scene.durationSec) : 1;
  const progress = clamp(localSec / sceneDur, 0, 1);

  const cues = useMemo(() => {
    if (project.audio.subtitles.length > 0) return project.audio.subtitles;
    return buildTimedCues(project.scenes, project.audio.narration, 0.25);
  }, [project.audio.subtitles, project.audio.narration, project.scenes]);
  const activeCue = cues.find((c) => currentSec >= c.startSec - 0.01 && currentSec <= c.endSec + 0.02);

  // Scene transition: fade or dip-to-black at both ends; the finale fades out at the end of the film.
  let overlayOpacity = 0;
  if (scene && active) {
    const t = scene.transition || 'fade';
    const fadeInDur = t === 'dip-to-black' ? 0.6 : 0.4;
    const fadeOutDur = t === 'dip-to-black' ? 0.55 : 0.26;
    const inStart = active.index === 0 ? 1 : t === 'dip-to-black' ? 0.98 : 0.72;
    const startBlack = inStart * (1 - tween(localSec / fadeInDur, 0, 1, 'power2.out'));
    const endBlack = (t === 'dip-to-black' ? 1 : 0.72) * tween((localSec - (sceneDur - fadeOutDur)) / fadeOutDur, 0, 1, 'power1.in');
    overlayOpacity = Math.max(startBlack, endBlack);
  }
  if (timings.length > 0 && currentSec > totalDuration - 0.95) {
    overlayOpacity = Math.max(overlayOpacity, tween((currentSec - (totalDuration - 0.95)) / 0.9, 0, 1, 'power1.in'));
  }
  const wipeScene = scene && scene.transition === 'wipe' ? clamp(1 - localSec / 0.55, 0, 1) : 0;

  if (!scene) {
    return (
      <AbsoluteFill className="film-root" style={{ background: 'radial-gradient(ellipse at 50% 40%, #12233b 0%, #060d19 65%, #03070f 100%)', width: W, height: H, alignItems: 'center', justifyContent: 'center', display: 'flex' }}>
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div className="film-display" style={{ fontSize: vertical ? 54 : 76, fontWeight: 700, color: PARCHMENT, letterSpacing: '0.12em' }}>CHRONOMYST</div>
          <div className="film-serif" style={{ fontSize: vertical ? 34 : 42, fontStyle: 'italic', color: GOLD_LIGHT, marginTop: 18 }}>History has secrets. We uncover them.</div>
          <div className="film-sans" style={{ fontSize: 20, letterSpacing: '0.22em', color: 'rgba(243,232,210,0.6)', marginTop: 34, textTransform: 'uppercase' }}>Add a scene to begin</div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill className="film-root" style={{ background: '#03070f', width: W, height: H, overflow: 'hidden' }}>
      {active && (
        <SceneRenderer
          scene={scene}
          project={project}
          localSec={localSec}
          progress={progress}
          durationSec={sceneDur}
          width={W}
          height={H}
          sceneIndex={active.index}
          totalScenes={timings.length}
        />
      )}

      {/* Voice-over, original music and SFX */}
      {project.audio.music && (
        <Audio src={resolveMediaUrl(mediaBase, project.audio.music.file)} volume={project.audio.music.volume} loop={false} />
      )}
      {timings.map((t) => {
        const clip = project.audio.narration.find((c) => c.sceneId === t.scene.id);
        if (!clip) return null;
        const from = Math.round((t.startSec + 0.25) * fps);
        const avail = Math.max(0.1, t.endSec - t.startSec - 0.25);
        const durFrames = Math.max(1, Math.round(Math.min(clip.durationSec + 0.3, avail) * fps));
        return (
          <Sequence key={`vo-${clip.sceneId}`} from={from} durationInFrames={durFrames} layout="none">
            <Audio src={resolveMediaUrl(mediaBase, clip.file)} volume={1} />
          </Sequence>
        );
      })}
      {project.audio.sfx.map((cue) => {
        const from = Math.round(cue.atSec * fps);
        const durFrames = Math.round(2.8 * fps);
        return (
          <Sequence key={`sfx-${cue.id}`} from={from} durationInFrames={durFrames} layout="none">
            <Audio src={resolveMediaUrl(mediaBase, cue.file)} volume={cue.volume} />
          </Sequence>
        );
      })}

      {/* Animated synchronized subtitles.
          Keep word styling simple here: Chromium's text-wrap: balance crashes the
          renderer tab when the caption line contains inline-block word spans. */}
      {activeCue && <SubtitleBar cue={activeCue} currentSec={currentSec} vertical={vertical} width={W} />}

      {/* Brand HUD */}
      {scene.template !== 'finale' && scene.template !== 'title' && (
        <BrandHud project={project} sceneLabel={scene.chapter || project.brand.ratingLabel} sceneNumber={active ? active.index + 1 : 1} total={timings.length} vertical={vertical} width={W} />
      )}
      {scene.template === 'title' && (
        <div style={{ position: 'absolute', left: vertical ? 44 : 58, top: vertical ? 50 : 40, zIndex: 35, opacity: 0.9 }}>
          <div className="film-display" style={{ fontSize: vertical ? 23 : 26, fontWeight: 600, letterSpacing: '0.28em', color: PARCHMENT, transform: 'translateX(0.14em)' }}>CHRONOMYST</div>
          <div style={{ height: 1, background: `linear-gradient(90deg, ${GOLD}, transparent)`, marginTop: 7, opacity: 0.65 }} />
        </div>
      )}

      {/* Wipe light sweep */}
      {wipeScene > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 38,
            pointerEvents: 'none',
            background: `linear-gradient(100deg, transparent ${(1 - wipeScene) * 100 - 18}%, rgba(240,215,155,0.32) ${(1 - wipeScene) * 100 - 6}%, rgba(255,246,220,0.55) ${(1 - wipeScene) * 100}%, rgba(240,215,155,0.2) ${(1 - wipeScene) * 100 + 5}%, transparent ${(1 - wipeScene) * 100 + 16}%)`,
          }}
        />
      )}

      {/* Fade / dip-to-black overlay */}
      <div style={{ position: 'absolute', inset: 0, background: '#02060d', opacity: clampNum(overlayOpacity, 0, 1), zIndex: 36, pointerEvents: 'none' }} />

      {/* Film grain (deterministic per frame) */}
      <div
        className="film-grain"
        style={{
          position: 'absolute',
          inset: -260,
          zIndex: 39,
          pointerEvents: 'none',
          backgroundPosition: `${(frame * 37) % 260}px ${(frame * 53) % 340}px, ${(frame * 29) % 340}px ${(frame * 41) % 260}px`,
        }}
      />
      <div className="film-vignette-frame" style={{ position: 'absolute', inset: 0, zIndex: 37, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};
