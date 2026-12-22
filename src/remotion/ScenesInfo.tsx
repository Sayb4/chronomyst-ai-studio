import React from 'react';
import { Backdrop } from './Backdrop';
import { ArtifactSymbol } from './Symbols';
import {
  AnimatedWords,
  ArtifactHalo,
  FONT_DISPLAY,
  FONT_SANS,
  FONT_SERIF,
  GOLD,
  GOLD_LIGHT,
  GoldRule,
  Kicker,
  PARCHMENT,
  appear,
  clampTextLines,
  exitFade,
  firstSentence,
  rgba,
  shorten,
  tween,
} from './SceneParts';
import { clampNum, stagger } from './helpers';
import type { TemplateProps } from './sceneTypes';

export const EvidenceScene: React.FC<TemplateProps> = (props) => {
  const { scene, localSec, progress, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const symbol = scene.visual.symbol ?? 'scroll';
  const text = scene.onScreenText || firstSentence(scene.narration, vertical ? 120 : 160);
  const exit = exitFade(localSec, durationSec, 0.3);
  const tTitle = appear(localSec, 0.28, 0.8);
  const tText = appear(localSec, 0.52, 0.85);
  const pSource = appear(localSec, 0.82, 0.75);
  const titleSize = vertical ? (scene.title.length > 22 ? 46 : 54) : scene.title.length > 24 ? 58 : 68;
  const isSingleWord = text.length <= 22;
  const textSize = isSingleWord ? (vertical ? 76 : 92) : text.length <= 60 ? (vertical ? 40 : 50) : vertical ? 34 : 42;
  const sourceLabel = scene.visual.sourceLabel;

  const stageStyle: React.CSSProperties = vertical
    ? { position: 'absolute', left: '3%', top: '8.5%', width: '94%', height: '39%', zIndex: 2 }
    : { position: 'absolute', left: '4%', top: '8%', width: '43%', height: '82%', zIndex: 2 };
  const panelStyle: React.CSSProperties = vertical
    ? { position: 'absolute', left: '6.5%', top: '49.5%', width: '87%', zIndex: 4 }
    : { position: 'absolute', right: '6%', top: '50%', transform: 'translateY(-49%)', width: '44%', zIndex: 4 };

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: exit }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={progress} time={localSec} width={W} height={H} darken={0.3} vignette={0.84} />
      {vertical ? (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(3,8,17,0.5) 0%, transparent 20%, rgba(3,8,17,0.45) 42%, rgba(3,8,17,0.94) 57%, rgba(2,6,13,0.95) 100%)' }} />
      ) : (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(3,8,17,0.25) 0%, rgba(3,8,17,0.35) 42%, rgba(3,8,17,0.9) 61%, rgba(3,8,17,0.95) 100%)' }} />
      )}
      <div style={stageStyle}>
        <ArtifactHalo accent={accent} localSec={localSec}>
          <ArtifactSymbol kind={symbol} color={accent} glow />
        </ArtifactHalo>
        <div style={{ position: 'absolute', left: vertical ? '6%' : '4%', top: vertical ? '8%' : '5%', opacity: appear(localSec, 0.5, 0.7) }}>
          <span className="film-chip" style={{ fontSize: vertical ? 15 : 16, padding: '9px 18px' }}>
            <span style={{ width: 7, height: 7, background: accent, display: 'inline-block', transform: 'rotate(45deg)' }} />
            Exhibit · Physical Evidence
          </span>
        </div>
        {scene.visual.sourceLabel && !vertical && (
          <div className="film-serif" style={{ position: 'absolute', left: '8%', bottom: '2%', fontSize: 22, fontStyle: 'italic', color: '#bfb6a5', opacity: appear(localSec, 1.05, 0.7) }}>
            Archive plate · {shorten(scene.title, 34)}
          </div>
        )}
      </div>
      <div style={panelStyle}>
        <Kicker text={scene.kicker || 'THE EVIDENCE'} localSec={localSec} delay={0.15} size={vertical ? 19 : 22} color={GOLD_LIGHT} />
        <div
          className="film-display film-title-shadow"
          style={{ fontSize: titleSize, fontWeight: 600, lineHeight: 1.08, marginTop: vertical ? 14 : 22, color: PARCHMENT, opacity: tTitle, transform: `translateY(${tween(tTitle, 24, 0, 'power3.out')}px)` }}
        >
          {scene.title}
        </div>
        <GoldRule width={vertical ? 320 : 400} localSec={localSec} delay={0.42} accent={accent} style={{ marginTop: vertical ? 18 : 24 }} />
        {text && (
          <div
            className={isSingleWord ? 'film-display film-title-shadow' : 'film-serif film-text-shadow'}
            style={{
              fontSize: textSize,
              fontStyle: isSingleWord ? 'normal' : 'italic',
              fontWeight: isSingleWord ? 700 : 600,
              letterSpacing: isSingleWord ? '0.14em' : undefined,
              lineHeight: 1.18,
              color: isSingleWord ? GOLD_LIGHT : '#f1e5cd',
              marginTop: vertical ? 20 : 28,
              ...clampTextLines(4),
              opacity: tText,
              transform: `translateY(${tween(tText, 20, 0, 'power3.out')}px)`,
            }}
          >
            {text}
          </div>
        )}
        {sourceLabel && (
          <div
            style={{
              marginTop: vertical ? 22 : 30,
              padding: vertical ? '14px 20px' : '17px 22px',
              borderLeft: `3px solid ${accent}`,
              background: 'rgba(6,14,27,0.72)',
              opacity: pSource,
              transform: `translateY(${tween(pSource, 14, 0, 'power2.out')}px)`,
            }}
          >
            <div className="film-sans" style={{ fontSize: vertical ? 15 : 16, fontWeight: 700, letterSpacing: '0.24em', color: accent, marginBottom: 6 }}>
              SOURCES
            </div>
            <div className="film-sans" style={{ fontSize: vertical ? 22 : 24, fontWeight: 500, color: '#e9ddc5', lineHeight: 1.35 }}>
              {sourceLabel}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const QuoteScene: React.FC<TemplateProps> = (props) => {
  const { scene, localSec, progress, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const text = scene.onScreenText || firstSentence(scene.narration, vertical ? 120 : 150) || scene.narration;
  const attribution = scene.attribution || (scene.template === 'quote' ? 'THE OPEN QUESTION' : 'CHRONOMYST');
  const exit = exitFade(localSec, durationSec, 0.35);
  const words = text.split(/\s+/).filter(Boolean);
  const textSize = words.length <= 5 ? (vertical ? 88 : 118) : words.length <= 12 ? (vertical ? 68 : 88) : vertical ? 54 : 68;
  const pFrame = appear(localSec, 0.12, 0.9);
  const pAttr = appear(localSec, 0.75 + words.length * 0.035, 0.75);

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: exit }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={progress} time={localSec} width={W} height={H} darken={0.4} vignette={0.9} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 44%, rgba(18,38,64,0.52) 0%, rgba(4,10,20,0.1) 55%, transparent 75%)' }} />
      <div
        style={{
          position: 'absolute',
          left: vertical ? '6%' : '10%',
          width: vertical ? '88%' : '80%',
          top: vertical ? '43.5%' : '47%',
          transform: 'translateY(-50%)',
          textAlign: 'center',
          zIndex: 3,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: pFrame }}>
          <div style={{ width: 2, height: 44, background: `linear-gradient(180deg, transparent, ${accent})`, transform: `scaleY(${pFrame})`, transformOrigin: 'top' }} />
          <div style={{ width: 10, height: 10, background: accent, transform: 'rotate(45deg)', marginTop: 8 }} />
        </div>
        <div style={{ marginTop: vertical ? 22 : 26 }}>
          <Kicker text={scene.kicker || 'THE OPEN QUESTION'} localSec={localSec} delay={0.24} size={vertical ? 19 : 22} align="center" color={GOLD_LIGHT} line={false} />
        </div>
        {scene.title && (
          <div
            className="film-display"
            style={{
              marginTop: vertical ? 14 : 18,
              fontSize: vertical ? 30 : 34,
              fontWeight: 600,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: '#d9c8a8',
              opacity: appear(localSec, 0.32, 0.7) * 0.9,
            }}
          >
            {scene.title}
          </div>
        )}
        <AnimatedWords
          text={text}
          localSec={localSec}
          start={0.42}
          step={vertical ? 0.07 : 0.055}
          dur={0.62}
          style={{
            marginTop: vertical ? 26 : 34,
            fontFamily: FONT_SERIF,
            fontStyle: 'italic',
            fontWeight: 600,
            fontSize: textSize,
            lineHeight: 1.14,
            color: PARCHMENT,
            textShadow: '0 4px 0 rgba(2,6,13,0.45), 0 14px 44px rgba(0,0,0,0.72)',
            paddingLeft: '0.24em',
          }}
        />
        <div style={{ marginTop: vertical ? 30 : 40, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, opacity: pAttr }}>
          <div style={{ height: 1.5, width: vertical ? 64 : 110, background: `linear-gradient(90deg, transparent, ${accent})` }} />
          <div className="film-sans" style={{ fontSize: vertical ? 20 : 23, fontWeight: 600, letterSpacing: '0.24em', color: GOLD_LIGHT, textTransform: 'uppercase', transform: 'translateX(0.12em)' }}>
            {attribution}
          </div>
          <div style={{ height: 1.5, width: vertical ? 64 : 110, background: `linear-gradient(90deg, ${accent}, transparent)` }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: vertical ? 26 : 34, opacity: pAttr * 0.8 }}>
          <div style={{ width: 10, height: 10, background: accent, transform: 'rotate(45deg)' }} />
          <div style={{ width: 2, height: 40, background: `linear-gradient(180deg, ${accent}, transparent)`, marginTop: 8 }} />
        </div>
      </div>
    </div>
  );
};

export const TimelineScene: React.FC<TemplateProps> = (props) => {
  const { scene, localSec, progress, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const exit = exitFade(localSec, durationSec, 0.3);
  const items = (scene.timelineItems && scene.timelineItems.length >= 2 ? scene.timelineItems : [
    { year: '?', label: 'The record is incomplete' },
    { year: '?', label: 'The question remains open' },
  ]).slice(0, vertical ? 6 : 5);
  const n = items.length;
  const pLine = appear(localSec, 0.35, 1.0);
  const tTitle = appear(localSec, 0.2, 0.8);
  const titleSize = vertical ? (scene.title.length > 24 ? 46 : 54) : scene.title.length > 26 ? 54 : 66;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: exit }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={progress} time={localSec} width={W} height={H} darken={0.38} vignette={0.86} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 55%, rgba(22,48,78,0.42) 0%, transparent 62%)' }} />
      {/* Header */}
      <div
        style={{
          position: 'absolute',
          left: vertical ? '6.5%' : '6.5%',
          top: vertical ? '10%' : '8.5%',
          width: vertical ? '87%' : '78%',
          textAlign: vertical ? 'center' : 'left',
          zIndex: 4,
        }}
      >
        <Kicker text={scene.kicker || 'CHRONOLOGY'} localSec={localSec} delay={0.1} size={vertical ? 19 : 22} align={vertical ? 'center' : 'left'} color={GOLD_LIGHT} />
        <div
          className="film-display film-title-shadow"
          style={{ fontSize: titleSize, fontWeight: 600, lineHeight: 1.08, marginTop: vertical ? 14 : 18, color: PARCHMENT, opacity: tTitle, transform: `translateY(${tween(tTitle, 22, 0, 'power3.out')}px)` }}
        >
          {scene.title}
        </div>
        {scene.onScreenText && !vertical && (
          <div className="film-serif" style={{ fontSize: 32, fontStyle: 'italic', color: '#d9ccb5', marginTop: 10, opacity: appear(localSec, 0.45, 0.7) }}>
            {shorten(scene.onScreenText, 120)}
          </div>
        )}
        <GoldRule width={vertical ? 320 : 380} localSec={localSec} delay={0.42} accent={accent} style={{ marginTop: vertical ? 16 : 18, marginLeft: vertical ? 'auto' : 0, marginRight: vertical ? 'auto' : 0 }} />
      </div>
      {/* Timeline */}
      {vertical ? (
        <div style={{ position: 'absolute', left: '6.5%', top: '27.5%', width: '87%', height: '56.5%', zIndex: 3 }}>
          <div style={{ position: 'absolute', left: 205, top: 6, bottom: 6, width: 3, background: `linear-gradient(180deg, ${accent}, ${rgba(accent, 0.35)})`, transform: `scaleY(${pLine})`, transformOrigin: 'top', boxShadow: `0 0 16px ${rgba(accent, 0.5)}` }} />
          {items.map((it, i) => {
            const p = stagger(clampNum((localSec - 0.4) / 1.6, 0, 1), i, n, 0.85, 0.8);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', height: `${100 / n}%`, opacity: p, transform: `translateY(${tween(p, 26, 0, 'power3.out')}px)` }}>
                <div className="film-display" style={{ width: 172, paddingRight: 24, textAlign: 'right', fontSize: 30, fontWeight: 600, color: GOLD_LIGHT, lineHeight: 1.1 }}>{it.year}</div>
                <div style={{ width: 70, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
                  <div style={{ width: 22, height: 22, borderRadius: '50%', background: '#0b1626', border: `4px solid ${accent}`, boxShadow: `0 0 18px ${rgba(accent, 0.65)}`, transform: `scale(${tween(p, 0.4, 1, 'back.out(2)')})` }} />
                </div>
                <div className="film-serif film-text-shadow" style={{ flex: 1, paddingLeft: 18, fontSize: 32, lineHeight: 1.22, color: '#f0e4cc', fontWeight: 500, ...clampTextLines(3) }}>{it.label}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ position: 'absolute', left: '5.5%', top: '27%', width: '89%', height: '55%', zIndex: 3 }}>
          <div style={{ position: 'absolute', left: '3%', right: '3%', top: '44%', height: 3, background: `linear-gradient(90deg, ${rgba(accent, 0.3)}, ${accent} 20%, ${accent} 80%, ${rgba(accent, 0.3)})`, transform: `scaleX(${pLine})`, transformOrigin: 'left', boxShadow: `0 0 20px ${rgba(accent, 0.5)}` }} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
            {items.map((it, i) => {
              const p = stagger(clampNum((localSec - 0.4) / 1.6, 0, 1), i, n, 0.85, 0.8);
              return (
                <div key={i} style={{ position: 'relative', flex: 1, height: '100%' }}>
                  <div className="film-display" style={{ position: 'absolute', left: '50%', bottom: 'calc(56% + 20px)', transform: `translateX(-50%) translateY(${tween(p, -18, 0, 'power3.out')}px)`, opacity: p, fontSize: n > 4 ? 32 : 40, fontWeight: 600, color: GOLD_LIGHT, textShadow: '0 2px 14px rgba(0,0,0,0.7)', whiteSpace: 'nowrap' }}>
                    {it.year}
                  </div>
                  <div style={{ position: 'absolute', left: '50%', top: '44%', width: 24, height: 24, marginLeft: -12, marginTop: -12, borderRadius: '50%', background: '#0b1626', border: `4px solid ${accent}`, boxShadow: `0 0 18px ${rgba(accent, 0.65)}`, opacity: p, transform: `scale(${tween(p, 0.4, 1, 'back.out(2)')})` }} />
                  <div className="film-serif film-text-shadow" style={{ position: 'absolute', left: '50%', top: 'calc(44% + 26px)', width: '88%', transform: `translateX(-50%) translateY(${tween(p, 16, 0, 'power3.out')}px)`, opacity: p, textAlign: 'center', fontSize: n > 4 ? 25 : 28, lineHeight: 1.24, color: '#efe3cb', fontWeight: 500 }}>
                    {it.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const FinaleScene: React.FC<TemplateProps> = (props) => {
  const { scene, project, localSec, progress, durationSec, width: W, height: H } = props;
  const vertical = H > W;
  const accent = scene.visual.accent || GOLD;
  const title = scene.title || 'History Has Secrets.';
  const taglineLine = scene.onScreenText || 'We uncover them.';
  const titleSize = vertical ? (title.length > 22 ? 64 : 78) : title.length > 22 ? 84 : 104;
  const pSym = appear(localSec, 0.1, 0.9);
  const pBrand = appear(localSec, 1.15, 0.85);
  const pMeta = appear(localSec, 1.4, 0.8);
  const float = Math.sin(localSec * 0.9) * 6;
  const research = project.research;
  const stats = research && research.totalCount > 0 ? `${research.supportedCount}/${research.totalCount} scene claims verified · ${research.sources.length} sources` : `${project.scenes.length} scenes · ${Math.round(project.durationSec)} seconds`;

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <Backdrop visual={scene.visual} sceneId={scene.id} progress={progress} time={localSec} width={W} height={H} darken={0.36} vignette={0.88} topGradient={false} />
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 42%, rgba(24,48,78,0.5) 0%, rgba(4,10,20,0.16) 55%, rgba(2,6,13,0.55) 100%)' }} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          paddingLeft: '6%',
          paddingRight: '6%',
          paddingBottom: vertical ? '9%' : '4%',
          zIndex: 4,
        }}
      >
        <Kicker text={scene.kicker || 'CHRONOMYST'} localSec={localSec} delay={0.12} size={vertical ? 19 : 21} align="center" color={GOLD_LIGHT} line={false} />
        <div style={{ width: vertical ? 130 : 170, height: vertical ? 130 : 170, marginTop: vertical ? 8 : 10, opacity: pSym, transform: `translateY(${float}px) scale(${tween(pSym, 0.75, 1, 'back.out(1.5)')})` }}>
          <ArtifactSymbol kind={scene.visual.symbol ?? 'scroll'} color={accent} glow />
        </div>
        <AnimatedWords
          text={title}
          localSec={localSec}
          start={0.46}
          step={0.085}
          dur={0.7}
          style={{
            marginTop: vertical ? 6 : 4,
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: titleSize,
            lineHeight: 1.06,
            color: PARCHMENT,
            textShadow: '0 4px 0 rgba(2,6,13,0.5), 0 14px 44px rgba(0,0,0,0.72)',
            paddingLeft: '0.1em',
          }}
        />
        <AnimatedWords
          text={taglineLine}
          localSec={localSec}
          start={0.86}
          step={0.07}
          dur={0.65}
          style={{
            marginTop: vertical ? 14 : 16,
            fontFamily: FONT_SERIF,
            fontStyle: 'italic',
            fontWeight: 600,
            fontSize: vertical ? 54 : 64,
            lineHeight: 1.15,
            color: GOLD_LIGHT,
            textShadow: '0 2px 18px rgba(0,0,0,0.65)',
            paddingLeft: '0.16em',
          }}
        />
        <GoldRule width={vertical ? 420 : 520} localSec={localSec} delay={0.95} accent={accent} style={{ marginTop: vertical ? 22 : 28 }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: vertical ? 16 : 22, marginTop: vertical ? 24 : 30, opacity: pBrand, transform: `translateY(${tween(pBrand, 14, 0, 'power2.out')}px)` }}>
          <span style={{ width: 8, height: 8, background: accent, transform: 'rotate(45deg)' }} />
          <span className="film-display" style={{ fontSize: vertical ? 34 : 40, fontWeight: 600, letterSpacing: '0.34em', color: PARCHMENT, transform: 'translateX(0.17em)' }}>
            CHRONOMYST
          </span>
          <span style={{ width: 8, height: 8, background: accent, transform: 'rotate(45deg)' }} />
        </div>
        <div className="film-sans" style={{ marginTop: vertical ? 18 : 22, fontSize: vertical ? 16 : 18, fontWeight: 500, letterSpacing: '0.22em', textTransform: 'uppercase', color: '#cfc4b2', lineHeight: 1.7, opacity: pMeta }}>
          {project.brand.ratingLabel || 'Historical Documentary'} · ChronoMyst Original
        </div>
        <div className="film-sans" style={{ marginTop: 8, fontSize: vertical ? 16 : 17, fontWeight: 500, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#a99f8e', opacity: pMeta * 0.9 }}>
          {stats}
        </div>
      </div>
    </div>
  );
};
