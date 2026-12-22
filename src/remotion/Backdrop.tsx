import React, { useMemo } from 'react';
import type { CameraMove, EnvironmentId, ParticleKind, SceneVisual, TimeOfDay } from '../../shared/types';
import { Environment } from './Environment';
import { clampNum, mulberry32 } from './helpers';

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function Particles({ kind, W, H, time, seed, isVertical }: { kind: ParticleKind; W: number; H: number; time: number; seed: number; isVertical: boolean }) {
  const items = useMemo(() => {
    if (kind === 'none') return [];
    const rand = mulberry32(seed || 9);
    const counts: Record<ParticleKind, number> = {
      none: 0,
      dust: isVertical ? 34 : 46,
      embers: isVertical ? 30 : 42,
      mist: isVertical ? 9 : 11,
      stars: isVertical ? 70 : 90,
      sand: isVertical ? 46 : 64,
    };
    const n = counts[kind];
    return Array.from({ length: n }, () => ({
      x: rand(),
      y: rand(),
      size: 0.6 + rand() * 2.2,
      speed: 0.25 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      drift: (rand() - 0.5) * 1.6,
      alpha: 0.35 + rand() * 0.65,
    }));
  }, [kind, seed, isVertical]);

  if (kind === 'none' || !items.length) return null;

  if (kind === 'mist') {
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {items.map((it, i) => {
          const x = ((it.x + Math.sin(time * 0.09 + it.phase) * 0.04 + time * 0.006 * it.speed) % 1.15) - 0.08;
          const y = 0.45 + it.y * 0.5;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${x * 100}%`,
                top: `${y * 100}%`,
                width: `${(isVertical ? 72 : 52) + it.size * 8}%`,
                height: `${(isVertical ? 14 : 16) + it.size * 3}%`,
                transform: 'translate(-50%, -50%)',
                borderRadius: '50%',
                background: 'radial-gradient(ellipse at center, rgba(214,226,240,0.30) 0%, rgba(190,208,228,0.12) 45%, transparent 72%)',
                opacity: 0.55 * it.alpha,
                mixBlendMode: 'screen',
              }}
            />
          );
        })}
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} preserveAspectRatio="none">
          {items.map((it, i) => {
            const x = (((it.x + time * 0.012 * it.speed) % 1.1) - 0.05) * W;
            const y = (0.25 + it.y * 0.6) * H + Math.sin(time * 0.4 + it.phase) * H * 0.01;
            return <circle key={i} cx={x} cy={y} r={it.size * 1.1} fill="#e7edf6" opacity={0.25 * it.alpha} />;
          })}
        </svg>
      </div>
    );
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'hidden' }} preserveAspectRatio="none">
      {items.map((it, i) => {
        if (kind === 'dust') {
          const x = (((it.x + Math.sin(time * 0.32 + it.phase) * 0.035 + time * 0.006 * it.drift) % 1.04) + 1.04) % 1.04 - 0.02;
          const y = ((((it.y - time * 0.013 * it.speed) % 1.02) + 1.02) % 1.02);
          const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + it.phase);
          return (
            <g key={i}>
              <circle cx={x * W} cy={y * H} r={it.size * 5.5} fill="#ffdca0" opacity={0.06 * it.alpha * twinkle} />
              <circle cx={x * W} cy={y * H} r={it.size} fill="#ffe6b8" opacity={0.55 * it.alpha * twinkle} />
            </g>
          );
        }
        if (kind === 'embers') {
          const x = (((it.x + Math.sin(time * 0.9 + it.phase) * 0.05 + time * 0.018 * it.drift) % 1.05) + 1.05) % 1.05 - 0.025;
          const y = ((((it.y - time * 0.055 * it.speed) % 1.05) + 1.05) % 1.05);
          const flicker = 0.45 + 0.55 * Math.abs(Math.sin(time * 3.1 * it.speed + it.phase));
          return (
            <g key={i} opacity={flicker}>
              <circle cx={x * W} cy={y * H} r={it.size * 4} fill="#ff8a3a" opacity={0.12 * it.alpha} />
              <circle cx={x * W} cy={y * H} r={it.size * 0.9} fill={i % 3 === 0 ? '#ffd083' : '#ff9c4a'} opacity={0.8 * it.alpha} />
            </g>
          );
        }
        if (kind === 'stars') {
          const x = ((it.x + time * 0.002 * it.drift) % 1 + 1) % 1;
          const y = it.y * 0.7;
          const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.3 * it.speed + it.phase));
          return (
            <g key={i} opacity={twinkle}>
              {it.size > 2.2 && <circle cx={x * W} cy={y * H} r={it.size * 3} fill="#dbe8ff" opacity={0.16} />}
              <circle cx={x * W} cy={y * H} r={it.size * 0.85} fill={i % 5 === 0 ? '#ffe8bd' : '#eff4ff'} opacity={0.85 * it.alpha} />
            </g>
          );
        }
        if (kind === 'sand') {
          const x = (((it.x + time * 0.11 * it.speed) % 1.08) + 1.08) % 1.08 - 0.04;
          const y = ((((it.y + time * 0.035 * it.speed + Math.sin(time * 1.1 + it.phase) * 0.02) % 1.04) + 1.04) % 1.04);
          return <ellipse key={i} cx={x * W} cy={y * H} rx={it.size * 3.4} ry={it.size * 0.7} fill="#e8c592" opacity={0.4 * it.alpha} transform={`rotate(${12 + Math.sin(it.phase) * 8} ${x * W} ${y * H})`} />;
        }
        return null;
      })}
    </svg>
  );
}

export interface BackdropProps {
  visual: SceneVisual;
  sceneId: string;
  progress: number;
  time: number;
  width: number;
  height: number;
  darken?: number; // 0..1 extra navy overlay
  vignette?: number; // 0..1
  topGradient?: boolean;
  showEnvironment?: boolean;
}

export const Backdrop: React.FC<BackdropProps> = ({
  visual,
  sceneId,
  progress,
  time,
  width: W,
  height: H,
  darken = 0.12,
  vignette = 0.75,
  topGradient = true,
  showEnvironment = true,
}) => {
  const isVertical = H > W;
  const seed = hashString(sceneId) || 1;
  const weather = visual.weather;
  // Deterministic lightning flashes for storms.
  const flash = weather === 'storm' ? Math.max(0, Math.sin(time * 2.7 + 0.4) - 0.985) * 18 + Math.max(0, Math.sin(time * 5.3 + 1.7) - 0.992) * 22 : 0;
  const fog = clampNum(visual.fog ?? 0.25, 0, 1);

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#040812' }}>
      <Environment
        environment={visual.environment as EnvironmentId}
        timeOfDay={visual.timeOfDay as TimeOfDay}
        camera={visual.camera as CameraMove}
        progress={progress}
        width={W}
        height={H}
        weather={weather}
        enabled={showEnvironment}
      />
      {/* Fog banks */}
      {fog > 0.02 && (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: clampNum(fog * 1.15, 0, 0.9), mixBlendMode: 'screen', pointerEvents: 'none' }}>
          <div
            style={{
              position: 'absolute',
              left: `${-12 + Math.sin(time * 0.16) * 6}%`,
              bottom: '2%',
              width: '85%',
              height: '58%',
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at 45% 65%, rgba(196,214,236,0.34) 0%, rgba(160,184,214,0.13) 45%, transparent 72%)',
              transform: `translateX(${time * 8}px)`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: `${-16 + Math.sin(time * 0.12 + 1.6) * 5}%`,
              top: '12%',
              width: '80%',
              height: '62%',
              borderRadius: '50%',
              background: 'radial-gradient(ellipse at 55% 55%, rgba(170,196,226,0.24) 0%, rgba(120,150,186,0.1) 48%, transparent 74%)',
              transform: `translateX(${-time * 6}px)`,
            }}
          />
        </div>
      )}
      <Particles kind={visual.particles} W={W} H={H} time={time} seed={seed} isVertical={isVertical} />
      {/* Rain overlay */}
      {weather === 'rain' && (
        <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.4 }} preserveAspectRatio="none">
          {Array.from({ length: 54 }, (_, i) => {
            const rx = mulberry32(seed + i * 17)();
            const ry = mulberry32(seed + i * 29 + 3)();
            const x = (((rx + time * 0.055) % 1.05) - 0.02) * W;
            const y = ((ry + time * 0.32) % 1.05) * H;
            return <line key={i} x1={x} y1={y} x2={x - W * 0.012} y2={y + H * 0.035} stroke="#d6e5f5" strokeWidth={1.6} opacity={0.5} />;
          })}
        </svg>
      )}
      {/* Lightning flash */}
      {flash > 0.01 && <div style={{ position: 'absolute', inset: 0, background: '#dce9ff', opacity: clampNum(flash, 0, 0.5), mixBlendMode: 'screen' }} />}
      {/* Atmospheric grade */}
      <div style={{ position: 'absolute', inset: 0, background: `rgba(4,9,19,${clampNum(darken, 0, 0.85)})` }} />
      {topGradient && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(3,8,17,0.72) 0%, rgba(3,8,17,0.18) 22%, transparent 42%, transparent 58%, rgba(2,6,13,0.55) 82%, rgba(2,6,13,0.94) 100%)' }} />}
      {/* Warm key light from upper-left and cool fill from lower-right */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 18% 12%, rgba(255,188,108,0.10) 0%, transparent 45%), radial-gradient(ellipse at 88% 78%, rgba(60,106,160,0.12) 0%, transparent 50%)', mixBlendMode: 'screen' }} />
      {/* Vignette */}
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 50% 46%, transparent 38%, rgba(2,6,13,${clampNum(vignette * 0.72, 0, 0.85)}) 100%)` }} />
    </div>
  );
};
