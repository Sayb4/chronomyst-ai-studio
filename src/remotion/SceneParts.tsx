import React from 'react';
import { clampNum, rgba, tween } from './helpers';

export const FONT_DISPLAY = "'Cinzel', 'Times New Roman', Georgia, serif";
export const FONT_SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif";
export const FONT_SANS = "'Inter', 'Segoe UI', Arial, sans-serif";
export const GOLD = '#d6a64a';
export const GOLD_LIGHT = '#f0d79b';
export const PARCHMENT = '#f3e8d2';
export const INK = '#081120';

export function appear(localSec: number, delay: number, dur = 0.65): number {
  return tween((localSec - delay) / Math.max(0.05, dur), 0, 1, 'power3.out');
}

export function exitFade(localSec: number, durationSec: number, fade = 0.32): number {
  return 1 - tween((localSec - (durationSec - fade)) / fade, 0, 1, 'power1.in');
}

export function firstSentence(text: string, max = 150): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const m = clean.match(/^[^.!?…]+[.!?…]?/);
  let s = (m ? m[0] : clean).trim();
  if (s.length > max) {
    const cut = s.slice(0, max - 1);
    const lastSpace = cut.lastIndexOf(' ');
    s = `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max - 1).replace(/[,;:.\s]+$/, '')}…`;
  }
  return s;
}

export function shorten(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return `${cut.slice(0, sp > max * 0.6 ? sp : max - 1).replace(/[,;:.\s]+$/, '')}…`;
}

export const Kicker: React.FC<{
  text: string;
  localSec: number;
  delay?: number;
  size?: number;
  align?: 'left' | 'center' | 'right';
  color?: string;
  line?: boolean;
  style?: React.CSSProperties;
}> = ({ text, localSec, delay = 0, size = 22, align = 'left', color = GOLD, line = true, style }) => {
  if (!text) return null;
  const p = appear(localSec, delay, 0.55);
  const lineP = appear(localSec, delay + 0.15, 0.7);
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
        gap: Math.round(size * 0.62),
        opacity: p,
        transform: `translateY(${tween(p, 14, 0, 'power3.out')}px)`,
        fontFamily: FONT_SANS,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: '0.24em',
        textTransform: 'uppercase',
        color,
        lineHeight: 1.35,
        textShadow: '0 2px 12px rgba(0,0,0,0.65)',
        ...style,
      }}
    >
      {line && <span style={{ display: 'inline-block', width: Math.round(size * 2.5) * lineP, height: 2, background: color, opacity: 0.85, flexShrink: 0 }} />}
      <span style={{ transform: 'translateX(0.12em)' }}>{text}</span>
      {line && align === 'center' && <span style={{ display: 'inline-block', width: Math.round(size * 2.5) * lineP, height: 2, background: color, opacity: 0.85, flexShrink: 0 }} />}
    </div>
  );
};

export const GoldRule: React.FC<{ width?: number; localSec: number; delay?: number; accent?: string; style?: React.CSSProperties }> = ({ width = 320, localSec, delay = 0, accent = GOLD, style }) => {
  const p = appear(localSec, delay, 0.75);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, width, opacity: Math.min(1, p * 1.4), ...style }}>
      <div style={{ height: 2, flex: 1, background: `linear-gradient(90deg, ${accent}, ${rgba(accent, 0.25)})`, transform: `scaleX(${p})`, transformOrigin: 'left center' }} />
      <div style={{ width: 9, height: 9, background: accent, transform: `rotate(45deg) scale(${p})`, opacity: 0.95, flexShrink: 0 }} />
      <div style={{ height: 2, flex: 1, background: `linear-gradient(90deg, ${rgba(accent, 0.25)}, ${accent})`, transform: `scaleX(${p})`, transformOrigin: 'right center' }} />
    </div>
  );
};

export const AnimatedWords: React.FC<{
  text: string;
  localSec: number;
  start?: number;
  step?: number;
  dur?: number;
  style?: React.CSSProperties;
  accentWords?: string[];
  accentColor?: string;
}> = ({ text, localSec, start = 0, step = 0.055, dur = 0.55, style, accentWords, accentColor = GOLD_LIGHT }) => {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <div style={style}>
      {words.map((w, i) => {
        const p = appear(localSec, start + i * step, dur);
        const isAccent = accentWords?.some((a) => w.toLowerCase().replace(/[^a-z]/g, '') === a.toLowerCase());
        return (
          <span
            key={`${w}-${i}`}
            style={{
              display: 'inline-block',
              opacity: p,
              transform: `translateY(${tween(p, 26, 0, 'power3.out')}px)`,
              marginRight: '0.24em',
              color: isAccent ? accentColor : undefined,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

export const CornerFrame: React.FC<{ color?: string; size?: number; inset?: number }> = ({ color = GOLD, size = 30, inset = 14 }) => {
  const corner = (extra: React.CSSProperties, key: string) => (
    <div key={key} style={{ position: 'absolute', width: size, height: size, borderColor: color, borderStyle: 'solid', borderWidth: 0, opacity: 0.85, ...extra }} />
  );
  return (
    <>
      {corner({ left: inset, top: inset, borderLeftWidth: 2, borderTopWidth: 2 }, 'tl')}
      {corner({ right: inset, top: inset, borderRightWidth: 2, borderTopWidth: 2 }, 'tr')}
      {corner({ left: inset, bottom: inset, borderLeftWidth: 2, borderBottomWidth: 2 }, 'bl')}
      {corner({ right: inset, bottom: inset, borderRightWidth: 2, borderBottomWidth: 2 }, 'br')}
    </>
  );
};

/** Ornate arch framing the procedural character portrait. */
export const PortraitArch: React.FC<{ accent?: string; localSec: number; children?: React.ReactNode; flip?: boolean }> = ({ accent = GOLD, localSec, children, flip = false }) => {
  const p = appear(localSec, 0.1, 0.9);
  const spin = localSec * 4;
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: p, transform: `translateY(${tween(p, 30, 0, 'power3.out')}px) scale(${tween(p, 0.94, 1, 'power2.out')})` }}>
      <svg viewBox="0 0 420 660" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
        <defs>
          <radialGradient id="arch_glow" cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
            <stop offset="55%" stopColor={accent} stopOpacity="0.08" />
            <stop offset="100%" stopColor="#040912" stopOpacity="0.2" />
          </radialGradient>
          <linearGradient id="arch_fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d1b2e" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#050b15" stopOpacity="0.84" />
          </linearGradient>
        </defs>
        <path d="M 30 650 L 30 200 C 30 84 108 18 210 18 C 312 18 390 84 390 200 L 390 650 Z" fill="url(#arch_fill)" stroke={accent} strokeWidth="2.4" />
        <path d="M 46 650 L 46 202 C 46 98 118 38 210 38 C 302 38 374 98 374 202 L 374 650" fill="url(#arch_glow)" stroke={rgba(accent, 0.42)} strokeWidth="1.2" fillOpacity="1" />
        <path d="M 62 650 L 62 206 C 62 112 128 56 210 56 C 292 56 358 112 358 206 L 358 650" fill="none" stroke={rgba(accent, 0.2)} strokeWidth="1" strokeDasharray="3 8" />
        <g transform={`rotate(${flip ? -spin : spin} 210 330)`} opacity="0.5">
          <ellipse cx="210" cy="330" rx="200" ry="52" fill="none" stroke={rgba(accent, 0.38)} strokeWidth="1.2" strokeDasharray="5 10" />
          <circle cx="410" cy="330" r="4.5" fill={accent} />
          <circle cx="10" cy="330" r="3" fill={accent} />
        </g>
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={76 + i * 67} cy={62 - (i % 2) * 20} r={i % 2 ? 2.6 : 4} fill={accent} opacity={0.65} />
        ))}
        <path d="M 18 650 L 402 650" stroke={accent} strokeWidth="3" opacity="0.8" />
        <path d="M 32 664 L 388 664" stroke={accent} strokeWidth="1" opacity="0.45" />
        <circle cx="210" cy="18" r="7" fill={accent} />
        <path d="M 210 2 L 215 13 L 205 13 Z" fill={accent} />
      </svg>
      {children}
    </div>
  );
};

export const ArtifactHalo: React.FC<{ accent?: string; localSec: number; children?: React.ReactNode; size?: number }> = ({ accent = GOLD, localSec, children, size = 1 }) => {
  const p = appear(localSec, 0.12, 0.9);
  const spin = localSec * 6;
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: `${Math.min(86, 58 * size)}%`, aspectRatio: '1 / 1', maxHeight: '92%', opacity: p, transform: `scale(${tween(p, 0.82, 1, 'back.out(1.5)')}) rotate(${tween(p, -5, 0, 'power2.out')}deg)` }}>
        <svg viewBox="0 0 400 400" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
          <defs>
            <radialGradient id="artifact_glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.36" />
              <stop offset="55%" stopColor={accent} stopOpacity="0.1" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="200" r="190" fill="url(#artifact_glow)" />
          <g transform={`rotate(${spin} 200 200)`}>
            <circle cx="200" cy="200" r="158" fill="none" stroke={rgba(accent, 0.55)} strokeWidth="2" strokeDasharray="2 12" />
            <circle cx="200" cy="200" r="146" fill="none" stroke={rgba(accent, 0.28)} strokeWidth="1" />
            <path d="M 200 34 L 209 52 L 191 52 Z" fill={accent} />
            <path d="M 200 366 L 209 348 L 191 348 Z" fill={accent} opacity="0.7" />
            <circle cx="358" cy="200" r="5" fill={accent} opacity="0.75" />
            <circle cx="42" cy="200" r="5" fill={accent} opacity="0.75" />
          </g>
          <g transform={`rotate(${-spin * 0.6} 200 200)`}>
            <ellipse cx="200" cy="200" rx="172" ry="44" fill="none" stroke={rgba(accent, 0.26)} strokeWidth="1.4" strokeDasharray="6 14" />
          </g>
          <circle cx="200" cy="200" r="126" fill="rgba(5,12,24,0.5)" stroke={rgba(accent, 0.32)} strokeWidth="1.4" />
        </svg>
        <div style={{ position: 'absolute', inset: '17%', transform: `translateY(${Math.sin(localSec * 1.2) * 7}px)` }}>{children}</div>
      </div>
    </div>
  );
};

export function clampTextLines(lines: number): React.CSSProperties {
  return {
    display: '-webkit-box',
    WebkitLineClamp: lines,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  };
}

export { clampNum, tween, rgba };
