import React from 'react';
import type { CharacterDesign } from '../../shared/types';
import { SEED_CHARACTERS } from '../../shared/characters';
import { Backdrop } from './Backdrop';
import { CharacterRig } from './Characters';
import { HistoricalMap } from './HistoricalMap';
import { ArtifactSymbol } from './Symbols';
import {
  AnimatedWords,
  CornerFrame,
  FONT_DISPLAY,
  FONT_SANS,
  FONT_SERIF,
  GOLD,
  GOLD_LIGHT,
  GoldRule,
  Kicker,
  PARCHMENT,
  PortraitArch,
  appear,
  clampNum,
  clampTextLines,
  exitFade,
  firstSentence,
  rgba,
  shorten,
  tween,
} from './SceneParts';
import type { TemplateProps } from './sceneTypes';

function useChars(project: TemplateProps['project'], ids: string[]): CharacterDesign[] {
  return ids
    .map((id) => project.characters.find((c) => c.id === id))
    .filter((c): c is CharacterDesign => Boolean(c))
    .slice(0, 2);
}

export const TitleScene: React.FC<TemplateProps> = (props) => {
  const { scene, project, localSec, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const title = scene.title || project.name;
  const titleSize = vertical ? (title.length > 28 ? 68 : title.length > 18 ? 78 : 88) : title.length > 28 ? 92 : title.length > 18 ? 108 : 124;
  const exit = exitFade(localSec, durationSec, 0.35);
  const tKick = appear(localSec, 0.2, 0.7);
  const tTitle = appear(localSec, 0.4, 0.95);
  const tSub = appear(localSec, 0.85, 0.8);
  const tTag = appear(localSec, 1.15, 0.8);
  const float = Math.sin(localSec * 0.85) * 10;
  const symbolSize = vertical ? '31%' : '33%';
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: exit }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={props.progress} time={localSec} width={W} height={H} darken={vertical ? 0.36 : 0.3} vignette={0.85} topGradient={false} />
      {/* Artifact hero */}
      <div
        style={{
          position: 'absolute',
          right: vertical ? '2%' : '5.5%',
          top: vertical ? '5.5%' : '13%',
          width: vertical ? '44%' : symbolSize,
          aspectRatio: '1 / 1',
          opacity: tween(tTitle, 0.35, 1, 'power2.out'),
          transform: `translateY(${float}px) scale(${tween(tTitle, 0.82, 1, 'power2.out')})`,
        }}
      >
        <ArtifactSymbol kind={scene.visual.symbol ?? 'scroll'} color={accent} glow style={{ opacity: 0.92 }} />
        <div style={{ position: 'absolute', inset: '-9%', border: `1px solid ${rgba(accent, 0.25)}`, borderRadius: '50%', transform: `rotate(${localSec * 1.8}deg)`, borderStyle: 'dashed' }} />
      </div>
      {/* Text block */}
      <div
        style={{
          position: 'absolute',
          left: vertical ? '6.5%' : '7%',
          top: vertical ? '40%' : '50%',
          transform: vertical ? 'none' : 'translateY(-47%)',
          width: vertical ? '87%' : '61%',
          zIndex: 2,
        }}
      >
        <Kicker text={scene.kicker || project.era} localSec={localSec} delay={0.2} size={vertical ? 21 : 24} color={GOLD_LIGHT} />
        <div
          className="film-display film-title-shadow"
          style={{
            fontSize: titleSize,
            fontWeight: 700,
            lineHeight: 1.02,
            marginTop: vertical ? 28 : 34,
            opacity: tTitle,
            transform: `translateY(${tween(tTitle, 34, 0, 'power3.out')}px)`,
            color: PARCHMENT,
            textTransform: 'none',
          }}
        >
          {title}
        </div>
        {(scene.onScreenText || project.tagline) && (
          <div
            className="film-serif film-text-shadow"
            style={{
              fontSize: vertical ? 38 : 44,
              lineHeight: 1.22,
              fontStyle: 'italic',
              color: '#eadcbc',
              marginTop: vertical ? 24 : 28,
              maxWidth: vertical ? '96%' : '86%',
              opacity: tSub,
              transform: `translateY(${tween(tSub, 20, 0, 'power3.out')}px)`,
            }}
          >
            {scene.onScreenText || project.tagline}
          </div>
        )}
        <GoldRule width={vertical ? 430 : 500} localSec={localSec} delay={1.05} accent={accent} style={{ marginTop: vertical ? 32 : 38 }} />
        <div
          className="film-sans"
          style={{
            marginTop: vertical ? 28 : 30,
            fontSize: vertical ? 20 : 22,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            color: GOLD_LIGHT,
            fontWeight: 600,
            opacity: tTag,
            lineHeight: 1.7,
          }}
        >
          {project.tagline || 'History has secrets. We uncover them.'}
        </div>
        <div style={{ marginTop: vertical ? 26 : 30, opacity: tTag * 0.86 }}>
          <span className="film-chip" style={{ fontSize: vertical ? 17 : 18, padding: vertical ? '12px 22px' : '13px 24px' }}>
            <span style={{ width: 7, height: 7, background: accent, transform: 'rotate(45deg)', display: 'inline-block' }} />
            A ChronoMyst Investigation
          </span>
        </div>
      </div>
      {vertical && <div style={{ position: 'absolute', right: '7%', bottom: '9.5%', width: '38%', height: 2, background: `linear-gradient(90deg, transparent, ${rgba(accent, 0.7)})`, opacity: 0.7 }} />}
    </div>
  );
};

export const NarrativeScene: React.FC<TemplateProps> = (props) => {
  const { scene, project, localSec, progress, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const side = scene.visual.preferredSide === 'right' ? 'right' : 'left';
  const chars = useChars(project, scene.visual.characterIds);
  const pose = scene.visual.characterPose ?? (chars.length ? 'walk' : 'stand');
  const expression = scene.visual.expression ?? 'neutral';
  const exit = exitFade(localSec, durationSec, 0.3);
  const titleSize = vertical ? (scene.title.length > 25 ? 48 : 54) : scene.title.length > 26 ? 62 : 74;
  const deck = scene.onScreenText || firstSentence(scene.narration, vertical ? 120 : 158);
  const tTitle = appear(localSec, 0.22, 0.75);
  const tDeck = appear(localSec, 0.5, 0.75);

  const panelStyle: React.CSSProperties = vertical
    ? { position: 'absolute', left: '6.5%', top: '10.5%', width: '87%', zIndex: 4 }
    : {
        position: 'absolute',
        [side]: '6.5%',
        top: '50%',
        transform: 'translateY(-50%)',
        width: '46%',
        zIndex: 4,
      };

  const charBaseX = scene.visual.characterX && scene.visual.characterX > 0.05 ? scene.visual.characterX : side === 'left' ? 0.735 : 0.265;
  const facing = charBaseX > 0.54 ? 'left' : charBaseX < 0.46 ? 'right' : 'center';

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: exit }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={progress} time={localSec} width={W} height={H} darken={0.12} vignette={0.72} />
      {/* Directional readability gradient */}
      {vertical ? (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(3,8,17,0.93) 0%, rgba(3,8,17,0.62) 25%, rgba(3,8,17,0.05) 49%, transparent 62%, rgba(2,6,13,0.45) 82%, rgba(2,6,13,0.92) 100%)' }} />
      ) : (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              side === 'left'
                ? 'linear-gradient(90deg, rgba(3,8,17,0.93) 0%, rgba(3,8,17,0.76) 25%, rgba(3,8,17,0.25) 50%, transparent 68%, rgba(2,6,13,0.35) 100%)'
                : 'linear-gradient(270deg, rgba(3,8,17,0.93) 0%, rgba(3,8,17,0.76) 25%, rgba(3,8,17,0.25) 50%, transparent 68%, rgba(2,6,13,0.35) 100%)',
          }}
        />
      )}
      {/* Characters */}
      {chars.map((ch, i) => {
        const p = appear(localSec, 0.12 + i * 0.14, 0.95);
        const drift = pose === 'walk' ? tween(progress, -W * 0.038, W * 0.038, 'sine.inOut') : 0;
        const xPct = i === 0 ? charBaseX : charBaseX + (charBaseX > 0.5 ? -0.095 : 0.095);
        const heightPct = vertical ? (chars.length > 1 ? (i === 0 ? 48 : 43) : 52) : i === 0 ? 73 : 67;
        const bottomPct = vertical ? (i === 0 ? 17 : 18) : i === 0 ? 9.5 : 10.5;
        return (
          <div
            key={ch.id}
            style={{
              position: 'absolute',
              left: `${clampNum(xPct, 0.14, 0.86) * 100}%`,
              bottom: `${bottomPct}%`,
              height: `${heightPct}%`,
              aspectRatio: '360 / 760',
              zIndex: i === 0 ? 2 : 1,
              opacity: p * (i === 0 ? 1 : 0.95),
              transform: `translateX(calc(-50% + ${drift}px)) translateY(${tween(p, 46, 0, 'power3.out')}px) scale(${tween(p, 0.94, 1, 'power2.out')})`,
            }}
          >
            <div style={{ position: 'absolute', inset: '-6% -10% -2% -10%', background: 'radial-gradient(ellipse at 50% 70%, rgba(0,0,0,0.55), transparent 65%)', zIndex: -1 }} />
            <CharacterRig character={ch} pose={pose} expression={expression} time={localSec + i * 0.7} facing={facing} />
          </div>
        );
      })}
      {/* Text panel */}
      <div style={panelStyle}>
        <Kicker text={scene.kicker || scene.chapter || 'ChronoMyst'} localSec={localSec} delay={0.12} size={vertical ? 20 : 23} color={GOLD_LIGHT} />
        <div
          className="film-display film-title-shadow"
          style={{
            fontSize: titleSize,
            fontWeight: 600,
            lineHeight: 1.08,
            marginTop: vertical ? 18 : 24,
            color: PARCHMENT,
            opacity: tTitle,
            transform: `translateY(${tween(tTitle, 26, 0, 'power3.out')}px)`,
          }}
        >
          {scene.title}
        </div>
        <GoldRule width={vertical ? 360 : 430} localSec={localSec} delay={0.42} accent={accent} style={{ marginTop: vertical ? 22 : 26 }} />
        {deck && (
          <div
            className="film-serif film-text-shadow"
            style={{
              fontSize: vertical ? 34 : 41,
              lineHeight: 1.28,
              fontStyle: 'italic',
              color: '#efe3c9',
              marginTop: vertical ? 22 : 28,
              maxWidth: vertical ? '97%' : '97%',
              ...clampTextLines(vertical ? 3 : 4),
              opacity: tDeck,
              transform: `translateY(${tween(tDeck, 18, 0, 'power3.out')}px)`,
            }}
          >
            {deck}
          </div>
        )}
      </div>
    </div>
  );
};

export const MapScene: React.FC<TemplateProps> = (props) => {
  const { scene, localSec, progress, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const config = scene.visual.map ?? { region: 'world' as const, markers: [], routes: [], title: 'Locate the case', showGraticule: true };
  const exit = exitFade(localSec, durationSec, 0.3);
  const pCard = appear(localSec, 0.08, 0.9);
  const tTitle = appear(localSec, 0.35, 0.75);
  const routes = config.routes.slice(0, vertical ? 2 : 3);
  const markers = config.markers.filter((m) => m.note).slice(0, vertical ? 3 : 4);
  const titleSize = vertical ? (scene.title.length > 22 ? 44 : 52) : scene.title.length > 24 ? 46 : 56;

  const mapCardStyle: React.CSSProperties = vertical
    ? { position: 'absolute', left: '5%', top: '16.5%', width: '90%', height: '40.5%', zIndex: 3 }
    : { position: 'absolute', left: '5.5%', top: '15.5%', width: '62.5%', height: '69.5%', zIndex: 3 };

  const panelStyle: React.CSSProperties = vertical
    ? { position: 'absolute', left: '6.5%', top: '59%', width: '87%', zIndex: 4 }
    : { position: 'absolute', left: '70%', top: '16.5%', width: '25%', zIndex: 4 };

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: exit }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={progress} time={localSec} width={W} height={H} darken={0.42} vignette={0.85} showEnvironment={false} />
      {/* faint blue map-room backdrop */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 32% 46%, rgba(22,52,84,0.56) 0%, rgba(5,12,24,0.15) 55%, transparent 75%)' }} />
      <div style={mapCardStyle}>
        <div
          className="film-card"
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            borderRadius: 8,
            opacity: pCard,
            transform: `translateY(${tween(pCard, 34, 0, 'power3.out')}px) scale(${tween(pCard, 0.95, 1, 'power2.out')})`,
            boxShadow: '0 30px 90px rgba(0,0,0,0.65), 0 0 0 1px rgba(214,166,74,0.18)',
          }}
        >
          <HistoricalMap config={config} progress={progress} time={localSec} accent={accent} showLabels />
          <CornerFrame color={accent} size={26} inset={12} />
          <div style={{ position: 'absolute', left: 20, top: 16 }}>
            <span className="film-chip" style={{ fontSize: vertical ? 15 : 16, padding: '9px 16px', background: 'rgba(4,10,20,0.82)' }}>
              <span className="film-progress-dot" style={{ background: accent }} />
              Animated Historical Map
            </span>
          </div>
        </div>
      </div>
      <div style={panelStyle}>
        <Kicker text={scene.kicker || 'THE HISTORICAL MAP'} localSec={localSec} delay={0.25} size={vertical ? 19 : 21} color={GOLD_LIGHT} />
        <div
          className="film-display film-title-shadow"
          style={{
            fontSize: titleSize,
            fontWeight: 600,
            lineHeight: 1.08,
            marginTop: vertical ? 14 : 20,
            color: PARCHMENT,
            opacity: tTitle,
            transform: `translateY(${tween(tTitle, 22, 0, 'power3.out')}px)`,
          }}
        >
          {scene.title}
        </div>
        {config.title && (
          <div className="film-serif" style={{ fontSize: vertical ? 28 : 29, fontStyle: 'italic', color: '#e3d4b7', marginTop: vertical ? 12 : 14, lineHeight: 1.25, opacity: appear(localSec, 0.52, 0.7) }}>
            {config.title}
          </div>
        )}
        <GoldRule width={vertical ? 300 : 260} localSec={localSec} delay={0.6} accent={accent} style={{ marginTop: vertical ? 16 : 22 }} />
        {routes.length > 0 && (
          <div style={{ marginTop: vertical ? 16 : 22 }}>
            <div className="film-sans" style={{ fontSize: vertical ? 16 : 17, fontWeight: 700, letterSpacing: '0.22em', color: accent, marginBottom: 10, opacity: appear(localSec, 0.68, 0.6) }}>
              ROUTES
            </div>
            {routes.map((r, i) => {
              const p = appear(localSec, 0.72 + i * 0.1, 0.6);
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, opacity: p, transform: `translateX(${tween(p, 16, 0, 'power2.out')}px)` }}>
                  <svg width="42" height="12" viewBox="0 0 42 12" style={{ flexShrink: 0 }}>
                    <line x1="0" y1="6" x2="42" y2="6" stroke={r.color || accent} strokeWidth="3.5" strokeLinecap="round" />
                    <circle cx="38" cy="6" r="4.5" fill="#fff1c8" stroke={r.color || accent} strokeWidth="2" />
                  </svg>
                  <span className="film-sans" style={{ fontSize: vertical ? 23 : 22, color: '#eadfc8', lineHeight: 1.25 }}>
                    {r.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        {markers.length > 0 && (
          <div style={{ marginTop: vertical ? 12 : 20 }}>
            <div className="film-sans" style={{ fontSize: vertical ? 16 : 17, fontWeight: 700, letterSpacing: '0.22em', color: accent, marginBottom: 10, opacity: appear(localSec, 0.86, 0.6) }}>
              PLACES
            </div>
            {markers.map((m, i) => {
              const p = appear(localSec, 0.9 + i * 0.11, 0.6);
              return (
                <div key={m.id} style={{ display: 'flex', gap: 12, marginBottom: vertical ? 8 : 11, opacity: p, transform: `translateY(${tween(p, 12, 0, 'power2.out')}px)` }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: accent, marginTop: 8, flexShrink: 0, boxShadow: `0 0 12px ${rgba(accent, 0.8)}` }} />
                  <div>
                    <div className="film-sans" style={{ fontSize: vertical ? 22 : 21, fontWeight: 600, color: PARCHMENT, lineHeight: 1.25 }}>{m.label}</div>
                    {m.note && (
                      <div className="film-serif" style={{ fontSize: vertical ? 24 : 24, fontStyle: 'italic', color: '#c8bfae', lineHeight: 1.2, ...clampTextLines(vertical ? 1 : 2) }}>{m.note}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!config.title && !routes.length && !markers.length && (
          <div className="film-serif" style={{ fontSize: 28, fontStyle: 'italic', color: '#cfc4b0', marginTop: 16 }}>
            Add markers and routes to this map in the scene editor.
          </div>
        )}
        {vertical && (
          <div className="film-serif" style={{ position: 'absolute', right: 0, top: 0, fontSize: 26, fontStyle: 'italic', color: '#d9c9a9', opacity: 0.85 }}>
            {shorten(scene.onScreenText || '', 60)}
          </div>
        )}
      </div>
    </div>
  );
};

export const CharacterScene: React.FC<TemplateProps> = (props) => {
  const { scene, project, localSec, progress, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const fallback = SEED_CHARACTERS.find((c) => c.id === 'char_voss') ?? SEED_CHARACTERS[0];
  const character = useChars(project, scene.visual.characterIds)[0] ?? fallback;
  const pose = scene.visual.characterPose && scene.visual.characterPose !== 'stand' ? scene.visual.characterPose : 'stand';
  const expression = scene.visual.expression ?? 'curious';
  const exit = exitFade(localSec, durationSec, 0.3);
  const name = scene.title || character.name;
  const nameSize = vertical ? (name.length > 20 ? 48 : 58) : name.length > 20 ? 60 : 74;
  const tKick = appear(localSec, 0.15, 0.6);
  const tName = appear(localSec, 0.28, 0.8);
  const pBio = appear(localSec, 0.58, 0.8);
  const pChip = appear(localSec, 0.8, 0.7);
  const roleLine = [character.role, character.era].filter(Boolean).join('  \u00b7  ');
  const chipText = scene.onScreenText || (scene.narration ? firstSentence(scene.narration, 110) : '');
  const floatIn = tween(appear(localSec, 0.08, 1.0), 36, 0, 'power3.out');
  const walkDrift = pose === 'walk' ? tween(progress, -W * 0.03, W * 0.03, 'sine.inOut') : 0;

  const stageStyle: React.CSSProperties = vertical
    ? { position: 'absolute', left: '7%', top: '9.2%', width: '86%', height: '47%', zIndex: 2 }
    : { position: 'absolute', right: '4%', top: '7%', width: '42%', height: '81%', zIndex: 2 };

  const dossierStyle: React.CSSProperties = vertical
    ? { position: 'absolute', left: '6.5%', top: '58%', width: '87%', zIndex: 4 }
    : { position: 'absolute', left: '6.5%', top: '50%', transform: 'translateY(-50%)', width: '46.5%', zIndex: 4 };

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: exit }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={progress} time={localSec} width={W} height={H} darken={0.28} vignette={0.82} />
      {vertical ? (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(3,8,17,0.46) 0%, transparent 22%, rgba(3,8,17,0.55) 48%, rgba(3,8,17,0.95) 63%, rgba(2,6,13,0.95) 100%)' }} />
      ) : (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(3,8,17,0.96) 0%, rgba(3,8,17,0.82) 38%, rgba(3,8,17,0.3) 58%, transparent 76%, rgba(2,6,13,0.35) 100%)' }} />
      )}
      {/* Portrait stage */}
      <div style={{ ...stageStyle, opacity: name ? 1 : 0, transform: `translateY(${floatIn}px)` }}>
        <div style={{ position: 'absolute', inset: 0, opacity: tween(exitFade(localSec, durationSec, 0.3), 1, 1), transform: `translateY(${floatIn}px)` }}>
          <PortraitArch accent={accent} localSec={localSec}>
            <div style={{ position: 'absolute', inset: 0, opacity: tween(exitFade(localSec, durationSec, 0.3), 1, 1), transform: `translateY(${floatIn}px)` }}>
              <CharacterRig character={character} pose={pose} expression={expression} time={localSec} facing="center" />
            </div>
          </PortraitArch>
        </div>
        <div style={{ position: 'absolute', left: '50%', bottom: '-3%', transform: 'translateX(-50%)', zIndex: 5 }}>
          <span className="film-chip" style={{ fontSize: vertical ? 15 : 16, padding: '8px 18px', opacity: pChip, backdropFilter: 'none' }}>
            <span style={{ width: 7, height: 7, background: accent, transform: 'rotate(45deg)', display: 'inline-block' }} />
            Character File
          </span>
        </div>
      </div>
      {/* Dossier */}
      <div style={dossierStyle}>
        <Kicker text={scene.kicker || 'KEY FIGURE'} localSec={localSec} delay={0.15} size={vertical ? 19 : 22} color={GOLD_LIGHT} />
        <div
          className="film-display film-title-shadow"
          style={{ fontSize: nameSize, fontWeight: 600, lineHeight: 1.07, marginTop: vertical ? 14 : 22, color: PARCHMENT, opacity: tName, transform: `translateY(${tween(tName, 26, 0, 'power3.out')}px)` }}
        >
          {name}
        </div>
        <div className="film-sans" style={{ marginTop: vertical ? 12 : 16, fontSize: vertical ? 21 : 24, fontWeight: 600, letterSpacing: '0.13em', textTransform: 'uppercase', color: GOLD_LIGHT, lineHeight: 1.5, opacity: appear(localSec, 0.4, 0.7) }}>
          {roleLine}
        </div>
        <GoldRule width={vertical ? 340 : 410} localSec={localSec} delay={0.48} accent={accent} style={{ marginTop: vertical ? 18 : 22 }} />
        {character.bio && (
          <div
            className="film-serif film-text-shadow"
            style={{ marginTop: vertical ? 16 : 22, fontSize: vertical ? 29 : 33, lineHeight: 1.3, color: '#ece0c8', ...clampTextLines(vertical ? 3 : 5), opacity: pBio, transform: `translateY(${tween(pBio, 16, 0, 'power2.out')}px)` }}
          >
            {character.bio}
          </div>
        )}
        {chipText && (
          <div style={{ marginTop: vertical ? 16 : 24, display: 'flex', gap: 14, alignItems: 'stretch', opacity: pChip, transform: `translateY(${tween(pChip, 14, 0, 'power2.out')}px)` }}>
            <div style={{ width: 4, background: accent, borderRadius: 2, flexShrink: 0 }} />
            <div className="film-sans" style={{ fontSize: vertical ? 19 : 20, lineHeight: 1.5, letterSpacing: '0.1em', textTransform: 'uppercase', fontWeight: 600, color: GOLD_LIGHT, ...clampTextLines(2) }}>
              {chipText}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
